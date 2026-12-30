import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useApiFormErrors } from "@/hooks/use-api-form-errors.js";
import { ticketingError } from "@/lib/ticketing.js";
import { formatPrice } from "@/lib/display.js";
import { DetailList, FormActions } from "@/components/ListControls.jsx";
import { ticketPriceSchema } from "./ticketSchema.js";

export default function TicketPriceEditor({
  ticket,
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
    resolver: zodResolver(ticketPriceSchema),
    defaultValues: { price: String(ticket.price) },
  });
  const handleApiError = useApiFormErrors({
    setError,
    fields: ["price"],
    getMessage: ticketingError,
  });

  async function save(values) {
    try {
      await onSave(ticket.id, values);
    } catch (error) {
      handleApiError(error);
    }
  }

  function close() {
    if (!isSubmitting) onClose();
  }

  return (
    <EditorSheet
      title="Change ticket price"
      returnFocus={returnFocus}
      onClose={close}
    >
      <DetailList
        items={[
          ["Event", ticket.eventName],
          ["Seat", ticket.seat],
          ["Current price", formatPrice(ticket.price)],
        ]}
      />
      <form noValidate onSubmit={handleSubmit(save)}>
        <FieldGroup>
          <FormField label="New price (VND)" error={errors.price?.message}>
            <Input inputMode="decimal" {...register("price")} />
          </FormField>
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <FormActions
            isSubmitting={isSubmitting}
            submitLabel="Save price"
            onCancel={close}
          />
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}
