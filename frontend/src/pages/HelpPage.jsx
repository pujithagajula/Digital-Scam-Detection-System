import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { getMyScamReports, submitScamReport } from "../services/api.js";

const initialForm = {
  scamType: "CALL",
  phoneNumber: "",
  description: "",
  evidenceDetails: "",
};

const steps = [
  { title: "Call 1930 immediately", text: "If money was lost through cyber fraud in India, call the national cybercrime helpline as soon as possible." },
  { title: "Report on the official portal", text: "Submit the incident at cybercrime.gov.in. A report made on this student website does not file an official cybercrime complaint." },
  { title: "Keep evidence", text: "Save transaction IDs, screenshots, messages, dates and other relevant evidence. Do not alter or share OTPs, PINs or passwords." },
  { title: "Contact your bank", text: "If financial details or money are compromised, contact your bank immediately using the official number on your card or bank website." },
];

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function reportTypeLabel(type) {
  return { MESSAGE: "Message", URL: "Website link", CALL: "Phone call", OTHER: "Other" }[type] || type;
}

export default function HelpPage() {
  const [form, setForm] = useState(initialForm);
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const refreshReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError("");
    try {
      const response = await getMyScamReports();
      setReports(response.reports);
    } catch (requestError) {
      setReportsError(requestError.message);
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshReports();
  }, [refreshReports]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    setSubmitted(false);
    setSubmitting(true);
    try {
      await submitScamReport({
        scamType: form.scamType,
        phoneNumber: form.phoneNumber.trim(),
        description: form.description.trim(),
        evidenceDetails: form.evidenceDetails.trim(),
      });
      setForm(initialForm);
      setSubmitted(true);
      await refreshReports();
    } catch (requestError) {
      setSubmitError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="help-emergency"><div className="help-emergency-icon"><Icon name="phone" size={22} /></div><div className="help-emergency-copy"><span>URGENT? FINANCIAL CYBER FRAUD IN INDIA</span><h2>Call 1930</h2><p>If money was lost, report it immediately.</p></div><a className="button button-white" href="tel:1930">Call helpline <Icon name="arrow" size={16} /></a></section>
      <div className="help-columns"><section className="panel help-steps"><div className="eyebrow">WHAT TO DO NEXT</div><h2>If you've been targeted</h2><div className="steps-list">{steps.map((step, index) => <article className="help-step" key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></article>)}</div><a className="button button-primary" href="https://cybercrime.gov.in/" rel="noreferrer" target="_blank">Go to official reporting portal <Icon name="arrow" size={16} /></a></section>
        <aside className="help-aside"><div className="panel contact-panel"><span className="contact-mark"><Icon name="help" size={22} /></span><h3>Need help using this site?</h3><p>This student project offers educational, rule-based checks. It is not an emergency service or official police channel.</p><Link to="/app/safety">Review the safety guide <Icon name="arrow" size={14} /></Link><a href="https://cybercrime.gov.in/" rel="noreferrer" target="_blank">Open official reporting portal <Icon name="arrow" size={14} /></a></div><div className="note-banner"><strong>Protect your privacy</strong><span>Never share your OTP, PIN, password or full banking details with anyone claiming they can help.</span></div></aside>
      </div>

      <section className="panel report-form-panel">
        <div className="eyebrow">PRIVATE TO YOUR ACCOUNT</div>
        <h2>Share a scam report with this project</h2>
        <p className="panel-description">This helps you keep a private record. Submitting here does not automatically submit an official cybercrime complaint or alert law enforcement.</p>
        <form className="report-form" onSubmit={handleSubmit}>
          <label htmlFor="report-scam-type">What kind of scam was it?</label>
          <select id="report-scam-type" name="scamType" onChange={updateForm} value={form.scamType}>
            <option value="CALL">Phone call</option><option value="MESSAGE">SMS or chat message</option><option value="URL">Website link</option><option value="OTHER">Other</option>
          </select>
          <label htmlFor="report-phone">Phone number (optional)</label>
          <input autoComplete="off" id="report-phone" maxLength={24} name="phoneNumber" onChange={updateForm} placeholder="Number shown on your phone" type="tel" value={form.phoneNumber} />
          <label htmlFor="report-description">What happened?</label>
          <textarea id="report-description" maxLength={3000} minLength={20} name="description" onChange={updateForm} placeholder="Describe what happened (at least 20 characters)." required rows={4} value={form.description} />
          <div className="input-meta"><span>Do not include OTPs, passwords, PINs, full card numbers or other secrets.</span><span>{form.description.length}/3,000</span></div>
          <label htmlFor="report-evidence">Evidence details (optional)</label>
          <textarea id="report-evidence" maxLength={1500} name="evidenceDetails" onChange={updateForm} placeholder="For example: transaction reference saved, screenshot available (do not upload it here)." rows={3} value={form.evidenceDetails} />
          {submitError && <p className="form-error" role="alert">{submitError}</p>}
          {submitted && <p className="report-success" role="status">Your report was saved privately to your account. It was not sent to an official agency.</p>}
          <button className="button button-primary scan-submit" disabled={submitting} type="submit">{submitting ? "Saving report..." : "Save private report"}</button>
        </form>
      </section>

      <section className="panel my-reports-panel">
        <div className="panel-heading"><div><h3>My submitted reports</h3><p>Only reports submitted by your account are shown here.</p></div><button aria-label="Refresh my reports" className="history-refresh" disabled={reportsLoading} onClick={refreshReports} type="button"><Icon name="clock" size={15} /></button></div>
        {reportsLoading ? <p className="history-state" role="status">Loading your reports...</p>
          : reportsError ? <div className="history-error" role="alert"><p>{reportsError}</p><button className="history-retry" onClick={refreshReports} type="button">Try again</button></div>
            : reports.length === 0 ? <p className="history-state">You have not submitted any reports to this project.</p>
              : <div className="my-reports-list">{reports.map((report) => <article className="my-report-row" key={report.id}>
                <div className="my-report-heading"><strong>{reportTypeLabel(report.scamType)}</strong><time dateTime={report.createdAt}>{formatDate(report.createdAt)}</time></div>
                <p>{report.description}</p>
                {report.phoneNumber && <span className="my-report-phone">Number you reported: {report.phoneNumber}</span>}
                {report.evidenceDetails && <details><summary>Evidence details</summary><p>{report.evidenceDetails}</p></details>}
              </article>)}</div>}
      </section>
    </>
  );
}
