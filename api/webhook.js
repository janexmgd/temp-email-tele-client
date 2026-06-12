import { createBot } from "../lib/bot.js";

const bot = createBot();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(200).json({ ok: true, message: "Temp Mail Telegram Bot webhook" });
    return;
  }

  try {
    await bot.handleUpdate(req.body, res);
  } catch (error) {
    console.error("Webhook error:", error);
    if (!res.headersSent) {
      res.status(200).end();
    }
  }
}
