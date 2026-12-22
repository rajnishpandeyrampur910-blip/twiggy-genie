import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema, CallToolResultSchema, ListToolsRequestSchema, ListToolsResultSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Claude Desktop starts this process as a local stdio server. The remote
// connection keeps the bearer token in an HTTP header.
const url = process.env.TWIGGY_MCP_URL ?? "http://127.0.0.1:3000/mcp";
const token = process.env.TWIGGY_MCP_TOKEN;
if (!token) {
  console.error("Set TWIGGY_MCP_TOKEN to your Twiggy Genie MCP token.");
  process.exit(1);
}

try {
  const remote = new Client({ name: "twiggy-stdio-bridge", version: "1.0.0" });
  await remote.connect(new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  }));
  const server = new Server({ name: "twiggy-genie", version: "1.0.0" }, {
    capabilities: { tools: {} },
  });
  server.setRequestHandler(ListToolsRequestSchema, (request) =>
    remote.request({ method: "tools/list", params: request.params }, ListToolsResultSchema));
  server.setRequestHandler(CallToolRequestSchema, (request) =>
    remote.request({ method: "tools/call", params: request.params }, CallToolResultSchema));
  server.onclose = () => { void remote.close(); };
  await server.connect(new StdioServerTransport());
} catch (error) {
  console.error("Twiggy MCP bridge could not connect:", error instanceof Error ? error.message : "connection failed");
  process.exitCode = 1;
}
