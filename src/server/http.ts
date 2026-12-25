import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import https from 'node:https';
import type { AddressInfo } from 'node:net';
import { hostname, networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { Readable, type Duplex } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { WebSocketServer, type WebSocket } from 'ws';
import { EXPORT_HEADERS, LdrawError, LIMITS, UNSAVED, type DocChange, type DocKind, type ServerMessage, type ShotRequest } from '../engine/index.js';
import { runCommand, type Outcome } from './commands.js';
import { assertSafeBinding, isLoopback, localUrl, log, networkUrls, VERSION, type Config } from './config.js';
import { exportBuild, MAX_UPLOAD_BYTES, slices } from './ldraw.js';
import { createMcpServer, type McpContext } from './mcp.js';
import { clientMessageSchema, describeIssues } from './schemas.js';
import { RequestError, type Workbench } from './state.js';
import { isSafeId } from './store.js';

/** Clients often disappear without closing their session; beyond this number the oldest unused one goes. */
const MAX_MCP_SESSIONS = 64;
/** How long a page has to draw a picture and send it. */
const SHOT_TIMEOUT_MS = 5000;
/** Pictures that are waited for at the same time. */
const MAX_SHOTS = 8;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

const NOT_BUILT = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>GlowBricks</title>
<body style="font-family:sans-serif;max-width:40rem;margin:4rem auto">
<h1>The viewer is not built yet</h1>
<p>The GlowBricks server is running. Run <code>npm run build</code> in the project folder, then reload this page.</p>`;

export interface RunningServer extends McpContext {
  port: number;
  /** Base URL without a trailing slash. */
  url: string;
  close: () => Promise<void>;
}

/** Compares in constant time. Hashing first makes both sides equally long. */
function sameSecret(given: string, expected: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

/** Lower-cases a host name and puts IPv6 addresses in their canonical `[...]` form. */
function normalizeHost(name: string): string {
  const url = URL.parse(`http://${name.includes(':') && !name.startsWith('[') ? `[${name}]` : name}`);
  return url?.hostname ?? name.toLowerCase();
}

function createAccessCheck(config: Config) {
  const names = ['localhost', '127.0.0.1', '::1', config.host, ...config.allowedHosts];
  if (!isLoopback(config.host)) {
    names.push(hostname(), `${hostname()}.local`);
    // Link-local IPv6 addresses carry a zone id, which never appears in a Host header.
    for (const list of Object.values(networkInterfaces())) names.push(...(list ?? []).map((a) => a.address.split('%')[0]));
  }
  const allowed = new Set(names.map(normalizeHost));

  return {
    /**
     * Protects against DNS rebinding (a web site whose name resolves to this machine) and against
     * other web sites calling the server. Returns the reason for a refusal, or null.
     */
    refuseHost(req: IncomingMessage): string | null {
      const host = URL.parse(`http://${req.headers.host ?? ''}`);
      if (!req.headers.host || !host || !allowed.has(host.hostname)) {
        return 'Host not allowed. Set GLOWBRICKS_ALLOWED_HOSTS to use another host name.';
      }
      // Not sent by MCP clients. Browsers always send it with WebSockets, and it must be our own page.
      const { origin } = req.headers;
      if (origin !== undefined) {
        const from = URL.parse(origin);
        const own = from && URL.parse(`${from.protocol}//${req.headers.host}`);
        if (!own || from.host !== own.host) return 'Origin not allowed';
      }
      return null;
    },
    /**
     * For what a plain GET makes the server work hard on: other web sites can send one, as an image or a link, and their
     * browser gives no Origin with it. This header is only from browsers; other programs and typed addresses may do it.
     */
    refuseSite(req: IncomingMessage): string | null {
      return req.headers['sec-fetch-site'] === 'cross-site' ? 'Not for other web sites. Open the address in a new tab' : null;
    },
    isAuthorized(req: IncomingMessage, queryToken?: string | null): boolean {
      if (!config.token) return true;
      const bearer = /^Bearer +(.+)$/i.exec(req.headers.authorization ?? '')?.[1];
      const given = bearer ?? queryToken;
      return given != null && sameSecret(given, config.token);
    },
  };
}

function sendText(res: ServerResponse, status: number, body: string, headers: Record<string, string> = {}): void {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', ...headers });
  res.end(body);
}

function sendRpcError(res: ServerResponse, status: number, message: string, headers: Record<string, string> = {}): void {
  sendText(res, status, JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message }, id: null }), {
    'content-type': 'application/json',
    ...headers,
  });
}

/** A page. */
interface Viewer {
  ws: WebSocket;
  visible: boolean;
  /** When it has sent its last message. */
  active: number;
}

/** The body of a request, or null if it is longer than `max` bytes. */
async function readBody(req: IncomingMessage, max: number): Promise<Buffer | null> {
  if (Number(req.headers['content-length']) > max) return null;
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    length += chunk.length;
    if (length > max) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Starts the pages, the WebSocket and the MCP endpoint. Rejects with EADDRINUSE if the port is taken.
 * The workbench is opened when the port is held, because another instance writes its files until it gives it up.
 */
export async function startServer(config: Config, openBench: () => Workbench): Promise<RunningServer> {
  assertSafeBinding(config);
  const access = createAccessCheck(config);
  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMITS.wsMessageBytes });
  const viewers = new Map<WebSocket, Viewer>();
  const shots = new Map<string, { viewer: Viewer; done: (png: Buffer | null) => void }>();
  let bench: Workbench;
  const sessions = new Map<string, StreamableHTTPServerTransport>();

  // --- MCP over Streamable HTTP ----------------------------------------------------------------

  async function handleMcp(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const id = req.headers['mcp-session-id'];
    if (typeof id === 'string') {
      const session = sessions.get(id);
      // 404 tells the client to start a new session, e.g. after a restart of this server.
      if (!session) return sendRpcError(res, 404, 'Session not found');
      // Move to the end: the map is ordered by last use.
      sessions.delete(id);
      sessions.set(id, session);
      return session.handleRequest(req, res);
    }
    if (req.method !== 'POST') return sendRpcError(res, 400, 'Mcp-Session-Id header is required');

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: randomUUID,
      maxRequestBodySize: LIMITS.mcpBodyBytes,
      onsessioninitialized: (sessionId) => {
        sessions.set(sessionId, transport);
        if (sessions.size > MAX_MCP_SESSIONS) {
          const [oldest] = sessions.values();
          void oldest.close();
        }
      },
    });
    transport.onclose = () => {
      if (transport.sessionId) sessions.delete(transport.sessionId);
    };
    const mcp = createMcpServer(context);
    await mcp.connect(transport);
    // Answers anything but a valid `initialize` with an error itself.
    await transport.handleRequest(req, res);
    if (!transport.sessionId) await mcp.close();
  }

  // --- Pictures --------------------------------------------------------------------------------

  /** Asks the page that is most likely in front of somebody. Its answer comes to handleShot(). */
  function requestShot(request: ShotRequest): Promise<Buffer | 'busy' | null> {
    const [viewer] = [...viewers.values()]
      .filter(({ ws }) => ws.readyState === ws.OPEN)
      .sort((a, b) => Number(b.visible) - Number(a.visible) || b.active - a.active);
    if (!viewer) return Promise.resolve(null);
    if (shots.size >= MAX_SHOTS) return Promise.resolve('busy');
    const id = randomUUID();
    return new Promise((resolve) => {
      const done = (png: Buffer | null) => {
        clearTimeout(timer);
        shots.delete(id);
        resolve(png);
      };
      const timer = setTimeout(() => done(null), SHOT_TIMEOUT_MS);
      shots.set(id, { viewer, done });
      send(viewer.ws, { type: 'shot', id, request });
    });
  }

  async function handleShot(id: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method !== 'POST') return sendText(res, 405, 'Method not allowed', { allow: 'POST' });
    if (!shots.has(id)) return sendText(res, 404, 'Nobody waits for this picture', { connection: 'close' });
    const body = await readBody(req, LIMITS.pngBytes);
    const isPng = body?.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE) === true;
    // It may have taken too long in the meantime.
    shots.get(id)?.done(isPng ? body : null);
    if (!body) return sendText(res, 413, `At most ${LIMITS.pngBytes} bytes are possible`, { connection: 'close' });
    if (!isPng) return sendText(res, 400, 'Not a PNG');
    res.writeHead(204).end();
  }

  // --- LDraw files -----------------------------------------------------------------------------

  /** A build as a file. `id` is that of a saved or built-in one, or UNSAVED for the working copy. */
  async function sendLdraw(id: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method !== 'GET') return sendText(res, 405, 'Method not allowed', { allow: 'GET' });
    const wanted = id === UNSAVED ? null : id;
    if (!isSafeId(id) || (wanted !== null && !bench.lib.build(wanted))) return sendText(res, 404, 'There is no such build');
    let file;
    try {
      file = exportBuild(bench, wanted);
    } catch (e) {
      if (e instanceof RequestError || e instanceof LdrawError) return sendText(res, 400, e.message);
      throw e;
    }
    res.writeHead(200, {
      'content-type': 'text/plain; charset=utf-8',
      'content-length': Buffer.byteLength(file.text),
      // Made of an id, so that there is nothing in it to be escaped.
      [EXPORT_HEADERS.missing]: file.missing.length,
      [EXPORT_HEADERS.importable]: String(file.importable),
      'content-disposition': `attachment; filename="${file.file}"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    // Whoever has asked may be gone before the end.
    await pipeline(Readable.from(slices(file.text)), res).catch(() => res.destroy());
  }

  /** Keeps a file for import_ldraw. Its name comes from this server, and nothing of the request is used for it. */
  async function receiveLdraw(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method !== 'POST') return sendText(res, 405, 'Method not allowed', { allow: 'POST' });
    const body = await readBody(req, MAX_UPLOAD_BYTES);
    if (!body) return sendText(res, 413, `The file is too large: at most ${MAX_UPLOAD_BYTES / 1024 / 1024} MB are possible`, { connection: 'close' });
    if (!body.length) return sendText(res, 400, 'The file is empty');
    sendText(res, 201, JSON.stringify({ file: bench.uploads.add(body) }), { 'content-type': 'application/json' });
  }

  // --- Page files ----------------------------------------------------------------------------

  async function serveFile(pathname: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed', { allow: 'GET, HEAD' });
    let path: string;
    try {
      path = decodeURIComponent(pathname);
    } catch {
      return sendText(res, 400, 'Bad request');
    }
    const root = resolve(config.webDir);
    const file = resolve(join(root, path.endsWith('/') ? `${path}index.html` : path));
    if (path.includes('\0') || !file.startsWith(root + sep)) return sendText(res, 404, 'Not found');

    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) {
      if (path === '/') return sendText(res, 503, NOT_BUILT, { 'content-type': CONTENT_TYPES['.html'] });
      return sendText(res, 404, 'Not found');
    }
    const { host } = new URL(`http://${req.headers.host}`);
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': info.size,
      // Vite puts a content hash into the names of everything in assets/.
      'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'content-security-policy':
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
        `img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws://${host} wss://${host}; ` +
        "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    });
    if (req.method === 'HEAD') return void res.end();
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res);
  }

  // --- Requests --------------------------------------------------------------------------------

  async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    // Not new URL(url, base): a path such as //host/ would be taken for a host name.
    const pathname = (req.url ?? '/').split('?')[0];
    if (pathname === '/api/health') {
      return sendText(res, 200, JSON.stringify({ name: 'glowbricks', version: VERSION }), { 'content-type': 'application/json' });
    }
    const shot = /^\/api\/shot\/([\w-]+)$/.exec(pathname)?.[1];
    const ldraw = /^\/api\/ldraw\/([\w-]+)\.mpd$/.exec(pathname)?.[1];
    const upload = pathname === '/api/ldraw';
    const refusal = access.refuseHost(req) ?? (ldraw ? access.refuseSite(req) : null);
    if (refusal) return sendRpcError(res, 403, refusal);
    if (pathname !== '/mcp' && pathname !== '/api/auth' && !shot && !ldraw && !upload) return serveFile(pathname, req, res);
    if (!access.isAuthorized(req)) {
      return sendRpcError(res, 401, 'Missing or wrong token: send "Authorization: Bearer <GLOWBRICKS_TOKEN>"', {
        'www-authenticate': 'Bearer',
      });
    }
    // Lets the viewer find out why its WebSocket was refused: browsers do not tell a 401 from a network failure.
    if (pathname === '/api/auth') return void res.writeHead(204, { 'cache-control': 'no-store' }).end();
    if (ldraw) return sendLdraw(ldraw, req, res);
    if (upload) return receiveLdraw(req, res);
    return shot ? handleShot(shot, req, res) : handleMcp(req, res);
  }

  const onRequest = (req: IncomingMessage, res: ServerResponse) => {
    handleRequest(req, res).catch((e: Error) => {
      log(`Request ${req.method} ${req.url?.split('?')[0]} failed: ${e.message}`);
      if (res.headersSent) res.destroy();
      else sendText(res, 500, 'Internal error');
    });
  };
  let server: http.Server;
  try {
    server = config.tls ? https.createServer(config.tls, onRequest) : http.createServer(onRequest);
  } catch (e) {
    throw new Error(`Cannot use the TLS certificate and key: ${(e as Error).message}`);
  }

  // --- WebSocket -------------------------------------------------------------------------------

  const send = (ws: WebSocket, message: ServerMessage) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
  };
  const broadcast = (message: ServerMessage) => {
    const data = JSON.stringify(message);
    for (const { ws } of viewers.values()) if (ws.readyState === ws.OPEN) ws.send(data);
  };
  const libraryMessage = (): ServerMessage => ({ type: 'library', ...bench.library });
  // Build it anew for every send: the position in it is only right at that moment.
  const playerMessage = (): ServerMessage => ({ type: 'player', state: bench.player.state });
  const onLibrary = () => {
    if (viewers.size) broadcast(libraryMessage());
  };
  const onDoc = (change: DocChange) => broadcast({ type: 'doc', ...change });
  const onPlayer = () => broadcast(playerMessage());

  /** Only `cmd` can change anything, and it does so through the table of commands. */
  function handleMessage(viewer: Viewer, data: string): void {
    const { ws } = viewer;
    let input: unknown;
    try {
      input = JSON.parse(data);
    } catch {
      return send(ws, { type: 'notice', text: 'Invalid message: not JSON' });
    }
    const parsed = clientMessageSchema.safeParse(input);
    if (!parsed.success) return send(ws, { type: 'notice', text: `Invalid message: ${describeIssues(parsed.error)}` });
    const message = parsed.data;
    viewer.active = Date.now();
    switch (message.type) {
      case 'cmd': {
        const { id, name, args, brief } = message;
        const answer = (outcome: Outcome) => {
          if (!outcome.ok) return send(ws, { type: 'result', id, ok: false, error: outcome.error });
          send(ws, { type: 'result', id, ok: true, text: brief ? '' : outcome.text, data: outcome.data, ...(outcome.images ? { images: outcome.images } : {}) });
        };
        const outcome = runCommand({ ...context, by: 'page', brief }, name, args);
        // Several messages can come in at once. The answer must not be overtaken by a later change.
        return outcome instanceof Promise ? void outcome.then(answer) : answer(outcome);
      }
      case 'narration':
        return bench.player.narrate(ws, message.key, message.speaking);
      case 'hello':
        viewer.visible = message.visible;
    }
  }

  wss.on('connection', (ws) => {
    const viewer: Viewer = { ws, visible: false, active: Date.now() };
    viewers.set(ws, viewer);
    ws.on('error', (e) => log(`WebSocket: ${e.message}`));
    ws.on('close', () => {
      viewers.delete(ws);
      bench.player.silence(ws);
      for (const shot of [...shots.values()]) if (shot.viewer === viewer) shot.done(null);
    });
    ws.on('message', (data) => {
      try {
        handleMessage(viewer, String(data));
      } catch (e) {
        log(`WebSocket message failed: ${(e as Error).message}`);
      }
    });
    send(ws, { type: 'hello', version: VERSION, limits: LIMITS });
    send(ws, libraryMessage());
    for (const kind of ['brick', 'build', 'story'] satisfies DocKind[]) send(ws, { type: 'doc', ...bench.fullChange(kind) });
    send(ws, playerMessage());
  });

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    socket.on('error', () => socket.destroy());
    const [pathname, query] = (req.url ?? '/').split('?');
    const refuse = (status: string) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    if (pathname !== '/ws') return refuse('404 Not Found');
    if (access.refuseHost(req)) return refuse('403 Forbidden');
    // Browsers cannot set headers on a WebSocket, so the token may also come in the URL.
    if (!access.isAuthorized(req, new URLSearchParams(query).get('token'))) return refuse('401 Unauthorized');
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  // --- Start and stop --------------------------------------------------------------------------

  await new Promise<void>((done, fail) => {
    server.once('error', fail);
    server.listen(config.port, config.host, () => {
      server.off('error', fail);
      try {
        // Nothing can have been received yet.
        bench = openBench();
        done();
      } catch (e) {
        server.close();
        fail(e);
      }
    });
  });
  server.on('error', (e) => log(`Server: ${e.message}`));
  bench!.on('library', onLibrary);
  bench!.on('doc', onDoc);
  bench!.on('player', onPlayer);
  bench!.startTimers();

  const { port } = server.address() as AddressInfo;
  const url = localUrl(config, port);
  const pageUrl = (base: string) => (config.token ? `${base}/?token=${encodeURIComponent(config.token)}` : `${base}/`);
  const context: McpContext = {
    bench: bench!,
    viewerUrl: () => pageUrl(url),
    networkUrls: () => networkUrls(config, port).map(pageUrl),
    viewerCount: () => viewers.size,
    requestShot,
  };

  return {
    ...context,
    port,
    url,
    close: async () => {
      // All in one go, so that no command comes in after the files were written for the last time. The next
      // instance reads them as soon as it gets the port.
      bench.stopTimers();
      bench.off('library', onLibrary);
      bench.off('doc', onDoc);
      bench.off('player', onPlayer);
      for (const { done } of [...shots.values()]) done(null);
      for (const ws of viewers.keys()) ws.terminate();
      const closed = new Promise<void>((done) => server.close(() => done()));
      server.closeAllConnections();
      await Promise.all([...sessions.values()].map((t) => t.close()));
      await closed;
    },
  };
}
