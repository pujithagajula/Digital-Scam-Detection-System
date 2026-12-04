import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import FeatureCard from "../components/FeatureCard.jsx";
import Icon from "../components/Icons.jsx";
import { getScanHistory } from "../services/api.js";

function riskLabel(riskLevel) {
  if (riskLevel === "HIGH_RISK") return "High Risk";
  if (riskLevel === "SUSPICIOUS") return "Suspicious";
  return "Safe";
}

function riskTone(riskLevel) {
  if (riskLevel === "HIGH_RISK") return "high";
  if (riskLevel === "SUSPICIOUS") return "warning";
  return "safe";
}

function typeLabel(scanType) {
  if (scanType === "MESSAGE") return "Message";
  if (scanType === "URL") return "Link";
  return "Call";
}

export default function DashboardPage() {
  const [history, setHistory] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getScanHistory({ page: 1, limit: 10 });
      setHistory(response.scans);
      setTotal(response.pagination.total);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const highRisk = history.filter((item) => item.riskLevel === "HIGH_RISK").length;
  const recent = history.slice(0, 3);

  return (
    <>
      <section className="welcome-banner"><div className="welcome-copy"><div className="welcome-badge"><Icon name="spark" size={14} /> YOUR SAFETY, YOUR PACE</div><h2>It's okay to take<br />a moment before you act.</h2><p>Not sure about a message, call or link? Check it here — and talk to someone you trust.</p><Link className="button button-white" to="/app/scan/message">Check a message <Icon name="arrow" size={16} /></Link></div><div className="welcome-art"><div className="welcome-ring ring-a" /><div className="welcome-ring ring-b" /><div className="welcome-shield"><Icon name="shield" size={52} /></div><span className="welcome-spark spark-a">✦</span><span className="welcome-spark spark-b">✧</span></div></section>
      <section className="stats-row" aria-label="Your activity"><div className="stat-card"><span className="stat-icon stat-cyan"><Icon name="spark" /></span><div><span className="stat-label">Checks in your history</span><strong>{loading ? "…" : total}</strong></div><span className="stat-note">All scan types</span></div><div className="stat-card"><span className="stat-icon stat-orange"><Icon name="shield" /></span><div><span className="stat-label">High-risk recent checks</span><strong>{loading ? "…" : highRisk}</strong></div><span className="stat-note">Latest 10 checks</span></div><div className="stat-card"><span className="stat-icon stat-green"><Icon name="lock" /></span><div><span className="stat-label">Your data</span><strong className="stat-private">Private</strong></div><span className="stat-note">Saved to your account</span></div></section>
      <div className="dashboard-section-heading"><div><h2>What would you like to check?</h2><p>Choose the option that fits what happened.</p></div></div>
      <section className="feature-grid"><FeatureCard description="Check an SMS or WhatsApp message for common scam tactics." icon="message" title="A message" to="/app/scan/message" /><FeatureCard description="Inspect a link safely — we never open the website." icon="link" title="A website link" to="/app/scan/link" tone="blue" /><FeatureCard description="Describe a suspicious call and review common red flags." icon="phone" title="A phone call" to="/app/scan/call" tone="purple" /></section>
      <section className="dashboard-bottom">
        <div className="panel recent-panel"><div className="panel-heading"><div><h3>Recent checks</h3><p>Your latest activity in this account</p></div><Link to="/app/history">View history <Icon name="chevron" size={15} /></Link></div>
          {loading ? <p className="history-state" role="status">Loading recent checks...</p>
            : error ? <div className="history-error" role="alert"><p>{error}</p><button className="history-retry" onClick={refreshHistory} type="button">Try again</button></div>
              : recent.length ? <div className="recent-list">{recent.map((item) => {
                const label = riskLabel(item.riskLevel);
                const tone = riskTone(item.riskLevel);
                return <div className="recent-row" key={item.id}><span className={`recent-icon recent-${tone}`}><Icon name={item.scanType === "MESSAGE" ? "message" : item.scanType === "URL" ? "link" : "phone"} size={17} /></span><div className="recent-detail"><strong>{typeLabel(item.scanType)} check</strong><span>{item.inputSummary}</span></div><span className={`risk-pill risk-${tone}`}>{label}</span></div>;
              })}</div>
                : <div className="recent-empty"><span className="empty-clock"><Icon name="clock" size={20} /></span><div><strong>No checks yet</strong><span>Your results will appear here as you use the checkers.</span></div></div>}
        </div>
        <div className="tip-card"><div className="tip-card-top"><span><Icon name="spark" size={17} /></span> A QUICK REMINDER</div><h3>Real officials won't ask for your OTP.</h3><p>Never share a one-time password, PIN or screen-sharing access with someone who calls or messages you.</p><Link to="/app/safety">More safety tips <Icon name="arrow" size={15} /></Link></div>
      </section>
    </>
  );
}
