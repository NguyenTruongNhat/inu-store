import { useState } from "react";
import { EditorSheet } from "./ConsoleOverlays.jsx";
import FormField from "./FormField.jsx";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export function CatalogTable({ entries, onSelect }) {
  return (
    <Table className="min-w-[33rem]">
      <TableHeader className="bg-muted/50">
        <TableRow>
          <TableHead scope="col" className="w-20 pl-4">
            ID
          </TableHead>
          <TableHead scope="col" className="w-64">
            Name
          </TableHead>
          <TableHead scope="col">Description</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="pl-4 tabular-nums text-muted-foreground">
              {entry.id}
            </TableCell>
            <TableCell>
              <Button
                variant="link"
                size="sm"
                className="justify-start px-0"
                onClick={() => onSelect(entry)}
              >
                {entry.name}
              </Button>
            </TableCell>
            <TableCell className="max-w-lg whitespace-normal wrap-anywhere text-muted-foreground">
              {entry.description || "—"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function CatalogEditor({
  title,
  initial,
  onClose,
  onSave,
  returnFocus,
  error,
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [nameError, setNameError] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setNameError("Enter a name before saving.");
      event.currentTarget.elements.name.focus();
      return;
    }
    onSave({ name: name.trim(), description });
  }

  return (
    <EditorSheet title={title} onClose={onClose} returnFocus={returnFocus}>
      <form onSubmit={submit}>
        <FieldGroup>
          <FormField label="Name" error={nameError || error}>
            <Input
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError("");
              }}
              maxLength={256}
              required
            />
          </FormField>
          <FormField label="Description">
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={5}
            />
          </FormField>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </FieldGroup>
      </form>
    </EditorSheet>
  );
}

export function CatalogDetails({ entry }) {
  return (
    <dl className="grid gap-3 text-sm">
      <div>
        <dt className="text-muted-foreground">ID</dt>
        <dd>{entry.id}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Name</dt>
        <dd className="wrap-anywhere">{entry.name}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Description</dt>
        <dd className="wrap-anywhere">
          {entry.description || "No description"}
        </dd>
      </div>
    </dl>
  );
}
