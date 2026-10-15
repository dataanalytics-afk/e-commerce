import { api } from "./api";

export type Address = {
  id: string;
  userId: string;
  label: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type AddressInput = {
  label?: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  isDefault?: boolean;
};

export function formatAddress(a: Address): string {
  return [a.line1, a.line2, a.city, a.state, a.pincode]
    .filter(Boolean)
    .join(", ");
}

export async function fetchAddresses(): Promise<Address[]> {
  const res = await api<{ success: boolean; data: Address[] }>("/addresses");
  return res.data;
}

export async function createAddress(data: AddressInput): Promise<Address> {
  const res = await api<{ success: boolean; data: Address }>("/addresses", {
    method: "POST",
    body: data,
  });
  return res.data;
}

export async function updateAddress(
  id: string,
  data: Partial<AddressInput>,
): Promise<Address> {
  const res = await api<{ success: boolean; data: Address }>(
    `/addresses/${id}`,
    { method: "PATCH", body: data },
  );
  return res.data;
}

export async function deleteAddress(id: string): Promise<void> {
  await api(`/addresses/${id}`, { method: "DELETE" });
}