import { logger } from "../../../config/logger.js";
import { addDays, dayStart, today } from "../../../shared/dates.js";
import { cleanIden, getCustomers, getTaskPage, type TrackolapCustomer, type TrackolapTask } from "../../../integrations/trackolap.client.js";

/**
 * In-memory history of Trackolap tasks + customers, shared by Customer Visits
 * and Sales Performance (port of the CustomerVisits.gs cache, minus its
 * problems):
 *  - no global script lock: concurrent callers share one in-flight fetch
 *  - the first load reads up to 8 pages at a time; later refreshes only
 *    re-read the last few days (older tasks rarely change)
 *  - records older than the window are dropped, so memory stays bounded
 */

export const HISTORY_DAYS = 365;
const PARALLEL = 8;
const MAX_PAGES = 400;
const REFRESH_MS = 10 * 60 * 1000;
const RECENT_DAYS = 3;
const CUSTOMER_REFRESH_MS = 30 * 60 * 1000;
const ORDER_SLACK_MS = 3 * 24 * 3600 * 1000;

export type TaskRecord = {
  ts: number;
  end: number;
  done: boolean;
  customerName: string;
  customerIden: string;
  customerMobile: string;
  employee: string;
  employeeIden: string;
  type: string;
  remarks: string;
  id: string;
};

const toRecord = (t: TrackolapTask): TaskRecord => {
  const ts = t.started || t.created || 0;
  const form = (t.formDetails ?? {}) as Record<string, unknown>;
  return {
    ts,
    end: t.completed || 0,
    done: t.status === "Completed",
    customerName: String(t.customerName ?? "").trim(),
    customerIden: cleanIden(t.customerIden),
    customerMobile: String(t.customerMobile ?? ""),
    employee: String(t.assignedTo ?? ""),
    employeeIden: cleanIden(t.employeeIden),
    type: ([] as unknown[]).concat(form.Type ?? []).join(", "),
    remarks: String(form.Remarks ?? "").slice(0, 200),
    id: t.title || `${ts}|${t.employeeIden}|${t.customerName}|${t.completed ?? ""}`,
  };
};

/** Pages from the newest until a page batch is entirely older than `fromEpoch` */
async function fetchSince(fromEpoch: number): Promise<TaskRecord[]> {
  const out = new Map<string, TaskRecord>();
  for (let page = 0; page < MAX_PAGES; page += PARALLEL) {
    const batch = await Promise.all(Array.from({ length: PARALLEL }, (_, i) => getTaskPage(page + i)));
    let newest = 0;
    let more = true;
    for (const { items, more: m } of batch) {
      for (const t of items) {
        const r = toRecord(t);
        newest = Math.max(newest, r.ts);
        if (r.ts >= fromEpoch && !out.has(r.id)) out.set(r.id, r);
      }
      if (!items.length || !m) more = false;
    }
    if (!more || (newest && newest < fromEpoch - ORDER_SLACK_MS)) break;
  }
  return [...out.values()];
}

let tasks: { at: number; from: number; records: TaskRecord[] } | null = null;
let tasksInflight: Promise<TaskRecord[]> | null = null;

/** All tasks of the last HISTORY_DAYS days; `force` = reload everything */
export async function getTaskHistory(force = false): Promise<{ records: TaskRecord[]; loadedAt: number; fromDay: string }> {
  const fromDay = addDays(today(), -(HISTORY_DAYS - 1));
  const fromEpoch = dayStart(fromDay);
  if (!force && tasks && Date.now() - tasks.at < REFRESH_MS) return { records: tasks.records, loadedAt: tasks.at, fromDay };

  tasksInflight ??= (async () => {
    try {
      const t0 = Date.now();
      if (!force && tasks) {
        // incremental: re-read the last few days, keep the rest
        const cut = dayStart(addDays(today(), -RECENT_DAYS));
        const fresh = await fetchSince(cut);
        const kept = tasks.records.filter((r) => r.ts < cut && r.ts >= fromEpoch);
        tasks = { at: Date.now(), from: fromEpoch, records: [...kept, ...fresh] };
      } else {
        tasks = { at: Date.now(), from: fromEpoch, records: await fetchSince(fromEpoch) };
      }
      logger.info(`[tasks] ${tasks.records.length} tasks loaded in ${Math.round((Date.now() - t0) / 1000)}s`);
      return tasks.records;
    } finally {
      tasksInflight = null;
    }
  })();
  const records = await tasksInflight;
  return { records, loadedAt: tasks?.at ?? Date.now(), fromDay };
}

let customers: { at: number; list: TrackolapCustomer[] } | null = null;
let customersInflight: Promise<TrackolapCustomer[]> | null = null;

export async function getCustomerList(force = false) {
  if (!force && customers && Date.now() - customers.at < CUSTOMER_REFRESH_MS) return customers.list;
  customersInflight ??= getCustomers()
    .then((list) => {
      customers = { at: Date.now(), list };
      return list;
    })
    .finally(() => {
      customersInflight = null;
    });
  return customersInflight;
}

/** Lower-case, no brackets/punctuation: "Shree Ram Motors (Gurgaon)" -> "shreerammotors" */
export const nameKey = (s: string) =>
  String(s || "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]/g, "");

/** Last 10 digits of a phone number, or "" */
export const phoneKey = (s: string) => {
  const d = String(s || "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
};
