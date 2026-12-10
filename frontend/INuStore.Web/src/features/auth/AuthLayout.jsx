import { useState } from "react";
import { Link } from "react-router";
import { Feedback } from "@/components/PreviewUI.jsx";
import RequestPanel from "@/components/RequestPanel.jsx";

export default function AuthLayout({
  title,
  description,
  children,
  alternate,
  onSubmit,
  pending,
  busyLabel,
  notice,
  error,
  preview,
  demo = true,
  noValidate = false,
}) {
  const [scenario, setScenario] = useState("normal");

  return (
    <main className="auth-shell">
      <Link className="brand" to="/">
        <span className="brand-mark" aria-hidden="true">
          IN
        </span>{" "}
        INuStore <span className="brand-caption">API Demo Console</span>
      </Link>
      <section className="auth-card">
        {demo && <span className="demo-label">Demo data</span>}
        <h1>{title}</h1>
        <p className="hint">{description}</p>
        <form
          className="form-stack"
          noValidate={noValidate}
          aria-busy={pending}
          onSubmit={demo ? (event) => onSubmit(event, scenario) : onSubmit}
        >
          {notice && <Feedback type="success">{notice}</Feedback>}
          {error && <Feedback type="error">{error}</Feedback>}
          {children}
          <button className="primary" type="submit" disabled={pending}>
            {pending ? busyLabel : title}
          </button>
          {demo && (
            <div className="inline-control auth-scenario">
              <label htmlFor="auth-scenario">Scenario</label>
              <select
                id="auth-scenario"
                value={scenario}
                onChange={(event) => setScenario(event.target.value)}
                disabled={pending}
              >
                <option value="normal">Default</option>
                <option value="invalid">Invalid credentials</option>
                <option value="connection">Connection error</option>
              </select>
            </div>
          )}
        </form>
        <p className="auth-alternate">{alternate}</p>
      </section>
      <RequestPanel preview={preview} live={!demo} />
    </main>
  );
}
