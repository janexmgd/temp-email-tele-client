import { createBot } from "../lib/bot.js";

export default async function handler(req, res) {
  const secret = process.env.WEBHOOK_SECRET;
  if (secret && req.query.secret !== secret) {
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const webhookUrl = `${proto}://${host}/api/webhook`;

  try {
    const bot = createBot();
    await bot.telegram.setWebhook(webhookUrl);
    const info = await bot.telegram.getWebhookInfo();

    res.status(200).json({
      ok: true,
      webhookUrl,
      info,
    });
  } catch (error) {
    console.error("Setup error:", error);
    res.status(500).json({ ok: false, error: error.message });
  }
}
