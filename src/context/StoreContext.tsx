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
  Product,
  SiteLayoutSettings,
  StoreSettings,
} from "@/types";
import {
  DEFAULT_LAYOUT_SETTINGS,
  DEFAULT_SETTINGS,
  SEED_PRODUCTS,
} from "@/lib/seedData";
import { BRANDS, BrandConfig } from "@/lib/brands";
import { fetchProducts, fetchStoreSettings } from "@/lib/firestoreService";

interface StoreContextValue {
  activeBrand: BrandId;
  setActiveBrand: (brand: BrandId) => void;
  products: Product[];
  loadingProducts: boolean;
  refreshProducts: () => Promise<void>;
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  layout: SiteLayoutSettings;
  getBrandTheme: (brand: BrandId) => BrandConfig;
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
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "brownie_luxury_cart_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [activeBrand, setActiveBrand] = useState<BrandId>("brownie");
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  // Hydrate cart from localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        setCart(JSON.parse(saved));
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

  useEffect(() => {
    refreshProducts();
    refreshSettings();
  }, [refreshProducts, refreshSettings]);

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
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart]
  );

  const shippingCost = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return cartSubtotal >= settings.freeShippingLimit ? 0 : settings.shippingFee;
  }, [cartSubtotal, settings.freeShippingLimit, settings.shippingFee]);

  const cartTotal = cartSubtotal + shippingCost;

  const layout = useMemo<SiteLayoutSettings>(
    () => ({
      ...DEFAULT_LAYOUT_SETTINGS,
      ...(settings.theme?.layout || {}),
    }),
    [settings.theme?.layout]
  );

  const getBrandTheme = useCallback(
    (brand: BrandId): BrandConfig => {
      const base = BRANDS[brand];
      const override = settings.theme?.brands?.[brand];
      if (!override) return base;
      return {
        ...base,
        displayName: override.displayName || base.displayName,
        tagline: override.tagline || base.tagline,
        subtitle: override.subtitle || base.subtitle,
        description: override.description || base.description,
        heroImage: override.heroImage || base.heroImage,
        logo: override.logo || base.logo,
        bg: override.bg || base.bg,
        surface: override.surface || base.surface,
        text: override.text || base.text,
        accent: override.accent || base.accent,
        muted: override.muted || base.muted,
        categories:
          override.categories && override.categories.length > 0
            ? override.categories
            : base.categories,
      };
    },
    [settings.theme?.brands]
  );

  const value = useMemo(
    () => ({
      activeBrand,
      setActiveBrand,
      products,
      loadingProducts,
      refreshProducts,
      settings,
      refreshSettings,
      layout,
      getBrandTheme,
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
    }),
    [
      activeBrand,
      products,
      loadingProducts,
      refreshProducts,
      settings,
      refreshSettings,
      layout,
      getBrandTheme,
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
