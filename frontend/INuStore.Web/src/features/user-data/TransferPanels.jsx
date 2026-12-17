import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { EmptyState } from "@/components/ConsolePage.jsx";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { reportDay } from "./mockData.js";
import { downloadBlob, downloadCsv } from "./download.js";
import { createWorkbook } from "./workbook.js";

const pageSize = 8;
const userColumns = ["ID", "Username", "Email"];

function userRows(users) {
  return users.map(({ userId, userName, email }) => [userId, userName, email]);
}

export function UserTable({ users, showCreatedDate = true }) {
  if (!users.length) return <EmptyState>No users found.</EmptyState>;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>Username</TableHead>
          <TableHead>Email</TableHead>
          {showCreatedDate && <TableHead>Created (Bangkok)</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.userId}>
            <TableCell>{user.userId}</TableCell>
            <TableCell className="font-medium">{user.userName}</TableCell>
            <TableCell>{user.email}</TableCell>
            {showCreatedDate && (
              <TableCell>{reportDay(user.createdAtUtc)}</TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function ExportPanel({ users }) {
  const [filter, setFilter] = useState("");
  const [requestedPage, setPage] = useState(1);
  const [scope, setScope] = useState("filtered");
  const search = filter.trim().toLowerCase();
  const matches = users.filter(
    ({ userName, email }) =>
      userName.toLowerCase().includes(search) ||
      email.toLowerCase().includes(search),
  );
  const lastPage = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(requestedPage, lastPage);
  const offset = (page - 1) * pageSize;
  const pageUsers = matches.slice(offset, offset + pageSize);
  const selection = scope === "page" ? pageUsers : matches;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Export user records</CardTitle>
        <CardDescription>
          Filter the list and choose which records to download.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="user-export-search">Search users</FieldLabel>
            <Input
              id="user-export-search"
              type="search"
              placeholder="Username or email"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="user-export-scope">Export scope</FieldLabel>
            <NativeSelect
              id="user-export-scope"
              value={scope}
              onChange={(event) => setScope(event.target.value)}
            >
              <NativeSelectOption value="filtered">
                All matching users
              </NativeSelectOption>
              <NativeSelectOption value="page">Current page</NativeSelectOption>
            </NativeSelect>
          </Field>
        </FieldGroup>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={!selection.length}
            onClick={() =>
              downloadCsv("users.csv", userColumns, userRows(selection))
            }
          >
            <Download data-icon="inline-start" aria-hidden="true" />
            Download CSV ({selection.length})
          </Button>
          <Button
            variant="outline"
            disabled={!selection.length}
            onClick={() =>
              downloadBlob(
                "users.xlsx",
                createWorkbook("Users", [userColumns, ...userRows(selection)]),
              )
            }
          >
            <FileSpreadsheet data-icon="inline-start" aria-hidden="true" />
            Export Excel
          </Button>
        </div>
        <UserTable users={pageUsers} showCreatedDate={false} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" role="status">
            {matches.length ? offset + 1 : 0}–{offset + pageUsers.length} of{" "}
            {matches.length} users
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm">
              Page {page} of {lastPage}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page === lastPage}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
