import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { Link, useLocation, useOutletContext, useParams } from "react-router";
import {
  Confirm,
  Dialog,
  Feedback,
  Field,
  PageHeading,
  ReadState,
} from "../../components/PreviewUI.jsx";
import { waitForPreview } from "../../layout/demoData.js";

export default function UserDetailPage() {
  const { userId } = useParams();
  const context = useOutletContext();
  return (
    <UserDetail
      key={userId}
      user={context.users.find((item) => String(item.id) === userId)}
      context={context}
    />
  );
}

function UserDetail({ user, context }) {
  const location = useLocation();
  const {
    account,
    scenario,
    retryRead,
    takeWriteFailure,
    roles,
    permissions,
    setUsers,
    report,
  } = context;
  const [mode, setMode] = useState(null);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const back = (
    <Link className="back-link" to={location.state?.listUrl ?? "/users"}>
      <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> User list
    </Link>
  );

  const assigned = roles.filter((role) => user?.roleIds.includes(role.id));
  const available = roles.filter((role) => !user?.roleIds.includes(role.id));
  const permissionIds = new Set(assigned.flatMap((role) => role.permissionIds));
  const nextIds =
    mode === "add"
      ? [...(user?.roleIds ?? []), ...selected]
      : mode === "remove"
        ? user.roleIds.filter((id) => !selected.includes(id))
        : selected;
  const names = (ids) =>
    roles
      .filter((role) => ids.includes(role.id))
      .map((role) => role.name)
      .join(", ") || "None";

  function open(action, id) {
    setError("");
    setMode(action);
    setSelected(action === "replace" ? [...user.roleIds] : id ? [id] : []);
    setConfirm(action === "remove");
  }

  function close() {
    setMode(null);
    setConfirm(false);
    setError("");
  }

  async function save() {
    if (pending) return;
    setPending(true);
    setError("");
    const method = mode === "remove" ? "DELETE" : "PUT";
    const route =
      "/api/v1/User/" +
      user.id +
      "/roles" +
      (mode === "replace" ? "" : "/" + selected[0]);
    await waitForPreview();
    setPending(false);
    if (takeWriteFailure()) {
      const message = "The simulated role update failed.";
      setError(message);
      report(method, route, 500, message);
      return;
    }
    setUsers((current) =>
      current.map((item) =>
        item.id === user.id ? { ...item, roleIds: nextIds } : item,
      ),
    );
    report(method, route, 200, null);
    setNotice("Updated roles for " + user.name + ".");
    close();
  }

  return (
    <>
      <PageHeading
        title={user?.name ?? "User details"}
        description={user ? user.email : "View account details and roles."}
      >
        {back}
      </PageHeading>
      <ReadState state={scenario} onRetry={retryRead}>
        {!user || scenario === "empty" ? (
          <Feedback>User not found.</Feedback>
        ) : (
          <>
            <div className="detail-grid">
              <section className="surface section-pad">
                <h2>Account details</h2>
                <dl className="details-list">
                  <div>
                    <dt>ID</dt>
                    <dd>{user.id}</dd>
                  </div>
                  <div>
                    <dt>Username</dt>
                    <dd>{user.name}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{user.email}</dd>
                  </div>
                </dl>
              </section>
              <section className="surface section-pad">
                <div className="section-heading">
                  <h2>Current roles</h2>
                  <div className="actions">
                    <button onClick={() => open("replace")}>
                      Replace roles
                    </button>
                    <button
                      className="primary"
                      onClick={() => open("add")}
                      disabled={available.length === 0}
                    >
                      Add role
                    </button>
                  </div>
                </div>
                {notice && <Feedback type="success">{notice}</Feedback>}
                {assigned.length === 0 ? (
                  <p className="hint">This user has no roles.</p>
                ) : (
                  <ul className="record-list">
                    {assigned.map((role) => (
                      <li key={role.id}>
                        <strong>{role.name}</strong>
                        <button
                          onClick={() => open("remove", role.id)}
                          aria-label={"Remove role " + role.name}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
            {account.role === "Admin" && (
              <section className="surface section-pad">
                <h2>User permissions</h2>
                {permissionIds.size === 0 ? (
                  <p className="hint">This user has no permissions.</p>
                ) : (
                  <ul className="pills">
                    {permissions
                      .filter((item) => permissionIds.has(item.id))
                      .map((item) => (
                        <li className="pill" key={item.id}>
                          {item.name}
                        </li>
                      ))}
                  </ul>
                )}
              </section>
            )}
          </>
        )}
      </ReadState>
      {mode && user && !confirm && (
        <Dialog
          title={mode === "add" ? "Add role" : "Replace roles"}
          drawer
          pending={pending}
          onClose={close}
        >
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (mode === "replace") setConfirm(true);
              else save();
            }}
          >
            <p className="hint">User · {user.name}</p>
            {mode === "add" ? (
              <Field label="Role">
                <select
                  required
                  value={selected[0] ?? ""}
                  disabled={pending}
                  onChange={(event) =>
                    setSelected(
                      event.target.value ? [Number(event.target.value)] : [],
                    )
                  }
                >
                  <option value="">Select a role</option>
                  {available.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <fieldset className="choices">
                <legend>New roles</legend>
                {roles.map((role) => (
                  <label key={role.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(role.id)}
                      onChange={(event) =>
                        setSelected(
                          event.target.checked
                            ? [...selected, role.id]
                            : selected.filter((id) => id !== role.id),
                        )
                      }
                    />
                    {role.name}
                  </label>
                ))}
              </fieldset>
            )}
            {error && <Feedback type="error">{error}</Feedback>}
            <div className="actions">
              <button type="button" onClick={close} disabled={pending}>
                Cancel
              </button>
              <button className="primary" type="submit" disabled={pending}>
                {pending
                  ? "Saving…"
                  : mode === "replace"
                    ? "Review changes"
                    : "Add role"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {confirm && user && (
        <Confirm
          title={mode === "remove" ? "Remove role" : "Confirm role replacement"}
          pending={pending}
          error={error}
          onClose={() => {
            if (mode === "remove") close();
            else {
              setConfirm(false);
              setError("");
            }
          }}
          onConfirm={save}
          confirmLabel={mode === "remove" ? "Remove role" : "Save roles"}
          danger={mode === "remove"}
        >
          <p>
            User <strong>{user.name}</strong>
          </p>
          <dl className="details-list">
            <div>
              <dt>Add</dt>
              <dd>
                {names(nextIds.filter((id) => !user.roleIds.includes(id)))}
              </dd>
            </div>
            <div>
              <dt>Remove</dt>
              <dd>
                {names(user.roleIds.filter((id) => !nextIds.includes(id)))}
              </dd>
            </div>
          </dl>
          {nextIds.length === 0 && (
            <p>The new list is empty. This user will have no roles.</p>
          )}
        </Confirm>
      )}
    </>
  );
}
