import { LogOut } from "lucide-react";
import { Suspense } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import RequestPanel from "@/components/RequestPanel.jsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import ConsoleSidebar from "./ConsoleSidebar.jsx";
import { requestPreview } from "./demoData.js";
import { useDemoStore } from "./demoStore.js";

export default function ConsoleLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const account = useDemoStore((state) => state.account);
  const signOut = useDemoStore((state) => state.signOut);
  const preview = useDemoStore((state) => state.preview);
  const setPreview = useDemoStore((state) => state.setPreview);

  function report(method, route, status, value, search = location.search) {
    setPreview({
      path: location.pathname + search,
      ...requestPreview(method, route, status, value),
    });
  }

  return (
    <SidebarProvider>
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:p-3"
      >
        Skip to main content
      </a>
      <ConsoleSidebar />
      <div className="min-w-0 flex-1 bg-muted/40">
        <header className="flex min-h-14 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <Badge variant="secondary">Demo data</Badge>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <strong
              className="hidden truncate text-sm sm:block"
              title={account.name}
            >
              {account.name}
            </strong>
            <Badge variant="outline">{account.role}</Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                signOut();
                navigate("/login", { replace: true });
              }}
            >
              <LogOut data-icon="inline-start" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </header>
        <main
          id="workspace"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
        >
          <Suspense
            fallback={
              <p role="status" className="text-sm text-muted-foreground">
                Loading page…
              </p>
            }
          >
            <Outlet context={report} />
          </Suspense>
          <RequestPanel
            preview={
              preview?.path === location.pathname + location.search
                ? preview
                : null
            }
          />
        </main>
      </div>
    </SidebarProvider>
  );
}
