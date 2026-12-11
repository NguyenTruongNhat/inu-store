import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import FormField from "@/components/FormField.jsx";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api.js";
import { getValidationErrors } from "@/lib/formErrors.js";
import AuthLayout from "./AuthLayout.jsx";
import { loginSchema } from "./loginSchema.js";
import { login } from "./session.js";

function getReturnPath(value) {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value)) return "/";
  const url = URL.parse(value, window.location.origin);
  if (
    !url ||
    url.origin !== window.location.origin ||
    /^\/(login|register)\/?$/i.test(url.pathname)
  ) {
    return "/";
  }
  return url.pathname + url.search + url.hash;
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = getReturnPath(location.state?.returnTo);
  const submitting = useRef(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { userName: location.state?.name ?? "", password: "" },
  });

  async function submit(values) {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await login(values);
      navigate(returnTo, { replace: true });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === 400) {
        const { fields, message } = getValidationErrors(error, [
          "userName",
          "password",
        ]);
        for (const [index, [field, fieldMessage]] of Object.entries(
          fields,
        ).entries()) {
          setError(
            field,
            { type: "server", message: fieldMessage },
            { shouldFocus: index === 0 },
          );
        }
        if (message) setError("root.server", { message });
      } else {
        setError("root.server", {
          message:
            status === 401
              ? "The username or password is incorrect."
              : "Could not sign in. Please try again.",
        });
      }
    } finally {
      submitting.current = false;
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Sign in with your INuStore account."
      noValidate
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
      onSubmit={(event) => handleSubmit(submit)(event)}
      pending={isSubmitting}
      busyLabel="Signing in…"
      error={errors.root?.server?.message}
    >
      <FormField label="Username" error={errors.userName?.message}>
        <Input autoComplete="username" required {...register("userName")} />
      </FormField>
      <FormField label="Password" error={errors.password?.message}>
        <Input
          type="password"
          autoComplete="current-password"
          required
          {...register("password")}
        />
      </FormField>
    </AuthLayout>
  );
}
