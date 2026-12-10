import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFileTransfer } from "./useFileTransfer.js";
import { presignedFileSchema } from "./fileSchema.js";
import {
  createPresignedUpload,
  uploadToPresignedUrl,
  completePresignedUpload,
  presignedError,
} from "./api.js";

export default function PresignedUploadPanel({
  report,
  fillDownloadId,
  onBusyChange,
}) {
  const [file, setFile] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [step, setStep] = useState("ticket");
  const [result, setResult] = useState(null);
  const fileInput = useRef(null);
  const resultInput = useRef(null);
  const { busy, error, setError, run } = useFileTransfer();
  useEffect(() => {
    onBusyChange(busy);
  }, [busy, onBusyChange]);

  async function confirm(currentTicket, signal) {
    setStep("confirm");
    try {
      const uploaded = await completePresignedUpload(currentTicket.fileId, {
        report,
        signal,
      });
      setResult(uploaded);
      setStep("complete");
      toast.success("File uploaded and confirmed.");
    } catch (failure) {
      if (!signal.aborted && failure.status === 404) setStep("upload");
      throw failure;
    }
  }
  function upload() {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    const valid = presignedFileSchema.safeParse({
      fileName: file.name,
      contentType: file.type || "application/octet-stream",
    });
    if (!valid.success) {
      setError(valid.error.issues[0].message);
      return;
    }
    void run(async (signal) => {
      try {
        let currentTicket = ticket;
        if (!currentTicket) {
          setStep("ticket");
          currentTicket = await createPresignedUpload(file, { report, signal });
          setTicket(currentTicket);
        }
        if (step === "confirm") {
          await confirm(currentTicket, signal);
          return;
        }
        setStep("upload");
        if (Date.parse(currentTicket.expiresAtUtc) <= Date.now())
          throw new Error("The upload URL has expired. Start a new upload.");
        try {
          await uploadToPresignedUrl(currentTicket, file, { report, signal });
        } catch (uploadFailure) {
          signal.throwIfAborted();
          // The object may exist even when the browser did not receive the PUT response.
          try {
            await confirm(currentTicket, signal);
          } catch (confirmationFailure) {
            if (confirmationFailure.status === 404)
              throw new Error(
                uploadFailure.message +
                  " The file was not found during confirmation. Retry upload or start a new upload.",
                { cause: confirmationFailure },
              );
            throw confirmationFailure;
          }
          return;
        }
        await confirm(currentTicket, signal);
      } catch (failure) {
        throw new Error(presignedError(failure), { cause: failure });
      }
    });
  }
  function reset() {
    fileInput.current.value = "";
    setFile(null);
    setTicket(null);
    setResult(null);
    setStep("ticket");
    setError("");
    fileInput.current.focus();
  }
  async function copyId() {
    try {
      await navigator.clipboard.writeText(result.id);
      toast.success("File ID copied.");
    } catch {
      resultInput.current?.focus();
      resultInput.current?.select();
    }
  }
  const labels = {
    ticket: "Get upload URL",
    upload: "Upload to S3",
    confirm: "Confirm upload",
    complete: "Upload complete",
  };
  return (
    <FieldGroup>
      <Badge variant="secondary" className="w-fit">
        Live API
      </Badge>
      <FormField label="Choose file" error={error}>
        <Input
          ref={fileInput}
          type="file"
          disabled={busy || Boolean(ticket)}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setError("");
          }}
        />
      </FormField>
      {file && (
        <p className="text-sm wrap-anywhere">
          {file.name} · {file.size.toLocaleString()} bytes
        </p>
      )}
      <ol className="flex flex-wrap gap-2" aria-label="Upload steps">
        {["ticket", "upload", "confirm"].map((item) => (
          <li key={item} aria-current={item === step ? "step" : undefined}>
            <Badge variant={item === step ? "default" : "outline"}>
              {labels[item]}
            </Badge>
          </li>
        ))}
      </ol>
      <p role="status">
        {busy
          ? labels[step] + "…"
          : result
            ? "Upload complete."
            : ticket
              ? "File ID reserved. Continue the upload or start a new upload."
              : "Choose a file to upload."}
      </p>
      {ticket && !result && (
        <p className="text-sm wrap-anywhere">
          Pending file ID · {ticket.fileId}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {!result && (
          <Button disabled={!file || busy} onClick={upload}>
            {busy
              ? "Working…"
              : step === "confirm"
                ? "Retry confirmation"
                : ticket
                  ? "Retry upload"
                  : "Upload"}
          </Button>
        )}
        <Button variant="outline" disabled={busy || !file} onClick={reset}>
          Start new upload
        </Button>
      </div>
      {result && (
        <>
          <p className="text-sm wrap-anywhere">
            {result.originalFileName} · {result.size.toLocaleString()} bytes ·{" "}
            {result.contentType} · {result.storageProvider}
          </p>
          <FormField label="Uploaded file ID">
            <Input ref={resultInput} value={result.id} readOnly />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyId}>
              Copy ID
            </Button>
            <Button onClick={() => fillDownloadId(result.id)}>
              Use this ID
            </Button>
          </div>
        </>
      )}
    </FieldGroup>
  );
}
