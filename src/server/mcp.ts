import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { INSTRUCTIONS, type CommandName } from '../engine/index.js';
import { COMMANDS, runCommand, type Ctx } from './commands.js';
import { VERSION } from './config.js';

export type McpContext = Omit<Ctx, 'by'>;

/** Where a result carries the `data` that a page gets. The model reads the text, which says the same. */
export const DATA_KEY = 'glowbricks/data';

/** The arguments of a command as JSON Schema. */
export const inputSchema = (name: CommandName): Tool['inputSchema'] =>
  z.toJSONSchema(COMMANDS[name].input, { io: 'input' }) as Tool['inputSchema'];

const tools: Tool[] = (Object.keys(COMMANDS) as CommandName[]).map((name) => {
  const { title, description, mutates } = COMMANDS[name];
  return {
    name,
    title,
    description,
    inputSchema: inputSchema(name),
    annotations: { title, readOnlyHint: !mutates, destructiveHint: name.startsWith('delete_'), openWorldHint: false },
  };
});

/**
 * Creates an MCP server for one client connection. Its tools are the commands and nothing else: this is
 * the low-level server of the SDK, so that arguments are checked in runCommand(), as they are for pages.
 */
export function createMcpServer(context: McpContext): Server {
  const server = new Server({ name: 'glowbricks', version: VERSION }, { capabilities: { tools: {} }, instructions: INSTRUCTIONS });
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }): Promise<CallToolResult> => {
    const outcome = await runCommand({ ...context, by: 'mcp' }, params.name, params.arguments);
    if (!outcome.ok) return { content: [{ type: 'text', text: outcome.error }], isError: true };
    const { text, images = [], data } = outcome;
    return {
      content: [{ type: 'text', text }, ...images.map((image) => ({ type: 'image' as const, ...image }))],
      _meta: { [DATA_KEY]: data },
    };
  });
  return server;
}
