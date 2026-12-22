import { describeMail, sendMail } from "../config/mailer.js";
import { esc, shell } from "./email.service.js";
import { getSettings } from "../modules/crm/mis/services/settings.service.js";
import { getSalesPerformance } from "../modules/crm/sales/services/performance.service.js";

/** Port of spEmailHtml_ / spSendEmail_ (values escaped; inactive list capped) */
export async function sendPerformanceEmail(day: string, monthly: boolean, recipientOverride?: string[]) {
  const { performanceRecipients } = await getSettings();
  const rep = await getSalesPerformance(day);

  const th = 'style="padding:8px 10px;background:#0048aa;color:#fff;text-align:left;font-size:11px;"';
  const td = 'style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;"';
  const cols = monthly
    ? ["Salesperson", "Visits", "Days target met", "New customers", "Conversion", "Missed"]
    : ["Salesperson", "Today", "Achievement", "Month visits", "New customers", "Conversion", "Missed"];

  const rows = rep.people
    .map((r) => {
      const cells = monthly
        ? [r.person, r.monthVisits, `${r.daysMet}/${r.daysWorked}`, `${r.newCustomers}/${r.newTarget}`, `${r.conversionPct}% (${r.converted})`, r.missed]
        : [r.person, `${r.today}/${r.todayTarget}`, `${r.todayPct}%`, r.monthVisits, `${r.newCustomers}/${r.newTarget}`, `${r.conversionPct}%`, r.missed];
      return `<tr>${cells.map((c) => `<td ${td}>${esc(c)}</td>`).join("")}</tr>`;
    })
    .join("");

  const label = monthly ? rep.date.slice(0, 7) : rep.date;
  const body = `<tr><td style="padding:20px 28px;">
<div style="font-size:12px;color:#64748b;margin-bottom:12px;">Targets: ${rep.targets.daily} visits/day · ${rep.targets.newMonthly} new customers/month</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;">
<tr>${cols.map((c) => `<th ${th}>${esc(c)}</th>`).join("")}</tr>
${rows || `<tr><td ${td} colspan="${cols.length}">No visits this month yet.</td></tr>`}
</table>
<p style="font-size:13px;">Inactive customers (${rep.targets.inactiveDays}+ days): <strong>${rep.inactive.length}</strong> · Missed planned visits this month: <strong>${rep.missed.length}</strong></p>
${monthly && rep.inactive.length ? `<p style="font-size:12px;color:#475569;">Longest inactive: ${rep.inactive.slice(0, 15).map((c) => `${esc(c.customer)} (${esc(c.owner)})`).join(", ")}</p>` : ""}
</td></tr>`;

  const res = await sendMail({
    to: recipientOverride ?? performanceRecipients,
    subject: `${monthly ? "Monthly" : "Daily"} Sales Visit Performance — ${label}`,
    html: shell(`${monthly ? "Monthly" : "Daily"} sales performance`, label, body),
  });
  return describeMail(res);
}
