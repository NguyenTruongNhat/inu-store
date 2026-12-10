import { useDemoStore } from "@/layout/demoStore.js";
import { useEffect, useRef } from "react";
import {
  Link,
  useLocation,
  useOutletContext,
  useSearchParams,
} from "react-router";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const pageSize = 8;
const asResponse = ({ id, name, email }) => ({
  userId: id,
  userName: name,
  email,
});

function positiveInt(value) {
  return /^\d+$/.test(value ?? "") && Number(value) > 0 ? Number(value) : 1;
}

export default function UsersPage() {
  const report = useOutletContext();
  const users = useDemoStore((state) => state.users);
  const setUserPosition = useDemoStore((state) => state.setUserPosition);
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const tableContainer = useRef(null);
  const listUrl = location.pathname + location.search;
  const active = params.get("tab") === "more" ? "more" : "page";
  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const page = Math.min(positiveInt(params.get("page")), totalPages);
  const batches = Math.min(positiveInt(params.get("batches")), totalPages);
  const visibleUsers =
    active === "page"
      ? users.slice((page - 1) * pageSize, page * pageSize)
      : users.slice(0, batches * pageSize);

  useEffect(() => {
    // Read on arrival so a lazy detail route can leave the list mounted while it loads.
    const userPosition = useDemoStore.getState().userPosition;
    if (userPosition?.path !== listUrl) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById("user-" + userPosition.id)
        ?.focus({ preventScroll: true });
      if (tableContainer.current)
        tableContainer.current.scrollLeft = userPosition.tableScroll;
      window.scrollTo(0, userPosition.scroll);
      setUserPosition(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [listUrl, setUserPosition]);

  function changePage(field, value) {
    const next = new URLSearchParams(params);
    next.set(field, value);
    const search = "?" + next.toString();
    const start = (value - 1) * pageSize;
    const items = users.slice(start, value * pageSize).map(asResponse);
    if (field === "page") {
      report(
        "GET",
        "/api/v1/User/GetAllUsers?pageIndex=" + value + "&pageSize=" + pageSize,
        200,
        {
          items,
          pageIndex: value,
          pageSize,
          totalCount: users.length,
        },
        search,
      );
    } else {
      const hasMore = users.length > value * pageSize;
      report(
        "GET",
        "/api/v1/User/GetUsersLazy?afterId=" +
          users[start - 1].id +
          "&pageSize=" +
          pageSize,
        200,
        {
          items,
          hasMore,
          nextCursor: hasMore ? items.at(-1).userId : null,
        },
        search,
      );
    }
    setParams(next, { preventScrollReset: true });
  }

  return (
    <>
      <PageHeading
        title="Users"
        description="Browse accounts and manage each user’s roles."
      />
      <Card className="min-w-0">
        <Tabs
          value={active}
          onValueChange={(value) => {
            const next = new URLSearchParams(params);
            next.set("tab", value);
            setParams(next, { replace: true, preventScrollReset: true });
          }}
        >
          <TabsList
            variant="line"
            aria-label="How to browse users"
            className="mx-4"
          >
            <TabsTrigger value="page">By Page</TabsTrigger>
            <TabsTrigger value="more">Load More</TabsTrigger>
          </TabsList>
          <TabsContent key={active} value={active} className="min-w-0">
            {visibleUsers.length === 0 ? (
              <EmptyState>No users to display.</EmptyState>
            ) : (
              <>
                <Table
                  className="min-w-[34rem]"
                  containerRef={tableContainer}
                  scrollLabel="Users table"
                >
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead scope="col" className="w-20 pl-4">
                        ID
                      </TableHead>
                      <TableHead scope="col">Username</TableHead>
                      <TableHead scope="col">Email</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="pl-4 tabular-nums text-muted-foreground">
                          {user.id}
                        </TableCell>
                        <TableCell>
                          <Link
                            id={"user-" + user.id}
                            className="inline-flex min-h-8 items-center gap-2 rounded-md font-medium underline-offset-4 hover:underline"
                            to={"/users/" + user.id}
                            state={{ listUrl }}
                            onClick={() =>
                              setUserPosition({
                                id: user.id,
                                path: listUrl,
                                scroll: window.scrollY,
                                tableScroll:
                                  tableContainer.current?.scrollLeft ?? 0,
                              })
                            }
                          >
                            <span
                              className="grid size-7 place-items-center rounded-full bg-muted text-xs"
                              aria-hidden="true"
                            >
                              {user.name.slice(0, 2).toUpperCase()}
                            </span>
                            {user.name}
                          </Link>
                        </TableCell>
                        <TableCell className="pr-4 text-muted-foreground">
                          {user.email}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 pt-3 text-sm text-muted-foreground">
                  {active === "page" ? (
                    <>
                      <span role="status">
                        Page {page} of {totalPages} · {users.length} users
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          disabled={page <= 1}
                          onClick={() => changePage("page", page - 1)}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          disabled={page >= totalPages}
                          onClick={() => changePage("page", page + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span role="status">
                        {visibleUsers.length} / {users.length} users
                        {batches >= totalPages && " · All users loaded"}
                      </span>
                      <Button
                        variant="outline"
                        disabled={batches >= totalPages}
                        onClick={() => changePage("batches", batches + 1)}
                      >
                        Load More
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </Card>
    </>
  );
}
