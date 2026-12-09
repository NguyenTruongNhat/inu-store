import { startTransition, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import RequestPanel from "../components/RequestPanel.jsx";
import ConsoleSidebar from "./ConsoleSidebar.jsx";
import {
  demoFileId,
  initialParameters,
  initialPermissions,
  initialRoles,
  initialUsers,
  requestPreview,
  waitForPreview,
} from "./demoData.js";

const scenarios = [
  ["normal", "Default"],
  ["loading", "Loading"],
  ["empty", "Empty data"],
  ["read-error", "Load error"],
  ["forbidden", "Access denied"],
  ["write-error", "Fail next save"],
  ["upload-error", "Upload error"],
];

export default function ConsoleLayout({ account, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [scenario, setScenario] = useState("normal");
  const [preview, setPreview] = useState(null);
  const [users, setUsers] = useState(initialUsers);
  const [roles, setRoles] = useState(initialRoles);
  const [permissions, setPermissions] = useState(initialPermissions);
  const [parameters, setParameters] = useState(initialParameters);
  const [files, setFiles] = useState({
    [demoFileId]: { name: "guide.txt", size: 104 },
  });
  const [userPosition, setUserPosition] = useState(null);
  const report = (method, route, status, value, search = location.search) => {
    setPreview({
      path: location.pathname + search,
      ...requestPreview(method, route, status, value),
    });
  };

  function takeWriteFailure() {
    if (scenario !== "write-error") return false;
    setScenario("normal");
    return true;
  }

  async function retryRead() {
    setScenario("loading");
    await waitForPreview();
    setScenario((current) => (current === "loading" ? "normal" : current));
  }

  const context = {
    account,
    scenario,
    retryRead,
    report,
    takeWriteFailure,
    users,
    setUsers,
    roles,
    setRoles,
    permissions,
    setPermissions,
    parameters,
    setParameters,
    files,
    setFiles,
    userPosition,
    setUserPosition,
  };

  return (
    <>
      <a className="skip-link" href="#workspace">
        Skip to main content
      </a>
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            IN
          </span>{" "}
          INuStore <span className="brand-caption">API Demo Console</span>
        </Link>
        <div className="account">
          <span className="pill">{account.role}</span>
          <strong>{account.name}</strong>
          <button
            type="button"
            onClick={() =>
              startTransition(() => {
                onLogout();
                navigate("/login", { replace: true });
              })
            }
          >
            Sign out
          </button>
        </div>
      </header>
      <div className="console">
        <ConsoleSidebar />
        <main className="workspace" id="workspace" tabIndex={-1}>
          <div className="demo-toolbar">
            <span className="demo-label">Demo data</span>
            <div className="inline-control">
              <label htmlFor="scenario">Scenario</label>
              <select
                id="scenario"
                value={scenario}
                onChange={(event) => setScenario(event.target.value)}
              >
                {scenarios.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Outlet context={context} />
          <RequestPanel
            preview={
              preview?.path === location.pathname + location.search
                ? preview
                : location.state?.authPreview
            }
            sample={
              location.pathname === "/" || location.pathname === "/api-lab"
            }
          />
        </main>
      </div>
    </>
  );
}
