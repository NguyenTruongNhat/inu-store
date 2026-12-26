import { RotateCw } from "lucide-react";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import {
  CreateButton,
  PageHeading,
  EmptyState,
} from "@/components/ConsolePage.jsx";
import { CatalogTable, CatalogDetails } from "@/components/CatalogUI.jsx";
import { EditorSheet, ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FieldGroup,
  FieldSet,
  FieldLegend,
  Field,
  FieldLabel,
} from "@/components/ui/field";
import RoleEditor from "./RoleEditor.jsx";
import {
  roleRequest,
  roleSchemas,
  roleKeys,
  roleError,
  isBuiltIn,
} from "./api.js";

function QueryState({ query, children }) {
  if (query.isPending) return <p role="status">Loading…</p>;
  if (query.isError)
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{roleError(query.error)}</p>
        <Button variant="outline" onClick={() => query.refetch()}>
          <RotateCw data-icon="inline-start" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  return children(query.data);
}

function formatAuditUser(userName, userId) {
  if (userName) return userName;
  return userId == null ? null : `ID: ${userId}`;
}

function RoleAudit({ role }) {
  const fields = [
    ["Created at", role.createdAtDisplay],
    [
      "Created by",
      formatAuditUser(role.createdByUserName, role.createdByUserId),
    ],
    ["Updated at", role.updatedAtDisplay],
    [
      "Updated by",
      formatAuditUser(role.updatedByUserName, role.updatedByUserId),
    ],
  ];

  return (
    <section className="grid gap-3 border-t pt-4">
      <h3 className="text-sm font-medium">Audit</h3>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="wrap-anywhere">{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function RolePage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <RoleWorkspace key={accountId} accountId={accountId} />;
}

function RoleWorkspace({ accountId }) {
  const client = useQueryClient();
  const keys = roleKeys(accountId);
  const returnFocus = useRef(null);
  const pending = useRef(false);
  const [panel, setPanel] = useState({ mode: null, id: null });
  const [selection, setSelection] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const list = useQuery({
    queryKey: [...keys, "list"],
    queryFn: ({ signal }) =>
      roleRequest("GetAllRoles", { schema: roleSchemas.list, signal }),
    retry: false,
  });
  const detail = useQuery({
    queryKey: [...keys, "detail", panel.id],
    queryFn: ({ signal }) =>
      roleRequest("GetRoleById?roleId=" + panel.id, {
        schema: roleSchemas.detail,
        signal,
      }),
    enabled: Boolean(panel.id),
    retry: false,
  });
  const assigned = useQuery({
    queryKey: [...keys, "permissions", panel.id],
    queryFn: ({ signal }) =>
      roleRequest(panel.id + "/permissions", {
        schema: roleSchemas.assigned,
        signal,
      }),
    enabled: Boolean(panel.id),
    retry: false,
  });
  const catalog = useQuery({
    queryKey: [...keys, "permissionCatalog"],
    queryFn: ({ signal }) =>
      roleRequest("/api/v1/Permission/GetAllPermissions", {
        schema: roleSchemas.catalog,
        signal,
      }),
    enabled: panel.mode === "assign",
    retry: false,
  });
  const entry = detail.data?.role;
  const permissions = assigned.data?.permissions ?? [];
  const available = (catalog.data?.permissions ?? []).filter(
    (permission) => !permissions.some((item) => item.id === permission.id),
  );
  const removing = permissions.find(
    (permission) => permission.id === selection[0],
  );

  function show(mode, id = panel.id) {
    if (pending.current) return;
    setPanel({ mode, id });
    setSelection([]);
    setError("");
  }
  function close() {
    show(null, null);
  }
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: keys }),
      client.invalidateQueries({ queryKey: ["users", accountId] }),
    ]);
  }
  async function saveRole(values) {
    if (pending.current) return;
    pending.current = true;
    try {
      const creating = panel.mode === "create";
      await roleRequest(creating ? "CreateRole" : "UpdateRole", {
        method: creating ? "POST" : "PUT",
        body: creating ? values : { ...values, roleId: panel.id },
      });
      toast.success(creating ? "Role created." : "Role updated.");
      await refresh();
      setPanel(
        creating ? { mode: null, id: null } : { mode: "view", id: panel.id },
      );
    } finally {
      pending.current = false;
    }
  }
  async function mutate() {
    if (pending.current) return;
    const deleting = panel.mode === "delete";
    const assigning = panel.mode === "assign";
    if (assigning && !selection.length) {
      setError("Select at least one permission.");
      return;
    }
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const path = deleting
        ? "DeleteRole"
        : panel.id + "/permissions" + (assigning ? "" : "/" + selection[0]);
      const body = deleting
        ? { roleId: panel.id }
        : assigning
          ? { permissionIds: selection }
          : undefined;
      await roleRequest(path, {
        method: assigning ? "PATCH" : "DELETE",
        body,
      });
      toast.success(
        deleting
          ? "Role deleted."
          : assigning
            ? "Permissions assigned."
            : "Permission removed.",
      );
      await refresh();
      setPanel(
        deleting ? { mode: null, id: null } : { mode: "view", id: panel.id },
      );
      setSelection([]);
    } catch (failure) {
      setError(roleError(failure));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeading
        title="Roles"
        description="Manage roles and assign or remove permissions."
        action={
          <CreateButton onClick={() => show("create", null)}>
            Create role
          </CreateButton>
        }
      />
      <Card className="min-w-0">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Role list</CardTitle>
          {list.data && (
            <Badge variant="secondary">{list.data.roles.length} roles</Badge>
          )}
        </CardHeader>
        <CardContent>
          <QueryState query={list}>
            {(data) =>
              data.roles.length ? (
                <CatalogTable
                  entries={data.roles.map((role) => ({
                    ...role,
                    id: role.roleId,
                  }))}
                  onSelect={(role) => show("view", role.id)}
                />
              ) : (
                <EmptyState>No roles to display.</EmptyState>
              )
            }
          </QueryState>
        </CardContent>
      </Card>
      {panel.mode === "create" && (
        <RoleEditor
          returnFocus={returnFocus}
          onClose={close}
          onSave={saveRole}
        />
      )}
      {panel.mode === "view" && (
        <EditorSheet
          title="Role details"
          returnFocus={returnFocus}
          onClose={close}
        >
          <QueryState query={detail}>
            {(data) => (
              <>
                <CatalogDetails
                  entry={{ ...data.role, id: data.role.roleId }}
                />
                <RoleAudit role={data.role} />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => show("edit")}>Edit role</Button>
                  <Button
                    variant="destructive"
                    disabled={isBuiltIn(data.role.name)}
                    onClick={() => show("delete")}
                  >
                    Delete role
                  </Button>
                </div>
                {isBuiltIn(data.role.name) && (
                  <p className="text-sm text-muted-foreground">
                    System roles have a fixed name and cannot be deleted.
                  </p>
                )}
              </>
            )}
          </QueryState>
          <section className="flex flex-col gap-3 border-t pt-4">
            <h3 className="font-semibold">Assigned permissions</h3>
            <QueryState query={assigned}>
              {(data) =>
                data.permissions.length ? (
                  <ul className="flex flex-col gap-2">
                    {data.permissions.map((permission) => (
                      <li
                        key={permission.id}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="wrap-anywhere">{permission.name}</span>
                        <Button
                          variant="outline"
                          disabled={!detail.isSuccess}
                          onClick={() => {
                            show("remove");
                            setSelection([permission.id]);
                          }}
                        >
                          Remove
                          <span className="sr-only"> {permission.name}</span>
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState>This role has no permissions.</EmptyState>
                )
              }
            </QueryState>
            <Button
              variant="outline"
              disabled={!assigned.isSuccess || !detail.isSuccess}
              onClick={() => show("assign")}
            >
              Assign permissions
            </Button>
          </section>
        </EditorSheet>
      )}
      {panel.mode === "edit" && entry && (
        <RoleEditor
          entry={entry}
          returnFocus={returnFocus}
          onClose={() => show("view")}
          onSave={saveRole}
        />
      )}
      {panel.mode === "delete" && entry && (
        <ConfirmAction
          title="Delete role"
          returnFocus={returnFocus}
          onClose={() => show("view")}
          onConfirm={mutate}
          pending={saving}
          danger
          error={error}
          confirmLabel={saving ? "Deleting…" : "Delete role"}
        >
          <p>
            Delete role <strong>{entry.name}</strong>?
          </p>
        </ConfirmAction>
      )}
      {panel.mode === "assign" && entry && (
        <EditorSheet
          title="Assign permissions"
          returnFocus={returnFocus}
          onClose={() => show("view")}
        >
          <p className="text-sm text-muted-foreground">Role · {entry.name}</p>
          <QueryState query={assigned}>
            {() => (
              <QueryState query={catalog}>
                {() =>
                  available.length ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void mutate();
                      }}
                    >
                      <FieldGroup>
                        <FieldSet>
                          <FieldLegend>
                            Select one or more permissions
                          </FieldLegend>
                          {available.map((permission) => (
                            <Field key={permission.id} orientation="horizontal">
                              <Checkbox
                                id={"permission-" + permission.id}
                                disabled={saving}
                                checked={selection.includes(permission.id)}
                                onCheckedChange={(checked) =>
                                  setSelection((current) =>
                                    checked
                                      ? [...current, permission.id]
                                      : current.filter(
                                          (id) => id !== permission.id,
                                        ),
                                  )
                                }
                              />
                              <FieldLabel
                                htmlFor={"permission-" + permission.id}
                              >
                                {permission.name} (#{permission.id})
                              </FieldLabel>
                            </Field>
                          ))}
                        </FieldSet>
                        {error && <p role="alert">{error}</p>}
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={() => show("view")}
                          >
                            Cancel
                          </Button>
                          <Button disabled={saving || selection.length === 0}>
                            {saving ? "Assigning…" : "Assign permissions"}
                          </Button>
                        </div>
                      </FieldGroup>
                    </form>
                  ) : (
                    <EmptyState>
                      No unassigned permissions available.
                    </EmptyState>
                  )
                }
              </QueryState>
            )}
          </QueryState>
        </EditorSheet>
      )}
      {panel.mode === "remove" && entry && (
        <ConfirmAction
          title="Remove permission"
          returnFocus={returnFocus}
          onClose={() => show("view")}
          onConfirm={mutate}
          pending={saving}
          danger
          error={error}
          confirmLabel={saving ? "Removing…" : "Remove permission"}
        >
          <p>
            Remove <strong>{removing?.name ?? "#" + selection[0]}</strong> from{" "}
            <strong>{entry.name}</strong>?
          </p>
        </ConfirmAction>
      )}
    </>
  );
}
