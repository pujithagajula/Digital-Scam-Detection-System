import { isIP } from "node:net";

const SHORTENED_HOSTS = new Set([
  "bit.ly",
  "cutt.ly",
  "is.gd",
  "rb.gy",
  "shorturl.at",
  "t.co",
  "tinyurl.com",
]);

const KNOWN_BRANDS = new Set([
  "amazon", "apple", "axis", "facebook", "google", "hdfc", "icici",
  "instagram", "irctc", "microsoft", "netflix", "paypal", "sbi",
  "uidai", "whatsapp",
]);

const MULTI_LABEL_SUFFIXES = [
  "co.in", "com.in", "gov.in", "org.in", "net.in", "ac.in",
  "co.uk", "org.uk", "gov.uk", "com.au", "co.nz",
];

const TRAILING_PUNCTUATION = /[.,!?;:'")\]}]+$/;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const UNUSUAL_CHARACTERS = /[\\<>{}|^`\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/;

export function extractUrls(message) {
  return [...message.matchAll(URL_PATTERN)]
    .map((match) => match[0].replace(TRAILING_PUNCTUATION, ""))
    .filter(Boolean);
}

function isBrandLookalike(host) {
  const labels = host.split(".");
  const suffix = MULTI_LABEL_SUFFIXES.find((candidate) => host.endsWith(`.${candidate}`));
  const suffixLabelCount = suffix ? suffix.split(".").length : 1;
  const registeredLabelIndex = labels.length - suffixLabelCount - 1;
  if (registeredLabelIndex < 0) return false;

  const registeredLabel = labels[registeredLabelIndex];
  const registeredTokens = registeredLabel.split(/[-\d]+/).filter(Boolean);
  const brandOutsideRegisteredDomain = labels
    .filter((_label, index) => index !== registeredLabelIndex && index < labels.length - suffixLabelCount)
    .some((label) => [...KNOWN_BRANDS].some((brand) => (
      label === brand || label.startsWith(`${brand}-`) || label.endsWith(`-${brand}`)
    )));

  const brandInMisleadingDomain = !KNOWN_BRANDS.has(registeredLabel)
    && [...KNOWN_BRANDS].some((brand) => registeredTokens.includes(brand));
  return brandOutsideRegisteredDomain || brandInMisleadingDomain;
}

export function analyzeUrl(value) {
  const input = value.trim();
  const normalized = /^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      url: input,
      isShortened: false,
      suspicious: true,
      score: 35,
      indicators: ["URL could not be parsed reliably; verify it without opening it."],
    };
  }

  const host = parsed.hostname.toLowerCase();
  const labels = host.split(".");
  const indicators = [];
  let score = 0;
  const ipVersion = isIP(host.replace(/^\[|\]$/g, ""));

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    indicators.push("Uses a non-web protocol.");
    score += 30;
  }
  if (parsed.protocol === "http:") {
    indicators.push("Does not use HTTPS encryption.");
    score += 8;
  }
  if (UNUSUAL_CHARACTERS.test(input)) {
    indicators.push("Contains unusual characters that can obscure how the address is read.");
    score += 20;
  }
  if (!host || (!ipVersion && (!host.includes(".") || labels.some((label) => (
    !label || label.length > 63 || !/^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label)
  ))))) {
    indicators.push("Does not use a typical, complete public website domain.");
    score += 25;
  }

  const isShortened = SHORTENED_HOSTS.has(host);
  if (isShortened) {
    indicators.push("Uses a shortened URL that hides its destination.");
    score += 25;
  }
  if (labels.some((label) => label.startsWith("xn--"))) {
    indicators.push("Contains an internationalized domain label that can resemble another name.");
    score += 25;
  }
  if (parsed.username || parsed.password || host.includes("@")) {
    indicators.push("Contains URL credentials that can disguise its destination.");
    score += 30;
  }
  if (labels.length >= 5) {
    indicators.push("Has an unusually deep subdomain structure.");
    score += 10;
  }
  if (isBrandLookalike(host)) {
    indicators.push("Uses a familiar organization name on a different registered domain.");
    score += 25;
  }
  if (ipVersion) {
    indicators.push("Uses a raw IP address instead of a recognizable domain.");
    score += 20;
  }
  if (/\b(login|verify|secure|account|update|bank|kyc|claim|urgent)\b/i.test(`${host}${parsed.pathname}`)) {
    indicators.push("Contains words commonly used in account or urgent-action lures.");
    score += 10;
  }
  if (parsed.port && !["80", "443"].includes(parsed.port)) {
    indicators.push("Uses a non-standard web port.");
    score += 15;
  }

  return {
    url: input,
    isShortened,
    suspicious: indicators.length > 0,
    score: Math.min(score, 100),
    indicators,
  };
}
