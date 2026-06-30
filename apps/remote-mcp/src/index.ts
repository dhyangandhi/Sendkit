import { Hono } from "hono";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
  sendTelegramMessage,
  telegramMessageInputSchema,
} from "sendkit-core";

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

app.post("/mcp", async (c) => {
  console.log("📨 MCP Request Received");

  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  console.log("Token exists:", !!botToken);

  if (!botToken) {
    return c.json(
      {
        error: "Missing TELEGRAM_BOT_TOKEN",
      },
      500
    );
  }

  const server = new McpServer({
    name: "sendkit-remote",
    version: "0.0.0",
  });

  server.registerTool(
    "telegram",
    {
      title: "Telegram",
      description: "Send a Telegram message.",
      inputSchema: telegramMessageInputSchema.shape,
    },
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
});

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
  fetch: app.fetch,
};