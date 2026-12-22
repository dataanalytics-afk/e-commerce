import { env } from "../../../../config/env.js";
import { MisError } from "../../mis/mis.errors.js";
import { cellText, cellToDay, listTabs, parseAmount, readTab, type Cell } from "../../../../integrations/google-sheets.client.js";

/**
 * Port of IndustrialAjay.gs (read-only multi-tab viewer + KPIs). Fixes:
 *  - hidden tabs are refused on the server, not only left out of the list
 *  - hidden filter columns never become filters
 *  - month names in headers are matched as whole words (MARKET VALUE is no
 *    longer skipped as "MAR"), and a QTY column is never treated as rupees
 *  - day-first dates (5/7/2026 = 5 July)
 */

const CACHE_MS = 2 * 60 * 1000;

const HIDDEN_TABS = new Set([
  "productlist", "leads", "customerlocations", "ajayworking", "customeroaster",
  "oltimoalloverparties", "dailyreport", "monthlyreport", "sheetbrain",
]);
const HIDDEN_FILTERS = new Set([
  "partyname", "conatctperson", "contactperson", "contactnumber", "product", "repetetion", "repetition",
  "location", "julyorder", "augustorder", "quantity", "nextmonth", "junereceived", "pending", "orderdate",
  "billamount", "duedate", "status-24thjune", "14thsept", "18thsept", "chequedate", "cash/bank",
  "paymentdate", "paymentrealisedinhowmanydays", "delayinpayment",
]);
const IGNORE_SALE_COLS = /NEXT MONTH|\bMONTH\b|\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|SEPT|OCT|NOV|DEC)\b|GRAND|SUMMARY/i;
const MAX_FILTER_OPTIONS = 200;

const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "");
export const isHiddenTab = (name: string) => HIDDEN_TABS.has(key(name));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (mk: string) => `${MONTHS[Number(mk.slice(5, 7)) - 1]} ${mk.slice(0, 4)}`;
const round2 = (n: number) => Math.round(n * 100) / 100;

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(k: string, force: boolean, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(k);
  if (!force && hit && Date.now() - hit.at < CACHE_MS) return hit.value as T;
  const value = await load();
  cache.set(k, { at: Date.now(), value });
  return value;
}

export async function getIndustrialTabs(force = false) {
  return cached("tabs", force, async () =>
    (await listTabs(env.INDUSTRIAL_SPREADSHEET_ID)).filter((t) => !isHiddenTab(t.name)),
  );
}

function findColumns(headers: string[]) {
  const U = headers.map((h) => h.trim().toUpperCase());
  let date = U.findIndex((h) => h === "DATE");
  if (date < 0) date = U.findIndex((h) => h.includes("DATE"));

  const custRe = /CUSTOMER|PARTY|CLIENT|ACCOUNT|SHOP|NAME/;
  const skipCust = /SALESMAN|SALES MAN|EMPLOYEE|REPRESENTATIVE|DATE|MONTH|REMARK|PRODUCT|CONTACT|TYPE|STATUS/;
  // prefer an explicit customer/party column over a generic "NAME"
  let customer = U.findIndex((h) => /CUSTOMER|PARTY|CLIENT/.test(h) && !skipCust.test(h));
  if (customer < 0) customer = U.findIndex((h) => custRe.test(h) && !skipCust.test(h));

  const isSale = (h: string) =>
    !IGNORE_SALE_COLS.test(h) &&
    !/SALESMAN|SALES MAN|SALES PERSON|PAYMENT|RECEIVED|PENDING|OUTSTANDING|DUE|BALANCE|\bQTY\b|QUANTITY|DATE|STATUS/.test(h) &&
    /\b(SALES?|ORDER VALUE|BILL AMOUNT|INVOICE AMOUNT|INVOICE VALUE|TOTAL AMOUNT|TOTAL VALUE)\b/.test(h);
  const preferred = ["TOTAL SALE", "TOTAL SALES", "SALES", "SALE", "ORDER VALUE", "BILL AMOUNT", "INVOICE AMOUNT", "INVOICE VALUE", "TOTAL AMOUNT", "TOTAL VALUE"];
  let sale = preferred.map((h) => U.indexOf(h)).find((i) => i >= 0) ?? -1;
  if (sale < 0) sale = U.findIndex(isSale);
  return { date, customer, sale };
}

export async function getIndustrialTab(tabName: string | undefined, force = false) {
  const tabs = await getIndustrialTabs(force);
  const name = tabName ?? tabs[0]?.name;
  if (!name) return { tabName: "", tabs, headers: [], rows: [], filters: {}, kpis: null, lastUpdated: new Date().toISOString() };
  if (isHiddenTab(name) || !tabs.some((t) => t.name === name)) throw new MisError("Sheet tab not found", 404);

  return cached(`tab:${name}`, force, async () => {
    // raw values for numbers/dates, formatted values for display
    const [raw, shown] = await Promise.all([
      readTab(env.INDUSTRIAL_SPREADSHEET_ID, name),
      readTab(env.INDUSTRIAL_SPREADSHEET_ID, name, true),
    ]);
    const headers = (shown[0] ?? []).map((h) => cellText(h));
    const width = headers.length;
    const pairs: { raw: Cell[]; shown: string[] }[] = [];
    for (let i = 1; i < Math.max(raw.length, shown.length); i++) {
      const s = Array.from({ length: width }, (_, c) => cellText(shown[i]?.[c] ?? null));
      if (s.some((x) => x !== "")) pairs.push({ raw: raw[i] ?? [], shown: s });
    }

    const cols = findColumns(headers);
    const dayOf = (p: { raw: Cell[] }) => (cols.date >= 0 ? cellToDay(p.raw[cols.date] ?? null) : null);

    // newest date first, undated rows last (all rows kept)
    pairs.sort((a, b) => {
      const da = dayOf(a) ?? "";
      const db = dayOf(b) ?? "";
      if (da && db) return da < db ? 1 : da > db ? -1 : 0;
      return da ? -1 : db ? 1 : 0;
    });

    // KPIs
    const customers = new Set<string>();
    let total = 0;
    let customerWise = 0;
    const months: Record<string, number> = {};
    for (const p of pairs) {
      const cust = cols.customer >= 0 ? p.shown[cols.customer] : "";
      if (cust) customers.add(cust);
      if (cols.sale < 0) continue;
      const amt = parseAmount(p.raw[cols.sale] ?? null);
      total += amt;
      if (cust) customerWise += amt;
      const d = dayOf(p);
      if (d) months[d.slice(0, 7)] = (months[d.slice(0, 7)] || 0) + amt;
    }

    // filter dropdowns: not hidden, 2–200 distinct values
    const filters: Record<string, string[]> = {};
    headers.forEach((h, i) => {
      if (!h || HIDDEN_FILTERS.has(key(h))) return;
      const vals = new Set<string>();
      for (const p of pairs) {
        if (p.shown[i]) vals.add(p.shown[i]);
        if (vals.size > MAX_FILTER_OPTIONS) return;
      }
      if (vals.size > 1) filters[String(i)] = [...vals].sort((a, b) => a.localeCompare(b));
    });

    return {
      tabName: name,
      tabs,
      headers,
      rows: pairs.map((p) => p.shown),
      filters,
      kpis: {
        totalRecords: pairs.length,
        numberCustomers: customers.size,
        customerColumn: cols.customer >= 0 ? headers[cols.customer] : "",
        salesColumn: cols.sale >= 0 ? headers[cols.sale] : "",
        totalSale: round2(total),
        customerWiseSale: round2(customerWise),
        monthlySales: Object.keys(months)
          .sort()
          .reverse()
          .map((mk) => ({ monthKey: mk, label: monthLabel(mk), amount: round2(months[mk]) })),
      },
      lastUpdated: new Date().toISOString(),
    };
  });
}
