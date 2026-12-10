import { useDemoStore } from "@/layout/demoStore.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { toast } from "sonner";
import { PageHeading, EmptyState } from "@/components/ConsolePage.jsx";
import { EditorSheet, ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FieldGroup,
  FieldSet,
  FieldLegend,
  Field,
  FieldLabel,
} from "@/components/ui/field";
import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useLocation, useOutletContext, useParams } from "react-router";

export default function UserDetailPage() {
  const { userId } = useParams();
  const user = useDemoStore((state) =>
    state.users.find((item) => String(item.id) === userId),
  );
  return <UserDetail key={userId} user={user} />;
}

function UserDetail({ user }) {
  const location = useLocation();
  const report = useOutletContext();
  const role = useAuthStore((state) => state.session?.account.role);
  const roles = useDemoStore((state) => state.roles);
  const permissions = useDemoStore((state) => state.permissions);
  const setUsers = useDemoStore((state) => state.setUsers);
  const returnFocus = useRef(null);
  const [mode, setMode] = useState(null);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(false);
  const back = (
    <Link
      className="mb-2 flex w-fit items-center gap-2 rounded-md text-sm font-medium underline-offset-4 hover:underline"
      to={location.state?.listUrl ?? "/users"}
    >
      <ArrowLeft className="size-4" aria-hidden="true" /> User list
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
    setMode(action);
    setSelected(action === "replace" ? [...user.roleIds] : id ? [id] : []);
    setConfirm(action === "remove");
  }

  function close() {
    setMode(null);
    setConfirm(false);
  }

  function save() {
    const method = mode === "remove" ? "DELETE" : "PUT";
    const route =
      "/api/v1/User/" +
      user.id +
      "/roles" +
      (mode === "replace" ? "" : "/" + selected[0]);
    setUsers((current) =>
      current.map((item) =>
        item.id === user.id ? { ...item, roleIds: nextIds } : item,
      ),
    );
    report(method, route, 200, null);
    toast.success("Updated roles for " + user.name + ".");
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
      {!user ? (
        <EmptyState>User not found.</EmptyState>
      ) : (
        <>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <Card className="min-w-0 px-4 sm:px-5">
              <h2 className="font-semibold">Account details</h2>
              <dl className="grid gap-3 text-sm [&_dt]:text-muted-foreground [&_dd]:wrap-anywhere">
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
            </Card>
            <Card className="min-w-0 px-4 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold">Current roles</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" onClick={() => open("replace")}>
                    Replace roles
                  </Button>
                  <Button
                    onClick={() => open("add")}
                    disabled={available.length === 0}
                  >
                    Add role
                  </Button>
                </div>
              </div>

              {assigned.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  This user has no roles.
                </p>
              ) : (
                <ul className="divide-y [&_li]:flex [&_li]:items-center [&_li]:justify-between [&_li]:gap-3 [&_li]:py-2">
                  {assigned.map((role) => (
                    <li key={role.id}>
                      <strong>{role.name}</strong>
                      <Button
                        variant="outline"
                        onClick={() => open("remove", role.id)}
                        aria-label={"Remove role " + role.name}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          {role === "Admin" && (
            <Card className="min-w-0 px-4 sm:px-5">
              <h2 className="font-semibold">User permissions</h2>
              {permissionIds.size === 0 ? (
                <p className="text-sm text-muted-foreground">
                  This user has no permissions.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {permissions
                    .filter((item) => permissionIds.has(item.id))
                    .map((item) => (
                      <li key={item.id}>
                        <Badge variant="secondary">{item.name}</Badge>
                      </li>
                    ))}
                </ul>
              )}
            </Card>
          )}
        </>
      )}
      {mode && user && !confirm && (
        <EditorSheet
          returnFocus={returnFocus}
          title={mode === "add" ? "Add role" : "Replace roles"}
          onClose={close}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (mode === "replace") setConfirm(true);
              else save();
            }}
          >
            <FieldGroup>
              <p className="text-sm text-muted-foreground">
                User · {user.name}
              </p>
              {mode === "add" ? (
                <FormField label="Role">
                  <NativeSelect
                    className="w-full"
                    required
                    value={selected[0] ?? ""}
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
                  </NativeSelect>
                </FormField>
              ) : (
                <FieldSet>
                  <FieldLegend>New roles</FieldLegend>
                  {roles.map((role) => (
                    <Field orientation="horizontal" key={role.id}>
                      <Checkbox
                        id={"choice-" + role.id}
                        checked={selected.includes(role.id)}
                        onCheckedChange={(checked) =>
                          setSelected(
                            checked
                              ? [...selected, role.id]
                              : selected.filter((id) => id !== role.id),
                          )
                        }
                      />
                      <FieldLabel htmlFor={"choice-" + role.id}>
                        {role.name}
                      </FieldLabel>
                    </Field>
                  ))}
                </FieldSet>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" type="button" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit">
                  {mode === "replace" ? "Review changes" : "Add role"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </EditorSheet>
      )}
      {confirm && user && (
        <ConfirmAction
          returnFocus={returnFocus}
          title={mode === "remove" ? "Remove role" : "Confirm role replacement"}
          onClose={() => {
            if (mode === "remove") close();
            else {
              setConfirm(false);
            }
          }}
          onConfirm={save}
          confirmLabel={mode === "remove" ? "Remove role" : "Save roles"}
          danger={mode === "remove"}
        >
          <p>
            User <strong>{user.name}</strong>
          </p>
          <dl className="grid gap-3 text-sm [&_dt]:text-muted-foreground [&_dd]:wrap-anywhere">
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
        </ConfirmAction>
      )}
    </>
  );
}
