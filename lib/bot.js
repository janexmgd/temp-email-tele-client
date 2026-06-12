import { Telegraf, Markup } from "telegraf";
import { getBotToken, isUserAllowed } from "./config.js";
import {
  deleteAllEmails,
  deleteEmail,
  generateTempEmail,
  getGeneratableDomains,
  getEmailById,
  getEmailCount,
  getEmails,
} from "./email-api.js";
import {
  escapeHtml,
  formatTimestamp,
  getEmailBody,
  truncate,
} from "./utils.js";

const HELP_TEXT = `
<b>Temp Mail Bot</b>

Generate disposable email addresses and read incoming messages.

<b>Commands</b>
/start — Show this help message
/new — Generate a new temporary email
/inbox &lt;email&gt; — List messages for an address
/read &lt;id&gt; — Read a message by ID
/domains — Show supported domains
/delete &lt;email&gt; — Delete all messages for an address
/me — Show your Telegram user ID

<b>Tip:</b> After /new, use the inline buttons to refresh the inbox or open a message.
`.trim();

function inboxKeyboard(email) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("Refresh Inbox", `inbox:${email}`),
      Markup.button.callback("Delete All", `delall:${email}`),
    ],
  ]);
}

function emailListKeyboard(emails) {
  const rows = emails.slice(0, 8).map((email) => [
    Markup.button.callback(
      truncate(email.subject || "(no subject)", 30),
      `read:${email.id}`
    ),
  ]);

  rows.push([
    Markup.button.callback("Refresh", `inbox:${emails[0]?.to_address || ""}`),
  ]);

  return Markup.inlineKeyboard(rows);
}

async function tryDeleteMessage(ctx) {
  try {
    if (ctx.callbackQuery?.message) {
      await ctx.deleteMessage();
    }
  } catch {
    // Message may already be deleted or is too old to delete.
  }
}

async function sendOrEdit(ctx, text, markup, edit = false) {
  const extra = markup ? { ...markup } : {};

  if (edit && ctx.callbackQuery?.message) {
    try {
      await ctx.editMessageText(text, extra);
      return;
    } catch (error) {
      const description = error.response?.description || error.message || "";
      if (description.includes("message is not modified")) {
        return;
      }
      await tryDeleteMessage(ctx);
    }
  }

  await ctx.reply(text, extra);
}

function buildInboxText(emailAddress, count, emails, prefix = "") {
  const header = prefix ? `${prefix}\n\n` : "";

  if (!emails.length) {
    return (
      `${header}📭 Inbox\n${emailAddress}\n\nNo messages yet (${count} total).`
    );
  }

  const lines = emails.map(
    (item, index) =>
      `${index + 1}. ${item.subject || "(no subject)"}\n` +
      `   From: ${item.from_address}\n` +
      `   ID: ${item.id}\n` +
      `   At: ${formatTimestamp(item.received_at)}`
  );

  return (
    `${header}📬 Inbox (${count} message${count === 1 ? "" : "s"})\n` +
    `${emailAddress}\n\n` +
    lines.join("\n\n")
  );
}

async function showInbox(ctx, emailAddress, { edit = false, prefix = "" } = {}) {
  const [listResult, countResult] = await Promise.all([
    getEmails(emailAddress, 10),
    getEmailCount(emailAddress),
  ]);

  if (!listResult.success) {
    const message =
      listResult.error?.message ||
      listResult.note?.supported_domains?.join(", ") ||
      "Failed to load inbox.";
    await sendOrEdit(ctx, `❌ ${message}`, null, edit);
    return;
  }

  const count = countResult.success ? countResult.result.count : listResult.result.length;
  const emails = listResult.result;
  const text = buildInboxText(emailAddress, count, emails, prefix);
  const markup = emails.length
    ? emailListKeyboard(emails)
    : inboxKeyboard(emailAddress);

  await sendOrEdit(ctx, text, markup, edit);
}

function buildEmailDetailText(email) {
  const body = getEmailBody(email);

  return (
    `📧 ${email.subject || "(no subject)"}\n\n` +
    `From: ${email.from_address}\n` +
    `To: ${email.to_address}\n` +
    `Received: ${formatTimestamp(email.received_at)}\n` +
    `ID: ${email.id}\n\n` +
    truncate(body)
  );
}

function emailDetailKeyboard(email) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("Delete", `delone:${email.id}:${email.to_address}`),
      Markup.button.callback("Back to Inbox", `inbox:${email.to_address}`),
    ],
  ]);
}

async function showEmailDetail(ctx, emailId, { edit = false } = {}) {
  const result = await getEmailById(emailId);

  if (!result.success) {
    await sendOrEdit(
      ctx,
      `❌ ${result.error?.message || "Message not found."}`,
      null,
      edit
    );
    return;
  }

  const email = result.result;
  await sendOrEdit(
    ctx,
    buildEmailDetailText(email),
    emailDetailKeyboard(email),
    edit
  );
}

export function createBot() {
  const bot = new Telegraf(getBotToken());

  bot.use(async (ctx, next) => {
    const userId = ctx.from?.id;
    if (!userId || !isUserAllowed(userId)) {
      await ctx.reply("⛔ You are not authorized to use this bot.");
      return;
    }
    return next();
  });

  bot.start(async (ctx) => {
    await ctx.reply(HELP_TEXT, { parse_mode: "HTML" });
  });

  bot.help(async (ctx) => {
    await ctx.reply(HELP_TEXT, { parse_mode: "HTML" });
  });

  bot.command("me", async (ctx) => {
    await ctx.reply(
      `Your Telegram user ID:\n<code>${ctx.from.id}</code>`,
      { parse_mode: "HTML" }
    );
  });

  bot.command("new", async (ctx) => {
    try {
      const email = await generateTempEmail();
      await ctx.reply(
        `✅ New temporary email\n\n${email}\n\nCopy this address and use it to sign up. Tap below to check incoming mail.`,
        inboxKeyboard(email)
      );
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.command("inbox", async (ctx) => {
    const email = ctx.message.text.split(/\s+/).slice(1).join(" ").trim();
    if (!email) {
      await ctx.reply("Usage: /inbox &lt;email&gt;", { parse_mode: "HTML" });
      return;
    }

    try {
      await showInbox(ctx, email);
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.command("read", async (ctx) => {
    const emailId = ctx.message.text.split(/\s+/)[1]?.trim();
    if (!emailId) {
      await ctx.reply("Usage: /read &lt;message_id&gt;", { parse_mode: "HTML" });
      return;
    }

    try {
      await showEmailDetail(ctx, emailId);
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.command("domains", async (ctx) => {
    try {
      const domains = await getGeneratableDomains();
      await ctx.reply(
        `<b>Available domains for generation</b>\n\n${domains.map((d) => `• <code>${escapeHtml(d)}</code>`).join("\n")}`,
        { parse_mode: "HTML" }
      );
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.command("delete", async (ctx) => {
    const email = ctx.message.text.split(/\s+/).slice(1).join(" ").trim();
    if (!email) {
      await ctx.reply("Usage: /delete &lt;email&gt;", { parse_mode: "HTML" });
      return;
    }

    try {
      const result = await deleteAllEmails(email);
      if (!result.success) {
        await ctx.reply(`❌ ${escapeHtml(result.error?.message || "Delete failed.")}`, {
          parse_mode: "HTML",
        });
        return;
      }

      await ctx.reply(
        `🗑 Deleted ${result.result.deleted_count} message(s) for ${email}.`
      );
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.action(/^inbox:(.+)$/, async (ctx) => {
    const email = ctx.match[1];
    await ctx.answerCbQuery("Refreshing inbox…");
    try {
      await showInbox(ctx, email, { edit: true });
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.action(/^read:(.+)$/, async (ctx) => {
    const emailId = ctx.match[1];
    await ctx.answerCbQuery();
    try {
      await showEmailDetail(ctx, emailId, { edit: true });
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.action(/^delall:(.+)$/, async (ctx) => {
    const email = ctx.match[1];
    await ctx.answerCbQuery("Deleting all messages…");
    try {
      const result = await deleteAllEmails(email);
      if (!result.success) {
        await sendOrEdit(
          ctx,
          `❌ ${result.error?.message || "Delete failed."}`,
          null,
          true
        );
        return;
      }

      await showInbox(ctx, email, {
        edit: true,
        prefix: `🗑 Deleted ${result.result.deleted_count} message(s).`,
      });
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  bot.action(/^delone:([^:]+):(.+)$/, async (ctx) => {
    const emailId = ctx.match[1];
    const inboxAddress = ctx.match[2];
    await ctx.answerCbQuery("Deleting message…");
    try {
      const result = await deleteEmail(emailId);
      if (!result.success) {
        await sendOrEdit(
          ctx,
          `❌ ${result.error?.message || "Delete failed."}`,
          null,
          true
        );
        return;
      }

      await showInbox(ctx, inboxAddress, {
        edit: true,
        prefix: "🗑 Message deleted.",
      });
    } catch (error) {
      await ctx.reply(`❌ ${escapeHtml(error.message)}`, { parse_mode: "HTML" });
    }
  });

  return bot;
}
