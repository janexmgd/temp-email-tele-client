import "dotenv/config";
import { createBot } from "./lib/bot.js";

const bot = createBot();

await bot.telegram.deleteWebhook({ drop_pending_updates: true });

bot.launch().then(() => {
  console.log("Bot running in polling mode (local development)");
  console.log("Press Ctrl+C to stop");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
