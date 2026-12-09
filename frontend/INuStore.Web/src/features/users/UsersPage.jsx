import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useOutletContext,
  useSearchParams,
} from "react-router";
import {
  Feedback,
  PageHeading,
  ReadState,
  TabBar,
} from "../../components/PreviewUI.jsx";
import { waitForPreview } from "../../layout/demoData.js";

const pageSize = 8;
const tabs = [
  { id: "page", name: "By Page" },
  { id: "more", name: "Load More" },
];
const asResponse = ({ id, name, email }) => ({
  userId: id,
  userName: name,
  email,
});

function positiveInt(value) {
  return /^\d+$/.test(value ?? "") && Number(value) > 0 ? Number(value) : 1;
}

export default function UsersPage() {
  const { users, scenario, retryRead, report, userPosition, setUserPosition } =
    useOutletContext();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const currentLocation = useRef(location.key);
  const active = params.get("tab") === "more" ? "more" : "page";
  const rows = scenario === "empty" ? [] : users;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(positiveInt(params.get("page")), totalPages);
  const batches = Math.min(positiveInt(params.get("batches")), totalPages);
  const visibleRows =
    active === "page"
      ? rows.slice((page - 1) * pageSize, page * pageSize)
      : rows.slice(0, batches * pageSize);

  useEffect(() => {
    currentLocation.current = location.key;
    return () => {
      currentLocation.current = null;
    };
  }, [location.key]);

  useEffect(() => {
    const entry = userPosition;
    if (entry?.path !== location.pathname + location.search) return;
    const target = document.getElementById("user-" + entry.id);
    const frame = requestAnimationFrame(() => {
      target?.focus({ preventScroll: true });
      window.scrollTo(0, entry.scroll);
      setUserPosition(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.search, setUserPosition, userPosition]);

  async function changePage(field, value) {
    if (pending) return;
    setPending(true);
    await waitForPreview();
    setPending(false);
    if (currentLocation.current !== location.key) return;
    const nextParams = new URLSearchParams(params);
    nextParams.set(field, value);
    const search = "?" + nextParams.toString();
    if (field === "page") {
      report(
        "GET",
        "/api/v1/User/GetAllUsers?pageIndex=" + value + "&pageSize=" + pageSize,
        200,
        {
          items: rows
            .slice((value - 1) * pageSize, value * pageSize)
            .map(asResponse),
          pageIndex: value,
          pageSize,
          totalCount: rows.length,
        },
        search,
      );
    } else {
      const after = rows[(value - 1) * pageSize - 1]?.id;
      const items = rows.slice((value - 1) * pageSize, value * pageSize);
      report(
        "GET",
        "/api/v1/User/GetUsersLazy?afterId=" + after + "&pageSize=" + pageSize,
        200,
        {
          items: items.map(asResponse),
          hasMore: rows.length > value * pageSize,
          nextCursor: rows.length > value * pageSize ? items.at(-1)?.id : null,
        },
        search,
      );
    }
    setParams(nextParams, { preventScrollReset: true });
  }

  return (
    <>
      <PageHeading
        title="Users"
        description="Browse accounts and manage each user’s roles."
      />
      <section className="surface">
        <TabBar
          panelId="user-list"
          label="How to browse users"
          items={tabs}
          active={active}
          locked={pending}
          onChange={(value) =>
            setParams(
              (current) => {
                current.set("tab", value);
                return current;
              },
              { replace: true, preventScrollReset: true },
            )
          }
        />
        <div
          role="tabpanel"
          id="user-list"
          aria-labelledby={"user-list-" + active}
          aria-busy={pending}
        >
          <ReadState state={scenario} onRetry={retryRead}>
            {rows.length === 0 ? (
              <Feedback>No users to display.</Feedback>
            ) : (
              <>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">ID</th>
                        <th scope="col">Username</th>
                        <th scope="col">Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.map((user) => (
                        <tr key={user.id}>
                          <td className="id-cell">{user.id}</td>
                          <td>
                            <Link
                              id={"user-" + user.id}
                              className="row-link"
                              to={"/users/" + user.id}
                              state={{
                                listUrl: location.pathname + location.search,
                              }}
                              onClick={() =>
                                setUserPosition({
                                  id: user.id,
                                  path: location.pathname + location.search,
                                  scroll: window.scrollY,
                                })
                              }
                            >
                              <span className="avatar" aria-hidden="true">
                                {user.name.slice(0, 2).toUpperCase()}
                              </span>
                              {user.name}
                            </Link>
                          </td>
                          <td>{user.email}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer">
                  {active === "page" ? (
                    <>
                      <span role="status">
                        Page {page} of {totalPages} · {rows.length} users
                      </span>
                      <div className="actions">
                        <button
                          disabled={pending || page <= 1}
                          onClick={() => changePage("page", page - 1)}
                        >
                          Previous
                        </button>
                        <button
                          disabled={pending || page >= totalPages}
                          onClick={() => changePage("page", page + 1)}
                        >
                          Sau
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span role="status">
                        {visibleRows.length} / {rows.length} users
                        {batches >= totalPages && " · All users loaded"}
                      </span>
                      <button
                        disabled={pending || batches >= totalPages}
                        onClick={() => changePage("batches", batches + 1)}
                      >
                        Load More
                      </button>
                    </>
                  )}
                  {pending && (
                    <small role="status" className="hint">
                      Loading…
                    </small>
                  )}
                </div>
              </>
            )}
          </ReadState>
        </div>
      </section>
    </>
  );
}
