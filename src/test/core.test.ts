import * as assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { createStatelessMcpHttpServer, ForgeMcpCoreServer, MCP_PROTOCOL_VERSION } from "../index.js";

test("forgemcp-core serves stateless /mcp JSON-RPC and blocks untrusted Origin & __proto__", async () => {
  const mcp = new ForgeMcpCoreServer();
  mcp.registerTool({
    name: "ping",
    description: "Returns pong",
    inputSchema: { type: "object", properties: {} },
    handler: async () => ({ content: [{ type: "text", text: "pong" }] }),
  });
  const server = createStatelessMcpHttpServer(mcp, { allowedOrigins: ["http://127.0.0.1:8080"] });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`;
  try {
    const blocked = await fetch(url, { method: "POST", headers: { Origin: "https://evil.example", "Content-Type": "application/json" }, body: "{}" });
    assert.equal(blocked.status, 403);

    const proto = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"__proto__":{"polluted":true}}' });
    assert.equal(proto.status, 400);

    const init = (await (await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
    })).json()) as { result: { protocolVersion: string } };
    assert.equal(init.result.protocolVersion, MCP_PROTOCOL_VERSION);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});
