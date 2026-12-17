import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage, userKeys, userRequest } from "@/features/users/api.js";
import { ApiError } from "@/lib/api.js";
import { downloadBlob } from "./download.js";
import { createWorkbook } from "./workbook.js";

const templateColumns = ["Username", "Email", "Password"];
const importResult = z.object({ importedCount: z.number().int().positive() });
const importErrors = z.array(
  z.object({
    row: z.number().int().positive().nullish(),
    field: z.string().nullish(),
    message: z.string(),
  }),
);

async function submitWorkbook(file) {
  const body = new FormData();
  body.append("file", file);
  const value = await userRequest("ImportUsers", { method: "POST", body });
  const result = importResult.safeParse(value);
  if (!result.success) {
    throw new ApiError("The API did not confirm how many users were imported.");
  }
  return result.data;
}

export default function ImportPanel({ accountId }) {
  const client = useQueryClient();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const batch = useMutation({
    mutationFn: submitWorkbook,
    retry: false,
    onSuccess: () => {
      setFile(null);
      void client.invalidateQueries({ queryKey: userKeys(accountId) });
    },
  });
  const details = importErrors.safeParse(batch.error?.errors).data ?? [];

  function selectFile(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    event.target.value = "";
    batch.reset();
    if (!/\.xlsx$/i.test(selected.name) || selected.size === 0) {
      setFile(null);
      setFileError("Choose a non-empty .xlsx file.");
      return;
    }
    setFile(selected);
    setFileError("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import users from Excel</CardTitle>
        <CardDescription>
          Fill in the template and select the workbook. The server checks the
          entire file before saving any users.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col items-start gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (file && !batch.isPending) batch.mutate(file);
          }}
        >
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              downloadBlob(
                "users-import-template.xlsx",
                createWorkbook("Users", [templateColumns]),
              )
            }
          >
            <Download data-icon="inline-start" aria-hidden="true" />
            Download template
          </Button>
          <Field>
            <FieldLabel htmlFor="user-import-file">Excel file</FieldLabel>
            <Input
              id="user-import-file"
              type="file"
              accept=".xlsx"
              disabled={batch.isPending}
              aria-invalid={Boolean(fileError)}
              onChange={selectFile}
            />
            {file && <p className="break-all text-sm">Selected: {file.name}</p>}
            {fileError && <p role="alert">{fileError}</p>}
          </Field>
          <Button type="submit" disabled={!file || batch.isPending}>
            {batch.isPending ? "Importing…" : "Import"}
          </Button>
          {batch.isSuccess && (
            <p role="status">Users imported: {batch.data.importedCount}.</p>
          )}
          {batch.isError && (
            <div role="alert">
              <p>
                {batch.error.status === 404
                  ? "The user import endpoint is unavailable."
                  : errorMessage(batch.error)}
              </p>
              {details.length > 0 && (
                <ul className="list-disc pl-5 text-sm">
                  {details.map(({ row, field, message }, index) => (
                    <li key={index}>
                      {row != null && `Row ${row} · `}
                      {field && `${field} · `}
                      {message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
