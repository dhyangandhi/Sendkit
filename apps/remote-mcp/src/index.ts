import { Hono, type Context } from "hono";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createClerkClient } from "@clerk/backend";
import {
  corsHeaders,
  fetchClerkAuthorizationServerMetadata,
  generateClerkProtectedResourceMetadata,
} from "@clerk/mcp-tools/server";
import {
  sendTelegramMessage,
  telegramMessageInputSchema,
} from "@dhyangandhi1/sendkit-core";

const clerkPublishableKey: string | undefined =
  process.env.CLERK_PUBLISHABLE_KEY;
const clerkSecretKey: string | undefined = process.env.CLERK_SECRET_KEY;

if (!clerkPublishableKey) {
  throw new Error("CLERK_PUBLISHABLE_KEY environment variable is required");
}

if (!clerkSecretKey) {
  throw new Error("CLERK_SECRET_KEY environment variable is required");
}

const clerkKeys = {
  publishableKey: clerkPublishableKey,
  secretKey: clerkSecretKey,
};

const clerkClient = createClerkClient({
  publishableKey: clerkKeys.publishableKey,
  secretKey: clerkKeys.secretKey,
});

console.log("🚀 Remote MCP server starting...");

const app = new Hono();

// Health check
app.get("/", (c) => {
  return c.json({
    status: "ok",
    service: "sendkit-remote",
  });
});

// Simple test route
app.get("/test", (c) => {
  console.log("✅ TEST ROUTE HIT");
  return c.text("Server is working");
});

function protectedResourceMetadataUrl(c: Context) {
  return new URL(
    `/.well-known/oauth-protected-resource/mcp`,
    c.req.url,
  ).toString();
}

function protectedResourceMetadata(c: Context, resourcePath: string) {
  return generateClerkProtectedResourceMetadata({
    publishableKey: clerkKeys.publishableKey,
    resourceUrl: new URL(resourcePath, c.req.url).toString(),
  });
}

function unauthorizedMcpResponse(c: Context) {
  c.header(
    "WWW-Authenticate",
    `Bearer resource_metadata="${protectedResourceMetadataUrl(c)}"`,
  );

  return c.json({ error: "Unauthorized" }, 401);
}

function setOAuthMetadataCorsHeaders(c: Context) {
  Object.entries(corsHeaders).forEach(([key, value]) => c.header(key, value));
}

app.options("/.well-known/oauth-protected-resource/mcp", (c) => {
  setOAuthMetadataCorsHeaders(c);
  return c.body(null, 204);
});

app.options("/.well-known/oauth-protected-resource", (c) => {
  setOAuthMetadataCorsHeaders(c);
  return c.body(null, 204);
});

app.options("/.well-known/oauth-authorization-server", (c) => {
  setOAuthMetadataCorsHeaders(c);
  return c.body(null, 204);
});

app.options("/.well-known/openid-configuration", (c) => {
  setOAuthMetadataCorsHeaders(c);
  return c.body(null, 204);
});

// Fixed metadata discovery endpoint
app.get(
  "/.well-known/oauth-protected-resource/mcp",
  (c) => {
    setOAuthMetadataCorsHeaders(c);

    return c.json(protectedResourceMetadata(c, "/mcp"));
  },
);

app.get("/.well-known/oauth-protected-resource", (c) => {
  setOAuthMetadataCorsHeaders(c);

  return c.json(protectedResourceMetadata(c, "/"));
});

// Some MCP clients still discover OAuth capabilities from RFC 8414 metadata.
app.get("/.well-known/oauth-authorization-server", async (c) => {
  setOAuthMetadataCorsHeaders(c);

  return c.json(
    await fetchClerkAuthorizationServerMetadata({
      publishableKey: clerkKeys.publishableKey,
    }),
  );
});

app.get("/.well-known/openid-configuration", async (c) => {
  setOAuthMetadataCorsHeaders(c);

  return c.json(
    await fetchClerkAuthorizationServerMetadata({
      publishableKey: clerkKeys.publishableKey,
    }),
  );
});

async function handleMcpRequest(c: Context) {
  console.log("📨 MCP Request Received");

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const authHeader = c.req.header("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return unauthorizedMcpResponse(c);
  }

  try {
    const requestState = await clerkClient.authenticateRequest(c.req.raw, {
      acceptsToken: "oauth_token",
    });

    if (!requestState.isAuthenticated) {
      return unauthorizedMcpResponse(c);
    }
  } catch {
    return unauthorizedMcpResponse(c);
  }

  console.log("Token exists:", !!botToken);

  if (!botToken) {
    return c.json(
      {
        error: "Missing TELEGRAM_BOT_TOKEN in environment variables",
      },
      500
    );
  }

  const server = new McpServer({
    name: "sendkit-remote",
    version: "0.0.0",
  });

  server.tool(
    "telegram",
    "Send a Telegram message.",
    telegramMessageInputSchema.shape,
    async (input) => {
      console.log("📩 Tool called");
      console.log(input);

      try {
        const result = await sendTelegramMessage({
          ...input,
          botToken,
        });

        console.log("✅ Telegram sent");
        console.log(result);

        return {
          content: [
            {
              type: "text",
              text: `Sent Telegram message ${result.messageId} to chat ${result.chatId}`,
            },
          ],
          structuredContent: result,
        };
      } catch (err) {
        console.error("❌ Telegram Error");
        console.error(err);
        throw err;
      }
    }
  );

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);

  try {
    return await transport.handleRequest(c.req.raw);
  } finally {
    await server.close();
  }
}

// Main MCP communications endpoint
app.all("/mcp", handleMcpRequest);

// Some clients post to the configured base URL instead of appending /mcp.
app.post("/", handleMcpRequest);

app.notFound((c) => {
  return c.json(
    {
      error: "Not found",
    },
    404
  );
});

const port = Number(process.env.PORT ?? 3000);

console.log(`🚀 Server listening on port ${port}`);

export default {
  port,
  fetch: (req: Request) => {
    const url = new URL(req.url);

    // Fix headers mapping securely
    const forwardedProto = req.headers.get("x-forwarded-proto");
    const forwardedHost = req.headers.get("x-forwarded-host");

    if (forwardedProto) {
      url.protocol = forwardedProto.endsWith(":")
        ? forwardedProto
        : `${forwardedProto}:`;
    }
    if (forwardedHost) url.host = forwardedHost;

    return app.fetch(new Request(url.toString(), req));
  },
};
