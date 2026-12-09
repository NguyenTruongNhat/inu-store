import { useState } from "react";
import { useOutletContext } from "react-router";
import {
  CatalogDetails,
  CatalogEditor,
  CatalogTable,
} from "../../components/CatalogUI.jsx";
import {
  Confirm,
  Dialog,
  Feedback,
  Field,
  PageHeading,
  ReadState,
} from "../../components/PreviewUI.jsx";
import { waitForPreview } from "../../layout/demoData.js";

export default function PermissionPage() {
  const {
    account,
    scenario,
    retryRead,
    takeWriteFailure,
    permissions,
    setPermissions,
    roles,
    report,
  } = useOutletContext();
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const state = account.role === "Admin" ? scenario : "forbidden";
  const source = state === "empty" ? [] : permissions;
  const search = query.trim().toLowerCase();
  const filtered = source.filter(
    ({ id, name }) =>
      String(id) === search || name.toLowerCase().includes(search),
  );

  function show(mode, entry) {
    setPanel({ mode, entry });
    setError("");
  }

  async function commit(data) {
    if (pending) return;
    const { mode, entry } = panel;
    const deleting = mode === "delete";
    const method = deleting ? "DELETE" : mode === "create" ? "POST" : "PUT";
    const route =
      "/api/v1/Permission/" +
      (deleting
        ? "DeletePermission"
        : mode === "create"
          ? "CreatePermission"
          : "UpdatePermission");
    const conflict = deleting
      ? roles.some((role) => role.permissionIds.includes(entry.id)) &&
        "This permission is assigned to a role."
      : permissions.some(
          (item) =>
            item.id !== entry?.id &&
            item.name.toLowerCase() === data.name.toLowerCase(),
        ) && "A permission with this name already exists.";
    setPending(true);
    setError("");
    await waitForPreview();
    setPending(false);
    if (conflict || takeWriteFailure()) {
      const message = conflict || "The simulated save failed.";
      setError(message);
      report(method, route, conflict ? 409 : 500, message);
      return;
    }
    setPermissions((current) => {
      if (deleting) return current.filter((item) => item.id !== entry.id);
      if (entry)
        return current.map((item) =>
          item.id === entry.id ? { ...item, ...data } : item,
        );
      return [
        ...current,
        { ...data, id: Math.max(0, ...current.map((item) => item.id)) + 1 },
      ];
    });
    setNotice(
      deleting
        ? "Deleted permission " + entry.name + "."
        : "Saved permission " + data.name + ".",
    );
    report(method, route, 200, null);
    setPanel(null);
  }

  return (
    <>
      <PageHeading
        title="Permissions"
        description="Search and manage application permissions."
        action={
          state !== "forbidden" && (
            <button className="primary" onClick={() => show("create")}>
              Create permission
            </button>
          )
        }
      />
      {notice && <Feedback type="success">{notice}</Feedback>}
      <section className="surface">
        <ReadState state={state} onRetry={retryRead}>
          <div className="section-pad filter-bar">
            <Field
              label="Filter permissions"
              hint="Search by name or exact ID."
            >
              <input
                type="search"
                placeholder="For example: User:: or 3"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </Field>
            <button
              type="button"
              disabled={!query}
              onClick={() => setQuery("")}
            >
              Clear filter
            </button>
          </div>
          {filtered.length > 0 ? (
            <CatalogTable
              entries={filtered}
              onSelect={(entry) => {
                report(
                  "GET",
                  "/api/v1/Permission/GetPermissionById?permissionId=" +
                    entry.id,
                  200,
                  { permission: entry },
                );
                show("view", entry);
              }}
            />
          ) : (
            <Feedback>
              {source.length === 0
                ? "No permissions to display."
                : "No permissions match your filter."}
            </Feedback>
          )}
          {filtered.length > 0 && (
            <div className="table-footer">
              <span role="status">{filtered.length} permissions</span>
            </div>
          )}
        </ReadState>
      </section>
      {panel?.mode === "view" && (
        <Dialog
          title="Permission details"
          drawer
          onClose={() => setPanel(null)}
        >
          <CatalogDetails entry={panel.entry} />
          <div className="actions">
            <button
              className="primary"
              onClick={() => show("edit", panel.entry)}
            >
              Edit permission
            </button>
            <button
              className="danger-outline"
              onClick={() => show("delete", panel.entry)}
            >
              Delete permission
            </button>
          </div>
        </Dialog>
      )}
      {(panel?.mode === "create" || panel?.mode === "edit") && (
        <CatalogEditor
          title={
            panel.mode === "create" ? "Create permission" : "Edit permission"
          }
          initial={panel.entry}
          onClose={() => setPanel(null)}
          onSave={commit}
          pending={pending}
          error={error}
        />
      )}
      {panel?.mode === "delete" && (
        <Confirm
          title="Delete permission"
          pending={pending}
          error={error}
          danger
          confirmLabel="Delete permission"
          onClose={() => setPanel(null)}
          onConfirm={() => commit()}
        >
          <p>
            Delete permission <strong>{panel.entry.name}</strong> from the
            catalog?
          </p>
        </Confirm>
      )}
    </>
  );
}
