export function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function formatTimestamp(epoch) {
  return new Date(epoch * 1000).toUTCString();
}

export function truncate(text, max = 3500) {
  if (!text || text.length <= max) return text || "(empty)";
  return `${text.slice(0, max)}\n\n… (truncated)`;
}

export function htmlToPlainText(html) {
  if (!html) return "";

  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function getEmailBody(email) {
  if (email.text_content?.trim()) {
    return email.text_content.trim();
  }
  if (email.html_content?.trim()) {
    return htmlToPlainText(email.html_content);
  }
  return "(empty body)";
}
