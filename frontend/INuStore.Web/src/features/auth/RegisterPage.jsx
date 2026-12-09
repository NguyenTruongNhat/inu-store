import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Field } from "../../components/PreviewUI.jsx";
import { requestPreview, waitForPreview } from "../../layout/demoData.js";
import AuthLayout from "./AuthLayout.jsx";

const fieldMessages = {
  username: "Use 3–50 ASCII letters, digits, periods, underscores, or hyphens.",
  email: "Enter a valid email address of up to 254 characters.",
  password: "Use 8–72 ASCII letters or digits.",
};

export default function RegisterPage({ registered, onRegister }) {
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = location.state?.returnTo;
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [preview, setPreview] = useState(null);

  function checkField(event) {
    const { name, validity } = event.target;
    setErrors((current) => ({
      ...current,
      [name]: validity.valid ? "" : fieldMessages[name],
    }));
  }

  async function submit(event, scenario) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const name = data.get("username");
    setPending(true);
    setGeneralError("");
    setErrors({});
    await waitForPreview();
    setPending(false);
    const route = "/api/v1/Auth/Register";
    if (scenario === "connection") {
      const message = "Simulated connection error. Please try again.";
      setGeneralError(message);
      setPreview(requestPreview("POST", route, 503, message));
      return;
    }
    if (
      scenario === "invalid" ||
      ["demo.admin", "demo.manager", ...registered].some(
        (item) => item.toLowerCase() === name.toLowerCase(),
      )
    ) {
      const message = "This username is already taken.";
      setErrors({ username: message });
      setPreview(requestPreview("POST", route, 409, message));
      return;
    }
    onRegister(name);
    navigate("/login", {
      replace: true,
      state: {
        name,
        returnTo,
        notice: "Registration successful",
        preview: requestPreview("POST", route, 200, { userName: name }),
      },
    });
  }

  return (
    <AuthLayout
      title="Register"
      description="Create a demo account to try signing in."
      alternate={
        <>
          Already have an account?{" "}
          <Link to="/login" state={{ returnTo }}>
            Sign in
          </Link>
        </>
      }
      onSubmit={submit}
      pending={pending}
      busyLabel="Registering…"
      error={generalError}
      preview={preview}
    >
      <Field label="Username" error={errors.username}>
        <input
          name="username"
          autoComplete="username"
          minLength={3}
          maxLength={50}
          pattern={"[A-Za-z0-9._\\-]{3,50}"}
          required
          onInvalid={checkField}
          onChange={checkField}
        />
      </Field>
      <Field label="Email" error={errors.email}>
        <input
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          onInvalid={checkField}
          onChange={checkField}
        />
      </Field>
      <Field
        label="Password"
        hint={fieldMessages.password}
        error={
          errors.password && "The password does not meet the requirements."
        }
      >
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          pattern="[A-Za-z0-9]{8,72}"
          required
          onInvalid={checkField}
          onChange={checkField}
        />
      </Field>
    </AuthLayout>
  );
}
