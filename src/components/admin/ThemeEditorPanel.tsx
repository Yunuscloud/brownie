"use client";

import React, { useState } from "react";
import {
  Palette,
  Sliders,
  Type,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Eye,
  LayoutGrid,
  Sparkles,
  Plus,
  X,
  Check,
  Loader2,
} from "lucide-react";
import {
  BrandId,
  BrandThemeOverride,
  SiteLayoutSettings,
  StoreSettings,
} from "@/types";
import { DEFAULT_LAYOUT_SETTINGS, DEFAULT_THEME_SETTINGS } from "@/lib/seedData";

interface ThemeEditorPanelProps {
  settings: StoreSettings;
  onChange: (next: StoreSettings) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}

type EditorSection = "layout" | "colors" | "content" | "visibility";

export function ThemeEditorPanel({
  settings,
  onChange,
  onSave,
  saving,
}: ThemeEditorPanelProps) {
  const [selectedBrand, setSelectedBrand] = useState<BrandId>("brownie");
  const [section, setSection] = useState<EditorSection>("layout");
  const [newCategory, setNewCategory] = useState("");

  const layout: SiteLayoutSettings = {
    ...DEFAULT_LAYOUT_SETTINGS,
    ...(settings.theme?.layout || {}),
  };

  const brandOverride: BrandThemeOverride = {
    ...DEFAULT_THEME_SETTINGS.brands[selectedBrand],
    ...(settings.theme?.brands?.[selectedBrand] || {}),
  };

  const updateLayout = <K extends keyof SiteLayoutSettings>(
    key: K,
    value: SiteLayoutSettings[K]
  ) => {
    onChange({
      ...settings,
      theme: {
        layout: { ...layout, [key]: value },
        brands: {
          brownie: {
            ...DEFAULT_THEME_SETTINGS.brands.brownie,
            ...(settings.theme?.brands?.brownie || {}),
          },
          "brownie-bag": {
            ...DEFAULT_THEME_SETTINGS.brands["brownie-bag"],
            ...(settings.theme?.brands?.["brownie-bag"] || {}),
          },
        },
      },
    });
  };

  const updateBrand = <K extends keyof BrandThemeOverride>(
    key: K,
    value: BrandThemeOverride[K]
  ) => {
    onChange({
      ...settings,
      theme: {
        layout,
        brands: {
          brownie:
            selectedBrand === "brownie"
              ? { ...brandOverride, [key]: value }
              : {
                  ...DEFAULT_THEME_SETTINGS.brands.brownie,
                  ...(settings.theme?.brands?.brownie || {}),
                },
          "brownie-bag":
            selectedBrand === "brownie-bag"
              ? { ...brandOverride, [key]: value }
              : {
                  ...DEFAULT_THEME_SETTINGS.brands["brownie-bag"],
                  ...(settings.theme?.brands?.["brownie-bag"] || {}),
                },
        },
      },
    });
  };

  const handleResetDefaults = () => {
    onChange({
      ...settings,
      theme: DEFAULT_THEME_SETTINGS,
    });
  };

  const addCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (brandOverride.categories.includes(trimmed)) {
      setNewCategory("");
      return;
    }
    updateBrand("categories", [...brandOverride.categories, trimmed]);
    setNewCategory("");
  };

  const removeCategory = (cat: string) => {
    if (brandOverride.categories.length <= 1) return;
    updateBrand(
      "categories",
      brandOverride.categories.filter((c) => c !== cat)
    );
  };

  const aspectClass =
    layout.cardAspectRatio === "1/1"
      ? "aspect-square"
      : layout.cardAspectRatio === "3/4"
      ? "aspect-[3/4]"
      : layout.cardAspectRatio === "4/3"
      ? "aspect-[4/3]"
      : "aspect-[4/5]";

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600">
              <Palette className="w-4 h-4" />
            </span>
            <h2 className="text-lg font-semibold text-gray-900">
              Tema &amp; Görünüm Stüdyosu
            </h2>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Kutucuk boyutları, sütun sayısı, köşe yuvarlaklıkları, renk paletleri, hero görselleri ve metinler — site içi her görsel ayarı buradan yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Brand Selector */}
          <div className="inline-flex items-center bg-gray-100 p-1 rounded-lg">
            {(["brownie", "brownie-bag"] as BrandId[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setSelectedBrand(b)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  selectedBrand === b
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {b === "brownie" ? "BROWNİE" : "BROWNIE bag"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Varsayılana Sıfırla</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Değişiklikleri Yayınla</span>
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "layout", label: "Kutucuk & Boyut Ayarları", icon: LayoutGrid },
            { id: "colors", label: "Renk Paleti", icon: Palette },
            { id: "content", label: "Metinler, Görseller & Kategoriler", icon: ImageIcon },
            { id: "visibility", label: "Bölüm Görünürlüğü", icon: Eye },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all border ${
                active
                  ? "bg-gray-900 text-white border-gray-900 shadow-sm"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split: Controls Left + Live Mini Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-7 bg-white border border-gray-200 rounded-xl p-5 space-y-6">
          {section === "layout" && (
            <>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
                  <Sliders className="w-4 h-4 text-indigo-600" />
                  Ürün Kutucukları &amp; Grid Yerleşimi
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Desktop Columns */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-2">
                      Masaüstü Sütun Sayısı
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {([2, 3, 4] as const).map((cols) => (
                        <button
                          key={cols}
                          type="button"
                          onClick={() => updateLayout("gridColumnsDesktop", cols)}
                          className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                            layout.gridColumnsDesktop === cols
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {cols} Sütun
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Columns */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-2">
                      Mobil Sütun Sayısı
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {([1, 2] as const).map((cols) => (
                        <button
                          key={cols}
                          type="button"
                          onClick={() => updateLayout("gridColumnsMobile", cols)}
                          className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                            layout.gridColumnsMobile === cols
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {cols} Sütun
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aspect Ratio */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-2">
                      Ürün Görsel Kutucuk Oranı
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {(["3/4", "4/5", "1/1", "4/3"] as const).map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => updateLayout("cardAspectRatio", ratio)}
                          className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                            layout.cardAspectRatio === ratio
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {ratio}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sliders */}
                  <RangeControl
                    label="Kutucuk Köşe Yuvarlaklığı"
                    value={layout.cardBorderRadius}
                    min={0}
                    max={32}
                    unit="px"
                    onChange={(v) => updateLayout("cardBorderRadius", v)}
                  />
                  <RangeControl
                    label="Kutucuklar Arası Boşluk (Gap)"
                    value={layout.cardGap}
                    min={8}
                    max={40}
                    unit="px"
                    onChange={(v) => updateLayout("cardGap", v)}
                  />
                  <RangeControl
                    label="Kutucuk İç Boşluğu (Padding)"
                    value={layout.cardPadding}
                    min={0}
                    max={20}
                    unit="px"
                    onChange={(v) => updateLayout("cardPadding", v)}
                  />
                  <RangeControl
                    label="Buton Köşe Yuvarlaklığı"
                    value={layout.buttonBorderRadius > 32 ? 32 : layout.buttonBorderRadius}
                    min={0}
                    max={32}
                    unit={layout.buttonBorderRadius >= 32 ? "px (Hap)" : "px"}
                    onChange={(v) =>
                      updateLayout("buttonBorderRadius", v >= 32 ? 999 : v)
                    }
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-5">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
                  <Type className="w-4 h-4 text-indigo-600" />
                  Yazı Boyutları, Header &amp; Hero Ölçüleri
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <RangeControl
                    label="Ürün Başlık Boyutu"
                    value={layout.cardTitleSize}
                    min={14}
                    max={24}
                    unit="px"
                    onChange={(v) => updateLayout("cardTitleSize", v)}
                  />
                  <RangeControl
                    label="Fiyat Yazı Boyutu"
                    value={layout.cardPriceSize}
                    min={12}
                    max={22}
                    unit="px"
                    onChange={(v) => updateLayout("cardPriceSize", v)}
                  />
                  <RangeControl
                    label="Hero Üst/Alt Boşluk"
                    value={layout.heroPaddingY}
                    min={24}
                    max={120}
                    unit="px"
                    onChange={(v) => updateLayout("heroPaddingY", v)}
                  />
                  <RangeControl
                    label="Hero Başlık Boyutu"
                    value={layout.heroTitleSize}
                    min={28}
                    max={64}
                    unit="px"
                    onChange={(v) => updateLayout("heroTitleSize", v)}
                  />
                  <RangeControl
                    label="Üst Menü (Header) Yüksekliği"
                    value={layout.headerHeight}
                    min={56}
                    max={96}
                    unit="px"
                    onChange={(v) => updateLayout("headerHeight", v)}
                  />
                  <RangeControl
                    label="Logo Kutusu Genişliği"
                    value={layout.logoWidth}
                    min={80}
                    max={180}
                    unit="px"
                    onChange={(v) => updateLayout("logoWidth", v)}
                  />
                  <RangeControl
                    label="Sayfa Maksimum Genişliği"
                    value={layout.containerMaxWidth}
                    min={1024}
                    max={1536}
                    step={32}
                    unit="px"
                    onChange={(v) => updateLayout("containerMaxWidth", v)}
                  />
                </div>
              </div>
            </>
          )}

          {section === "colors" && (
            <div className="space-y-5">
              <h3 className="text-sm font-semibold text-gray-900">
                {selectedBrand === "brownie" ? "BROWNİE" : "BROWNIE bag"} — Renk Paleti
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ColorControl
                  label="Arka Plan Rengi (Background)"
                  value={brandOverride.bg}
                  onChange={(v) => updateBrand("bg", v)}
                />
                <ColorControl
                  label="Kart / Yüzey Rengi (Surface)"
                  value={brandOverride.surface}
                  onChange={(v) => updateBrand("surface", v)}
                />
                <ColorControl
                  label="Ana Metin Rengi (Text)"
                  value={brandOverride.text}
                  onChange={(v) => updateBrand("text", v)}
                />
                <ColorControl
                  label="Vurgu / Buton Rengi (Accent)"
                  value={brandOverride.accent}
                  onChange={(v) => updateBrand("accent", v)}
                />
                <ColorControl
                  label="İkincil Metin Rengi (Muted)"
                  value={brandOverride.muted}
                  onChange={(v) => updateBrand("muted", v)}
                />
              </div>
            </div>
          )}

          {section === "content" && (
            <div className="space-y-5">
              <h3 className="text-sm font-semibold text-gray-900">
                {selectedBrand === "brownie" ? "BROWNİE" : "BROWNIE bag"} — Metinler, Görseller &amp; Kategoriler
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Marka Görünen Adı
                  </label>
                  <input
                    type="text"
                    value={brandOverride.displayName}
                    onChange={(e) => updateBrand("displayName", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Alt Başlık (Vitrin)
                  </label>
                  <input
                    type="text"
                    value={brandOverride.subtitle}
                    onChange={(e) => updateBrand("subtitle", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Hero Ana Başlık (Slogan)
                </label>
                <input
                  type="text"
                  value={brandOverride.tagline}
                  onChange={(e) => updateBrand("tagline", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Koleksiyon Açıklaması
                </label>
                <textarea
                  rows={3}
                  value={brandOverride.description}
                  onChange={(e) => updateBrand("description", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-indigo-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Hero Arka Plan Görsel URL
                  </label>
                  <input
                    type="text"
                    value={brandOverride.heroImage}
                    onChange={(e) => updateBrand("heroImage", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs focus:border-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Logo URL
                  </label>
                  <input
                    type="text"
                    value={brandOverride.logo}
                    onChange={(e) => updateBrand("logo", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Dynamic Categories */}
              <div className="pt-2 border-t border-gray-100">
                <label className="block text-xs font-medium text-gray-700 mb-2">
                  Mağaza Kategorileri
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {brandOverride.categories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                    >
                      {cat}
                      <button
                        type="button"
                        onClick={() => removeCategory(cat)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCategory()}
                    placeholder="Yeni kategori adı..."
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={addCategory}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gray-900 text-white hover:bg-gray-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ekle
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === "visibility" && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Bölüm &amp; Özellik Görünürlüğü
              </h3>
              {(
                [
                  {
                    key: "showAnnouncementBar",
                    label: "Üst Duyuru Bandını Göster",
                    desc: "Sayfanın en üstündeki kampanya / kargo duyuru şeridi",
                  },
                  {
                    key: "showSearchBar",
                    label: "Koleksiyon Arama Kutusunu Göster",
                    desc: "Mağaza sayfasında ürün arama ve sıralama araçları",
                  },
                  {
                    key: "showQuickAddButton",
                    label: "Hızlı Sepete Ekle Butonunu Göster",
                    desc: "Ürün kutucuğu üzerine gelince çıkan sepet ikonu",
                  },
                  {
                    key: "showStockBadges",
                    label: "Stok & İndirim Rozetlerini Göster",
                    desc: "'Özel Fiyat', 'Öne Çıkan' ve 'Son X adet' etiketleri",
                  },
                  {
                    key: "showFloatingWhatsApp",
                    label: "Yüzen WhatsApp Destek Butonunu Göster",
                    desc: "Sağ alt köşedeki hızlı WhatsApp iletişim balonu",
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {item.label}
                    </p>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={layout[item.key]}
                    onClick={() => updateLayout(item.key, !layout[item.key])}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      layout[item.key] ? "bg-indigo-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        layout[item.key] ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Live Preview Column */}
        <div className="xl:col-span-5 bg-white border border-gray-200 rounded-xl overflow-hidden sticky top-6">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
            <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Canlı Önizleme ({brandOverride.displayName})
            </span>
            <span className="text-[11px] text-gray-400">
              {layout.gridColumnsDesktop} sütun • {layout.cardBorderRadius}px köşe
            </span>
          </div>

          <div
            className="p-4 transition-colors duration-300"
            style={{ backgroundColor: brandOverride.bg, color: brandOverride.text }}
          >
            {/* Mini Announcement */}
            {layout.showAnnouncementBar && (
              <div
                className="text-[9px] text-center py-1 px-2 rounded mb-3 font-medium truncate"
                style={{
                  backgroundColor: brandOverride.accent,
                  color: brandOverride.bg,
                }}
              >
                {settings.announcementText || "Ücretsiz Kargo Duyurusu"}
              </div>
            )}

            {/* Mini Hero */}
            <div
              className="rounded-lg mb-4 px-3 relative overflow-hidden"
              style={{
                backgroundColor: brandOverride.surface,
                paddingTop: Math.max(12, Math.round(layout.heroPaddingY / 3)),
                paddingBottom: Math.max(12, Math.round(layout.heroPaddingY / 3)),
              }}
            >
              <p
                className="text-[9px] uppercase tracking-widest mb-1"
                style={{ color: brandOverride.accent }}
              >
                {brandOverride.displayName}
              </p>
              <p
                className="font-serif font-semibold leading-tight"
                style={{
                  fontSize: `${Math.max(14, Math.round(layout.heroTitleSize * 0.42))}px`,
                }}
              >
                {brandOverride.tagline}
              </p>
            </div>

            {/* Mini Product Grid Preview */}
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${Math.min(layout.gridColumnsDesktop, 3)}, minmax(0, 1fr))`,
                gap: `${Math.max(8, Math.round(layout.cardGap * 0.65))}px`,
              }}
            >
              {[
                { name: "Örnek Lüks Ürün 1", price: "3.290 ₺" },
                { name: "Örnek Lüks Ürün 2", price: "4.850 ₺" },
                { name: "Örnek Lüks Ürün 3", price: "2.490 ₺" },
              ]
                .slice(0, Math.min(layout.gridColumnsDesktop, 3))
                .map((demo, i) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor:
                        layout.cardPadding > 0 ? brandOverride.surface : "transparent",
                      padding: `${Math.round(layout.cardPadding * 0.6)}px`,
                      borderRadius: `${layout.cardBorderRadius}px`,
                    }}
                  >
                    <div
                      className={`w-full ${aspectClass} relative overflow-hidden mb-2 flex items-center justify-center`}
                      style={{
                        backgroundColor: brandOverride.surface,
                        borderRadius: `${layout.cardBorderRadius}px`,
                        border: `1px solid ${brandOverride.accent}33`,
                      }}
                    >
                      <img
                        src={brandOverride.heroImage}
                        alt="Önizleme"
                        className="w-full h-full object-cover opacity-85"
                      />
                      {layout.showStockBadges && i === 0 && (
                        <span
                          className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[8px] font-bold uppercase"
                          style={{
                            backgroundColor: brandOverride.accent,
                            color: brandOverride.bg,
                            borderRadius: `${Math.min(layout.buttonBorderRadius, 999)}px`,
                          }}
                        >
                          Özel Fiyat
                        </span>
                      )}
                    </div>
                    <p
                      className="font-serif truncate font-medium"
                      style={{
                        fontSize: `${Math.max(11, Math.round(layout.cardTitleSize * 0.72))}px`,
                      }}
                    >
                      {demo.name}
                    </p>
                    <p
                      className="font-semibold mt-0.5"
                      style={{
                        fontSize: `${Math.max(10, Math.round(layout.cardPriceSize * 0.78))}px`,
                        color: brandOverride.accent,
                      }}
                    >
                      {demo.price}
                    </p>
                  </div>
                ))}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] opacity-80">
              <span className="inline-flex items-center gap-1">
                <Check className="w-3 h-3" />
                Yayınla&apos;ya bastığınızda site anında güncellenir
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-gray-700">{label}</label>
        <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-600 cursor-pointer"
      />
    </div>
  );
}

function ColorControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-200 bg-gray-50/50">
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-800 truncate">{label}</p>
        <p className="text-[11px] font-mono text-gray-500 uppercase">{value}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer bg-transparent"
        />
      </div>
    </div>
  );
}
