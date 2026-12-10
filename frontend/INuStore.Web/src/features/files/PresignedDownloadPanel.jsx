import { useEffect, useState } from "react";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { fileIdSchema } from "./fileSchema.js";
import { useFileTransfer } from "./useFileTransfer.js";
import { getPresignedDownload, presignedError } from "./api.js";

export default function PresignedDownloadPanel({
  id,
  onChange,
  inputRef,
  report,
}) {
  const [ticket, setTicket] = useState(null);
  const [expired, setExpired] = useState(false);
  const { busy, error, setError, run } = useFileTransfer();
  const validId = fileIdSchema.safeParse(id);
  const matchesId =
    ticket && validId.success && ticket.id === validId.data.toLowerCase();
  useEffect(() => {
    if (!ticket) return;
    const timer = setTimeout(
      () => setExpired(true),
      Math.max(0, Date.parse(ticket.expiresAtUtc) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [ticket]);
  function prepare(event) {
    event.preventDefault();
    setTicket(null);
    setExpired(false);
    if (!validId.success) {
      setError(validId.error.issues[0].message);
      return;
    }
    const requestedId = validId.data.toLowerCase();
    void run(async (signal) => {
      try {
        const result = await getPresignedDownload(requestedId, {
          report,
          signal,
        });
        setTicket({ ...result, id: requestedId });
        setExpired(Date.parse(result.expiresAtUtc) <= Date.now());
      } catch (failure) {
        throw new Error(presignedError(failure), { cause: failure });
      }
    });
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Download by ID</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <form noValidate onSubmit={prepare}>
          <FieldGroup className="max-w-lg">
            <FormField
              label="File ID"
              error={error}
              hint="Enter the ID of a confirmed presigned or multipart upload."
            >
              <Input
                ref={inputRef}
                value={id}
                disabled={busy}
                onChange={(event) => {
                  onChange(event.target.value);
                  setTicket(null);
                  setError("");
                }}
              />
            </FormField>
            <Button className="self-start" disabled={busy}>
              {busy ? "Preparing…" : "Get download link"}
            </Button>
          </FieldGroup>
        </form>
        {matchesId && (
          <>
            <p role="status">
              {expired
                ? "The download link has expired. Get a new link to continue."
                : "Download link ready."}
            </p>
            <p className="text-sm text-muted-foreground">
              Expires {new Date(ticket.expiresAtUtc).toLocaleString()}.
            </p>
            {!expired && (
              <Button asChild variant="outline" className="self-start">
                <a
                  href={ticket.url}
                  referrerPolicy="no-referrer"
                  onClick={(event) => {
                    if (Date.parse(ticket.expiresAtUtc) <= Date.now()) {
                      event.preventDefault();
                      setExpired(true);
                    }
                  }}
                >
                  Download file
                </a>
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
