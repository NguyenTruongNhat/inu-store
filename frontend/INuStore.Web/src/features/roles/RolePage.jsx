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

export default function RolePage() {
  const {
    account,
    scenario,
    retryRead,
    takeWriteFailure,
    roles,
    setRoles,
    users,
    permissions,
    report,
  } = useOutletContext();
  const [panel, setPanel] = useState(null);
  const [lookup, setLookup] = useState("");
  const [foundId, setFoundId] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [selection, setSelection] = useState([]);
  const admin = account.role === "Admin";
  const entries = scenario === "empty" ? [] : roles;
  const entry = roles.find((item) => item.id === panel?.id);
  const found = entries.find((item) => item.id === foundId);

  function show(mode, role) {
    setPanel({ mode, id: role?.id });
    setError("");
    setSelection([]);
  }

  async function search(event) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setLookupError("");
    const id = Number(lookup);
    await waitForPreview();
    setPending(false);
    const role = entries.find((item) => item.id === id);
    setFoundId(role?.id ?? null);
    const route = "/api/v1/Role/GetRoleById?roleId=" + id;
    if (!role) {
      setLookupError("No role was found with ID " + id + ".");
      report("GET", route, 404, "Role not found.");
      return;
    }
    const { name, description } = role;
    report("GET", route, 200, { role: { roleId: id, name, description } });
  }

  async function save(data) {
    if (pending) return;
    const { mode } = panel;
    const deleting = mode === "delete";
    const creating = mode === "create";
    const suffix = deleting
      ? "DeleteRole"
      : creating
        ? "CreateRole"
        : "UpdateRole";
    const route = "/api/v1/Role/" + suffix;
    const method = deleting ? "DELETE" : creating ? "POST" : "PUT";
    let conflict = "";
    if (deleting) {
      if (entry.system) conflict = "System roles cannot be deleted.";
      else if (users.some((user) => user.roleIds.includes(entry.id)))
        conflict = "This role is assigned to a user.";
    } else if (entry?.system && entry.name !== data.name) {
      conflict = "System roles cannot be renamed.";
    } else if (
      roles.some(
        (role) =>
          role.id !== entry?.id &&
          role.name.toLowerCase() === data.name.toLowerCase(),
      )
    ) {
      conflict = "A role with this name already exists.";
    }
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
    const id = entry?.id ?? Math.max(0, ...roles.map((item) => item.id)) + 1;
    setRoles((current) => {
      if (deleting) return current.filter((item) => item.id !== id);
      if (creating) return [...current, { ...data, id, permissionIds: [] }];
      return current.map((role) =>
        role.id === id ? { ...role, ...data } : role,
      );
    });
    if (deleting && foundId === id) setFoundId(null);
    setNotice(
      deleting
        ? "Deleted role " + entry.name + "."
        : "Saved role " + data.name + " · ID " + id + ".",
    );
    report(method, route, 200, null);
    setPanel(null);
  }

  async function changePermissions(remove) {
    if (pending || selection.length === 0) return;
    const route =
      "/api/v1/Role/" +
      entry.id +
      "/permissions" +
      (remove ? "/" + selection[0] : "");
    const method = remove ? "DELETE" : "PATCH";
    setPending(true);
    setError("");
    await waitForPreview();
    setPending(false);
    if (takeWriteFailure()) {
      const message = "The simulated permission update failed.";
      setError(message);
      report(method, route, 500, message);
      return;
    }
    setRoles((current) =>
      current.map((role) =>
        role.id === entry.id
          ? {
              ...role,
              permissionIds: remove
                ? role.permissionIds.filter((id) => id !== selection[0])
                : [...new Set([...role.permissionIds, ...selection])],
            }
          : role,
      ),
    );
    const names = permissions
      .filter((item) => selection.includes(item.id))
      .map((item) => item.name + " (#" + item.id + ")");
    setNotice(
      (remove ? "Removed " : "Assigned ") +
        names.join(", ") +
        (remove ? " from " : " to ") +
        entry.name +
        ".",
    );
    report(method, route, 200, null);
    setPanel(null);
  }

  return (
    <>
      <PageHeading
        title="Roles"
        description="Manage roles and assign or remove permissions."
        action={
          scenario !== "forbidden" && (
            <button className="primary" onClick={() => show("create")}>
              Create role
            </button>
          )
        }
      />
      {notice && <Feedback type="success">{notice}</Feedback>}
      <section className="surface">
        <ReadState state={scenario} onRetry={retryRead}>
          {admin ? (
            <>
              <div className="section-heading section-pad">
                <h2>Role list</h2>
                <span className="pill">{entries.length} roles</span>
              </div>
              {entries.length ? (
                <CatalogTable
                  entries={entries}
                  onSelect={(role) => show("view", role)}
                />
              ) : (
                <Feedback>No roles to display.</Feedback>
              )}
            </>
          ) : (
            <div className="section-pad form-stack">
              <h2>Search by ID</h2>
              <form className="filter-bar" onSubmit={search}>
                <Field label="Role ID" hint="Try ID 1, 2, or 3.">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={lookup}
                    disabled={pending}
                    required
                    onChange={(event) => setLookup(event.target.value)}
                  />
                </Field>
                <button className="primary" type="submit" disabled={pending}>
                  {pending ? "Searching…" : "Search"}
                </button>
              </form>
              {lookupError && <Feedback type="error">{lookupError}</Feedback>}
              {found && (
                <CatalogTable
                  entries={[found]}
                  onSelect={(role) => show("view", role)}
                />
              )}
            </div>
          )}
        </ReadState>
      </section>
      {panel?.mode === "view" && entry && (
        <Dialog title="Role details" drawer onClose={() => setPanel(null)}>
          <CatalogDetails entry={entry} />
          <div className="actions">
            <button className="primary" onClick={() => show("edit", entry)}>
              Edit role
            </button>
            <button
              className="danger-outline"
              onClick={() => show("delete", entry)}
            >
              Delete role
            </button>
          </div>
          {admin && (
            <section className="dialog-section">
              <h3>Manage permissions</h3>
              <div className="actions">
                <button onClick={() => show("assign", entry)}>
                  Assign permissions
                </button>
                <button onClick={() => show("remove", entry)}>
                  Remove permission
                </button>
              </div>
            </section>
          )}
        </Dialog>
      )}
      {(panel?.mode === "create" || panel?.mode === "edit") && (
        <CatalogEditor
          title={panel.mode === "create" ? "Create role" : "Edit role"}
          initial={entry}
          onClose={() => setPanel(null)}
          onSave={save}
          pending={pending}
          error={error}
        />
      )}
      {panel?.mode === "delete" && entry && (
        <Confirm
          title="Delete role"
          pending={pending}
          error={error}
          danger
          confirmLabel="Delete role"
          onClose={() => show("view", entry)}
          onConfirm={() => save()}
        >
          <p>
            Delete role <strong>{entry.name}</strong>?
          </p>
        </Confirm>
      )}
      {panel?.mode === "assign" && entry && (
        <Dialog
          title="Assign permissions"
          drawer
          pending={pending}
          onClose={() => show("view", entry)}
        >
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              changePermissions(false);
            }}
          >
            <p className="hint">Role · {entry.name}</p>
            <fieldset className="choices" disabled={pending}>
              <legend>Select one or more permissions</legend>
              {permissions.map((item) => (
                <label key={item.id}>
                  <input
                    type="checkbox"
                    checked={selection.includes(item.id)}
                    onChange={(event) =>
                      setSelection(
                        event.target.checked
                          ? [...selection, item.id]
                          : selection.filter((id) => id !== item.id),
                      )
                    }
                  />
                  {item.name} <span className="hint">#{item.id}</span>
                </label>
              ))}
            </fieldset>
            {permissions.length === 0 && (
              <Feedback>No permissions to display.</Feedback>
            )}
            {error && <Feedback type="error">{error}</Feedback>}
            <div className="actions">
              <button
                type="button"
                onClick={() => show("view", entry)}
                disabled={pending}
              >
                Cancel
              </button>
              <button
                className="primary"
                type="submit"
                disabled={pending || selection.length === 0}
              >
                {pending ? "Saving…" : "Assign permissions"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {panel?.mode === "remove" && entry && (
        <Dialog
          title="Remove permission"
          drawer
          onClose={() => show("view", entry)}
        >
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              setPanel({ mode: "confirm-remove", id: entry.id });
            }}
          >
            <p className="hint">Role · {entry.name}</p>
            <Field label="Permission">
              <select
                required
                value={selection[0] ?? ""}
                onChange={(event) =>
                  setSelection(
                    event.target.value ? [Number(event.target.value)] : [],
                  )
                }
              >
                <option value="">Select a permission</option>
                {permissions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} (#{item.id})
                  </option>
                ))}
              </select>
            </Field>
            <div className="actions">
              <button type="button" onClick={() => show("view", entry)}>
                Cancel
              </button>
              <button className="primary" type="submit">
                Continue
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {panel?.mode === "confirm-remove" && entry && (
        <Confirm
          title="Confirm permission removal"
          pending={pending}
          error={error}
          danger
          confirmLabel="Remove permission"
          onClose={() => {
            setError("");
            setPanel({ mode: "remove", id: entry.id });
          }}
          onConfirm={() => changePermissions(true)}
        >
          <p>
            Remove{" "}
            <strong>
              {permissions.find((item) => item.id === selection[0])?.name} (#
              {selection[0]})
            </strong>{" "}
            from <strong>{entry.name}</strong>?
          </p>
        </Confirm>
      )}
    </>
  );
}
