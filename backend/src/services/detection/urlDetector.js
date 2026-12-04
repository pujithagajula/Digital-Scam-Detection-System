import { analyzeUrl } from "./urlAnalyzer.js";

const RECOMMENDATIONS = [
  "Do not open a suspicious link. Visit the organization using its official app or an address you type yourself.",
  "A rule-based check is only indicative; verify unexpected requests through a separate trusted channel.",
];

export function detectUrl(value) {
  const analysis = analyzeUrl(value);
  const hardWarning = analysis.indicators.some((item) => (
    item.includes("shortened URL")
    || item.includes("internationalized domain")
    || item.includes("credentials")
    || item.includes("different registered domain")
    || item.includes("IP address")
    || item.includes("unusual characters")
    || item.includes("complete public website domain")
    || item.includes("non-web protocol")
  ));
  const riskScore = hardWarning ? Math.max(25, analysis.score) : analysis.score;
  const reasons = analysis.indicators.length
    ? analysis.indicators
    : ["No configured URL warning patterns were found. This does not prove that the site is safe."];

  return {
    url: analysis.url,
    riskScore,
    riskLevel: riskScore >= 60 ? "HIGH_RISK" : riskScore >= 25 ? "SUSPICIOUS" : "SAFE",
    detectedKeywords: [
      ...(analysis.isShortened ? ["shortened URL"] : []),
      ...(analysis.indicators.some((item) => item.includes("registered domain")) ? ["misleading domain"] : []),
      ...(analysis.indicators.some((item) => item.includes("IP address")) ? ["IP-based URL"] : []),
      ...(analysis.indicators.some((item) => item.includes("unusual characters")) ? ["unusual URL characters"] : []),
      ...(analysis.indicators.some((item) => item.includes("non-web protocol")) ? ["non-web protocol"] : []),
    ],
    reasons,
    recommendations: RECOMMENDATIONS,
  };
}
