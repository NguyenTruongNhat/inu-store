import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Field } from "../../components/PreviewUI.jsx";
import { requestPreview, waitForPreview } from "../../layout/demoData.js";
import AuthLayout from "./AuthLayout.jsx";

export default function LoginPage({ onLogin }) {
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = location.state?.returnTo ?? "/";
  const [name, setName] = useState(location.state?.name ?? "demo.admin");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(location.state?.preview);
  const passwordRef = useRef(null);

  async function submit(event, scenario) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    await waitForPreview();
    setPending(false);
    if (scenario !== "normal" || !name.trim()) {
      const message =
        scenario === "connection"
          ? "Simulated connection error. Please try again."
          : "The username or password is incorrect.";
      setError(message);
      setPreview(
        requestPreview(
          "POST",
          "/api/v1/Auth/Login",
          scenario === "connection" ? 503 : 401,
          message,
        ),
      );
      passwordRef.current.focus();
      return;
    }
    const role =
      name.trim().toLowerCase() === "demo.manager" ? "Manager" : "Admin";
    onLogin({ name: name.trim(), role });
    navigate(returnTo, {
      replace: true,
      state: {
        authPreview: requestPreview("POST", "/api/v1/Auth/Login", 200, {
          accessToken: "••••••••",
          refreshToken: "••••••••",
        }),
      },
    });
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Sign in to the console with a demo account."
      alternate={
        <>
          New here?{" "}
          <Link to="/register" state={{ returnTo }}>
            Register
          </Link>
        </>
      }
      onSubmit={submit}
      pending={pending}
      busyLabel="Signing in…"
      notice={location.state?.notice}
      error={error}
      preview={preview}
    >
      <Field
        id="username"
        label="Username"
        hint="Use demo.admin or demo.manager to switch roles."
      >
        <input
          name="username"
          autoComplete="username"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </Field>
      <Field
        id="password"
        label="Password"
        hint="Enter any password for the demo session."
      >
        <input
          ref={passwordRef}
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
    </AuthLayout>
  );
}
