import {
  telegramMessageOptionSchema,
  telegramMessageOutputSchema,
  telegramSendMessageRequestSchema,
  telegramSendMessageResponseSchema,
  type TelegramMessageOption,
  type TelegramMessageOutput,
} from "./schemas";

export async function sendTelegramMessage(
  input: TelegramMessageOption
): Promise<TelegramMessageOutput> {
  const parsedInput = telegramMessageOptionSchema.parse(input);

  const requestBody = telegramSendMessageRequestSchema.parse({
    chat_id: parsedInput.chatId,
    text: parsedInput.message,
  });

  const response = await fetch(
    `https://api.telegram.org/bot${parsedInput.botToken}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    },
  );

  const data = telegramSendMessageResponseSchema.parse(
    await response.json(),
  );
  
  if (!response.ok || !data.ok || !data.result) {
    if (response.status === 404 && data.description === "Not Found") {
      throw new Error(
        `Telegram chat ${parsedInput.chatId} was not found for this bot. Ask the recipient to open the bot and send /start, then retry with that chat ID.`,
      );
    }

    throw new Error(data.description ?? "Telegram message request failed");
  }

  return telegramMessageOutputSchema.parse({
    ok: true,
    chatId: parsedInput.chatId,
    messageId: data.result.message_id,
  });
}
