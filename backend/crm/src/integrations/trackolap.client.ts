import { env, trackolapConfigured } from "../config/env.js";
import { logger } from "../config/logger.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";

/**
 * Minimal Trackolap API client (employees, tasks, GPS history).
 * Port of callTrackolapAPI / fetchAllPages / getEmployeeList /
 * getTaskListForRange / getGPSHistoryBatch from the Apps Script project.
 */

const MAX_PAGES = 50;
const REQUEST_TIMEOUT_MS = 30_000;
const GPS_CONCURRENCY = 5;

export type TrackolapEmployee = {
  id: string;
  identifier: string;
  name: string;
  phone: string;
  email: string;
  type: string;
  designation: string;
};

export type TrackolapTask = {
  title?: string;
  status?: string;
  started?: number;
  created?: number;
  completed?: number;
  employeeIden?: string | number;
  assignedTo?: string;
  customerName?: string;
  customerIden?: string;
  customerMobile?: string;
  accuracy?: string | number;
  priority?: string;
  completeGeo?: { lat?: number; lng?: number; address?: string };
  formDetails?: Record<string, unknown>;
};

export type GpsPoint = { lat: number; lng: number; timestamp: number };

type ApiResponse = {
  s?: boolean;
  data?: unknown;
  total?: number;
  count?: number;
  hasMore?: boolean;
  has_more?: boolean;
  hm?: boolean;
};

function assertConfigured() {
  if (!trackolapConfigured) {
    throw new MisError(
      "Trackolap is not configured. Set TRACKOLAP_API_KEY and TRACKOLAP_CID in the backend .env",
      503,
    );
  }
}

/** Trackolap ids sometimes come zero-padded ("0012") — normalise to "12" */
export function cleanIden(val: unknown): string {
  if (val === undefined || val === null) return "";
  const s = String(val).trim();
  return /^\d+$/.test(s) ? String(parseInt(s, 10)) : s;
}

async function call(
  endpoint: string,
  params: Record<string, string> = {},
  cid = env.TRACKOLAP_CID,
): Promise<ApiResponse> {
  assertConfigured();
  const qs = new URLSearchParams(params).toString();
  const url = env.TRACKOLAP_BASE_URL + endpoint + (qs ? `?${qs}` : "");

  try {
    const res = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        platform: "API",
        "tlp-cid": cid,
        "tlp-t": Date.now().toString(),
        "api-key": env.TRACKOLAP_API_KEY,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const body = await res.text();
    if (!res.ok) {
      logger.warn(`Trackolap ${endpoint} -> HTTP ${res.status}: ${body.slice(0, 300)}`);
      return { s: false };
    }
    return JSON.parse(body) as ApiResponse;
  } catch (err) {
    logger.warn(`Trackolap ${endpoint} failed: ${(err as Error).message}`);
    return { s: false };
  }
}

function extractList(res: ApiResponse): unknown[] {
  const d = res.data as Record<string, unknown> | unknown[] | undefined;
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") {
    for (const k of ["list", "tasks", "assets"]) {
      const v = (d as Record<string, unknown>)[k];
      if (Array.isArray(v)) return v;
    }
  }
  return [];
}

async function fetchAllPages<T>(
  endpoint: string,
  baseParams: Record<string, string>,
  cid?: string,
): Promise<T[]> {
  const all: T[] = [];
  let emptyStreak = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await call(endpoint, { ...baseParams, pn: String(page) }, cid);
    if (!res.s) {
      if (page === 0) throw new MisError(`Trackolap ${endpoint} request failed`, 502);
      break;
    }
    const items = extractList(res) as T[];
    if (items.length) {
      all.push(...items);
      emptyStreak = 0;
    } else if (++emptyStreak >= 2) {
      break;
    }
    // NB: `count` is the size of this page, not a total — never stop on it
    if (res.total !== undefined && all.length >= res.total) break;
    if (res.hasMore === false || res.has_more === false || res.hm === false) break;
  }
  return all;
}

export async function getEmployees(): Promise<TrackolapEmployee[]> {
  const cid = env.TRACKOLAP_CID_EMPLOYEE || env.TRACKOLAP_CID;
  let raw: Record<string, unknown>[] = [];

  const first = await call("/asset/list", {}, cid);
  if (first.s && Array.isArray(first.data)) {
    raw = first.data as Record<string, unknown>[];
  } else {
    raw = await fetchAllPages<Record<string, unknown>>(
      "/asset/list",
      { asset_ids: "", pt: "100", q: "" },
      cid,
    );
  }

  return raw
    .filter((e) => e.type !== "Admin")
    .map((e) => ({
      id: String(e.id ?? ""),
      identifier: cleanIden(e.empId),
      name: String(e.name ?? "").trim(),
      phone: String(e.mobile ?? ""),
      email: String(e.email ?? ""),
      type: String(e.type ?? ""),
      designation: String(e.designation ?? ""),
    }))
    .filter((e) => e.name);
}

const TASK_PAGE_SIZE = 100; // Trackolap never returns more than 100 per page
const TASK_MAX_PAGES = 400; // ~40,000 tasks
const TASK_ORDER_SLACK_MS = 3 * 24 * 3600 * 1000; // pages are only roughly newest-first

const taskTime = (t: TrackolapTask) => t.started || t.created || 0;

/**
 * Tasks whose start time falls inside [fromEpoch, toEpoch].
 *
 * Trackolap ignores the date filters and returns ALL tasks, roughly newest
 * first, 100 per page; `count` is the size of the page (not a total) and
 * `hm` (has more) is false on the last page. So we page from the newest and
 * stop once a whole page is older than the range (or hm is false).
 */
export async function getTasks(fromEpoch: number, toEpoch: number, fromDay: string, toDay: string) {
  const params = {
    start_time: String(fromEpoch),
    end_time: String(toEpoch),
    from: fromDay,
    to: toDay,
    showForm: "true",
    pt: String(TASK_PAGE_SIZE),
  };
  const out: TrackolapTask[] = [];
  const seen = new Set<string>();

  for (let page = 0; page < TASK_MAX_PAGES; page++) {
    const res = await call("/task/list", { ...params, pn: String(page) });
    if (!res.s) throw new MisError(`Trackolap /task/list failed on page ${page}`, 502);

    const items = extractList(res) as TrackolapTask[];
    let newestOnPage = 0;
    for (const t of items) {
      const ts = taskTime(t);
      newestOnPage = Math.max(newestOnPage, ts);
      if (ts < fromEpoch || ts > toEpoch) continue;
      const key = t.title || `${ts}|${t.employeeIden}|${t.customerName}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(t);
    }

    if (!items.length || res.hm === false) break;
    if (newestOnPage && newestOnPage < fromEpoch - TASK_ORDER_SLACK_MS) break; // past the range
  }
  return out;
}

/** One raw /task/list page (newest first, 100 per page); `more` = hm flag */
export async function getTaskPage(page: number): Promise<{ items: TrackolapTask[]; more: boolean }> {
  const res = await call("/task/list", { showForm: "true", pt: String(TASK_PAGE_SIZE), pn: String(page) });
  if (!res.s) throw new MisError(`Trackolap /task/list failed on page ${page}`, 502);
  return { items: extractList(res) as TrackolapTask[], more: res.hm !== false };
}

export type TrackolapCustomer = {
  name: string;
  iden: string;
  mobile: string;
  owner: string;
  createdOn: number;
  active: boolean;
};

const CUSTOMER_MAX_PAGES = 200;

/** Every customer (pages of 100 until a page brings nothing new or hm=false) */
export async function getCustomers(): Promise<TrackolapCustomer[]> {
  const out: TrackolapCustomer[] = [];
  const seen = new Set<string>();
  for (let page = 0; page < CUSTOMER_MAX_PAGES; page++) {
    const res = await call("/customer/list", { pt: "100", pn: String(page) });
    if (!res.s) {
      if (page === 0) throw new MisError("Trackolap /customer/list request failed", 502);
      break;
    }
    const items = extractList(res) as Record<string, unknown>[];
    let added = 0;
    for (const c of items) {
      const id = String(c.id ?? c.iden ?? c.name ?? "");
      const name = String(c.name ?? "").trim();
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      added++;
      const owner = c.owner as { name?: string } | undefined;
      out.push({
        name,
        iden: cleanIden(c.iden),
        mobile: String(c.mobile ?? ""),
        owner: String(owner?.name ?? "").replace(/\(.*?\)/g, "").trim(),
        createdOn: Number(c.createdOn) || 0,
        active: !c.status || String(c.status).toUpperCase() === "ACTIVE",
      });
    }
    if (!added || res.hm === false) break;
  }
  return out;
}

async function getGpsHistory(assetId: string, from: number, to: number): Promise<GpsPoint[]> {
  const res = await call("/asset/history", {
    start_time: String(from),
    end_time: String(to),
    asset_id: assetId,
  });
  if (!res.s || !res.data) return [];

  let raw: unknown = res.data;
  if (!Array.isArray(raw)) {
    const hist = (raw as { history?: unknown }).history;
    raw = Array.isArray(hist) ? hist : [raw];
  }

  return (raw as Record<string, unknown>[])
    .map((p) => ({
      lat: parseFloat(String(p.lat)),
      lng: parseFloat(String(p.lng)),
      timestamp: Number(p.time) || 0,
    }))
    .filter((p) => !Number.isNaN(p.lat) && !Number.isNaN(p.lng))
    .sort((a, b) => a.timestamp - b.timestamp);
}

/** GPS trails for many assets, a few requests at a time */
export async function getGpsHistoryBatch(assetIds: string[], from: number, to: number) {
  const out: Record<string, GpsPoint[]> = {};
  const queue = [...new Set(assetIds.filter(Boolean))];

  async function worker() {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      out[id] = await getGpsHistory(id, from, to);
    }
  }
  await Promise.all(Array.from({ length: GPS_CONCURRENCY }, worker));
  return out;
}
