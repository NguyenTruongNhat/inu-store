import { useDemoStore } from "@/layout/demoStore.js";
import { ArrowUpRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { toast } from "sonner";
import { PageHeading } from "@/components/ConsolePage.jsx";
import FormField from "@/components/FormField.jsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { demoFileId } from "@/layout/demoData.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import DirectUploadPanel from "./DirectUploadPanel.jsx";
import DownloadPanel from "./DownloadPanel.jsx";
import PresignedUploadPanel from "./PresignedUploadPanel.jsx";
import PresignedDownloadPanel from "./PresignedDownloadPanel.jsx";

const modes = [
  { id: "direct", label: "Direct Upload", steps: ["Upload"] },
  {
    id: "presigned",
    label: "Presigned URL",
    steps: ["Get upload URL", "Upload to S3", "Confirm upload"],
    guide: "https://localhost:7005/upload-test",
  },
  {
    id: "multipart",
    label: "Multipart Upload",
    steps: ["Start upload session", "Upload parts", "Complete upload"],
    guide: "https://localhost:7005/multipart-upload-test",
  },
];
const filePrefix = "/api/v1/Files";
const partSize = 5 * 1024 * 1024;
const noFile = { name: "", size: 0 };
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default function FilesPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <FilesWorkspace key={accountId} />;
}

function FilesWorkspace() {
  const report = useOutletContext();
  const files = useDemoStore((state) => state.files);
  const setFiles = useDemoStore((state) => state.setFiles);
  const [tab, setTab] = useState("direct");
  const [uploading, setUploading] = useState(false);
  const [downloadId, setDownloadId] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const downloadInput = useRef(null);

  function findFile(event) {
    event.preventDefault();
    const id = downloadId.trim().toLowerCase();
    setResult(null);
    if (!uuidPattern.test(id)) {
      setError("The file ID must be a UUID.");
      return;
    }

    const route = filePrefix + "/" + id;
    if (!Object.hasOwn(files, id)) {
      const message = "No file was found with this ID.";
      setError(message);
      report("GET", route, 404, message);
      return;
    }

    const file = files[id];
    setError("");
    setResult({ ...file, id });
    report("GET", route, 200, { fileName: file.name, size: file.size });
  }

  function changeDownloadId(id) {
    setDownloadId(id);
    setResult(null);
    setError("");
  }

  function fillDownloadId(id) {
    changeDownloadId(id);
    downloadInput.current.focus();
  }

  function saveSample(downloadedFile) {
    const content =
      "INuStore demo\nFile: " +
      downloadedFile.name +
      "\nID: " +
      downloadedFile.id;
    const url = URL.createObjectURL(
      new Blob([content], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "inustore-demo.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Sample file downloaded.");
  }

  return (
    <>
      <PageHeading
        title="Files"
        description="Upload files and download by ID."
      />
      <Card>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (!uploading) setTab(value);
          }}
        >
          <TabsList
            variant="line"
            aria-label="Upload method"
            className="mx-4 h-auto max-w-[calc(100%-2rem)] flex-wrap justify-start"
          >
            {modes.map(({ id, label }) => (
              <TabsTrigger key={id} value={id} disabled={uploading}>
                {label}
                {id === "multipart" && " · Demo"}
              </TabsTrigger>
            ))}
          </TabsList>
          {modes.map((mode) => (
            <TabsContent
              key={mode.id}
              value={mode.id}
              forceMount={mode.id === "presigned" ? true : undefined}
              hidden={tab !== mode.id}
              className="p-4 pb-0"
            >
              {mode.id === "direct" ? (
                <DirectUploadPanel
                  report={report}
                  fillDownloadId={fillDownloadId}
                  onBusyChange={setUploading}
                />
              ) : mode.id === "presigned" ? (
                <PresignedUploadPanel
                  report={report}
                  fillDownloadId={fillDownloadId}
                  onBusyChange={setUploading}
                />
              ) : (
                <UploadPanel
                  mode={mode}
                  report={report}
                  onResult={(id, file) =>
                    setFiles((current) => ({ ...current, [id]: file }))
                  }
                  fillDownloadId={fillDownloadId}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </Card>
      {tab === "direct" ? (
        <DownloadPanel
          id={downloadId}
          onChange={changeDownloadId}
          inputRef={downloadInput}
          report={report}
        />
      ) : tab === "presigned" ? (
        <PresignedDownloadPanel
          id={downloadId}
          onChange={changeDownloadId}
          inputRef={downloadInput}
          report={report}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Demo download by ID</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <form onSubmit={findFile}>
              <FieldGroup className="max-w-lg gap-3">
                <FormField label="File ID" error={error}>
                  <Input
                    ref={downloadInput}
                    placeholder="File UUID"
                    value={downloadId}
                    required
                    onChange={(event) => changeDownloadId(event.target.value)}
                  />
                </FormField>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit">Download</Button>
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => fillDownloadId(demoFileId)}
                  >
                    Use sample ID
                  </Button>
                </div>
              </FieldGroup>
            </form>
            {result && (
              <div className="flex flex-wrap items-center gap-3 border-t pt-3">
                <p role="status" className="text-sm">
                  Found {result.name} · {formatSize(result.size)}
                </p>
                <Button variant="outline" onClick={() => saveSample(result)}>
                  Save sample file
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}

function UploadPanel({ mode, report, onResult, fillDownloadId }) {
  const [file, setFile] = useState(noFile);
  const [stage, setStage] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [completedParts, setCompletedParts] = useState(0);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef(null);
  const resultInput = useRef(null);
  const progressLabel = useId();

  const multipart = mode.id === "multipart";
  const sessionRoute = filePrefix + "/multipart-uploads";
  const partCount = Math.ceil(file.size / partSize);

  function reset(nextFile) {
    setFile(nextFile ? { name: nextFile.name, size: nextFile.size } : noFile);
    setStage(0);
    setSessionId("");
    setCompletedParts(0);
    setResult("");
    setError("");
  }

  function finish(id, route, uploadedFile) {
    const metadata = { name: uploadedFile.name, size: uploadedFile.size };
    onResult(id, metadata);
    report("POST", route, 200, { id, fileName: file.name, size: file.size });
    setResult(id);
    setStage(mode.steps.length);
    toast.success("Demo upload complete.");
  }

  function advance() {
    if (stage === 0) {
      if (multipart && (partCount < 1 || partCount > 128)) {
        const message = "Choose a file between 1 byte and 640 MiB.";
        setError(message);
        report("POST", sessionRoute, 400, message);
        return;
      }
      const id = crypto.randomUUID();
      setSessionId(id);
      setStage(1);
      if (multipart) {
        report("POST", sessionRoute, 200, { id, partSize, partCount });
      } else {
        report("POST", filePrefix + "/presigned-upload", 200, {
          id,
          uploadUrl: "[redacted]",
        });
      }
      return;
    }

    if (stage === 1) {
      if (multipart) {
        const partNumber = completedParts + 1;
        setCompletedParts(partNumber);
        report("POST", sessionRoute + "/" + sessionId + "/parts", 200, {
          partNumber,
          uploadUrl: "[redacted]",
        });
        if (partNumber === partCount) setStage(2);
      } else {
        report("PUT", "[S3 URL redacted]", 200, null);
        setStage(2);
      }
      return;
    }

    const route = multipart
      ? sessionRoute + "/" + sessionId + "/complete"
      : filePrefix + "/" + sessionId + "/complete-upload";
    finish(sessionId, route, file);
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(result);
      toast.success("File ID copied.");
    } catch {
      resultInput.current?.select();
      resultInput.current?.focus();
    }
  }

  return (
    <FieldGroup className="gap-4">
      {mode.guide && (
        <Button asChild variant="link" className="w-fit px-0">
          <a href={mode.guide} target="_blank" rel="noreferrer">
            Open development demo{" "}
            <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
      )}
      <FormField label="Choose file" error={error}>
        <Input
          ref={fileInput}
          type="file"
          disabled={multipart && Boolean(sessionId) && !result}
          onChange={(event) => reset(event.target.files?.[0] ?? null)}
        />
      </FormField>
      {file !== noFile && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
          <span className="wrap-anywhere">
            <strong>{file.name}</strong> · {formatSize(file.size)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={multipart && Boolean(sessionId) && !result}
            onClick={() => {
              fileInput.current.value = "";
              reset(null);
              fileInput.current.focus();
            }}
          >
            Remove file
          </Button>
        </div>
      )}
      {mode.steps.length > 1 && (
        <ol className="flex flex-wrap gap-2">
          {mode.steps.map((step, index) => (
            <li key={step} aria-current={index === stage ? "step" : undefined}>
              <Badge variant={index === stage ? "default" : "outline"}>
                {index + 1}. {step}
                {index < stage && " · Done"}
              </Badge>
            </li>
          ))}
        </ol>
      )}
      {multipart && sessionId && (
        <div className="flex flex-col gap-2">
          <p className="text-sm" id={progressLabel}>
            Uploaded {completedParts} of {partCount} parts
          </p>
          <Progress
            aria-labelledby={progressLabel}
            value={(100 * completedParts) / partCount}
          />
        </div>
      )}
      {result ? (
        <>
          <FormField label="Uploaded file ID">
            <Input ref={resultInput} readOnly value={result} />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyId}>
              Copy ID
            </Button>
            <Button onClick={() => fillDownloadId(result)}>Use this ID</Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button disabled={file === noFile} onClick={advance}>
            {multipart && stage === 1
              ? "Upload part " + (completedParts + 1)
              : mode.steps[stage]}
          </Button>
          {multipart && sessionId && (
            <Button
              variant="outline"
              onClick={() => {
                report("DELETE", sessionRoute + "/" + sessionId, 204);
                reset(file);
                toast.success("Multipart session canceled.");
              }}
            >
              Cancel session
            </Button>
          )}
        </div>
      )}
    </FieldGroup>
  );
}
