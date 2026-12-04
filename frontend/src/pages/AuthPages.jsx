import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function getReturnPath(location) {
  const path = location.state?.from?.pathname;
  return typeof path === "string" && path.startsWith("/app") ? path : "/app";
}

function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="brand" to="/"><span className="brand-mark"><Icon name="shield" size={21} /></span><span>digital<span className="brand-light">shield</span></span></Link>
        <div className="auth-story-content"><div className="auth-orb"><Icon name="shield" size={40} /></div><div className="eyebrow">YOUR SAFER SPACE ONLINE</div><h2>Confidence begins<br />with a <span>simple check.</span></h2><p>Clear explanations. Practical next steps. A little more peace of mind.</p></div>
        <span className="auth-story-foot">A community project for safer digital habits.</span>
      </section>
      <section className="auth-form-side"><div className="auth-form-wrap"><Link className="auth-back" to="/">← Back to home</Link><div className="auth-heading"><div className="eyebrow">DIGITAL SHIELD</div><h1>{title}</h1><p>{subtitle}</p></div>{children}<div className="auth-safety"><Icon name="lock" size={15} />Your session uses a secure, HttpOnly cookie.</div></div></section>
    </main>
  );
}

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn({ email, password });
      navigate(getReturnPath(location), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout title="Welcome back" subtitle="Sign in to continue to your safety dashboard."><form className="auth-form" onSubmit={submit}><label htmlFor="email">Email address</label><input autoComplete="email" id="email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} /><label htmlFor="password">Password</label><input autoComplete="current-password" id="password" onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required type="password" value={password} />{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={busy} type="submit">{busy ? "Signing in..." : "Sign in"} <Icon name="arrow" size={17} /></button></form><p className="auth-switch">New to Digital Shield? <Link to="/register">Create an account</Link></p></AuthLayout>;
}

export function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp } = useAuth();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signUp({ name, email, password });
      navigate(getReturnPath(location), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout title="Create your account" subtitle="Set up your space for safer digital habits."><form className="auth-form" onSubmit={submit}><label htmlFor="name">Your name</label><input autoComplete="name" id="name" maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="How should we address you?" required value={name} /><label htmlFor="register-email">Email address</label><input autoComplete="email" id="register-email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} /><label htmlFor="register-password">Create a password</label><input autoComplete="new-password" id="register-password" minLength={8} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required type="password" value={password} /><p className="field-hint">Use at least 8 characters. Never reuse your banking password.</p>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={busy} type="submit">{busy ? "Creating account..." : "Create account"} <Icon name="arrow" size={17} /></button></form><p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p></AuthLayout>;
}
