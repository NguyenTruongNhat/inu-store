import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Printer, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ConsolePage.jsx";
import {
  isBuiltIn,
  roleError,
  roleKeys,
  roleRequest,
  roleSchemas,
} from "@/features/roles/api.js";
import { downloadBlob, downloadCsv } from "./download.js";
import {
  previewRoleCsv,
  printRoles,
  roleColumns,
  roleRows,
} from "./roleFiles.js";
import { createWorkbook } from "./workbook.js";

const maxCsvBytes = 1024 * 1024;

function RoleImport({ roles }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  async function readFile(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPreview(null);
    setError("");
    if (!/\.csv$/i.test(file.name) || file.size > maxCsvBytes) {
      setError("Choose a CSV file up to 1 MiB.");
      return;
    }

    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      const rows = previewRoleCsv(
        text,
        roles.map((role) => role.name),
        isBuiltIn,
      );
      setPreview({ name: file.name, rows });
    } catch (failure) {
      setError(failure.message || "Could not read the CSV file.");
    } finally {
      setReading(false);
    }
  }

  const validCount =
    preview?.rows.filter(({ errors }) => !errors.length).length ?? 0;

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Import preview</CardTitle>
        <CardDescription>
          Validate a CSV against the current role list. This preview does not
          save changes.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field className="max-w-sm" data-invalid={Boolean(error)}>
            <FieldLabel htmlFor="role-import-file">Role CSV</FieldLabel>
            <Input
              id="role-import-file"
              type="file"
              accept=".csv,text/csv"
              aria-describedby="role-import-help"
              aria-invalid={Boolean(error)}
              disabled={reading}
              onChange={readFile}
            />
            <FieldDescription id="role-import-help">
              UTF-8 CSV, up to 1 MiB and 1,000 records. Name is required.
              Description is optional.
            </FieldDescription>
          </Field>
          <Button
            variant="outline"
            onClick={() =>
              downloadCsv("roles-template.csv", ["Name", "Description"], [])
            }
          >
            Download template
          </Button>
        </div>
        {reading && <p role="status">Reading CSV…</p>}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {preview && (
          <>
            <div role="status" className="flex flex-wrap items-center gap-2">
              <span className="wrap-anywhere font-medium">{preview.name}</span>
              <Badge variant="secondary">{validCount} valid</Badge>
              <Badge variant="outline">
                {preview.rows.length - validCount} invalid
              </Badge>
            </div>
            {preview.rows.length === 0 ? (
              <EmptyState>The CSV has no data rows.</EmptyState>
            ) : (
              <Table scrollLabel="Role import preview">
                <TableHeader>
                  <TableRow>
                    {["Record", "Name", "Description", "Validation"].map(
                      (column) => (
                        <TableHead key={column} scope="col">
                          {column}
                        </TableHead>
                      ),
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.map(({ record, name, description, errors }) => (
                    <TableRow key={record}>
                      <TableCell>{record}</TableCell>
                      <TableCell className="wrap-anywhere whitespace-normal">
                        {name || "—"}
                      </TableCell>
                      <TableCell className="wrap-anywhere whitespace-pre-wrap">
                        {description || "—"}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {errors.join(" ") || "Valid"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function RoleTransferPanel({ accountId, active }) {
  const [search, setSearch] = useState("");
  const list = useQuery({
    queryKey: [...roleKeys(accountId), "list"],
    queryFn: ({ signal }) =>
      roleRequest("GetAllRoles", { schema: roleSchemas.list, signal }),
    enabled: active,
    retry: false,
  });
  const roles = list.data?.roles ?? [];
  const query = search.trim().toLowerCase();
  const matches = roles.filter(
    ({ roleId, name, description }) =>
      String(roleId) === query ||
      name.toLowerCase().includes(query) ||
      (description ?? "").toLowerCase().includes(query),
  );
  const canExport = list.isSuccess && matches.length > 0;

  return (
    <section
      className="flex min-w-0 flex-col gap-4"
      aria-label="Role file tools"
    >
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Roles</CardTitle>
          <CardDescription>
            Filter the role list and export the matching rows.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2">
              <Field className="w-full sm:w-64">
                <FieldLabel htmlFor="role-transfer-search">
                  Filter roles
                </FieldLabel>
                <Input
                  id="role-transfer-search"
                  type="search"
                  placeholder="ID, name, or description"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </Field>
              {search && (
                <Button variant="ghost" onClick={() => setSearch("")}>
                  Clear
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={!canExport}
                onClick={() =>
                  downloadCsv("roles.csv", roleColumns, roleRows(matches))
                }
              >
                <Download data-icon="inline-start" /> CSV
              </Button>
              <Button
                variant="outline"
                disabled={!canExport}
                onClick={() =>
                  downloadBlob(
                    "roles.xlsx",
                    createWorkbook("Roles", [
                      roleColumns,
                      ...roleRows(matches),
                    ]),
                  )
                }
              >
                <Download data-icon="inline-start" /> Excel
              </Button>
              <Button
                variant="outline"
                disabled={!canExport}
                onClick={() => {
                  if (!printRoles(matches))
                    toast.error("Allow pop-ups to print or save a PDF.");
                }}
              >
                <Printer data-icon="inline-start" /> Print / PDF
              </Button>
            </div>
          </div>

          {list.isPending && <p role="status">Loading roles…</p>}
          {list.isError && (
            <div className="flex flex-col items-start gap-2">
              <Alert variant="destructive">
                <AlertDescription>{roleError(list.error)}</AlertDescription>
              </Alert>
              <Button
                variant="outline"
                disabled={list.isFetching}
                onClick={() => list.refetch()}
              >
                <RotateCw data-icon="inline-start" /> Try again
              </Button>
            </div>
          )}
          {list.isSuccess && (
            <>
              <p role="status" className="text-sm text-muted-foreground">
                {matches.length} of {roles.length} roles
              </p>
              {matches.length ? (
                <Table scrollLabel="Roles available to export">
                  <TableHeader>
                    <TableRow>
                      {roleColumns.map((column) => (
                        <TableHead key={column} scope="col">
                          {column}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.map(({ roleId, name, description }) => (
                      <TableRow key={roleId}>
                        <TableCell>{roleId}</TableCell>
                        <TableCell className="wrap-anywhere font-medium whitespace-normal">
                          {name}
                        </TableCell>
                        <TableCell className="wrap-anywhere whitespace-pre-wrap">
                          {description || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState>
                  {roles.length ? "No matching roles." : "No roles to display."}
                </EmptyState>
              )}
            </>
          )}
        </CardContent>
      </Card>
      {list.isSuccess && <RoleImport roles={roles} />}
    </section>
  );
}
