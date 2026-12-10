import { LogOut } from "lucide-react";
import { Suspense, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import RequestPanel from "@/components/RequestPanel.jsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { logout } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import ConsoleSidebar from "./ConsoleSidebar.jsx";
import { requestPreview } from "./demoData.js";
import { useDemoStore } from "./demoStore.js";

export default function ConsoleLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const account = useAuthStore((state) => state.session?.account);
  const [signingOut, setSigningOut] = useState(false);
  const preview = useDemoStore((state) => state.preview);
  const setPreview = useDemoStore((state) => state.setPreview);
  if (!account) return null;

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
    } catch {
      toast.error("Signed out locally. The server did not confirm sign-out.");
    } finally {
      navigate("/login", { replace: true });
    }
  }

  function report(
    method,
    route,
    status,
    value,
    search = location.search,
    live = false,
    durationMs,
  ) {
    setPreview({
      path: location.pathname + search,
      ...requestPreview(method, route, status, value),
      live,
      durationMs,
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
            <Badge variant="secondary">
              {location.pathname.startsWith("/users") ||
              location.pathname === "/roles" ||
              location.pathname === "/permissions" ||
              location.pathname === "/parameters"
                ? "Live API"
                : location.pathname === "/files"
                  ? "Direct & Presigned API / Multipart demo"
                  : "Demo data"}
            </Badge>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <strong
              className="hidden truncate text-sm sm:block"
              title={account.name}
            >
              {account.name}
            </strong>
            {account.role && <Badge variant="outline">{account.role}</Badge>}
            <Button
              variant="ghost"
              size="sm"
              disabled={signingOut}
              onClick={signOut}
            >
              <LogOut data-icon="inline-start" aria-hidden="true" />
              {signingOut ? "Signing out…" : "Sign out"}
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
