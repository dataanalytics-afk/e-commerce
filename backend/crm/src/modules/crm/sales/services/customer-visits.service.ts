import { addDays, dayEnd, dayStart, formatTime, isValidDay, toDay, today } from "../../../../shared/dates.js";
import { MisError } from "../../mis/mis.errors.js";
import { getCustomerList, getTaskHistory, HISTORY_DAYS, nameKey } from "../task-store.js";

/**
 * Port of CustomerVisits.gs: how often each customer is visited in a period,
 * and which active customers were not visited. Fixes: customer ids are
 * compared normalised (leading zeros), and the "no visit" note states the
 * real coverage of the loaded history.
 */

const IGNORE_NAMES = new Set(["example"]);
const PERIODS = [30, 60, 90, 180, 365];

function frequency(visitDays: number, avgGap: number | null) {
  if (visitDays < 2 || avgGap === null) return "One-time";
  if (avgGap <= 1.5) return "Daily";
  if (avgGap <= 3.5) return "Every 2–3 days";
  if (avgGap <= 8) return "Weekly";
  if (avgGap <= 16) return "Fortnightly";
  if (avgGap <= 35) return "Monthly";
  return "Occasional";
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

function period(toDayStr: string, days: number) {
  const d = PERIODS.includes(days) ? days : 90;
  const from = addDays(toDayStr, -(d - 1));
  return { days: d, from, to: toDayStr, fromEpoch: dayStart(from), toEpoch: dayEnd(toDayStr) };
}

export async function getCustomerVisits(toDayStr: string, days: number, force = false, employee = "") {
  if (!isValidDay(toDayStr) || toDayStr > today()) throw new MisError("Invalid date", 400);
  const p = period(toDayStr, days);
  const [{ records, loadedAt, fromDay }, customerList] = await Promise.all([getTaskHistory(force), getCustomerList(force)]);
  const selectedEmployee = employee.trim().toLocaleLowerCase();
  const salespeople = [...new Set(records
    .filter((r) => r.done && r.ts >= p.fromEpoch && r.ts <= p.toEpoch && r.employee.trim())
    .map((r) => r.employee.trim()))].sort((a, b) => a.localeCompare(b));

  let oldest = 0;
  let newest = 0;
  for (const r of records) {
    if (!r.ts) continue;
    if (!oldest || r.ts < oldest) oldest = r.ts;
    if (r.ts > newest) newest = r.ts;
  }

  type Acc = { key: string; names: Map<string, number>; mobile: string; days: Set<string>; emp: Map<string, number>; count: number };
  const map = new Map<string, Acc>();
  const lastByName = new Map<string, number>();
  const lastByIden = new Map<string, number>();

  for (const r of records) {
    if (!r.done || !r.ts || r.ts > p.toEpoch) continue;
    const key = nameKey(r.customerName);
    if (!key || IGNORE_NAMES.has(key)) continue;
    if (r.ts > (lastByName.get(key) ?? 0)) lastByName.set(key, r.ts);
    if (r.customerIden && r.ts > (lastByIden.get(r.customerIden) ?? 0)) lastByIden.set(r.customerIden, r.ts);
    if (selectedEmployee && r.employee.trim().toLocaleLowerCase() !== selectedEmployee) continue;
    if (r.ts < p.fromEpoch) continue;

    let c = map.get(key);
    if (!c) {
      c = { key, names: new Map(), mobile: "", days: new Set(), emp: new Map(), count: 0 };
      map.set(key, c);
    }
    c.names.set(r.customerName, (c.names.get(r.customerName) ?? 0) + 1);
    if (!c.mobile && r.customerMobile) c.mobile = r.customerMobile;
    c.days.add(toDay(r.ts));
    c.count++;
    if (r.employee) c.emp.set(r.employee, (c.emp.get(r.employee) ?? 0) + 1);
  }

  const customers = [...map.values()]
    .map((c) => {
      const name = [...c.names.entries()].sort((a, b) => b[1] - a[1])[0][0];
      const dayList = [...c.days].sort();
      const gaps = dayList.slice(1).map((d, i) => daysBetween(dayList[i], d));
      const avgGap = gaps.length ? Math.round((gaps.reduce((a, b) => a + b, 0) / gaps.length) * 10) / 10 : null;
      const last = dayList[dayList.length - 1];
      return {
        key: c.key,
        name,
        mobile: c.mobile,
        visits: c.count,
        activeDays: dayList.length,
        firstVisit: dayList[0],
        lastVisit: last,
        daysSinceLast: daysBetween(last, p.to),
        avgGapDays: avgGap,
        frequency: frequency(dayList.length, avgGap),
        employees: [...c.emp.entries()].map(([n, v]) => ({ name: n, visits: v })).sort((a, b) => b.visits - a.visits),
      };
    })
    .sort((a, b) => b.visits - a.visits || (a.lastVisit < b.lastVisit ? 1 : -1));

  let activeCount = 0;
  const notVisited = customerList
    .filter((c) => c.active)
    .flatMap((c) => {
      const key = nameKey(c.name);
      if (!key || IGNORE_NAMES.has(key)) return [];
      activeCount++;
      const last = Math.max(lastByName.get(key) ?? 0, c.iden ? (lastByIden.get(c.iden) ?? 0) : 0);
      if (last >= p.fromEpoch) return [];
      const lastDay = last ? toDay(last) : "";
      return [
        {
          name: c.name,
          mobile: c.mobile,
          owner: c.owner,
          created: c.createdOn ? toDay(c.createdOn) : "",
          lastVisit: lastDay,
          daysSinceLast: lastDay ? daysBetween(lastDay, p.to) : null,
        },
      ];
    })
    .sort((a, b) => (b.daysSinceLast ?? 1e9) - (a.daysSinceLast ?? 1e9) || a.name.localeCompare(b.name));

  const total = customers.reduce((s, c) => s + c.visits, 0);
  return {
    from: p.from,
    to: p.to,
    days: p.days,
    totalVisits: total,
    totalCustomers: customers.length,
    repeatCustomers: customers.filter((c) => c.visits > 1).length,
    avgVisitsPerCustomer: customers.length ? Math.round((total / customers.length) * 100) / 100 : 0,
    tasksLoaded: records.length,
    loadedAt,
    historyFrom: fromDay,
    historyDays: HISTORY_DAYS,
    oldestDay: oldest ? toDay(oldest) : "",
    newestDay: newest ? toDay(newest) : "",
    activeCustomers: activeCount,
    trackolapCustomers: customerList.length,
    customers,
    salespeople,
    notVisited,
  };
}

/** Date-wise visits of one customer in the period (never triggers a refetch) */
export async function getCustomerVisitDetails(key: string, toDayStr: string, days: number, employee = "") {
  if (!isValidDay(toDayStr)) throw new MisError("Invalid date", 400);
  const p = period(toDayStr, days);
  const { records } = await getTaskHistory(false);
  const selectedEmployee = employee.trim().toLocaleLowerCase();
  return records
    .filter((r) => r.done && r.ts >= p.fromEpoch && r.ts <= p.toEpoch && nameKey(r.customerName) === key
      && (!selectedEmployee || r.employee.trim().toLocaleLowerCase() === selectedEmployee))
    .sort((a, b) => b.ts - a.ts)
    .map((r) => ({
      ts: r.ts,
      date: toDay(r.ts),
      time: formatTime(r.ts),
      endTime: r.end ? formatTime(r.end) : "",
      minutes: r.end > r.ts ? Math.round((r.end - r.ts) / 60000) : 0,
      employee: r.employee,
      type: r.type,
      remarks: r.remarks,
    }));
}
