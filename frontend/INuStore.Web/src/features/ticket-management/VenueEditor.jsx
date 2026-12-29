import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useApiFormErrors } from "@/hooks/use-api-form-errors.js";
import { ticketingError } from "./api.js";
import { FormActions } from "./ListControls.jsx";
import { createVenueSchema, updateVenueSchema } from "./venueSchema.js";

export default function VenueEditor({ venue, onClose, onSave, returnFocus }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(venue ? updateVenueSchema : createVenueSchema),
    defaultValues: {
      name: venue?.name ?? "",
      city: venue?.city ?? "",
      address: venue?.address ?? "",
      rowCount: "",
      seatsPerRow: "",
    },
  });
  const handleApiError = useApiFormErrors({
    setError,
    fields: ["name", "city", "address", "rowCount", "seatsPerRow"],
    getMessage: ticketingError,
  });

  async function save(values) {
    try {
      await onSave(values);
    } catch (error) {
      handleApiError(error);
    }
  }

  function close() {
    if (!isSubmitting) onClose();
  }

  return (
    <EditorSheet
      title={venue ? "Edit venue" : "Create venue"}
      returnFocus={returnFocus}
      onClose={close}
    >
      <form noValidate onSubmit={handleSubmit(save)}>
        <FieldGroup>
          <FormField label="Name" error={errors.name?.message}>
            <Input {...register("name")} />
          </FormField>
          <FormField label="City" error={errors.city?.message}>
            <Input {...register("city")} />
          </FormField>
          <FormField label="Address" error={errors.address?.message}>
            <Input {...register("address")} />
          </FormField>
          {venue ? (
            <p className="text-sm text-muted-foreground">
              {venue.rowCount} rows × {venue.seatsPerRow} seats. The seat layout
              cannot be changed after creation.
            </p>
          ) : (
            <>
              <FormField
                label="Rows"
                hint="From 1 to 26. Rows are named A to Z."
                error={errors.rowCount?.message}
              >
                <Input inputMode="numeric" {...register("rowCount")} />
              </FormField>
              <FormField
                label="Seats per row"
                hint="From 1 to 50."
                error={errors.seatsPerRow?.message}
              >
                <Input inputMode="numeric" {...register("seatsPerRow")} />
              </FormField>
            </>
          )}
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <FormActions
            isSubmitting={isSubmitting}
            submitLabel="Save venue"
            onCancel={close}
          />
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}
