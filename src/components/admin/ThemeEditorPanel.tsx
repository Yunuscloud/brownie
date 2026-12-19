"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
  ExternalLink,
  PanelTop,
  MessageCircle,
  Wand2,
  Columns2,
  Images,
  ArrowUp,
  ArrowDown,
  Link2,
  PanelBottom,
  FileText,
} from "lucide-react";
import {
  BrandId,
  BrandThemeOverride,
  ButtonHoverAnimation,
  CardHoverAnimation,
  CardSurfaceStyle,
  DeviceKind,
  DeviceThemeOverride,
  FooterSettings,
  HeaderSurfaceStyle,
  HeroLayoutStyle,
  HeroSlide,
  Product,
  ShowcaseFontFamily,
  ShowcaseTextPosition,
  ShowcaseTile,
  SiteCopySettings,
  SiteLayoutSettings,
  SlideTransitionStyle,
  StoreSettings,
  WhatsAppButtonStyle,
  WhatsAppPosition,
} from "@/types";
import {
  DEFAULT_FOOTER_SETTINGS,
  DEFAULT_LAYOUT_SETTINGS,
  DEFAULT_SITE_COPY,
  DEFAULT_THEME_SETTINGS,
} from "@/lib/seedData";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { useStore } from "@/context/StoreContext";

interface ThemeEditorPanelProps {
  settings: StoreSettings;
  onChange: (next: StoreSettings) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}

type StudioSection =
  | "menu"
  | "split"
  | "slides"
  | "header"
  | "hero"
  | "showcase"
  | "cards"
  | "whatsapp"
  | "footer"
  | "copy"
  | "colors"
  | "categories";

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
    name: "Gece Siyahı & Altın",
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
  {
    name: "Zümrüt & Şampanya",
    bg: "#0D1F1A",
    surface: "#152E27",
    text: "#F4F1EA",
    accent: "#D4B475",
    muted: "#9DB5AC",
  },
  {
    name: "Antrasit & Bronz",
    bg: "#1C1B1A",
    surface: "#282624",
    text: "#F5F2EE",
    accent: "#C88A56",
    muted: "#A89F96",
  },
];

const DEVICE_LABELS: Record<DeviceKind, string> = {
  desktop: "Masaüstü",
  tablet: "Tablet",
  mobile: "Mobil",
};

export function ThemeEditorPanel({
  settings,
  onChange,
  onSave,
  saving,
}: ThemeEditorPanelProps) {
  const { products } = useStore();
  const [selectedBrand, setSelectedBrand] = useState<BrandId>("brownie");
  const [section, setSection] = useState<StudioSection>("menu");
  const [previewPage, setPreviewPage] = useState<"shop" | "split">("shop");
  const [device, setDevice] = useState<DeviceKind>("desktop");
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [newCategory, setNewCategory] = useState("");
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [iframeReady, setIframeReady] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const pendingScrollRef = useRef<string | null>(null);

  const baseLayout: SiteLayoutSettings = {
    ...DEFAULT_LAYOUT_SETTINGS,
    ...(settings.theme?.layout || {}),
  };

  const footerSettings: FooterSettings = {
    ...DEFAULT_FOOTER_SETTINGS,
    ...(settings.theme?.footer || {}),
  };

  const siteCopy: SiteCopySettings = {
    ...DEFAULT_SITE_COPY,
    ...(settings.theme?.copy || {}),
  };

  const currentDeviceOverride: DeviceThemeOverride =
    settings.theme?.deviceOverrides?.[device] || {};

  // Resolved values for the currently selected device (Masaüstü / Tablet / Mobil)
  const devAnnouncementText =
    currentDeviceOverride.announcementText !== undefined
      ? currentDeviceOverride.announcementText
      : settings.announcementText;
  const devShowAnnouncementBar =
    currentDeviceOverride.showAnnouncementBar ?? baseLayout.showAnnouncementBar;
  const devHeaderHeight =
    currentDeviceOverride.headerHeight ?? baseLayout.headerHeight;
  const devLogoWidth = currentDeviceOverride.logoWidth ?? baseLayout.logoWidth;
  const devHeroTitleSize =
    currentDeviceOverride.heroTitleSize ?? baseLayout.heroTitleSize;
  const devHeroPaddingY =
    currentDeviceOverride.heroPaddingY ?? baseLayout.heroPaddingY;
  const devGridColumns =
    currentDeviceOverride.gridColumns ??
    (device === "mobile"
      ? baseLayout.gridColumnsMobile
      : device === "tablet"
      ? 2
      : baseLayout.gridColumnsDesktop);
  const devCardGap = currentDeviceOverride.cardGap ?? baseLayout.cardGap;
  const devCardBorderRadius =
    currentDeviceOverride.cardBorderRadius ?? baseLayout.cardBorderRadius;
  const devCardTitleSize =
    currentDeviceOverride.cardTitleSize ?? baseLayout.cardTitleSize;
  const devCardPriceSize =
    currentDeviceOverride.cardPriceSize ?? baseLayout.cardPriceSize;
  const devShowSearchBar =
    currentDeviceOverride.showSearchBar ?? baseLayout.showSearchBar;
  const devShowQuickAddButton =
    currentDeviceOverride.showQuickAddButton ?? baseLayout.showQuickAddButton;
  const devShowStockBadges =
    currentDeviceOverride.showStockBadges ?? baseLayout.showStockBadges;
  const devShowFloatingWhatsApp =
    currentDeviceOverride.showFloatingWhatsApp ??
    baseLayout.showFloatingWhatsApp;
  const devWhatsappPosition: WhatsAppPosition =
    currentDeviceOverride.whatsappPosition ??
    baseLayout.whatsappPosition ??
    "bottom-right";

  const brandOverride: BrandThemeOverride = {
    ...DEFAULT_THEME_SETTINGS.brands[selectedBrand],
    ...(settings.theme?.brands?.[selectedBrand] || {}),
  };

  const showcaseTiles: ShowcaseTile[] =
    brandOverride.showcaseTiles ??
    DEFAULT_THEME_SETTINGS.brands[selectedBrand].showcaseTiles ??
    [];

  const heroSlides: HeroSlide[] =
    brandOverride.slides ??
    DEFAULT_THEME_SETTINGS.brands[selectedBrand].slides ??
    [];

  // Stream live draft settings & active preview device to the real scrollable iframe at 0ms latency!
  const syncPreviewToIframe = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: "BROWNIE_PREVIEW_SYNC",
        settings,
        previewDevice: device,
      },
      window.location.origin
    );
  }, [settings, device]);

  useEffect(() => {
    syncPreviewToIframe();
  }, [syncPreviewToIframe, iframeReady]);

  const postScrollToIframe = useCallback((targetSection: string) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: "BROWNIE_PREVIEW_SCROLL",
        section: targetSection,
      },
      window.location.origin
    );
  }, []);

  const focusPreviewSection = useCallback(
    (target: Exclude<StudioSection, "menu">) => {
      if (target === "split") {
        pendingScrollRef.current = null;
        if (previewPage !== "split") {
          setPreviewPage("split");
          setIframeReady(false);
        }
        return;
      }

      const scrollTarget = target === "colors" ? "hero" : target;
      if (previewPage !== "shop") {
        pendingScrollRef.current = scrollTarget;
        setPreviewPage("shop");
        setIframeReady(false);
      } else {
        postScrollToIframe(scrollTarget);
      }
    },
    [previewPage, postScrollToIframe]
  );

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "BROWNIE_PREVIEW_READY") {
        setIframeReady(true);
        syncPreviewToIframe();
        if (pendingScrollRef.current) {
          const target = pendingScrollRef.current;
          pendingScrollRef.current = null;
          window.setTimeout(() => postScrollToIframe(target), 160);
        }
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [syncPreviewToIframe, postScrollToIframe]);

  const buildNextTheme = (
    nextLayout: SiteLayoutSettings,
    nextBrands: Record<BrandId, BrandThemeOverride>,
    nextDeviceOverrides: Partial<Record<DeviceKind, DeviceThemeOverride>>,
    nextFooter: FooterSettings = footerSettings,
    nextCopy: SiteCopySettings = siteCopy
  ) => ({
    layout: nextLayout,
    brands: nextBrands,
    deviceOverrides: nextDeviceOverrides,
    footer: nextFooter,
    copy: nextCopy,
  });

  const updateFooterSetting = <K extends keyof FooterSettings>(
    key: K,
    value: FooterSettings[K]
  ) => {
    onChange({
      ...settings,
      theme: buildNextTheme(
        baseLayout,
        getAllBrands(),
        getAllDeviceOverrides(),
        { ...footerSettings, [key]: value },
        siteCopy
      ),
    });
  };

  const updateSiteCopy = <K extends keyof SiteCopySettings>(
    key: K,
    value: SiteCopySettings[K]
  ) => {
    onChange({
      ...settings,
      theme: buildNextTheme(
        baseLayout,
        getAllBrands(),
        getAllDeviceOverrides(),
        footerSettings,
        { ...siteCopy, [key]: value }
      ),
    });
  };

  const getAllBrands = (): Record<BrandId, BrandThemeOverride> => ({
    brownie: {
      ...DEFAULT_THEME_SETTINGS.brands.brownie,
      ...(settings.theme?.brands?.brownie || {}),
    },
    "brownie-bag": {
      ...DEFAULT_THEME_SETTINGS.brands["brownie-bag"],
      ...(settings.theme?.brands?.["brownie-bag"] || {}),
    },
  });

  const getAllDeviceOverrides = (): Partial<
    Record<DeviceKind, DeviceThemeOverride>
  > => ({
    desktop: { ...(settings.theme?.deviceOverrides?.desktop || {}) },
    tablet: { ...(settings.theme?.deviceOverrides?.tablet || {}) },
    mobile: { ...(settings.theme?.deviceOverrides?.mobile || {}) },
  });

  // Update global layout setting (applies to all devices unless overridden)
  const updateGlobalLayout = <K extends keyof SiteLayoutSettings>(
    key: K,
    value: SiteLayoutSettings[K]
  ) => {
    onChange({
      ...settings,
      theme: buildNextTheme(
        { ...baseLayout, [key]: value },
        getAllBrands(),
        getAllDeviceOverrides()
      ),
    });
  };

  // Update device-specific setting (ONLY affects currently selected Desktop / Tablet / Mobile!)
  const updateDeviceSetting = <K extends keyof DeviceThemeOverride>(
    key: K,
    value: DeviceThemeOverride[K]
  ) => {
    const all = getAllDeviceOverrides();
    all[device] = {
      ...(all[device] || {}),
      [key]: value,
    };
    onChange({
      ...settings,
      theme: buildNextTheme(baseLayout, getAllBrands(), all),
    });
  };

  const resetCurrentDeviceOverrides = () => {
    const all = getAllDeviceOverrides();
    all[device] = {};
    onChange({
      ...settings,
      theme: buildNextTheme(baseLayout, getAllBrands(), all),
    });
  };

  const updateBrand = <K extends keyof BrandThemeOverride>(
    key: K,
    value: BrandThemeOverride[K]
  ) => {
    const allBrands = getAllBrands();
    allBrands[selectedBrand] = {
      ...allBrands[selectedBrand],
      [key]: value,
    };
    onChange({
      ...settings,
      theme: buildNextTheme(baseLayout, allBrands, getAllDeviceOverrides()),
    });
  };

  const applyColorPreset = (preset: (typeof COLOR_PRESETS)[number]) => {
    const allBrands = getAllBrands();
    allBrands[selectedBrand] = {
      ...allBrands[selectedBrand],
      bg: preset.bg,
      surface: preset.surface,
      text: preset.text,
      accent: preset.accent,
      muted: preset.muted,
    };
    onChange({
      ...settings,
      theme: buildNextTheme(baseLayout, allBrands, getAllDeviceOverrides()),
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
        "Tüm tema, cihaz bazlı kurallar ve yerleşim ayarlarını varsayılan haline sıfırlamak istiyor musunuz?"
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

  const updateShowcaseTile = (id: string, patch: Partial<ShowcaseTile>) => {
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

  const addHeroSlide = () => {
    const newSlide: HeroSlide = {
      id: `slide-${Date.now()}`,
      title: "Yeni Kampanya & Koleksiyon",
      subtitle: `${brandOverride.displayName} • ÖZEL SEÇKİ`,
      buttonText: "Koleksiyonu Keşfet",
      image: brandOverride.heroImage,
      linkUrl: `/shop/${selectedBrand}`,
      imageOpacity: 85,
      overlayOpacity: 55,
      textAlign: "left",
      active: true,
    };
    updateBrand("slides", [...heroSlides, newSlide]);
  };

  const updateHeroSlide = (id: string, patch: Partial<HeroSlide>) => {
    updateBrand(
      "slides",
      heroSlides.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const deleteHeroSlide = (id: string) => {
    updateBrand(
      "slides",
      heroSlides.filter((s) => s.id !== id)
    );
  };

  const moveHeroSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= heroSlides.length) return;
    const next = [...heroSlides];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateBrand("slides", next);
  };

  const selectSection = (nextSection: StudioSection) => {
    setSection(nextSection);
    if (nextSection !== "menu") {
      focusPreviewSection(nextSection);
    }
  };

  const studioSections: {
    id: Exclude<StudioSection, "menu">;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "split",
      label: "Açılış Ekranı (Çift Vitrin)",
      desc: "İlk giriş ekranı, görsel, saydamlık, buton ve yönlendirme",
      icon: Columns2,
    },
    {
      id: "slides",
      label: "Üst Slaytlar (Vitrin Geçişi)",
      desc: "Tıklanabilir üst kampanya görselleri, geçiş ve kaydırma",
      icon: Images,
    },
    {
      id: "header",
      label: "Üst Menü & Duyuru",
      desc: "Cihaza özel duyuru, logo, menü stili ve yükseklik",
      icon: PanelTop,
    },
    {
      id: "hero",
      label: "Üst Kapak & Marka Yazıları",
      desc: "Üst kapak düzeni, slogan, açıklama ve kapak fotoğrafı",
      icon: Type,
    },
    {
      id: "showcase",
      label: "Görsel Vitrini (Kolaj)",
      desc: "Ana sayfa vitrin görselleri, yazı stili ve linkler",
      icon: ImageIcon,
    },
    {
      id: "cards",
      label: "Ürün Kartları & Animasyonlar",
      desc: "Üzerine gelince animasyon, kart stili, sütun ve butonlar",
      icon: Wand2,
    },
    {
      id: "whatsapp",
      label: "WhatsApp & Yüzen Buton",
      desc: "Konum (4 köşe), görünüm stili ve cihaza özel aç/kapa",
      icon: MessageCircle,
    },
    {
      id: "footer",
      label: "En Alt Bölüm & Alt Yazılar",
      desc: "Güven şeridi, kargo limiti, sütun başlıkları ve telif yazısı",
      icon: PanelBottom,
    },
    {
      id: "copy",
      label: "Tüm Site Metinleri & Butonlar",
      desc: "Sepete Ekle, arama, sıralama, rozet ve buton yazıları",
      icon: FileText,
    },
    {
      id: "colors",
      label: "Renk Paleti & Tema",
      desc: "6 lüks hazır palet ve özel renk seçiciler",
      icon: Palette,
    },
    {
      id: "categories",
      label: "Kategoriler & Arama",
      desc: "Kategori ekle/sil ve arama çubuğu kontrolü",
      icon: Sliders,
    },
  ];

  const hasDeviceCustomizations = Object.keys(currentDeviceOverride).length > 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* ==================== TOP STUDIO TOOLBAR (STICKY) ==================== */}
      <div className="sticky top-0 z-20 px-4 py-3 border-b border-[#E7E0D6] bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Left: Brand Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#241608] mr-1">
            <Sparkles className="w-4 h-4 text-[#A67C3B]" />
            <span>Canlı Tema Stüdyosu</span>
          </span>

          <div className="inline-flex p-0.5 rounded-lg bg-[#EAE3D7]">
            {(["brownie", "brownie-bag"] as BrandId[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => {
                  setSelectedBrand(b);
                  if (previewPage === "shop") {
                    setIframeReady(false);
                  }
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  selectedBrand === b
                    ? "bg-[#241608] text-[#F8F6F2] shadow-sm"
                    : "text-[#5C4938] hover:text-[#241608]"
                }`}
              >
                {b === "brownie" ? "BROWNIE" : "BROWNIE BAG"}
              </button>
            ))}
          </div>

          {/* Preview Page Switcher: Entry Split-Screen (/) vs Brand Storefront (/shop/...) */}
          <div className="inline-flex p-0.5 rounded-lg bg-[#EAE3D7]">
            <button
              type="button"
              onClick={() => {
                if (previewPage !== "split") {
                  setPreviewPage("split");
                  setIframeReady(false);
                }
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                previewPage === "split"
                  ? "bg-white text-[#241608] shadow-sm"
                  : "text-[#5C4938] hover:text-[#241608]"
              }`}
            >
              Açılış Ekranı
            </button>
            <button
              type="button"
              onClick={() => {
                if (previewPage !== "shop") {
                  setPreviewPage("shop");
                  setIframeReady(false);
                }
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                previewPage === "shop"
                  ? "bg-white text-[#241608] shadow-sm"
                  : "text-[#5C4938] hover:text-[#241608]"
              }`}
            >
              Mağaza
            </button>
          </div>
        </div>

        {/* Center: Per-Device Switcher (Desktop / Tablet / Mobile) */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EAE3D7]">
          {(
            [
              { id: "desktop", label: "Masaüstü", icon: Monitor },
              { id: "tablet", label: "Tablet", icon: Tablet },
              { id: "mobile", label: "Mobil", icon: Smartphone },
            ] as const
          ).map((d) => {
            const Icon = d.icon;
            const hasOverride =
              Object.keys(settings.theme?.deviceOverrides?.[d.id] || {})
                .length > 0;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDevice(d.id)}
                title={`${d.label} Görünümü & Kuralları`}
                className={`relative px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                  device === d.id
                    ? "bg-white text-[#241608] shadow-sm"
                    : "text-[#6B5744] hover:text-[#241608]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{d.label}</span>
                {hasOverride && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A67C3B]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Mobile View Toggle (Editor vs Preview) */}
        <div className="flex lg:hidden items-center p-0.5 rounded-lg bg-[#EAE3D7]">
          <button
            type="button"
            onClick={() => setMobileView("editor")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              mobileView === "editor"
                ? "bg-white text-[#241608] shadow-sm"
                : "text-[#6B5744]"
            }`}
          >
            Ayarlar
          </button>
          <button
            type="button"
            onClick={() => setMobileView("preview")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
              mobileView === "preview"
                ? "bg-white text-[#241608] shadow-sm"
                : "text-[#6B5744]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Canlı Site</span>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <a
            href={previewPage === "split" ? "/" : `/shop/${selectedBrand}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDD4C6] bg-white text-xs font-medium text-[#3D2B1A] hover:bg-[#F5F0E8]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Yeni Sekmede Aç</span>
          </a>

          <button
            type="button"
            onClick={handleResetDefaults}
            title="Tüm tema ayarlarını varsayılana sıfırla"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sıfırla</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#241608] hover:bg-[#3A2410] text-[#F8F6F2] text-xs font-semibold shadow-sm disabled:opacity-60 transition-colors"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 text-[#C5A059]" />
            )}
            <span>Kaydet &amp; Yayınla</span>
          </button>
        </div>
      </div>

      {/* Active Device Context Strip */}
      <div className="px-4 py-2 bg-[#F5EFE6] border-b border-[#E7E0D6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A3623]">
        <span className="font-medium">
          Aktif Düzenleme Cihazı:{" "}
          <strong className="font-bold text-[#241608]">{DEVICE_LABELS[device]}</strong> — Cihaz
          işaretli ayarlar yalnızca{" "}
          <strong>{DEVICE_LABELS[device].toLowerCase()}</strong> görünümüne
          kaydedilir.
        </span>
        {hasDeviceCustomizations && (
          <button
            type="button"
            onClick={resetCurrentDeviceOverrides}
            className="text-[#8A6228] hover:text-[#241608] font-semibold underline"
          >
            {DEVICE_LABELS[device]} özel ayarlarını sıfırla
          </button>
        )}
      </div>

      {/* ==================== SPLIT-SCREEN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[760px]">
        {/* LEFT SIDEBAR: SECTION DRILL-DOWN CONTROLS */}
        <div
          className={`lg:col-span-4 border-r border-gray-200 bg-white flex flex-col max-h-[820px] overflow-y-auto ${
            mobileView === "preview" ? "hidden lg:flex" : "flex"
          }`}
        >
          {section === "menu" ? (
            <div className="p-4 space-y-2">
              <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Bölümler ({brandOverride.displayName} • {DEVICE_LABELS[device]})
              </p>
              {studioSections.map((item) => {
                const Icon = item.icon;
                return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => focusPreviewSection(item.id)}
                      onClick={() => selectSection(item.id)}
                      className="w-full p-3.5 rounded-xl border border-[#EAE3D7] hover:border-[#C5A059] hover:bg-[#FAF6F0] transition-all flex items-center justify-between gap-3 text-left group"
                    >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F5EFE6] group-hover:bg-[#241608] text-[#5C4938] group-hover:text-[#C5A059] flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#241608] truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#7A6857] truncate">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9B8B7A] group-hover:text-[#241608] shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Sub-section Header */}
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/80 flex items-center justify-between gap-2 sticky top-0 z-10">
                <div className="flex items-center gap-2">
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
                <span className="px-2 py-0.5 rounded-full bg-[#EFE8DC] text-[#8A6228] text-[10px] font-bold">
                  {DEVICE_LABELS[device]}
                </span>
              </div>

              <div className="p-4 space-y-5">
                {/* ===== 0A. ÇİFT VİTRİN (GİRİŞ EKRANI - /) ===== */}
                {section === "split" && (
                  <>
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] text-[11px] text-[#5C4938] leading-relaxed">
                      Şu an giriş ekranının{" "}
                      <strong className="text-[#241608]">
                        {selectedBrand === "brownie"
                          ? "Sol Tarafını (BROWNIE)"
                          : "Sağ Tarafını (BROWNIE BAG)"}
                      </strong>{" "}
                      düzenliyorsunuz. Diğer tarafı düzenlemek için üstten marka seçin.
                    </div>

                    {/* Split-screen Logo */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Giriş Ekranı Logosu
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
                        <label className="flex-1 px-3 py-2 rounded-lg border border-dashed border-[#C5A059]/70 bg-[#FAF6F0] hover:bg-[#F2EAE0] text-xs font-semibold text-[#8A6228] text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
                          {uploadingKey === "split-logo" ? (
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
                              handleImageFileUpload("split-logo", f, (url) =>
                                updateBrand("logo", url)
                              );
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Split-screen Background Photo */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Arka Plan Fotoğrafı ({brandOverride.displayName})
                      </label>
                      <div className="flex items-center gap-2.5">
                        <img
                          src={brandOverride.splitImage || brandOverride.heroImage}
                          alt="Arka Plan"
                          className="w-16 h-16 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <label className="flex-1 px-3 py-2.5 rounded-lg border border-dashed border-[#C5A059]/70 bg-[#FAF6F0] hover:bg-[#F2EAE0] text-xs font-semibold text-[#8A6228] cursor-pointer flex items-center justify-center gap-1.5">
                          {uploadingKey === "split-bg" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>Cihazdan Fotoğraf Yükle</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null;
                              handleImageFileUpload("split-bg", f, (url) =>
                                updateBrand("splitImage", url)
                              );
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={brandOverride.splitImage || ""}
                        onChange={(e) =>
                          updateBrand("splitImage", e.target.value)
                        }
                        placeholder="Veya görsel URL yapıştırın..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
                      />
                    </div>

                    {/* Transparency / Opacity / Overlay / Blur Controls */}
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-3">
                      <span className="text-xs font-bold text-[#241608] block">
                        Fotoğraf Saydamlığı &amp; Okunabilirlik
                      </span>
                      <RangeRow
                        label="Fotoğraf Görünürlüğü (Saydamlık)"
                        value={brandOverride.splitImageOpacity ?? 40}
                        min={0}
                        max={100}
                        unit="%"
                        onChange={(v) => updateBrand("splitImageOpacity", v)}
                      />
                      <RangeRow
                        label="Yazı Arkası Perde / Karartma"
                        value={brandOverride.splitOverlayOpacity ?? 74}
                        min={0}
                        max={95}
                        unit="%"
                        onChange={(v) => updateBrand("splitOverlayOpacity", v)}
                      />
                      <RangeRow
                        label="Arka Plan Bulanıklığı"
                        value={brandOverride.splitImageBlur ?? 0}
                        min={0}
                        max={12}
                        unit="px"
                        onChange={(v) => updateBrand("splitImageBlur", v)}
                      />
                    </div>

                    {/* Text & CTA Controls */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Alt Başlık
                      </label>
                      <input
                        type="text"
                        value={brandOverride.subtitle}
                        onChange={(e) =>
                          updateBrand("subtitle", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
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
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B] resize-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Buton Yazısı
                      </label>
                      <input
                        type="text"
                        value={brandOverride.ctaText || "Koleksiyonu Gör"}
                        onChange={(e) => updateBrand("ctaText", e.target.value)}
                        placeholder="Koleksiyonu Gör"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
                      />
                    </div>

                    <LinkTargetPicker
                      label="Butona Tıklanınca Yönlendirilecek Yer"
                      value={brandOverride.ctaLink || `/shop/${selectedBrand}`}
                      onChange={(url) => updateBrand("ctaLink", url)}
                      brand={selectedBrand}
                      categories={brandOverride.categories}
                      products={products}
                      whatsappNumber={settings.whatsappNumber}
                    />
                  </>
                )}

                {/* ===== 0B. SLAYTLAR (ÜST SLIDER) ===== */}
                {section === "slides" && (
                  <>
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#241608]">
                          Üst Slayt Alanı
                        </p>
                        <p className="text-[11px] text-[#7A6857]">
                          {brandOverride.showSlides ?? true
                            ? "Mağaza üstünde aktif ve görünür"
                            : "Slaytlar şu an mağazada gizli"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateBrand(
                            "showSlides",
                            !(brandOverride.showSlides ?? true)
                          )
                        }
                        className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                          brandOverride.showSlides ?? true
                            ? "bg-[#241608] text-[#C5A059]"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {brandOverride.showSlides ?? true
                          ? "AÇIK • Kapat"
                          : "KAPALI • Aç"}
                      </button>
                    </div>

                    <ToggleRow
                      label="Fare ve Parmakla Kaydırarak Geçiş"
                      checked={brandOverride.slideSwipeEnabled ?? true}
                      onChange={(v) => updateBrand("slideSwipeEnabled", v)}
                    />

                    <OptionGrid
                      label="Slayt Geçiş Animasyonu"
                      value={brandOverride.slideTransition || "fade"}
                      options={[
                        { value: "fade", label: "Yumuşak Geçiş" },
                        { value: "slide", label: "Akıcı Kaydırma" },
                        { value: "zoom", label: "Sinematik Zoom" },
                        { value: "blur", label: "Yumuşak Odak" },
                      ]}
                      onChange={(v) =>
                        updateBrand("slideTransition", v as SlideTransitionStyle)
                      }
                    />

                    <OptionGrid
                      label="Otomatik Geçiş Hızı"
                      value={String(brandOverride.slideAutoplaySeconds ?? 5)}
                      options={[
                        { value: "0", label: "Manuel" },
                        { value: "3", label: "3 Saniye" },
                        { value: "5", label: "5 Saniye" },
                        { value: "7", label: "7 Saniye" },
                      ]}
                      onChange={(v) =>
                        updateBrand("slideAutoplaySeconds", Number(v))
                      }
                    />

                    <RangeRow
                      label="Slayt Yüksekliği"
                      value={brandOverride.slideHeight ?? 420}
                      min={280}
                      max={580}
                      unit="px"
                      onChange={(v) => updateBrand("slideHeight", v)}
                    />

                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-700">
                          Slaytlar ({heroSlides.length})
                        </span>
                        <button
                          type="button"
                          onClick={addHeroSlide}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#241608] text-white text-[11px] font-semibold hover:bg-[#3A2410]"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Yeni Slayt Ekle</span>
                        </button>
                      </div>

                      {heroSlides.map((slide, idx) => (
                        <div
                          key={slide.id}
                          className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF8F5] space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-[#241608]">
                                Slayt #{idx + 1}
                              </span>
                              <label className="inline-flex items-center gap-1 text-[10px] font-medium text-[#5C4938] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={slide.active}
                                  onChange={(e) =>
                                    updateHeroSlide(slide.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="w-3.5 h-3.5 accent-[#241608]"
                                />
                                <span>Aktif</span>
                              </label>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveHeroSlide(idx, -1)}
                                className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 text-gray-600"
                                title="Yukarı Taşı"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === heroSlides.length - 1}
                                onClick={() => moveHeroSlide(idx, 1)}
                                className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 text-gray-600"
                                title="Aşağı Taşı"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteHeroSlide(slide.id)}
                                className="p-1 text-red-500 hover:bg-red-50 rounded"
                                title="Slaytı Sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <img
                              src={slide.image}
                              alt={slide.title}
                              className="w-16 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                            <label className="flex-1 px-2.5 py-2 rounded-lg border border-dashed border-[#C5A059]/70 bg-white text-[11px] font-semibold text-[#8A6228] text-center cursor-pointer inline-flex items-center justify-center gap-1">
                              {uploadingKey === slide.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Upload className="w-3 h-3" />
                              )}
                              <span>Fotoğraf Yükle</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] || null;
                                  handleImageFileUpload(slide.id, f, (url) =>
                                    updateHeroSlide(slide.id, { image: url })
                                  );
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          </div>

                          <input
                            type="text"
                            value={slide.subtitle || ""}
                            onChange={(e) =>
                              updateHeroSlide(slide.id, {
                                subtitle: e.target.value,
                              })
                            }
                            placeholder="Üst etiket (örn: YENİ SEZON)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          />
                          <input
                            type="text"
                            value={slide.title}
                            onChange={(e) =>
                              updateHeroSlide(slide.id, {
                                title: e.target.value,
                              })
                            }
                            placeholder="Slayt ana başlığı"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium outline-none"
                          />
                          <input
                            type="text"
                            value={slide.buttonText || ""}
                            onChange={(e) =>
                              updateHeroSlide(slide.id, {
                                buttonText: e.target.value,
                              })
                            }
                            placeholder="Buton yazısı (opsiyonel)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          />

                          <LinkTargetPicker
                            label="Slayta Tıklanınca Yönlendirilecek Yer"
                            value={slide.linkUrl}
                            onChange={(url) =>
                              updateHeroSlide(slide.id, { linkUrl: url })
                            }
                            brand={selectedBrand}
                            categories={brandOverride.categories}
                            products={products}
                            whatsappNumber={settings.whatsappNumber}
                          />

                          <OptionGrid
                            label="Yazı Hizalama"
                            value={slide.textAlign || "left"}
                            options={[
                              { value: "left", label: "Sola" },
                              { value: "center", label: "Ortaya" },
                              { value: "right", label: "Sağa" },
                            ]}
                            onChange={(v) =>
                              updateHeroSlide(slide.id, {
                                textAlign: v as "left" | "center" | "right",
                              })
                            }
                          />

                          <RangeRow
                            label="Fotoğraf Saydamlığı"
                            value={slide.imageOpacity ?? 85}
                            min={10}
                            max={100}
                            unit="%"
                            onChange={(v) =>
                              updateHeroSlide(slide.id, { imageOpacity: v })
                            }
                          />
                          <RangeRow
                            label="Yazı Arkası Karartma"
                            value={slide.overlayOpacity ?? 55}
                            min={0}
                            max={95}
                            unit="%"
                            onChange={(v) =>
                              updateHeroSlide(slide.id, { overlayOpacity: v })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* ===== 1. ÜST MENÜ & DUYURU ===== */}
                {section === "header" && (
                  <>
                    <ToggleRow
                      label={`Duyuru Çubuğunu Göster (${DEVICE_LABELS[device]})`}
                      checked={devShowAnnouncementBar}
                      onChange={(v) =>
                        updateDeviceSetting("showAnnouncementBar", v)
                      }
                    />

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700 flex items-center justify-between">
                        <span>Duyuru Metni</span>
                        <span className="text-[10px] text-[#8A6228] font-semibold">
                          Sadece {DEVICE_LABELS[device]}
                        </span>
                      </label>
                      <textarea
                        rows={2}
                        value={devAnnouncementText}
                        onChange={(e) =>
                          updateDeviceSetting(
                            "announcementText",
                            e.target.value
                          )
                        }
                        placeholder={`${DEVICE_LABELS[device]} için özel duyuru yazın...`}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B] resize-none"
                      />
                    </div>

                    <OptionGrid
                      label="Üst Menü Yüzey Stili"
                      value={baseLayout.headerStyle || "glass"}
                      options={[
                        { value: "glass", label: "Buzlu Cam" },
                        { value: "solid", label: "Düz Mat" },
                        { value: "minimal", label: "Çerçevesiz" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout(
                          "headerStyle",
                          v as HeaderSurfaceStyle
                        )
                      }
                    />

                    {/* Brand Switcher Pill Labels (Directly Editable in Üst Menü!) */}
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                      <label className="text-xs font-semibold text-[#241608] block">
                        Üst Menü Marka Geçiş Butonu Yazıları
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] font-medium text-[#7A6857]">
                            1. Marka Adı
                          </span>
                          <input
                            type="text"
                            value={getAllBrands().brownie.displayName}
                            onChange={(e) => {
                              const all = getAllBrands();
                              all.brownie = {
                                ...all.brownie,
                                displayName: e.target.value,
                              };
                              onChange({
                                ...settings,
                                theme: buildNextTheme(
                                  baseLayout,
                                  all,
                                  getAllDeviceOverrides()
                                ),
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD4C6] bg-white text-xs font-semibold outline-none focus:border-[#A67C3B]"
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-medium text-[#7A6857]">
                            2. Marka Adı
                          </span>
                          <input
                            type="text"
                            value={getAllBrands()["brownie-bag"].displayName}
                            onChange={(e) => {
                              const all = getAllBrands();
                              all["brownie-bag"] = {
                                ...all["brownie-bag"],
                                displayName: e.target.value,
                              };
                              onChange({
                                ...settings,
                                theme: buildNextTheme(
                                  baseLayout,
                                  all,
                                  getAllDeviceOverrides()
                                ),
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD4C6] bg-white text-xs font-semibold outline-none focus:border-[#A67C3B]"
                          />
                        </div>
                      </div>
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
                        <label className="flex-1 px-3 py-2 rounded-lg border border-dashed border-[#C5A059]/70 bg-[#FAF6F0] hover:bg-[#F2EAE0] text-xs font-semibold text-[#8A6228] text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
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
                      label={`Logo Genişliği (${DEVICE_LABELS[device]})`}
                      value={devLogoWidth}
                      min={72}
                      max={180}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("logoWidth", v)}
                    />
                    <RangeRow
                      label={`Üst Menü Yüksekliği (${DEVICE_LABELS[device]})`}
                      value={devHeaderHeight}
                      min={56}
                      max={96}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("headerHeight", v)}
                    />
                  </>
                )}

                {/* ===== 2. HERO & MARKA İÇERİĞİ ===== */}
                {section === "hero" && (
                  <>
                    <OptionGrid
                      label="Üst Kapak Görünüm Stili"
                      value={baseLayout.heroStyle || "editorial"}
                      options={[
                        { value: "editorial", label: "Klasik Lüks" },
                        { value: "centered", label: "Ortalanmış" },
                        { value: "minimal", label: "Sade" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout("heroStyle", v as HeroLayoutStyle)
                      }
                    />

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
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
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
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Alt Başlık (Çift Vitrin)
                      </label>
                      <input
                        type="text"
                        value={brandOverride.subtitle}
                        onChange={(e) =>
                          updateBrand("subtitle", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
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
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B] resize-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Hero Arka Plan Görseli
                      </label>
                      <label className="w-full px-3 py-2.5 rounded-lg border border-dashed border-[#C5A059]/70 bg-[#FAF6F0] hover:bg-[#F2EAE0] text-xs font-semibold text-[#8A6228] cursor-pointer flex items-center justify-center gap-1.5">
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
                    </div>

                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-3">
                      <span className="text-xs font-bold text-[#241608] block">
                        Hero Fotoğraf Saydamlığı
                      </span>
                      <RangeRow
                        label="Fotoğraf Görünürlüğü"
                        value={brandOverride.heroImageOpacity ?? 22}
                        min={0}
                        max={100}
                        unit="%"
                        onChange={(v) => updateBrand("heroImageOpacity", v)}
                      />
                      <RangeRow
                        label="Yazı Arkası Perde / Karartma"
                        value={brandOverride.heroOverlayOpacity ?? 82}
                        min={0}
                        max={95}
                        unit="%"
                        onChange={(v) => updateBrand("heroOverlayOpacity", v)}
                      />
                    </div>

                    <RangeRow
                      label={`Hero Başlık Boyutu (${DEVICE_LABELS[device]})`}
                      value={devHeroTitleSize}
                      min={24}
                      max={64}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("heroTitleSize", v)}
                    />
                    <RangeRow
                      label={`Hero Dikey Boşluk (${DEVICE_LABELS[device]})`}
                      value={devHeroPaddingY}
                      min={20}
                      max={120}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("heroPaddingY", v)}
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
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
                      />
                    </div>

                    <RangeRow
                      label="Genel Vitrin Yazı Arkası Karartma"
                      value={brandOverride.showcaseOverlayOpacity ?? 78}
                      min={0}
                      max={95}
                      unit="%"
                      onChange={(v) =>
                        updateBrand("showcaseOverlayOpacity", v)
                      }
                    />

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-700">
                          Vitrin Görselleri ({showcaseTiles.length})
                        </span>
                        <button
                          type="button"
                          onClick={addShowcaseTile}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#241608] text-white text-[11px] font-semibold hover:bg-[#3A2410]"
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
                            <label className="flex-1 px-2.5 py-2 rounded-lg border border-dashed border-[#C5A059]/70 bg-white text-[11px] font-semibold text-[#8A6228] text-center cursor-pointer inline-flex items-center justify-center gap-1">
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
                            placeholder="Alt başlık"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          />
                          <select
                            value={tile.category || ""}
                            onChange={(e) =>
                              updateShowcaseTile(tile.id, {
                                category: e.target.value,
                                linkUrl: "",
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none"
                          >
                            {brandOverride.categories.map((cat) => (
                              <option key={cat} value={cat}>
                                Kategori Filtrele: {cat}
                              </option>
                            ))}
                          </select>
                          <LinkTargetPicker
                            label="Veya Özel Sayfa/Ürün Linki"
                            value={tile.linkUrl || ""}
                            onChange={(url) =>
                              updateShowcaseTile(tile.id, { linkUrl: url })
                            }
                            brand={selectedBrand}
                            categories={brandOverride.categories}
                            products={products}
                            whatsappNumber={settings.whatsappNumber}
                            allowEmpty
                          />
                          <RangeRow
                            label="Fotoğraf Saydamlığı"
                            value={tile.imageOpacity ?? 100}
                            min={10}
                            max={100}
                            unit="%"
                            onChange={(v) =>
                              updateShowcaseTile(tile.id, { imageOpacity: v })
                            }
                          />
                          <RangeRow
                            label="Kart Karartma"
                            value={
                              tile.overlayOpacity ??
                              brandOverride.showcaseOverlayOpacity ??
                              78
                            }
                            min={0}
                            max={95}
                            unit="%"
                            onChange={(v) =>
                              updateShowcaseTile(tile.id, { overlayOpacity: v })
                            }
                          />

                          {/* Typography, Position & Color Controls for Showcase Tile */}
                          <div className="pt-2 border-t border-gray-200 space-y-2.5">
                            <span className="text-[11px] font-bold text-[#241608] block">
                              Yazı Konumu, Fontu, Boyutu &amp; Rengi
                            </span>

                            <div className="space-y-1">
                              <span className="text-[10px] font-medium text-[#7A6857]">
                                Yazı Konumu
                              </span>
                              <div className="grid grid-cols-3 gap-1">
                                {(
                                  [
                                    { value: "top-left", label: "Sol Üst" },
                                    { value: "top-center", label: "Orta Üst" },
                                    { value: "top-right", label: "Sağ Üst" },
                                    { value: "center", label: "Tam Orta" },
                                    { value: "bottom-left", label: "Sol Alt" },
                                    { value: "bottom-center", label: "Orta Alt" },
                                    { value: "bottom-right", label: "Sağ Alt" },
                                  ] as {
                                    value: ShowcaseTextPosition;
                                    label: string;
                                  }[]
                                ).map((pos) => (
                                  <button
                                    key={pos.value}
                                    type="button"
                                    onClick={() =>
                                      updateShowcaseTile(tile.id, {
                                        textPosition: pos.value,
                                      })
                                    }
                                    className={`py-1 px-1.5 rounded-md text-[10px] font-semibold border transition-all ${
                                      (tile.textPosition || "bottom-left") ===
                                      pos.value
                                        ? "bg-[#241608] text-[#F8F6F2] border-[#241608]"
                                        : "bg-white text-[#3D2B1A] border-gray-200 hover:border-[#C5A059]"
                                    }`}
                                  >
                                    {pos.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <OptionGrid
                              label="Yazı Tipi (Font)"
                              value={tile.fontFamily || "serif"}
                              options={[
                                { value: "serif", label: "Lüks Serif" },
                                { value: "sans", label: "Modern Sans" },
                                { value: "mono", label: "Editorial Mono" },
                              ]}
                              onChange={(v) =>
                                updateShowcaseTile(tile.id, {
                                  fontFamily: v as ShowcaseFontFamily,
                                })
                              }
                            />

                            <RangeRow
                              label="Başlık Boyutu"
                              value={tile.titleSize ?? 20}
                              min={14}
                              max={36}
                              unit="px"
                              onChange={(v) =>
                                updateShowcaseTile(tile.id, { titleSize: v })
                              }
                            />
                            <RangeRow
                              label="Alt Başlık Boyutu"
                              value={tile.subtitleSize ?? 11}
                              min={9}
                              max={18}
                              unit="px"
                              onChange={(v) =>
                                updateShowcaseTile(tile.id, { subtitleSize: v })
                              }
                            />
                            <ColorRow
                              label="Başlık Rengi"
                              value={tile.titleColor || "#F8F6F2"}
                              onChange={(v) =>
                                updateShowcaseTile(tile.id, { titleColor: v })
                              }
                            />
                            <ColorRow
                              label="Alt Başlık Rengi"
                              value={tile.subtitleColor || brandOverride.accent}
                              onChange={(v) =>
                                updateShowcaseTile(tile.id, {
                                  subtitleColor: v,
                                })
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* ===== 4. ÜRÜN KARTLARI & ANİMASYONLAR ===== */}
                {section === "cards" && (
                  <>
                    <OptionGrid
                      label="Ürün Kartı Animasyonu (Fare Üzerine Gelince)"
                      value={baseLayout.cardHoverAnimation || "zoom"}
                      options={[
                        { value: "none", label: "Animasyon Yok" },
                        { value: "zoom", label: "Sinematik Yakınlaşma" },
                        { value: "lift", label: "Lüks Yükselme" },
                        { value: "glow", label: "Altın Hare & Işıltı" },
                        { value: "tilt", label: "3D Perspektif Eğim" },
                        { value: "frame", label: "Altın Çerçeve" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout(
                          "cardHoverAnimation",
                          v as CardHoverAnimation
                        )
                      }
                    />

                    {/* Instant Interactive Card Hover Test Preview */}
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6857] block">
                        Seçili Kart Animasyonunu Test Et (Kartın Üstüne Gel)
                      </span>
                      <div
                        className={`group rounded-xl p-2 cursor-pointer card-anim-${
                          baseLayout.cardHoverAnimation || "zoom"
                        }`}
                        style={{
                          backgroundColor: brandOverride.surface,
                          border: `1px solid ${brandOverride.accent}44`,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="card-media-wrap w-14 h-16 rounded-lg overflow-hidden shrink-0">
                            <img
                              src={brandOverride.heroImage}
                              alt="Kart Önizleme"
                              className="card-media-img w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              className="text-[10px] uppercase tracking-wider font-semibold"
                              style={{ color: brandOverride.accent }}
                            >
                              {brandOverride.displayName}
                            </p>
                            <p
                              className="font-serif text-xs font-medium truncate"
                              style={{ color: brandOverride.text }}
                            >
                              Örnek Lüks Ürün Kartı
                            </p>
                            <p
                              className="text-[11px] font-semibold mt-0.5"
                              style={{ color: brandOverride.text }}
                            >
                              3.290 TL
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <OptionGrid
                      label="Buton Animasyonu (Fare Üzerine Gelince)"
                      value={baseLayout.buttonHoverAnimation || "shine"}
                      options={[
                        { value: "none", label: "Animasyon Yok" },
                        { value: "shine", label: "Işık Süpürmesi" },
                        { value: "fill", label: "Sürgülü Dolgu" },
                        { value: "lift", label: "Yükselme & Gölge" },
                        { value: "scale", label: "Elastik Büyüme" },
                        { value: "glow", label: "Altın Hare" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout(
                          "buttonHoverAnimation",
                          v as ButtonHoverAnimation
                        )
                      }
                    />

                    {/* Instant Interactive Hover Test Button */}
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6857] block">
                        Seçili Buton Animasyonunu Test Et (Üstüne Gel)
                      </span>
                      <button
                        type="button"
                        className={`w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.14em] btn-anim-${
                          baseLayout.buttonHoverAnimation || "shine"
                        }`}
                        style={{
                          borderRadius: `${Math.min(
                            baseLayout.buttonBorderRadius,
                            14
                          )}px`,
                          backgroundColor: brandOverride.accent,
                          color: "#241608",
                        }}
                      >
                        Sepete Ekle Önizleme
                      </button>
                    </div>

                    <OptionGrid
                      label="Kart Yüzey Stili"
                      value={baseLayout.cardStyle || "clean"}
                      options={[
                        { value: "clean", label: "Saf Görsel" },
                        { value: "bordered", label: "Çerçeveli" },
                        { value: "elevated", label: "Gölge Derinliği" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout("cardStyle", v as CardSurfaceStyle)
                      }
                    />

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Sütun Sayısı ({DEVICE_LABELS[device]})
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(device === "mobile"
                          ? ([1, 2] as const)
                          : device === "tablet"
                          ? ([2, 3] as const)
                          : ([2, 3, 4] as const)
                        ).map((cols) => (
                          <button
                            key={cols}
                            type="button"
                            onClick={() =>
                              updateDeviceSetting("gridColumns", cols)
                            }
                            className={`py-2 rounded-lg text-xs font-semibold border ${
                              devGridColumns === cols
                                ? "bg-[#241608] text-[#F8F6F2] border-[#241608]"
                                : "bg-white text-gray-700 border-gray-200"
                            }`}
                          >
                            {cols} Sütun
                          </button>
                        ))}
                      </div>
                    </div>

                    <OptionGrid
                      label="Fotoğraf Oranı"
                      value={baseLayout.cardAspectRatio}
                      options={[
                        { value: "3/4", label: "3/4" },
                        { value: "4/5", label: "4/5" },
                        { value: "1/1", label: "1/1" },
                        { value: "4/3", label: "4/3" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout(
                          "cardAspectRatio",
                          v as SiteLayoutSettings["cardAspectRatio"]
                        )
                      }
                    />

                    <RangeRow
                      label={`Köşe Yuvarlaklığı (${DEVICE_LABELS[device]})`}
                      value={devCardBorderRadius}
                      min={0}
                      max={32}
                      unit="px"
                      onChange={(v) =>
                        updateDeviceSetting("cardBorderRadius", v)
                      }
                    />
                    <RangeRow
                      label={`Kartlar Arası Boşluk (${DEVICE_LABELS[device]})`}
                      value={devCardGap}
                      min={8}
                      max={40}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("cardGap", v)}
                    />
                    <RangeRow
                      label={`Başlık Boyutu (${DEVICE_LABELS[device]})`}
                      value={devCardTitleSize}
                      min={13}
                      max={24}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("cardTitleSize", v)}
                    />
                    <RangeRow
                      label={`Fiyat Boyutu (${DEVICE_LABELS[device]})`}
                      value={devCardPriceSize}
                      min={12}
                      max={22}
                      unit="px"
                      onChange={(v) => updateDeviceSetting("cardPriceSize", v)}
                    />
                    <RangeRow
                      label="Buton Yuvarlaklığı"
                      value={Math.min(baseLayout.buttonBorderRadius, 32)}
                      min={0}
                      max={32}
                      unit="px"
                      onChange={(v) =>
                        updateGlobalLayout("buttonBorderRadius", v)
                      }
                    />

                    <ToggleRow
                      label={`Sepete Ekle Butonu (${DEVICE_LABELS[device]})`}
                      checked={devShowQuickAddButton}
                      onChange={(v) =>
                        updateDeviceSetting("showQuickAddButton", v)
                      }
                    />
                    <ToggleRow
                      label={`Stok & İndirim Rozetleri (${DEVICE_LABELS[device]})`}
                      checked={devShowStockBadges}
                      onChange={(v) =>
                        updateDeviceSetting("showStockBadges", v)
                      }
                    />
                  </>
                )}

                {/* ===== 5. WHATSAPP & YÜZEN BUTON ===== */}
                {section === "whatsapp" && (
                  <>
                    <ToggleRow
                      label={`WhatsApp Butonunu Göster (${DEVICE_LABELS[device]})`}
                      checked={devShowFloatingWhatsApp}
                      onChange={(v) =>
                        updateDeviceSetting("showFloatingWhatsApp", v)
                      }
                    />

                    {/* Visual 4-Corner Mini-Screen Selector */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-[#241608] block">
                        WhatsApp Ekran Konumu ({DEVICE_LABELS[device]})
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            {
                              value: "top-left",
                              label: "Sol Üst",
                              dotClass: "top-1.5 left-1.5",
                            },
                            {
                              value: "top-right",
                              label: "Sağ Üst",
                              dotClass: "top-1.5 right-1.5",
                            },
                            {
                              value: "bottom-left",
                              label: "Sol Alt",
                              dotClass: "bottom-1.5 left-1.5",
                            },
                            {
                              value: "bottom-right",
                              label: "Sağ Alt",
                              dotClass: "bottom-1.5 right-1.5",
                            },
                          ] as const
                        ).map((pos) => {
                          const active = devWhatsappPosition === pos.value;
                          return (
                            <button
                              key={pos.value}
                              type="button"
                              onClick={() =>
                                updateDeviceSetting(
                                  "whatsappPosition",
                                  pos.value
                                )
                              }
                              className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                                active
                                  ? "bg-[#241608] text-[#F8F6F2] border-[#241608] shadow-sm"
                                  : "bg-white text-[#3D2B1A] border-[#E5DDD0] hover:border-[#C5A059]"
                              }`}
                            >
                              <span
                                className={`relative w-9 h-7 rounded-md border shrink-0 ${
                                  active
                                    ? "bg-[#2F1E0E] border-[#C5A059]/40"
                                    : "bg-[#FAF6F0] border-[#DDD4C6]"
                                }`}
                              >
                                <span
                                  className={`absolute w-2.5 h-2.5 rounded-full bg-[#25D366] ${pos.dotClass}`}
                                />
                              </span>
                              <span className="text-xs font-semibold">
                                {pos.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <OptionGrid
                      label="WhatsApp Buton Stili"
                      value={baseLayout.whatsappStyle || "pill"}
                      options={[
                        { value: "pill", label: "Yazılı + İkon" },
                        { value: "icon", label: "Sadece İkon" },
                        { value: "minimal", label: "Minimal Cam" },
                      ]}
                      onChange={(v) =>
                        updateGlobalLayout(
                          "whatsappStyle",
                          v as WhatsAppButtonStyle
                        )
                      }
                    />
                  </>
                )}

                {/* ===== 5B. ALT BİLGİ (FOOTER) & ALT YAZILAR ===== */}
                {section === "footer" && (
                  <>
                    <ToggleRow
                      label="Güven Şeridini Göster (Kargo / SSL / Concierge)"
                      checked={footerSettings.showTrustBar}
                      onChange={(v) => updateFooterSetting("showTrustBar", v)}
                    />

                    {footerSettings.showTrustBar && (
                      <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                        <span className="text-xs font-bold text-[#241608] block">
                          Üst Güven Şeridi Yazıları
                        </span>
                        <TextField
                          label="1. Kutu Başlık (Kargo)"
                          value={footerSettings.trust1Title}
                          onChange={(v) => updateFooterSetting("trust1Title", v)}
                        />
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-[#5C4938] block">
                            Ücretsiz Kargo Limiti (TL) — Sepet &amp; Alt Bilgi
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={50}
                            value={settings.freeShippingLimit}
                            onChange={(e) =>
                              onChange({
                                ...settings,
                                freeShippingLimit: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD4C6] bg-white text-xs font-semibold text-[#241608] outline-none focus:border-[#A67C3B]"
                          />
                        </div>
                        <TextField
                          label="1. Kutu Açıklama (Limitten sonraki yazı)"
                          value={footerSettings.trust1Desc}
                          onChange={(v) => updateFooterSetting("trust1Desc", v)}
                        />
                        <TextField
                          label="2. Kutu Başlık (Güvenlik)"
                          value={footerSettings.trust2Title}
                          onChange={(v) => updateFooterSetting("trust2Title", v)}
                        />
                        <TextField
                          label="2. Kutu Açıklama"
                          value={footerSettings.trust2Desc}
                          onChange={(v) => updateFooterSetting("trust2Desc", v)}
                        />
                        <TextField
                          label="3. Kutu Başlık (Destek)"
                          value={footerSettings.trust3Title}
                          onChange={(v) => updateFooterSetting("trust3Title", v)}
                        />
                        <TextField
                          label="3. Kutu Açıklama"
                          value={footerSettings.trust3Desc}
                          onChange={(v) => updateFooterSetting("trust3Desc", v)}
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Alt Bilgi Marka Açıklaması (Boşsa marka açıklaması kullanılır)
                      </label>
                      <textarea
                        rows={3}
                        value={footerSettings.aboutText || ""}
                        onChange={(e) =>
                          updateFooterSetting("aboutText", e.target.value)
                        }
                        placeholder="Alt kısımda görünecek özel marka açıklaması..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B] resize-none"
                      />
                    </div>

                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                      <span className="text-xs font-bold text-[#241608] block">
                        Sütun Başlıkları &amp; Link Metinleri
                      </span>
                      <TextField
                        label="WhatsApp Link Yazısı"
                        value={footerSettings.whatsappLinkLabel}
                        onChange={(v) =>
                          updateFooterSetting("whatsappLinkLabel", v)
                        }
                      />
                      <TextField
                        label="Instagram Link Yazısı"
                        value={footerSettings.instagramLinkLabel}
                        onChange={(v) =>
                          updateFooterSetting("instagramLinkLabel", v)
                        }
                      />
                      <TextField
                        label="1. Sütun Başlığı"
                        value={footerSettings.collectionsHeading}
                        onChange={(v) =>
                          updateFooterSetting("collectionsHeading", v)
                        }
                      />
                      <TextField
                        label="2. Sütun Başlığı"
                        value={footerSettings.infoHeading}
                        onChange={(v) => updateFooterSetting("infoHeading", v)}
                      />
                      <TextField
                        label="Mesafeli Satış Link Yazısı"
                        value={footerSettings.legalDistanceSalesLabel}
                        onChange={(v) =>
                          updateFooterSetting("legalDistanceSalesLabel", v)
                        }
                      />
                      <TextField
                        label="İade & Değişim Link Yazısı"
                        value={footerSettings.legalReturnsLabel}
                        onChange={(v) =>
                          updateFooterSetting("legalReturnsLabel", v)
                        }
                      />
                      <TextField
                        label="KVKK Link Yazısı"
                        value={footerSettings.legalKvkkLabel}
                        onChange={(v) =>
                          updateFooterSetting("legalKvkkLabel", v)
                        }
                      />
                      <TextField
                        label="3. Sütun Başlığı (Diğer Marka)"
                        value={footerSettings.otherBrandHeading}
                        onChange={(v) =>
                          updateFooterSetting("otherBrandHeading", v)
                        }
                      />
                      <TextField
                        label="Diğer Marka Buton Eki (örn: Keşfet)"
                        value={footerSettings.otherBrandButtonSuffix}
                        onChange={(v) =>
                          updateFooterSetting("otherBrandButtonSuffix", v)
                        }
                      />
                    </div>

                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                      <span className="text-xs font-bold text-[#241608] block">
                        En Alt Şerit &amp; Telif Yazısı
                      </span>
                      <TextField
                        label="Telif Hakkı Metni"
                        value={footerSettings.copyrightText}
                        onChange={(v) =>
                          updateFooterSetting("copyrightText", v)
                        }
                      />
                      <TextField
                        label="Çift Vitrin Link Yazısı"
                        value={footerSettings.splitViewLinkLabel}
                        onChange={(v) =>
                          updateFooterSetting("splitViewLinkLabel", v)
                        }
                      />
                      <TextField
                        label="Yönetim Paneli Link Yazısı"
                        value={footerSettings.adminLinkLabel}
                        onChange={(v) =>
                          updateFooterSetting("adminLinkLabel", v)
                        }
                      />
                    </div>
                  </>
                )}

                {/* ===== 5C. TÜM SİTE METİNLERİ & BUTONLAR ===== */}
                {section === "copy" && (
                  <>
                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                      <span className="text-xs font-bold text-[#241608] block">
                        Ürün Kartları &amp; Buton Yazıları
                      </span>
                      <TextField
                        label="Sepete Ekle Butonu"
                        value={siteCopy.addToCartLabel}
                        onChange={(v) => updateSiteCopy("addToCartLabel", v)}
                      />
                      <TextField
                        label="Sepete Eklendi Bildirimi"
                        value={siteCopy.addedToCartLabel}
                        onChange={(v) => updateSiteCopy("addedToCartLabel", v)}
                      />
                      <TextField
                        label="Stok Yok / Tükendi Yazısı"
                        value={siteCopy.outOfStockLabel}
                        onChange={(v) => updateSiteCopy("outOfStockLabel", v)}
                      />
                      <TextField
                        label="Hızlı İncele Butonu"
                        value={siteCopy.quickViewLabel}
                        onChange={(v) => updateSiteCopy("quickViewLabel", v)}
                      />
                      <TextField
                        label="İndirim Rozeti"
                        value={siteCopy.discountBadgeLabel}
                        onChange={(v) =>
                          updateSiteCopy("discountBadgeLabel", v)
                        }
                      />
                      <TextField
                        label="Öne Çıkan Rozeti"
                        value={siteCopy.featuredBadgeLabel}
                        onChange={(v) =>
                          updateSiteCopy("featuredBadgeLabel", v)
                        }
                      />
                    </div>

                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                      <span className="text-xs font-bold text-[#241608] block">
                        İmza Parça Vitrini &amp; WhatsApp
                      </span>
                      <TextField
                        label="İmza Parça Üst Etiketi"
                        value={siteCopy.spotlightEyebrow}
                        onChange={(v) => updateSiteCopy("spotlightEyebrow", v)}
                      />
                      <TextField
                        label="İmza Parça Butonu"
                        value={siteCopy.spotlightButtonLabel}
                        onChange={(v) =>
                          updateSiteCopy("spotlightButtonLabel", v)
                        }
                      />
                      <TextField
                        label="Yüzen WhatsApp Üst Yazı"
                        value={siteCopy.whatsappTopLabel}
                        onChange={(v) => updateSiteCopy("whatsappTopLabel", v)}
                      />
                      <TextField
                        label="Yüzen WhatsApp Ana Yazı"
                        value={siteCopy.whatsappMainLabel}
                        onChange={(v) => updateSiteCopy("whatsappMainLabel", v)}
                      />
                    </div>

                    <div className="p-3 rounded-xl border border-[#EAE3D7] bg-[#FAF6F0] space-y-2.5">
                      <span className="text-xs font-bold text-[#241608] block">
                        Üst Menü, Arama, Sıralama &amp; Giriş İpucu
                      </span>
                      <TextField
                        label="Üst Menü Sepet Yazısı"
                        value={siteCopy.headerCartLabel}
                        onChange={(v) => updateSiteCopy("headerCartLabel", v)}
                      />
                      <TextField
                        label="Giriş Ekranı Kaydırma İpucu"
                        value={siteCopy.splitDragHint}
                        onChange={(v) => updateSiteCopy("splitDragHint", v)}
                      />
                      <TextField
                        label="Arama Kutusu İpucu"
                        value={siteCopy.searchPlaceholder}
                        onChange={(v) => updateSiteCopy("searchPlaceholder", v)}
                      />
                      <TextField
                        label="Sıralama: Öne Çıkanlar"
                        value={siteCopy.sortFeaturedLabel}
                        onChange={(v) => updateSiteCopy("sortFeaturedLabel", v)}
                      />
                      <TextField
                        label="Sıralama: Fiyat Artan"
                        value={siteCopy.sortPriceAscLabel}
                        onChange={(v) => updateSiteCopy("sortPriceAscLabel", v)}
                      />
                      <TextField
                        label="Sıralama: Fiyat Azalan"
                        value={siteCopy.sortPriceDescLabel}
                        onChange={(v) =>
                          updateSiteCopy("sortPriceDescLabel", v)
                        }
                      />
                      <TextField
                        label="Ürün Bulunamadı Başlığı"
                        value={siteCopy.emptyFilterTitle}
                        onChange={(v) => updateSiteCopy("emptyFilterTitle", v)}
                      />
                      <TextField
                        label="Ürün Bulunamadı Açıklaması"
                        value={siteCopy.emptyFilterDesc}
                        onChange={(v) => updateSiteCopy("emptyFilterDesc", v)}
                      />
                      <TextField
                        label="Filtre Sıfırlama Butonu"
                        value={siteCopy.emptyFilterResetLabel}
                        onChange={(v) =>
                          updateSiteCopy("emptyFilterResetLabel", v)
                        }
                      />
                    </div>
                  </>
                )}

                {/* ===== 6. RENK PALETİ & TEMA ===== */}
                {section === "colors" && (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Hazır Lüks Paletler (6 Çeşit)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {COLOR_PRESETS.map((p) => (
                          <button
                            key={p.name}
                            type="button"
                            onClick={() => applyColorPreset(p)}
                            className="p-2.5 rounded-xl border border-gray-200 hover:border-[#C5A059] text-left space-y-1.5 transition-all"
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

                {/* ===== 7. KATEGORİLER & ARAMA ===== */}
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
                          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B]"
                        />
                        <button
                          type="button"
                          onClick={addCategory}
                          className="px-3 py-2 rounded-lg bg-[#241608] text-white text-xs font-semibold inline-flex items-center gap-1"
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

                    <div className="pt-2 border-t border-gray-100">
                      <ToggleRow
                        label={`Arama & Sıralama Çubuğu (${DEVICE_LABELS[device]})`}
                        checked={devShowSearchBar}
                        onChange={(v) =>
                          updateDeviceSetting("showSearchBar", v)
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ==================== RIGHT CANVAS: REAL SCROLLABLE LIVE INTERACTIVE SITE ==================== */}
        <div
          className={`lg:col-span-8 bg-[#E6E8EC] p-3 sm:p-5 flex flex-col items-center justify-start ${
            mobileView === "editor" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div
            className="w-full rounded-2xl shadow-2xl overflow-hidden border border-black/15 transition-all duration-300 flex flex-col bg-[#1E1E22]"
            style={{
              maxWidth:
                device === "mobile"
                  ? "390px"
                  : device === "tablet"
                  ? "740px"
                  : "100%",
              height: device === "mobile" ? "740px" : "780px",
            }}
          >
            {/* Browser / Device Frame Top Bar */}
            <div className="px-3 py-2 bg-[#1B1B1F] text-gray-300 flex items-center justify-between text-[11px] shrink-0 border-b border-white/10">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span className="px-2.5 py-0.5 rounded bg-white/10 text-[10px] font-mono truncate max-w-[240px]">
                {previewPage === "split" ? "/ (Çift Vitrin)" : `/shop/${selectedBrand}`} ({DEVICE_LABELS[device]})
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">
                ● Canlı &amp; Kaydırılabilir
              </span>
            </div>

            {/* REAL Interactive Scrollable Storefront iframe */}
            <div className="relative flex-1 w-full bg-[#241608]">
              {!iframeReady && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#241608] text-[#F8F6F2] text-xs">
                  <Loader2 className="w-5 h-5 animate-spin text-[#C5A059]" />
                  <span>Canlı site yükleniyor...</span>
                </div>
              )}
              <iframe
                ref={iframeRef}
                key={previewPage === "split" ? "split-root" : `shop-${selectedBrand}`}
                src={
                  previewPage === "split"
                    ? "/?preview=1"
                    : `/shop/${selectedBrand}?preview=1`
                }
                title="Canlı Mağaza Önizlemesi"
                onLoad={() => {
                  setIframeReady(true);
                  syncPreviewToIframe();
                }}
                className="w-full h-full border-0 block"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OptionGrid({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-[#241608] block">
        {label}
      </label>
      <div className="grid grid-cols-2 gap-1.5">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all ${
              value === opt.value
                ? "bg-[#241608] text-[#F8F6F2] border-[#241608] shadow-sm"
                : "bg-white text-[#3D2B1A] border-[#E5DDD0] hover:border-[#C5A059]"
            }`}
          >
            {opt.label}
          </button>
        ))}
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
        <span className="font-medium text-[#3D2B1A]">{label}</span>
        <span className="font-semibold text-[#8A6228]">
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
        className="w-full accent-[#241608] cursor-pointer"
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
      <span className="text-xs font-medium text-[#3D2B1A]">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded-lg border border-[#DDD4C6] cursor-pointer bg-transparent p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-20 px-2 py-1 rounded-md border border-[#DDD4C6] text-xs font-mono uppercase"
        />
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] font-medium text-[#5C4938] block">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD4C6] bg-white text-xs text-[#241608] outline-none focus:border-[#A67C3B]"
      />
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
      <span className="text-xs font-medium text-[#3D2B1A]">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded accent-[#241608]"
      />
    </label>
  );
}

function LinkTargetPicker({
  label,
  value,
  onChange,
  brand,
  categories,
  products,
  whatsappNumber,
  allowEmpty = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  brand: BrandId;
  categories: string[];
  products: Product[];
  whatsappNumber?: string;
  allowEmpty?: boolean;
}) {
  const cleanPhone = (whatsappNumber || "905551234567").replace(/\D/g, "");
  const presets: { label: string; url: string }[] = [
    ...(allowEmpty ? [{ label: "Varsayılan (Kategori Filtrele)", url: "" }] : []),
    { label: "BROWNIE Mağazası", url: "/shop/brownie" },
    {
      label: "BROWNIE BAG Mağazası",
      url: "/shop/brownie-bag",
    },
    ...categories.slice(1).map((cat) => ({
      label: `Kategori: ${cat}`,
      url: `/shop/${brand}?category=${encodeURIComponent(cat)}`,
    })),
    ...products
      .filter((p) => p.active && p.brand === brand)
      .slice(0, 12)
      .map((p) => ({
        label: `Ürün: ${p.title.slice(0, 34)}${p.title.length > 34 ? "..." : ""}`,
        url: `/product/${p.id}`,
      })),
    { label: "Sepet Sayfası", url: "/sepet" },
    { label: "Ödeme Ekranı", url: "/odeme" },
    {
      label: "WhatsApp Sipariş Hattı",
      url: `https://wa.me/${cleanPhone}`,
    },
  ];

  const isPreset = presets.some((p) => p.url === value);
  const [externalMode, setExternalMode] = useState<boolean>(
    !isPreset && Boolean(value)
  );

  const showExternalInput = externalMode || (!isPreset && Boolean(value));

  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-[#3D2B1A] flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1">
          <Link2 className="w-3 h-3 text-[#A67C3B]" />
          <span>{label}</span>
        </span>
        {showExternalInput && (
          <span className="text-[10px] font-bold text-[#8A6228]">
            Harici Site
          </span>
        )}
      </label>
      <select
        value={showExternalInput ? "__external__" : value}
        onChange={(e) => {
          const next = e.target.value;
          if (next === "__external__") {
            setExternalMode(true);
            if (isPreset || !value) onChange("https://");
          } else {
            setExternalMode(false);
            onChange(next);
          }
        }}
        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-[#A67C3B]"
      >
        {presets.map((p) => (
          <option key={p.url || "empty"} value={p.url}>
            {p.label}
          </option>
        ))}
        <option value="__external__">Başka Bir Siteye Yönlendir (Link Yapıştır)</option>
      </select>

      {!showExternalInput ? (
        <button
          type="button"
          onClick={() => {
            setExternalMode(true);
            if (isPreset || !value) onChange("https://");
          }}
          className="w-full py-1.5 px-2.5 rounded-lg border border-dashed border-[#C5A059]/75 bg-[#FAF6F0] hover:bg-[#F2EAE0] text-[11px] font-semibold text-[#8A6228] inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <ExternalLink className="w-3 h-3" />
          <span>Başka Bir Siteye Yönlendir</span>
        </button>
      ) : (
        <div className="space-y-1.5 p-2 rounded-lg bg-[#FAF6F0] border border-[#C5A059]/50">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://ornek-site.com"
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#C5A059] bg-white text-xs outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setExternalMode(false);
              onChange(allowEmpty ? "" : `/shop/${brand}`);
            }}
            className="text-[10px] font-semibold text-[#7A6857] hover:text-[#241608] underline"
          >
            Site içi kategori / sayfaya dön
          </button>
        </div>
      )}
    </div>
  );
}
