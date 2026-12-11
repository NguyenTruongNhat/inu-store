import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApiFormErrors } from "@/hooks/use-api-form-errors.js";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { isBuiltIn, roleError } from "./api.js";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(256),
  description: z.string(),
});

export default function RoleEditor({ entry, onClose, onSave, returnFocus }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: entry?.name ?? "",
      description: entry?.description ?? "",
    },
  });
  const handleApiError = useApiFormErrors({
    setError,
    fields: ["name", "description"],
    getMessage: roleError,
  });

  async function save(values) {
    try {
      await onSave(values);
    } catch (error) {
      handleApiError(error);
    }
  }
  return (
    <EditorSheet
      title={entry ? "Edit role" : "Create role"}
      returnFocus={returnFocus}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <form onSubmit={handleSubmit(save)} noValidate>
        <FieldGroup>
          <FormField
            label="Name"
            error={errors.name?.message}
            hint={
              entry && isBuiltIn(entry.name)
                ? "System role names are fixed."
                : undefined
            }
          >
            <Input
              readOnly={Boolean(entry && isBuiltIn(entry.name))}
              {...register("name")}
            />
          </FormField>
          <FormField label="Description" error={errors.description?.message}>
            <Textarea rows={5} {...register("description")} />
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
              {isSubmitting ? "Saving…" : "Save role"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}
