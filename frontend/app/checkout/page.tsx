"use client";

import { errorMessage } from "@/lib/api";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import GuestCheckout from "@/components/GuestCheckout";
import CouponField, { couponCartKey, type AppliedCoupon } from "@/components/CouponField";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { placeOrder, checkDelivery, fetchCheckoutConfig, quoteOrder } from "@/lib/orders";
import { toRupees } from "@/lib/products";
import { ApiError } from "@/lib/api";
import { useToast } from "@/lib/toast";
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  formatAddress,
  updateAddress,
  type Address,
} from "@/lib/addresses";

export default function CheckoutPage() {
  const { user, isLoading } = useAuth();
  const { items, totalPaise, clear, setQuantity, removeItem } = useCart();
  const router = useRouter();
  const { success, error: toastError } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingAddr, setLoadingAddr] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [label, setLabel] = useState("Home");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");
  const [onlineAvailable, setOnlineAvailable] = useState(false);
  const [shippingIncluded, setShippingIncluded] = useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [deliveryMessage, setDeliveryMessage] = useState("");
  const [checkingDelivery, setCheckingDelivery] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    { field: string; message: string }[]
  >([]);
  const [confirmedQuote, setConfirmedQuote] = useState<{ key: string; subtotal: number; discount: number; total: number } | null>(null);

  const loadAddresses = useCallback(async () => {
    if (!user) {
      setLoadingAddr(false);
      return;
    }
    setLoadingAddr(true);
    try {
      const list = await fetchAddresses();
      setAddresses(list);
      const def = list.find((a) => a.isDefault) ?? list[0] ?? null;
      setSelectedId(def?.id ?? null);
      setShowForm(list.length === 0);
    } catch {
      setAddresses([]);
      setShowForm(true);
    } finally {
      setLoadingAddr(false);
    }
  }, [user]);

  useEffect(() => { void fetchCheckoutConfig().then(config => { setOnlineAvailable(config.onlineAvailable); setShippingIncluded(config.shippingIncluded); }).catch(() => setOnlineAvailable(false)); }, []);

  useEffect(() => {
    if (!isLoading) void Promise.resolve().then(loadAddresses);
  }, [isLoading, loadAddresses]);

  useEffect(() => {
    // prefill name/phone when the new-address form opens
    if (user && showForm && !fullName) {
      void Promise.resolve().then(() => {
        setFullName([user.firstName, user.lastName].filter(Boolean).join(" ").trim());
        setPhone(user.phone || "");
      });
    }
  }, [user, showForm, fullName]);

  const selected = addresses.find((a) => a.id === selectedId) ?? null;
  const cartItems = items.map(item => ({ variantId: item.variantId, quantity: item.quantity }));
  const currentCoupon = appliedCoupon?.cartKey === couponCartKey(cartItems) ? appliedCoupon : null;
  const quoteKey = `${couponCartKey(cartItems)}:${currentCoupon?.code ?? ""}`;
  const currentQuote = confirmedQuote?.key === quoteKey ? confirmedQuote : null;

  const onSaveAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!/^[1-9]\d{5}$/.test(pincode.trim())) { toastError("Enter a valid 6-digit Indian PIN code"); return; }
    setSavingAddr(true);
    try {
      const created = await createAddress({
        label: label.trim() || "Home",
        fullName: fullName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        city: city.trim() || null,
        state: state.trim() || null,
        pincode: pincode.trim() || null,
        isDefault: addresses.length === 0,
      });
      success("Address saved");
      setShowForm(false);
      setLine1("");
      setCity("");
      setState("");
      setPincode("");
      await loadAddresses();
      setSelectedId(created.id);
    } catch (err) {
      toastError(errorMessage(err, "Could not save address"));
    } finally {
      setSavingAddr(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!confirm("Delete this address?")) return;
    try {
      await deleteAddress(id);
      success("Address deleted");
      await loadAddresses();
    } catch (err) {
      toastError(errorMessage(err, "Delete failed"));
    }
  };

  const onSetDefault = async (id: string) => {
    try {
      await updateAddress(id, { isDefault: true });
      await loadAddresses();
      setSelectedId(id);
    } catch (err) {
      toastError(errorMessage(err, "Failed"));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login?next=/checkout");
      return;
    }
    if (items.length === 0) {
      setError("Cart is empty");
      return;
    }
    if (!selected) {
      setShowForm(true);
      setError("Please select or add a delivery address");
      return;
    }
    if (!/^[1-9]\d{5}$/.test(selected.pincode || "")) {
      setError("Add a delivery address with a valid 6-digit PIN code.");
      return;
    }

    setSubmitting(true);
    setError("");
    setFieldErrors([]);
    try {
      const quote = await quoteOrder(cartItems, currentCoupon?.code);
      const shownTotal = currentQuote?.total ?? (currentCoupon?.subtotal ?? totalPaise) - (currentCoupon?.discount ?? 0);
      if (quote.total !== shownTotal) {
        setConfirmedQuote({ key: quoteKey, ...quote });
        setError("The cart price changed. Review the updated total, then place your order again.");
        return;
      }
      const order = await placeOrder({
        paymentMethod,
        whatsappOptIn,
        couponCode: currentCoupon?.code,
        shippingName: selected.fullName,
        shippingPhone: selected.phone,
        shippingAddress: formatAddress(selected),
        notes: notes.trim() || undefined,
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });
      clear();
      success(paymentMethod === "online" ? "Order created. Complete payment on the order page." : "Order placed successfully!");
      router.push(`/orders/${order.id}`);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.errors);
        toastError(err.message);
      } else {
        const msg =
          err instanceof Error ? err.message : "Failed to place order";
        setError(msg);
        toastError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onCheckDelivery = async () => {
    if (!selected?.pincode) return;
    setCheckingDelivery(true);
    setDeliveryMessage("");
    try {
      const result = await checkDelivery(selected.pincode, paymentMethod === "cod");
      setDeliveryMessage(result.serviceable
        ? `Delivery appears available via ${result.couriers.length} courier option(s). Final charge and time are confirmed before dispatch.`
        : "No courier is currently available for this PIN and payment method.");
    } catch (cause) { setDeliveryMessage(errorMessage(cause, "Could not check delivery right now.")); }
    finally { setCheckingDelivery(false); }
  };

  if (isLoading || (user && loadingAddr)) {
    return (
      <SiteShell><div className="grid min-h-[60vh] place-items-center text-[var(--muted)]"><span className="inline-flex items-center gap-3"><span className="h-5 w-5 animate-spin rounded-full border-2 border-[#f88828] border-t-transparent" />Loading checkout…</span></div></SiteShell>
    );
  }

  if (!user && items.length > 0) return <GuestCheckout />;

  return (
    <SiteShell>
      <div className="brand-container py-6 md:py-10">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="section-label">Secure checkout</p>
            <h1 className="text-[clamp(1.75rem,3.5vw,2.5rem)] font-extrabold leading-tight">{items.length === 0 ? "Your cart" : "Checkout"}</h1>
          </div>
          {items.length > 0 && <ol className="flex items-center gap-2 text-xs font-bold text-[var(--muted)]" aria-label="Checkout steps">
            {["Address", "Review", "Payment"].map((step, n) => <li key={step} className="flex items-center gap-2"><span className="o-step !h-6 !w-6 !text-[11px]">{n + 1}</span>{step}{n < 2 && <span aria-hidden className="h-px w-6 bg-[var(--border-strong)]" />}</li>)}
          </ol>}
        </div>

        {items.length === 0 ? (
          <div className="o-card mx-auto max-w-xl p-10 text-center sm:p-14">
            <span aria-hidden className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[var(--accent-soft)] text-[#f88828]"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.76L21 8H6.2" /><circle cx="9" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></svg></span>
            <h2 className="mt-6 text-2xl font-extrabold">Your cart is empty</h2>
            <p className="mt-2 text-[var(--muted)]">Add engine oils, greases or coolants to get started.</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/shop" className="o-btn o-btn-primary">Start shopping</Link>
              <Link href="/lubricants" className="o-btn o-btn-ghost">Browse lubricants</Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:gap-10"
          >
            <div className="space-y-5">
              {/* Addresses */}
              <section className="o-card overflow-hidden">
                <div className="px-5 py-4 sm:px-6 border-b border-[var(--border)] flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold flex items-center gap-3">
                    <span className="o-step">
                      1
                    </span>
                    Delivery address
                  </h2>
                  {user && (
                    <button
                      type="button"
                      onClick={() => setShowForm((v) => !v)}
                      className="o-btn o-btn-sm o-btn-ghost !min-h-9"
                    >
                      {showForm ? "Cancel" : "+ New address"}
                    </button>
                  )}
                </div>

                <div className="space-y-3 p-5 sm:p-6">
                  {!user ? (
                    <p className="rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-sm">
                      Please{" "}
                      <Link
                        href="/login?next=/checkout"
                        className="font-semibold underline"
                      >
                        log in
                      </Link>{" "}
                      to checkout. Cart is saved.
                    </p>
                  ) : (
                    <>
                      {addresses.map((a) => (
                        <label
                          key={a.id}
                          className="o-option !block"
                        >
                          <div className="flex gap-3">
                            <input
                              type="radio"
                              name="address"
                              checked={selectedId === a.id}
                              onChange={() => setSelectedId(a.id)}
                              className="mt-1 h-4 w-4"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold">
                                  {a.fullName}
                                </span>
                                <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded-full bg-[var(--surface-raised)] text-[var(--muted)]">
                                  {a.label || "Home"}
                                </span>
                                {a.isDefault && (
                                  <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded-full bg-emerald-500/10 text-[var(--success)]">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-[var(--muted)] mt-0.5">
                                {a.phone}
                              </p>
                              <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">
                                {formatAddress(a)}
                              </p>
                              <div className="flex gap-3 mt-2">
                                {!a.isDefault && (
                                  <button
                                    type="button"
                                    onClick={() => onSetDefault(a.id)}
                                    className="min-h-9 text-xs font-bold text-[var(--brand-accent-text)] hover:underline"
                                  >
                                    Make default
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDelete(a.id)}
                                  className="min-h-9 text-xs font-bold text-[var(--danger)] hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        </label>
                      ))}

                      {showForm && (
                        <div className="rounded-2xl border-[1.5px] border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 sm:p-5 space-y-4">
                          <p className="text-sm font-extrabold">
                            Add new address
                          </p>
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <label className="o-label">
                                Label
                              </label>
                              <input
                                value={label}
                                onChange={(e) => setLabel(e.target.value)}
                                className="o-input"
                                placeholder="Home / Office"
                              />
                            </div>
                            <div>
                              <label className="o-label">
                                Full name
                              </label>
                              <input
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="o-input"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="o-label">Phone</label>
                            <input
                              required
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="o-input"
                            />
                          </div>
                          <div>
                            <label className="o-label">
                              Address line
                            </label>
                            <textarea
                              required
                              minLength={5}
                              rows={2}
                              value={line1}
                              onChange={(e) => setLine1(e.target.value)}
                              className="o-input"
                              placeholder="House, street, area"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <input
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="City"
                              className="o-input"
                            />
                            <input
                              value={state}
                              onChange={(e) => setState(e.target.value)}
                              placeholder="State"
                              className="o-input"
                            />
                            <input
                              value={pincode}
                              onChange={(e) => setPincode(e.target.value)}
                              placeholder="PIN"
                              required
                              inputMode="numeric"
                              maxLength={6}
                              className="o-input"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={savingAddr}
                            onClick={onSaveAddress}
                            className="o-btn o-btn-dark w-full disabled:opacity-50 sm:w-auto"
                          >
                            {savingAddr ? "Saving…" : "Save address"}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>

              {/* Cart */}
              <section className="o-card overflow-hidden">
                <div className="px-5 py-4 sm:px-6 border-b border-[var(--border)]">
                  <h2 className="text-base font-extrabold flex items-center gap-3">
                    <span className="o-step">
                      2
                    </span>
                    Order summary
                  </h2>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-4 px-5 py-4 sm:px-6"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[var(--surface-raised)]">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt=""
                            className="h-full w-full object-contain p-2"
                          />
                        ) : null}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="line-clamp-2 text-sm font-bold">
                          {item.productName}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          {item.variantName}
                        </div>
                        <div className="mt-1 text-base font-extrabold">
                          ₹{toRupees(item.unitPrice).toLocaleString()}
                        </div>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <div className="flex h-10 items-center overflow-hidden rounded-full border-[1.5px] border-[var(--border)]">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.variantId, item.quantity - 1)
                            }
                            className="h-10 w-10 font-bold hover:bg-[var(--surface-raised)]"
                          >
                            −
                          </button>
                          <span className="min-w-6 text-center text-sm font-extrabold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.variantId, item.quantity + 1)
                            }
                            className="h-10 w-10 font-bold hover:bg-[var(--surface-raised)]"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          className="min-h-10 px-2 text-xs font-bold text-[var(--muted)] hover:text-[var(--danger)]"
                        >
                          Remove
                        </button>
                      </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div>
              <div className="o-card space-y-5 p-5 shadow-[var(--shadow)] sm:p-6 lg:sticky lg:top-[136px]">
                <h2 className="text-base font-extrabold flex items-center gap-3">
                  <span className="o-step">
                    3
                  </span>
                  Price details
                </h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-3 text-[var(--muted)]">
                    <span>Items total</span>
                    <span>₹{toRupees(currentQuote?.subtotal ?? currentCoupon?.subtotal ?? totalPaise).toLocaleString()}</span>
                  </div>
                  {currentCoupon && <div className="flex justify-between text-[var(--success)] font-semibold"><span>Coupon {currentCoupon.code}</span><span>−₹{toRupees(currentQuote?.discount ?? currentCoupon.discount).toLocaleString("en-IN")}</span></div>}
                  <div className="flex justify-between gap-3 text-[var(--muted)]">
                    <span>Delivery</span>
                    <span className="font-medium">{shippingIncluded ? "Included" : "Confirmed before dispatch"}</span>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-[var(--border)] pt-4 text-lg font-extrabold">
                    <span>{shippingIncluded ? "Order total" : "Items total (delivery extra)"}</span>
                    <span>₹{toRupees(currentQuote?.total ?? (currentCoupon?.subtotal ?? totalPaise) - (currentCoupon?.discount ?? 0)).toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-xs leading-5 text-[var(--muted)]">{paymentMethod === "online" ? "Delivery is included in the item price. Pay on the order page within 30 minutes or the unpaid order will expire." : shippingIncluded ? "Cash on delivery. Delivery is included in the item price." : "Cash on delivery. Availability and any delivery charge are confirmed before dispatch."}</p>
                </div>
                <CouponField items={cartItems} onApplied={setAppliedCoupon} />
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Order notes (optional)"
                  className="o-input" aria-label="Order notes"
                />
                <fieldset className="space-y-2 text-sm">
                  <legend className="mb-2 font-extrabold">Payment method</legend>
                  <label className="o-option"><input type="radio" name="paymentMethod" className="mt-0.5 h-4 w-4" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} /><span><span className="block font-bold">Cash on delivery</span><span className="text-xs text-[var(--muted)]">Pay when your order arrives</span></span></label>
                  <label className="o-option"><input type="radio" name="paymentMethod" className="mt-0.5 h-4 w-4" checked={paymentMethod === "online"} disabled={!onlineAvailable} onChange={() => setPaymentMethod("online")} /><span><span className="block font-bold">Pay online · Razorpay</span><span className="text-xs text-[var(--muted)]">{onlineAvailable ? "UPI, cards, netbanking · delivery included" : "Currently unavailable"}</span></span></label>
                </fieldset>
                <label className="flex items-start gap-3 text-xs leading-5 text-[var(--muted)]"><input type="checkbox" checked={whatsappOptIn} onChange={e => setWhatsappOptIn(e.target.checked)} /> Send order updates to my phone on WhatsApp when available</label>
                {selected?.pincode && <div className="text-xs"><button type="button" onClick={onCheckDelivery} disabled={checkingDelivery} className="font-bold text-[var(--brand-accent-text)] underline disabled:opacity-50">{checkingDelivery ? "Checking delivery…" : "Check delivery availability"}</button>{deliveryMessage && <p className="mt-1 text-[var(--muted)]">{deliveryMessage}</p>}</div>}
                {error && (
                  <div className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-[var(--danger)]">
                    {error}
                    {fieldErrors.map((fe, i) => (
                      <div key={i} className="text-xs mt-1">
                        {fe.field}: {fe.message}
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting || !user || !selected}
                  className="o-btn o-btn-primary h-14 w-full text-base disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Placing order…" : "Place order"}
                </button>
                <p className="flex items-center justify-center gap-2 text-xs text-[var(--muted)]"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>Secure, encrypted checkout</p>
              </div>
            </div>
          </form>
        )}
      </div>
    </SiteShell>
  );
}
