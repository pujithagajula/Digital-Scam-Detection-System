import { useState } from "react";
import Icon from "./Icons.jsx";
import ScanResult from "./ScanResult.jsx";
import { detectCall, detectUrl } from "../services/api.js";

export default function ScannerForm({ title, description, label, placeholder, type, buttonLabel, helper }) {
  const [value, setValue] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError(type === "Link" ? "Please enter a website address to scan." : "Please describe what happened on the call.");
      setResult(null);
      return;
    }

    const maxLength = type === "Link" ? 2048 : 5000;
    if (trimmed.length > maxLength) {
      setError(`Please keep your entry under ${maxLength.toLocaleString()} characters.`);
      setResult(null);
      return;
    }

    setError("");
    setLoading(true);
    setResult(null);
    try {
      const response = type === "Link"
        ? await detectUrl(trimmed)
        : await detectCall(trimmed, phoneNumber.trim());
      const checked = response.scan;
      setResult(checked);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="scanner-grid">
      <section className="panel scanner-panel">
        <div className="panel-icon"><Icon name={type === "Link" ? "link" : "phone"} /></div>
        <h2>{title}</h2><p className="panel-description">{description}</p>
        <form className="scan-form" onSubmit={handleSubmit}>
          {type === "Call" && (
            <>
              <label htmlFor="phone-number">Phone number (optional)</label>
              <input
                autoComplete="off"
                id="phone-number"
                maxLength={24}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="Number shown on your phone"
                type="tel"
                value={phoneNumber}
              />
              <p className="field-hint">We do not look up, verify, or save this number.</p>
            </>
          )}
          <label htmlFor="scan-input">{label}</label>
          {type === "Link"
            ? <input autoComplete="off" id="scan-input" inputMode="url" maxLength={2048} onChange={(event) => setValue(event.target.value)} placeholder={placeholder} type="text" value={value} />
            : <textarea id="scan-input" maxLength={5000} onChange={(event) => setValue(event.target.value)} placeholder={placeholder} rows={7} value={value} />}
          <div className="input-meta"><span>{helper}</span><span>{value.length}/{type === "Link" ? "2,048" : "5,000"}</span></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary scan-submit" disabled={loading} type="submit">
            <Icon name="spark" size={18} />{loading ? "Checking..." : buttonLabel}
          </button>
        </form>
        <div className="privacy-note"><Icon name="lock" size={16} /><span>{type === "Link"
          ? "The address is analyzed by the authenticated service but is never opened or stored. Only its length and scan findings are saved."
          : "The description is analyzed by the authenticated service; only its length and scan findings are saved. The phone number is not looked up or stored. Never share an OTP or password."}</span></div>
      </section>
      <div className="scanner-side">
        {loading
          ? <div className="panel scanner-empty scan-loading" role="status"><span className="loading-spinner" /><h3>Checking for warning signs...</h3><p>Your entry is being analyzed. Please wait.</p></div>
          : result
            ? <ScanResult result={result} />
            : <div className="panel scanner-empty"><div className="empty-illustration"><Icon name="shield" size={35} /></div><h3>Ready when you are</h3><p>Your result will appear here with clear reasons and practical next steps.</p><div className="empty-check"><span>01</span>Look for warning signs</div><div className="empty-check"><span>02</span>Understand why it may be risky</div><div className="empty-check"><span>03</span>Choose a safer next step</div></div>}
        <div className="note-banner"><strong>Remember</strong><span>These rule-based results are indicative, not a guarantee. Never open suspicious links or share an OTP.</span></div>
      </div>
    </div>
  );
}
