import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { userRequest, errorMessage } from "./api.js";

const email = z.string().trim().min(1, "Email is required.").max(254).email();
const createSchema = z.object({
  userName: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, digits, dots, underscores or hyphens.",
    ),
  email,
  password: z
    .string()
    .min(8)
    .max(72)
    .regex(/^[a-zA-Z0-9]+$/, "Use letters and digits only."),
});
const updateSchema = z.object({ userName: z.string(), email });

export default function UserEditor({
  user,
  report,
  onClose,
  onSaved,
  returnFocus,
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(user ? updateSchema : createSchema),
    defaultValues: {
      userName: user?.userName ?? "",
      email: user?.email ?? "",
      password: "",
    },
  });
  async function save(values) {
    try {
      await userRequest(user ? "UpdateUser" : "CreateUser", {
        report,
        method: user ? "PUT" : "POST",
        body: user ? { ...values, userId: user.userId } : values,
      });
      toast.success(user ? "User updated." : "User created.");
      await onSaved();
      onClose();
    } catch (error) {
      setError("root", { message: errorMessage(error) });
      const fields = new Set(["userName", "email", "password"]);
      const validationErrors = Array.isArray(error.errors)
        ? error.errors.map((item) => [item.code, item.message])
        : Object.entries(error.errors ?? {});
      for (const [key, messages] of validationErrors) {
        if (typeof key !== "string") continue;
        const field = key.charAt(0).toLowerCase() + key.slice(1);
        if (fields.has(field))
          setError(field, {
            message: Array.isArray(messages)
              ? messages.join(" ")
              : String(messages),
          });
      }
    }
  }
  return (
    <EditorSheet
      title={user ? "Edit user" : "Create user"}
      returnFocus={returnFocus}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <form onSubmit={handleSubmit(save)} noValidate>
        <FieldGroup>
          <FormField label="Username" error={errors.userName?.message}>
            <Input autoComplete="off" {...register("userName")} />
          </FormField>
          <FormField label="Email" error={errors.email?.message}>
            <Input type="email" {...register("email")} />
          </FormField>
          {!user && (
            <FormField label="Password" error={errors.password?.message}>
              <Input
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
            </FormField>
          )}
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save user"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}
