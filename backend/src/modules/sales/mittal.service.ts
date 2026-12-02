import { env } from "../../config/env.js";
import { today } from "../mis/mis.dates.js";
import { MisError } from "../mis/mis.errors.js";
import { cellText, cellToDay, listTabs, parseAmount, readTab, type Cell } from "./google-sheets.client.js";

/**
 * Port of MittalSales.gs (read-only). Same column aliases, payment rules and
 * KPIs, with these fixes:
 *  - dates are plain calendar days (no timezone shift from the cache)
 *  - "Today's dispatch" = orders whose dispatch date is today (was: orders
 *    placed today)
 *  - each field claims its own column (exact match beats "contains")
 */

const CACHE_MS = 2 * 60 * 1000;
const PREFERRED = ["sonia", "manish"]; // shown first in the employee summary

const COL_MAP: Record<string, string[]> = {
  date: ["DATE"],
  employee: ["SALES MAN", "SALESMAN", "SALES PERSON", "EMPLOYEE", "EMPLOYEE NAME", "SALES NAME"],
  customer: ["CUSTOMER", "CUSTOMER NAME", "PARTY NAME", "PARTY", "CLIENT"],
  description: ["DESCRIPTION", "PRODUCT", "ITEM", "PARTICULARS"],
  customer_type: ["OLD/NEW", "CUSTOMER TYPE", "TYPE"],
  payment_terms: ["PAYMENT TERMS", "PAYMENT TERM", "TERMS"],
  dispatch_date: ["DISPATCH DATE", "SHIPPING DATE", "DELIVERY DATE"],
  dispatch_status: ["DISPATCH STATUS"],
  order_value: ["ORDER VALUE", "TOTAL ORDER VALUE", "TOTAL AMOUNT", "AMOUNT", "VALUE"],
  previous_pending: [
    "PREVIOUS PENDING PAYMENT", "PREVIOUS PENDING", "PENDING PAYMENT", "PREVIOUS PAYMENT", "PREVIOUS PENDING AMOUNT",
  ],
  payment_received: ["PAYMENT RECEIVED AT THE TIME OF DELIVERY", "PAYMENT RECEIVED", "AMOUNT RECEIVED"],
  outstanding: ["OUTSTANDING"],
  approval: ["APPROVAL"],
  remarks: ["REMARKS", "REMARK"],
  current_status: ["CURRENT STATUS"],
};
type Field = keyof typeof COL_MAP;
const FIELD_ORDER = Object.keys(COL_MAP) as Field[];

const norm = (h: Cell) => cellText(h).toUpperCase().replace(/\s+/g, " ");

/**
 * Assign each field a column. All (field, column) candidates are scored —
 * exact header match beats "header contains alias", longer aliases beat
 * shorter — and taken best-first, each field and column used once. So
 * "CUSTOMER TYPE" goes to customer_type (exact) before the customer field
 * could grab it via "contains CUSTOMER".
 */
export function buildColMap(headers: Cell[]) {
  const H = headers.map(norm);
  const candidates: { f: Field; j: number; score: number; order: number }[] = [];
  FIELD_ORDER.forEach((f, order) => {
    for (const alias of COL_MAP[f]) {
      H.forEach((h, j) => {
        if (!h) return;
        const score = h === alias ? 100000 + alias.length : h.includes(alias) ? 50000 + alias.length : -1;
        if (score > 0) candidates.push({ f, j, score, order });
      });
    }
  });
  candidates.sort((a, b) => b.score - a.score || a.order - b.order || a.j - b.j);

  const cm = Object.fromEntries(FIELD_ORDER.map((f) => [f, -1])) as Record<Field, number>;
  const usedCols = new Set<number>();
  for (const c of candidates) {
    if (cm[c.f] >= 0 || usedCols.has(c.j)) continue;
    cm[c.f] = c.j;
    usedCols.add(c.j);
  }
  return cm;
}

/** Previous-pending note says it was paid (guards "not received", "pending", …) */
function isPaidNote(v: Cell) {
  const s = cellText(v);
  if (!s) return false;
  if (/not\s*(received|recvd|paid|credited)|unpaid|pending|outstanding|due|balance|to\s*pay|advance\s*pending/i.test(s)) return false;
  return /received|recvd|paid|credited|cleared|done|adjusted|settled|collected/i.test(s);
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (mk: string) => `${MONTHS[Number(mk.slice(5, 7)) - 1]} ${mk.slice(0, 4)}`;

export type MittalOrder = {
  dateISO: string;
  employee: string;
  customer: string;
  description: string;
  customerType: string;
  paymentTerms: string;
  dispatchDate: string;
  dispatchStatus: string;
  orderValue: number;
  previousPending: string;
  previousPendingAmount: number;
  previousPendingPaid: boolean;
  paymentReceived: number;
  outstanding: number | null;
  approval: string;
  remarks: string;
  currentStatus: string;
};

type Raw = { headers: Cell[]; rows: Cell[][]; cm: Record<Field, number> };
let cache: { at: number; value: Raw } | null = null;
let inflight: Promise<Raw> | null = null;

export async function readMittal(force = false): Promise<Raw> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  inflight ??= (async () => {
    try {
      const values = await readTab(env.MITTAL_SPREADSHEET_ID, env.MITTAL_SHEET_NAME);
      const headers = values[0] ?? [];
      const rows = values.slice(1).filter((r) => r.some((c) => cellText(c) !== ""));
      const value = { headers, rows, cm: buildColMap(headers) };
      cache = { at: Date.now(), value };
      return value;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

function toOrder(r: Cell[], cm: Record<Field, number>): MittalOrder {
  const g = (f: Field): Cell => (cm[f] >= 0 ? (r[cm[f]] ?? null) : null);
  const orderValue = parseAmount(g("order_value"));
  const prevAmt = parseAmount(g("previous_pending"));
  const prevPaid = isPaidNote(g("previous_pending"));
  const payParsed = parseAmount(g("payment_received"));
  // Same rule as the Apps Script: a previous-pending amount marked paid counts as received
  let paymentReceived = payParsed + (prevPaid ? prevAmt : 0);
  if (payParsed <= 0 && isPaidNote(g("payment_received")) && prevPaid && prevAmt > 0) paymentReceived = prevAmt;

  return {
    dateISO: cellToDay(g("date")) ?? "",
    employee: cellText(g("employee")) || "Unknown",
    customer: cellText(g("customer")),
    description: cellText(g("description")),
    customerType: cellText(g("customer_type")),
    paymentTerms: cellText(g("payment_terms")),
    dispatchDate: cellToDay(g("dispatch_date")) ?? cellText(g("dispatch_date")),
    dispatchStatus: cellText(g("dispatch_status")),
    orderValue: round2(orderValue),
    previousPending: cellText(g("previous_pending")),
    previousPendingAmount: round2(prevAmt),
    previousPendingPaid: prevPaid,
    paymentReceived: round2(paymentReceived),
    outstanding: cm.outstanding < 0 || cellText(g("outstanding")) === "" ? null : round2(parseAmount(g("outstanding"))),
    approval: cellText(g("approval")),
    remarks: cellText(g("remarks")),
    currentStatus: cellText(g("current_status")),
  };
}

export async function getMittalOrders(force = false) {
  const raw = await readMittal(force);
  return raw.rows.map((r) => toOrder(r, raw.cm));
}

export async function getMittalTabs() {
  const tabs = await listTabs(env.MITTAL_SPREADSHEET_ID);
  return { activeTab: env.MITTAL_SHEET_NAME, tabs: tabs.map(({ name }) => name) };
}

const tabCache = new Map<string, { at: number; value: Awaited<ReturnType<typeof loadMittalTab>> }>();
async function loadMittalTab(name: string) {
  const values = await readTab(env.MITTAL_SPREADSHEET_ID, name, true);
  const width = values.reduce((max, row) => Math.max(max, row.length), 0);
  const headers = Array.from({ length: width }, (_, i) => cellText(values[0]?.[i] ?? null) || `Column ${i + 1}`);
  const rows = values.slice(1).filter((row) => row.some((cell) => cellText(cell) !== ""))
    .map((row) => Array.from({ length: width }, (_, i) => cellText(row[i] ?? null)));
  return { tabName: name, headers, rows, rowCount: rows.length, lastUpdated: new Date().toISOString() };
}

/** Read a tab selected from Google's live tab list; never trust arbitrary tab names. */
export async function getMittalTab(name: string, force = false) {
  const { tabs } = await getMittalTabs();
  if (!tabs.includes(name)) throw new MisError("Sheet tab not found", 404);
  const cached = tabCache.get(name);
  if (!force && cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  const value = await loadMittalTab(name);
  tabCache.set(name, { at: Date.now(), value });
  return value;
}

const prefRank = (name: string) => {
  const n = name.trim().toLowerCase();
  const i = PREFERRED.findIndex((p) => n === p || n.startsWith(`${p} `));
  return i;
};

export async function getMittalDashboard(force = false) {
  const orders = await getMittalOrders(force);
  const t = today();

  const empMap = new Map<
    string,
    { totalOrders: number; todaysOrders: number; totalOrderValue: number; outstandingAmount: number; paymentReceived: number; dispatchCount: number; approvalStatus: string; monthly: Record<string, number> }
  >();
  const monthMap: Record<string, number> = {};
  const customers = new Set<string>();
  const statusCounts: Record<string, number> = {};
  let totalVal = 0;
  let totalOut = 0;
  let totalPay = 0;
  let cwVal = 0;
  let todaysDispatch = 0;
  let todaysOrders = 0;

  for (const o of orders) {
    totalVal += o.orderValue;
    totalOut += o.outstanding ?? 0;
    totalPay += o.paymentReceived;
    if (o.customer) {
      cwVal += o.orderValue;
      customers.add(o.customer);
    }
    if (o.dispatchDate === t) todaysDispatch++;
    if (o.dateISO === t) todaysOrders++;
    const status = o.dispatchStatus || "Unknown";
    statusCounts[status] = (statusCounts[status] || 0) + 1;

    let e = empMap.get(o.employee);
    if (!e) {
      e = { totalOrders: 0, todaysOrders: 0, totalOrderValue: 0, outstandingAmount: 0, paymentReceived: 0, dispatchCount: 0, approvalStatus: "N/A", monthly: {} };
      empMap.set(o.employee, e);
    }
    e.totalOrders++;
    e.totalOrderValue += o.orderValue;
    e.outstandingAmount += o.outstanding ?? 0;
    e.paymentReceived += o.paymentReceived;
    if (o.dateISO === t) e.todaysOrders++;
    if (/^(dispatched|shipped|delivered)$/i.test(o.dispatchStatus)) e.dispatchCount++;
    const a = o.approval.toLowerCase();
    if (a === "approved" || a === "yes") {
      if (e.approvalStatus === "N/A") e.approvalStatus = "Approved";
    } else if (a === "pending" || a === "awaiting") e.approvalStatus = "Pending";
    else if (a === "rejected" || a === "no") e.approvalStatus = "Rejected";
    if (o.dateISO) {
      const mk = o.dateISO.slice(0, 7);
      e.monthly[mk] = (e.monthly[mk] || 0) + o.orderValue;
      monthMap[mk] = (monthMap[mk] || 0) + o.orderValue;
    }
  }

  const months = Object.keys(monthMap)
    .sort()
    .reverse()
    .map((k) => ({ key: k, label: monthLabel(k), value: round2(monthMap[k]) }));

  const employees = [...empMap.entries()]
    .map(([name, e]) => ({
      employeeName: name,
      ...e,
      totalOrderValue: round2(e.totalOrderValue),
      outstandingAmount: round2(e.outstandingAmount),
      paymentReceived: round2(e.paymentReceived),
      monthly: Object.fromEntries(Object.entries(e.monthly).map(([k, v]) => [k, round2(v)])),
      rank: prefRank(name),
    }))
    .sort((a, b) => {
      if (a.rank >= 0 && b.rank >= 0 && a.rank !== b.rank) return a.rank - b.rank;
      if (a.rank >= 0 && b.rank < 0) return -1;
      if (b.rank >= 0 && a.rank < 0) return 1;
      return b.totalOrderValue - a.totalOrderValue;
    })
    .map(({ rank: _r, ...e }) => e);

  orders.sort((a, b) => {
    if (a.dateISO && b.dateISO) return a.dateISO < b.dateISO ? 1 : a.dateISO > b.dateISO ? -1 : 0;
    return a.dateISO ? -1 : b.dateISO ? 1 : 0;
  });

  return {
    kpis: {
      totalOrders: orders.length,
      totalOrderValue: round2(totalVal),
      customerWiseSale: round2(cwVal),
      outstandingAmount: orders.some((o) => o.outstanding !== null) ? round2(totalOut) : null,
      paymentsReceived: round2(totalPay),
      todaysDispatch,
      todaysOrders,
      activeSalesEmployees: empMap.size,
    },
    months,
    employees,
    customers: [...customers].sort((a, b) => a.localeCompare(b)),
    dispatchStatuses: Object.entries(statusCounts)
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count),
    orders,
    today: t,
    lastUpdated: new Date().toISOString(),
  };
}
