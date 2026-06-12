function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getBaseUrl() {
  return requireEnv("BASE_URL").replace(/\/$/, "");
}

export function getBotToken() {
  return requireEnv("TELEGRAM_BOT_TOKEN");
}

export function getAllowedUserIds() {
  const raw = process.env.ALLOWED_USER_IDS || "";
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

export function isUserAllowed(userId) {
  const allowed = getAllowedUserIds();
  if (allowed.length === 0) return true;
  return allowed.includes(Number(userId));
}

export function getAllowedDomains() {
  const raw = process.env.ALLOWED_DOMAINS || "";
  return raw
    .split(",")
    .map((domain) => domain.trim().toLowerCase())
    .filter(Boolean);
}
