import type { PoolClient } from "pg";
import { env } from "../../../config/env.js";
import { pool } from "../../../config/database.js";
import { AppError } from "../../../shared/errors.js";
import { cellText, listTabs, readTab, type Cell } from "../../../integrations/google-sheets.client.js";
import { importCustomerSchema } from "./customers.validator.js";

type Source = { sourceSpreadsheet: string; sourceTab: string; sourceRow: number };
type Evidence = Source & { keys: string[]; label: string; person: string; company: string; address: string; phone: string; another: string; email: string; assigned: boolean };
type Candidate = Source & { customerName: string; companyName: string; address: string; contactNumber: string; anotherNumber: string | null; email: string | null; matchedSources: Source[] };
type Existing = { source_spreadsheet: string | null; source_tab: string | null; source_row: number | null; customer_name: string | null; company_name: string | null; contact_number: string | null };
type Unresolved = { source: Source; partyName: string; reason: string; matchedSources: Source[]; available: { customerName: string; companyName: string; address: string; contactNumber: string }; missingFields: string[] };
const norm = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
const digits = (s: string) => {
  const value = s.replace(/\D/g, "");
  return value.length === 12 && value.startsWith("91") ? value.slice(2) : value;
};
const aliases: Record<string, string[]> = {
  assignee: ["assigned to", "assigned employee", "assigned sales person", "sales person", "salesperson", "salesman", "sales man", "sales name", "sales executive", "employee", "owner", "handled by"],
  party: ["party name", "party", "client name"],
  person: ["contact person", "contact name"],
  customer: ["customer name", "customer", "enquiry name"],
  company: ["company name", "company", "firm name", "firm", "business name", "organisation", "organization"],
  address: ["address", "party address", "customer address", "company address"],
  phone: ["contact phone", "contact number", "phone number", "mobile number", "mobile", "phone", "contact no", "mobile no", "enquiry contact no", "contact"],
  another: ["another number", "other phone", "alternate phone", "alternate number", "secondary phone", "other number"],
  email: ["email", "email address", "e mail"],
};
function columns(row: Cell[]) {
  const cells = row.map((v) => norm(cellText(v)));
  const cols: Record<string, number> = {};
  for (const [field, names] of Object.entries(aliases)) {
    const hits = cells.flatMap((h, i) => names.some((name) => norm(name) === h) ? [i] : []);
    if (hits.length === 1) cols[field] = hits[0];
  }
  return cols;
}
function assignedToSonia(value: string) {
  return /^(?:assigned\s+to\s+)?sonia(?:\s+[a-z]+)*$/i.test(value.trim());
}
function source(e: Source): Source {
  return { sourceSpreadsheet: e.sourceSpreadsheet, sourceTab: e.sourceTab, sourceRow: e.sourceRow };
}
export function parseCustomerTab(sourceSpreadsheet: string, sourceTab: string, rows: Cell[][]) {
  const result: { sourceSpreadsheet: string; sourceTab: string; scanned: number; eligible: number; skipped: Record<string, number>; records: Candidate[]; evidence: Evidence[]; unresolved: Unresolved[] } =
    { sourceSpreadsheet, sourceTab, scanned: 0, eligible: 0, skipped: {}, records: [], evidence: [], unresolved: [] };
  const headerIndex = rows.findIndex((row) => {
    const cols = columns(row);
    return (cols.party !== undefined || cols.customer !== undefined) && Object.keys(cols).length >= 2;
  });
  if (headerIndex < 0 && sourceSpreadsheet === env.MITTAL_SPREADSHEET_ID && sourceTab.trim().toUpperCase() === "PENDING ORDER" &&
      norm(cellText(rows[0]?.[1] ?? null)) === "salesman" && rows[0]?.length && rows[0].length >= 4) {
    // This legacy worksheet has party names in column D but an incorrect date header there.
    // Scope the fallback to the known Mittal tab; never infer columns on unrelated worksheets.
    const header = [...rows[0]];
    header[3] = "Party Name";
    return parseCustomerTab(sourceSpreadsheet, sourceTab, [header, ...rows.slice(1)]);
  }
  if (headerIndex < 0) { result.skipped.missing_or_ambiguous_name_headers = 1; return result; }
  const cols = columns(rows[headerIndex]);
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row?.some((v) => cellText(v))) continue;
    result.scanned++;
    const get = (field: string) => cols[field] === undefined ? "" : cellText(row[cols[field]] ?? null).trim();
    const party = get("party"), customer = get("customer"), person = get("person"), company = get("company");
    const assigned = cols.assignee !== undefined && assignedToSonia(get("assignee"));
    const keys = [...new Set([party, customer, company].map(norm).filter(Boolean))];
    if (!keys.length) {
      result.skipped.missing_name = (result.skipped.missing_name ?? 0) + 1;
      if (assigned) result.unresolved.push({ source: { sourceSpreadsheet, sourceTab, sourceRow: i + 1 }, partyName: "", reason: "missing_name", matchedSources: [], available: { customerName: "", companyName: "", address: "", contactNumber: "" }, missingFields: ["customerName", "companyName", "address", "contactNumber"] });
      continue;
    }
    if (!assigned) result.skipped.not_assigned_to_sonia = (result.skipped.not_assigned_to_sonia ?? 0) + 1;
    result.evidence.push({ sourceSpreadsheet, sourceTab, sourceRow: i + 1, keys, label: party || customer || company, assigned,
      person: person || (company || (party && norm(party) !== norm(customer)) ? customer : ""), company: company || (person ? party : ""), address: get("address"),
      phone: get("phone"), another: get("another"), email: get("email") });
  }
  return result;
}
export function resolveCustomerTabs(tabs: ReturnType<typeof parseCustomerTab>[]) {
  const evidence = tabs.flatMap((tab) => tab.evidence);
  const index = new Map<string, Evidence[]>();
  for (const row of evidence) for (const key of row.keys) index.set(key, [...(index.get(key) ?? []), row]);
  for (const tab of tabs) for (const anchor of tab.evidence.filter((row) => row.assigned)) {
    const matches = [...new Set(anchor.keys.flatMap((key) => index.get(key) ?? []))];
    // A shared name is not an identity when its phones, companies or postal addresses disagree.
    const field = (values: string[], normalize: (s: string) => string = norm) => {
      const distinct = new Set(values.filter(Boolean).map(normalize));
      return distinct.size > 1 ? null : values.find(Boolean) ?? "";
    };
    const phones = matches.map((row) => row.phone).filter(Boolean);
    const phone = field(phones, digits);
    const company = field(matches.map((row) => row.company));
    const person = field(matches.map((row) => row.person).filter((value) => !company || norm(value) !== norm(company)));
    const address = field(matches.map((row) => row.address), (s) => s.trim().toLowerCase().replace(/\s+/g, " "));
    const email = field(matches.map((row) => row.email));
    const another = field(matches.map((row) => row.another), digits);
    let reason = phone === null || company === null || person === null || address === null || email === null || another === null ? "ambiguous_match" : "";
    const input = { customerName: person ?? "", companyName: company ?? "", address: address ?? "", contactNumber: phone ?? "", anotherNumber: another || null, email: email || null };
    if (!reason && !importCustomerSchema.safeParse(input).success) reason = "incomplete_or_invalid_customer";
    if (reason) {
      tab.skipped[reason] = (tab.skipped[reason] ?? 0) + 1;
      const available = { customerName: input.customerName, companyName: input.companyName, address: input.address, contactNumber: input.contactNumber };
      tab.unresolved.push({ source: source(anchor), partyName: anchor.label, reason,
        matchedSources: matches.filter((row) => row !== anchor).map(source), available,
        missingFields: Object.entries(available).filter(([, value]) => !value).map(([key]) => key) });
      continue;
    }
    tab.records.push({ ...source(anchor), ...input, matchedSources: matches.filter((row) => row !== anchor).map(source) });
    tab.eligible++;
  }
}
function duplicate(c: Candidate, existing: Existing[]) {
  return existing.some((e) => (e.source_spreadsheet === c.sourceSpreadsheet && e.source_tab === c.sourceTab && e.source_row === c.sourceRow) ||
    (e.contact_number !== null && digits(e.contact_number) === digits(c.contactNumber) &&
      ((e.company_name !== null && norm(e.company_name) === norm(c.companyName)) || (e.customer_name !== null && norm(e.customer_name) === norm(c.customerName)))));
}
const sources = () => [{ name: "Mittal", id: env.MITTAL_SPREADSHEET_ID }, { name: "Industrial", id: env.INDUSTRIAL_SPREADSHEET_ID }];
async function collect() {
  const tabs: ReturnType<typeof parseCustomerTab>[] = [];
  try {
    for (const source of sources()) {
      const listed = await listTabs(source.id);
      for (const tab of listed) tabs.push(parseCustomerTab(source.id, tab.name, await readTab(source.id, tab.name, true)));
    }
  } catch {
    throw new AppError("Could not read all configured spreadsheet tabs; no customers were imported", 502);
  }
  resolveCustomerTabs(tabs);
  return tabs;
}
async function existingCustomers(client: PoolClient) {
  return (await client.query<Existing>("SELECT source_spreadsheet, source_tab, source_row, customer_name, company_name, contact_number FROM crm_customers")).rows;
}
function summary(tabs: ReturnType<typeof parseCustomerTab>[], importable: number, duplicates: number) {
  const anchors = tabs.flatMap((tab) => tab.evidence.filter((row) => row.assigned));
  return { scanned: tabs.reduce((n, t) => n + t.scanned, 0), assigned: anchors.length,
    uniqueAssigned: new Set(anchors.flatMap((row) => row.keys.slice(0, 1))).size,
    eligible: tabs.reduce((n, t) => n + t.eligible, 0), importable, duplicates,
    unresolved: tabs.reduce((n, t) => n + t.unresolved.length, 0) };
}
function publicTab(tab: ReturnType<typeof parseCustomerTab>, importable: number) {
  const { evidence: _evidence, records: _records, ...rest } = tab;
  return { ...rest, importable };
}
export async function previewCustomerImport() {
  const tabs = await collect();
  const client = await pool.connect();
  try {
    const existing = await existingCustomers(client);
    const records: Candidate[] = [];
    let duplicates = 0;
    for (const tab of tabs) for (const candidate of tab.records) {
      if (duplicate(candidate, existing) || duplicate(candidate, records.map((r) => ({ source_spreadsheet: r.sourceSpreadsheet, source_tab: r.sourceTab, source_row: r.sourceRow, customer_name: r.customerName, company_name: r.companyName, contact_number: r.contactNumber })))) {
        tab.skipped.duplicate = (tab.skipped.duplicate ?? 0) + 1;
        duplicates++;
      } else records.push(candidate);
    }
    return { summary: summary(tabs, records.length, duplicates), tabs: tabs.map((tab) => publicTab(tab, records.filter((r) => r.sourceSpreadsheet === tab.sourceSpreadsheet && r.sourceTab === tab.sourceTab).length)), records };
  } finally { client.release(); }
}
export async function importSoniaCustomers() {
  const tabs = await collect();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(17299041)");
    const existing = await existingCustomers(client);
    let imported = 0, duplicateCount = 0;
    for (const tab of tabs) for (const record of tab.records) {
      if (duplicate(record, existing)) { duplicateCount++; continue; }
      await client.query("INSERT INTO crm_customers (customer_name, company_name, address, contact_number, another_number, email, source_spreadsheet, source_tab, source_row, customer_type) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NULL)",
        [record.customerName, record.companyName, record.address, record.contactNumber, record.anotherNumber, record.email, record.sourceSpreadsheet, record.sourceTab, record.sourceRow]);
      existing.push({ customer_name: record.customerName, company_name: record.companyName, contact_number: record.contactNumber, source_spreadsheet: record.sourceSpreadsheet, source_tab: record.sourceTab, source_row: record.sourceRow });
      imported++;
    }
    await client.query("COMMIT");
    return { imported, duplicates: duplicateCount, summary: summary(tabs, imported, duplicateCount), tabs: tabs.map((tab) => publicTab(tab, tab.records.length)) };
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}
