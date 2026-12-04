const RULES = [
  {
    id: "digital-arrest",
    pattern: /\bdigital[\s-]+arrest\b|\bunder\s+(?:a\s+)?digital\s+arrest\b/i,
    keyword: "digital arrest threat",
    reason: "Uses a digital-arrest claim to intimidate you; authorities do not conduct arrests over video or phone calls.",
    score: 50,
    recommendation: "End the call and contact the named agency through contact details you find independently.",
  },
  {
    id: "authority-impersonation",
    pattern: /\b(?:i am|i'm|calling|speaking|contacting|from|represent(?:ing|ative of))\b.{0,50}\b(?:police|cbi|central bureau of investigation|ed|enforcement directorate|customs|court|officer)\b|\b(?:fake|impersonat(?:e|ing|ion))\b.{0,35}\b(?:police|cbi|ed|officer|authority)\b/i,
    keyword: "claimed police / CBI / authority identity",
    reason: "The caller claims to represent law enforcement or another authority; an unsolicited claim cannot verify their identity.",
    score: 35,
    recommendation: "Do not rely on caller ID or a caller's claim. Hang up and contact the agency using an independently verified number.",
  },
  {
    id: "otp-request",
    pattern: /\b(?:otp|one[\s-]?time password|verification code)\b.{0,45}\b(?:share|send|tell|read|give|provide|confirm|asked|ask|request(?:ed)?|need|needed|required)\b|\b(?:share|send|tell|read|give|provide|confirm|asked|ask|request(?:ed)?|need|needed|required)\b.{0,45}\b(?:otp|one[\s-]?time password|verification code)\b/i,
    keyword: "OTP / verification code request",
    reason: "Requests a one-time password or verification code, which should never be shared with a caller.",
    score: 60,
    recommendation: "Never share an OTP, PIN, password, or verification code with anyone.",
  },
  {
    id: "bank-details-request",
    pattern: /\b(?:bank|account|card|debit card|credit card|ifsc)\b.{0,50}\b(?:details?|number|information|credentials|share|send|tell|provide|asked|request(?:ed)?|give)\b|\b(?:details?|number|information|credentials|share|send|tell|provide|asked|request(?:ed)?|give)\b.{0,50}\b(?:bank|account|card|debit card|credit card|ifsc)\b/i,
    keyword: "bank or card details request",
    reason: "Asks for banking, account, or card information.",
    score: 45,
    recommendation: "Do not share banking or card details. Contact your bank through its official app or the number on your card.",
  },
  {
    id: "urgent-money-demand",
    pattern: /\b(?:transfer|send|deposit|pay|move|wire)\b.{0,55}\b(?:money|funds|payment|rupees|rs\.?|inr|immediately|urgently|now)\b|\b(?:money|funds|payment|rupees|rs\.?|inr)\b.{0,55}\b(?:transfer|send|deposit|pay|move|wire)\b|\b(?:immediately|urgently|right now)\b.{0,55}\b(?:pay|transfer|send|deposit|money|funds)\b/i,
    keyword: "urgent money transfer demand",
    reason: "Pressures you to send or transfer money urgently.",
    score: 60,
    recommendation: "Pause and do not transfer money under pressure. Verify the request with someone you trust using a separate contact method.",
  },
  {
    id: "threatening-language",
    pattern: /\b(?:threat(?:en|ened|ening)?|warrant|arrest|custody|seize|legal action|criminal case|we will|you will be|consequences)\b/i,
    keyword: "threatening or coercive language",
    reason: "Uses threats or legal pressure to rush or frighten you.",
    score: 25,
    recommendation: "End the call if you feel pressured. Save any evidence and discuss it with someone you trust.",
  },
  {
    id: "isolation-pressure",
    pattern: /\b(?:do not|don't|never)\s+(?:disconnect|hang up|tell anyone|contact anyone)|\bkeep (?:this )?secret\b/i,
    keyword: "pressure to stay silent or on the line",
    reason: "Tries to isolate you or stop you from seeking independent help.",
    score: 20,
    recommendation: "You can end an unsolicited call and speak to a trusted person before taking any action.",
  },
];

const GENERAL_RECOMMENDATION = "If you are unsure, end the call and verify the request with the organization through an official channel.";

export function detectCall(description) {
  const matchedRules = RULES.filter((rule) => rule.pattern.test(description));
  const riskScore = Math.min(100, matchedRules.reduce((score, rule) => score + rule.score, 0));
  const reasons = matchedRules.length
    ? matchedRules.map((rule) => rule.reason)
    : ["No configured warning indicators were found in this description. This does not prove the caller is genuine."];

  return {
    riskLevel: riskScore >= 60 ? "HIGH_RISK" : riskScore >= 25 ? "SUSPICIOUS" : "SAFE",
    riskScore,
    detectedKeywords: matchedRules.map((rule) => rule.keyword),
    reasons,
    recommendations: matchedRules.length
      ? [...new Set(matchedRules.map((rule) => rule.recommendation))]
      : [GENERAL_RECOMMENDATION],
  };
}
