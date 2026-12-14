import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { getMediaFile, mediaError, mediaIdSchema, mediaKeys } from "./api.js";
import MediaPreview from "./MediaPreview.jsx";

export default function MediaDetailPage() {
  const { fileId } = useParams();
  const [params] = useSearchParams();
  const accountId = useAuthStore((state) => state.session?.account.id);
  const validId = mediaIdSchema.safeParse(fileId).success;
  const backParams = new URLSearchParams({ page: params.get("page") ?? "1" });

  const {
    data: file,
    error,
    isPending,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: [...mediaKeys(accountId), "detail", fileId],
    queryFn: ({ signal }) => getMediaFile(fileId, signal),
    enabled: validId,
    retry: false,
  });

  const fields = file
    ? [
        ["ID", file.id],
        ["File name", file.originalFileName],
        ["Content type", file.contentType],
        ["Size (bytes)", file.size.toLocaleString()],
        ["Storage provider", file.storageProvider],
        ["Storage key", file.storageKey],
        ["Created at (UTC)", new Date(file.createdAtUtc).toISOString()],
      ]
    : [];

  return (
    <section className="space-y-4" aria-labelledby="file-detail-title">
      <Button variant="outline" asChild>
        <Link to={`/media-management?${backParams}`}>Back to media</Link>
      </Button>
      <h1 id="file-detail-title" className="text-2xl font-semibold">
        File details
      </h1>
      {!validId && <p role="alert">Invalid file ID.</p>}
      {validId && isPending && <p role="status">Loading file details…</p>}
      {error && (
        <div className="space-y-2">
          <p role="alert">{mediaError(error)}</p>
          {error.status !== 404 && (
            <Button
              variant="outline"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              Try again
            </Button>
          )}
        </div>
      )}
      {file && !error && (
        <>
          <dl className="grid gap-4 rounded-md border p-4 sm:grid-cols-2">
            {fields.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="break-all">{value}</dd>
              </div>
            ))}
          </dl>
          <MediaPreview key={`${accountId}:${file.id}`} file={file} />
        </>
      )}
    </section>
  );
}
