/** Keeps the client connected to the server, and sends it the pictures that it asks for. */
import type { ClientMessage, ServerMessage, ShotRequest } from '../engine/index.js';
import { forgetToken, isDenied, readToken } from './access.js';
import type { Client } from './client.js';

const RETRY_MIN_MS = 500;
const RETRY_MAX_MS = 10_000;
/** Without a valid token only a restart of the server with other settings can help. */
const RETRY_DENIED_MS = 60_000;

export function connect(client: Client, draw: (request: ShotRequest) => Promise<Blob>): void {
  let token = readToken();
  let socket: WebSocket | null = null;
  let failures = 0;
  /** The server refused the last attempt because of the token. */
  let denied = false;
  let retryTimer = 0;

  const socketUrl = (): string => {
    const url = new URL('/ws', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (token) url.searchParams.set('token', token);
    return url.href;
  };

  const open = (): void => {
    clearTimeout(retryTimer);
    if (!denied) client.setStatus(failures === 0 ? 'connecting' : 'offline');
    const ws = new WebSocket(socketUrl());
    socket = ws;
    const send = (message: ClientMessage): boolean => {
      if (ws.readyState !== WebSocket.OPEN) return false;
      ws.send(JSON.stringify(message));
      return true;
    };
    ws.onopen = () => {
      denied = false;
      client.connected({ send });
      client.hello(!document.hidden);
    };
    ws.onmessage = ({ data }) => {
      // Only now is it certain that the server accepted the connection.
      failures = 0;
      let message: ServerMessage;
      try {
        message = JSON.parse(data);
      } catch {
        console.error('Ignored a malformed message from the server');
        return;
      }
      client.receive(message);
    };
    ws.onclose = async () => {
      client.disconnected();
      if (!denied) client.setStatus('offline');
      const refused = await isDenied(token);
      // Another attempt may have been started in the meantime.
      if (socket !== ws) return;
      denied = refused;
      if (denied) {
        forgetToken();
        token = null;
      }
      client.setStatus(denied ? 'denied' : 'offline');
      const delay = denied ? RETRY_DENIED_MS : Math.min(RETRY_MIN_MS * 2 ** failures++, RETRY_MAX_MS);
      // Spread out, so that several open pages do not reconnect at the same moment.
      retryTimer = window.setTimeout(open, delay * (0.8 + Math.random() * 0.4));
    };
  };

  /** Skips the rest of the waiting time when the page or the network comes back. */
  const retryNow = (): void => {
    if (!document.hidden && socket?.readyState === WebSocket.CLOSED) open();
  };
  window.addEventListener('online', retryNow);
  document.addEventListener('visibilitychange', () => {
    client.hello(!document.hidden);
    retryNow();
  });

  client.onFetch = (path, { headers, ...init }) =>
    fetch(path, { ...init, headers: { ...(headers as Record<string, string> | undefined), ...(token ? { authorization: `Bearer ${token}` } : {}) } });

  client.onShot = async (id, request) => {
    try {
      await client.load(request.kind, request.id);
      // Not in an animation frame: a hidden tab has none.
      const png = await draw(request);
      await fetch(`/api/shot/${encodeURIComponent(id)}`, {
        method: 'POST',
        headers: { 'content-type': 'image/png', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: png,
      });
    } catch (e) {
      // The server goes on without a picture after a few seconds.
      console.warn('No picture:', e);
    }
  };

  open();
}
