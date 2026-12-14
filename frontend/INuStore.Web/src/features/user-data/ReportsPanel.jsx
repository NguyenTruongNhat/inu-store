import { useRef, useState } from "react";
import { Download, Package, Printer } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { downloadUsers, reportDay, timeZone } from "./mockData.js";
import { UserTable } from "./TransferPanels.jsx";

const printStyles = `
  @page { margin: 16mm; }
  body { color: #18181b; font: 14px system-ui, sans-serif; margin: 24px; }
  header { border-bottom: 1px solid #d4d4d8; padding-bottom: 12px; }
  header div { display: flex; align-items: center; gap: 8px; }
  svg { width: 24px; height: 24px; }
  h2 { margin: 12px 0 4px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 8px 16px; }
  dd { margin: 0; overflow-wrap: anywhere; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { border-bottom: 1px solid #e4e4e7; text-align: left; padding: 8px; overflow-wrap: anywhere; }
  footer { border-top: 1px solid #d4d4d8; margin-top: 20px; padding-top: 10px; }
  @media print { body { margin: 0; } body > button { display: none; } }
`;

function printReport(documentContent, title) {
  const printWindow = window.open("", "_blank", "popup");
  if (!printWindow) return false;

  printWindow.opener = null;
  const target = printWindow.document;
  target.documentElement.lang = "en";
  target.title = title;
  const style = target.createElement("style");
  style.textContent = printStyles;
  target.head.append(style);
  const printButton = target.createElement("button");
  printButton.textContent = "Print / Save as PDF";
  printButton.addEventListener("click", () => printWindow.print());
  target.body.append(printButton, target.importNode(documentContent, true));
  printWindow.focus();
  printWindow.print();
  return true;
}

function ReportPreview({ report, previewRef }) {
  const user = report.user;
  return (
    <article
      ref={previewRef}
      className="flex flex-col gap-4 rounded-lg border p-4 sm:p-6"
      aria-label="Report preview"
    >
      <header className="flex flex-col gap-2 border-b pb-4">
        <div className="flex items-center gap-2">
          <Package className="size-5" aria-hidden="true" />
          <strong>INuStore</strong>
        </div>
        <h2 className="text-xl font-semibold">{report.title}</h2>
        {!user && (
          <p className="text-sm text-muted-foreground">
            {report.from} to {report.to} · {report.users.length}{" "}
            {report.users.length === 1 ? "user" : "users"}
          </p>
        )}
      </header>
      {user ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt>User ID</dt>
          <dd>{user.userId}</dd>
          <dt>Username</dt>
          <dd className="wrap-anywhere">{user.userName}</dd>
          <dt>Email</dt>
          <dd className="wrap-anywhere">{user.email}</dd>
          <dt>Created (Bangkok)</dt>
          <dd>{reportDay(user.createdAtUtc)}</dd>
        </dl>
      ) : (
        <UserTable users={report.users} />
      )}
      <footer className="border-t pt-4 text-sm text-muted-foreground">
        Generated {report.generatedOn} · INuStore · Demo data
      </footer>
    </article>
  );
}

export default function ReportsPanel({ users }) {
  const [type, setType] = useState("created");
  const [userId, setUserId] = useState("");
  const [from, setFrom] = useState(() => reportDay(Date.now() - 30 * 86400000));
  const [to, setTo] = useState(() => reportDay(Date.now()));
  const [report, setReport] = useState(null);
  const [printBlocked, setPrintBlocked] = useState(false);
  const previewRef = useRef(null);
  const dateError =
    from && to && from > to
      ? "End date must be on or after the start date."
      : "";

  function generate(event) {
    event.preventDefault();
    const generatedOn = reportDay(Date.now());
    if (type === "profile") {
      const user = users.find((record) => String(record.userId) === userId);
      if (!user) return;
      setReport({ title: "User profile", user, generatedOn });
    } else {
      if (!from || !to || dateError) return;
      const matching = users.filter(({ createdAtUtc }) => {
        const day = reportDay(createdAtUtc);
        return day >= from && day <= to;
      });
      setReport({
        title: "Users created",
        users: matching,
        from,
        to,
        generatedOn,
      });
    }
    setPrintBlocked(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate a report</CardTitle>
        <CardDescription>
          Create a printable user profile or a report of users created within a
          date range.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form onSubmit={generate}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="user-report-type">Report type</FieldLabel>
              <NativeSelect
                id="user-report-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <NativeSelectOption value="created">
                  Users created by date
                </NativeSelectOption>
                <NativeSelectOption value="profile">
                  User profile
                </NativeSelectOption>
              </NativeSelect>
            </Field>
            {type === "profile" ? (
              <Field>
                <FieldLabel htmlFor="user-report-user">User</FieldLabel>
                <NativeSelect
                  id="user-report-user"
                  required
                  value={userId}
                  onChange={(event) => setUserId(event.target.value)}
                >
                  <NativeSelectOption value="">
                    Choose a user
                  </NativeSelectOption>
                  {users.map((user) => (
                    <NativeSelectOption key={user.userId} value={user.userId}>
                      {user.userName}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            ) : (
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="user-report-start">
                    Start date ({timeZone})
                  </FieldLabel>
                  <Input
                    id="user-report-start"
                    type="date"
                    required
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                  />
                </Field>
                <Field data-invalid={Boolean(dateError)}>
                  <FieldLabel htmlFor="user-report-end">
                    End date ({timeZone})
                  </FieldLabel>
                  <Input
                    id="user-report-end"
                    type="date"
                    required
                    value={to}
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={
                      dateError ? "user-report-date-error" : undefined
                    }
                    onChange={(event) => setTo(event.target.value)}
                  />
                  {dateError && (
                    <FieldError id="user-report-date-error">
                      {dateError}
                    </FieldError>
                  )}
                </Field>
              </FieldGroup>
            )}
            <div>
              <Button
                type="submit"
                disabled={type === "created" && Boolean(dateError)}
              >
                Generate report
              </Button>
            </div>
          </FieldGroup>
        </form>
        {report && (
          <>
            <ReportPreview report={report} previewRef={previewRef} />
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  setPrintBlocked(
                    !printReport(previewRef.current, report.title),
                  )
                }
              >
                <Printer data-icon="inline-start" aria-hidden="true" />
                Print / Save as PDF
              </Button>
              {report.users && (
                <Button
                  variant="outline"
                  onClick={() =>
                    downloadUsers(
                      "users-created-" +
                        report.from +
                        "-to-" +
                        report.to +
                        ".csv",
                      report.users,
                    )
                  }
                >
                  <Download data-icon="inline-start" aria-hidden="true" />
                  Download report (CSV)
                </Button>
              )}
            </div>
            {printBlocked && (
              <Alert>
                <AlertDescription>
                  Allow pop-ups for this site, then try printing again.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
