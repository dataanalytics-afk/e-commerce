import {
  clearDefaultForUser,
  countAddressesForUser,
  deleteAddressRow,
  findAddressById,
  findAddressesByUserId,
  insertAddress,
  updateAddressRow,
} from "./addresses.repository.js";
import type {
  CreateAddressInput,
  UpdateAddressInput,
} from "./addresses.validator.js";

export class AddressError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "AddressError";
  }
}

export async function listAddresses(userId: string) {
  return findAddressesByUserId(userId);
}

export async function createAddress(userId: string, input: CreateAddressInput) {
  const count = await countAddressesForUser(userId);
  const makeDefault = input.isDefault || count === 0;

  if (makeDefault) {
    await clearDefaultForUser(userId);
  }

  return insertAddress({
    userId,
    label: input.label ?? "Home",
    fullName: input.fullName,
    phone: input.phone,
    line1: input.line1,
    line2: input.line2 ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    pincode: input.pincode ?? null,
    isDefault: makeDefault,
  });
}

export async function updateAddress(
  userId: string,
  id: string,
  input: UpdateAddressInput,
) {
  const existing = await findAddressById(id, userId);
  if (!existing) throw new AddressError("Address not found", 404);

  if (input.isDefault === true) {
    await clearDefaultForUser(userId);
  }

  const updated = await updateAddressRow(id, userId, {
    ...(input.label !== undefined && { label: input.label }),
    ...(input.fullName !== undefined && { fullName: input.fullName }),
    ...(input.phone !== undefined && { phone: input.phone }),
    ...(input.line1 !== undefined && { line1: input.line1 }),
    ...(input.line2 !== undefined && { line2: input.line2 }),
    ...(input.city !== undefined && { city: input.city }),
    ...(input.state !== undefined && { state: input.state }),
    ...(input.pincode !== undefined && { pincode: input.pincode }),
    ...(input.isDefault !== undefined && { isDefault: input.isDefault }),
  });

  if (!updated) throw new AddressError("Address not found", 404);
  return updated;
}

export async function removeAddress(userId: string, id: string) {
  const existing = await findAddressById(id, userId);
  if (!existing) throw new AddressError("Address not found", 404);

  await deleteAddressRow(id, userId);

  // if deleted default, promote another
  if (existing.isDefault) {
    const rest = await findAddressesByUserId(userId);
    if (rest[0]) {
      await updateAddressRow(rest[0].id, userId, { isDefault: true });
    }
  }

  return { id };
}