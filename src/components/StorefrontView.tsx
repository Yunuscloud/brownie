"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
import { BrandId } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/context/StoreContext";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ProductCard } from "./ProductCard";
import { HeroSlider } from "./HeroSlider";

interface StorefrontViewProps {
  brand: BrandId;
}

export function StorefrontView({ brand }: StorefrontViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    products,
    loadingProducts,
    setActiveBrand,
    layout,
    copy,
    getBrandTheme,
    favorites,
  } = useStore();
  const theme = getBrandTheme(brand);

  const initialCategory =
    searchParams.get("category") || theme.allCategoryLabel;

  const [selectedCategory, setSelectedCategory] =
    useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  useEffect(() => {
    setActiveBrand(brand);
  }, [brand, setActiveBrand]);

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat && theme.categories.includes(paramCat)) {
      setSelectedCategory(paramCat);
    } else {
      setSelectedCategory(theme.allCategoryLabel);
    }
  }, [brand, searchParams, theme.allCategoryLabel, theme.categories]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.brand === brand && p.active);

    if (showFavoritesOnly) {
      list = list.filter((p) => favorites.includes(p.id));
    }

    if (selectedCategory !== theme.allCategoryLabel) {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") {
      list = [...list].sort(
        (a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price)
      );
    } else if (sortBy === "price-desc") {
      list = [...list].sort(
        (a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price)
      );
    } else {
      list = [...list].sort(
        (a, b) => Number(b.featured) - Number(a.featured)
      );
    }

    return list;
  }, [
    products,
    brand,
    selectedCategory,
    theme.allCategoryLabel,
    searchQuery,
    sortBy,
    showFavoritesOnly,
    favorites,
  ]);

  return (
    <div
      className="min-h-screen transition-colors duration-500 flex flex-col"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <Header
        brand={brand}
        showFavoritesOnly={showFavoritesOnly}
        onToggleFavoritesOnly={() => setShowFavoritesOnly((v) => !v)}
      />

      <main className="flex-1">
        {/* Top Clickable Hero Slides (Managed from Admin -> Tema & Görünüm -> Slaytlar) */}
        {!searchQuery.trim() && !showFavoritesOnly && (
          <HeroSlider
            brand={brand}
            onSelectCategory={(cat) => setSelectedCategory(cat)}
          />
        )}

        {/* Editorial Hero Banner */}
        <section
          data-studio-section="hero"
          className="relative overflow-hidden border-b"
          style={{ borderColor: theme.border }}
        >
          {(layout.heroStyle || "editorial") !== "minimal" && (
            <>
              <div
                className="absolute inset-0 bg-cover bg-center transition-opacity duration-300"
                style={{
                  backgroundImage: `url(${theme.heroImage})`,
                  opacity: Math.max(0, Math.min(100, theme.heroImageOpacity ?? 22)) / 100,
                }}
              />
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  background: theme.isDark
                    ? `linear-gradient(135deg, rgba(36,22,8,${Math.min(
                        0.98,
                        ((theme.heroOverlayOpacity ?? 82) + 8) / 100
                      ).toFixed(2)}) 0%, rgba(47,30,14,${Math.max(
                        0,
                        ((theme.heroOverlayOpacity ?? 82) - 8) / 100
                      ).toFixed(2)}) 100%)`
                    : `linear-gradient(135deg, rgba(249,242,231,${Math.min(
                        0.98,
                        ((theme.heroOverlayOpacity ?? 82) + 8) / 100
                      ).toFixed(2)}) 0%, rgba(241,230,214,${Math.max(
                        0,
                        ((theme.heroOverlayOpacity ?? 82) - 8) / 100
                      ).toFixed(2)}) 100%)`,
                }}
              />
            </>
          )}

          <div
            className="relative z-10 mx-auto px-4 sm:px-6 lg:px-8"
            style={{
              maxWidth: `${layout.containerMaxWidth}px`,
              paddingTop: `${layout.heroPaddingY}px`,
              paddingBottom: `${layout.heroPaddingY}px`,
            }}
          >
            <motion.div
              key={brand}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={`max-w-2xl space-y-4 ${
                layout.heroStyle === "centered"
                  ? "mx-auto text-center flex flex-col items-center"
                  : ""
              }`}
            >
              <h1
                className="font-serif font-medium tracking-tight leading-[1.12]"
                style={{
                  fontSize: `clamp(26px, 5.5vw, ${layout.heroTitleSize}px)`,
                }}
              >
                {theme.tagline}
              </h1>

              <p
                className="text-sm sm:text-[15px] leading-relaxed max-w-xl"
                style={{ color: theme.muted }}
              >
                {theme.description}
              </p>
            </motion.div>
          </div>
        </section>

        {/* Editorial Showcase Collage (Managed live from Admin Theme Studio -> Görsel Vitrini) */}
        {theme.showShowcase &&
          theme.showcaseTiles &&
          theme.showcaseTiles.length > 0 &&
          !searchQuery.trim() &&
          !showFavoritesOnly &&
          selectedCategory === theme.allCategoryLabel && (
            <section
              data-studio-section="showcase"
              className="mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-2"
              style={{ maxWidth: `${layout.containerMaxWidth}px` }}
            >
              {theme.showcaseTitle && (
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight">
                    {theme.showcaseTitle}
                  </h2>
                  <span
                    className="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-75"
                    style={{ color: theme.accent }}
                  >
                    {theme.displayName}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4">
                {theme.showcaseTiles.map((tile, idx) => {
                  const total = theme.showcaseTiles!.length;
                  const spanClass =
                    total === 1
                      ? "md:col-span-12 aspect-[16/7]"
                      : total === 2
                      ? "md:col-span-6 aspect-[16/10]"
                      : total === 3
                      ? idx === 0
                        ? "md:col-span-6 md:row-span-2 aspect-[4/3] md:aspect-auto md:min-h-[340px]"
                        : "md:col-span-6 aspect-[16/8] md:min-h-[162px]"
                      : "md:col-span-6 lg:col-span-3 aspect-[4/3]";

                  const textPos = tile.textPosition || "bottom-left";
                  const posClasses =
                    textPos === "top-left"
                      ? "justify-start items-start text-left"
                      : textPos === "top-center"
                      ? "justify-start items-center text-center"
                      : textPos === "top-right"
                      ? "justify-start items-end text-right"
                      : textPos === "center"
                      ? "justify-center items-center text-center"
                      : textPos === "bottom-center"
                      ? "justify-end items-center text-center"
                      : textPos === "bottom-right"
                      ? "justify-end items-end text-right"
                      : "justify-end items-start text-left";

                  const fontClass =
                    tile.fontFamily === "sans"
                      ? "font-sans"
                      : tile.fontFamily === "mono"
                      ? "font-mono"
                      : "font-serif";

                  const overlayStrength =
                    Math.max(
                      0,
                      Math.min(
                        95,
                        tile.overlayOpacity ??
                          theme.showcaseOverlayOpacity ??
                          78
                      )
                    ) / 100;

                  const overlayGradient = textPos.startsWith("top")
                    ? `linear-gradient(0deg, rgba(0,0,0,0.04) 30%, rgba(18,10,4,${overlayStrength.toFixed(2)}) 100%)`
                    : textPos === "center"
                    ? `radial-gradient(circle, rgba(18,10,4,${overlayStrength.toFixed(2)}) 0%, rgba(18,10,4,${(overlayStrength * 0.55).toFixed(2)}) 100%)`
                    : `linear-gradient(180deg, rgba(0,0,0,0.04) 30%, rgba(18,10,4,${overlayStrength.toFixed(2)}) 100%)`;

                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => {
                        const rawLink = (tile.linkUrl || "").trim();
                        if (rawLink) {
                          const normalized =
                            rawLink.startsWith("/") ||
                            /^https?:\/\//i.test(rawLink) ||
                            rawLink.startsWith("mailto:") ||
                            rawLink.startsWith("tel:")
                              ? rawLink
                              : `https://${rawLink}`;
                          if (/^https?:\/\//i.test(normalized)) {
                            window.open(
                              normalized,
                              "_blank",
                              "noopener,noreferrer"
                            );
                          } else {
                            router.push(normalized);
                          }
                          return;
                        }
                        if (
                          tile.category &&
                          theme.categories.includes(tile.category)
                        ) {
                          setSelectedCategory(tile.category);
                          const filterEl = document.querySelector<HTMLElement>(
                            '[data-studio-section="categories"]'
                          );
                          if (filterEl) {
                            filterEl.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          }
                        }
                      }}
                      className={`group relative overflow-hidden transition-all ${spanClass}`}
                      style={{
                        borderRadius: `${layout.cardBorderRadius}px`,
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      <img
                        src={tile.image}
                        alt={tile.title}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        style={{
                          opacity:
                            Math.max(0, Math.min(100, tile.imageOpacity ?? 100)) /
                            100,
                        }}
                      />
                      <div
                        className="absolute inset-0"
                        style={{ background: overlayGradient }}
                      />
                      <div
                        className={`relative z-10 h-full w-full flex flex-col p-4 sm:p-5 ${posClasses}`}
                      >
                        {tile.subtitle && (
                          <span
                            className={`uppercase tracking-[0.18em] font-semibold mb-1 ${fontClass}`}
                            style={{
                              color: tile.subtitleColor || theme.accent,
                              fontSize: `${tile.subtitleSize ?? 11}px`,
                            }}
                          >
                            {tile.subtitle}
                          </span>
                        )}
                        <span
                          className={`${fontClass} font-semibold leading-snug`}
                          style={{
                            color: tile.titleColor || "#F8F6F2",
                            fontSize: `${tile.titleSize ?? 20}px`,
                          }}
                        >
                          {tile.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

        {/* Filter & Search Bar */}
        <section
          data-studio-section="categories"
          className="mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4"
          style={{ maxWidth: `${layout.containerMaxWidth}px` }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {theme.categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="px-4 py-2 text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap transition-all duration-300"
                    style={{
                      borderRadius: `${layout.buttonBorderRadius}px`,
                      backgroundColor: active ? theme.accent : theme.surface,
                      color: active
                        ? theme.isDark
                          ? "#241608"
                          : "#F9F2E7"
                        : theme.text,
                      border: `1px solid ${
                        active ? theme.accent : theme.border
                      }`,
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Search & Sort */}
            {layout.showSearchBar && (
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="relative flex-1 sm:w-56">
                  <Search
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60"
                    style={{ color: theme.muted }}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder || "Koleksiyonda ara..."}
                    className="w-full pl-9 pr-3.5 py-2 text-xs outline-none transition-colors"
                    style={{
                      borderRadius: `${layout.buttonBorderRadius}px`,
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                    }}
                  />
                </div>

                <div className="relative">
                  <SlidersHorizontal
                    className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: theme.accent }}
                  />
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(
                        e.target.value as "featured" | "price-asc" | "price-desc"
                      )
                    }
                    aria-label="Sıralama"
                    className="pl-8 pr-4 py-2 text-xs font-medium outline-none cursor-pointer appearance-none"
                    style={{
                      borderRadius: `${layout.buttonBorderRadius}px`,
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                    }}
                  >
                    <option value="featured">{copy.sortFeaturedLabel || "Öne Çıkanlar"}</option>
                    <option value="price-asc">{copy.sortPriceAscLabel || "Fiyat: Artan"}</option>
                    <option value="price-desc">{copy.sortPriceDescLabel || "Fiyat: Azalan"}</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Product Grid */}
        <section
          data-studio-section="cards"
          className="mx-auto px-4 sm:px-6 lg:px-8 py-6"
          style={{ maxWidth: `${layout.containerMaxWidth}px` }}
        >
          {loadingProducts && filteredProducts.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-3 animate-pulse">
                  <div
                    className="aspect-[4/5] rounded-2xl"
                    style={{ backgroundColor: theme.surface }}
                  />
                  <div
                    className="h-3 w-20 rounded"
                    style={{ backgroundColor: theme.surface }}
                  />
                  <div
                    className="h-4 w-3/4 rounded"
                    style={{ backgroundColor: theme.surface }}
                  />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div
              className="rounded-3xl p-12 text-center space-y-3"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
              }}
            >
              <p className="font-serif text-2xl">
                {copy.emptyFilterTitle || "Bu filtreye uygun ürün bulunamadı."}
              </p>
              <p className="text-sm opacity-75">
                {copy.emptyFilterDesc ||
                  "Farklı bir kategori seçebilir veya aramayı temizleyebilirsiniz."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(theme.allCategoryLabel);
                  setSearchQuery("");
                  setShowFavoritesOnly(false);
                }}
                className="mt-2 px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.15em]"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isDark ? "#241608" : "#F9F2E7",
                }}
              >
                {copy.emptyFilterResetLabel || "Tüm Ürünleri Göster"}
              </button>
            </div>
          ) : (
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${
                  layout.activeGridColumns || layout.gridColumnsDesktop || 4
                }, minmax(0, 1fr))`,
                gap: `${layout.cardGap}px`,
              }}
            >
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          )}
        </section>

        {/* Scale-Changing Signature Editorial Spotlight (Real Flagship Piece) */}
        {!searchQuery.trim() &&
          !showFavoritesOnly &&
          filteredProducts.length > 0 && (() => {
            const spotlight =
              filteredProducts.find((p) => p.featured) || filteredProducts[0];
            const effPrice =
              spotlight.discountPrice && spotlight.discountPrice < spotlight.price
                ? spotlight.discountPrice
                : spotlight.price;
            return (
              <section
                data-studio-section="copy"
                className="mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-4"
                style={{ maxWidth: `${layout.containerMaxWidth}px` }}
              >
                <div
                  className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
                  style={{
                    borderRadius: `${layout.cardBorderRadius}px`,
                    backgroundColor: theme.surface,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div className="lg:col-span-6 relative aspect-[4/3] lg:aspect-auto lg:min-h-[380px] overflow-hidden">
                    <img
                      src={spotlight.images[0]}
                      alt={spotlight.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="lg:col-span-6 p-7 sm:p-10 lg:p-14 flex flex-col justify-center space-y-5">
                    <p
                      className="text-xs font-medium uppercase tracking-[0.18em]"
                      style={{ color: theme.accent }}
                    >
                      {copy.spotlightEyebrow || "İmza Parça"} — {spotlight.category}
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium leading-tight">
                      {spotlight.title}
                    </h2>
                    <p
                      className="text-sm leading-relaxed line-clamp-3"
                      style={{ color: theme.muted }}
                    >
                      {spotlight.description}
                    </p>
                    {(spotlight.material || spotlight.dimensions) && (
                      <div
                        className="pt-2 border-t text-xs space-y-1 opacity-80"
                        style={{ borderColor: theme.border }}
                      >
                        {spotlight.material && <p>{spotlight.material}</p>}
                        {spotlight.dimensions && <p>{spotlight.dimensions}</p>}
                      </div>
                    )}
                    <div className="pt-2 flex flex-wrap items-center gap-5">
                      <span className="text-xl font-semibold">
                        {formatPrice(effPrice)}
                      </span>
                      <Link
                        href={`/product/${spotlight.id}`}
                        className={`px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] btn-anim-${
                          layout.buttonHoverAnimation || "shine"
                        }`}
                        style={{
                          borderRadius: `${Math.min(layout.buttonBorderRadius, 12)}px`,
                          backgroundColor: theme.accent,
                          color: theme.isDark ? "#241608" : "#F9F2E7",
                        }}
                      >
                        {copy.spotlightButtonLabel || "Parçayı İncele"}
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}
      </main>

      <Footer brand={brand} />
    </div>
  );
}
