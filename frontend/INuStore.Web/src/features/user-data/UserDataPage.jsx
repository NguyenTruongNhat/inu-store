import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { errorMessage, userKeys, userRequest } from "@/features/users/api.js";
import { ExportPanel, ImportPanel } from "./TransferPanels.jsx";
import ReportsPanel from "./ReportsPanel.jsx";
import RoleTransferPanel from "./RoleTransferPanel.jsx";
import { seedUsers } from "./mockData.js";

async function loadUsers({ signal }) {
  const pageSize = 100;
  const users = new Map();
  let pageIndex = 1;
  let result;

  do {
    result = await userRequest(
      `GetAllUsers?pageIndex=${pageIndex}&pageSize=${pageSize}`,
      { signal },
    );
    for (const user of result.items) users.set(user.userId, user);
    pageIndex++;
  } while (
    result.items.length &&
    (pageIndex - 1) * pageSize < result.totalCount
  );

  return [...users.values()];
}

function UserListStatus({ query }) {
  if (query.isError) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="alert">{errorMessage(query.error)}</p>
        <Button
          variant="outline"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return <p role="status">Loading users…</p>;
}

export default function UserDataPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <UserDataWorkspace key={accountId} accountId={accountId} />;
}

function UserDataWorkspace({ accountId }) {
  const [localUsers, setLocalUsers] = useState([]);
  const [tab, setTab] = useState("browser");
  const [userTab, setUserTab] = useState("export");
  const users = useQuery({
    queryKey: [...userKeys(accountId), "transfer"],
    queryFn: loadUsers,
    enabled: tab === "browser" && userTab !== "reports",
    retry: false,
  });
  const usersReady = users.isSuccess;

  function importUsers(rows) {
    const createdAtUtc = new Date().toISOString();
    setLocalUsers((current) => [
      ...current,
      ...rows.map(({ userName, email }, index) => ({
        userId: seedUsers.length + current.length + index + 1,
        userName,
        email,
        createdAtUtc,
      })),
    ]);
  }

  return (
    <>
      <PageHeading
        title="Import & Export"
        description="Import and export files for users and roles."
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList
          variant="line"
          aria-label="File tools"
          className="h-auto max-w-full flex-wrap justify-start"
        >
          <TabsTrigger value="browser">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
        </TabsList>
        <TabsContent
          value="browser"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <Tabs value={userTab} onValueChange={setUserTab}>
            <div className="flex flex-col items-start gap-2">
              <TabsList
                aria-label="Frontend file tools"
                className="h-auto max-w-full flex-wrap"
              >
                <TabsTrigger value="export">Export users</TabsTrigger>
                <TabsTrigger value="import">Import users</TabsTrigger>
                <TabsTrigger value="reports">Reports</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent
              value="export"
              forceMount
              className="data-[state=inactive]:hidden"
            >
              {usersReady ? (
                <ExportPanel users={users.data} />
              ) : (
                <UserListStatus query={users} />
              )}
            </TabsContent>
            <TabsContent
              value="import"
              forceMount
              className="data-[state=inactive]:hidden"
            >
              {usersReady ? (
                <ImportPanel
                  users={users.data}
                  localUsers={localUsers}
                  onImport={importUsers}
                />
              ) : (
                <UserListStatus query={users} />
              )}
            </TabsContent>
            <TabsContent
              value="reports"
              forceMount
              className="data-[state=inactive]:hidden"
            >
              <ReportsPanel users={[...seedUsers, ...localUsers]} />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent
          value="roles"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <RoleTransferPanel accountId={accountId} active={tab === "roles"} />
        </TabsContent>
      </Tabs>
    </>
  );
}
