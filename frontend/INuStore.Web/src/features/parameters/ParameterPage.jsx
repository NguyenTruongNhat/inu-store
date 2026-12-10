import { useDemoStore } from "@/layout/demoStore.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { toast } from "sonner";
import { PageHeading, AccessDenied } from "@/components/ConsolePage.jsx";
import { EditorSheet } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { useRef, useState } from "react";
import { useOutletContext } from "react-router";

export default function ParameterPage() {
  const report = useOutletContext();
  const role = useAuthStore((state) => state.session?.account.role);
  const parameters = useDemoStore((state) => state.parameters);
  const setParameters = useDemoStore((state) => state.setParameters);
  const returnFocus = useRef(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState("");
  const admin = role === "Admin";
  const prefix = "/api/v1/ApplicationParameter/";

  function lookup(event) {
    event.preventDefault();
    const key = query.trim();
    if (!key) {
      setLookupError("Enter a parameter key.");
      return;
    }
    setLookupError("");
    setResult(null);
    const route = prefix + "GetByKey?key=" + encodeURIComponent(key);
    if (!Object.hasOwn(parameters, key)) {
      const message = "No parameter was found for “" + key + "”.";
      setLookupError(message);
      report("GET", route, 404, message);
      return;
    }
    setResult(key);
    report("GET", route, 200, { key, value: parameters[key] });
  }

  function openPanel(key) {
    setError("");
    setPanel({
      editing: key !== undefined,
      key: key ?? "",
      value: key === undefined ? "" : parameters[key],
    });
  }

  function save(event) {
    event.preventDefault();
    const { editing, value } = panel;
    const key = panel.key.trim();
    if (!key) {
      setError("Enter a key before saving.");
      return;
    }
    setError("");
    const method = editing ? "PUT" : "POST";
    const route = prefix + (editing ? "Update" : "Create");
    const duplicate = !editing && Object.hasOwn(parameters, key);
    if (duplicate) {
      const message = "This key already exists.";
      setError(message);
      report(method, route, 409, message);
      return;
    }
    setParameters((current) => ({ ...current, [key]: value }));
    setResult(key);
    setQuery(key);
    toast.success("Saved parameter " + key + ".");
    setLookupError("");
    report(method, route, 200, null);
    setPanel(null);
  }

  return (
    <>
      <PageHeading
        title="Application Parameters"
        description="Find and edit configuration values by key."
        action={
          admin && <Button onClick={() => openPanel()}>Create parameter</Button>
        }
      />

      <Card className="min-w-0 px-4 sm:px-5">
        {!admin ? (
          <AccessDenied />
        ) : (
          <>
            <form
              className="flex flex-wrap items-start gap-3 sm:items-center sm:[&_[data-slot=field]]:max-w-sm"
              onSubmit={lookup}
            >
              <FormField
                label="Search by key"
                error={lookupError}
                hint="For example: Store.DisplayName, Store.WelcomeMessage, or Store.FooterNote."
              >
                <Input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLookupError("");
                  }}
                  required
                  maxLength={256}
                />
              </FormField>
              <Button type="submit">Search</Button>
            </form>

            {result && (
              <article className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-semibold">
                    <code>{result}</code>
                  </h2>
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => openPanel(result)}
                  >
                    Edit
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">Value</p>
                {parameters[result] === "" ? (
                  <p className="text-sm text-muted-foreground">Empty value</p>
                ) : (
                  <pre className="text-sm whitespace-pre-wrap wrap-anywhere">
                    {parameters[result]}
                  </pre>
                )}
              </article>
            )}
          </>
        )}
      </Card>
      {panel && (
        <EditorSheet
          returnFocus={returnFocus}
          title={panel.editing ? "Edit parameter" : "Create parameter"}
          onClose={() => setPanel(null)}
        >
          <form onSubmit={save}>
            <FieldGroup>
              <FormField label="Key" error={error}>
                <Input
                  value={panel.key}
                  onChange={(event) =>
                    setPanel({ ...panel, key: event.target.value })
                  }
                  maxLength={256}
                  required
                  readOnly={panel.editing}
                />
              </FormField>
              <FormField
                label="Value"
                hint="You can leave this empty. Spaces and line breaks are preserved."
              >
                <Textarea
                  value={panel.value}
                  onChange={(event) =>
                    setPanel({ ...panel, value: event.target.value })
                  }
                  rows={8}
                />
              </FormField>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setPanel(null)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save</Button>
              </div>
            </FieldGroup>
          </form>
        </EditorSheet>
      )}
    </>
  );
}
