import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function RequestPanel({ preview }) {
  if (!preview) return null;

  const { live, method, route, status, durationMs, response } = preview;
  return (
    <Card className="py-0">
      <details className="min-w-0">
        <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold">
          Request / Response{" "}
          <Badge variant="secondary" className="ml-2">
            {live ? "Live API" : "Demo data"}
          </Badge>
        </summary>
        <div className="flex flex-col gap-3 border-t p-4 text-sm">
          <dl className="flex flex-wrap gap-x-5 gap-y-2">
            <div>
              <dt className="text-muted-foreground">Method</dt>
              <dd>
                <code>{method}</code>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Route</dt>
              <dd className="wrap-anywhere">
                <code>{route}</code>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">HTTP status</dt>
              <dd>{status ?? "No response"}</dd>
            </div>
            {live && (
              <div>
                <dt className="text-muted-foreground">Duration</dt>
                <dd>{durationMs} ms</dd>
              </div>
            )}
          </dl>
          <pre
            tabIndex={0}
            role="region"
            aria-label="JSON response summary"
            className="max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs"
          >
            <code>{JSON.stringify(response, null, 2)}</code>
          </pre>
        </div>
      </details>
    </Card>
  );
}
