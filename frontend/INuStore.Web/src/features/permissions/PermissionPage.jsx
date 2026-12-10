import { useDemoStore } from "@/layout/demoStore.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { toast } from "sonner";
import {
  PageHeading,
  AccessDenied,
  EmptyState,
} from "@/components/ConsolePage.jsx";
import { EditorSheet, ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import FormField from "@/components/FormField.jsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  CatalogDetails,
  CatalogEditor,
  CatalogTable,
} from "@/components/CatalogUI.jsx";

const closedPanel = { mode: null, entry: null };

export default function PermissionPage() {
  const report = useOutletContext();
  const role = useAuthStore((state) => state.session?.account.role);
  const permissions = useDemoStore((state) => state.permissions);
  const setPermissions = useDemoStore((state) => state.setPermissions);
  const roles = useDemoStore((state) => state.roles);
  const returnFocus = useRef(null);
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState(closedPanel);
  const [error, setError] = useState("");
  const admin = role === "Admin";
  const search = query.trim().toLowerCase();
  const filtered = permissions.filter(
    ({ id, name }) =>
      String(id) === search || name.toLowerCase().includes(search),
  );

  function show(mode, entry) {
    setPanel({ mode, entry });
    setError("");
  }

  function commit(data) {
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
    setError("");
    if (conflict) {
      setError(conflict);
      report(method, route, 409, conflict);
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
    toast.success(
      deleting
        ? "Deleted permission " + entry.name + "."
        : "Saved permission " + data.name + ".",
    );
    report(method, route, 200, null);
    setPanel(closedPanel);
  }

  return (
    <>
      <PageHeading
        title="Permissions"
        description="Search and manage application permissions."
        action={
          admin && (
            <Button onClick={() => show("create")}>Create permission</Button>
          )
        }
      />

      <Card className="min-w-0">
        {!admin ? (
          <AccessDenied />
        ) : (
          <>
            <div className="px-4">
              <FormField
                label="Filter permissions"
                hint="Search by name or exact ID."
              >
                <Input
                  type="search"
                  placeholder="For example: User:: or 3"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </FormField>
              <Button
                variant="outline"
                type="button"
                disabled={!query}
                onClick={() => setQuery("")}
              >
                Clear filter
              </Button>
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
              <EmptyState>
                {permissions.length === 0
                  ? "No permissions to display."
                  : "No permissions match your filter."}
              </EmptyState>
            )}
            {filtered.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
                <span role="status">{filtered.length} permissions</span>
              </div>
            )}
          </>
        )}
      </Card>
      {panel.mode === "view" && (
        <EditorSheet
          returnFocus={returnFocus}
          title="Permission details"
          onClose={() => setPanel(closedPanel)}
        >
          <CatalogDetails entry={panel.entry} />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => show("edit", panel.entry)}>
              Edit permission
            </Button>
            <Button
              variant="destructive"
              onClick={() => show("delete", panel.entry)}
            >
              Delete permission
            </Button>
          </div>
        </EditorSheet>
      )}
      {(panel.mode === "create" || panel.mode === "edit") && (
        <CatalogEditor
          returnFocus={returnFocus}
          title={
            panel.mode === "create" ? "Create permission" : "Edit permission"
          }
          initial={panel.entry}
          onClose={() => setPanel(closedPanel)}
          onSave={commit}
          error={error}
        />
      )}
      {panel.mode === "delete" && (
        <ConfirmAction
          returnFocus={returnFocus}
          title="Delete permission"
          error={error}
          danger
          confirmLabel="Delete permission"
          onClose={() => setPanel(closedPanel)}
          onConfirm={() => commit()}
        >
          <p>
            Delete permission <strong>{panel.entry.name}</strong> from the
            catalog?
          </p>
        </ConfirmAction>
      )}
    </>
  );
}
