import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import FormField from "@/components/FormField.jsx";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { uploadDirect, fileError } from "./api.js";
import { useFileTransfer } from "./useFileTransfer.js";

export default function DirectUploadPanel({ fillDownloadId, onBusyChange }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const fileInput = useRef(null);
  const resultInput = useRef(null);
  const { busy, error, setError, run } = useFileTransfer();
  useEffect(() => {
    onBusyChange(busy);
  }, [busy, onBusyChange]);

  function selectFile(next) {
    setFile(next);
    setResult(null);
    setError("");
  }
  function upload() {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    void run(async (signal) => {
      try {
        const uploaded = await uploadDirect(file, { signal });
        setResult(uploaded);
        toast.success("File uploaded.");
      } catch (failure) {
        throw new Error(fileError(failure), { cause: failure });
      }
    });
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
  return (
    <FieldGroup>
      <Badge variant="secondary" className="w-fit">
        Live API
      </Badge>
      <FormField label="Choose file" error={error}>
        <Input
          ref={fileInput}
          type="file"
          disabled={busy}
          onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
        />
      </FormField>
      {file && (
        <p className="text-sm wrap-anywhere">
          {file.name} · {file.size.toLocaleString()} bytes
        </p>
      )}
      {busy && <p role="status">Uploading…</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!file || busy || Boolean(result)} onClick={upload}>
          {busy ? "Uploading…" : error ? "Retry upload" : "Upload"}
        </Button>
        <Button
          variant="outline"
          disabled={!file || busy}
          onClick={() => {
            fileInput.current.value = "";
            selectFile(null);
            fileInput.current.focus();
          }}
        >
          <X data-icon="inline-start" aria-hidden="true" />
          Clear file
        </Button>
      </div>
      {result && (
        <>
          <p role="status" className="text-sm wrap-anywhere">
            Uploaded {result.originalFileName} · {result.size.toLocaleString()}{" "}
            bytes · {result.contentType} · {result.storageProvider}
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
