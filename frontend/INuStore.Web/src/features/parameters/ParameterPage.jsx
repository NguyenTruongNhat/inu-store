import { RotateCw, Search } from "lucide-react";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { CreateButton, PageHeading } from "@/components/ConsolePage.jsx";
import FormField from "@/components/FormField.jsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ParameterEditor from "./ParameterEditor.jsx";
import { parameterSearchSchema } from "./parameterSchema.js";
import {
  getParameterByKey,
  createParameter,
  updateParameter,
  parameterKeys,
  parameterError,
} from "./api.js";

export default function ParameterPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <ParameterWorkspace key={accountId} accountId={accountId} />;
}

function ParameterWorkspace({ accountId }) {
  const client = useQueryClient();
  const returnFocus = useRef(null);
  const pending = useRef(false);
  const [lookupKey, setLookupKey] = useState("");
  const [panel, setPanel] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(parameterSearchSchema),
    defaultValues: { key: "" },
  });
  const lookup = useQuery({
    queryKey: [...parameterKeys(accountId), lookupKey],
    queryFn: ({ signal }) => getParameterByKey(lookupKey, { signal }),
    enabled: Boolean(lookupKey),
    retry: false,
  });
  const parameter = lookup.data?.parameter;

  function search(values) {
    if (values.key === lookupKey) void lookup.refetch();
    else setLookupKey(values.key);
  }
  function close() {
    if (!pending.current) setPanel(null);
  }
  async function save(values) {
    if (pending.current) return;
    pending.current = true;
    try {
      if (panel.mode === "edit") await updateParameter(values);
      else await createParameter(values);
      toast.success("Parameter saved.");
      setPanel(null);
      reset({ key: values.key });
      setLookupKey(values.key);
      await client.invalidateQueries({ queryKey: parameterKeys(accountId) });
    } finally {
      pending.current = false;
    }
  }

  return (
    <>
      <PageHeading
        title="Application Parameters"
        description="Find and edit configuration values by key."
        action={
          <CreateButton onClick={() => setPanel({ mode: "create" })}>
            Create parameter
          </CreateButton>
        }
      />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <form
            className="flex flex-wrap items-start gap-3 sm:[&_[data-slot=field]]:max-w-sm"
            noValidate
            onSubmit={handleSubmit(search)}
          >
            <FormField
              label="Search by key"
              error={errors.key?.message}
              hint="For example: Store.DisplayName."
            >
              <Input {...register("key")} />
            </FormField>
            <Button type="submit" disabled={lookup.isFetching}>
              <Search data-icon="inline-start" aria-hidden="true" />
              {lookup.isFetching ? "Searching…" : "Search"}
            </Button>
          </form>
          {!lookupKey ? (
            <p className="text-sm text-muted-foreground">
              Enter a key to find a parameter.
            </p>
          ) : lookup.isFetching || lookup.isPending ? (
            <p role="status">Loading parameter {lookupKey}…</p>
          ) : lookup.isError ? (
            <div className="flex flex-col items-start gap-3">
              <p role="alert">
                {parameterError(lookup.error)} Key · {lookupKey}
              </p>
              <Button variant="outline" onClick={() => lookup.refetch()}>
                <RotateCw data-icon="inline-start" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : (
            parameter && (
              <Card className="min-w-0">
                <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                  <CardTitle className="wrap-anywhere">
                    <code>{parameter.key}</code>
                  </CardTitle>
                  <Button
                    variant="outline"
                    onClick={() => setPanel({ mode: "edit", parameter })}
                  >
                    Edit
                  </Button>
                </CardHeader>
                <CardContent>
                  <p className="mb-2 text-sm text-muted-foreground">Value</p>
                  {parameter.value === "" ? (
                    <p className="text-sm text-muted-foreground">Empty value</p>
                  ) : (
                    <pre className="text-sm whitespace-pre-wrap wrap-anywhere">
                      {parameter.value}
                    </pre>
                  )}
                </CardContent>
              </Card>
            )
          )}
        </CardContent>
      </Card>
      {panel && (
        <ParameterEditor
          parameter={panel.parameter}
          returnFocus={returnFocus}
          onClose={close}
          onSave={save}
        />
      )}
    </>
  );
}
