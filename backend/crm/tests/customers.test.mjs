import assert from "node:assert/strict";
import test from "node:test";
import { createCustomerSchema, updateCustomerSchema } from "../src/modules/crm/customers/customers.validator.ts";

const valid = {
  customerName: "  Jane Doe  ", companyName: " Example Ltd ", address: " 42 Main Street ",
  contactNumber: "+91 98765 43210",
};

test("create requires customer identity and contact fields, trims values", () => {
  const result = createCustomerSchema.parse(valid);
  assert.equal(result.customerName, "Jane Doe");
  assert.equal(result.companyName, "Example Ltd");
  assert.equal(result.address, "42 Main Street");
  for (const field of ["customerName", "companyName", "address", "contactNumber"]) {
    const input = { ...valid };
    delete input[field];
    assert.equal(createCustomerSchema.safeParse(input).success, false, field);
  }
});

test("optional owner is independent of converter and accepts a UUID or null", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  assert.equal(createCustomerSchema.parse({ ...valid, assignedTo: id }).assignedTo, id);
  assert.equal(updateCustomerSchema.parse({ assignedTo: null }).assignedTo, null);
  assert.equal(updateCustomerSchema.safeParse({ assignedTo: "not-an-id" }).success, false);
  assert.equal(createCustomerSchema.parse(valid).assignedTo, undefined);
});

test("optional fields may be cleared and converter must be a UUID", () => {
  assert.equal(createCustomerSchema.parse({ ...valid, anotherNumber: "", email: "", convertedBy: null }).email, null);
  assert.equal(updateCustomerSchema.parse({ convertedBy: null }).convertedBy, null);
  assert.equal(updateCustomerSchema.safeParse({ convertedBy: "not-an-id" }).success, false);
  assert.equal(updateCustomerSchema.safeParse({ email: "bad" }).success, false);
  assert.equal(updateCustomerSchema.safeParse({ anotherNumber: "abc" }).success, false);
});

test("reject empty patches, blank required fields, and user account fields", () => {
  assert.equal(updateCustomerSchema.safeParse({}).success, false);
  assert.equal(createCustomerSchema.safeParse({ ...valid, customerName: "  " }).success, false);
  assert.equal(updateCustomerSchema.safeParse({ customerName: " " }).success, false);
  for (const field of ["userType", "roleId", "passwordHash", "id", "createdAt"]) {
    assert.equal(createCustomerSchema.safeParse({ ...valid, [field]: "customer" }).success, false, field);
    assert.equal(updateCustomerSchema.safeParse({ [field]: "customer" }).success, false, field);
  }
});
