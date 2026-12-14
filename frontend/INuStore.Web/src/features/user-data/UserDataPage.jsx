import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ExportPanel, ImportPanel } from "./TransferPanels.jsx";
import ReportsPanel from "./ReportsPanel.jsx";
import BackendExercisesPanel from "./BackendExercisesPanel.jsx";
import { seedUsers } from "./mockData.js";

export default function UserDataPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <UserDataWorkspace key={accountId} />;
}

function UserDataWorkspace() {
  const [users, setUsers] = useState(seedUsers);

  function importUsers(rows) {
    const createdAtUtc = new Date().toISOString();
    setUsers((current) => [
      ...current,
      ...rows.map(({ userName, email }, index) => ({
        userId: current.length + index + 1,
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
        description="Try browser-based User tools and preview requests for Role APIs."
        action={<Badge variant="outline">Demo data</Badge>}
      />
      <Tabs defaultValue="browser">
        <TabsList
          variant="line"
          aria-label="File tools"
          className="h-auto max-w-full flex-wrap justify-start"
        >
          <TabsTrigger value="browser">Frontend only · Users</TabsTrigger>
          <TabsTrigger value="backend">Backend required · Roles</TabsTrigger>
        </TabsList>
        <TabsContent
          value="browser"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <Tabs defaultValue="export">
            <div className="flex flex-col items-start gap-2">
              <Badge variant="secondary">Runs in the browser</Badge>
              <p className="text-sm text-muted-foreground">
                CSV downloads, sample import, and report printing use demo data
                in this tab.
              </p>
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
              <ExportPanel users={users} />
            </TabsContent>
            <TabsContent
              value="import"
              forceMount
              className="data-[state=inactive]:hidden"
            >
              <ImportPanel users={users} onImport={importUsers} />
            </TabsContent>
            <TabsContent
              value="reports"
              forceMount
              className="data-[state=inactive]:hidden"
            >
              <ReportsPanel users={users} />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent
          value="backend"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <BackendExercisesPanel />
        </TabsContent>
      </Tabs>
    </>
  );
}
