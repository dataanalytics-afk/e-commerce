import assert from "node:assert/strict";
import test from "node:test";
import { parseCustomerTab, resolveCustomerTabs } from "./customers.import.js";
import { env } from "../../../config/env.js";

test("joins Sonia pending order to enquiry and trackolap across spreadsheets", () => {
  const tabs = [
    parseCustomerTab("mittal", "pending order", [["SALES MAN", "CUSTOMER NAME"], ["Sonia", "Acme"], ["Ajay", "Other"]]),
    parseCustomerTab("industrial", "New Customers", [["ENQUIRY NAME", "CONTACT", "Address", "Company Name"], ["Acme", "9876543210", "Delhi", "Acme"]]),
    parseCustomerTab("industrial", "trackolap data", [["Party Name", "Mobile No", "Address", "Contact Person"], ["Acme", "9876543210", "Delhi", "Rita"]]),
  ];
  resolveCustomerTabs(tabs);
  assert.equal(tabs[0].eligible, 1);
  assert.equal(tabs[0].records[0].customerName, "Rita");
  assert.equal(tabs[0].records[0].companyName, "Acme");
  assert.equal(tabs[0].records[0].matchedSources.length, 2);
  assert.equal(tabs[1].eligible, 0);
});

test("incomplete assignments remain unresolved, without inventing a contact or using visit location", () => {
  const tabs = [parseCustomerTab("mittal", "orders", [["Sales Man", "Party Name", "Location", "Mobile No"], ["Sonia", "Acme", "Delhi visit", "9876543210"]])];
  resolveCustomerTabs(tabs);
  assert.equal(tabs[0].eligible, 0);
  assert.equal(tabs[0].unresolved[0].reason, "incomplete_or_invalid_customer");
});

test("conflicting repeated names, phones and postal addresses are ambiguous", () => {
  const tabs = [
    parseCustomerTab("mittal", "orders", [["Sales Man", "Party Name", "Contact Person"], ["Sonia", "Acme", "Rita"]]),
    parseCustomerTab("industrial", "one", [["Party Name", "Mobile No", "Address", "Contact Person"], ["Acme", "9876543210", "Delhi", "Rita"]]),
    parseCustomerTab("industrial", "two", [["Party Name", "Mobile No", "Address", "Contact Person"], ["Acme", "9876543211", "Mumbai", "Rita"]]),
  ];
  resolveCustomerTabs(tabs);
  assert.equal(tabs[0].eligible, 0);
  assert.equal(tabs[0].unresolved[0].reason, "ambiguous_match");
});

test("missing or ambiguous headers cannot assign every row to Sonia", () => {
  for (const header of [["Party Name", "Mobile No"], ["Sales Man", "Sales Man", "Party Name", "Mobile No"], ["Location", "Sales Man"]]) {
    const tab = parseCustomerTab("mittal", "Sonia", [header, ["Sonia", "Acme", "Rita", "9876543210"]]);
    resolveCustomerTabs([tab]);
    assert.equal(tab.eligible, 0);
  }
});

test("legacy Mittal pending order uses its known party column without changing unrelated tabs", () => {
  const rows = [["DATE", "SALES MAN", "Sheet Updated by", "DATE"], ["", "SONIA", "", "Ak Auto Part"], ["", "Ajay", "", "Other Party"]];
  const known = parseCustomerTab(env.MITTAL_SPREADSHEET_ID, "PENDING ORDER ", rows);
  const unrelated = parseCustomerTab("industrial", "PENDING ORDER ", rows);
  assert.equal(known.evidence.filter((row) => row.assigned).length, 1);
  assert.equal(known.evidence[0].label, "Ak Auto Part");
  assert.equal(unrelated.skipped.missing_or_ambiguous_name_headers, 1);
});

test("complete explicit assignment remains importable and person differs from company", () => {
  const tab = parseCustomerTab("industrial", "Parties", [
    ["Sales Man", "Party Name", "Contact Person", "Address", "Contact Number"],
    ["Sonia", "Acme Industries", "Rita", "Delhi", "9876543210"],
  ]);
  resolveCustomerTabs([tab]);
  assert.equal(tab.records[0].companyName, "Acme Industries");
  assert.equal(tab.records[0].customerName, "Rita");
});
