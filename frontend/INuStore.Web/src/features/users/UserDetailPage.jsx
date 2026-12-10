import { useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { EditorSheet, ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import {
  FieldGroup,
  Field,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@/components/ui/field";
import FormField from "@/components/FormField.jsx";
import UserEditor from "./UserEditor.jsx";
import { userRequest, userKeys, errorMessage } from "./api.js";

function QueryContent({ query, children }) {
  if (query.isPending) return <p role="status">Loading…</p>;
  if (query.isError)
    return (
      <div className="flex flex-col items-start gap-2">
        <p role="alert">{errorMessage(query.error)}</p>
        <Button variant="outline" onClick={() => query.refetch()}>
          Try again
        </Button>
      </div>
    );
  return children(query.data);
}

export default function UserDetailPage() {
  const { userId } = useParams();
  const id = Number(userId);
  if (!Number.isSafeInteger(id) || id <= 7 || id > 2147483647)
    return (
      <>
        <PageHeading title="User details" />
        <p role="alert">
          User details are available for valid user IDs above 7.
        </p>
        <Link to="/users">User list</Link>
      </>
    );
  return <UserDetail key={id} id={id} />;
}

function UserDetail({ id }) {
  const report = useOutletContext();
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = userKeys(accountId);
  const returnFocus = useRef(null);
  const pending = useRef(false);
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState(null);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const detail = useQuery({
    queryKey: [...keys, "detail", id],
    queryFn: ({ signal }) =>
      userRequest("GetUserById?userId=" + id, { signal, report }),
    retry: false,
  });
  const enabled = Boolean(detail.data?.user);
  const roles = useQuery({
    queryKey: [...keys, "roles", id],
    queryFn: ({ signal }) => userRequest(id + "/roles", { signal, report }),
    enabled,
    retry: false,
  });
  const permissions = useQuery({
    queryKey: [...keys, "permissions", id],
    queryFn: ({ signal }) =>
      userRequest(id + "/permissions", { signal, report }),
    enabled,
    retry: false,
  });
  const catalog = useQuery({
    queryKey: [...keys, "roleCatalog"],
    queryFn: ({ signal }) =>
      userRequest("/api/v1/Role/GetAllRoles", { signal, report }),
    enabled,
    retry: false,
  });
  const user = detail.data?.user;
  const assigned = roles.data?.roles ?? [];
  const allRoles = catalog.data?.roles ?? [];
  const available = allRoles.filter(
    (role) => !assigned.some((item) => item.roleId === role.roleId),
  );
  const back =
    location.state?.listUrl?.startsWith("/users?") ||
    location.state?.listUrl === "/users"
      ? location.state.listUrl
      : "/users";
  function open(action, roleId) {
    setMode(action);
    setSelected(
      action === "replace"
        ? assigned.map((role) => role.roleId)
        : roleId
          ? [roleId]
          : [],
    );
    setConfirm(action === "remove" || action === "delete");
    setError("");
  }
  function close() {
    if (pending.current) return;
    setMode(null);
    setConfirm(false);
    setError("");
  }
  async function save() {
    if (pending.current) return;
    if (mode !== "delete" && selected.length === 0) {
      setError("Select at least one role.");
      return;
    }
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const deleting = mode === "delete";
      const method = deleting || mode === "remove" ? "DELETE" : "PUT";
      const route = deleting
        ? "DeleteUser"
        : id + "/roles" + (mode === "replace" ? "" : "/" + selected[0]);
      const body = deleting
        ? { userId: id }
        : mode === "replace"
          ? { roleIds: selected }
          : undefined;
      await userRequest(route, { method, body, report });
      toast.success(deleting ? "User deleted." : "User roles updated.");
      await client.invalidateQueries({ queryKey: keys });
      if (deleting) {
        navigate(back, { replace: true });
        return;
      }
      const actual = client
        .getQueryData([...keys, "roles", id])
        ?.roles?.map((role) => role.roleId);
      const expected =
        mode === "replace"
          ? selected
          : mode === "add"
            ? [...assigned.map((role) => role.roleId), ...selected]
            : assigned
                .map((role) => role.roleId)
                .filter((roleId) => !selected.includes(roleId));
      setNotice(
        actual &&
          (actual.length !== expected.length ||
            expected.some((roleId) => !actual.includes(roleId)))
          ? "The server returned different role assignments. Review the current roles before making another change."
          : "",
      );
      setMode(null);
      setConfirm(false);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  return (
    <>
      <PageHeading
        title={user?.userName ?? "User details"}
        description={user?.email}
      >
        <Link className="underline underline-offset-4" to={back}>
          Back to user list
        </Link>
      </PageHeading>
      <QueryContent query={detail}>
        {() => (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Account details</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <dl className="grid gap-2 text-sm">
                  <div>
                    <dt>ID</dt>
                    <dd>{user.userId}</dd>
                  </div>
                  <div>
                    <dt>Username</dt>
                    <dd className="wrap-anywhere">{user.userName}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd className="wrap-anywhere">{user.email}</dd>
                  </div>
                </dl>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    Edit user
                  </Button>
                  <Button variant="destructive" onClick={() => open("delete")}>
                    Delete user
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Current roles</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {notice && <p role="status">{notice}</p>}
                <QueryContent query={roles}>
                  {(data) =>
                    data.roles.length ? (
                      <ul className="flex flex-col gap-2">
                        {data.roles.map((role) => (
                          <li
                            className="flex items-center justify-between gap-2"
                            key={role.roleId}
                          >
                            <span>{role.name}</span>
                            <Button
                              variant="outline"
                              onClick={() => open("remove", role.roleId)}
                            >
                              Remove
                              <span className="sr-only"> {role.name}</span>
                            </Button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>This user has no roles.</p>
                    )
                  }
                </QueryContent>
                <QueryContent query={catalog}>
                  {() => (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        disabled={!roles.isSuccess || available.length === 0}
                        onClick={() => open("add")}
                      >
                        Add role
                      </Button>
                      <Button
                        variant="outline"
                        disabled={!roles.isSuccess || allRoles.length === 0}
                        onClick={() => open("replace")}
                      >
                        Replace roles
                      </Button>
                    </div>
                  )}
                </QueryContent>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>User permissions</CardTitle>
              </CardHeader>
              <CardContent>
                <QueryContent query={permissions}>
                  {(data) =>
                    data.permissions.length ? (
                      <ul className="flex flex-wrap gap-2">
                        {data.permissions.map((permission) => (
                          <li key={permission.id}>
                            <Badge variant="secondary">{permission.name}</Badge>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>This user has no permissions.</p>
                    )
                  }
                </QueryContent>
              </CardContent>
            </Card>
          </>
        )}
      </QueryContent>
      {editing && user && (
        <UserEditor
          user={user}
          report={report}
          returnFocus={returnFocus}
          onClose={() => setEditing(false)}
          onSaved={() => client.invalidateQueries({ queryKey: keys })}
        />
      )}
      {mode && !confirm && (
        <EditorSheet
          title={mode === "add" ? "Add role" : "Replace roles"}
          returnFocus={returnFocus}
          onClose={close}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!selected.length) setError("Select at least one role.");
              else if (mode === "replace") setConfirm(true);
              else void save();
            }}
          >
            <FieldGroup>
              {mode === "add" ? (
                <FormField label="Role">
                  <NativeSelect
                    value={selected[0] ?? ""}
                    disabled={saving}
                    onChange={(event) =>
                      setSelected(
                        event.target.value ? [Number(event.target.value)] : [],
                      )
                    }
                  >
                    <option value="">Select a role</option>
                    {available.map((role) => (
                      <option key={role.roleId} value={role.roleId}>
                        {role.name}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              ) : (
                <FieldSet>
                  <FieldLegend>New roles</FieldLegend>
                  {allRoles.map((role) => (
                    <Field orientation="horizontal" key={role.roleId}>
                      <Checkbox
                        id={"role-" + role.roleId}
                        checked={selected.includes(role.roleId)}
                        onCheckedChange={(checked) =>
                          setSelected((current) =>
                            checked
                              ? [...current, role.roleId]
                              : current.filter(
                                  (value) => value !== role.roleId,
                                ),
                          )
                        }
                      />
                      <FieldLabel htmlFor={"role-" + role.roleId}>
                        {role.name}
                      </FieldLabel>
                    </Field>
                  ))}
                </FieldSet>
              )}
              {error && <p role="alert">{error}</p>}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={close}
                >
                  Cancel
                </Button>
                <Button disabled={saving}>
                  {saving
                    ? "Saving…"
                    : mode === "replace"
                      ? "Review changes"
                      : "Add role"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </EditorSheet>
      )}
      {confirm && (
        <ConfirmAction
          title={
            mode === "delete"
              ? "Delete user"
              : mode === "remove"
                ? "Remove role"
                : "Confirm role replacement"
          }
          returnFocus={returnFocus}
          onClose={close}
          onConfirm={save}
          pending={saving}
          danger={mode !== "replace"}
          error={error}
          confirmLabel={saving ? "Saving…" : "Confirm"}
        >
          <p>User {user?.userName}</p>
          {mode === "delete" ? (
            <p>This will delete the account.</p>
          ) : (
            <>
              <p>
                Add ·{" "}
                {allRoles
                  .filter(
                    (role) =>
                      selected.includes(role.roleId) &&
                      !assigned.some((item) => item.roleId === role.roleId),
                  )
                  .map((role) => role.name)
                  .join(", ") || "None"}
              </p>
              <p>
                Remove ·{" "}
                {assigned
                  .filter((role) =>
                    mode === "remove"
                      ? selected.includes(role.roleId)
                      : !selected.includes(role.roleId),
                  )
                  .map((role) => role.name)
                  .join(", ") || "None"}
              </p>
            </>
          )}
        </ConfirmAction>
      )}
    </>
  );
}
