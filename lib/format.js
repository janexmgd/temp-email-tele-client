function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatTimestamp(epoch) {
  return new Date(epoch * 1000).toUTCString();
}

function truncate(text, max = 3500) {
  if (!text || text.length <= max) return text || "(empty)";
  return `${text.slice(0, max)}\n\n… (truncated)`;
}

module.exports = { escapeHtml, formatTimestamp, truncate };
