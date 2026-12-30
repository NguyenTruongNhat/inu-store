import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useApiFormErrors } from "@/hooks/use-api-form-errors.js";
import { ticketingError } from "@/lib/ticketing.js";
import { FormActions } from "@/components/ListControls.jsx";
import {
  createEventSchema,
  eventCategories,
  toLocalInput,
} from "./eventSchema.js";

export default function EventEditor({
  event,
  venues,
  performers,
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
    resolver: zodResolver(createEventSchema(event)),
    defaultValues: {
      venueId: "",
      performerId: event ? String(event.performerId) : "",
      name: event?.name ?? "",
      description: event?.description ?? "",
      category: event?.category ?? "",
      startsAtUtc: event ? toLocalInput(event.startsAtUtc) : "",
      price: "",
    },
  });
  const handleApiError = useApiFormErrors({
    setError,
    fields: [
      "venueId",
      "performerId",
      "name",
      "description",
      "category",
      "startsAtUtc",
      "price",
    ],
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
      title={event ? "Edit event" : "Create event"}
      returnFocus={returnFocus}
      onClose={close}
    >
      <form noValidate onSubmit={handleSubmit(save)}>
        <FieldGroup>
          <FormField label="Name" error={errors.name?.message}>
            <Input {...register("name")} />
          </FormField>
          {event ? (
            <p className="text-sm text-muted-foreground">
              Venue: {event.venueName}. The venue cannot be changed because
              tickets are linked to its seats. Change prices on the Tickets
              page.
            </p>
          ) : (
            <FormField
              label="Venue"
              hint="One ticket is created for every seat."
              error={errors.venueId?.message}
            >
              <NativeSelect className="w-full" {...register("venueId")}>
                <NativeSelectOption value="">Choose a venue</NativeSelectOption>
                {venues.map((venue) => (
                  <NativeSelectOption key={venue.id} value={venue.id}>
                    {venue.name} ({venue.seatCount} seats)
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          )}
          <FormField label="Performer" error={errors.performerId?.message}>
            <NativeSelect className="w-full" {...register("performerId")}>
              <NativeSelectOption value="">
                Choose a performer
              </NativeSelectOption>
              {performers.map((performer) => (
                <NativeSelectOption key={performer.id} value={performer.id}>
                  {performer.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Category" error={errors.category?.message}>
            <NativeSelect className="w-full" {...register("category")}>
              <NativeSelectOption value="">
                Choose a category
              </NativeSelectOption>
              {eventCategories.map((category) => (
                <NativeSelectOption key={category} value={category}>
                  {category}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Starts at"
            hint="In your local time zone."
            error={errors.startsAtUtc?.message}
          >
            <Input type="datetime-local" {...register("startsAtUtc")} />
          </FormField>
          {!event && (
            <FormField
              label="Ticket price (VND)"
              hint="Applies to every seat. You can change each ticket later."
              error={errors.price?.message}
            >
              <Input inputMode="decimal" {...register("price")} />
            </FormField>
          )}
          <FormField label="Description" error={errors.description?.message}>
            <Textarea rows={5} {...register("description")} />
          </FormField>
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <FormActions
            isSubmitting={isSubmitting}
            submitLabel="Save event"
            onCancel={close}
          />
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}
