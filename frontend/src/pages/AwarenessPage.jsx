import { Link } from "react-router-dom";
import Icon from "../components/Icons.jsx";

const tips = [
  { n: "01", title: "Recognize digital-arrest threats", text: "Police, CBI, ED and courts do not place people under 'digital arrest' over a phone or video call. Threats of immediate arrest are a reason to stop and verify independently." },
  { n: "02", title: "Question fake police calls", text: "A uniform, badge image, caller ID or official-sounding language does not prove who is calling. End an unexpected call and contact the agency through an independently found official number." },
  { n: "03", title: "Never share OTPs, PINs or passwords", text: "No genuine bank or government official needs your one-time password, UPI PIN, card PIN or password. Do not read a code aloud or enter it while a caller instructs you." },
  { n: "04", title: "Spot suspicious WhatsApp messages", text: "Be cautious of unexpected urgency, threats, prizes, secrecy, requests for money or codes, and unfamiliar links. Verify a sender using a separate contact method." },
  { n: "05", title: "Check banking links carefully", text: "Look at the registered domain, not just a bank name in the link. Shortened links, misspellings, extra words, IP addresses and requests to sign in from unsolicited messages are warning signs." },
  { n: "06", title: "After a suspicious call, pause", text: "Hang up; do not press a number, install an app or transfer money. Tell someone you trust, save relevant call or message details, and contact the named organization through an official channel." },
  { n: "07", title: "If money was lost, act immediately", text: "Call India's cybercrime helpline 1930 promptly, report at cybercrime.gov.in, and contact your bank to request help securing the account or transaction. Keep transaction IDs and screenshots." },
];

export default function AwarenessPage() {
  return (
    <>
      <section className="safety-intro"><div className="safety-intro-icon"><Icon name="shield" size={29} /></div><div><h2>You are allowed to take your time.</h2><p>Pressure is a common scam tactic. Pause, verify independently, and ask someone you trust for help.</p></div></section>
      <section className="tips-grid">{tips.map((tip) => <article className="tip-item" key={tip.n}><span className="tip-number">{tip.n}</span><div><h3>{tip.title}</h3><p>{tip.text}</p></div></article>)}</section>
      <section className="report-card"><div className="report-icon"><Icon name="help" size={24} /></div><div className="report-copy"><div className="eyebrow">IF YOU'RE IN INDIA</div><h2>Money lost through an online scam?</h2><p>Call 1930 as soon as possible. Report through the official portal and contact your bank. Keep transaction IDs, screenshots and other evidence.</p><div className="report-actions"><a className="button button-primary" href="tel:1930">Call 1930 <Icon name="arrow" size={16} /></a><a className="button button-outline" href="https://cybercrime.gov.in/" rel="noreferrer" target="_blank">Official cybercrime portal <Icon name="arrow" size={16} /></a></div></div></section>
      <div className="inline-help">Want to check a suspicious message first? <Link to="/app/scan/message">Use the message checker <Icon name="arrow" size={14} /></Link></div>
    </>
  );
}
