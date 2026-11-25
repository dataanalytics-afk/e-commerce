"use client";

import { errorMessage } from "@/lib/api";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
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
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Loading checkout…
      </div>
    );
  }

  if (!user && items.length > 0) return <GuestCheckout />;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background,#f8f7f4)]">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 md:py-10">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2 tracking-tight">
          Checkout
        </h1>
        <p className="text-sm text-gray-500 mb-8">
          Choose delivery address and place order
        </p>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <p className="text-gray-500 mb-4">Your cart is empty.</p>
            <Link
              href="/shop"
              className="inline-flex px-5 py-2.5 rounded-full bg-gray-900 text-white text-sm font-semibold"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid lg:grid-cols-5 gap-6 lg:gap-8"
          >
            <div className="lg:col-span-3 space-y-5">
              {/* Addresses */}
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white text-xs font-bold">
                      1
                    </span>
                    Delivery address
                  </h2>
                  {user && (
                    <button
                      type="button"
                      onClick={() => setShowForm((v) => !v)}
                      className="text-sm font-medium text-amber-600 hover:underline"
                    >
                      {showForm ? "Cancel" : "+ New address"}
                    </button>
                  )}
                </div>

                <div className="p-5 space-y-3">
                  {!user ? (
                    <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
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
                          className={`block rounded-xl border p-4 cursor-pointer transition ${
                            selectedId === a.id
                              ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-400/30"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex gap-3">
                            <input
                              type="radio"
                              name="address"
                              checked={selectedId === a.id}
                              onChange={() => setSelectedId(a.id)}
                              className="mt-1 accent-amber-500"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-gray-900">
                                  {a.fullName}
                                </span>
                                <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                  {a.label || "Home"}
                                </span>
                                {a.isDefault && (
                                  <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded bg-green-100 text-green-700">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 mt-0.5">
                                {a.phone}
                              </p>
                              <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                                {formatAddress(a)}
                              </p>
                              <div className="flex gap-3 mt-2">
                                {!a.isDefault && (
                                  <button
                                    type="button"
                                    onClick={() => onSetDefault(a.id)}
                                    className="text-xs text-amber-600 font-medium hover:underline"
                                  >
                                    Make default
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDelete(a.id)}
                                  className="text-xs text-red-500 font-medium hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        </label>
                      ))}

                      {showForm && (
                        <div className="rounded-xl border border-dashed border-gray-300 p-4 space-y-3 bg-gray-50/50">
                          <p className="text-sm font-medium text-gray-800">
                            Add new address
                          </p>
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-500">
                                Label
                              </label>
                              <input
                                value={label}
                                onChange={(e) => setLabel(e.target.value)}
                                className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
                                placeholder="Home / Office"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-500">
                                Full name
                              </label>
                              <input
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs text-gray-500">Phone</label>
                            <input
                              required
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500">
                              Address line
                            </label>
                            <textarea
                              required
                              minLength={5}
                              rows={2}
                              value={line1}
                              onChange={(e) => setLine1(e.target.value)}
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-200 text-sm resize-none"
                              placeholder="House, street, area"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="City"
                              className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
                            />
                            <input
                              value={state}
                              onChange={(e) => setState(e.target.value)}
                              placeholder="State"
                              className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
                            />
                            <input
                              value={pincode}
                              onChange={(e) => setPincode(e.target.value)}
                              placeholder="PIN"
                              required
                              inputMode="numeric"
                              maxLength={6}
                              className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={savingAddr}
                            onClick={onSaveAddress}
                            className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold disabled:opacity-50"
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
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                  <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white text-xs font-bold">
                      2
                    </span>
                    Order summary
                  </h2>
                </div>
                <div className="divide-y divide-gray-50">
                  {items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-3 items-center px-5 py-4"
                    >
                      <div className="w-16 h-16 rounded-xl bg-gray-50 border overflow-hidden shrink-0">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt=""
                            className="w-full h-full object-contain p-1"
                          />
                        ) : null}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 truncate">
                          {item.productName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.variantName}
                        </div>
                        <div className="text-sm text-amber-600 font-semibold">
                          ₹{toRupees(item.unitPrice).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.variantId, item.quantity - 1)
                            }
                            className="px-2.5 py-1.5 font-bold"
                          >
                            −
                          </button>
                          <span className="px-2 text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.variantId, item.quantity + 1)
                            }
                            className="px-2.5 py-1.5 font-bold"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          className="text-xs text-red-500"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4 lg:sticky lg:top-24">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white text-xs font-bold">
                    3
                  </span>
                  Price details
                </h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Items total</span>
                    <span>₹{toRupees(currentQuote?.subtotal ?? currentCoupon?.subtotal ?? totalPaise).toLocaleString()}</span>
                  </div>
                  {currentCoupon && <div className="flex justify-between text-emerald-700"><span>Coupon {currentCoupon.code}</span><span>−₹{toRupees(currentQuote?.discount ?? currentCoupon.discount).toLocaleString("en-IN")}</span></div>}
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery</span>
                    <span className="font-medium">{shippingIncluded ? "Included" : "Confirmed before dispatch"}</span>
                  </div>
                  <div className="border-t border-dashed pt-2 flex justify-between font-bold text-gray-900 text-base">
                    <span>{shippingIncluded ? "Order total" : "Items total (delivery extra)"}</span>
                    <span>₹{toRupees(currentQuote?.total ?? (currentCoupon?.subtotal ?? totalPaise) - (currentCoupon?.discount ?? 0)).toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-xs text-gray-500">{paymentMethod === "online" ? "Delivery is included in the item price. Pay on the order page within 30 minutes or the unpaid order will expire." : shippingIncluded ? "Cash on delivery. Delivery is included in the item price." : "Cash on delivery. Availability and any delivery charge are confirmed before dispatch."}</p>
                </div>
                <CouponField items={cartItems} onApplied={setAppliedCoupon} />
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Order notes (optional)"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
                />
                <fieldset className="space-y-2 text-sm">
                  <legend className="font-semibold">Payment method</legend>
                  <label className="flex items-center gap-2"><input type="radio" name="paymentMethod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} /> Cash on delivery</label>
                  <label className="flex items-center gap-2"><input type="radio" name="paymentMethod" checked={paymentMethod === "online"} disabled={!onlineAvailable} onChange={() => setPaymentMethod("online")} /> Pay online with Razorpay {onlineAvailable ? "(delivery included)" : "(currently unavailable)"}</label>
                </fieldset>
                <label className="flex items-start gap-2 text-xs text-gray-600"><input type="checkbox" checked={whatsappOptIn} onChange={e => setWhatsappOptIn(e.target.checked)} /> Send order updates to my phone on WhatsApp when available</label>
                {selected?.pincode && <div className="text-xs"><button type="button" onClick={onCheckDelivery} disabled={checkingDelivery} className="font-semibold text-amber-700 underline disabled:opacity-50">{checkingDelivery ? "Checking delivery…" : "Check delivery availability"}</button>{deliveryMessage && <p className="mt-1 text-gray-600">{deliveryMessage}</p>}</div>}
                {error && (
                  <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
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
                  className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/25"
                >
                  {submitting ? "Placing order…" : "Place order"}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
