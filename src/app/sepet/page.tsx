"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Tag,
  Truck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const router = useRouter();
  const {
    activeBrand,
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartSubtotal,
    shippingCost,
    cartTotal,
    settings,
    layout,
    getBrandTheme,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    discountAmount,
  } = useStore();

  const theme = getBrandTheme(activeBrand);
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const freeShippingRemaining = Math.max(
    0,
    settings.freeShippingLimit - Math.max(0, cartSubtotal - discountAmount)
  );
  const freeShippingProgress = Math.min(
    100,
    settings.freeShippingLimit > 0
      ? Math.round(
          (Math.max(0, cartSubtotal - discountAmount) /
            settings.freeShippingLimit) *
            100
        )
      : 100
  );

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-500"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <Header brand={activeBrand} />

      <main
        className="flex-1 mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
        style={{ maxWidth: `${layout.containerMaxWidth}px` }}
      >
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <Link
              href={`/shop/${activeBrand}`}
              className="inline-flex items-center gap-1.5 text-xs opacity-75 hover:opacity-100 transition-opacity"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Alışverişe Devam Et</span>
            </Link>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
              Sepetim
            </h1>
          </div>

          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Sepetinizdeki tüm ürünleri temizlemek istiyor musunuz?")) {
                  clearCart();
                }
              }}
              className="text-xs underline opacity-70 hover:opacity-100 self-start sm:self-auto"
            >
              Sepeti Temizle
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div
            className="rounded-3xl p-12 sm:p-16 text-center flex flex-col items-center space-y-5"
            style={{
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
            }}
          >
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: theme.bg,
                border: `1px solid ${theme.border}`,
                color: theme.accent,
              }}
            >
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="space-y-2 max-w-md">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                Sepetiniz Şu An Boş
              </h2>
              <p className="text-sm opacity-75">
                Seçkin koleksiyonlarımızdan dilediğiniz parçaları sepetinize
                ekleyerek siparişinizi kolayca tamamlayabilirsiniz.
              </p>
            </div>
            <Link
              href={`/shop/${activeBrand}`}
              className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] transition-transform hover:scale-[1.02]"
              style={{
                borderRadius: `${layout.buttonBorderRadius}px`,
                backgroundColor: theme.accent,
                color: theme.isDark ? "#241608" : "#F9F2E7",
              }}
            >
              <span>Koleksiyonu Keşfet</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {/* Free Shipping Banner */}
              <div
                className="rounded-2xl p-4 sm:p-5 space-y-2.5"
                style={{
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Truck className="w-4 h-4" style={{ color: theme.accent }} />
                    {freeShippingRemaining === 0 ? (
                      <span style={{ color: theme.accent }}>
                        Tebrikler! Siparişiniz ücretsiz sigortalı kargo hakkı kazandı.
                      </span>
                    ) : (
                      <span>
                        Ücretsiz kargo için sepetinize{" "}
                        <strong style={{ color: theme.accent }}>
                          {formatPrice(freeShippingRemaining)}
                        </strong>{" "}
                        daha ekleyin.
                      </span>
                    )}
                  </span>
                  <span className="text-xs opacity-70 font-semibold">
                    %{freeShippingProgress}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full overflow-hidden"
                  style={{ backgroundColor: theme.bg }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${freeShippingProgress}%`,
                      backgroundColor: theme.accent,
                    }}
                  />
                </div>
              </div>

              {/* Items List */}
              {cart.map((item, idx) => {
                const itemBrandTheme = getBrandTheme(item.brand);
                return (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="rounded-2xl p-4 sm:p-5 flex gap-4 sm:gap-5 items-center transition-all"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <Link
                      href={`/product/${item.productId}`}
                      className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden shrink-0 block"
                      style={{
                        backgroundColor: theme.bg,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <span
                            className="text-[10px] font-semibold uppercase tracking-[0.16em] block"
                            style={{ color: theme.accent }}
                          >
                            {itemBrandTheme.displayName}
                          </span>
                          <Link
                            href={`/product/${item.productId}`}
                            className="font-serif text-base sm:text-lg font-semibold leading-snug hover:opacity-80 transition-opacity line-clamp-2"
                          >
                            {item.title}
                          </Link>
                          {Object.keys(item.selectedVariants).length > 0 && (
                            <p className="text-xs opacity-75">
                              {Object.entries(item.selectedVariants)
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(" • ")}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(idx)}
                          aria-label="Ürünü kaldır"
                          className="p-2 rounded-lg opacity-65 hover:opacity-100 transition-opacity"
                          style={{ backgroundColor: theme.bg }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div
                          className="inline-flex items-center rounded-xl overflow-hidden"
                          style={{
                            backgroundColor: theme.bg,
                            border: `1px solid ${theme.border}`,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => updateQuantity(idx, -1)}
                            aria-label="Adet azalt"
                            className="p-2.5 hover:opacity-75 transition-opacity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-4 text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(idx, 1)}
                            aria-label="Adet artır"
                            className="p-2.5 hover:opacity-75 transition-opacity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-base sm:text-lg font-semibold">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                          {item.quantity > 1 && (
                            <p className="text-[11px] opacity-65">
                              Birim: {formatPrice(item.price)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* RIGHT: Order Summary */}
            <aside
              className="lg:col-span-4 lg:sticky lg:top-28 rounded-3xl p-6 space-y-5"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
              }}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: theme.accent }} />
                <h2 className="font-serif text-xl font-semibold">
                  Sipariş Özeti
                </h2>
              </div>

              {/* Coupon Box */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider opacity-75 block">
                  İndirim Kodu
                </label>
                {appliedCoupon ? (
                  <div
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs"
                    style={{
                      backgroundColor: theme.bg,
                      border: `1px solid ${theme.accent}`,
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Tag className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>
                        {appliedCoupon.code} (
                        {appliedCoupon.type === "percentage"
                          ? `%${appliedCoupon.value}`
                          : formatPrice(appliedCoupon.value)}
                        )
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
                      placeholder="Kupon kodunuz"
                      className="flex-1 px-3.5 py-2.5 rounded-xl text-xs outline-none uppercase"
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
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider shrink-0"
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

              {/* Totals */}
              <div
                className="space-y-2.5 text-sm pt-4 border-t"
                style={{ borderColor: theme.border }}
              >
                <div className="flex justify-between opacity-80">
                  <span>Ara Toplam</span>
                  <span>{formatPrice(cartSubtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div
                    className="flex justify-between font-medium"
                    style={{ color: theme.accent }}
                  >
                    <span>Kupon İndirimi</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between opacity-80">
                  <span>Teslimat / Kargo</span>
                  <span>
                    {shippingCost === 0 ? "Ücretsiz" : formatPrice(shippingCost)}
                  </span>
                </div>
                <div
                  className="flex justify-between text-lg font-semibold pt-3 border-t"
                  style={{ borderColor: theme.border }}
                >
                  <span>Genel Toplam</span>
                  <span style={{ color: theme.accent }}>
                    {formatPrice(cartTotal)}
                  </span>
                </div>
              </div>

              {/* Primary CTA -> /odeme */}
              <button
                type="button"
                onClick={() => router.push("/odeme")}
                className="w-full py-4 px-6 font-semibold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 transition-transform active:scale-[0.98] shadow-xl"
                style={{
                  borderRadius: `${Math.min(layout.buttonBorderRadius, 16)}px`,
                  backgroundColor: theme.accent,
                  color: theme.isDark ? "#241608" : "#F9F2E7",
                }}
              >
                <span>Sepeti Tamamla</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] opacity-70 pt-1">
                <ShieldCheck className="w-4 h-4" style={{ color: theme.accent }} />
                <span>256-Bit SSL korumalı güvenli alışveriş</span>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer brand={activeBrand} />
    </div>
  );
}
