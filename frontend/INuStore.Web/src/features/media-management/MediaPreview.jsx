import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getMediaPreview, mediaError } from "./api.js";
import { parseCsvPreview } from "./csvPreview.js";

function CsvPreview({ data }) {
  const [header, ...rows] = data.rows;
  if (!header) return <p>No CSV data.</p>;

  const width = Math.max(header.length, ...rows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, index) => index);

  return (
    <div className="space-y-2">
      {data.truncated && (
        <p className="text-sm text-muted-foreground">
          Preview limited to the first 100 data rows and 100 columns.
        </p>
      )}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column}>
                  {header[column] || "Column " + (column + 1)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index}>
                {columns.map((column) => (
                  <TableCell
                    key={column}
                    className="max-w-xs whitespace-pre-wrap wrap-break-word"
                  >
                    {row[column]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function PreviewContent({ file, onRetry }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const request = new AbortController();
    let objectUrl;

    async function load() {
      try {
        const result = await getMediaPreview(file.id, request.signal);
        if (result.contentType === "text/csv") {
          const csv = parseCsvPreview(await result.blob.text());
          request.signal.throwIfAborted();
          setPreview({ csv });
          return;
        }

        request.signal.throwIfAborted();
        if (result.blob) objectUrl = URL.createObjectURL(result.blob);
        setPreview({
          contentType: result.contentType,
          url: objectUrl ?? result.url,
        });
      } catch (failure) {
        if (!request.signal.aborted) setError(mediaError(failure));
      }
    }

    void load();
    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id]);

  function showPlaybackError() {
    setError("Your browser could not display this file. Try again.");
  }

  if (error) {
    return (
      <div className="space-y-2">
        <p role="alert">{error}</p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (!preview) return <p role="status">Loading preview…</p>;
  if (preview.csv) return <CsvPreview data={preview.csv} />;

  const { contentType, url } = preview;
  if (contentType.startsWith("image/")) {
    return (
      <img
        src={url}
        alt={file.originalFileName}
        onError={showPlaybackError}
        className="max-h-[70vh] max-w-full rounded-md object-contain"
      />
    );
  }
  if (contentType.startsWith("video/")) {
    return (
      <video
        src={url}
        controls
        playsInline
        preload="metadata"
        aria-label={file.originalFileName}
        onError={showPlaybackError}
        className="max-h-[70vh] w-full rounded-md bg-black"
      />
    );
  }
  return (
    <object
      data={url}
      type="application/pdf"
      aria-label={file.originalFileName}
      className="h-[70vh] w-full rounded-md border"
    >
      <p>This browser could not display the PDF inline.</p>
    </object>
  );
}

export default function MediaPreview({ file }) {
  const previewId = useId();
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="space-y-3">
      <Button
        aria-expanded={open}
        aria-controls={previewId}
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide preview" : "View"}
      </Button>
      <div id={previewId} hidden={!open}>
        {open && (
          <PreviewContent
            key={attempt}
            file={file}
            onRetry={() => setAttempt(attempt + 1)}
          />
        )}
      </div>
    </div>
  );
}
