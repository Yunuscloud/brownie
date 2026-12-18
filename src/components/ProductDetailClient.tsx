"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CreditCard,
  MessageCircle,
  Ruler,
  ShoppingBag,
  Sparkles,
  Truck,
  ZoomIn,
  X,
  Heart,
  Share2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/context/StoreContext";
import { buildSingleProductWhatsAppUrl } from "@/lib/whatsapp";
import { createOrder } from "@/lib/firestoreService";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  productId: string;
}

export function ProductDetailClient({ productId }: ProductDetailClientProps) {
  const {
    products,
    loadingProducts,
    settings,
    layout,
    getBrandTheme,
    addToCart,
    setActiveBrand,
    isFavorite,
    toggleFavorite,
  } = useStore();

  const product: Product | undefined = useMemo(
    () => products.find((p) => p.id === productId || p.slug === productId),
    [products, productId]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, string>
  >({});
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveBrand(product.brand);
    setSelectedImageIdx(0);
    const defaults: Record<string, string> = {};
    product.variants?.forEach((v) => {
      if (v.options[0]) defaults[v.name] = v.options[0];
    });
    setSelectedVariants(defaults);
  }, [product, setActiveBrand]);

  const imageCount = product?.images.length || 1;

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
      if (e.key === "ArrowRight")
        setSelectedImageIdx((prev) => (prev + 1) % imageCount);
      if (e.key === "ArrowLeft")
        setSelectedImageIdx((prev) => (prev - 1 + imageCount) % imageCount);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen, imageCount]);

  if (!product && loadingProducts) {
    return (
      <div className="min-h-screen bg-[#241608] text-[#F8F6F2] flex items-center justify-center p-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/5] rounded-3xl bg-[#2F1E0E]" />
          <div className="lg:col-span-5 space-y-4 pt-4">
            <div className="h-4 w-32 rounded bg-[#2F1E0E]" />
            <div className="h-10 w-3/4 rounded bg-[#2F1E0E]" />
            <div className="h-8 w-40 rounded bg-[#2F1E0E]" />
            <div className="h-24 w-full rounded bg-[#2F1E0E]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#241608] text-[#F8F6F2] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-serif text-3xl">Ürün Bulunamadı</p>
        <p className="text-sm text-[#B5A592]">
          Aradığınız ürün yayından kaldırılmış veya taşınmış olabilir.
        </p>
        <Link
          href="/"
          className="px-6 py-3 rounded-full bg-[#C5A059] text-[#241608] text-xs font-semibold uppercase tracking-[0.18em]"
        >
          Vitrine Dön
        </Link>
      </div>
    );
  }

  const theme = getBrandTheme(product.brand);
  const favorited = isFavorite(product.id);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    if (!shareUrl) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${product.title} | ${theme.displayName}`,
          text: product.description,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // ignore
    }
  };
  const images =
    product.images.length > 0
      ? product.images
      : [
          "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",
        ];
  const activeImage = images[selectedImageIdx] || images[0];

  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price;
  const effectivePrice = hasDiscount
    ? (product.discountPrice as number)
    : product.price;
  const outOfStock = product.stock <= 0;

  const relatedProducts = products
    .filter((p) => p.brand === product.brand && p.id !== product.id && p.active)
    .slice(0, 4);

  const handleWhatsAppOrder = async () => {
    const productUrl =
      typeof window !== "undefined" ? window.location.href : "";
    const url = buildSingleProductWhatsAppUrl({
      whatsappNumber: settings.whatsappNumber,
      product,
      selectedVariants,
      productUrl,
    });

    // Log WhatsApp order intent in Firestore / demo store
    createOrder({
      customerName: "WhatsApp Hızlı Sipariş",
      customerPhone: "WhatsApp üzerinden iletilecek",
      customerAddress: "WhatsApp üzerinden iletilecek",
      city: "-",
      items: [
        {
          productId: product.id,
          brand: product.brand,
          title: product.title,
          price: effectivePrice,
          image: images[0],
          quantity: 1,
          selectedVariants,
        },
      ],
      subtotal: effectivePrice,
      shippingCost:
        effectivePrice >= settings.freeShippingLimit ? 0 : settings.shippingFee,
      total:
        effectivePrice +
        (effectivePrice >= settings.freeShippingLimit
          ? 0
          : settings.shippingFee),
      paymentMethod: "whatsapp",
      paymentStatus: "pending_whatsapp",
      orderStatus: "preparing",
    }).catch(() => {});

    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleAddToCartAndCheckout = () => {
    if (outOfStock) return;
    addToCart(
      {
        productId: product.id,
        brand: product.brand,
        title: product.title,
        price: effectivePrice,
        image: images[0],
        quantity: 1,
        selectedVariants,
      },
      true
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div
      className="min-h-screen transition-colors duration-500 flex flex-col"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <Header brand={product.brand} />

      <main
        className="flex-1 mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12"
        style={{ maxWidth: `${layout.containerMaxWidth}px` }}
      >
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs opacity-75">
          <Link
            href={`/shop/${product.brand}`}
            className="inline-flex items-center gap-1.5 hover:opacity-100 transition-opacity"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{theme.displayName}</span>
          </Link>
          <span>/</span>
          <span>{product.category}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* LEFT: Multi-Photo Gallery with Zoom */}
          <div className="lg:col-span-7 space-y-4">
            <div
              onClick={() => setZoomOpen(true)}
              className="relative aspect-[4/5] sm:aspect-[4/4.5] w-full rounded-3xl overflow-hidden cursor-zoom-in group"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
              }}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImage}
                  src={activeImage}
                  alt={product.title}
                  initial={{ opacity: 0.3, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.2 }}
                  transition={{ duration: 0.35 }}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </AnimatePresence>

              <button
                type="button"
                aria-label="Yakınlaştır"
                className="absolute bottom-4 right-4 p-2.5 rounded-full backdrop-blur-md transition-transform group-hover:scale-110"
                style={{
                  backgroundColor: theme.isDark
                    ? "rgba(36, 22, 8, 0.8)"
                    : "rgba(249, 242, 231, 0.88)",
                  color: theme.accent,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => {
                  const isSelected = idx === selectedImageIdx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className="relative w-20 h-24 rounded-xl overflow-hidden shrink-0 transition-all"
                      style={{
                        border: isSelected
                          ? `2px solid ${theme.accent}`
                          : `1px solid ${theme.border}`,
                        opacity: isSelected ? 1 : 0.65,
                      }}
                    >
                      <img
                        src={img}
                        alt={`${product.title} görünüm ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: Details & Dual Order Actions */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold uppercase tracking-[0.2em]"
                  style={{ color: theme.accent }}
                >
                  {theme.displayName} • {product.category}
                </span>
                <div className="flex items-center gap-2">
                  {layout.showStockBadges &&
                    (outOfStock ? (
                      <span className="text-xs font-semibold text-red-400">
                        Stokta Yok
                      </span>
                    ) : (
                      <span className="text-xs opacity-75">
                        Stokta ({product.stock} adet)
                      </span>
                    ))}
                  <button
                    type="button"
                    onClick={() => toggleFavorite(product.id)}
                    aria-label={favorited ? "Favorilerden Çıkar" : "Favorilere Ekle"}
                    className="p-2 rounded-full transition-transform hover:scale-105"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                      color: favorited ? "#E11D48" : theme.text,
                    }}
                  >
                    <Heart className={`w-4 h-4 ${favorited ? "fill-current" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Ürünü Paylaş"
                    title={shareCopied ? "Link Kopyalandı!" : "Ürünü Paylaş"}
                    className="p-2 rounded-full transition-transform hover:scale-105"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                      color: shareCopied ? theme.accent : theme.text,
                    }}
                  >
                    {shareCopied ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
                {product.title}
              </h1>

              <div className="flex items-baseline gap-3 pt-1">
                <span className="text-2xl sm:text-3xl font-semibold">
                  {formatPrice(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span
                    className="text-base line-through opacity-55"
                    style={{ color: theme.muted }}
                  >
                    {formatPrice(product.price)}
                  </span>
                )}
              </div>
            </div>

            <p
              className="text-sm sm:text-base leading-relaxed"
              style={{ color: theme.muted }}
            >
              {product.description}
            </p>

            {/* Variant Selectors */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-4 pt-2">
                {product.variants.map((variant) => (
                  <div key={variant.name} className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-[0.14em] block">
                      {variant.name}:{" "}
                      <span style={{ color: theme.accent }}>
                        {selectedVariants[variant.name]}
                      </span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {variant.options.map((opt) => {
                        const chosen = selectedVariants[variant.name] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setSelectedVariants((prev) => ({
                                ...prev,
                                [variant.name]: opt,
                              }))
                            }
                            className="px-4 py-2 rounded-xl text-xs font-medium transition-all"
                            style={{
                              backgroundColor: chosen
                                ? theme.accent
                                : theme.surface,
                              color: chosen
                                ? theme.isDark
                                  ? "#241608"
                                  : "#F9F2E7"
                                : theme.text,
                              border: `1px solid ${
                                chosen ? theme.accent : theme.border
                              }`,
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* DUAL ORDER ACTIONS */}
            <div className="space-y-3 pt-3">
              {/* 1. PRIMARY BUTTON: WhatsApp Quick Order */}
              <button
                type="button"
                onClick={handleWhatsAppOrder}
                className="w-full py-4 px-6 rounded-2xl font-semibold text-sm tracking-[0.08em] uppercase flex items-center justify-center gap-3 shadow-xl transition-transform active:scale-[0.98] hover:brightness-105 bg-[#25D366] text-[#0B2E17]"
              >
                <MessageCircle className="w-5 h-5 fill-current" />
                <span>WhatsApp ile Hızlı Sipariş Ver</span>
              </button>

              {/* 2. SECONDARY BUTTON: Add to Cart / Credit Card (PayTR) */}
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCartAndCheckout}
                className="w-full py-4 px-6 rounded-2xl font-semibold text-sm tracking-[0.08em] uppercase flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: theme.isDark ? "#F8F6F2" : "#47190E",
                  color: theme.isDark ? "#241608" : "#F9F2E7",
                  border: `1px solid ${theme.accent}`,
                }}
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>Sepete Eklendi</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Sepete Ekle / Kredi Kartı ile Satın Al (PayTR)</span>
                  </>
                )}
              </button>
            </div>

            {/* Specs & Trust Box */}
            <div
              className="rounded-2xl p-5 space-y-3.5 text-xs sm:text-sm"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
              }}
            >
              {product.material && (
                <div className="flex items-start gap-3">
                  <Sparkles
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: theme.accent }}
                  />
                  <div>
                    <span className="font-semibold block">Materyal</span>
                    <span className="opacity-80">{product.material}</span>
                  </div>
                </div>
              )}

              {product.dimensions && (
                <div className="flex items-start gap-3">
                  <Ruler
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: theme.accent }}
                  />
                  <div>
                    <span className="font-semibold block">Ölçü &amp; Detay</span>
                    <span className="opacity-80">{product.dimensions}</span>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Truck
                  className="w-4 h-4 mt-0.5 shrink-0"
                  style={{ color: theme.accent }}
                />
                <div>
                  <span className="font-semibold block">Kargo &amp; Paketleme</span>
                  <span className="opacity-80">
                    Özel {theme.displayName} hediye kutusunda gönderilir.{" "}
                    {formatPrice(settings.freeShippingLimit)} üzeri ücretsiz kargo.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CreditCard
                  className="w-4 h-4 mt-0.5 shrink-0"
                  style={{ color: theme.accent }}
                />
                <div>
                  <span className="font-semibold block">Güvenli Ödeme</span>
                  <span className="opacity-80">
                    PayTR 256-bit SSL kredi kartı veya WhatsApp kapıda / havale desteği.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                Koleksiyondan Diğer Parçalar
              </h2>
              <Link
                href={`/shop/${product.brand}`}
                className="text-xs font-semibold uppercase tracking-[0.16em] underline underline-offset-4"
                style={{ color: theme.accent }}
              >
                Tümünü Gör
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-7">
              {relatedProducts.map((rel, i) => (
                <ProductCard key={rel.id} product={rel} index={i} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer brand={product.brand} />

      {/* Fullscreen Zoom Lightbox */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Kapat"
              className="absolute top-5 right-5 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="w-6 h-6" />
            </button>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIdx(
                      (prev) => (prev - 1 + images.length) % images.length
                    );
                  }}
                  aria-label="Önceki Görsel"
                  className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIdx((prev) => (prev + 1) % images.length);
                  }}
                  aria-label="Sonraki Görsel"
                  className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
            <img
              src={activeImage}
              alt={product.title}
              className="max-h-[90vh] max-w-[92vw] object-contain rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
