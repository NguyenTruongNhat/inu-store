import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { parameterSchema } from "./parameterSchema.js";
import { parameterError } from "./api.js";

export default function ParameterEditor({
  parameter,
  onClose,
  onSave,
  returnFocus,
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(parameterSchema),
    defaultValues: { key: parameter?.key ?? "", value: parameter?.value ?? "" },
  });
  async function save(values) {
    try {
      await onSave(values);
    } catch (error) {
      setError("root", { message: parameterError(error) });
      if (error.status === 409)
        setError("key", { message: parameterError(error) });
      const validationErrors = Array.isArray(error.errors)
        ? error.errors.map((item) => [item.code, item.message])
        : Object.entries(error.errors ?? {});
      for (const [key, message] of validationErrors) {
        if (typeof key !== "string") continue;
        const field = key.charAt(0).toLowerCase() + key.slice(1);
        if (field === "key" || field === "value")
          setError(field, {
            message: Array.isArray(message)
              ? message.join(" ")
              : String(message),
          });
      }
    }
  }
  return (
    <EditorSheet
      title={parameter ? "Edit parameter" : "Create parameter"}
      returnFocus={returnFocus}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <form noValidate onSubmit={handleSubmit(save)}>
        <FieldGroup>
          <FormField label="Key" error={errors.key?.message}>
            <Input readOnly={Boolean(parameter)} {...register("key")} />
          </FormField>
          <FormField
            label="Value"
            error={errors.value?.message}
            hint="You can leave this empty. Spaces and line breaks are preserved."
          >
            <Textarea rows={8} {...register("value")} />
          </FormField>
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save parameter"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}
