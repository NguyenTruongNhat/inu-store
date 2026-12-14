import { RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { CreateButton, PageHeading } from "@/components/ConsolePage.jsx";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import UserEditor from "./UserEditor.jsx";
import { userRequest, userKeys, userPosition, errorMessage } from "./api.js";

const pageSize = 8;
function positive(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : 1;
}

export default function UsersPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const returnFocus = useRef(null);
  const tableContainer = useRef(null);
  const [creating, setCreating] = useState(false);
  const tab = params.get("tab") === "more" ? "more" : "page";
  const page = Math.min(
    positive(params.get("page")),
    Math.floor(2147483647 / pageSize),
  );
  const batches = positive(params.get("batches"));
  const listUrl = location.pathname + location.search;
  const query = useQuery({
    queryKey: [
      ...userKeys(accountId),
      "list",
      tab,
      tab === "page" ? page : batches,
    ],
    queryFn: async ({ signal }) => {
      if (tab === "page")
        return userRequest(
          `GetAllUsers?pageIndex=${page}&pageSize=${pageSize}`,
          { signal },
        );
      let cursor;
      const items = [];
      let result;
      for (let batch = 0; batch < batches; batch++) {
        const after = cursor ? `&afterId=${cursor}` : "";
        result = await client.fetchQuery({
          queryKey: [...userKeys(accountId), "batch", cursor ?? null],
          queryFn: () =>
            userRequest(`GetUsersLazy?pageSize=${pageSize}${after}`, {
              signal,
            }),
        });
        items.push(...result.items);
        if (!result.hasMore) break;
        if (
          !Number.isSafeInteger(result.nextCursor) ||
          result.nextCursor <= (cursor ?? 0)
        )
          throw new Error("The API returned an invalid cursor.");
        cursor = result.nextCursor;
      }
      return {
        items: [...new Map(items.map((user) => [user.userId, user])).values()],
        hasMore: result.hasMore,
      };
    },
    retry: false,
  });
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.totalCount ?? 0) / pageSize),
  );
  useEffect(() => {
    if (tab === "page" && query.data && page > totalPages) {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set("page", totalPages);
          return next;
        },
        { replace: true },
      );
    }
  }, [tab, query.data, page, totalPages, setParams]);
  useEffect(() => {
    const position = userPosition.current;
    if (!query.data || position?.path !== listUrl) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById("user-" + position.id)
        ?.focus({ preventScroll: true });
      if (tableContainer.current)
        tableContainer.current.scrollLeft = position.tableScroll;
      window.scrollTo(0, position.scroll);
      userPosition.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [query.data, listUrl]);
  function change(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set(key, value);
        return next;
      },
      { preventScrollReset: true },
    );
  }
  return (
    <>
      <PageHeading
        title="Users"
        description="Browse accounts and manage each user’s roles."
        action={
          <CreateButton
            onClick={(event) => {
              returnFocus.current = event.currentTarget;
              setCreating(true);
            }}
          >
            Create user
          </CreateButton>
        }
      />
      <Card className="min-w-0">
        <Tabs value={tab} onValueChange={(value) => change("tab", value)}>
          <TabsList className="mx-4" aria-label="How to browse users">
            <TabsTrigger value="page">By Page</TabsTrigger>
            <TabsTrigger value="more">Load More</TabsTrigger>
          </TabsList>
        </Tabs>
        {query.isPending ? (
          <p className="px-4" role="status">
            Loading users…
          </p>
        ) : query.isError ? (
          <div className="px-4">
            <p role="alert">{errorMessage(query.error)}</p>
            <Button variant="outline" onClick={() => query.refetch()}>
              <RotateCw data-icon="inline-start" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <p className="px-4">No users to display.</p>
            ) : (
              <Table
                containerRef={tableContainer}
                scrollLabel="Users table"
                className="min-w-[34rem]"
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead>Email</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.items.map((user) => (
                    <TableRow key={user.userId}>
                      <TableCell>{user.userId}</TableCell>
                      <TableCell>
                        {user.userId <= 7 ? (
                          <span>
                            {user.userName}
                            <span className="block text-xs text-muted-foreground">
                              Details available for IDs above 7.
                            </span>
                          </span>
                        ) : (
                          <Link
                            id={"user-" + user.userId}
                            className="font-medium underline underline-offset-4"
                            to={"/users/" + user.userId}
                            state={{ listUrl }}
                            onClick={() => {
                              userPosition.current = {
                                id: user.userId,
                                path: listUrl,
                                scroll: window.scrollY,
                                tableScroll:
                                  tableContainer.current?.scrollLeft ?? 0,
                              };
                            }}
                          >
                            {user.userName}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 pt-3">
              {tab === "page" ? (
                <>
                  <span role="status">
                    Page {page} of {totalPages} · {query.data.totalCount} users
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      disabled={page <= 1 || query.isFetching}
                      onClick={() => change("page", page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      disabled={page >= totalPages || query.isFetching}
                      onClick={() => change("page", page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <span role="status">
                    {query.data.items.length} users loaded
                    {!query.data.hasMore && " · All users loaded"}
                  </span>
                  <Button
                    disabled={!query.data.hasMore || query.isFetching}
                    onClick={() => change("batches", batches + 1)}
                  >
                    Load More
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </Card>
      {creating && (
        <UserEditor
          returnFocus={returnFocus}
          onClose={() => setCreating(false)}
          onSaved={() =>
            client.invalidateQueries({ queryKey: userKeys(accountId) })
          }
        />
      )}
    </>
  );
}
