import { Command } from "commander";

type TelegramResponse = {
  ok: boolean;
  result?: {
    message_id?: number;
  };
  description?: string;
};

const program = new Command();

program
  .name("sendkit")
  .description("SendKit CLI")
  .command("telegram")
  .description("Send a Telegram message")
  .argument("<chatId>", "Telegram chat ID")
  .argument("<message>", "Message text to send")
  .action(async (chatId: string, message: string) => {
    try {
      const token = process.env.TELEGRAM_BOT_TOKEN;

      if (!token) {
        console.error("❌ Missing TELEGRAM_BOT_TOKEN environment variable.");
        process.exit(1);
      }

      if (!chatId) {
        console.error("❌ Missing Telegram chat ID.");
        process.exit(1);
      }

      if (!message) {
        console.error("❌ Missing Telegram message.");
        process.exit(1);
      }

      const url = `https://api.telegram.org/bot${token}/sendMessage`;

      console.log("Bot token loaded:", !!token);
      console.log("Bot token prefix:", token.substring(0, 10) + "...");
      console.log("Chat ID:", chatId);
      console.log("Request URL:", url.replace(token, "<TOKEN>"));

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
        }),
      });

      console.log("HTTP Status:", response.status);

      const raw = await response.text();
      console.log("Telegram Response:");
      console.log(raw);

      let data: TelegramResponse;

      try {
        data = JSON.parse(raw);
      } catch {
        console.error("❌ Telegram did not return valid JSON.");
        process.exit(1);
      }

      if (!response.ok || !data.ok) {
        console.error(
          `❌ Telegram API Error: ${data.description ?? response.statusText}`
        );
        process.exit(1);
      }

      console.log("✅ Message sent successfully!");

      if (data.result?.message_id) {
        console.log("Message ID:", data.result.message_id);
      }
    } catch (err) {
      console.error("Unexpected Error:");
      console.error(err);
      process.exit(1);
    }
  });

program.parseAsync(process.argv);


// https://api.telegram.org/bot8694207598:AAEcyigZrGk4yTTOvuae4uConzOfWN7pAJQ/sendUpdate