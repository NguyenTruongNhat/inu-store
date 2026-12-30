import { RotateCw, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import FormField from "@/components/FormField.jsx";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { ticketingError } from "@/lib/ticketing.js";

const statusVariants = {
  Available: "outline",
  Held: "secondary",
  Booked: "default",
  Pending: "secondary",
  Confirmed: "default",
  Cancelled: "destructive",
  Expired: "outline",
};

export function StatusBadge({ status }) {
  return <Badge variant={statusVariants[status] ?? "outline"}>{status}</Badge>;
}

export function SearchForm({ label, placeholder, value, onSearch }) {
  const input = useRef(null);

  // Follow URL changes made outside this form, such as a sidebar link.
  useEffect(() => {
    input.current.value = value;
  }, [value]);

  return (
    <form
      role="search"
      className="flex w-full items-end gap-2 sm:w-80"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(input.current.value.trim());
      }}
    >
      <FormField label={label}>
        <Input
          ref={input}
          type="search"
          placeholder={placeholder}
          defaultValue={value}
        />
      </FormField>
      <Button type="submit" variant="outline">
        <Search data-icon="inline-start" aria-hidden="true" />
        Search
      </Button>
    </form>
  );
}

export function FilterSelect({ label, allLabel, value, options, onChange }) {
  const isKnown = !value || options.some((option) => option.value === value);
  return (
    <div className="w-full sm:w-52">
      <FormField label={label}>
        <NativeSelect
          className="w-full"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <NativeSelectOption value="">{allLabel}</NativeSelectOption>
          {!isKnown && (
            <NativeSelectOption value={value}>{value}</NativeSelectOption>
          )}
          {options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </FormField>
    </div>
  );
}

export function QueryState({ query, label, children }) {
  if (query.isPending) return <p role="status">Loading {label}…</p>;
  if (query.isError)
    return (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-col items-start gap-3">
          {ticketingError(query.error)}
          <Button size="sm" variant="outline" onClick={() => query.refetch()}>
            <RotateCw data-icon="inline-start" aria-hidden="true" />
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  return children;
}

export function Pager({ page, data, label, onChange }) {
  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));

  useEffect(() => {
    if (page > lastPage) onChange(lastPage, { replace: true });
  }, [page, lastPage, onChange]);

  return (
    <nav
      aria-label={label + " pages"}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-muted-foreground" role="status">
        Page {Math.min(page, lastPage)} of {lastPage} · {data.totalCount}{" "}
        {label}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= lastPage}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

export function DetailList({ items }) {
  return (
    <dl className="grid gap-3 text-sm">
      {items.map(([term, value]) => (
        <div key={term}>
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FormActions({ isSubmitting, submitLabel, onCancel }) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting}
        onClick={onCancel}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : submitLabel}
      </Button>
    </div>
  );
}
