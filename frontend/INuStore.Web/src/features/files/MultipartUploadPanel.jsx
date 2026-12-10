import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { presignedFileSchema } from "./fileSchema.js";
import { useFileTransfer } from "./useFileTransfer.js";
import {
  startMultipartUpload,
  signMultipartPart,
  uploadMultipartPart,
  completeMultipartUpload,
  abortMultipartUpload,
  presignedError,
} from "./api.js";

export default function MultipartUploadPanel({
  report,
  fillDownloadId,
  onBusyChange,
}) {
  const [file, setFile] = useState(null);
  const [session, setSession] = useState(null);
  const [parts, setParts] = useState([]);
  const [step, setStep] = useState("ready");
  const [result, setResult] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const fileInput = useRef(null);
  const resultInput = useRef(null);
  const operation = useRef(null);
  const completing = useRef(false);
  const cancelPending = useRef(false);
  const mounted = useRef(true);
  const { busy, error, setError, run, cancel } = useFileTransfer();

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    onBusyChange(busy || cancelling);
  }, [busy, cancelling, onBusyChange]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => setUnavailable(true),
      Math.max(0, Date.parse(session.expiresAtUtc) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session]);

  function clear() {
    setFile(null);
    setSession(null);
    setParts([]);
    setResult(null);
    setStep("ready");
    setUnavailable(false);
    setError("");
    completing.current = false;
    fileInput.current.value = "";
    fileInput.current.focus();
  }
  function handleFailure(failure) {
    if (failure.status === 404) {
      setUnavailable(true);
      throw new Error(
        "This upload session has expired or is no longer available. Start a new upload.",
        { cause: failure },
      );
    }
    throw new Error(presignedError(failure), { cause: failure });
  }
  function upload() {
    if (cancelPending.current || unavailable) return;
    if (!file || file.size < 1 || file.size > 640 * 1024 * 1024) {
      setError("Choose a file between 1 byte and 640 MiB.");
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
    operation.current = run(async (signal) => {
      try {
        let currentSession = session;
        if (!currentSession) {
          setStep("Starting upload session…");
          currentSession = await startMultipartUpload(file, { report, signal });
          setSession(currentSession);
        }
        if (
          Math.ceil(file.size / currentSession.partSize) !==
          currentSession.partCount
        )
          throw new Error(
            "The server returned inconsistent part sizes. Cancel this session and start again.",
          );
        if (Date.parse(currentSession.expiresAtUtc) <= Date.now()) {
          setUnavailable(true);
          throw new Error(
            "The upload session has expired. Start a new upload.",
          );
        }
        const uploadedParts = [...parts];
        for (
          let partNumber = 1;
          partNumber <= currentSession.partCount;
          partNumber++
        ) {
          if (uploadedParts.some((part) => part.partNumber === partNumber))
            continue;
          signal.throwIfAborted();
          setStep(
            "Uploading part " +
              partNumber +
              " of " +
              currentSession.partCount +
              "…",
          );
          const ticket = await signMultipartPart(
            currentSession.id,
            partNumber,
            { report, signal },
          );
          const start = (partNumber - 1) * currentSession.partSize;
          const chunk = file.slice(
            start,
            Math.min(start + currentSession.partSize, file.size),
          );
          const uploaded = await uploadMultipartPart(
            ticket,
            chunk,
            partNumber,
            { report, signal },
          );
          uploadedParts.push(uploaded);
          setParts([...uploadedParts]);
        }
        signal.throwIfAborted();
        completing.current = true;
        setStep("Completing upload…");
        const uploaded = await completeMultipartUpload(
          currentSession.id,
          uploadedParts.sort((a, b) => a.partNumber - b.partNumber),
          { report, signal },
        );
        setResult(uploaded);
        setStep("Upload complete.");
        toast.success("Multipart upload complete.");
      } catch (failure) {
        if (!signal.aborted) handleFailure(failure);
      }
    });
  }
  async function cancelSession() {
    if (!session || completing.current || cancelPending.current) return;
    cancelPending.current = true;
    setCancelling(true);
    cancel();
    // Stop the part loop before asking the backend to remove its upload session.
    await operation.current;
    if (!mounted.current) return;
    try {
      await run(async (signal) => {
        try {
          await abortMultipartUpload(session.id, { report, signal });
          clear();
          toast.success("Upload session cancelled.");
        } catch (failure) {
          if (!signal.aborted) handleFailure(failure);
        }
      });
    } finally {
      cancelPending.current = false;
      if (mounted.current) setCancelling(false);
    }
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
  const awaitingCompletion = step === "Completing upload…";
  return (
    <FieldGroup>
      <Badge className="w-fit" variant="secondary">
        Live API
      </Badge>
      <FormField
        label="Choose file"
        error={error}
        hint="Choose a file between 1 byte and 640 MiB."
      >
        <Input
          ref={fileInput}
          type="file"
          disabled={busy || cancelling || Boolean(session)}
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
      {session && (
        <>
          <p className="text-sm wrap-anywhere">Session ID · {session.id}</p>
          <p id="multipart-progress" role="status">
            Uploaded {parts.length} of {session.partCount} parts
          </p>
          <Progress
            aria-labelledby="multipart-progress"
            value={(100 * parts.length) / session.partCount}
          />
        </>
      )}
      <p role="status">
        {cancelling
          ? "Cancelling upload session…"
          : unavailable && !result
            ? "The session is no longer available. Start a new upload."
            : step === "ready"
              ? "Choose a file to upload."
              : step}
      </p>
      <div className="flex flex-wrap gap-2">
        {!result && !unavailable && (
          <Button disabled={!file || busy || cancelling} onClick={upload}>
            {busy
              ? "Working…"
              : awaitingCompletion
                ? "Retry completion"
                : session
                  ? "Retry upload"
                  : "Upload"}
          </Button>
        )}
        {session && !result && !unavailable && (
          <Button
            variant="outline"
            disabled={cancelling || awaitingCompletion}
            onClick={cancelSession}
          >
            Cancel session
          </Button>
        )}
        {(result || unavailable || !session) && (
          <Button
            variant="outline"
            disabled={busy || cancelling || !file}
            onClick={clear}
          >
            Start new upload
          </Button>
        )}
      </div>
      {result && (
        <>
          <p className="text-sm wrap-anywhere">
            {result.originalFileName} · {result.size.toLocaleString()} bytes ·{" "}
            {result.contentType} · {result.storageProvider}
          </p>
          <FormField label="Uploaded file ID">
            <Input ref={resultInput} readOnly value={result.id} />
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
