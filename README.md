# Temp Mail Telegram Bot

Telegram bot for disposable email, powered by [Temp Mail API](https://github.com/vwh/temp-mail) and deployable on Vercel.

## Features

- Generate temporary email addresses
- Check inbox and read messages
- Inline buttons to refresh inbox and open messages
- Allowed-user whitelist via environment variable
- English bot interface

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `BASE_URL` | Yes | Temp Mail API base URL (e.g. `https://api.barid.site`) |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from [@BotFather](https://t.me/BotFather) |
| `ALLOWED_USER_IDS` | No | Comma-separated Telegram user IDs. If empty, all users are allowed |
| `ALLOWED_DOMAINS` | No | Comma-separated domains used for `/new`. If empty, all API domains are used |
| `WEBHOOK_SECRET` | No | Secret query param for `/api/setup` |

## Local Development

The bot supports two modes:

### Option 1 — Polling (recommended for local)

No tunnel or webhook needed. Telegraf polls Telegram directly.

```bash
npm install
cp .env.example .env
# fill in BASE_URL, TELEGRAM_BOT_TOKEN, ALLOWED_USER_IDS, ALLOWED_DOMAINS
npm run dev
```

This deletes any existing webhook and starts the bot in polling mode.

### Option 2 — Webhook via Vercel CLI

```bash
npm install -g vercel
vercel dev
```

Then expose the local URL with a tunnel (ngrok, cloudflared) and call `/api/setup` with the public URL. Polling is simpler for day-to-day local testing.

## Deploy to Vercel

1. Push this repo to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel project settings
4. Deploy
5. Register the webhook:

```text
https://your-app.vercel.app/api/setup
```

If `WEBHOOK_SECRET` is set:

```text
https://your-app.vercel.app/api/setup?secret=your_secret
```

## Bot Commands

| Command | Description |
|---------|-------------|
| `/start` | Show help |
| `/new` | Generate a new temporary email |
| `/inbox <email>` | List messages |
| `/read <id>` | Read a message |
| `/domains` | Show supported domains |
| `/delete <email>` | Delete all messages for an address |
| `/me` | Show your Telegram user ID |

## Get Your Telegram User ID

Send `/me` to the bot, or message [@userinfobot](https://t.me/userinfobot), then add your ID to `ALLOWED_USER_IDS`.
