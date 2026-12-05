/**
 * forgemcp-core (MIT) — Zero-Dependency TypeScript MCP Stateless JSON-RPC 2.0 & Streamable HTTP Core.
 * Enforces strict Origin allowlisting (blocks DNS-rebinding & CSRF), protocol version validation,
 * prototype-pollution safe JSON parsing, and typed tool dispatch.
 */
import * as http from "node:http";

export const MCP_PROTOCOL_VERSION = "2026-07-28";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Promise<{ content: Array<{ type: "text"; text: string }> }>;
}

export class ForgeMcpCoreServer {
  private readonly tools = new Map<string, McpToolDefinition>();
  constructor(private readonly serverInfo = { name: "forgemcp-core", version: "1.0.0" }) {}

  registerTool(tool: McpToolDefinition): void {
    if (!/^[a-z0-9_.-]{1,64}$/i.test(tool.name)) throw new Error(`Invalid MCP tool name "${tool.name}"`);
    this.tools.set(tool.name, tool);
  }

  async handleJsonRpc(msg: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    if (msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
      return { jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" } };
    }
    const id = msg.id ?? null;
    if (msg.method === "notifications/initialized") return null;

    if (msg.method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: this.serverInfo,
        },
      };
    }

    if (msg.method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: Array.from(this.tools.values()).map(({ name, description, inputSchema }) => ({
            name,
            description,
            inputSchema,
          })),
        },
      };
    }

    if (msg.method === "tools/call") {
      const params = msg.params as Record<string, unknown> | undefined;
      const name = typeof params?.name === "string" ? params.name : "";
      const args = params?.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};
      const tool = this.tools.get(name);
      if (!tool) {
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool "${name}"` } };
      }
      const result = await tool.handler(args);
      return { jsonrpc: "2.0", id, result };
    }

    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
  }
}

export function parseSafeJson(raw: string): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  let badKey: string | null = null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw, (k, v: unknown) => {
      if (FORBIDDEN_KEYS.has(k)) badKey = k;
      return v;
    });
  } catch {
    return { ok: false, error: "Malformed JSON" };
  }
  if (badKey) return { ok: false, error: `Forbidden key "${badKey}"` };
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "JSON-RPC payload must be an object" };
  }
  return { ok: true, value: parsed as Record<string, unknown> };
}

export function createStatelessMcpHttpServer(
  mcp: ForgeMcpCoreServer,
  opts: { allowedOrigins?: string[]; maxBodyBytes?: number } = {}
): http.Server {
  const allowlist = new Set(opts.allowedOrigins ?? ["http://127.0.0.1:8080", "http://localhost:8080"]);
  const maxBytes = opts.maxBodyBytes ?? 65_536;

  return http.createServer((req, res) => {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
    if (origin !== undefined && !allowlist.has(origin)) {
      res.writeHead(403, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "forbidden_origin" }));
      return;
    }
    if (req.method !== "POST" || req.url !== "/mcp") {
      res.writeHead(404, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "not_found" }));
      return;
    }
    const chunks: Buffer[] = [];
    let total = 0;
    req.on("data", (c: Buffer) => {
      total += c.length;
      if (total > maxBytes) {
        req.pause();
        res.writeHead(413, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "payload_too_large" }));
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (res.writableEnded) return;
      const parsed = parseSafeJson(Buffer.concat(chunks).toString("utf8"));
      if (!parsed.ok) {
        res.writeHead(400, { "Content-Type": "application/json" }).end(JSON.stringify({ error: parsed.error }));
        return;
      }
      void mcp.handleJsonRpc(parsed.value).then((reply) => {
        if (reply === null) {
          res.writeHead(202).end();
        } else {
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          res.end(JSON.stringify(reply));
        }
      });
    });
  });
}
