import { Link } from "react-router-dom";
import Icon from "../components/Icons.jsx";

const features = [
  { icon: "message", title: "Suspicious messages", text: "Spot pressure tactics, OTP requests and suspicious links." },
  { icon: "link", title: "Unknown links", text: "Inspect a URL without opening the website." },
  { icon: "phone", title: "Reported calls", text: "Check the warning signs in a call you describe." },
];

export default function HomePage() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link className="brand" to="/"><span className="brand-mark"><Icon name="shield" size={21} /></span><span>digital<span className="brand-light">shield</span></span></Link>
        <nav><a href="#how-it-works">How it works</a><a href="#safety">Safety tips</a><Link to="/app/help">Get help</Link></nav>
        <div className="landing-actions"><Link className="button button-quiet" to="/login">Log in</Link><Link className="button button-primary" to="/register">Get started <Icon name="chevron" size={16} /></Link></div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="status-label"><span className="pulse-dot" /> A little more confidence online</div>
            <h1>Pause. Check.<br /><span>Stay protected.</span></h1>
            <p className="hero-description">A simple way to check suspicious messages, links and reported calls — and understand what to do next.</p>
            <div className="hero-actions"><Link className="button button-primary button-large" to="/app">Check something now <Icon name="arrow" size={17} /></Link><a className="hero-secondary" href="#how-it-works">See how it works <span>↓</span></a></div>
            <div className="hero-trust"><div className="trust-avatars"><span>✓</span><span>i</span><span>+</span></div><p><strong>Clear, calm, and private.</strong><br />No confusing technical jargon.</p></div>
          </div>
          <div className="hero-visual">
            <div className="visual-glow" />
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="shield-illustration"><div className="shield-outer"><Icon name="shield" size={86} /></div><div className="shield-check">✓</div></div>
            <div className="floating-card floating-message"><div className="float-icon float-orange"><Icon name="message" size={18} /></div><div><strong>Message checked</strong><span>Warning signs explained</span></div><span className="float-status">!</span></div>
            <div className="floating-card floating-safe"><span className="safe-check">✓</span><div><strong>Pause before you pay</strong><span>A safer choice starts here</span></div></div>
            <div className="hero-caption"><span className="caption-dot" /> A practical first check, not a guarantee</div>
          </div>
        </section>

        <section className="landing-emergency">
          <div className="emergency-left"><span className="emergency-mark">!</span><div><strong>Think you've been scammed?</strong><span>Act quickly. Help is available in India.</span></div></div>
          <div className="emergency-right"><a href="tel:1930"><span>Call the cyber fraud helpline</span><strong>1930 <Icon name="arrow" size={16} /></strong></a><span className="emergency-divider" /><a href="https://cybercrime.gov.in" rel="noreferrer" target="_blank"><span>Report online at</span><strong>cybercrime.gov.in <Icon name="arrow" size={16} /></strong></a></div>
        </section>

        <section className="landing-features section-wrap" id="how-it-works">
          <div className="section-heading"><div><div className="eyebrow">A SECOND PAIR OF EYES</div><h2>Check before you click,<br />share, or send.</h2></div><p>Start with the detail that worries you. We'll explain common warning signs in plain language.</p></div>
          <div className="landing-feature-grid">{features.map((feature) => <div className="landing-feature" key={feature.title}><div className="feature-icon feature-cyan"><Icon name={feature.icon} /></div><h3>{feature.title}</h3><p>{feature.text}</p></div>)}</div>
        </section>

        <section className="landing-method" id="safety">
          <div className="method-inner"><div className="method-symbol"><Icon name="spark" size={26} /></div><div><div className="eyebrow">BUILT FOR CLARITY</div><h2>Understand the warning.<br /><span>Choose your next step.</span></h2><p>Digital Shield uses transparent, rule-based checks to highlight common scam patterns. It is an educational tool — not a guarantee, investigation, or replacement for official advice.</p></div><Link className="button button-outline" to="/app/safety">Explore safety tips <Icon name="arrow" size={16} /></Link></div>
        </section>
      </main>
      <footer className="landing-footer"><Link className="brand" to="/"><span className="brand-mark"><Icon name="shield" size={18} /></span><span>digital<span className="brand-light">shield</span></span></Link><span>Stay aware. Stay in control.</span><Link to="/app/help">Need help? <Icon name="arrow" size={14} /></Link></footer>
    </div>
  );
}
