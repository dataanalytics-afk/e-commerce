import { googleSheetsConfigured } from "../../../../config/env.js";
import { logger } from "../../../../config/logger.js";
import { addDays, dayEnd, dayStart, isValidDay, toDay, today } from "../../../../shared/dates.js";
import { MisError } from "../../mis/mis.errors.js";
import { getSettings } from "../../mis/services/settings.service.js";
import { getEmployees } from "../../../../integrations/trackolap.client.js";
import { getMittalOrders } from "./mittal.service.js";
import { getCustomerList, getTaskHistory, nameKey, phoneKey } from "../task-store.js";

/**
 * Port of SalesPerformance.gs: per salesperson — visits today vs target,
 * month visits, days the target was met, new customers vs target,
 * conversion (a Mittal order within N days of a visit), missed planned
 * visits; plus inactive customers. Fixes:
 *  - new customers are matched to salespeople by full name (first name only
 *    when it is unique), so two "Manish" no longer share one count
 *  - the full customer list is used (the old pager stopped at 100)
 *  - the report says how many visits / orders could not be matched
 */

const monthEnd = (day: string) => {
  const [y, m] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const fullKey = (s: string) => s.trim().toLowerCase().replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim();
const firstName = (s: string) => fullKey(s).split(" ")[0] ?? "";

export async function getSalesPerformance(asOf: string, force = false) {
  if (!isValidDay(asOf) || asOf > today()) throw new MisError("Invalid date", 400);
  const s = await getSettings();
  const monthStart = `${asOf.slice(0, 7)}-01`;
  const cutoff = addDays(asOf, -s.spInactiveDays);
  const lookStartEpoch = dayStart(monthStart < cutoff ? monthStart : cutoff);
  const asOfEnd = dayEnd(asOf);

  const [roster, customers, history] = await Promise.all([getEmployees(), getCustomerList(force), getTaskHistory(force)]);

  // customers by id / phone / name for matching visits
  const byIden = new Map(customers.filter((c) => c.iden).map((c) => [c.iden, c]));
  const byPhone = new Map(customers.map((c) => [phoneKey(c.mobile), c]).filter(([k]) => k) as [string, (typeof customers)[number]][]);
  const byName = new Map(customers.map((c) => [nameKey(c.name), c]));

  // Mittal orders per customer key (conversion); missing sheet access = no conversion
  let ordersAvailable = googleSheetsConfigured;
  const orders = new Map<string, string[]>();
  let ordersUnmatched = 0;
  if (ordersAvailable) {
    try {
      for (const o of await getMittalOrders(force)) {
        if (!o.customer || !o.dateISO || o.orderValue <= 0) continue;
        const k = nameKey(o.customer);
        const list = orders.get(k);
        if (list) list.push(o.dateISO);
        else orders.set(k, [o.dateISO]);
        if (!byName.has(k)) ordersUnmatched++;
      }
    } catch (err) {
      ordersAvailable = false;
      logger.warn(`[performance] Mittal orders unavailable: ${(err as Error).message}`);
    }
  }
  const hasOrder = (key: string, day: string) => {
    const end = addDays(day, s.spConversionWindowDays);
    return (orders.get(key) ?? []).some((d) => d >= day && d <= end);
  };

  type Person = {
    name: string;
    days: Map<string, { done: number; missed: number }>;
    monthDone: number;
    missed: number;
    converted: number;
    custs: Set<string>;
    convCusts: Set<string>;
  };
  const people = new Map<string, Person>();
  const newPerson = (name: string): Person => ({
    name, days: new Map(), monthDone: 0, missed: 0, converted: 0, custs: new Set(), convCusts: new Set(),
  });
  for (const e of roster) people.set(e.identifier || fullKey(e.name), newPerson(e.name || e.identifier));

  const lastVisit = new Map<string, string>();
  const missed: { date: string; person: string; customer: string }[] = [];
  let unmatched = 0;

  for (const r of history.records) {
    if (!r.ts || r.ts < lookStartEpoch || r.ts > asOfEnd) continue;
    const pk = r.employeeIden || fullKey(r.employee) || "unknown";
    let p = people.get(pk);
    if (!p) {
      p = newPerson(r.employee || pk);
      people.set(pk, p);
    }
    const day = toDay(r.ts);
    const cust = (r.customerIden && byIden.get(r.customerIden)) || byPhone.get(phoneKey(r.customerMobile)) || byName.get(nameKey(r.customerName));
    const key = cust ? nameKey(cust.name) : nameKey(r.customerName);

    if (r.done && key && (lastVisit.get(key) ?? "") < day) lastVisit.set(key, day);
    if (day < monthStart) continue;

    const d = p.days.get(day) ?? { done: 0, missed: 0 };
    p.days.set(day, d);
    if (r.done) {
      d.done++;
      p.monthDone++;
      p.custs.add(key || `t${r.ts}`);
      if (!cust) unmatched++;
      if (key && hasOrder(key, day)) {
        p.converted++;
        p.convCusts.add(key);
      }
    } else if (day < asOf) {
      d.missed++;
      p.missed++;
      missed.push({ date: day, person: p.name, customer: r.customerName });
    }
  }

  // new customers this month, by owner -> salesperson (full name, else a unique first name)
  const personByFull = new Map([...people.values()].map((p) => [fullKey(p.name), p]));
  const firstCounts = new Map<string, number>();
  for (const p of people.values()) firstCounts.set(firstName(p.name), (firstCounts.get(firstName(p.name)) ?? 0) + 1);
  const personByFirst = new Map(
    [...people.values()].filter((p) => firstCounts.get(firstName(p.name)) === 1).map((p) => [firstName(p.name), p]),
  );
  const newCounts = new Map<Person, number>();
  let newUnassigned = 0;
  for (const c of customers) {
    if (!c.createdOn) continue;
    const created = toDay(c.createdOn);
    if (created < monthStart || created > asOf) continue;
    const p = personByFull.get(fullKey(c.owner)) ?? personByFirst.get(firstName(c.owner));
    if (p) newCounts.set(p, (newCounts.get(p) ?? 0) + 1);
    else newUnassigned++;
  }

  const rows = [...people.values()]
    .map((p) => {
      let daysWorked = 0;
      let daysMet = 0;
      for (const d of p.days.values()) {
        if (d.done > 0) daysWorked++;
        if (d.done >= s.spDailyTarget) daysMet++;
      }
      const todayDone = p.days.get(asOf)?.done ?? 0;
      const newN = newCounts.get(p) ?? 0;
      return {
        person: p.name,
        today: todayDone,
        todayTarget: s.spDailyTarget,
        todayPct: pct(todayDone, s.spDailyTarget),
        monthVisits: p.monthDone,
        daysWorked,
        daysMet,
        avgPerDay: daysWorked ? Math.round((p.monthDone / daysWorked) * 10) / 10 : 0,
        newCustomers: newN,
        newTarget: s.spMonthlyNewTarget,
        newPct: pct(newN, s.spMonthlyNewTarget),
        uniqueCustomers: p.custs.size,
        converted: p.converted,
        convertedCustomers: p.convCusts.size,
        conversionPct: pct(p.converted, p.monthDone),
        missed: p.missed,
      };
    })
    .filter((r) => r.monthVisits > 0 || r.missed > 0 || r.newCustomers > 0)
    .sort((a, b) => b.monthVisits - a.monthVisits);

  const inactive = customers
    .filter((c) => c.active)
    .flatMap((c) => {
      const lv = lastVisit.get(nameKey(c.name)) ?? "";
      if (lv && lv >= cutoff) return [];
      return [{
        customer: c.name,
        owner: c.owner || "Unassigned",
        lastVisit: lv,
        note: lv ? `Last visit ${lv}` : `No visit in the last ${s.spInactiveDays} days`,
      }];
    })
    .sort((a, b) => a.owner.localeCompare(b.owner) || a.customer.localeCompare(b.customer));

  return {
    date: asOf,
    monthStart,
    monthEnd: monthEnd(asOf),
    targets: {
      daily: s.spDailyTarget,
      newMonthly: s.spMonthlyNewTarget,
      inactiveDays: s.spInactiveDays,
      convWindow: s.spConversionWindowDays,
    },
    people: rows,
    missed: missed.sort((a, b) => (a.date < b.date ? 1 : -1)),
    inactive,
    crmCustomers: customers.length,
    unmatchedVisits: unmatched,
    ordersAvailable,
    ordersUnmatched,
    newCustomersUnassigned: newUnassigned,
  };
}
