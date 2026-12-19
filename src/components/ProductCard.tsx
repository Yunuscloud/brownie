"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, ShoppingBag, Heart, Check } from "lucide-react";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/context/StoreContext";

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const [showSecondImage, setShowSecondImage] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const { addToCart, layout, copy, getBrandTheme, isFavorite, toggleFavorite } = useStore();
  const theme = getBrandTheme(product.brand);
  const favorited = isFavorite(product.id);

  const aspectClass =
    layout.cardAspectRatio === "1/1"
      ? "aspect-square"
      : layout.cardAspectRatio === "3/4"
      ? "aspect-[3/4]"
      : layout.cardAspectRatio === "4/3"
      ? "aspect-[4/3]"
      : "aspect-[4/5]";

  const primaryImage =
    product.images[0] ||
    "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80";
  const secondaryImage = product.images[1] || primaryImage;
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price;
  const effectivePrice = hasDiscount
    ? (product.discountPrice as number)
    : product.price;
  const outOfStock = product.stock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    const defaultVariants: Record<string, string> = {};
    product.variants?.forEach((v) => {
      if (v.options[0]) defaultVariants[v.name] = v.options[0];
    });
    addToCart({
      productId: product.id,
      brand: product.brand,
      title: product.title,
      price: effectivePrice,
      image: primaryImage,
      quantity: 1,
      selectedVariants: defaultVariants,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const hoverAnim = layout.cardHoverAnimation || "zoom";
  const btnAnim = layout.buttonHoverAnimation || "shine";
  const cardStyle = layout.cardStyle || "clean";

  const cardHoverClass =
    hoverAnim === "lift"
      ? "hover:-translate-y-2 hover:shadow-2xl"
      : hoverAnim === "glow"
      ? "hover:ring-2 hover:ring-[#C5A059]/60 hover:shadow-[0_0_28px_rgba(197,160,89,0.28)]"
      : hoverAnim === "tilt"
      ? "hover:-translate-y-1 hover:rotate-[0.6deg] hover:shadow-xl"
      : "";

  const imgHoverClass =
    hoverAnim === "minimal"
      ? ""
      : hoverAnim === "zoom"
      ? "group-hover:scale-108"
      : "group-hover:scale-104";

  const btnHoverClass =
    btnAnim === "scale"
      ? "hover:scale-[1.03]"
      : btnAnim === "lift"
      ? "hover:-translate-y-0.5 hover:shadow-lg"
      : btnAnim === "invert"
      ? "hover:opacity-90"
      : "hover:brightness-110";

  const hasCardFrame =
    cardStyle === "bordered" || cardStyle === "elevated" || layout.cardPadding > 0;
  const effectiveCardPadding =
    layout.cardPadding > 0 ? layout.cardPadding : hasCardFrame ? 10 : 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.06, 0.3) }}
      className={`group flex flex-col h-full transition-all duration-300 ${cardHoverClass}`}
      style={{
        padding: effectiveCardPadding > 0 ? `${effectiveCardPadding}px` : undefined,
        backgroundColor: hasCardFrame ? theme.surface : undefined,
        borderRadius: hasCardFrame ? `${layout.cardBorderRadius}px` : undefined,
        border: hasCardFrame ? `1px solid ${theme.border}` : undefined,
        boxShadow:
          cardStyle === "elevated"
            ? theme.isDark
              ? "0 14px 36px rgba(0,0,0,0.45)"
              : "0 14px 34px rgba(92,58,33,0.12)"
            : undefined,
      }}
    >
      <Link
        href={`/product/${product.id}`}
        onMouseEnter={() => setShowSecondImage(true)}
        onMouseLeave={() => setShowSecondImage(false)}
        className={`relative ${aspectClass} w-full overflow-hidden block transition-all duration-500`}
        style={{
          backgroundColor: theme.surface,
          border: `1px solid ${theme.border}`,
          borderRadius: `${layout.cardBorderRadius}px`,
        }}
      >
        {/* Primary Image */}
        <img
          src={primaryImage}
          alt={product.title}
          loading="lazy"
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
            showSecondImage && secondaryImage !== primaryImage
              ? "opacity-0 scale-105"
              : `opacity-100 ${imgHoverClass}`
          }`}
        />

        {/* Secondary Angle Image on Hover */}
        {secondaryImage !== primaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.title} - detay görünüm`}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
              showSecondImage ? "opacity-100 scale-105" : "opacity-0 scale-100"
            }`}
          />
        )}

        {/* Top Badges */}
        {layout.showStockBadges && (
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 z-10">
          <div className="flex flex-col gap-1.5">
            {hasDiscount && (
              <span
                className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.14em]"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isDark ? "#241608" : "#F9F2E7",
                }}
              >
                {copy.discountBadgeLabel || "Özel Fiyat"}
              </span>
            )}
            {product.featured && !hasDiscount && (
              <span
                className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.14em] backdrop-blur-md"
                style={{
                  backgroundColor: theme.isDark
                    ? "rgba(36, 22, 8, 0.72)"
                    : "rgba(249, 242, 231, 0.86)",
                  color: theme.accent,
                  border: `1px solid ${theme.border}`,
                }}
              >
                {copy.featuredBadgeLabel || "Öne Çıkan"}
              </span>
            )}
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(product.id);
              }}
              aria-label={favorited ? "Favorilerden Çıkar" : "Favorilere Ekle"}
              title={favorited ? "Favorilerden Çıkar" : "Favorilere Ekle"}
              className="p-2 rounded-full backdrop-blur-md transition-transform hover:scale-110"
              style={{
                backgroundColor: theme.isDark
                  ? "rgba(36, 22, 8, 0.72)"
                  : "rgba(249, 242, 231, 0.88)",
                border: `1px solid ${theme.border}`,
                color: favorited ? "#E11D48" : theme.text,
              }}
            >
              <Heart className={`w-3.5 h-3.5 ${favorited ? "fill-current" : ""}`} />
            </button>
            {outOfStock ? (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] bg-red-900/90 text-white">
                {copy.outOfStockLabel || "Tükendi"}
              </span>
            ) : product.stock <= 5 ? (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-medium backdrop-blur-md bg-black/55 text-[#F8F6F2]">
                Son {product.stock} adet
              </span>
            ) : null}
          </div>
        </div>
        )}

        {/* Bottom Quick Action Overlay */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          <span
            className="flex-1 py-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 backdrop-blur-md"
            style={{
              borderRadius: `${Math.min(layout.buttonBorderRadius, 16)}px`,
              backgroundColor: theme.isDark
                ? "rgba(36, 22, 8, 0.88)"
                : "rgba(249, 242, 231, 0.92)",
              color: theme.text,
              border: `1px solid ${theme.border}`,
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{copy.quickViewLabel || "İncele"}</span>
          </span>

          {!outOfStock && layout.showQuickAddButton && (
            <button
              type="button"
              onClick={handleQuickAdd}
              title="Sepete Ekle"
              className="p-2.5 transition-transform hover:scale-105"
              style={{
                borderRadius: `${Math.min(layout.buttonBorderRadius, 16)}px`,
                backgroundColor: theme.accent,
                color: theme.isDark ? "#241608" : "#F9F2E7",
              }}
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
          )}
        </div>
      </Link>

      {/* Product Info — Locked equal height & bottom-aligned price/CTA */}
      <div className="pt-3.5 px-0.5 flex flex-col flex-1 justify-between">
        <div className="space-y-1">
          <p
            className="text-[11px] uppercase tracking-[0.16em] font-medium truncate"
            style={{ color: theme.accent }}
          >
            {product.category}
          </p>

          <Link
            href={`/product/${product.id}`}
            className="block font-serif leading-snug font-medium line-clamp-2 hover:opacity-80 transition-opacity"
            style={{
              color: theme.text,
              fontSize: `${layout.cardTitleSize}px`,
              minHeight: `${Math.ceil(layout.cardTitleSize * 1.375 * 2)}px`,
            }}
          >
            {product.title}
          </Link>
        </div>

        <div className="mt-auto pt-2.5 space-y-2.5">
          <div className="flex items-baseline gap-2.5 min-h-[24px] flex-wrap">
            <span
              className="font-semibold tracking-wide"
              style={{ color: theme.text, fontSize: `${layout.cardPriceSize}px` }}
            >
              {formatPrice(effectivePrice)}
            </span>
            {hasDiscount && (
              <span
                className="text-xs line-through opacity-55"
                style={{ color: theme.muted }}
              >
                {formatPrice(product.price)}
              </span>
            )}
          </div>

          {/* Always-Visible Theme-Matched Add to Cart Button */}
          {layout.showQuickAddButton && (
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleQuickAdd}
              className={`w-full py-2.5 px-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed ${btnHoverClass}`}
              style={{
                borderRadius: `${Math.min(layout.buttonBorderRadius, 14)}px`,
                backgroundColor: outOfStock
                  ? theme.surface
                  : justAdded
                  ? theme.text
                  : theme.accent,
                color: outOfStock
                  ? theme.muted
                  : justAdded
                  ? theme.bg
                  : theme.isDark
                  ? "#241608"
                  : "#F9F2E7",
                border: `1px solid ${outOfStock ? theme.border : theme.accent}`,
              }}
            >
              {outOfStock ? (
                <span>{copy.outOfStockLabel || "Tükendi"}</span>
              ) : justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{copy.addedToCartLabel || "Sepete Eklendi"}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{copy.addToCartLabel || "Sepete Ekle"}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
