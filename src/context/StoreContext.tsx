"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  BrandId,
  CartItem,
  DeviceKind,
  DiscountCoupon,
  FooterSettings,
  Product,
  SiteCopySettings,
  SiteLayoutSettings,
  StoreSettings,
} from "@/types";
import {
  DEFAULT_COUPONS,
  DEFAULT_FOOTER_SETTINGS,
  DEFAULT_LAYOUT_SETTINGS,
  DEFAULT_SETTINGS,
  DEFAULT_SITE_COPY,
  SEED_PRODUCTS,
} from "@/lib/seedData";
import { BRANDS, BrandConfig } from "@/lib/brands";
import {
  fetchCoupons,
  fetchProducts,
  fetchStoreSettings,
  STORE_SYNC_CHANNEL,
  STORE_SYNC_TS_KEY,
  SyncTopic,
} from "@/lib/firestoreService";

interface CouponApplyResult {
  ok: boolean;
  message: string;
}

interface StoreContextValue {
  activeBrand: BrandId;
  setActiveBrand: (brand: BrandId) => void;
  products: Product[];
  loadingProducts: boolean;
  refreshProducts: () => Promise<void>;
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  activeDevice: DeviceKind;
  coupons: DiscountCoupon[];
  refreshCoupons: () => Promise<void>;
  appliedCoupon: DiscountCoupon | null;
  applyCoupon: (code: string) => CouponApplyResult;
  removeCoupon: () => void;
  discountAmount: number;
  layout: SiteLayoutSettings;
  footer: FooterSettings;
  copy: SiteCopySettings;
  getBrandTheme: (brand: BrandId) => BrandConfig;
  favorites: string[];
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  removeFromCart: (index: number) => void;
  updateQuantity: (index: number, delta: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  shippingCost: number;
  cartTotal: number;
  hydrated: boolean;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "brownie_luxury_cart_v1";
const FAVORITES_STORAGE_KEY = "brownie_luxury_favorites_v1";

function isHexColorDark(hex: string, fallback: boolean): boolean {
  const cleaned = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

function hexToRgba(hex: string, alpha: number, fallback: string): string {
  const cleaned = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [activeBrand, setActiveBrand] = useState<BrandId>("brownie");
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [previewDraftSettings, setPreviewDraftSettings] =
    useState<StoreSettings | null>(null);
  const [previewDeviceOverride, setPreviewDeviceOverride] =
    useState<DeviceKind | null>(null);
  const [viewportDevice, setViewportDevice] = useState<DeviceKind>("desktop");
  const [coupons, setCoupons] = useState<DiscountCoupon[]>(DEFAULT_COUPONS);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  // Hydrate cart & favorites from localStorage
  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
      const savedFavs = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(favorites)
      );
    } catch {
      // ignore
    }
  }, [favorites, hydrated]);

  const refreshProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const list = await fetchProducts(false);
      setProducts(list);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    const s = await fetchStoreSettings();
    setSettings(s);
  }, []);

  const refreshCoupons = useCallback(async () => {
    const list = await fetchCoupons();
    setCoupons(list);
  }, []);

  useEffect(() => {
    refreshProducts();
    refreshSettings();
    refreshCoupons();
  }, [refreshProducts, refreshSettings, refreshCoupons]);

  // Live cross-tab sync so Admin Panel changes immediately reflect on open storefront tabs
  useEffect(() => {
    const handleSync = (topic: SyncTopic) => {
      if (topic === "products" || topic === "all") refreshProducts();
      if (topic === "settings" || topic === "all") refreshSettings();
      if (topic === "coupons" || topic === "all") refreshCoupons();
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(STORE_SYNC_CHANNEL);
        channel.onmessage = (event) => {
          const topic = (event.data?.topic as SyncTopic) || "all";
          handleSync(topic);
        };
      }
    } catch {
      // ignore
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_SYNC_TS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as { topic?: SyncTopic };
          handleSync(parsed.topic || "all");
        } catch {
          handleSync("all");
        }
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
    };
  }, [refreshProducts, refreshSettings, refreshCoupons]);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const isFavorite = useCallback(
    (productId: string) => favorites.includes(productId),
    [favorites]
  );

  const addToCart = useCallback((item: CartItem, openDrawer = true) => {
    setCart((prev) => {
      const key = JSON.stringify(item.selectedVariants);
      const existingIndex = prev.findIndex(
        (c) =>
          c.productId === item.productId &&
          JSON.stringify(c.selectedVariants) === key
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + item.quantity,
        };
        return updated;
      }
      return [...prev, item];
    });
    if (openDrawer) {
      setIsCartOpen(true);
    }
  }, []);

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateQuantity = useCallback((index: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item, i) =>
          i === index ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode(null);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart]
  );

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    const found = coupons.find(
      (c) => c.active && c.code.toUpperCase() === appliedCouponCode.toUpperCase()
    );
    if (!found) return null;
    const eligibleSubtotal =
      found.brand === "all"
        ? cartSubtotal
        : cart
            .filter((item) => item.brand === found.brand)
            .reduce((acc, item) => acc + item.price * item.quantity, 0);
    if (eligibleSubtotal < found.minCartAmount || eligibleSubtotal <= 0) {
      return null;
    }
    return found;
  }, [appliedCouponCode, coupons, cart, cartSubtotal]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const eligibleSubtotal =
      appliedCoupon.brand === "all"
        ? cartSubtotal
        : cart
            .filter((item) => item.brand === appliedCoupon.brand)
            .reduce((acc, item) => acc + item.price * item.quantity, 0);
    if (eligibleSubtotal <= 0) return 0;
    if (appliedCoupon.type === "percentage") {
      return Math.min(
        eligibleSubtotal,
        Math.round((eligibleSubtotal * appliedCoupon.value) / 100)
      );
    }
    return Math.min(eligibleSubtotal, appliedCoupon.value);
  }, [appliedCoupon, cart, cartSubtotal]);

  const applyCoupon = useCallback(
    (rawCode: string): CouponApplyResult => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: "Lütfen bir kupon kodu girin." };
      }
      const match = coupons.find(
        (c) => c.code.trim().toUpperCase() === normalized
      );
      if (!match) {
        return { ok: false, message: "Geçersiz kupon kodu." };
      }
      if (!match.active) {
        return { ok: false, message: "Bu kupon kodu şu anda aktif değil." };
      }
      const eligibleSubtotal =
        match.brand === "all"
          ? cartSubtotal
          : cart
              .filter((item) => item.brand === match.brand)
              .reduce((acc, item) => acc + item.price * item.quantity, 0);
      if (match.brand !== "all" && eligibleSubtotal === 0) {
        const brandLabel = BRANDS[match.brand].displayName;
        return {
          ok: false,
          message: `Bu kupon yalnızca ${brandLabel} ürünlerinde geçerlidir.`,
        };
      }
      if (eligibleSubtotal < match.minCartAmount) {
        return {
          ok: false,
          message: `Bu kupon için minimum sepet tutarı ${match.minCartAmount.toLocaleString("tr-TR")} TL olmalıdır.`,
        };
      }
      setAppliedCouponCode(match.code);
      return {
        ok: true,
        message: `${match.code} kuponu sepetinize uygulandı.`,
      };
    },
    [coupons, cart, cartSubtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
  }, []);

  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);

  const shippingCost = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return discountedSubtotal >= settings.freeShippingLimit
      ? 0
      : settings.shippingFee;
  }, [
    cartSubtotal,
    discountedSubtotal,
    settings.freeShippingLimit,
    settings.shippingFee,
  ]);

  const cartTotal = discountedSubtotal + shippingCost;

  // Track real viewport device (mobile / tablet / desktop) + Live Studio iframe postMessage bridge
  useEffect(() => {
    const computeDevice = () => {
      const w = window.innerWidth;
      if (w < 640) setViewportDevice("mobile");
      else if (w < 1024) setViewportDevice("tablet");
      else setViewportDevice("desktop");
    };
    computeDevice();
    window.addEventListener("resize", computeDevice);

    let highlightTimer: number | null = null;
    let lastHighlightedEl: HTMLElement | null = null;

    const clearHighlight = () => {
      if (lastHighlightedEl) {
        lastHighlightedEl.style.outline = "";
        lastHighlightedEl.style.outlineOffset = "";
        lastHighlightedEl = null;
      }
      if (highlightTimer) {
        window.clearTimeout(highlightTimer);
        highlightTimer = null;
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (data && data.type === "BROWNIE_PREVIEW_SYNC" && data.settings) {
        setPreviewDraftSettings(data.settings as StoreSettings);
        if (
          data.previewDevice === "desktop" ||
          data.previewDevice === "tablet" ||
          data.previewDevice === "mobile"
        ) {
          setPreviewDeviceOverride(data.previewDevice);
        }
      } else if (data && data.type === "BROWNIE_PREVIEW_SCROLL" && data.section) {
        const targetId = String(data.section);
        clearHighlight();

        if (targetId === "header") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }

        const el = document.querySelector<HTMLElement>(
          `[data-studio-section="${targetId}"]`
        );
        if (el) {
          if (targetId !== "header" && targetId !== "whatsapp") {
            el.scrollIntoView({
              behavior: "smooth",
              block: targetId === "footer" ? "end" : "center",
            });
          }
          el.style.outline = "2px solid #C5A059";
          el.style.outlineOffset = "-2px";
          el.style.transition = "outline 0.25s ease";
          lastHighlightedEl = el;
          highlightTimer = window.setTimeout(clearHighlight, 1600);
        }
      }
    };
    window.addEventListener("message", onMessage);

    // Notify parent Theme Studio if loaded inside preview iframe
    if (
      window.parent &&
      window.parent !== window &&
      window.location.search.includes("preview=1")
    ) {
      window.parent.postMessage(
        { type: "BROWNIE_PREVIEW_READY" },
        window.location.origin
      );
    }

    return () => {
      clearHighlight();
      window.removeEventListener("resize", computeDevice);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  const activeDevice: DeviceKind = previewDeviceOverride || viewportDevice;
  const rawSettings: StoreSettings = previewDraftSettings || settings;
  const deviceOverride = rawSettings.theme?.deviceOverrides?.[activeDevice];

  const effectiveSettings = useMemo<StoreSettings>(() => {
    if (!deviceOverride) return rawSettings;
    return {
      ...rawSettings,
      announcementText:
        deviceOverride.announcementText !== undefined
          ? deviceOverride.announcementText
          : rawSettings.announcementText,
    };
  }, [rawSettings, deviceOverride]);

  const layout = useMemo<SiteLayoutSettings>(() => {
    const base: SiteLayoutSettings = {
      ...DEFAULT_LAYOUT_SETTINGS,
      ...(rawSettings.theme?.layout || {}),
    };
    const resolvedDesktop =
      activeDevice === "desktop" &&
      deviceOverride?.gridColumns &&
      deviceOverride.gridColumns >= 2
        ? (deviceOverride.gridColumns as 2 | 3 | 4)
        : base.gridColumnsDesktop;
    const resolvedTablet =
      activeDevice === "tablet" &&
      deviceOverride?.gridColumns &&
      deviceOverride.gridColumns >= 2 &&
      deviceOverride.gridColumns <= 3
        ? (deviceOverride.gridColumns as 2 | 3)
        : base.gridColumnsTablet || 2;
    const resolvedMobile =
      activeDevice === "mobile" &&
      deviceOverride?.gridColumns &&
      deviceOverride.gridColumns <= 2
        ? (deviceOverride.gridColumns as 1 | 2)
        : base.gridColumnsMobile;

    const activeGridColumns: 1 | 2 | 3 | 4 =
      activeDevice === "mobile"
        ? resolvedMobile
        : activeDevice === "tablet"
        ? resolvedTablet
        : resolvedDesktop;

    if (!deviceOverride) {
      return {
        ...base,
        gridColumnsTablet: resolvedTablet,
        activeGridColumns,
      };
    }
    return {
      ...base,
      showAnnouncementBar:
        deviceOverride.showAnnouncementBar ?? base.showAnnouncementBar,
      headerHeight: deviceOverride.headerHeight ?? base.headerHeight,
      logoWidth: deviceOverride.logoWidth ?? base.logoWidth,
      heroTitleSize: deviceOverride.heroTitleSize ?? base.heroTitleSize,
      heroPaddingY: deviceOverride.heroPaddingY ?? base.heroPaddingY,
      gridColumnsDesktop: resolvedDesktop,
      gridColumnsTablet: resolvedTablet,
      gridColumnsMobile: resolvedMobile,
      activeGridColumns,
      cardGap: deviceOverride.cardGap ?? base.cardGap,
      cardBorderRadius:
        deviceOverride.cardBorderRadius ?? base.cardBorderRadius,
      cardTitleSize: deviceOverride.cardTitleSize ?? base.cardTitleSize,
      cardPriceSize: deviceOverride.cardPriceSize ?? base.cardPriceSize,
      showSearchBar: deviceOverride.showSearchBar ?? base.showSearchBar,
      showQuickAddButton:
        deviceOverride.showQuickAddButton ?? base.showQuickAddButton,
      showStockBadges: deviceOverride.showStockBadges ?? base.showStockBadges,
      showFloatingWhatsApp:
        deviceOverride.showFloatingWhatsApp ?? base.showFloatingWhatsApp,
      whatsappPosition:
        deviceOverride.whatsappPosition ?? base.whatsappPosition,
    };
  }, [rawSettings.theme?.layout, deviceOverride, activeDevice]);

  const footer = useMemo<FooterSettings>(
    () => ({
      ...DEFAULT_FOOTER_SETTINGS,
      ...(rawSettings.theme?.footer || {}),
    }),
    [rawSettings.theme?.footer]
  );

  const copy = useMemo<SiteCopySettings>(
    () => ({
      ...DEFAULT_SITE_COPY,
      ...(rawSettings.theme?.copy || {}),
    }),
    [rawSettings.theme?.copy]
  );

  const getBrandTheme = useCallback(
    (brand: BrandId): BrandConfig => {
      const base = BRANDS[brand];
      const override = rawSettings.theme?.brands?.[brand];
      if (!override) return base;
      const bg = override.bg || base.bg;
      const accent = override.accent || base.accent;
      const isDark = isHexColorDark(bg, base.isDark);
      const border = hexToRgba(accent, isDark ? 0.24 : 0.22, base.border);

      const rawCats =
        override.categories && override.categories.length > 0
          ? override.categories
          : base.categories;
      const categories = rawCats.includes(base.allCategoryLabel)
        ? rawCats
        : [base.allCategoryLabel, ...rawCats];

      return {
        ...base,
        displayName: override.displayName || base.displayName,
        tagline: override.tagline || base.tagline,
        subtitle: override.subtitle || base.subtitle,
        description: override.description || base.description,
        heroImage: override.heroImage || base.heroImage,
        splitImage: override.splitImage || base.splitImage || override.heroImage || base.heroImage,
        splitImageOpacity:
          override.splitImageOpacity ?? base.splitImageOpacity ?? 38,
        splitOverlayOpacity:
          override.splitOverlayOpacity ?? base.splitOverlayOpacity ?? 74,
        splitImageBlur: override.splitImageBlur ?? base.splitImageBlur ?? 0,
        ctaText: override.ctaText || base.ctaText || "Koleksiyonu Gör",
        ctaLink: override.ctaLink || base.ctaLink || `/shop/${brand}`,
        heroImageOpacity:
          override.heroImageOpacity ?? base.heroImageOpacity ?? 22,
        heroOverlayOpacity:
          override.heroOverlayOpacity ?? base.heroOverlayOpacity ?? 82,
        showcaseOverlayOpacity:
          override.showcaseOverlayOpacity ?? base.showcaseOverlayOpacity ?? 78,
        showSlides: override.showSlides ?? base.showSlides ?? true,
        slideSwipeEnabled:
          override.slideSwipeEnabled ?? base.slideSwipeEnabled ?? true,
        slideAutoplaySeconds:
          override.slideAutoplaySeconds ?? base.slideAutoplaySeconds ?? 5,
        slideHeight: override.slideHeight ?? base.slideHeight ?? 420,
        slideTransition:
          override.slideTransition ?? base.slideTransition ?? "fade",
        slides: override.slides ?? [],
        logo: override.logo || base.logo,
        bg,
        surface: override.surface || base.surface,
        text: override.text || base.text,
        accent,
        muted: override.muted || base.muted,
        isDark,
        border,
        categories,
        showShowcase: override.showShowcase ?? true,
        showcaseTitle: override.showcaseTitle || "Öne Çıkan Koleksiyonlar",
        showcaseTiles: override.showcaseTiles || [],
      };
    },
    [rawSettings.theme?.brands]
  );

  const value = useMemo(
    () => ({
      activeBrand,
      setActiveBrand,
      products,
      loadingProducts,
      refreshProducts,
      settings: effectiveSettings,
      refreshSettings,
      activeDevice,
      coupons,
      refreshCoupons,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      discountAmount,
      layout,
      footer,
      copy,
      getBrandTheme,
      favorites,
      toggleFavorite,
      isFavorite,
      cart,
      isCartOpen,
      setIsCartOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount,
      cartSubtotal,
      shippingCost,
      cartTotal,
      hydrated,
    }),
    [
      activeBrand,
      products,
      loadingProducts,
      refreshProducts,
      effectiveSettings,
      refreshSettings,
      activeDevice,
      coupons,
      refreshCoupons,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      discountAmount,
      layout,
      footer,
      copy,
      getBrandTheme,
      favorites,
      toggleFavorite,
      isFavorite,
      cart,
      isCartOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount,
      cartSubtotal,
      shippingCost,
      cartTotal,
      hydrated,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}
