import assert from "node:assert/strict";
import test from "node:test";
import { createCustomerSchema, updateCustomerSchema, validateCustomerPatch } from "../src/modules/crm/customers/customers.validator.ts";

const industry = {
  customerName: "  Jane Doe  ", customerType: "industry", companyName: " Example Ltd ", address: " 42 Main Street ",
  contactNumber: "+91 98765 43210",
};
const normal = { customerType: "normal", companyName: " Example Ltd " };
const state = (customerType, fields = {}) => ({ customerType, customerName: null, companyName: null, address: null, contactNumber: null, ...fields });

test("normal creation requires only company name", () => {
  assert.equal(createCustomerSchema.parse(normal).companyName, "Example Ltd");
  for (const companyName of [undefined, null, "", "   "]) {
    assert.equal(createCustomerSchema.safeParse({ ...normal, companyName }).success, false);
  }
  for (const field of ["customerName", "address", "contactNumber"]) {
    assert.equal(createCustomerSchema.parse({ ...normal, [field]: "" })[field], null);
    assert.equal(createCustomerSchema.parse({ ...normal, [field]: null })[field], null);
  }
  assert.equal(createCustomerSchema.safeParse({ ...normal, contactNumber: "abc" }).success, false);
});

test("industry creation requires all four fields", () => {
  const parsed = createCustomerSchema.parse(industry);
  assert.equal(parsed.customerName, "Jane Doe");
  assert.equal(parsed.address, "42 Main Street");
  for (const field of ["customerName", "companyName", "address", "contactNumber"]) {
    for (const value of [undefined, null, "", "   "]) {
      assert.equal(createCustomerSchema.safeParse({ ...industry, [field]: value }).success, false, `${field}: ${value}`);
    }
  }
  for (const customerType of [null, "other", ""]) {
    assert.equal(createCustomerSchema.safeParse({ ...industry, customerType }).success, false);
    assert.equal(updateCustomerSchema.safeParse({ customerType }).success, false);
  }
});

test("partial updates validate against locked persisted state", () => {
  const legacy = state(null);
  const complete = state("industry", { customerName: "Jane", companyName: "Acme", address: "Delhi", contactNumber: "9876543210" });
  assert.equal(validateCustomerPatch(legacy, updateCustomerSchema.parse({ address: "Somewhere" })), true);
  assert.equal(validateCustomerPatch(legacy, updateCustomerSchema.parse({ customerType: "normal" })), false);
  assert.equal(validateCustomerPatch(legacy, updateCustomerSchema.parse({ customerType: "normal", companyName: "Acme" })), true);
  assert.equal(validateCustomerPatch(legacy, updateCustomerSchema.parse({ customerType: "industry", companyName: "Acme" })), false);
  for (const field of ["customerName", "companyName", "address", "contactNumber"]) {
    assert.equal(validateCustomerPatch(complete, updateCustomerSchema.parse({ [field]: "" })), false, field);
    assert.equal(validateCustomerPatch(complete, updateCustomerSchema.parse({ [field]: null })), false, field);
  }
  assert.equal(validateCustomerPatch(complete, updateCustomerSchema.parse({ customerType: "normal", customerName: null, address: null, contactNumber: null })), true);
  assert.equal(validateCustomerPatch(complete, updateCustomerSchema.parse({ customerType: "normal", companyName: null })), false);
  assert.equal(validateCustomerPatch(state("normal", { companyName: "Acme" }), updateCustomerSchema.parse({ customerType: "industry" })), false);
});

test("optional owner and converter validate UUIDs and null", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  assert.equal(createCustomerSchema.parse({ ...normal, assignedTo: id }).assignedTo, id);
  assert.equal(updateCustomerSchema.parse({ assignedTo: null }).assignedTo, null);
  assert.equal(updateCustomerSchema.parse({ convertedBy: null }).convertedBy, null);
  assert.equal(updateCustomerSchema.safeParse({ assignedTo: "bad" }).success, false);
  assert.equal(updateCustomerSchema.safeParse({ convertedBy: "bad" }).success, false);
});

test("reject empty patches, invalid optional fields, and user account fields", () => {
  assert.equal(updateCustomerSchema.safeParse({}).success, false);
  assert.equal(updateCustomerSchema.safeParse({ contactNumber: "abc" }).success, false);
  assert.equal(updateCustomerSchema.safeParse({ email: "bad" }).success, false);
  assert.equal(updateCustomerSchema.safeParse({ anotherNumber: "abc" }).success, false);
  for (const field of ["userType", "roleId", "passwordHash", "id", "createdAt"]) {
    assert.equal(createCustomerSchema.safeParse({ ...normal, [field]: "customer" }).success, false, field);
    assert.equal(updateCustomerSchema.safeParse({ [field]: "customer" }).success, false, field);
  }
});
