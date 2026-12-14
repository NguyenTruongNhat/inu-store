import { useState } from "react";
import { Badge } from "@/components/ui/badge";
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
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
const demoRoles = [
  { roleId: 1, name: "Admin" },
  { roleId: 2, name: "Manager" },
  { roleId: 3, name: "Viewer" },
];

function Exercise({ title, description, method, response, request, children }) {
  const [preview, setPreview] = useState(null);

  function previewRequest(event) {
    event.preventDefault();
    setPreview(request(new FormData(event.currentTarget)));
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <Badge variant="outline">Backend required</Badge>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Method</dt>
          <dd>
            <code>{method}</code>
          </dd>
          <dt className="text-muted-foreground">Response</dt>
          <dd>{response}</dd>
        </dl>
        <form onSubmit={previewRequest} onChange={() => setPreview(null)}>
          <FieldGroup>
            {children}
            <div>
              <Button type="submit" variant="outline">
                Preview request
              </Button>
            </div>
          </FieldGroup>
        </form>
        {preview !== null && (
          <div
            className="flex min-w-0 flex-col gap-1 rounded-md border p-3 text-sm"
            role="status"
          >
            <p className="font-medium">Request preview · API pending</p>
            <p className="wrap-anywhere text-muted-foreground">{preview}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function BackendExercisesPanel() {
  return (
    <section
      aria-labelledby="backend-exercises-heading"
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="backend-exercises-heading" className="text-lg font-semibold">
          Role file operations
        </h2>
        <p className="text-sm text-muted-foreground">
          Preview the proposed requests and responses for each Role API. These
          forms run locally and use sample Role IDs.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Exercise
          title="Export roles to CSV"
          description="Read up to 100 roles from the database. Export ID, name and description."
          method="GET"
          response="CSV file"
          request={() => "No input. Read up to 100 roles."}
        />
        <Exercise
          title="Export roles by name"
          description="Find roles whose names contain the search text and export the matching rows."
          method="GET"
          response="CSV file"
          request={(data) =>
            new URLSearchParams({ name: data.get("name").trim() }).toString()
          }
        >
          <Field>
            <FieldLabel htmlFor="exercise-role-name">
              Role name contains
            </FieldLabel>
            <Input
              id="exercise-role-name"
              name="name"
              placeholder="Manager"
              required
              pattern={String.raw`.*\S.*`}
            />
          </Field>
        </Exercise>
        <Exercise
          title="Validate a roles CSV"
          description="Check each row for a missing role name or a duplicate name in the file. Description is optional."
          method="POST"
          response="JSON with row number, field and error"
          request={(data) =>
            "multipart/form-data · file = " + data.get("file").name
          }
        >
          <Field>
            <FieldLabel htmlFor="exercise-csv">CSV file</FieldLabel>
            <Input
              id="exercise-csv"
              name="file"
              type="file"
              accept=".csv,text/csv"
              required
            />
            <FieldDescription>
              Expected columns are Name and Description. Preview uses the
              filename only.
            </FieldDescription>
          </Field>
        </Exercise>
        <Exercise
          title="Download a role details PDF"
          description="Find a role by ID and generate a one-page PDF with the INuStore name, role name and description."
          method="GET"
          response="PDF file · 404 for an unknown role"
          request={(data) => "roleId = " + data.get("roleId")}
        >
          <Field>
            <FieldLabel htmlFor="exercise-pdf-role">Demo role</FieldLabel>
            <NativeSelect
              id="exercise-pdf-role"
              name="roleId"
              required
              defaultValue=""
            >
              <NativeSelectOption value="" disabled>
                Choose a role
              </NativeSelectOption>
              {demoRoles.map(({ roleId, name }) => (
                <NativeSelectOption key={roleId} value={roleId}>
                  {name} (ID {roleId})
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </Exercise>
      </div>
    </section>
  );
}
