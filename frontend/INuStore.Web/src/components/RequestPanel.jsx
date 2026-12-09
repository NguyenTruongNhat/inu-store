import { initialUsers, requestPreview } from "../layout/demoData.js";

const example = requestPreview(
  "GET",
  "/api/v1/User/GetAllUsers?pageIndex=1&pageSize=10",
  200,
  {
    items: initialUsers
      .slice(0, 3)
      .map(({ id, name, email }) => ({ userId: id, userName: name, email })),
    pageIndex: 1,
    pageSize: 10,
    totalCount: initialUsers.length,
  },
);

export default function RequestPanel({ preview, sample = false }) {
  const entry = preview ?? (sample ? example : null);

  return (
    <details className="request-panel">
      <summary>
        Request / Response <span>Demo data</span>
      </summary>
      <div className="request-body">
        {entry ? (
          <>
            <dl className="request-meta">
              <div>
                <dt>Method</dt>
                <dd>
                  <code>{entry.method}</code>
                </dd>
              </div>
              <div>
                <dt>Route</dt>
                <dd>
                  <code>{entry.route}</code>
                </dd>
              </div>
              <div>
                <dt>HTTP status</dt>
                <dd>{entry.status}</dd>
              </div>
              <div>
                <dt>Sample duration</dt>
                <dd>420 ms</dd>
              </div>
            </dl>
            <pre tabIndex={0} aria-label="Sample JSON response" role="region">
              <code>{JSON.stringify(entry.response, null, 2)}</code>
            </pre>
          </>
        ) : (
          <p className="hint">
            Perform an action to see its simulated response.
          </p>
        )}
      </div>
    </details>
  );
}
