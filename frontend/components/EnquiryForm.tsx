"use client";

import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

/**
 * Bulk / dealership / white-label enquiry → POST /enquiries → CRM inbox.
 * Validates on blur, keeps typed values on error, hidden honeypot for bots.
 */

const TYPES = [
  ["bulk", "Bulk / industrial supply"],
  ["dealership", "Dealership / distributor"],
  ["white_label", "White labelling"],
  ["export", "Export order"],
  ["product", "Product question"],
  ["other", "Something else"],
] as const;

type Fields = {
  type: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  product: string;
  quantity: string;
  message: string;
  website: string;
};

const empty = (type: string): Fields => ({
  type, name: "", company: "", phone: "", email: "", city: "", product: "", quantity: "", message: "", website: "",
});

function check(f: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {};
  if (f.name.trim().length < 2) e.name = "Please enter your name";
  const phone = f.phone.replace(/[\s-]/g, "");
  if (!/^(\+?91)?[6-9]\d{9}$/.test(phone) && !/^\+\d{8,15}$/.test(phone)) e.phone = "Enter a 10-digit mobile number";
  if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = "Enter a valid email or leave it empty";
  return e;
}

export default function EnquiryForm({ defaultType = "bulk", source }: { defaultType?: string; source: string }) {
  const [f, setF] = useState<Fields>(() => empty(defaultType));
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [serverError, setServerError] = useState("");

  const errors = check(f);
  const show = (k: keyof Fields) => (touched[k] ? errors[k] : undefined);
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const blur = (k: keyof Fields) => () => setTouched((t) => ({ ...t, [k]: true }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ name: true, phone: true, email: true });
    if (Object.keys(errors).length) return;
    setSending(true);
    setServerError("");
    try {
      const res = await api<{ message: string }>("/enquiries", { method: "POST", body: { ...f, source }, skipAuth: true });
      setDone(res.message || "Thanks! Our team will call you shortly.");
      setF(empty(f.type));
      setTouched({});
    } catch (err) {
      setServerError(
        err instanceof ApiError && err.status === 429
          ? "You've sent several enquiries already. Please call or WhatsApp us instead."
          : "We couldn't send your enquiry. Please try again, or call +91 97171 39396.",
      );
    } finally {
      setSending(false);
    }
  }

  const input =
    "mt-1 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20";
  const border = (k: keyof Fields) => (show(k) ? "border-red-400" : "border-gray-300");

  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <p className="text-lg font-semibold text-emerald-900">{done}</p>
        <p className="mt-1 text-sm text-emerald-800">Need it faster? Call or WhatsApp +91 97171 39396.</p>
        <button type="button" onClick={() => setDone(null)} className="mt-5 text-sm font-semibold text-emerald-900 underline-offset-2 hover:underline">
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
      <div>
        <label htmlFor="enq-type" className="text-sm font-medium text-gray-700">What do you need?</label>
        <select id="enq-type" value={f.type} onChange={set("type")} className={`${input} border-gray-300`}>
          {TYPES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="enq-name" className="text-sm font-medium text-gray-700">Your name</label>
          <input id="enq-name" autoComplete="name" value={f.name} onChange={set("name")} onBlur={blur("name")}
            aria-invalid={!!show("name")} aria-describedby={show("name") ? "enq-name-err" : undefined}
            className={`${input} ${border("name")}`} />
          {show("name") && <p id="enq-name-err" className="mt-1 text-xs text-red-600">{show("name")}</p>}
        </div>
        <div>
          <label htmlFor="enq-company" className="text-sm font-medium text-gray-700">
            Company <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input id="enq-company" autoComplete="organization" value={f.company} onChange={set("company")} className={`${input} border-gray-300`} />
        </div>
        <div>
          <label htmlFor="enq-phone" className="text-sm font-medium text-gray-700">Mobile number</label>
          <input id="enq-phone" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} onBlur={blur("phone")}
            aria-invalid={!!show("phone")} aria-describedby={show("phone") ? "enq-phone-err" : undefined}
            className={`${input} ${border("phone")}`} placeholder="98765 43210" />
          {show("phone") && <p id="enq-phone-err" className="mt-1 text-xs text-red-600">{show("phone")}</p>}
        </div>
        <div>
          <label htmlFor="enq-email" className="text-sm font-medium text-gray-700">
            Email <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input id="enq-email" type="email" autoComplete="email" value={f.email} onChange={set("email")} onBlur={blur("email")}
            aria-invalid={!!show("email")} aria-describedby={show("email") ? "enq-email-err" : undefined}
            className={`${input} ${border("email")}`} />
          {show("email") && <p id="enq-email-err" className="mt-1 text-xs text-red-600">{show("email")}</p>}
        </div>
        <div>
          <label htmlFor="enq-city" className="text-sm font-medium text-gray-700">
            City <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input id="enq-city" autoComplete="address-level2" value={f.city} onChange={set("city")} className={`${input} border-gray-300`} />
        </div>
        <div>
          <label htmlFor="enq-qty" className="text-sm font-medium text-gray-700">
            Quantity <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input id="enq-qty" value={f.quantity} onChange={set("quantity")} className={`${input} border-gray-300`} placeholder="e.g. 20 barrels / month" />
        </div>
      </div>

      <div>
        <label htmlFor="enq-product" className="text-sm font-medium text-gray-700">
          Product or grade <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <input id="enq-product" value={f.product} onChange={set("product")} className={`${input} border-gray-300`} placeholder="e.g. 15W-40 engine oil, hydraulic oil 68" />
      </div>
      <div>
        <label htmlFor="enq-msg" className="text-sm font-medium text-gray-700">
          Message <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <textarea id="enq-msg" rows={4} value={f.message} onChange={set("message")} className={`${input} resize-y border-gray-300`} />
      </div>

      {/* honeypot — hidden from people and screen readers */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="enq-website">Website</label>
        <input id="enq-website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
      </div>

      {serverError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{serverError}</p>}

      <button type="submit" disabled={sending} className="btn-primary w-full px-6 py-3 text-sm sm:w-auto">
        {sending ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
