"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  ArrowLeft,
  Building2,
  AlertCircle,
  Loader2,
  Sparkles,
  Landmark,
  Copy,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { TURKEY_CITIES_SORTED } from "@/lib/turkeyLocations";
import { formatPrice } from "@/lib/utils";
import { buildCartWhatsAppUrl } from "@/lib/whatsapp";
import { createOrder } from "@/lib/firestoreService";

type CheckoutStep = 1 | 2 | 3;

export default function CheckoutPage() {
  const {
    activeBrand,
    cart,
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
    clearCart,
    hydrated,
  } = useStore();

  const theme = getBrandTheme(activeBrand);

  const [activeStep, setActiveStep] = useState<CheckoutStep>(1);

  // Step 1: Contact & Shipping Address
  const [email, setEmail] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [tcNo, setTcNo] = useState("");
  const [selectedCity, setSelectedCity] = useState("İstanbul");
  const [selectedDistrict, setSelectedDistrict] = useState("Beşiktaş");
  const [address, setAddress] = useState("");
  const [apartment, setApartment] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [phone, setPhone] = useState("");

  // Corporate & Billing options
  const [isCorporate, setIsCorporate] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [taxOffice, setTaxOffice] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingAddress, setBillingAddress] = useState("");

  // Step 2: Shipping
  const [shippingMethod, setShippingMethod] = useState<"standard" | "gift">(
    "standard"
  );

  // Step 3: Payment
  const ibanEnabled = settings.ibanInfo?.enabled ?? true;
  const [paymentMethod, setPaymentMethod] = useState<"iban" | "whatsapp" | "card">(
    ibanEnabled ? "iban" : "whatsapp"
  );
  const [ibanCopied, setIbanCopied] = useState(false);
  const [ibanSenderNote, setIbanSenderNote] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [orderCompleted, setOrderCompleted] = useState<{
    id: string;
    method: "iban" | "whatsapp";
    total: number;
    waUrl: string;
  } | null>(null);

  const handleCopyIban = async () => {
    const ibanText = settings.ibanInfo?.iban || "";
    if (!ibanText) return;
    try {
      await navigator.clipboard.writeText(ibanText.replace(/\s+/g, ""));
      setIbanCopied(true);
      setTimeout(() => setIbanCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  // Right Panel: Expandable Coupon & Order Note
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [orderNote, setOrderNote] = useState("");

  const currentCityObj = useMemo(
    () =>
      TURKEY_CITIES_SORTED.find((c) => c.name === selectedCity) ||
      TURKEY_CITIES_SORTED[0],
    [selectedCity]
  );

  const handleCityChange = (nextCity: string) => {
    setSelectedCity(nextCity);
    const found = TURKEY_CITIES_SORTED.find((c) => c.name === nextCity);
    setSelectedDistrict(found?.districts[0] || "");
  };

  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  const fullAddressLine = [
    address.trim(),
    apartment.trim(),
    postalCode.trim() ? `PK: ${postalCode.trim()}` : "",
    `${selectedDistrict} / ${selectedCity}`,
  ]
    .filter(Boolean)
    .join(", ");

  const estimatedTax = Math.round((cartTotal - cartTotal / 1.2) * 100) / 100;

  const inputStyle: React.CSSProperties = {
    backgroundColor: theme.surface,
    border: `1px solid ${theme.border}`,
    color: theme.text,
  };

  const primaryBtnStyle: React.CSSProperties = {
    backgroundColor: theme.accent,
    color: theme.isDark ? "#241608" : "#F9F2E7",
    borderRadius: `${Math.min(layout.buttonBorderRadius, 14)}px`,
  };

  const handleContinueToShipping = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !email.trim() ||
      !firstName.trim() ||
      !lastName.trim() ||
      !selectedCity ||
      !selectedDistrict ||
      !address.trim() ||
      !phone.trim()
    ) {
      setFormError(
        "Lütfen yıldızlı (*) zorunlu teslimat alanlarını eksiksiz doldurun."
      );
      return;
    }

    if (
      isCorporate &&
      (!companyName.trim() || !taxOffice.trim() || !taxNumber.trim())
    ) {
      setFormError(
        "Kurumsal fatura için şirket ünvanı, vergi dairesi ve vergi numarasını girin."
      );
      return;
    }

    setActiveStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCompleteOrder = async () => {
    setFormError(null);
    if (!agreedTerms) {
      setFormError(
        "Devam etmek için Mesafeli Satış Sözleşmesini onaylamalısınız."
      );
      return;
    }

    if (paymentMethod === "card") {
      setFormError(
        "Online kart ödeme (PayTR) entegrasyonu yakında aktif edilecektir. Şu an siparişinizi WhatsApp / Havale & EFT seçeneğiyle anında tamamlayabilirsiniz."
      );
      return;
    }

    setSubmitting(true);
    try {
      const extraNotes = [
        orderNote.trim(),
        paymentMethod === "iban"
          ? `Ödeme Yöntemi: IBAN / Havale (${settings.ibanInfo?.bankName || "Banka"})`
          : "",
        paymentMethod === "iban" && ibanSenderNote.trim()
          ? `Gönderen/Dekont Notu: ${ibanSenderNote.trim()}`
          : "",
        shippingMethod === "gift" ? "Özel Hediye Paketi İstendi" : "",
        tcNo.trim() ? `TC: ${tcNo.trim()}` : "",
        isCorporate
          ? `Kurumsal Fatura: ${companyName} / ${taxOffice} / VN: ${taxNumber}`
          : "",
        !billingSameAsShipping && billingAddress.trim()
          ? `Fatura Adresi: ${billingAddress.trim()}`
          : "",
        appliedCoupon
          ? `Kupon: ${appliedCoupon.code} (-${formatPrice(discountAmount)})`
          : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const finalMethod: "iban" | "whatsapp" =
        paymentMethod === "iban" ? "iban" : "whatsapp";

      const created = await createOrder({
        customerName: fullName,
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        customerAddress: fullAddressLine,
        city: `${selectedCity} / ${selectedDistrict}`,
        note: extraNotes || undefined,
        items: cart,
        subtotal: cartSubtotal,
        shippingCost,
        total: cartTotal,
        paymentMethod: finalMethod,
        paymentStatus:
          finalMethod === "iban" ? "pending_iban" : "pending_whatsapp",
        orderStatus: "preparing",
      });

      const waUrl = buildCartWhatsAppUrl({
        whatsappNumber: settings.whatsappNumber,
        items: cart,
        total: cartTotal,
        customer: {
          name: fullName,
          phone: phone.trim(),
          city: `${selectedCity} / ${selectedDistrict}`,
          address: fullAddressLine,
          note: extraNotes || undefined,
        },
      });

      const finalTotal = cartTotal;
      setOrderCompleted({
        id: created.id,
        method: finalMethod,
        total: finalTotal,
        waUrl,
      });
      if (finalMethod === "whatsapp") {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
      clearCart();
    } catch {
      setFormError(
        "Sipariş oluşturulurken bir hata oluştu. Lütfen tekrar deneyin."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (orderCompleted) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 sm:p-6 transition-colors duration-500"
        style={{ backgroundColor: theme.bg, color: theme.text }}
      >
        <div
          className="max-w-lg w-full text-center space-y-6 p-6 sm:p-10 rounded-3xl shadow-2xl"
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
          }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto"
            style={{
              backgroundColor: theme.bg,
              border: `1px solid ${theme.accent}`,
              color: theme.accent,
            }}
          >
            <Check className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
              Siparişiniz Alındı
            </h1>
            <p className="text-sm opacity-85">
              Sipariş numaranız:{" "}
              <strong style={{ color: theme.accent }}>{orderCompleted.id}</strong>
            </p>
            <p className="text-xs opacity-75 leading-relaxed">
              {orderCompleted.method === "iban"
                ? "Havale / EFT ödemenizi aşağıdaki IBAN bilgilerine gönderdikten sonra dekontunuzu WhatsApp üzerinden iletebilirsiniz."
                : "Teslimat bilgileriniz kaydedildi ve WhatsApp sipariş penceresi açıldı. Müşteri temsilcimiz en kısa sürede sizinle iletişime geçecektir."}
            </p>
          </div>

          {orderCompleted.method === "iban" && settings.ibanInfo && (
            <div
              className="text-left p-4 rounded-2xl space-y-2 text-xs"
              style={{
                backgroundColor: theme.bg,
                border: `1px solid ${theme.border}`,
              }}
            >
              <div className="flex justify-between gap-2">
                <span className="opacity-70">Banka:</span>
                <span className="font-semibold">{settings.ibanInfo.bankName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-70">Alıcı:</span>
                <span className="font-semibold">
                  {settings.ibanInfo.accountHolder}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-70">Tutar:</span>
                <span className="font-semibold" style={{ color: theme.accent }}>
                  {formatPrice(orderCompleted.total)}
                </span>
              </div>
              <div className="pt-1.5 flex items-center justify-between gap-2 border-t" style={{ borderColor: theme.border }}>
                <span className="font-mono text-[11px] sm:text-xs break-all font-semibold">
                  {settings.ibanInfo.iban}
                </span>
                <button
                  type="button"
                  onClick={handleCopyIban}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 inline-flex items-center gap-1"
                  style={primaryBtnStyle}
                >
                  {ibanCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{ibanCopied ? "Kopyalandı" : "Kopyala"}</span>
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            {orderCompleted.method === "iban" && (
              <a
                href={orderCompleted.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3.5 rounded-xl bg-[#25D366] text-[#0B2E17] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                <span>WhatsApp&apos;tan Dekont Gönder</span>
              </a>
            )}
            <Link
              href={`/shop/${activeBrand}`}
              className="inline-block px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] transition-transform hover:scale-[1.02]"
              style={primaryBtnStyle}
            >
              Alışverişe Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 transition-colors duration-500"
        style={{ backgroundColor: theme.bg, color: theme.text }}
      >
        <Loader2
          className="w-7 h-7 animate-spin"
          style={{ color: theme.accent }}
        />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-5 transition-colors duration-500"
        style={{ backgroundColor: theme.bg, color: theme.text }}
      >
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
        <h1 className="font-serif text-3xl font-semibold">
          Ödeme İçin Sepetiniz Boş
        </h1>
        <p className="text-sm opacity-75 max-w-md">
          Ödeme adımına geçebilmek için önce sepetinize ürün eklemeniz gerekir.
        </p>
        <Link
          href={`/shop/${activeBrand}`}
          className="px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em]"
          style={primaryBtnStyle}
        >
          Mağazaya Dön
        </Link>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen transition-colors duration-500"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-screen">
        {/* ==================== LEFT COLUMN: LUXURY 3-STEP CHECKOUT FORM ==================== */}
        <div className="lg:col-span-7 px-5 sm:px-10 lg:px-14 xl:px-20 py-8 sm:py-12 flex flex-col justify-between">
          <div className="max-w-xl w-full mx-auto lg:ml-auto lg:mr-0 space-y-8">
            {/* Top Brand Header */}
            <div className="flex items-center justify-between gap-4 pb-2">
              <Link
                href={`/shop/${activeBrand}`}
                className="h-10 w-36 inline-flex items-center justify-start"
              >
                <img
                  src={theme.logo}
                  alt={theme.displayName}
                  className="h-full w-full object-contain object-left"
                />
              </Link>

              <Link
                href="/sepet"
                className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100 transition-opacity"
              >
                <ArrowLeft className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                <span>Sepete Dön</span>
              </Link>
            </div>

            {formError && (
              <div
                className="p-4 rounded-2xl text-xs flex items-start gap-2.5"
                style={{
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.accent}`,
                }}
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: theme.accent }}
                />
                <span>{formError}</span>
              </div>
            )}

            {/* ==================== STEP 1: ADRES ==================== */}
            <section
              className="border-b pb-7"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center transition-colors"
                    style={
                      activeStep >= 1
                        ? {
                            backgroundColor: theme.accent,
                            color: theme.isDark ? "#241608" : "#F9F2E7",
                          }
                        : {
                            border: `1px solid ${theme.border}`,
                            color: theme.muted,
                          }
                    }
                  >
                    {activeStep > 1 ? <Check className="w-3.5 h-3.5" /> : "1"}
                  </span>
                  <h2 className="font-serif text-xl font-semibold">Adres</h2>
                </div>

                {activeStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="text-xs font-medium underline opacity-80 hover:opacity-100"
                    style={{ color: theme.accent }}
                  >
                    Düzenle
                  </button>
                )}
              </div>

              {activeStep > 1 ? (
                <div className="mt-3 pl-10 text-xs opacity-80 space-y-1">
                  <p className="font-semibold opacity-100">
                    {fullName} • {phone}
                  </p>
                  <p>{email}</p>
                  <p>{fullAddressLine}</p>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={handleContinueToShipping}
                  className="mt-6 pl-0 sm:pl-10 space-y-6"
                >
                  {/* İletişim Bilgileri */}
                  <div className="space-y-3">
                    <h3
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                      style={{ color: theme.accent }}
                    >
                      İletişim Bilgileri
                    </h3>
                    <div>
                      <label className="block text-[11px] font-medium opacity-75 mb-1">
                        E-Posta *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ornek@eposta.com"
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>
                    <label className="flex items-center gap-2.5 text-xs opacity-80 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={marketingOptIn}
                        onChange={(e) => setMarketingOptIn(e.target.checked)}
                        className="w-4 h-4 rounded"
                        style={{ accentColor: theme.accent }}
                      />
                      <span>
                        Yeni koleksiyonlardan ve özel tekliflerden haberdar et
                      </span>
                    </label>
                  </div>

                  {/* Teslimat Adresi */}
                  <div className="space-y-3.5">
                    <h3
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                      style={{ color: theme.accent }}
                    >
                      Teslimat Adresi
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium opacity-75 mb-1">
                          Ad *
                        </label>
                        <input
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Adınız"
                          className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium opacity-75 mb-1">
                          Soyad *
                        </label>
                        <input
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Soyadınız"
                          className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium opacity-75 mb-1">
                        TC Kimlik No (Opsiyonel)
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        value={tcNo}
                        onChange={(e) =>
                          setTcNo(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="11 haneli TC Kimlik Numarası"
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    {/* 81 İl & İlçe Seçimi */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium opacity-75 mb-1">
                          İl (81 İl) *
                        </label>
                        <select
                          required
                          value={selectedCity}
                          onChange={(e) => handleCityChange(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none cursor-pointer"
                          style={inputStyle}
                        >
                          {TURKEY_CITIES_SORTED.map((city) => (
                            <option
                              key={city.plate}
                              value={city.name}
                              style={{
                                backgroundColor: theme.bg,
                                color: theme.text,
                              }}
                            >
                              {city.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium opacity-75 mb-1">
                          İlçe *
                        </label>
                        <select
                          required
                          value={selectedDistrict}
                          onChange={(e) => setSelectedDistrict(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none cursor-pointer"
                          style={inputStyle}
                        >
                          {currentCityObj.districts.map((dist) => (
                            <option
                              key={dist}
                              value={dist}
                              style={{
                                backgroundColor: theme.bg,
                                color: theme.text,
                              }}
                            >
                              {dist}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium opacity-75 mb-1">
                        Adres *
                      </label>
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Mahalle, cadde, sokak, bina no"
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium opacity-75 mb-1">
                          Apartman, daire, vb.
                        </label>
                        <input
                          type="text"
                          value={apartment}
                          onChange={(e) => setApartment(e.target.value)}
                          placeholder="Kat, daire no"
                          className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium opacity-75 mb-1">
                          Posta Kodu
                        </label>
                        <input
                          type="text"
                          maxLength={5}
                          value={postalCode}
                          onChange={(e) =>
                            setPostalCode(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="Örn: 34353"
                          className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    {/* Telefon (+90 TR) */}
                    <div>
                      <label className="block text-[11px] font-medium opacity-75 mb-1">
                        Telefon *
                      </label>
                      <div
                        className="flex items-center rounded-xl overflow-hidden"
                        style={inputStyle}
                      >
                        <span
                          className="px-3 py-2.5 text-xs font-semibold shrink-0 select-none border-r"
                          style={{
                            borderColor: theme.border,
                            color: theme.accent,
                          }}
                        >
                          TR +90
                        </span>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="5XX XXX XX XX"
                          className="w-full px-3.5 py-2.5 text-sm outline-none bg-transparent"
                          style={{ color: theme.text }}
                        />
                      </div>
                    </div>

                    {/* Kurumsal Fatura & Fatura Adresi */}
                    <div className="space-y-2.5 pt-2">
                      <label className="flex items-center gap-2.5 text-xs opacity-85 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isCorporate}
                          onChange={(e) => setIsCorporate(e.target.checked)}
                          className="w-4 h-4 rounded"
                          style={{ accentColor: theme.accent }}
                        />
                        <span className="inline-flex items-center gap-1.5">
                          <Building2
                            className="w-3.5 h-3.5"
                            style={{ color: theme.accent }}
                          />
                          Kurumsal fatura
                        </span>
                      </label>

                      {isCorporate && (
                        <div
                          className="p-4 rounded-2xl space-y-3"
                          style={{
                            backgroundColor: theme.surface,
                            border: `1px solid ${theme.border}`,
                          }}
                        >
                          <input
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="Şirket Ünvanı *"
                            className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                            style={{
                              backgroundColor: theme.bg,
                              border: `1px solid ${theme.border}`,
                              color: theme.text,
                            }}
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={taxOffice}
                              onChange={(e) => setTaxOffice(e.target.value)}
                              placeholder="Vergi Dairesi *"
                              className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                              style={{
                                backgroundColor: theme.bg,
                                border: `1px solid ${theme.border}`,
                                color: theme.text,
                              }}
                            />
                            <input
                              type="text"
                              value={taxNumber}
                              onChange={(e) => setTaxNumber(e.target.value)}
                              placeholder="Vergi Numarası *"
                              className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                              style={{
                                backgroundColor: theme.bg,
                                border: `1px solid ${theme.border}`,
                                color: theme.text,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      <label className="flex items-center gap-2.5 text-xs opacity-85 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={billingSameAsShipping}
                          onChange={(e) =>
                            setBillingSameAsShipping(e.target.checked)
                          }
                          className="w-4 h-4 rounded"
                          style={{ accentColor: theme.accent }}
                        />
                        <span>Fatura adresim teslimat adresimle aynı</span>
                      </label>

                      {!billingSameAsShipping && (
                        <textarea
                          rows={2}
                          value={billingAddress}
                          onChange={(e) => setBillingAddress(e.target.value)}
                          placeholder="Açık fatura adresinizi yazın..."
                          className="w-full px-3.5 py-2.5 rounded-xl text-xs outline-none resize-none"
                          style={inputStyle}
                        />
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 text-xs font-semibold uppercase tracking-[0.16em] transition-transform active:scale-[0.99] shadow-lg"
                    style={primaryBtnStyle}
                  >
                    Kargo ile Devam Et
                  </button>
                </form>
              )}
            </section>

            {/* ==================== STEP 2: KARGO ==================== */}
            <section
              className="border-b pb-7"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center transition-colors"
                    style={
                      activeStep >= 2
                        ? {
                            backgroundColor: theme.accent,
                            color: theme.isDark ? "#241608" : "#F9F2E7",
                          }
                        : {
                            border: `1px solid ${theme.border}`,
                            color: theme.muted,
                          }
                    }
                  >
                    {activeStep > 2 ? <Check className="w-3.5 h-3.5" /> : "2"}
                  </span>
                  <h2
                    className={`font-serif text-xl font-semibold ${
                      activeStep >= 2 ? "opacity-100" : "opacity-50"
                    }`}
                  >
                    Kargo
                  </h2>
                </div>

                {activeStep > 2 && (
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="text-xs font-medium underline opacity-80 hover:opacity-100"
                    style={{ color: theme.accent }}
                  >
                    Düzenle
                  </button>
                )}
              </div>

              {activeStep > 2 && (
                <p className="mt-2 pl-10 text-xs opacity-75">
                  {shippingMethod === "gift"
                    ? "Sigortalı Kargo + Özel Hediye Paketi"
                    : "Standart Sigortalı Kargo"}{" "}
                  • {shippingCost === 0 ? "Ücretsiz" : formatPrice(shippingCost)}
                </p>
              )}

              {activeStep === 2 && (
                <div className="mt-5 pl-0 sm:pl-10 space-y-4">
                  <label
                    className="flex items-center justify-between gap-4 p-4 rounded-2xl cursor-pointer transition-all"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${
                        shippingMethod === "standard"
                          ? theme.accent
                          : theme.border
                      }`,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === "standard"}
                        onChange={() => setShippingMethod("standard")}
                        style={{ accentColor: theme.accent }}
                      />
                      <div>
                        <p className="text-sm font-semibold">
                          Standart Sigortalı Kargo
                        </p>
                        <p className="text-xs opacity-70">
                          1-3 iş günü içinde {selectedCity} / {selectedDistrict}{" "}
                          adresine güvenli teslimat
                        </p>
                      </div>
                    </div>
                    <span
                      className="text-sm font-semibold shrink-0"
                      style={{ color: theme.accent }}
                    >
                      {shippingCost === 0 ? "Ücretsiz" : formatPrice(shippingCost)}
                    </span>
                  </label>

                  <label
                    className="flex items-center justify-between gap-4 p-4 rounded-2xl cursor-pointer transition-all"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${
                        shippingMethod === "gift" ? theme.accent : theme.border
                      }`,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === "gift"}
                        onChange={() => setShippingMethod("gift")}
                        style={{ accentColor: theme.accent }}
                      />
                      <div>
                        <p className="text-sm font-semibold">
                          Özel {theme.displayName} Hediye Paketi ile Kargo
                        </p>
                        <p className="text-xs opacity-70">
                          Lüks kutu &amp; kurdele ambalajı dahil (Ücretsiz)
                        </p>
                      </div>
                    </div>
                    <span
                      className="text-sm font-semibold shrink-0"
                      style={{ color: theme.accent }}
                    >
                      {shippingCost === 0 ? "Ücretsiz" : formatPrice(shippingCost)}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className="w-full py-3.5 px-6 text-xs font-semibold uppercase tracking-[0.16em] transition-transform active:scale-[0.99] shadow-lg"
                    style={primaryBtnStyle}
                  >
                    Ödeme ile Devam Et
                  </button>
                </div>
              )}
            </section>

            {/* ==================== STEP 3: ÖDEME ==================== */}
            <section className="pb-4">
              <div className="flex items-center gap-3">
                <span
                  className="w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center transition-colors"
                  style={
                    activeStep === 3
                      ? {
                          backgroundColor: theme.accent,
                          color: theme.isDark ? "#241608" : "#F9F2E7",
                        }
                      : {
                          border: `1px solid ${theme.border}`,
                          color: theme.muted,
                        }
                  }
                >
                  3
                </span>
                <h2
                  className={`font-serif text-xl font-semibold ${
                    activeStep === 3 ? "opacity-100" : "opacity-50"
                  }`}
                >
                  Ödeme
                </h2>
              </div>

              {activeStep === 3 && (
                <div className="mt-5 pl-0 sm:pl-10 space-y-4">
                  {/* Option 1: IBAN / Havale & EFT */}
                  {ibanEnabled && (
                    <div
                      className="rounded-2xl transition-all overflow-hidden"
                      style={{
                        backgroundColor: theme.surface,
                        border: `1px solid ${
                          paymentMethod === "iban" ? theme.accent : theme.border
                        }`,
                      }}
                    >
                      <label className="flex items-start gap-3 p-4 cursor-pointer">
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === "iban"}
                          onChange={() => {
                            setPaymentMethod("iban");
                            setFormError(null);
                          }}
                          className="mt-1"
                          style={{ accentColor: theme.accent }}
                        />
                        <div className="space-y-1 flex-1 min-w-0">
                          <p className="text-sm font-semibold flex items-center gap-2 flex-wrap">
                            <Landmark
                              className="w-4 h-4 shrink-0"
                              style={{ color: theme.accent }}
                            />
                            <span>IBAN / Havale &amp; EFT ile Ödeme</span>
                          </p>
                          <p className="text-xs opacity-75 leading-relaxed">
                            Banka hesabımıza Havale veya EFT yaparak güvenli şekilde
                            ödemenizi tamamlayın.
                          </p>
                        </div>
                      </label>

                      {paymentMethod === "iban" && (
                        <div
                          className="px-4 pb-4 pt-3 border-t space-y-3 text-xs"
                          style={{ borderColor: theme.border }}
                        >
                          <div
                            className="p-3.5 rounded-xl space-y-2"
                            style={{
                              backgroundColor: theme.bg,
                              border: `1px solid ${theme.border}`,
                            }}
                          >
                            <div className="flex justify-between gap-2">
                              <span className="opacity-70">Banka Adı:</span>
                              <span className="font-semibold text-right">
                                {settings.ibanInfo?.bankName || "Banka Bilgisi"}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="opacity-70">Alıcı Ad Soyad:</span>
                              <span className="font-semibold text-right">
                                {settings.ibanInfo?.accountHolder ||
                                  settings.storeName}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="opacity-70">Ödenecek Tutar:</span>
                              <span
                                className="font-bold"
                                style={{ color: theme.accent }}
                              >
                                {formatPrice(cartTotal)}
                              </span>
                            </div>
                            <div
                              className="pt-2 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              style={{ borderColor: theme.border }}
                            >
                              <span className="font-mono text-[11px] sm:text-xs font-semibold break-all">
                                {settings.ibanInfo?.iban ||
                                  "TR00 0000 0000 0000 0000 0000 00"}
                              </span>
                              <button
                                type="button"
                                onClick={handleCopyIban}
                                className="px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                                style={primaryBtnStyle}
                              >
                                {ibanCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Kopyalandı</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>IBAN Kopyala</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {settings.ibanInfo?.note && (
                            <p className="text-[11px] opacity-80 leading-relaxed">
                              {settings.ibanInfo.note}
                            </p>
                          )}

                          <div>
                            <label className="block text-[11px] opacity-75 mb-1">
                              Gönderen Ad Soyad / Dekont Notu (Opsiyonel)
                            </label>
                            <input
                              type="text"
                              value={ibanSenderNote}
                              onChange={(e) => setIbanSenderNote(e.target.value)}
                              placeholder="Örn: Havale farklı hesaptan gönderildi..."
                              className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                              style={{
                                backgroundColor: theme.bg,
                                border: `1px solid ${theme.border}`,
                                color: theme.text,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Option 2: WhatsApp Quick Order */}
                  <label
                    className="flex items-start gap-3 p-4 rounded-2xl cursor-pointer transition-all"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${
                        paymentMethod === "whatsapp" ? theme.accent : theme.border
                      }`,
                    }}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === "whatsapp"}
                      onChange={() => {
                        setPaymentMethod("whatsapp");
                        setFormError(null);
                      }}
                      className="mt-1"
                      style={{ accentColor: theme.accent }}
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-[#25D366]" />
                        <span>WhatsApp ile Hızlı Sipariş</span>
                      </p>
                      <p className="text-xs opacity-75 leading-relaxed">
                        Siparişiniz tüm adres bilgilerinizle birlikte sisteme
                        kaydedilir ve WhatsApp sipariş hattımıza anında iletilir.
                      </p>
                    </div>
                  </label>

                  <label
                    className="flex items-start gap-3 p-4 rounded-2xl cursor-not-allowed opacity-60 transition-all"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <input
                      type="radio"
                      name="payment"
                      disabled
                      checked={false}
                      onChange={() => {}}
                      className="mt-1 cursor-not-allowed"
                      style={{ accentColor: theme.accent }}
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold flex items-center gap-2 flex-wrap">
                        <CreditCard
                          className="w-4 h-4"
                          style={{ color: theme.accent }}
                        />
                        <span>Kredi / Banka Kartı (PayTR)</span>
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                          style={{
                            backgroundColor: theme.bg,
                            color: theme.accent,
                            border: `1px solid ${theme.border}`,
                          }}
                        >
                          Yakında Aktif Olacak
                        </span>
                      </p>
                      <p className="text-xs opacity-75 leading-relaxed">
                        PayTR sanal POS entegrasyonu tamamlandığında tek çekim ve
                        taksitli ödeme bu adımda aktif olacaktır. Şu an yukarıdaki
                        IBAN veya WhatsApp seçeneğiyle siparişinizi hemen
                        tamamlayabilirsiniz.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs opacity-85 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded"
                      style={{ accentColor: theme.accent }}
                    />
                    <span className="leading-relaxed">
                      <Link
                        href="/mesafeli-satis"
                        target="_blank"
                        className="underline"
                        style={{ color: theme.accent }}
                      >
                        Mesafeli Satış Sözleşmesi
                      </Link>
                      &apos;ni ve{" "}
                      <Link
                        href="/iade-ve-degisim"
                        target="_blank"
                        className="underline"
                        style={{ color: theme.accent }}
                      >
                        İade &amp; Değişim Koşulları
                      </Link>
                      &apos;nı okudum, onaylıyorum.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCompleteOrder}
                    className="w-full py-4 px-6 text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-60 shadow-xl"
                    style={primaryBtnStyle}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sipariş Oluşturuluyor...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Siparişi Tamamla ({formatPrice(cartTotal)})</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Bottom Legal Links */}
          <footer
            className="max-w-xl w-full mx-auto lg:ml-auto lg:mr-0 pt-8 mt-8 border-t flex flex-wrap items-center justify-center gap-3 text-[11px] opacity-65"
            style={{ borderColor: theme.border }}
          >
            <Link href="/iade-ve-degisim" className="hover:opacity-100">
              Para İade Politikası
            </Link>
            <span>•</span>
            <Link href="/kvkk" className="hover:opacity-100">
              Gizlilik Politikası
            </Link>
            <span>•</span>
            <Link href="/mesafeli-satis" className="hover:opacity-100">
              Mesafeli Satış Sözleşmesi
            </Link>
          </footer>
        </div>

        {/* ==================== RIGHT COLUMN: LUXURY STICKY ORDER SUMMARY ==================== */}
        <aside
          className="lg:col-span-5 border-t lg:border-t-0 lg:border-l px-5 sm:px-10 lg:px-12 py-8 sm:py-12"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
        >
          <div className="max-w-md w-full mx-auto lg:mr-auto lg:ml-0 lg:sticky lg:top-10 space-y-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: theme.accent }} />
              <h3 className="font-serif text-xl font-semibold">
                Sipariş Özeti
              </h3>
            </div>

            {/* Cart Items */}
            <div className="space-y-4">
              {cart.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative w-14 h-16 shrink-0">
                      <div
                        className="w-full h-full rounded-xl overflow-hidden"
                        style={{
                          backgroundColor: theme.bg,
                          border: `1px solid ${theme.border}`,
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span
                        className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shadow z-10"
                        style={{
                          backgroundColor: theme.accent,
                          color: theme.isDark ? "#241608" : "#F9F2E7",
                        }}
                      >
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-serif text-sm font-semibold line-clamp-2 leading-snug">
                        {item.title}
                      </p>
                      {Object.keys(item.selectedVariants).length > 0 && (
                        <p className="text-[11px] opacity-70 mt-0.5">
                          {Object.values(item.selectedVariants).join(" / ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-semibold shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Subtotals */}
            <div
              className="border-t pt-5 space-y-2.5 text-sm"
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
                  <span>İndirim ({appliedCoupon?.code})</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between opacity-80">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                  <span>Teslimat / Kargo</span>
                </span>
                <span>
                  {shippingCost === 0 ? "Ücretsiz" : formatPrice(shippingCost)}
                </span>
              </div>
            </div>

            {/* Expandable Coupon & Order Note */}
            <div
              className="border-t pt-4 space-y-3"
              style={{ borderColor: theme.border }}
            >
              <div>
                <button
                  type="button"
                  onClick={() => setCouponOpen((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-wider py-1"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                    <span>İndirim kodu ekle</span>
                  </span>
                  {couponOpen ? (
                    <ChevronUp className="w-4 h-4 opacity-70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 opacity-70" />
                  )}
                </button>

                {(couponOpen || appliedCoupon) && (
                  <div className="mt-2.5 space-y-2">
                    {appliedCoupon ? (
                      <div
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs"
                        style={{
                          backgroundColor: theme.bg,
                          border: `1px solid ${theme.accent}`,
                        }}
                      >
                        <span
                          className="font-semibold"
                          style={{ color: theme.accent }}
                        >
                          {appliedCoupon.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            removeCoupon();
                            setCouponFeedback(null);
                          }}
                          className="underline text-[11px] opacity-80 hover:opacity-100"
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
                          placeholder="Kupon kodunu girin"
                          className="flex-1 px-3 py-2 rounded-xl text-xs uppercase outline-none"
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
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider"
                          style={primaryBtnStyle}
                        >
                          Uygula
                        </button>
                      </div>
                    )}
                    {couponFeedback && (
                      <p
                        className={`text-[11px] ${
                          couponFeedback.ok
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}
                      >
                        {couponFeedback.message}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setNoteOpen((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-wider py-1"
                >
                  <span>Sipariş notu ekle</span>
                  {noteOpen ? (
                    <ChevronUp className="w-4 h-4 opacity-70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 opacity-70" />
                  )}
                </button>
                {noteOpen && (
                  <textarea
                    rows={2}
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="Özel hediye kartı mesajınız veya teslimat notunuz..."
                    className="mt-2 w-full px-3 py-2 rounded-xl text-xs outline-none resize-none"
                    style={{
                      backgroundColor: theme.bg,
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Grand Total */}
            <div
              className="border-t pt-5"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-lg font-semibold">Toplam</span>
                <div className="text-right">
                  <p
                    className="text-2xl font-bold"
                    style={{ color: theme.accent }}
                  >
                    {formatPrice(cartTotal)}
                  </p>
                  <p className="text-[11px] opacity-60">
                    KDV dahil ({formatPrice(estimatedTax)})
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 text-center text-[11px] opacity-60">
              {settings.storeName || theme.displayName} • Güvenli Alışveriş
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
