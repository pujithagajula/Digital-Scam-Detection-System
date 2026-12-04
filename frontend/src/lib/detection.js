const messageRules = [
  {
    phrase: /\bdigital arrest\b|\bunder arrest\b|\bpolice case\b|\bcbi\b|\bcourt order\b/i,
    reason: "Mentions arrest, police, or a court to create fear or impersonate authorities.",
    score: 3,
  },
  {
    phrase: /\botp\b|\bone.time password\b|\bverification code\b/i,
    reason: "Requests an OTP or verification code. Never share these with anyone.",
    score: 3,
  },
  {
    phrase: /\bpay now\b|\bpay immediately\b|\btransfer money\b|\bsend money\b|\bpayment demanded\b/i,
    reason: "Pressures you to make an urgent payment or transfer.",
    score: 3,
  },
  {
    phrase: /\baccount (?:blocked|suspended|will be closed)\b|\bkyc.{0,20}(?:expire|update)\b/i,
    reason: "Uses an account-blocking or urgent KYC warning.",
    score: 2,
  },
  {
    phrase: /\bkeep (?:this )?secret\b|\bdon't tell anyone\b|\bdo not disconnect\b/i,
    reason: "Tries to isolate you or stop you from asking someone you trust for help.",
    score: 2,
  },
  {
    phrase: /\bprize\b|\blottery\b|\bclaim your reward\b|\bwon a\b/i,
    reason: "Promises a prize or reward that may be used to obtain money or personal details.",
    score: 1,
  },
];

const shorteners = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "is.gd",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
]);

const trustedBrandLabels = new Set([
  "amazon",
  "apple",
  "axis",
  "facebook",
  "google",
  "hdfc",
  "icici",
  "instagram",
  "irctc",
  "microsoft",
  "netflix",
  "paypal",
  "sbi",
  "uidai",
  "whatsapp",
]);

const multiLabelSuffixes = ["co.in", "com.in", "gov.in", "org.in", "net.in", "ac.in", "co.uk", "org.uk", "gov.uk", "com.au", "co.nz"];

function getRisk(score) {
  if (score >= 4) return "High Risk";
  if (score >= 2) return "Suspicious";
  return "Safe";
}

function findLinks(text) {
  return text.match(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi) || [];
}

export function scanMessage(text) {
  const reasons = messageRules
    .filter((rule) => rule.phrase.test(text))
    .map((rule) => rule.reason);
  const links = findLinks(text);
  let score = messageRules
    .filter((rule) => rule.phrase.test(text))
    .reduce((total, rule) => total + rule.score, 0);

  if (links.length) {
    reasons.push("Contains a link. Check its destination independently before opening it.");
    score += 1;
  }

  if (!reasons.length) {
    reasons.push("No configured warning phrases were found. This does not prove the message is safe.");
  }

  return { risk: getRisk(score), reasons, links };
}

export function scanUrl(value) {
  const reasons = [];
  const input = value.trim();
  let score = 0;
  let parsed;

  try {
    parsed = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      reasons.push("Uses a non-web protocol. Do not enter credentials or open it.");
      score += 3;
    }
  } catch {
    return {
      risk: "Suspicious",
      reasons: ["This does not look like a valid web address. Check it carefully and do not open it."],
      advice: "Only visit a website by typing its known official address yourself.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const labels = host.split(".");
  if (parsed.protocol === "http:") {
    reasons.push("Does not use HTTPS encryption. This alone does not confirm a scam.");
    score += 1;
  }
  if (shorteners.has(host)) {
    reasons.push("Uses a shortened link that hides the final destination.");
    score += 2;
  }
  if (host.startsWith("xn--") || labels.some((label) => label.startsWith("xn--"))) {
    reasons.push("Contains an internationalized domain label that can resemble another name.");
    score += 3;
  }
  if (host.includes("@") || parsed.username || parsed.password) {
    reasons.push("Contains a user-info section that can disguise the actual destination.");
    score += 3;
  }
  if (host.split(".").length >= 5) {
    reasons.push("Has an unusually deep subdomain structure. Verify the registered domain.");
    score += 1;
  }
  const suffix = multiLabelSuffixes.find((candidate) => host.endsWith(`.${candidate}`));
  const suffixLength = suffix ? suffix.split(".").length : 1;
  const registeredLabel = labels[labels.length - suffixLength - 1] || "";
  const brandInOtherLabel = labels
    .slice(0, -suffixLength)
    .some((label) => [...trustedBrandLabels].some((brand) => label === brand || label.startsWith(`${brand}-`) || label.endsWith(`-${brand}`)));
  if (brandInOtherLabel && !trustedBrandLabels.has(registeredLabel)) {
    reasons.push("Uses a familiar organization name on a different registered domain. Verify the official address independently.");
    score += 2;
  }
  if (/\b(login|verify|secure|account|update|bank|kyc|claim|urgent)\b/i.test(`${host}${parsed.pathname}`)) {
    reasons.push("Uses words often seen in credential or urgent-action lures. This is not proof of fraud.");
    score += 1;
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    reasons.push("Uses a raw IP address instead of a recognizable domain name.");
    score += 2;
  }
  if (!reasons.length) {
    reasons.push("No configured URL warning patterns were found. This does not prove the site is safe.");
  }

  return {
    risk: getRisk(score),
    reasons,
    advice: "Do not open a suspicious link. Visit the organization using its official app or a web address you type yourself.",
  };
}

const callRules = [
  { pattern: /\b(digital arrest|arrest|police|cbi|customs|court)\b/i, score: 3, reason: "The caller may be impersonating law enforcement or threatening arrest." },
  { pattern: /\b(otp|verification code|password|pin)\b/i, score: 3, reason: "The caller asked for an OTP, password, PIN, or verification code." },
  { pattern: /\b(transfer|payment|pay now|send money|bank account)\b/i, score: 3, reason: "The caller demanded money or a bank transfer." },
  { pattern: /\b(video call|stay on the line|do not disconnect|keep secret)\b/i, score: 2, reason: "The caller tried to keep you on the line or prevent you from seeking help." },
  { pattern: /\b(threat|urgent|immediately|warrant)\b/i, score: 1, reason: "The caller used pressure, urgency, or threats." },
];

export function scanCall(description) {
  const matches = callRules.filter((rule) => rule.pattern.test(description));
  const score = matches.reduce((total, rule) => total + rule.score, 0);
  return {
    risk: getRisk(score),
    reasons: matches.length
      ? matches.map((rule) => rule.reason)
      : ["No configured warning indicators were found in this description. This does not prove a caller is genuine."],
  };
}
