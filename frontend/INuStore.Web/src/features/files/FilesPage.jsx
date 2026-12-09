import { useId, useState } from "react";
import { useOutletContext } from "react-router";
import {
  Feedback,
  Field,
  PageHeading,
  ReadState,
  TabBar,
} from "../../components/PreviewUI.jsx";
import { demoFileId, waitForPreview } from "../../layout/demoData.js";

const tabs = [
  { id: "direct", name: "Direct Upload" },
  { id: "presigned", name: "Presigned URL" },
  { id: "multipart", name: "Multipart Upload" },
];

const guideLinks = {
  presigned: "https://localhost:7005/upload-test",
  multipart: "https://localhost:7005/multipart-upload-test",
};
const stages = {
  direct: ["Upload"],
  presigned: ["Get upload URL", "Upload to S3", "Confirm upload"],
  multipart: ["Start upload session", "Upload parts", "Complete upload"],
};
const filePrefix = "/api/v1/Files";
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default function FilesPage() {
  const { files, setFiles, scenario, retryRead, report } = useOutletContext();
  const [tab, setTab] = useState("direct");
  const [uploading, setUploading] = useState(false);
  const [downloadId, setDownloadId] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadResult, setDownloadResult] = useState(null);
  const [error, setError] = useState("");
  const downloadInput = useId();

  async function download(event) {
    event.preventDefault();
    if (downloading) return;
    const id = downloadId.trim().toLowerCase();
    setError("");
    setDownloadResult(null);
    if (!uuidPattern.test(id)) {
      setError("The file ID must be a UUID.");
      return;
    }
    setDownloading(true);
    await waitForPreview();
    setDownloading(false);
    const route = filePrefix + "/" + id;
    if (scenario === "empty" || !Object.hasOwn(files, id)) {
      const message = "No file was found with this ID.";
      setError(message);
      report("GET", route, 404, message);
      return;
    }
    const file = files[id];
    setDownloadResult(file);
    report("GET", route, 200, { fileName: file.name, size: file.size });
  }

  function fillDownloadId(id) {
    setDownloadId(id);
    setDownloadResult(null);
    setError("");
    document.getElementById(downloadInput)?.focus();
  }

  function saveSample() {
    if (!downloadResult) return;
    const content =
      "INuStore — Demo data\nFile: " +
      downloadResult.name +
      "\nID: " +
      downloadId.trim();
    const url = URL.createObjectURL(
      new Blob([content], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "inustore-demo.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <PageHeading
        title="Files"
        description="Try three upload methods and download files by ID."
      />
      <ReadState state={scenario} onRetry={retryRead}>
        <section className="surface">
          <TabBar
            panelId="upload-panel"
            label="Upload method"
            items={tabs}
            active={tab}
            onChange={setTab}
            locked={uploading}
          />
          <UploadPanel
            key={tab}
            mode={tab}
            locked={uploading}
            setLocked={setUploading}
            scenario={scenario}
            report={report}
            onResult={(id, file) =>
              setFiles((current) => ({ ...current, [id]: file }))
            }
            fillDownloadId={fillDownloadId}
          />
        </section>
        <section className="surface section-pad download-section">
          <h2>Download by ID</h2>
          <form className="filter-bar" onSubmit={download}>
            <Field id={downloadInput} label="File ID" error={error}>
              <input
                placeholder="File UUID"
                value={downloadId}
                required
                disabled={downloading}
                onChange={(event) => {
                  setDownloadId(event.target.value);
                  setError("");
                  setDownloadResult(null);
                }}
              />
            </Field>
            <button className="primary" type="submit" disabled={downloading}>
              {downloading ? "Searching…" : "Download"}
            </button>
            <button
              type="button"
              onClick={() => fillDownloadId(demoFileId)}
              disabled={downloading}
            >
              Use sample ID
            </button>
          </form>
          {downloadResult && (
            <div className="section-heading sample-result">
              <Feedback type="success">
                Found {downloadResult.name} · {formatSize(downloadResult.size)}
              </Feedback>
              <button type="button" onClick={saveSample}>
                Save sample file
              </button>
            </div>
          )}
        </section>
      </ReadState>
    </>
  );
}

function UploadPanel({
  mode,
  locked,
  setLocked,
  scenario,
  report,
  onResult,
  fillDownloadId,
}) {
  const [fileInput, setFileInput] = useState(0);
  const [file, setFile] = useState(null);
  const [stage, setStage] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [parts, setParts] = useState([]);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [failedOnce, setFailedOnce] = useState(false);
  const resultInput = useId();
  const multipart = mode === "multipart";
  const presigned = mode === "presigned";
  const steps = stages[mode];
  const completed = parts.filter((part) => part === "success").length;
  const failedIndex = parts.indexOf("error");
  const nextPart = failedIndex >= 0 ? failedIndex : parts.indexOf("waiting");

  function reset(nextFile) {
    setFile(nextFile);
    setStage(0);
    setSessionId("");
    setParts([]);
    setResult("");
    setError("");
    setNotice("");
    setCopied(false);
    setFailedOnce(false);
  }

  function finish(id, route, data) {
    onResult(id, data);
    report("POST", route, 200, { id, fileName: data.name, size: data.size });
    setResult(id);
    setStage(steps.length);
  }

  function showFailure(method, route, message) {
    setFailedOnce(true);
    setError(message);
    report(method, route, 503, message);
  }

  async function advance() {
    if (!file || locked || result) return;
    const metadata = { name: file.name, size: file.size };
    setLocked(true);
    setError("");
    setNotice("");
    const id = sessionId || crypto.randomUUID();
    const shouldFail = scenario === "upload-error" && !failedOnce;
    const partRoute = filePrefix + "/multipart-uploads/" + id + "/parts";
    if (multipart && stage === 1 && nextPart >= 0) {
      setParts((current) =>
        current.map((part, index) => (index === nextPart ? "uploading" : part)),
      );
    }
    await waitForPreview();
    setLocked(false);

    if (mode === "direct") {
      const route = filePrefix + "/buffered";
      if (shouldFail)
        showFailure("POST", route, "The simulated upload failed.");
      else finish(id, route, metadata);
    }
    if (presigned && stage === 0) {
      setSessionId(id);
      setStage(1);
      report("POST", filePrefix + "/presigned-upload", 200, {
        id,
        uploadUrl: "••••••••",
      });
    }
    if (presigned && stage === 1) {
      if (shouldFail)
        showFailure(
          "PUT",
          "[S3 URL redacted]",
          "The S3 upload failed. Retry this step.",
        );
      else {
        setStage(2);
        report("PUT", "[S3 URL redacted]", 200, null);
      }
    }
    if (presigned && stage === 2)
      finish(id, filePrefix + "/" + id + "/complete-upload", metadata);
    if (multipart && stage === 0) {
      const partSize = 5 * 1024 * 1024;
      const partCount = Math.ceil(file.size / partSize);
      if (partCount === 0 || partCount > 128) {
        const message = "Choose a file between 1 byte and 640 MiB.";
        setError(message);
        report("POST", filePrefix + "/multipart-uploads", 400, message);
        return;
      }
      setSessionId(id);
      setParts(Array(partCount).fill("waiting"));
      setStage(1);
      report("POST", filePrefix + "/multipart-uploads", 200, {
        id,
        partSize,
        partCount,
      });
    }
    if (multipart && stage === 1 && nextPart >= 0) {
      setParts((current) =>
        current.map((part, index) =>
          index === nextPart ? (shouldFail ? "error" : "success") : part,
        ),
      );
      if (shouldFail)
        showFailure(
          "PUT",
          "[S3 URL redacted]",
          "Part " + (nextPart + 1) + " failed to upload. Retry this part.",
        );
      else {
        report("POST", partRoute, 200, {
          partNumber: nextPart + 1,
          uploadUrl: "••••••••",
        });
        if (completed + 1 === parts.length) setStage(2);
      }
    }
    if (multipart && stage === 2)
      finish(
        id,
        filePrefix + "/multipart-uploads/" + id + "/complete",
        metadata,
      );
  }

  async function cancelUpload() {
    if (locked) return;
    setLocked(true);
    await waitForPreview();
    report("DELETE", filePrefix + "/multipart-uploads/" + sessionId, 204);
    reset(file);
    setNotice("The demo multipart session was canceled.");
    setLocked(false);
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
    } catch {
      const input = document.getElementById(resultInput);
      input?.focus();
      input?.select();
    }
  }

  const labels = {
    waiting: "Pending",
    uploading: "Uploading",
    success: "Uploaded",
    error: "Failed",
  };
  const buttonLabel =
    multipart && stage === 1 && nextPart >= 0
      ? (failedIndex >= 0 ? "Retry part " : "Upload part ") + (nextPart + 1)
      : error && mode === "direct"
        ? "Retry upload"
        : error && presigned
          ? "Retry S3 upload"
          : steps[stage];

  return (
    <div
      className="section-pad form-stack"
      id="upload-panel"
      role="tabpanel"
      aria-labelledby={"upload-panel-" + mode}
      aria-busy={locked}
    >
      {guideLinks[mode] && (
        <a
          className="external-link"
          href={guideLinks[mode]}
          target="_blank"
          rel="noreferrer"
        >
          Open development demo ↗
        </a>
      )}
      <Field label="Choose file">
        <input
          key={fileInput}
          type="file"
          disabled={locked || (multipart && Boolean(sessionId) && !result)}
          onChange={(event) => reset(event.target.files?.[0] ?? null)}
        />
      </Field>
      {file && (
        <div className="selected-file">
          <div>
            <strong>{file.name}</strong>
            <span className="hint">{formatSize(file.size)}</span>
          </div>
          <button
            type="button"
            disabled={locked || (multipart && Boolean(sessionId) && !result)}
            onClick={() => {
              setFileInput((key) => key + 1);
              reset(null);
            }}
          >
            Remove file
          </button>
        </div>
      )}
      {mode !== "direct" && (
        <ol className="steps">
          {steps.map((step, index) => (
            <li
              key={step}
              aria-current={index === stage ? "step" : undefined}
              className={index < stage ? "step-done" : ""}
            >
              <span>{index + 1}</span>
              {step}
              {index < stage && <small>Done</small>}
            </li>
          ))}
        </ol>
      )}
      {multipart && parts.length > 0 && (
        <div className="form-stack">
          <label htmlFor="parts-progress">
            Uploaded {completed} of {parts.length} parts
          </label>
          <progress id="parts-progress" value={completed} max={parts.length} />
          <ol className="parts-list">
            {parts.map((part, index) => (
              <li key={index}>
                Part {index + 1} <span className="pill">{labels[part]}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {error && <Feedback type="error">{error}</Feedback>}
      {notice && <Feedback>{notice}</Feedback>}
      {!result && (
        <div className="actions">
          <button
            className="primary"
            type="button"
            disabled={!file || locked}
            onClick={advance}
          >
            {locked ? "Processing…" : buttonLabel}
          </button>
          {multipart && sessionId && (
            <button
              className="danger-outline"
              type="button"
              disabled={locked}
              onClick={cancelUpload}
            >
              Cancel session
            </button>
          )}
        </div>
      )}
      {result && (
        <div className="upload-result form-stack">
          <Feedback type="success">The demo upload succeeded.</Feedback>
          <Field id={resultInput} label="Uploaded file ID">
            <input readOnly value={result} />
          </Field>
          <div className="actions">
            <button type="button" onClick={copyId}>
              Copy ID
            </button>
            <button
              className="primary"
              type="button"
              onClick={() => fillDownloadId(result)}
            >
              Use this ID
            </button>
          </div>
          {copied && (
            <p role="status" className="hint">
              ID copied.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
