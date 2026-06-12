import { getAllowedDomains, getBaseUrl } from "./config.js";

async function apiFetch(path, options = {}) {
  const res = await fetch(`${getBaseUrl()}${path}`, options);
  const data = await res.json();
  return { status: res.status, data };
}

export async function getDomains() {
  const { data } = await apiFetch("/domains");
  if (!data.success) {
    throw new Error(data.error?.message || "Failed to fetch domains");
  }
  return data.result;
}

export async function getGeneratableDomains() {
  const apiDomains = await getDomains();
  const allowed = getAllowedDomains();

  if (allowed.length === 0) {
    return apiDomains;
  }

  return apiDomains.filter((domain) =>
    allowed.includes(domain.toLowerCase())
  );
}

export async function getEmails(emailAddress, limit = 10, offset = 0) {
  const encoded = encodeURIComponent(emailAddress);
  const { data } = await apiFetch(
    `/emails/${encoded}?limit=${limit}&offset=${offset}`
  );
  return data;
}

export async function getEmailCount(emailAddress) {
  const encoded = encodeURIComponent(emailAddress);
  const { data } = await apiFetch(`/emails/count/${encoded}`);
  return data;
}

export async function getEmailById(emailId) {
  const { data } = await apiFetch(`/inbox/${emailId}`);
  return data;
}

export async function deleteAllEmails(emailAddress) {
  const encoded = encodeURIComponent(emailAddress);
  const { data } = await apiFetch(`/emails/${encoded}`, { method: "DELETE" });
  return data;
}

export async function deleteEmail(emailId) {
  const { data } = await apiFetch(`/inbox/${emailId}`, { method: "DELETE" });
  return data;
}

function generateRandomLocalPart(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export async function generateTempEmail() {
  const domains = await getGeneratableDomains();
  if (!domains.length) {
    throw new Error(
      "No generatable domains available. Check ALLOWED_DOMAINS in your environment."
    );
  }
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return `${generateRandomLocalPart()}@${domain}`;
}
