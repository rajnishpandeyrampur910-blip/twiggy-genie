import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { requestOrigin, resolveUserFromRequest } from "@/lib/auth";
import { createCommerceMcpServer } from "@/lib/mcp";
import { CommerceError, publicError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validateOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = new Set([requestOrigin(request),
    ...(process.env.MCP_ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean)]);
  if (origin && !allowed.has(origin)) throw new CommerceError(403, "INVALID_ORIGIN", "Origin is not allowed.");
}

async function handle(request: Request): Promise<Response> {
  try {
    validateOrigin(request);
    if (!/^Bearer [A-Za-z0-9._~-]+$/i.test(request.headers.get("authorization") ?? "")) {
      throw new CommerceError(401, "UNAUTHORIZED", "A bearer MCP token is required.");
    }
    const user = await resolveUserFromRequest(request, { mcpOnly: true });
    // Each stateless request gets its own transport and user-bound server.
    const server = createCommerceMcpServer(user);
    const transport = new WebStandardStreamableHTTPServerTransport({
      enableJsonResponse: request.headers.get("x-mcp-response-format") !== "sse",
      maxRequestBodySize: 65536,
    });
    await server.connect(transport);
    let response: Response;
    try {
      response = await transport.handleRequest(request);
    } catch (error) {
      await server.close();
      throw error;
    }
    if (!response.body) {
      await server.close();
      return response;
    }
    const reader = response.body.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            await server.close();
          } else controller.enqueue(value);
        } catch (error) {
          controller.error(error);
          await server.close();
        }
      },
      async cancel() {
        await reader.cancel();
        await server.close();
      },
    });
    return new Response(body, { status: response.status, headers: response.headers });
  } catch (error) {
    const e = publicError(error);
    return Response.json({ error: { code: e.code, message: e.message } }, {
      status: e.status,
      headers: { "Cache-Control": "no-store", ...(e.status === 401 ? { "WWW-Authenticate": "Bearer" } : {}) },
    });
  }
}

export { handle as GET, handle as POST, handle as DELETE };
