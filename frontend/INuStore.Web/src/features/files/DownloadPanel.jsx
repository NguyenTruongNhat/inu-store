import { useState } from "react";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { downloadDirect, fileError } from "./api.js";
import { fileIdSchema } from "./fileSchema.js";
import { useFileTransfer } from "./useFileTransfer.js";

export default function DownloadPanel({ id, onChange, inputRef, report }) {
  const { busy, error, setError, run, cancel } = useFileTransfer();
  const [message, setMessage] = useState("");
  function download(event) {
    event.preventDefault();
    const parsed = fileIdSchema.safeParse(id);
    setMessage("");
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    void run(async (signal) => {
      try {
        const { blob, name } = await downloadDirect(parsed.data, {
          report,
          signal,
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage("Download started for " + name + ".");
      } catch (failure) {
        throw new Error(fileError(failure), { cause: failure });
      }
    });
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Download by ID</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <form noValidate onSubmit={download}>
          <FieldGroup className="max-w-lg">
            <FormField
              label="File ID"
              error={error}
              hint="Enter the ID of a directly uploaded file."
            >
              <Input
                ref={inputRef}
                value={id}
                disabled={busy}
                onChange={(event) => {
                  onChange(event.target.value);
                  setError("");
                  setMessage("");
                }}
              />
            </FormField>
            <div className="flex gap-2">
              <Button disabled={busy}>
                {busy ? "Downloading…" : "Download"}
              </Button>
              {busy && (
                <Button variant="outline" type="button" onClick={cancel}>
                  Cancel
                </Button>
              )}
            </div>
          </FieldGroup>
        </form>
        {message && (
          <p role="status" className="text-sm wrap-anywhere">
            {message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
