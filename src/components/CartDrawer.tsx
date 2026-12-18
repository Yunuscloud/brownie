"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CreditCard,
  MessageCircle,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/utils";
import { buildCartWhatsAppUrl } from "@/lib/whatsapp";
import { createOrder } from "@/lib/firestoreService";

type DrawerStep = "cart" | "checkout" | "paytr_iframe";

export function CartDrawer() {
  const router = useRouter();
  const {
    activeBrand,
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartSubtotal,
    shippingCost,
    cartTotal,
    settings,
    getBrandTheme,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    discountAmount,
  } = useStore();

  const theme = getBrandTheme(activeBrand);

  const [step, setStep] = useState<DrawerStep>("cart");
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [city, setCity] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [note, setNote] = useState("");

  const [loadingPaytr, setLoadingPaytr] = useState(false);
  const [paytrNotice, setPaytrNotice] = useState<string | null>(null);
  const [paytrToken, setPaytrToken] = useState<string | null>(null);

  const freeShippingRemaining = Math.max(
    0,
    settings.freeShippingLimit - cartSubtotal
  );

  const closeDrawer = () => {
    setIsCartOpen(false);
    setTimeout(() => {
      setStep("cart");
      setPaytrNotice(null);
      setPaytrToken(null);
    }, 300);
  };

  const handleWhatsAppCartOrder = async () => {
    const couponNote = appliedCoupon
      ? `Kupon: ${appliedCoupon.code} (-${formatPrice(discountAmount)})`
      : "";
    const combinedNote = [note.trim(), couponNote].filter(Boolean).join(" | ");

    const waUrl = buildCartWhatsAppUrl({
      whatsappNumber: settings.whatsappNumber,
      items: cart,
      total: cartTotal,
      customer: {
        name: customerName || undefined,
        phone: customerPhone || undefined,
        city: city || undefined,
        address: customerAddress || undefined,
        note: combinedNote || undefined,
      },
    });

    await createOrder({
      customerName: customerName || "WhatsApp Sepet Siparişi",
      customerPhone: customerPhone || "WhatsApp üzerinden iletilecek",
      customerEmail: customerEmail || undefined,
      customerAddress: customerAddress || "WhatsApp üzerinden iletilecek",
      city: city || "-",
      note: combinedNote || undefined,
      items: cart,
      subtotal: cartSubtotal,
      shippingCost,
      total: cartTotal,
      paymentMethod: "whatsapp",
      paymentStatus: "pending_whatsapp",
      orderStatus: "preparing",
    }).catch(() => {});

    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handlePaytrCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaytrNotice(null);

    if (!settings.paytrEnabled) {
      setPaytrNotice(
        "Kredi kartı ile online ödeme şu anda bakım modundadır. Siparişinizi aşağıdan tek tıkla WhatsApp üzerinden tamamlayabilirsiniz."
      );
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setPaytrNotice("Lütfen ad soyad, telefon ve teslimat adresi alanlarını doldurun.");
      return;
    }

    setLoadingPaytr(true);
    try {
      const merchantOid = `BRW${Date.now()}${Math.floor(Math.random() * 1000)}`;

      const res = await fetch("/api/paytr/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantOid,
          email: customerEmail.trim() || "musteri@brownieluxury.com",
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: `${customerAddress.trim()} ${city.trim()}`.trim(),
          totalAmount: cartTotal,
          items: cart,
        }),
      });

      const data = await res.json();

      if (!data.configured) {
        setPaytrNotice(
          data.error ||
            "PayTR sanal POS anahtarları henüz aktif edilmedi. Siparişinizi tek tıkla WhatsApp üzerinden tamamlayabilirsiniz."
        );
        return;
      }

      if (!res.ok || !data.token) {
        setPaytrNotice(
          data.error ||
            "Ödeme oturumu başlatılamadı. Dilerseniz WhatsApp ile hızlı sipariş verebilirsiniz."
        );
        return;
      }

      // Save pending PayTR order in Firestore
      await createOrder({
        merchantOid,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerAddress: customerAddress.trim(),
        city: city.trim() || "-",
        note: note.trim() || undefined,
        items: cart,
        subtotal: cartSubtotal,
        shippingCost,
        total: cartTotal,
        paymentMethod: "paytr",
        paymentStatus: "pending_paytr",
        orderStatus: "preparing",
      });

      setPaytrToken(data.token);
      setStep("paytr_iframe");
    } catch {
      setPaytrNotice(
        "Ödeme sunucusuna ulaşılamadı. Siparişinizi tek tıkla WhatsApp üzerinden tamamlayabilirsiniz."
      );
    } finally {
      setLoadingPaytr(false);
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md flex flex-col shadow-2xl"
            style={{
              backgroundColor: theme.bg,
              color: theme.text,
              borderLeft: `1px solid ${theme.border}`,
            }}
          >
            {/* Header */}
            <div
              className="px-6 py-5 flex items-center justify-between border-b"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-2.5">
                {step !== "cart" && (
                  <button
                    type="button"
                    onClick={() => {
                      setStep(step === "paytr_iframe" ? "checkout" : "cart");
                      setPaytrNotice(null);
                    }}
                    className="p-1.5 rounded-full hover:opacity-75"
                    style={{ backgroundColor: theme.surface }}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <ShoppingBag
                  className="w-5 h-5"
                  style={{ color: theme.accent }}
                />
                <h2 className="font-serif text-xl font-semibold">
                  {step === "cart"
                    ? "Sepetim"
                    : step === "checkout"
                    ? "Teslimat & Ödeme"
                    : "PayTR Güvenli Ödeme"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Kapat"
                className="p-2 rounded-full hover:opacity-75"
                style={{ backgroundColor: theme.surface }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {cart.length > 0 && step === "cart" && (
              <div
                className="px-6 py-3 text-xs border-b"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                }}
              >
                {freeShippingRemaining === 0 ? (
                  <p className="font-medium" style={{ color: theme.accent }}>
                    Tebrikler! Siparişiniz ücretsiz sigortalı kargo kapsamındadır.
                  </p>
                ) : (
                  <p>
                    Ücretsiz kargo için sepetinize{" "}
                    <strong style={{ color: theme.accent }}>
                      {formatPrice(freeShippingRemaining)}
                    </strong>{" "}
                    daha ekleyin.
                  </p>
                )}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                      color: theme.accent,
                    }}
                  >
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <p className="font-serif text-2xl">Sepetiniz Henüz Boş</p>
                  <p className="text-xs opacity-75 max-w-xs">
                    BROWNİE aksesuarları veya BROWNIE BAG deri koleksiyonundan
                    dilediğiniz parçaları sepetinize ekleyebilirsiniz.
                  </p>
                </div>
              ) : step === "cart" ? (
                <div className="space-y-4">
                  {cart.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="flex gap-3.5 p-3 rounded-2xl"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-20 h-24 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                              style={{ color: theme.accent }}
                            >
                              {getBrandTheme(item.brand).displayName}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFromCart(idx)}
                              aria-label="Kaldır"
                              className="opacity-60 hover:opacity-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-serif text-sm font-semibold line-clamp-2 leading-snug mt-0.5">
                            {item.title}
                          </p>
                          {Object.keys(item.selectedVariants).length > 0 && (
                            <p className="text-[11px] opacity-70 mt-0.5">
                              {Object.entries(item.selectedVariants)
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(" • ")}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div
                            className="inline-flex items-center rounded-lg overflow-hidden"
                            style={{ border: `1px solid ${theme.border}` }}
                          >
                            <button
                              type="button"
                              onClick={() => updateQuantity(idx, -1)}
                              className="p-1.5 hover:opacity-75"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(idx, 1)}
                              className="p-1.5 hover:opacity-75"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : step === "checkout" ? (
                <form
                  id="paytr-checkout-form"
                  onSubmit={handlePaytrCheckout}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      Ad Soyad *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Örn: Zeynep Kaya"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                        color: theme.text,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                        Telefon *
                      </label>
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                        style={{
                          backgroundColor: theme.surface,
                          border: `1px solid ${theme.border}`,
                          color: theme.text,
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                        E-Posta
                      </label>
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="ornek@eposta.com"
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                        style={{
                          backgroundColor: theme.surface,
                          border: `1px solid ${theme.border}`,
                          color: theme.text,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      İl / İlçe *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Örn: İstanbul / Beşiktaş"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                        color: theme.text,
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      Açık Teslimat Adresi *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="Mahalle, sokak, bina ve daire numarası"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none resize-none"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                        color: theme.text,
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      Hediye / Sipariş Notu (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Özel hediye kartı mesajınız..."
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                        color: theme.text,
                      }}
                    />
                  </div>

                  {/* Graceful PayTR Unconfigured / Error Notice with 1-Click WhatsApp Fallback */}
                  {paytrNotice && (
                    <div
                      className="p-4 rounded-2xl space-y-3 text-xs leading-relaxed"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.accent}`,
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: theme.accent }}
                        />
                        <p>{paytrNotice}</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleWhatsAppCartOrder}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] text-[#0B2E17] font-semibold uppercase tracking-wider flex items-center justify-center gap-2"
                      >
                        <MessageCircle className="w-4 h-4 fill-current" />
                        <span>Tek Tıkla WhatsApp ile Siparişi Tamamla</span>
                      </button>
                    </div>
                  )}
                </form>
              ) : (
                /* PayTR iFrame Step */
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs opacity-80">
                    <ShieldCheck
                      className="w-4 h-4"
                      style={{ color: theme.accent }}
                    />
                    <span>256-bit SSL PayTR Güvenli Ödeme Ekranı</span>
                  </div>
                  {paytrToken && (
                    <div className="rounded-2xl overflow-hidden bg-white border border-black/10">
                      <iframe
                        src={`https://www.paytr.com/odeme/guvenli/${paytrToken}`}
                        id="paytriframe"
                        className="w-full min-h-[540px]"
                        frameBorder="0"
                        scrolling="yes"
                        title="PayTR Güvenli Ödeme"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      clearCart();
                      closeDrawer();
                    }}
                    className="w-full py-2.5 text-xs underline opacity-75"
                  >
                    Ödemeyi tamamladıysanız sepeti kapatın
                  </button>
                </div>
              )}
            </div>

            {/* Footer Totals & Actions */}
            {cart.length > 0 && step !== "paytr_iframe" && (
              <div
                className="p-6 border-t space-y-4"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                }}
              >
                <div className="space-y-3">
                  {/* Admin Coupon Code Input */}
                  {step === "cart" && (
                    <div className="space-y-1.5">
                      {appliedCoupon ? (
                        <div
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs"
                          style={{
                            backgroundColor: theme.bg,
                            border: `1px solid ${theme.accent}`,
                          }}
                        >
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Tag className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                            <span>
                              {appliedCoupon.code} (
                              {appliedCoupon.type === "percentage"
                                ? `%${appliedCoupon.value}`
                                : formatPrice(appliedCoupon.value)}{" "}
                              indirim)
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              removeCoupon();
                              setCouponFeedback(null);
                            }}
                            className="text-[11px] underline opacity-75 hover:opacity-100"
                          >
                            Kaldır
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) => {
                              setCouponInput(e.target.value);
                              if (couponFeedback) setCouponFeedback(null);
                            }}
                            placeholder="İndirim kuponu kodu"
                            className="flex-1 px-3 py-2 rounded-xl text-xs outline-none uppercase"
                            style={{
                              backgroundColor: theme.bg,
                              border: `1px solid ${theme.border}`,
                              color: theme.text,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const res = applyCoupon(couponInput);
                              setCouponFeedback(res);
                              if (res.ok) setCouponInput("");
                            }}
                            className="px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider shrink-0"
                            style={{
                              backgroundColor: theme.bg,
                              border: `1px solid ${theme.accent}`,
                              color: theme.accent,
                            }}
                          >
                            Uygula
                          </button>
                        </div>
                      )}
                      {couponFeedback && (
                        <p
                          className={`text-[11px] ${
                            couponFeedback.ok ? "text-emerald-500" : "text-red-400"
                          }`}
                        >
                          {couponFeedback.message}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between opacity-80">
                      <span>Ara Toplam</span>
                      <span>{formatPrice(cartSubtotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div
                        className="flex justify-between font-medium"
                        style={{ color: theme.accent }}
                      >
                        <span>Kupon İndirimi ({appliedCoupon?.code})</span>
                        <span>-{formatPrice(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between opacity-80">
                      <span>Kargo</span>
                      <span>
                        {shippingCost === 0
                          ? "Ücretsiz"
                          : formatPrice(shippingCost)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-semibold pt-2 border-t" style={{ borderColor: theme.border }}>
                      <span>Toplam</span>
                      <span style={{ color: theme.accent }}>
                        {formatPrice(cartTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {step === "cart" ? (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        closeDrawer();
                        router.push("/odeme");
                      }}
                      className="w-full py-3.5 px-5 rounded-xl font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.isDark ? "#241608" : "#F9F2E7",
                      }}
                    >
                      <span>Sepeti Tamamla</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        closeDrawer();
                        router.push("/sepet");
                      }}
                      className="w-full py-3 px-5 rounded-xl font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-opacity hover:opacity-85"
                      style={{
                        backgroundColor: theme.bg,
                        color: theme.text,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      <ShoppingBag className="w-4 h-4" style={{ color: theme.accent }} />
                      <span>Sepete Git</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppCartOrder}
                      className="w-full py-3 px-5 rounded-xl font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 bg-[#25D366] text-[#0B2E17] transition-transform active:scale-[0.98]"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" />
                      <span>WhatsApp ile Hızlı Sipariş</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="submit"
                      form="paytr-checkout-form"
                      disabled={loadingPaytr}
                      className="w-full py-3.5 px-5 rounded-xl font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-60"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.isDark ? "#241608" : "#F9F2E7",
                      }}
                    >
                      {loadingPaytr ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>PayTR Bağlanıyor...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          <span>PayTR Ödeme Adımına Geç</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppCartOrder}
                      className="w-full py-3 px-5 rounded-xl font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 bg-[#25D366] text-[#0B2E17]"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" />
                      <span>Bilgilerimle WhatsApp&apos;tan Sipariş Ver</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
