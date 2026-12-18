"use client";

import React, { useMemo, useState } from "react";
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
  Loader2,
  Monitor,
  Tablet,
  Smartphone,
  ChevronRight,
  ChevronLeft,
  Upload,
  Trash2,
  ShoppingBag,
  Search,
  ExternalLink,
  PanelTop,
} from "lucide-react";
import {
  BrandId,
  BrandThemeOverride,
  ShowcaseTile,
  SiteLayoutSettings,
  StoreSettings,
} from "@/types";
import { DEFAULT_LAYOUT_SETTINGS, DEFAULT_THEME_SETTINGS } from "@/lib/seedData";
import { useStore } from "@/context/StoreContext";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/utils";

interface ThemeEditorPanelProps {
  settings: StoreSettings;
  onChange: (next: StoreSettings) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}

type StudioSection =
  | "menu"
  | "header"
  | "hero"
  | "showcase"
  | "cards"
  | "colors"
  | "categories";

type DeviceMode = "desktop" | "tablet" | "mobile";

const COLOR_PRESETS = [
  {
    name: "Koyu Espresso",
    bg: "#241608",
    surface: "#2F1E0E",
    text: "#F8F6F2",
    accent: "#C5A059",
    muted: "#B5A592",
  },
  {
    name: "Sıcak Krem",
    bg: "#FBF5EC",
    surface: "#F3E8D8",
    text: "#5C3A21",
    accent: "#B48349",
    muted: "#876347",
  },
  {
    name: "Gece Siyahı",
    bg: "#111113",
    surface: "#1B1B1F",
    text: "#F8F7F4",
    accent: "#D4AF37",
    muted: "#9CA3AF",
  },
  {
    name: "Fildişi & Bordo",
    bg: "#FAF7F2",
    surface: "#F0E8DE",
    text: "#3B1717",
    accent: "#8C2D2D",
    muted: "#7A5B5B",
  },
];

function isDarkHex(hex: string): boolean {
  const cleaned = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return true;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.52;
}

export function ThemeEditorPanel({
  settings,
  onChange,
  onSave,
  saving,
}: ThemeEditorPanelProps) {
  const { products } = useStore();
  const [selectedBrand, setSelectedBrand] = useState<BrandId>("brownie");
  const [section, setSection] = useState<StudioSection>("menu");
  const [device, setDevice] = useState<DeviceMode>("desktop");
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [newCategory, setNewCategory] = useState("");
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const layout: SiteLayoutSettings = {
    ...DEFAULT_LAYOUT_SETTINGS,
    ...(settings.theme?.layout || {}),
  };

  const brandOverride: BrandThemeOverride = {
    ...DEFAULT_THEME_SETTINGS.brands[selectedBrand],
    ...(settings.theme?.brands?.[selectedBrand] || {}),
  };

  const showcaseTiles: ShowcaseTile[] =
    brandOverride.showcaseTiles ??
    DEFAULT_THEME_SETTINGS.brands[selectedBrand].showcaseTiles ??
    [];

  const previewProducts = useMemo(
    () =>
      products
        .filter((p) => p.brand === selectedBrand && p.active)
        .slice(0, 6),
    [products, selectedBrand]
  );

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

  const applyColorPreset = (preset: (typeof COLOR_PRESETS)[number]) => {
    const nextBrand: BrandThemeOverride = {
      ...brandOverride,
      bg: preset.bg,
      surface: preset.surface,
      text: preset.text,
      accent: preset.accent,
      muted: preset.muted,
    };
    onChange({
      ...settings,
      theme: {
        layout,
        brands: {
          brownie:
            selectedBrand === "brownie"
              ? nextBrand
              : {
                  ...DEFAULT_THEME_SETTINGS.brands.brownie,
                  ...(settings.theme?.brands?.brownie || {}),
                },
          "brownie-bag":
            selectedBrand === "brownie-bag"
              ? nextBrand
              : {
                  ...DEFAULT_THEME_SETTINGS.brands["brownie-bag"],
                  ...(settings.theme?.brands?.["brownie-bag"] || {}),
                },
        },
      },
    });
  };

  const handleImageFileUpload = async (
    key: string,
    file: File | null,
    onDone: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const res = await uploadToCloudinary(file);
      onDone(res.url);
    } finally {
      setUploadingKey(null);
    }
  };

  const handleResetDefaults = () => {
    if (
      !window.confirm(
        "Tüm tema ve yerleşim ayarlarını varsayılan haline sıfırlamak istiyor musunuz?"
      )
    ) {
      return;
    }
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

  const addShowcaseTile = () => {
    const newTile: ShowcaseTile = {
      id: `tile-${Date.now()}`,
      title: "Yeni Koleksiyon",
      subtitle: "Özel Seri",
      image: brandOverride.heroImage,
      category: brandOverride.categories[1] || brandOverride.categories[0],
    };
    updateBrand("showcaseTiles", [...showcaseTiles, newTile]);
  };

  const updateShowcaseTile = (
    id: string,
    patch: Partial<ShowcaseTile>
  ) => {
    updateBrand(
      "showcaseTiles",
      showcaseTiles.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const deleteShowcaseTile = (id: string) => {
    updateBrand(
      "showcaseTiles",
      showcaseTiles.filter((t) => t.id !== id)
    );
  };

  const isDark = isDarkHex(brandOverride.bg);
  const borderCol = isDark ? "rgba(197,160,89,0.25)" : "rgba(107,68,35,0.2)";

  const studioSections: {
    id: Exclude<StudioSection, "menu">;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "header",
      label: "Üst Menü & Duyuru",
      desc: "Logo, üst bar yüksekliği ve duyuru şeridi",
      icon: PanelTop,
    },
    {
      id: "hero",
      label: "Hero & Marka İçeriği",
      desc: "Başlık, slogan, açıklama ve kapak görseli",
      icon: Type,
    },
    {
      id: "showcase",
      label: "Görsel Vitrini (Kolaj)",
      desc: "Ana sayfa vitrin görselleri ve kategori linkleri",
      icon: ImageIcon,
    },
    {
      id: "cards",
      label: "Ürün Kartları & Izgara",
      desc: "Sütun sayısı, kart oranı, boşluk ve butonlar",
      icon: LayoutGrid,
    },
    {
      id: "colors",
      label: "Renk Paleti & Tema",
      desc: "Arka plan, kart, vurgu renkleri ve hazır temalar",
      icon: Palette,
    },
    {
      id: "categories",
      label: "Kategoriler & Görünürlük",
      desc: "Kategori yönetimi, arama ve WhatsApp görünümü",
      icon: Sliders,
    },
  ];

  const aspectClass =
    layout.cardAspectRatio === "1/1"
      ? "aspect-square"
      : layout.cardAspectRatio === "3/4"
      ? "aspect-[3/4]"
      : layout.cardAspectRatio === "4/3"
      ? "aspect-[4/3]"
      : "aspect-[4/5]";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* ==================== TOP STUDIO TOOLBAR ==================== */}
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50/90 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Brand Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-900 mr-1">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Canlı Tema Stüdyosu</span>
          </span>

          <div className="inline-flex p-0.5 rounded-lg bg-gray-200/80">
            {(["brownie", "brownie-bag"] as BrandId[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setSelectedBrand(b)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  selectedBrand === b
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {b === "brownie" ? "BROWNİE" : "BROWNIE BAG"}
              </button>
            ))}
          </div>
        </div>

        {/* Center: Device Preview Switcher (Desktop / Tablet / Mobile) */}
        <div className="hidden lg:flex items-center gap-1 p-1 rounded-lg bg-gray-200/75">
          {(
            [
              { id: "desktop", label: "Masaüstü", icon: Monitor },
              { id: "tablet", label: "Tablet", icon: Tablet },
              { id: "mobile", label: "Mobil", icon: Smartphone },
            ] as const
          ).map((d) => {
            const Icon = d.icon;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDevice(d.id)}
                title={d.label}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-all ${
                  device === d.id
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{d.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile View Toggle (Editor vs Preview) */}
        <div className="flex lg:hidden items-center p-0.5 rounded-lg bg-gray-200/80">
          <button
            type="button"
            onClick={() => setMobileView("editor")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              mobileView === "editor"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600"
            }`}
          >
            Ayarlar
          </button>
          <button
            type="button"
            onClick={() => setMobileView("preview")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
              mobileView === "preview"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-gray-600"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Önizleme</span>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <a
            href={`/shop/${selectedBrand}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Canlı Aç</span>
          </a>

          <button
            type="button"
            onClick={handleResetDefaults}
            title="Varsayılana Sıfırla"
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-50"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Kaydet &amp; Yayınla</span>
          </button>
        </div>
      </div>

      {/* ==================== SPLIT-SCREEN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* LEFT SIDEBAR: SECTION DRILL-DOWN CONTROLS */}
        <div
          className={`lg:col-span-4 border-r border-gray-200 bg-white flex flex-col max-h-[780px] overflow-y-auto ${
            mobileView === "preview" ? "hidden lg:flex" : "flex"
          }`}
        >
          {section === "menu" ? (
            <div className="p-4 space-y-2">
              <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Bölüm Seçin ({brandOverride.displayName})
              </p>
              {studioSections.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className="w-full p-3.5 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-gray-100 group-hover:bg-indigo-100 text-gray-700 group-hover:text-indigo-700 flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Sub-section Header with Back Button */}
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60 flex items-center gap-2 sticky top-0 z-10">
                <button
                  type="button"
                  onClick={() => setSection("menu")}
                  className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700"
                  aria-label="Geri"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-gray-900">
                  {studioSections.find((s) => s.id === section)?.label}
                </span>
              </div>

              <div className="p-4 space-y-5">
                {/* ===== 1. ÜST MENÜ & DUYURU ===== */}
                {section === "header" && (
                  <>
                    <ToggleRow
                      label="Üst Duyuru Çubuğunu Göster"
                      checked={layout.showAnnouncementBar}
                      onChange={(v) => updateLayout("showAnnouncementBar", v)}
                    />

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Duyuru Metni
                      </label>
                      <textarea
                        rows={2}
                        value={settings.announcementText}
                        onChange={(e) =>
                          onChange({
                            ...settings,
                            announcementText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500 resize-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Marka Logosu
                      </label>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-20 h-12 rounded-lg p-1.5 flex items-center justify-center border border-gray-200 shrink-0"
                          style={{ backgroundColor: brandOverride.bg }}
                        >
                          <img
                            src={brandOverride.logo}
                            alt="Logo"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <label className="flex-1 px-3 py-2 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 text-xs font-semibold text-indigo-700 text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
                          {uploadingKey === "logo" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>Cihazdan Logo Yükle</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null;
                              handleImageFileUpload("logo", f, (url) =>
                                updateBrand("logo", url)
                              );
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={brandOverride.logo}
                        onChange={(e) => updateBrand("logo", e.target.value)}
                        placeholder="Logo URL..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none"
                      />
                    </div>

                    <RangeRow
                      label="Logo Genişliği"
                      value={layout.logoWidth}
                      min={80}
                      max={180}
                      unit="px"
                      onChange={(v) => updateLayout("logoWidth", v)}
                    />
                    <RangeRow
                      label="Üst Menü Yüksekliği"
                      value={layout.headerHeight}
                      min={56}
                      max={96}
                      unit="px"
                      onChange={(v) => updateLayout("headerHeight", v)}
                    />
                  </>
                )}

                {/* ===== 2. HERO & MARKA İÇERİĞİ ===== */}
                {section === "hero" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Marka Görünen Adı
                      </label>
                      <input
                        type="text"
                        value={brandOverride.displayName}
                        onChange={(e) =>
                          updateBrand("displayName", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Ana Slogan (Hero Başlığı)
                      </label>
                      <input
                        type="text"
                        value={brandOverride.tagline}
                        onChange={(e) => updateBrand("tagline", e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Alt Başlık (Çift Vitrin)
                      </label>
                      <input
                        type="text"
                        value={brandOverride.subtitle}
                        onChange={(e) => updateBrand("subtitle", e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Açıklama Metni
                      </label>
                      <textarea
                        rows={3}
                        value={brandOverride.description}
                        onChange={(e) =>
                          updateBrand("description", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500 resize-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Hero Arka Plan Görseli
                      </label>
                      <label className="w-full px-3 py-2.5 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 text-xs font-semibold text-indigo-700 cursor-pointer flex items-center justify-center gap-1.5">
                        {uploadingKey === "hero" ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>Cihazdan Kapak Fotoğrafı Yükle</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            handleImageFileUpload("hero", f, (url) =>
                              updateBrand("heroImage", url)
                            );
                            e.target.value = "";
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        value={brandOverride.heroImage}
                        onChange={(e) =>
                          updateBrand("heroImage", e.target.value)
                        }
                        placeholder="Görsel URL..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none"
                      />
                    </div>

                    <RangeRow
                      label="Hero Başlık Boyutu"
                      value={layout.heroTitleSize}
                      min={28}
                      max={64}
                      unit="px"
                      onChange={(v) => updateLayout("heroTitleSize", v)}
                    />
                    <RangeRow
                      label="Hero Dikey Boşluk"
                      value={layout.heroPaddingY}
                      min={24}
                      max={120}
                      unit="px"
                      onChange={(v) => updateLayout("heroPaddingY", v)}
                    />
                  </>
                )}

                {/* ===== 3. GÖRSEL VİTRİNİ (KOLEKSİYON KOLAJI) ===== */}
                {section === "showcase" && (
                  <>
                    <ToggleRow
                      label="Görsel Vitrini Bölümünü Göster"
                      checked={brandOverride.showShowcase ?? true}
                      onChange={(v) => updateBrand("showShowcase", v)}
                    />

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Bölüm Başlığı
                      </label>
                      <input
                        type="text"
                        value={brandOverride.showcaseTitle || ""}
                        onChange={(e) =>
                          updateBrand("showcaseTitle", e.target.value)
                        }
                        placeholder="Öne Çıkan Koleksiyonlar"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-700">
                          Vitrin Görselleri ({showcaseTiles.length})
                        </span>
                        <button
                          type="button"
                          onClick={addShowcaseTile}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Görsel Ekle</span>
                        </button>
                      </div>

                      {showcaseTiles.map((tile, idx) => (
                        <div
                          key={tile.id}
                          className="p-3 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-gray-700">
                              Kart #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteShowcaseTile(tile.id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded"
                              title="Kartı Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <img
                              src={tile.image}
                              alt={tile.title}
                              className="w-14 h-14 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                            <label className="flex-1 px-2.5 py-2 rounded-lg border border-dashed border-indigo-300 bg-white text-[11px] font-semibold text-indigo-700 text-center cursor-pointer inline-flex items-center justify-center gap-1">
                              {uploadingKey === tile.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Upload className="w-3 h-3" />
                              )}
                              <span>Fotoğraf Değiştir</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] || null;
                                  handleImageFileUpload(tile.id, f, (url) =>
                                    updateShowcaseTile(tile.id, { image: url })
                                  );
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          </div>

                          <input
                            type="text"
                            value={tile.title}
                            onChange={(e) =>
                              updateShowcaseTile(tile.id, {
                                title: e.target.value,
                              })
                            }
                            placeholder="Başlık"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          />
                          <input
                            type="text"
                            value={tile.subtitle || ""}
                            onChange={(e) =>
                              updateShowcaseTile(tile.id, {
                                subtitle: e.target.value,
                              })
                            }
                            placeholder="Alt başlık (opsiyonel)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          />
                          <select
                            value={tile.category || ""}
                            onChange={(e) =>
                              updateShowcaseTile(tile.id, {
                                category: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          >
                            {brandOverride.categories.map((cat) => (
                              <option key={cat} value={cat}>
                                Tıklanınca: {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* ===== 4. ÜRÜN KARTLARI & IZGARA ===== */}
                {section === "cards" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Masaüstü Sütun Sayısı
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {([2, 3, 4] as const).map((cols) => (
                          <button
                            key={cols}
                            type="button"
                            onClick={() =>
                              updateLayout("gridColumnsDesktop", cols)
                            }
                            className={`py-2 rounded-lg text-xs font-semibold border ${
                              layout.gridColumnsDesktop === cols
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-white text-gray-700 border-gray-200"
                            }`}
                          >
                            {cols} Sütun
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Mobil Sütun Sayısı
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {([1, 2] as const).map((cols) => (
                          <button
                            key={cols}
                            type="button"
                            onClick={() =>
                              updateLayout("gridColumnsMobile", cols)
                            }
                            className={`py-2 rounded-lg text-xs font-semibold border ${
                              layout.gridColumnsMobile === cols
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-white text-gray-700 border-gray-200"
                            }`}
                          >
                            {cols} Sütun
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Fotoğraf Oranı
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(["3/4", "4/5", "1/1", "4/3"] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => updateLayout("cardAspectRatio", r)}
                            className={`py-1.5 rounded-lg text-xs font-semibold border ${
                              layout.cardAspectRatio === r
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-white text-gray-700 border-gray-200"
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    <RangeRow
                      label="Kart Köşe Yuvarlaklığı"
                      value={layout.cardBorderRadius}
                      min={0}
                      max={32}
                      unit="px"
                      onChange={(v) => updateLayout("cardBorderRadius", v)}
                    />
                    <RangeRow
                      label="Kartlar Arası Boşluk"
                      value={layout.cardGap}
                      min={8}
                      max={40}
                      unit="px"
                      onChange={(v) => updateLayout("cardGap", v)}
                    />
                    <RangeRow
                      label="Başlık Yazı Boyutu"
                      value={layout.cardTitleSize}
                      min={14}
                      max={24}
                      unit="px"
                      onChange={(v) => updateLayout("cardTitleSize", v)}
                    />
                    <RangeRow
                      label="Fiyat Yazı Boyutu"
                      value={layout.cardPriceSize}
                      min={12}
                      max={22}
                      unit="px"
                      onChange={(v) => updateLayout("cardPriceSize", v)}
                    />
                    <RangeRow
                      label="Buton Yuvarlaklığı"
                      value={Math.min(layout.buttonBorderRadius, 32)}
                      min={0}
                      max={32}
                      unit="px"
                      onChange={(v) => updateLayout("buttonBorderRadius", v)}
                    />

                    <ToggleRow
                      label="Sepete Ekle Butonunu Göster"
                      checked={layout.showQuickAddButton}
                      onChange={(v) => updateLayout("showQuickAddButton", v)}
                    />
                    <ToggleRow
                      label="Stok & İndirim Rozetlerini Göster"
                      checked={layout.showStockBadges}
                      onChange={(v) => updateLayout("showStockBadges", v)}
                    />
                  </>
                )}

                {/* ===== 5. RENK PALETİ & TEMA ===== */}
                {section === "colors" && (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Hazır Lüks Paletler (Tek Tıkla Uygula)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {COLOR_PRESETS.map((p) => (
                          <button
                            key={p.name}
                            type="button"
                            onClick={() => applyColorPreset(p)}
                            className="p-2.5 rounded-xl border border-gray-200 hover:border-indigo-400 text-left space-y-1.5 transition-all"
                          >
                            <div className="flex items-center gap-1">
                              {[p.bg, p.surface, p.accent, p.text].map(
                                (c, i) => (
                                  <span
                                    key={i}
                                    className="w-4 h-4 rounded-full border border-black/15"
                                    style={{ backgroundColor: c }}
                                  />
                                )
                              )}
                            </div>
                            <span className="text-[11px] font-semibold text-gray-800 block">
                              {p.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <ColorRow
                      label="Ana Arka Plan"
                      value={brandOverride.bg}
                      onChange={(v) => updateBrand("bg", v)}
                    />
                    <ColorRow
                      label="Kart / Yüzey Rengi"
                      value={brandOverride.surface}
                      onChange={(v) => updateBrand("surface", v)}
                    />
                    <ColorRow
                      label="Ana Yazı Rengi"
                      value={brandOverride.text}
                      onChange={(v) => updateBrand("text", v)}
                    />
                    <ColorRow
                      label="Vurgu / Buton Rengi (Altın)"
                      value={brandOverride.accent}
                      onChange={(v) => updateBrand("accent", v)}
                    />
                    <ColorRow
                      label="İkincil Yazı Rengi"
                      value={brandOverride.muted}
                      onChange={(v) => updateBrand("muted", v)}
                    />
                  </>
                )}

                {/* ===== 6. KATEGORİLER & GÖRÜNÜRLÜK ===== */}
                {section === "categories" && (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Marka Kategorileri
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addCategory();
                            }
                          }}
                          placeholder="Yeni kategori adı..."
                          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={addCategory}
                          className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Ekle</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {brandOverride.categories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-800 text-xs font-medium"
                          >
                            <span>{cat}</span>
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
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-3">
                      <ToggleRow
                        label="Arama & Sıralama Çubuğunu Göster"
                        checked={layout.showSearchBar}
                        onChange={(v) => updateLayout("showSearchBar", v)}
                      />
                      <ToggleRow
                        label="Yüzen WhatsApp Butonunu Göster"
                        checked={layout.showFloatingWhatsApp}
                        onChange={(v) =>
                          updateLayout("showFloatingWhatsApp", v)
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ==================== RIGHT CANVAS: REAL-TIME LIVE PREVIEW ==================== */}
        <div
          className={`lg:col-span-8 bg-[#E9EBEF] p-3 sm:p-5 flex flex-col items-center overflow-y-auto max-h-[780px] ${
            mobileView === "editor" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Browser Chrome + Live Interactive Storefront Frame */}
          <div
            className="w-full rounded-2xl shadow-2xl overflow-hidden border border-black/10 transition-all duration-300 flex flex-col"
            style={{
              maxWidth:
                device === "mobile"
                  ? "390px"
                  : device === "tablet"
                  ? "740px"
                  : "100%",
              backgroundColor: brandOverride.bg,
              color: brandOverride.text,
            }}
          >
            {/* Mini Browser Top Bar */}
            <div className="px-3 py-2 bg-[#1E1E22] text-gray-300 flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span className="px-2.5 py-0.5 rounded bg-white/10 text-[10px] font-mono truncate max-w-[220px]">
                brownie-lake.vercel.app/shop/{selectedBrand}
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">
                ● Canlı
              </span>
            </div>

            {/* Live Announcement Bar */}
            {layout.showAnnouncementBar && settings.announcementText && (
              <div
                className="px-3 py-1.5 text-center text-[10px] tracking-[0.12em] uppercase font-medium"
                style={{
                  backgroundColor: isDark
                    ? brandOverride.surface
                    : brandOverride.text,
                  color: isDark ? brandOverride.accent : brandOverride.bg,
                }}
              >
                {settings.announcementText}
              </div>
            )}

            {/* Live Header Preview */}
            <div
              className="px-4 flex items-center justify-between gap-2 border-b"
              style={{
                height: `${Math.min(layout.headerHeight, 76)}px`,
                borderColor: borderCol,
              }}
            >
              <div
                className="h-9 rounded-lg overflow-hidden p-1 flex items-center justify-center"
                style={{
                  width: `${Math.min(layout.logoWidth, 120)}px`,
                  backgroundColor: brandOverride.bg,
                  border: `1px solid ${borderCol}`,
                }}
              >
                <img
                  src={brandOverride.logo}
                  alt={brandOverride.displayName}
                  className="h-full w-full object-contain"
                />
              </div>

              <div
                className="px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wider"
                style={{
                  backgroundColor: brandOverride.surface,
                  border: `1px solid ${borderCol}`,
                }}
              >
                {brandOverride.displayName}
              </div>

              <div
                className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1"
                style={{
                  backgroundColor: brandOverride.surface,
                  border: `1px solid ${borderCol}`,
                }}
              >
                <ShoppingBag
                  className="w-3 h-3"
                  style={{ color: brandOverride.accent }}
                />
                <span>Sepet</span>
              </div>
            </div>

            {/* Live Hero Preview */}
            <div
              className="relative overflow-hidden border-b px-5"
              style={{
                borderColor: borderCol,
                paddingTop: `${Math.round(layout.heroPaddingY * 0.45)}px`,
                paddingBottom: `${Math.round(layout.heroPaddingY * 0.45)}px`,
              }}
            >
              <div
                className="absolute inset-0 bg-cover bg-center opacity-20"
                style={{ backgroundImage: `url(${brandOverride.heroImage})` }}
              />
              <div className="relative z-10 max-w-lg space-y-2">
                <span
                  className="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-[0.18em]"
                  style={{
                    backgroundColor: brandOverride.surface,
                    color: brandOverride.accent,
                    border: `1px solid ${borderCol}`,
                  }}
                >
                  {brandOverride.displayName} Koleksiyonu
                </span>
                <h2
                  className="font-serif font-semibold leading-tight"
                  style={{
                    fontSize: `${Math.round(
                      layout.heroTitleSize * (device === "mobile" ? 0.55 : 0.68)
                    )}px`,
                  }}
                >
                  {brandOverride.tagline}
                </h2>
                <p
                  className="text-xs leading-relaxed line-clamp-2"
                  style={{ color: brandOverride.muted }}
                >
                  {brandOverride.description}
                </p>
              </div>
            </div>

            {/* Live Showcase Collage Preview */}
            {(brandOverride.showShowcase ?? true) &&
              showcaseTiles.length > 0 && (
                <div className="px-5 pt-5 space-y-2.5">
                  {brandOverride.showcaseTitle && (
                    <h3 className="font-serif text-base font-semibold">
                      {brandOverride.showcaseTitle}
                    </h3>
                  )}
                  <div
                    className={`grid gap-2.5 ${
                      device === "mobile" ? "grid-cols-1" : "grid-cols-12"
                    }`}
                  >
                    {showcaseTiles.slice(0, 3).map((tile, idx) => {
                      const tileSpan =
                        device === "mobile"
                          ? "aspect-[16/9]"
                          : showcaseTiles.length === 1
                          ? "col-span-12 aspect-[16/7]"
                          : showcaseTiles.length === 2
                          ? "col-span-6 aspect-[16/10]"
                          : idx === 0
                          ? "col-span-6 row-span-2 min-h-[190px]"
                          : "col-span-6 min-h-[90px]";

                      return (
                        <div
                          key={tile.id}
                          className={`relative overflow-hidden ${tileSpan}`}
                          style={{
                            borderRadius: `${layout.cardBorderRadius}px`,
                            border: `1px solid ${borderCol}`,
                          }}
                        >
                          <img
                            src={tile.image}
                            alt={tile.title}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                          <div className="relative z-10 h-full flex flex-col justify-end p-2.5">
                            <span
                              className="text-[8px] uppercase tracking-widest font-semibold"
                              style={{ color: brandOverride.accent }}
                            >
                              {tile.subtitle}
                            </span>
                            <span className="font-serif text-xs font-semibold text-white">
                              {tile.title}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Live Category Pills & Search Preview */}
            <div className="px-5 pt-5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {brandOverride.categories.slice(0, 5).map((cat, idx) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap"
                    style={{
                      borderRadius: `${layout.buttonBorderRadius}px`,
                      backgroundColor:
                        idx === 0
                          ? brandOverride.accent
                          : brandOverride.surface,
                      color:
                        idx === 0
                          ? isDark
                            ? "#241608"
                            : "#F9F2E7"
                          : brandOverride.text,
                      border: `1px solid ${borderCol}`,
                    }}
                  >
                    {cat}
                  </span>
                ))}
              </div>
              {layout.showSearchBar && (
                <div
                  className="px-2.5 py-1 text-[10px] inline-flex items-center gap-1.5 opacity-75"
                  style={{
                    borderRadius: `${layout.buttonBorderRadius}px`,
                    backgroundColor: brandOverride.surface,
                    border: `1px solid ${borderCol}`,
                  }}
                >
                  <Search className="w-3 h-3" />
                  <span>Ara...</span>
                </div>
              )}
            </div>

            {/* Live Product Grid Preview (REAL products!) */}
            <div
              className="p-5 grid"
              style={{
                gap: `${Math.round(layout.cardGap * 0.7)}px`,
                gridTemplateColumns:
                  device === "mobile"
                    ? `repeat(${layout.gridColumnsMobile}, minmax(0, 1fr))`
                    : device === "tablet"
                    ? "repeat(2, minmax(0, 1fr))"
                    : `repeat(${layout.gridColumnsDesktop}, minmax(0, 1fr))`,
              }}
            >
              {previewProducts.map((p) => {
                const eff =
                  p.discountPrice && p.discountPrice < p.price
                    ? p.discountPrice
                    : p.price;
                return (
                  <div key={p.id} className="flex flex-col h-full">
                    <div
                      className={`relative ${aspectClass} w-full overflow-hidden`}
                      style={{
                        borderRadius: `${layout.cardBorderRadius}px`,
                        backgroundColor: brandOverride.surface,
                        border: `1px solid ${borderCol}`,
                      }}
                    >
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        className="w-full h-full object-cover"
                      />
                      {layout.showStockBadges && p.featured && (
                        <span
                          className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase"
                          style={{
                            backgroundColor: brandOverride.accent,
                            color: isDark ? "#241608" : "#F9F2E7",
                          }}
                        >
                          Öne Çıkan
                        </span>
                      )}
                    </div>
                    <div className="pt-2 flex flex-col flex-1 justify-between">
                      <div>
                        <p
                          className="text-[9px] uppercase tracking-wider font-semibold truncate"
                          style={{ color: brandOverride.accent }}
                        >
                          {p.category}
                        </p>
                        <p
                          className="font-serif font-medium line-clamp-2 leading-snug"
                          style={{
                            fontSize: `${Math.max(11, Math.round(layout.cardTitleSize * 0.78))}px`,
                            minHeight: "2.4em",
                          }}
                        >
                          {p.title}
                        </p>
                      </div>
                      <div className="pt-1.5 space-y-1.5">
                        <p
                          className="font-semibold"
                          style={{
                            fontSize: `${Math.max(11, Math.round(layout.cardPriceSize * 0.85))}px`,
                          }}
                        >
                          {formatPrice(eff)}
                        </p>
                        {layout.showQuickAddButton && (
                          <div
                            className="w-full py-1.5 text-center text-[9px] font-semibold uppercase tracking-wider"
                            style={{
                              borderRadius: `${Math.min(layout.buttonBorderRadius, 12)}px`,
                              backgroundColor: brandOverride.accent,
                              color: isDark ? "#241608" : "#F9F2E7",
                            }}
                          >
                            Sepete Ekle
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RangeRow({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="font-semibold text-indigo-600">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-600 cursor-pointer"
      />
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer bg-transparent p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-20 px-2 py-1 rounded-md border border-gray-200 text-xs font-mono uppercase"
        />
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded accent-indigo-600"
      />
    </label>
  );
}
