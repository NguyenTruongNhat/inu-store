import { lazy, Suspense } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import { checkSession, useSessionStatus } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import OverviewPage from "./features/overview/OverviewPage.jsx";

const ConsoleLayout = lazy(() => import("./layout/ConsoleLayout.jsx"));
const LoginPage = lazy(() => import("./features/auth/LoginPage.jsx"));
const RegisterPage = lazy(() => import("./features/auth/RegisterPage.jsx"));
const UsersPage = lazy(() => import("./features/users/UsersPage.jsx"));
const UserDetailPage = lazy(
  () => import("./features/users/UserDetailPage.jsx"),
);
const RolePage = lazy(() => import("./features/roles/RolePage.jsx"));
const PermissionPage = lazy(
  () => import("./features/permissions/PermissionPage.jsx"),
);
const ParameterPage = lazy(
  () => import("./features/parameters/ParameterPage.jsx"),
);
const FilesPage = lazy(() => import("./features/files/FilesPage.jsx"));

function ConsoleEntry() {
  const session = useAuthStore((state) => state.session);
  const status = useSessionStatus((state) => state.status);
  const { pathname, search, hash } = useLocation();
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: pathname + search + hash }}
      />
    );
  }
  if (status === "checking") {
    return (
      <main className="p-6 text-sm" role="status">
        Checking your session…
      </main>
    );
  }
  if (status === "error") {
    return (
      <main className="flex flex-col items-start gap-3 p-6">
        <p role="alert">Could not refresh your session. Please try again.</p>
        <Button onClick={checkSession}>Try again</Button>
      </main>
    );
  }
  return <ConsoleLayout />;
}

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <main className="p-6 text-sm" role="status">
          Loading page…
        </main>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ConsoleEntry />}>
          <Route index element={<OverviewPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:userId" element={<UserDetailPage />} />
          <Route path="/roles" element={<RolePage />} />
          <Route path="/permissions" element={<PermissionPage />} />
          <Route path="/parameters" element={<ParameterPage />} />
          <Route path="/files" element={<FilesPage />} />
        </Route>
        <Route
          path="*"
          element={
            <main className="mx-auto flex min-h-svh max-w-lg flex-col justify-center gap-3 p-6">
              <h1 className="text-3xl font-semibold tracking-tight">
                404 · Page not found
              </h1>
              <p className="text-sm text-muted-foreground">
                This page does not exist in INuStore.
              </p>
              <Link
                className="w-fit rounded-sm text-sm font-medium underline underline-offset-4"
                to="/"
              >
                Back to overview
              </Link>
            </main>
          }
        />
      </Routes>
    </Suspense>
  );
}
