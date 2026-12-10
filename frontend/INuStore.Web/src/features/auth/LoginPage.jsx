import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import FormField from "@/components/FormField.jsx";
import { Input } from "@/components/ui/input";
import { requestPreview } from "@/layout/demoData.js";
import { useDemoStore } from "@/layout/demoStore.js";
import AuthLayout from "./AuthLayout.jsx";

export default function LoginPage() {
  const signIn = useDemoStore((state) => state.signIn);
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = location.state?.returnTo ?? "/";
  const [name, setName] = useState(location.state?.name ?? "demo.admin");
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    const username = name.trim();
    if (!username) {
      setError("Enter a username.");
      event.currentTarget.elements.username.focus();
      return;
    }
    const role =
      username.toLowerCase() === "demo.manager" ? "Manager" : "Admin";
    const { pathname, search } = new URL(returnTo, window.location.origin);
    signIn(
      { name: username, role },
      {
        path: pathname + search,
        ...requestPreview("POST", "/api/v1/Auth/Login", 200, {
          userName: username,
          role,
        }),
      },
    );
    navigate(returnTo, { replace: true });
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Sign in to the console with a demo account."
      demo
      alternate={
        <p>
          New here?{" "}
          <Link
            className="font-medium text-foreground underline underline-offset-4"
            to="/register"
            state={{ returnTo }}
          >
            Register
          </Link>
        </p>
      }
      onSubmit={submit}
      preview={location.state?.preview}
    >
      <FormField
        id="username"
        label="Username"
        hint="Use demo.admin or demo.manager to switch roles."
        error={error}
      >
        <Input
          name="username"
          autoComplete="username"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          required
        />
      </FormField>
      <FormField
        id="password"
        label="Password"
        hint="Enter any password for the demo session."
      >
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </FormField>
    </AuthLayout>
  );
}
