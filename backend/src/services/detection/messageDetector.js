import { analyzeUrl, extractUrls } from "./urlAnalyzer.js";

const RULES = [
  {
    id: "digital-arrest",
    pattern: /\bdigital[\s-]+arrest\b|\bunder\s+(?:a\s+)?digital\s+arrest\b/i,
    keyword: "digital arrest",
    reason: "Uses a digital-arrest claim, a tactic commonly used to intimidate and impersonate authorities.",
    recommendation: "End the conversation and independently contact the named agency using its official contact details.",
    score: 55,
  },
  {
    id: "authority-threat",
    pattern: /\b(?:fake\s+)?(?:police|cbi|ed|enforcement directorate|customs|court)\b.{0,90}\b(?:arrest|warrant|case|raid|action|investigation|custody|seize|threat|legal)\b|\b(?:arrest|warrant|case|raid|action|investigation|custody|seize|threat|legal)\b.{0,90}\b(?:police|cbi|ed|enforcement directorate|customs|court)\b/i,
    keyword: "police / CBI / ED threat",
    reason: "Combines an authority claim with threats or legal pressure.",
    recommendation: "Do not act on threats in an unsolicited message. Verify with the agency through an official channel.",
    score: 42,
  },
  {
    id: "otp-request",
    pattern: /\b(?:share|send|provide|tell|read|enter|verify|confirm|give|reply with)\b.{0,45}\b(?:otp|one[\s-]?time password|verification code)\b|\b(?:otp|one[\s-]?time password|verification code)\b.{0,45}\b(?:share|send|provide|tell|read|enter|verify|confirm|give)\b/i,
    keyword: "OTP / verification code request",
    reason: "Asks you to share or enter a one-time password or verification code.",
    recommendation: "Never share an OTP or verification code, even with someone claiming to be from a bank or government agency.",
    score: 42,
  },
  {
    id: "account-block",
    pattern: /\b(?:bank|account|card)\b.{0,45}\b(?:will be blocked|blocked|suspended|frozen|deactivated|closed)\b|\b(?:blocked|suspended|frozen|deactivated|closed)\b.{0,45}\b(?:bank|account|card)\b/i,
    keyword: "bank account blocking threat",
    reason: "Threatens to block, freeze, suspend, or close a bank account or card.",
    recommendation: "Do not use links or phone numbers in the message. Contact your bank through its official app or the number on your card.",
    score: 38,
  },
  {
    id: "kyc-update",
    pattern: /\bkyc\b.{0,55}\b(?:updat(?:e|ing)|verify|expire|expiry|suspend|block|complete|pending|required)\b|\b(?:updat(?:e|ing)|verify|expire|expiry|suspend|block|complete|pending|required)\b.{0,55}\bkyc\b/i,
    keyword: "KYC update / verification",
    reason: "Requests urgent KYC action or links KYC status to account access.",
    recommendation: "Check KYC status only through your bank's official app, website, or a branch you already know.",
    score: 25,
  },
  {
    id: "urgent-transfer",
    pattern: /\b(?:transfer|send|deposit|pay|wire|move)\b.{0,55}\b(?:money|funds|payment|rupees|rs\.?|inr)\b|\b(?:money|funds|payment|rupees|rs\.?|inr)\b.{0,55}\b(?:transfer|send|deposit|pay|wire|move)\b|\b(?:immediately|urgent(?:ly)?|right now|within \d+ hours?)\b.{0,65}\b(?:transfer|send|deposit|pay|money|funds)\b/i,
    keyword: "urgent money transfer",
    reason: "Pressures you to send, move, or deposit money urgently.",
    recommendation: "Pause before sending money. Confirm the request with someone you trust using a separate contact method.",
    score: 40,
  },
  {
    id: "investment-offer",
    pattern: /\b(?:guaranteed|risk[\s-]?free|sure[\s-]?shot|double your|quick|daily)\b.{0,55}\b(?:profit|return|investment|income|earnings)\b|\b(?:investment|profit|returns?)\b.{0,55}\b(?:guaranteed|risk[\s-]?free|double|assured|daily)\b/i,
    keyword: "guaranteed investment return",
    reason: "Promises unusually high, guaranteed, or risk-free investment returns.",
    recommendation: "Do not invest based on unsolicited promises. Verify the provider and offer with an independent, trusted source.",
    score: 35,
  },
  {
    id: "lottery-prize",
    pattern: /\b(?:lottery|prize|won|winner|reward|giveaway)\b.{0,70}\b(?:claim|fee|tax|payment|transfer|details|winner|won)\b|\b(?:claim|fee|tax|payment|transfer)\b.{0,70}\b(?:lottery|prize|reward|giveaway)\b|\byou have won\b/i,
    keyword: "lottery / prize claim",
    reason: "Claims you have won a prize or lottery, often followed by a request for money or information.",
    recommendation: "Treat unexpected prizes with caution. Do not pay a fee or provide banking details to claim a prize.",
    score: 32,
  },
  {
    id: "payment-demand",
    pattern: /\b(?:pay|payment|fee|fine|tax|charge)\b.{0,45}\b(?:immediately|urgent(?:ly)?|now|avoid|release|clear|unblock|penalty)\b|\b(?:immediately|urgent(?:ly)?|now)\b.{0,45}\b(?:pay|payment|fee|fine|tax|charge)\b/i,
    keyword: "urgent payment demand",
    reason: "Demands an urgent payment or fee to avoid a penalty or release a service or reward.",
    recommendation: "Do not pay through the message. Independently confirm any bill or penalty with the official organization.",
    score: 35,
  },
];

const URL_RECOMMENDATION = "Do not open suspicious links. Visit the organization using its official app or an address you type yourself.";
const GENERAL_RECOMMENDATION = "If you are unsure, pause and verify the request with the organization through an official channel.";

function unique(values) {
  return [...new Set(values)];
}

export function detectMessage(message) {
  const matchedRules = RULES.filter((rule) => rule.pattern.test(message));
  const urls = extractUrls(message).map(analyzeUrl);
  const suspiciousUrls = urls.filter((item) => item.suspicious);

  let riskScore = matchedRules.reduce((score, rule) => score + rule.score, 0);
  if (urls.length > 0) riskScore += 5;
  if (suspiciousUrls.length > 0) {
    riskScore += Math.min(35, suspiciousUrls.reduce((score, item) => score + Math.max(20, Math.ceil(item.score * 0.6)), 0));
  }
  riskScore = Math.min(100, riskScore);

  const riskLevel = riskScore >= 60 ? "HIGH_RISK" : riskScore >= 25 ? "SUSPICIOUS" : "SAFE";
  const reasons = matchedRules.map((rule) => rule.reason);
  if (urls.length > 0) {
    reasons.push(`Contains ${urls.length} URL${urls.length === 1 ? "" : "s"}; link destinations were inspected as text and not opened.`);
  }
  suspiciousUrls.forEach((item) => {
    item.indicators.forEach((indicator) => reasons.push(indicator));
  });
  if (reasons.length === 0) {
    reasons.push("No configured warning patterns were found. This does not prove that the message is safe.");
  }

  const recommendations = unique([
    ...matchedRules.map((rule) => rule.recommendation),
    ...(suspiciousUrls.length ? [URL_RECOMMENDATION] : []),
    ...(matchedRules.length === 0 && suspiciousUrls.length === 0 ? [GENERAL_RECOMMENDATION] : []),
  ]);

  return {
    riskLevel,
    riskScore,
    detectedKeywords: unique(matchedRules.map((rule) => rule.keyword)),
    reasons: unique(reasons),
    recommendations,
    urls: urls.map(({ url, isShortened, suspicious, score, indicators }) => ({
      url,
      isShortened,
      suspicious,
      riskScore: score,
      indicators,
    })),
  };
}
