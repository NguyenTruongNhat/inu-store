import { LogOut, UserRound } from "lucide-react";
import { Suspense, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { logout } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import ConsoleSidebar from "./ConsoleSidebar.jsx";

export default function ConsoleLayout() {
  const navigate = useNavigate();
  const account = useAuthStore((state) => state.session?.account);
  const [signingOut, setSigningOut] = useState(false);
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
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <Button asChild variant="ghost" className="min-w-0 shrink">
              <NavLink
                to="/profile"
                aria-label={`My Profile for ${account.name}`}
                title="My Profile"
              >
                <UserRound data-icon="inline-start" aria-hidden="true" />
                <span className="truncate">{account.name}</span>
                {account.role && (
                  <Badge variant="outline" className="hidden sm:inline-flex">
                    {account.role}
                  </Badge>
                )}
              </NavLink>
            </Button>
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
            <Outlet />
          </Suspense>
        </main>
      </div>
    </SidebarProvider>
  );
}
