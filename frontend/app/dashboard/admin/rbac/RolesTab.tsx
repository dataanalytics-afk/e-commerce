"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";
import {
  createRole,
  updateRolePermissions,
  type PermissionItem,
  type RoleItem,
} from "@/lib/rbac";

interface Props {
  roles: RoleItem[];
  permissions: PermissionItem[];
  onRoleCreated: (role: RoleItem) => void;
  onRoleUpdated: (role: RoleItem) => void;
  onNotice: (msg: string) => void;
  onError: (msg: string | null) => void;
}

export default function RolesTab({
  roles,
  permissions,
  onRoleCreated,
  onRoleUpdated,
  onNotice,
  onError,
}: Props) {
  const [newRoleName, setNewRoleName] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id ?? "");
  const [draftPerms, setDraftPerms] = useState<string[]>(roles[0]?.permissions ?? []);
  const [saving, setSaving] = useState(false);

  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0];

  const handleSelectRole = (id: string) => {
    setSelectedRoleId(id);
    setDraftPerms(roles.find((r) => r.id === id)?.permissions ?? []);
  };

  const togglePerm = (perm: string) => {
    setDraftPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setSaving(true);
    onError(null);
    try {
      const created = await createRole(newRoleName.trim(), []);
      onRoleCreated(created);
      setNewRoleName("");
      setSelectedRoleId(created.id);
      setDraftPerms([]);
      onNotice(`Role "${created.name}" created.`);
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSavePermissions = async () => {
    if (!selectedRole) return;
    setSaving(true);
    onError(null);
    try {
      const updated = await updateRolePermissions(selectedRole.id, draftPerms);
      onRoleUpdated(updated);
      onNotice(`Updated permissions for "${updated.name}".`);
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4">
        <form
          onSubmit={handleCreateRole}
          className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold text-zinc-900">Create New Role</h2>
          <input
            required
            placeholder="e.g. manager, dispatch"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Role"}
          </button>
        </form>

        <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
          <div className="mb-2 px-2 text-xs font-semibold uppercase text-zinc-500">Roles</div>
          <div className="space-y-1">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm capitalize ${
                  r.id === selectedRole?.id
                    ? "bg-zinc-900 font-medium text-white"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span>{r.name}</span>
                <span className="text-xs opacity-75">{r.permissions.length}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm lg:col-span-2">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold capitalize text-zinc-900">
              {selectedRole ? `${selectedRole.name} Permissions` : "Select a role"}
            </h2>
            <p className="text-xs text-zinc-500">{draftPerms.length} permission(s) selected</p>
          </div>
          <button
            type="button"
            onClick={handleSavePermissions}
            disabled={saving || !selectedRole}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Permissions"}
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
          {permissions.map((perm) => {
            const checked = draftPerms.includes(perm.name);
            return (
              <label
                key={perm.id}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs transition ${
                  checked
                    ? "border-zinc-900 bg-zinc-50 text-zinc-900"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePerm(perm.name)}
                  className="h-3.5 w-3.5 rounded border-zinc-300"
                />
                {perm.name}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
