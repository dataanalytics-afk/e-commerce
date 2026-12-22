"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import {
  fetchEmployees,
  fetchPermissions,
  fetchRoles,
  type EmployeeItem,
  type PermissionItem,
  type RoleItem,
} from "@/lib/rbac";
import EmployeesTab from "./EmployeesTab";
import RolesTab from "./RolesTab";

export default function RbacAdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === "admin";
  const canAccess = isAdmin || user?.role === "hr";

  const [tab, setTab] = useState<"employees" | "roles">("employees");
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesData, employeesData] = await Promise.all([fetchRoles(), fetchEmployees()]);
      setRoles(rolesData);
      setEmployees(employeesData);
      if (isAdmin) setPermissions(await fetchPermissions());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authLoading && canAccess) void loadData();
  }, [authLoading, canAccess, loadData]);

  if (authLoading) return <div className="p-8 text-sm text-zinc-500">Loading...</div>;

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <h1 className="text-lg font-semibold">Access denied</h1>
          <p className="mt-1 text-sm">Only HR and Admin users can manage employees and roles.</p>
          <Link href="/dashboard/admin" className="mt-4 inline-block text-sm font-medium underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const assignableRoles = isAdmin ? roles : roles.filter((r) => r.name !== "admin");

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Employees & Roles</h1>
          <p className="text-sm text-zinc-500">
            {isAdmin
              ? "Create employees, add custom roles, and manage role permissions."
              : "Create employees and assign roles. Only Admin can change role permissions."}
          </p>
        </div>
        <Link
          href="/dashboard/admin"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Back to Admin
        </Link>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="flex gap-2 border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setTab("employees")}
          className={`px-4 py-2 text-sm font-medium ${tab === "employees" ? "border-b-2 border-zinc-900 text-zinc-900" : "text-zinc-500 hover:text-zinc-800"}`}
        >
          Employees ({employees.length})
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setTab("roles")}
            className={`px-4 py-2 text-sm font-medium ${tab === "roles" ? "border-b-2 border-zinc-900 text-zinc-900" : "text-zinc-500 hover:text-zinc-800"}`}
          >
            Roles & Permissions ({roles.length})
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-zinc-500">Loading data...</div>
      ) : tab === "employees" ? (
        <EmployeesTab
          employees={employees}
          assignableRoles={assignableRoles}
          onCreated={(emp) => setEmployees((prev) => [emp, ...prev])}
          onNotice={setNotice}
          onError={setError}
        />
      ) : (
        <RolesTab
          roles={roles}
          permissions={permissions}
          onRoleCreated={(role) => setRoles((prev) => [...prev, role].sort((a, b) => a.name.localeCompare(b.name)))}
          onRoleUpdated={(role) => setRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, permissions: role.permissions } : r)))}
          onNotice={setNotice}
          onError={setError}
        />
      )}
    </div>
  );
}
