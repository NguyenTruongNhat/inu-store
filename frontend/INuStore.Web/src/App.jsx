import { lazy, Suspense, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router";
import ConsoleLayout from "./layout/ConsoleLayout.jsx";
import LoginPage from "./features/auth/LoginPage.jsx";
import OverviewPage from "./features/overview/OverviewPage.jsx";
import UsersPage from "./features/users/UsersPage.jsx";
import UserDetailPage from "./features/users/UserDetailPage.jsx";
import RolePage from "./features/roles/RolePage.jsx";
import PermissionPage from "./features/permissions/PermissionPage.jsx";
import ParameterPage from "./features/parameters/ParameterPage.jsx";
import FilesPage from "./features/files/FilesPage.jsx";
import { PageHeading } from "./components/PreviewUI.jsx";

const RegisterPage = lazy(() => import("./features/auth/RegisterPage.jsx"));

function ConsoleEntry({ account, onLogout }) {
  const location = useLocation();
  if (!account)
    return (
      <Navigate
        to="/login"
        replace
        state={{
          returnTo: location.pathname + location.search + location.hash,
        }}
      />
    );
  return <ConsoleLayout account={account} onLogout={onLogout} />;
}

export default function App() {
  const [account, setAccount] = useState(null);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onLogin={setAccount} />} />
      <Route
        path="/register"
        element={
          <Suspense
            fallback={
              <main className="standalone" aria-busy="true">
                Loading registration…
              </main>
            }
          >
            <RegisterPage />
          </Suspense>
        }
      />
      <Route
        element={
          <ConsoleEntry account={account} onLogout={() => setAccount(null)} />
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/users/:userId" element={<UserDetailPage />} />
        <Route path="/roles" element={<RolePage />} />
        <Route path="/permissions" element={<PermissionPage />} />
        <Route path="/parameters" element={<ParameterPage />} />
        <Route path="/files" element={<FilesPage />} />
        <Route
          path="/api-lab"
          element={
            <PageHeading
              title="API Lab"
              description="View a sample response in the Request / Response panel."
            />
          }
        />
      </Route>
      <Route
        path="*"
        element={
          <main className="standalone">
            <h1>404 · Page not found</h1>
            <p>This page does not exist in INuStore.</p>
            <Link to="/">Back to overview</Link>
          </main>
        }
      />
    </Routes>
  );
}
