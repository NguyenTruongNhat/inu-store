import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import FormField from "@/components/FormField.jsx";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api.js";
import {
  getRegistrationErrors,
  registerAccount,
  registerRoute,
} from "./api.js";
import AuthLayout from "./AuthLayout.jsx";
import { passwordHint, registerSchema } from "./registerSchema.js";

export default function RegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = location.state?.returnTo;
  const [preview, setPreview] = useState(null);
  const submitting = useRef(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { userName: "", email: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: registerAccount,
    retry: false,
    networkMode: "always",
    gcTime: 0,
  });

  async function submit(values) {
    if (submitting.current) return;
    submitting.current = true;
    setPreview(null);
    const startedAt = performance.now();

    function requestDetails(status, isSuccess) {
      return {
        live: true,
        method: "POST",
        route: registerRoute,
        status,
        durationMs: Math.round(performance.now() - startedAt),
        response: { isSuccess },
      };
    }

    try {
      const { status } = await mutation.mutateAsync(values);
      reset();
      toast.success("Account created successfully.");
      navigate("/login", {
        replace: true,
        state: {
          name: values.userName,
          returnTo,
          preview: requestDetails(status, true),
        },
      });
    } catch (error) {
      const { fields, message } = getRegistrationErrors(error);
      for (const [index, [field, fieldMessage]] of Object.entries(
        fields,
      ).entries()) {
        setError(
          field,
          { type: "server", message: fieldMessage },
          { shouldFocus: index === 0 },
        );
      }
      if (message) {
        setError("root.server", { type: "server", message });
      }
      setPreview(
        requestDetails(
          error instanceof ApiError ? error.status : undefined,
          false,
        ),
      );
    } finally {
      mutation.reset();
      submitting.current = false;
    }
  }

  return (
    <AuthLayout
      title="Register"
      description="Create an INuStore account."
      noValidate
      alternate={
        <>
          Already have an account?{" "}
          <Link
            className="font-medium text-foreground underline underline-offset-4"
            to="/login"
            state={{ returnTo }}
          >
            Sign in
          </Link>
        </>
      }
      onSubmit={(event) => handleSubmit(submit)(event)}
      pending={isSubmitting || mutation.isPending}
      busyLabel="Registering…"
      error={errors.root?.server?.message}
      preview={preview}
    >
      <FormField label="Username" error={errors.userName?.message}>
        <Input autoComplete="username" required {...register("userName")} />
      </FormField>
      <FormField label="Email" error={errors.email?.message}>
        <Input
          type="email"
          autoComplete="email"
          required
          {...register("email")}
        />
      </FormField>
      <FormField
        label="Password"
        hint={passwordHint}
        error={errors.password?.message}
      >
        <Input
          type="password"
          autoComplete="new-password"
          required
          {...register("password")}
        />
      </FormField>
    </AuthLayout>
  );
}
