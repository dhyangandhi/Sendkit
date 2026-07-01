#!/usr/bin/env node
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { telegramMessageInputSchema, sendTelegramMessage } from "@dhyangandhi1/sendkit-core";

type TelegramMessageInput = z.infer<typeof telegramMessageInputSchema>;

const server = new McpServer({
  name: "sendkit-local",
  version: "0.0.0",
});

function getTelegramBotToken() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is required. Configure it in your MCP client environment.");
  }

  return token;
}

server.registerTool(
  "telegram",
  {
    title: "Telegram",
    description: "Send a Telegram message.",
    inputSchema: telegramMessageInputSchema.shape,
  },
  async (input: TelegramMessageInput) => {
    try {
      const token = getTelegramBotToken();

      const result = await sendTelegramMessage({
        ...input,
        botToken: token,
      });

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
      console.error(err);
      throw err;
    }
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
