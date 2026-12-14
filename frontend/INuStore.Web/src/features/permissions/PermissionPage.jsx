import { ListFilter, RotateCw, X } from "lucide-react";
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
import FormField from "@/components/FormField.jsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import PermissionEditor from "./PermissionEditor.jsx";
import {
  getPermissions,
  getPermissionById,
  createPermission,
  updatePermission,
  deletePermission,
  permissionKeys,
  permissionError,
} from "./api.js";

export default function PermissionPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <PermissionWorkspace key={accountId} accountId={accountId} />;
}

function PermissionWorkspace({ accountId }) {
  const client = useQueryClient();
  const keys = permissionKeys(accountId);
  const returnFocus = useRef(null);
  const pending = useRef(false);
  const [filter, setFilter] = useState("");
  const [panel, setPanel] = useState({ mode: null, id: null });
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const list = useQuery({
    queryKey: [...keys, "list"],
    queryFn: ({ signal }) => getPermissions({ signal }),
    retry: false,
  });
  const detail = useQuery({
    queryKey: [...keys, "detail", panel.id],
    queryFn: ({ signal }) => getPermissionById(panel.id, { signal }),
    enabled: Boolean(panel.id),
    retry: false,
  });
  const entry = detail.data?.permission;
  const search = filter.trim().toLowerCase();
  const permissions = list.data?.permissions ?? [];
  const filtered = permissions.filter(
    (permission) =>
      String(permission.id) === search ||
      permission.name.toLowerCase().includes(search),
  );

  function show(mode, id = panel.id) {
    if (pending.current) return;
    setPanel({ mode, id });
    setError("");
  }
  function close() {
    show(null, null);
  }
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: keys }),
      client.invalidateQueries({ queryKey: ["roles", accountId] }),
      client.invalidateQueries({ queryKey: ["users", accountId] }),
    ]);
  }
  async function save(values) {
    if (pending.current) return;
    pending.current = true;
    try {
      const creating = panel.mode === "create";
      if (creating) await createPermission(values);
      else await updatePermission(panel.id, values);
      toast.success(creating ? "Permission created." : "Permission updated.");
      await refresh();
      setPanel(
        creating ? { mode: null, id: null } : { mode: "view", id: panel.id },
      );
    } finally {
      pending.current = false;
    }
  }
  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setError("");
    try {
      await deletePermission(panel.id);
      toast.success("Permission deleted.");
      // Close before invalidating so the deleted detail is not fetched again.
      setPanel({ mode: null, id: null });
      client.removeQueries({ queryKey: [...keys, "detail", panel.id] });
      await refresh();
    } catch (failure) {
      setError(permissionError(failure));
    } finally {
      pending.current = false;
      setDeleting(false);
    }
  }
  return (
    <>
      <PageHeading
        title="Permissions"
        description="Search and manage application permissions."
        action={
          <CreateButton onClick={() => show("create", null)}>
            Create permission
          </CreateButton>
        }
      />
      <Card className="min-w-0">
        <CardContent className="flex flex-col gap-4">
          <FormField
            label={
              <>
                <ListFilter aria-hidden="true" className="size-4" />
                Filter permissions
              </>
            }
            hint="Search by name or exact ID."
          >
            <Input
              type="search"
              placeholder="For example: User:: or 3"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </FormField>
          <Button
            className="self-start"
            variant="outline"
            disabled={!filter}
            onClick={() => setFilter("")}
          >
            <X data-icon="inline-start" aria-hidden="true" />
            Clear filter
          </Button>
          {list.isPending ? (
            <p role="status">Loading permissions…</p>
          ) : list.isError ? (
            <div className="flex flex-col items-start gap-3">
              <p role="alert">{permissionError(list.error)}</p>
              <Button variant="outline" onClick={() => list.refetch()}>
                <RotateCw data-icon="inline-start" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : (
            <>
              {filtered.length ? (
                <CatalogTable
                  entries={filtered}
                  onSelect={(permission) => show("view", permission.id)}
                />
              ) : (
                <EmptyState>
                  {permissions.length
                    ? "No permissions match your filter."
                    : "No permissions to display."}
                </EmptyState>
              )}
              <p className="text-sm text-muted-foreground" role="status">
                {filtered.length} permissions
              </p>
            </>
          )}
        </CardContent>
      </Card>
      {panel.mode === "view" && (
        <EditorSheet
          title="Permission details"
          returnFocus={returnFocus}
          onClose={close}
        >
          {detail.isPending ? (
            <p role="status">Loading permission…</p>
          ) : detail.isError ? (
            <div className="flex flex-col items-start gap-3">
              <p role="alert">{permissionError(detail.error)}</p>
              <Button variant="outline" onClick={() => detail.refetch()}>
                <RotateCw data-icon="inline-start" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : (
            <>
              <CatalogDetails entry={entry} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => show("edit")}>Edit permission</Button>
                <Button variant="destructive" onClick={() => show("delete")}>
                  Delete permission
                </Button>
              </div>
            </>
          )}
        </EditorSheet>
      )}
      {(panel.mode === "create" || panel.mode === "edit") && (
        <PermissionEditor
          entry={panel.mode === "edit" ? entry : undefined}
          returnFocus={returnFocus}
          onSave={save}
          onClose={() => (panel.mode === "edit" ? show("view") : close())}
        />
      )}
      {panel.mode === "delete" && entry && (
        <ConfirmAction
          title="Delete permission"
          returnFocus={returnFocus}
          pending={deleting}
          danger
          error={error}
          confirmLabel={deleting ? "Deleting…" : "Delete permission"}
          onClose={() => show("view")}
          onConfirm={remove}
        >
          <p>
            Delete permission <strong>{entry.name}</strong> from the catalog?
          </p>
        </ConfirmAction>
      )}
    </>
  );
}
