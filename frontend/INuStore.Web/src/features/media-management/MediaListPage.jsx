import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { getMediaFiles, mediaError, mediaKeys } from "./api.js";

// The API bounds the page index so pagination arithmetic fits in an Int32.
const maxPage = 21_474_836;

export default function MediaListPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const [params, setParams] = useSearchParams();
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isInteger(requestedPage) &&
    requestedPage >= 1 &&
    requestedPage <= maxPage
      ? requestedPage
      : 1;

  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: [...mediaKeys(accountId), "list", page],
    queryFn: ({ signal }) => getMediaFiles(page, signal),
    retry: false,
  });

  const lastPage = data
    ? Math.max(1, Math.ceil(data.totalCount / data.pageSize))
    : page;

  useEffect(() => {
    if (page > lastPage)
      setParams({ page: String(lastPage) }, { replace: true });
  }, [lastPage, page, setParams]);

  return (
    <section className="space-y-4" aria-labelledby="media-title">
      <h1 id="media-title" className="text-2xl font-semibold">
        Media Management
      </h1>

      {(isPending || page > lastPage) && <p role="status">Loading files…</p>}
      {error && (
        <div className="space-y-2">
          <p role="alert">{mediaError(error)}</p>
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      )}
      {data &&
        !error &&
        page <= lastPage &&
        (data.items.length === 0 ? (
          <p>No stored files.</p>
        ) : (
          <>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File name</TableHead>
                    <TableHead>Content type</TableHead>
                    <TableHead>Size (bytes)</TableHead>
                    <TableHead>Storage</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell
                        className="max-w-64 truncate"
                        title={file.originalFileName}
                      >
                        {file.originalFileName}
                      </TableCell>
                      <TableCell>{file.contentType}</TableCell>
                      <TableCell>{file.size.toLocaleString()}</TableCell>
                      <TableCell>{file.storageProvider}</TableCell>
                      <TableCell>
                        {new Date(file.createdAtUtc).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" asChild>
                          <Link
                            to={`/media-management/${file.id}?page=${page}`}
                            aria-label={`Detail for ${file.originalFileName}`}
                          >
                            Detail
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <nav className="flex items-center gap-3" aria-label="Media pages">
              <Button
                variant="outline"
                disabled={!data.hasPreviousPage}
                onClick={() => setParams({ page: String(page - 1) })}
              >
                Previous
              </Button>
              <span>
                Page {page} of {lastPage}
              </span>
              <Button
                variant="outline"
                disabled={!data.hasNextPage || page >= maxPage}
                onClick={() => setParams({ page: String(page + 1) })}
              >
                Next
              </Button>
            </nav>
          </>
        ))}
    </section>
  );
}
