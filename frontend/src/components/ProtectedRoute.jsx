import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { status, refreshSession } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <main className="auth-page"><p className="auth-loading" role="status">Checking your sign-in...</p></main>;
  }

  if (status === "error") {
    return (
      <main className="auth-page">
        <section className="auth-form-side">
          <div className="auth-form-wrap">
            <div className="auth-heading">
              <div className="eyebrow">DIGITAL SHIELD</div>
              <h1>Unable to check your sign-in</h1>
              <p>We couldn't reach the service. Check that the backend is running, then try again.</p>
            </div>
            <button className="button button-primary auth-submit" onClick={refreshSession} type="button">Try again</button>
          </div>
        </section>
      </main>
    );
  }

  if (status !== "authenticated") {
    return <Navigate replace to="/login" state={{ from: location }} />;
  }

  return children;
}
