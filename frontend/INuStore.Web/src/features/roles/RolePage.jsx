import { useDemoStore } from "@/layout/demoStore.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { toast } from "sonner";
import { PageHeading, EmptyState } from "@/components/ConsolePage.jsx";
import { EditorSheet, ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  CatalogDetails,
  CatalogEditor,
  CatalogTable,
} from "@/components/CatalogUI.jsx";

const closedPanel = { mode: null, id: null };

export default function RolePage() {
  const report = useOutletContext();
  const role = useAuthStore((state) => state.session?.account.role);
  const roles = useDemoStore((state) => state.roles);
  const setRoles = useDemoStore((state) => state.setRoles);
  const users = useDemoStore((state) => state.users);
  const permissions = useDemoStore((state) => state.permissions);
  const returnFocus = useRef(null);
  const [panel, setPanel] = useState(closedPanel);
  const [lookup, setLookup] = useState("");
  const [foundId, setFoundId] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [error, setError] = useState("");
  const [selection, setSelection] = useState([]);
  const admin = role === "Admin";
  const manager = role === "Manager";
  const panelId = panel.id;
  const entry = roles.find((item) => item.id === panelId);
  const found = roles.find((item) => item.id === foundId);

  function show(mode, role) {
    setPanel({ mode, id: role?.id });
    setError("");
    setSelection([]);
  }

  function search(event) {
    event.preventDefault();
    setLookupError("");
    const id = Number(lookup);
    const role = roles.find((item) => item.id === id);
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

  function save(data) {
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
    setError("");
    if (conflict) {
      setError(conflict);
      report(method, route, 409, conflict);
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
    toast.success(
      deleting
        ? "Deleted role " + entry.name + "."
        : "Saved role " + data.name + " · ID " + id + ".",
    );
    report(method, route, 200, null);
    setPanel(closedPanel);
  }

  function changePermissions(remove) {
    if (selection.length === 0) return;
    const route =
      "/api/v1/Role/" +
      entry.id +
      "/permissions" +
      (remove ? "/" + selection[0] : "");
    const method = remove ? "DELETE" : "PATCH";
    setError("");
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
    toast.success(
      (remove ? "Removed " : "Assigned ") +
        names.join(", ") +
        (remove ? " from " : " to ") +
        entry.name +
        ".",
    );
    report(method, route, 200, null);
    setPanel(closedPanel);
  }

  return (
    <>
      <PageHeading
        title="Roles"
        description="Manage roles and assign or remove permissions."
        action={<Button onClick={() => show("create")}>Create role</Button>}
      />

      <Card className="min-w-0">
        {admin ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4">
              <h2 className="font-semibold">Role list</h2>
              <Badge variant="secondary">{roles.length} roles</Badge>
            </div>
            {roles.length ? (
              <CatalogTable
                entries={roles}
                onSelect={(role) => show("view", role)}
              />
            ) : (
              <EmptyState>No roles to display.</EmptyState>
            )}
          </>
        ) : manager ? (
          <div className="flex flex-col gap-4 px-4">
            <h2 className="font-semibold">Search by ID</h2>
            <form
              className="flex flex-wrap items-start gap-3 sm:items-center sm:[&_[data-slot=field]]:max-w-sm"
              onSubmit={search}
            >
              <FormField
                label="Role ID"
                hint="Try ID 1, 2, or 3."
                error={lookupError}
              >
                <Input
                  type="number"
                  min={1}
                  step={1}
                  value={lookup}
                  required
                  onChange={(event) => {
                    setLookup(event.target.value);
                    setLookupError("");
                  }}
                />
              </FormField>
              <Button type="submit">Search</Button>
            </form>

            {found && (
              <CatalogTable
                entries={[found]}
                onSelect={(role) => show("view", role)}
              />
            )}
          </div>
        ) : (
          <EmptyState>Role lookup requires the Manager role.</EmptyState>
        )}
      </Card>
      {panel.mode === "view" && entry && (
        <EditorSheet
          returnFocus={returnFocus}
          title="Role details"
          onClose={() => setPanel(closedPanel)}
        >
          <CatalogDetails entry={entry} />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => show("edit", entry)}>Edit role</Button>
            <Button variant="destructive" onClick={() => show("delete", entry)}>
              Delete role
            </Button>
          </div>
          {admin && (
            <section className="flex flex-col gap-3 border-t pt-4">
              <h3 className="font-semibold">Manage permissions</h3>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => show("assign", entry)}>
                  Assign permissions
                </Button>
                <Button variant="outline" onClick={() => show("remove", entry)}>
                  Remove permission
                </Button>
              </div>
            </section>
          )}
        </EditorSheet>
      )}
      {(panel.mode === "create" || panel.mode === "edit") && (
        <CatalogEditor
          returnFocus={returnFocus}
          title={panel.mode === "create" ? "Create role" : "Edit role"}
          initial={entry}
          onClose={() => setPanel(closedPanel)}
          onSave={save}
          error={error}
        />
      )}
      {panel.mode === "delete" && entry && (
        <ConfirmAction
          returnFocus={returnFocus}
          title="Delete role"
          error={error}
          danger
          confirmLabel="Delete role"
          onClose={() => show("view", entry)}
          onConfirm={() => save()}
        >
          <p>
            Delete role <strong>{entry.name}</strong>?
          </p>
        </ConfirmAction>
      )}
      {panel.mode === "assign" && entry && (
        <EditorSheet
          returnFocus={returnFocus}
          title="Assign permissions"
          onClose={() => show("view", entry)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              changePermissions(false);
            }}
          >
            <FieldGroup>
              <p className="text-sm text-muted-foreground">
                Role · {entry.name}
              </p>
              <FieldSet>
                <FieldLegend>Select one or more permissions</FieldLegend>
                {permissions.map((item) => (
                  <Field orientation="horizontal" key={item.id}>
                    <Checkbox
                      id={"choice-" + item.id}
                      checked={selection.includes(item.id)}
                      onCheckedChange={(checked) =>
                        setSelection(
                          checked
                            ? [...selection, item.id]
                            : selection.filter((id) => id !== item.id),
                        )
                      }
                    />
                    <FieldLabel htmlFor={"choice-" + item.id}>
                      {item.name}{" "}
                      <span className="text-sm text-muted-foreground">
                        #{item.id}
                      </span>
                    </FieldLabel>
                  </Field>
                ))}
              </FieldSet>
              {permissions.length === 0 && (
                <EmptyState>No permissions to display.</EmptyState>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => show("view", entry)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={selection.length === 0}>
                  Assign permissions
                </Button>
              </div>
            </FieldGroup>
          </form>
        </EditorSheet>
      )}
      {panel.mode === "remove" && entry && (
        <EditorSheet
          returnFocus={returnFocus}
          title="Remove permission"
          onClose={() => show("view", entry)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setPanel({ mode: "confirm-remove", id: entry.id });
            }}
          >
            <FieldGroup>
              <p className="text-sm text-muted-foreground">
                Role · {entry.name}
              </p>
              <FormField label="Permission">
                <NativeSelect
                  className="w-full"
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
                </NativeSelect>
              </FormField>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => show("view", entry)}
                >
                  Cancel
                </Button>
                <Button type="submit">Continue</Button>
              </div>
            </FieldGroup>
          </form>
        </EditorSheet>
      )}
      {panel.mode === "confirm-remove" && entry && (
        <ConfirmAction
          returnFocus={returnFocus}
          title="Confirm permission removal"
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
        </ConfirmAction>
      )}
    </>
  );
}
