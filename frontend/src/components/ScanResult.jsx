export default function ScanResult({ result }) {
  if (!result) return null;
  const riskLabel = result.riskLevel === "HIGH_RISK"
    ? "High Risk"
    : result.riskLevel === "SUSPICIOUS"
      ? "Suspicious"
      : result.riskLevel === "SAFE"
        ? "Safe"
        : result.risk;
  const tone = riskLabel === "High Risk" ? "high" : riskLabel === "Suspicious" ? "warning" : "safe";
  return (
    <section className={`result-card result-${tone}`} aria-live="polite">
      <div className="result-top">
        <span className={`risk-pill risk-${tone}`}><span className="risk-dot" />{riskLabel}</span>
        <span className="result-caption">Rule-based check · Indicative only</span>
      </div>
      {Number.isInteger(result.riskScore) && <div className="risk-score"><strong>{result.riskScore}</strong><span>/ 100 risk score</span></div>}
      <h3>{riskLabel === "Safe" ? "No configured warning signs found" : "Please pause before you respond"}</h3>
      {result.detectedKeywords?.length > 0 && (
        <div className="detected-keywords"><strong>Warning signs found</strong><div>{result.detectedKeywords.map((keyword) => <span key={keyword}>{keyword}</span>)}</div></div>
      )}
      <ul className="reason-list">{result.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
      {result.advice && <p className="result-advice">{result.advice}</p>}
      {result.recommendations?.length > 0 && (
        <div className="recommendations"><strong>What to do next</strong><ul>{result.recommendations.map((recommendation) => <li key={recommendation}>{recommendation}</li>)}</ul></div>
      )}
      {result.links?.length > 0 && (
        <div className="detected-links"><strong>Links found in this message</strong>{result.links.map((link) => <code key={link}>{link}</code>)}</div>
      )}
      <p className="result-disclaimer">No automated check can guarantee that something is safe. When in doubt, verify using an official number or website.</p>
    </section>
  );
}
