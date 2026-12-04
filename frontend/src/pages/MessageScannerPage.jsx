import { useCallback, useEffect, useState } from "react";
import Icon from "../components/Icons.jsx";
import ScanResult from "../components/ScanResult.jsx";
import { detectMessage, getMessageScanHistory } from "../services/api.js";

function formatScanDate(value) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function MessageScannerPage() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await getMessageScanHistory();
      setHistory(response.scans);
    } catch (requestError) {
      setHistoryError(requestError.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError("Please enter a message to check.");
      setResult(null);
      return;
    }
    if (trimmed.length > 5000) {
      setError("Please keep your message under 5,000 characters.");
      setResult(null);
      return;
    }

    setError("");
    setLoading(true);
    setResult(null);
    try {
      const response = await detectMessage(trimmed);
      setResult(response.scan);
      await refreshHistory();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="scanner-grid">
      <section className="panel scanner-panel">
        <div className="panel-icon"><Icon name="message" /></div>
        <h2>Is this message trying to trick me?</h2>
        <p className="panel-description">Paste a suspicious SMS or WhatsApp message. We check common warning signs and explain them clearly.</p>
        <form className="scan-form" onSubmit={handleSubmit}>
          <label htmlFor="message-scan-input">Message text</label>
          <textarea
            id="message-scan-input"
            maxLength={5000}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Paste or type the suspicious SMS or chat message here..."
            rows={8}
            value={message}
          />
          <div className="input-meta"><span>Checked securely by the authenticated detection service.</span><span>{message.length}/5,000</span></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary scan-submit" disabled={loading} type="submit">
            <Icon name="spark" size={18} />{loading ? "Checking message..." : "Scan Message"}
          </button>
        </form>
        <div className="privacy-note"><Icon name="lock" size={16} /><span>The original message is analyzed for this request and is not saved. Only its length and scan findings are stored in your history. Do not include passwords or private details.</span></div>
      </section>
      <div className="scanner-side">
        {loading ? (
          <div className="panel scanner-empty scan-loading" role="status"><span className="loading-spinner" /><h3>Checking for warning signs...</h3><p>Your message is being analyzed. Please wait.</p></div>
        ) : result ? (
          <ScanResult result={result} />
        ) : (
          <div className="panel scanner-empty"><div className="empty-illustration"><Icon name="shield" size={35} /></div><h3>Ready when you are</h3><p>Your result will appear here with a score, warning signs and practical next steps.</p><div className="empty-check"><span>01</span>Look for common scam patterns</div><div className="empty-check"><span>02</span>Understand why they may be risky</div><div className="empty-check"><span>03</span>Choose a safer next step</div></div>
        )}
        <div className="note-banner"><strong>Remember</strong><span>Rule-based results are indicative, not a guarantee. Never open suspicious links or share an OTP.</span></div>
        <section className="panel message-history">
          <div className="panel-heading"><div><h3>Previous message checks</h3><p>Private to your signed-in account</p></div><button className="history-refresh" disabled={historyLoading} onClick={refreshHistory} type="button" aria-label="Refresh previous checks"><Icon name="clock" size={15} /></button></div>
          {historyLoading ? <p className="message-history-state">Loading recent checks...</p>
            : historyError ? <div className="message-history-state"><p className="form-error" role="alert">{historyError}</p><button className="history-retry" onClick={refreshHistory} type="button">Try again</button></div>
              : history.length === 0 ? <p className="message-history-state">No previous message checks yet.</p>
                : <div className="message-history-list">{history.map((item) => {
                  const tone = item.riskLevel === "HIGH_RISK" ? "high" : item.riskLevel === "SUSPICIOUS" ? "warning" : "safe";
                  const label = item.riskLevel === "HIGH_RISK" ? "High Risk" : item.riskLevel === "SUSPICIOUS" ? "Suspicious" : "Safe";
                  return <article className="message-history-row" key={item.id}>
                    <span className={`risk-pill risk-${tone}`}>{label} · {item.riskScore}/100</span>
                    <span className="message-history-summary">{item.inputSummary}</span>
                    <time dateTime={item.createdAt}>{formatScanDate(item.createdAt)}</time>
                  </article>;
                })}</div>}
        </section>
      </div>
    </div>
  );
}
