import { api } from "./api";

export interface RoleItem {
  id: string;
  name: string;
  permissions: string[];
  createdAt?: string;
}

export interface PermissionItem {
  id: string;
  name: string;
}

export interface EmployeeItem {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string;
  roleId: string;
  role: string;
  createdAt: string;
}

export interface CreateEmployeePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  roleId: string;
}

export async function fetchRoles(): Promise<RoleItem[]> {
  const res = await api<{ success: boolean; data: RoleItem[] }>("/roles");
  return res.data;
}

export async function fetchPermissions(): Promise<PermissionItem[]> {
  const res = await api<{ success: boolean; data: PermissionItem[] }>("/roles/permissions");
  return res.data;
}

export async function createRole(name: string, permissions: string[]): Promise<RoleItem> {
  const res = await api<{ success: boolean; data: RoleItem }>("/roles", {
    method: "POST",
    body: { name, permissions },
  });
  return res.data;
}

export async function updateRolePermissions(roleId: string, permissions: string[]): Promise<RoleItem> {
  const res = await api<{ success: boolean; data: RoleItem }>(`/roles/${roleId}/permissions`, {
    method: "PUT",
    body: { permissions },
  });
  return res.data;
}

export async function fetchEmployees(): Promise<EmployeeItem[]> {
  const res = await api<{ success: boolean; data: EmployeeItem[] }>("/users");
  return res.data;
}

export async function createEmployee(payload: CreateEmployeePayload): Promise<EmployeeItem> {
  const res = await api<{ success: boolean; data: EmployeeItem }>("/users", {
    method: "POST",
    body: payload,
  });
  return res.data;
}
