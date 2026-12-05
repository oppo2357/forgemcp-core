import type { AddressInfo } from "node:net";
import { createStatelessMcpHttpServer, ForgeMcpCoreServer } from "./index.js";

const mcp = new ForgeMcpCoreServer({ name: "forgemcp-core-demo", version: "1.0.0" });
mcp.registerTool({
  name: "echo_upper",
  description: "Returns input text in uppercase",
  inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  handler: async (args) => ({ content: [{ type: "text", text: String(args.text ?? "").toUpperCase() }] }),
});

const server = createStatelessMcpHttpServer(mcp);
server.listen(0, "127.0.0.1", async () => {
  const port = (server.address() as AddressInfo).port;
  const endpoint = `http://127.0.0.1:${port}/mcp`;
  const initRes = await (await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
  })).json();
  const callRes = await (await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "echo_upper", arguments: { text: "hello mcp" } } }),
  })).json();
  console.log("initialize:", JSON.stringify(initRes));
  console.log("tools/call:", JSON.stringify(callRes));
  server.close();
});
