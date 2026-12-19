"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";
import {
  Home,
  ShoppingBag,
  ShoppingCart,
  Users,
  Percent,
  Palette,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  Loader2,
  CheckCircle2,
  Database,
  Lock,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
  ExternalLink,
  Search,
  Sparkles,
  TrendingUp,
  Menu,
  X,
  UserPlus,
  Shield,
  PackageCheck,
} from "lucide-react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import {
  authenticateAdminUser,
  createOrder,
  deleteAdminUser,
  deleteCoupon,
  deleteOrder,
  deleteProduct,
  fetchAdminUsers,
  fetchCoupons,
  fetchOrders,
  fetchProducts,
  fetchStoreSettings,
  saveAdminUser,
  saveCoupon,
  saveProduct,
  saveStoreSettings,
  seedInitialProductsToFirestore,
  updateOrderStatus,
} from "@/lib/firestoreService";
import {
  AdminRole,
  AdminUser,
  BrandId,
  DiscountCoupon,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from "@/types";
import { DEFAULT_SETTINGS } from "@/lib/seedData";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/context/StoreContext";
import { ProductFormModal } from "./ProductFormModal";
import { ThemeEditorPanel } from "./ThemeEditorPanel";
import { AdminLoginOverlay } from "./AdminLoginOverlay";

type AdminTab =
  | "dashboard"
  | "products"
  | "stock"
  | "orders"
  | "discounts"
  | "theme"
  | "users"
  | "settings";

const SESSION_KEY = "brownie_admin_session_v1";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  preparing: "Hazırlanıyor",
  shipped: "Kargoya Verildi",
  delivered: "Teslim Edildi",
  cancelled: "İptal Edildi",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Onaylandı / Ödendi",
  pending_whatsapp: "WhatsApp Onay Bekliyor",
  pending_paytr: "PayTR Bekliyor",
  pending_iban: "IBAN Onay Bekliyor",
  failed: "Başarısız",
};

const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Süper Yönetici",
  editor: "Editör",
  viewer: "Görüntüleyici",
};

export function AdminDashboard() {
  const { refreshProducts, refreshSettings, refreshCoupons } = useStore();

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [localAdmin, setLocalAdmin] = useState<AdminUser | null>(null);
  const pendingAdminRef = useRef<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Navigation & UI
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [themeDirty, setThemeDirty] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [channelFilter, setChannelFilter] = useState<"all" | BrandId>("all");
  const [dateRange, setDateRange] = useState<
    "daily" | "weekly" | "this_month" | "last_30_days" | "yearly"
  >("weekly");
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Products state
  const [brandFilter, setBrandFilter] = useState<"all" | BrandId>("all");
  const [productSearch, setProductSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // New User form
  const [newUserForm, setNewUserForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    role: "editor" as AdminRole,
  });

  // New Coupon form
  const [newCouponForm, setNewCouponForm] = useState({
    code: "",
    type: "percentage" as "percentage" | "fixed",
    value: 10,
    minCartAmount: 1000,
    brand: "all" as "all" | BrandId,
  });

  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Restore session
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        setLocalAdmin(JSON.parse(saved) as AdminUser);
      }
    } catch {
      // ignore
    }

    if (!isFirebaseConfigured || !auth) {
      setAuthChecking(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setFirebaseUser(currentUser);
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  const isAuthenticated = Boolean(localAdmin || firebaseUser);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [prods, ords, sets, users, coups] = await Promise.all([
        fetchProducts(true),
        fetchOrders(),
        fetchStoreSettings(),
        fetchAdminUsers(),
        fetchCoupons(),
      ]);
      setProducts(prods);
      setOrders(ords);
      setSettings(sets);
      setAdminUsers(users);
      setCoupons(coups);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();
    }
  }, [isAuthenticated, loadAllData]);

  const handleAuthenticate = async (
    ident: string,
    pass: string
  ): Promise<boolean> => {
    try {
      // 1) Local / Firestore AdminUser table
      const matched = await authenticateAdminUser(ident, pass);
      if (matched) {
        pendingAdminRef.current = matched;
        return true;
      }

      // 2) Fallback to Firebase Auth email/password if configured
      if (isFirebaseConfigured && auth && ident.includes("@")) {
        await signInWithEmailAndPassword(auth, ident.trim(), pass);
        return true;
      }

      return false;
    } catch {
      return false;
    }
  };

  const handleLoginSuccessComplete = useCallback(() => {
    const confirmed = pendingAdminRef.current;
    if (confirmed) {
      setLocalAdmin(confirmed);
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(confirmed));
      } catch {
        // ignore
      }
      pendingAdminRef.current = null;
    }
  }, []);

  const handleLogout = async () => {
    setLocalAdmin(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    if (isFirebaseConfigured && auth && firebaseUser) {
      await signOut(auth);
    }
  };

  // Product actions
  const handleSaveProduct = async (
    productData: Omit<Product, "id"> & { id?: string }
  ) => {
    await saveProduct(productData);
    await loadAllData();
    await refreshProducts();
    showToast(productData.id ? "Ürün güncellendi." : "Yeni ürün eklendi.");
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`"${product.title}" ürününü silmek istediğinize emin misiniz?`)) {
      return;
    }
    await deleteProduct(product.id);
    await loadAllData();
    await refreshProducts();
    showToast("Ürün silindi.");
  };

  const handleToggleActive = async (product: Product) => {
    await saveProduct({ ...product, active: !product.active });
    await loadAllData();
    await refreshProducts();
    showToast(product.active ? "Ürün gizlendi." : "Ürün yayına alındı.");
  };

  const switchTab = (nextTab: AdminTab) => {
    if (activeTab === "theme" && nextTab !== "theme" && themeDirty) {
      const ok = window.confirm(
        "Tema & Görünüm bölümünde kaydedilmemiş değişiklikleriniz var. Kaydetmeden çıkmak istiyor musunuz?"
      );
      if (!ok) return;
      setThemeDirty(false);
    }
    setActiveTab(nextTab);
    setMobileMenuOpen(false);
  };

  const handleQuickStockPriceSave = async (
    product: Product,
    nextStock: number,
    nextPrice: number,
    nextDiscountPrice: number | null
  ) => {
    await saveProduct({
      ...product,
      stock: nextStock,
      price: nextPrice,
      discountPrice: nextDiscountPrice,
    });
    await loadAllData();
    await refreshProducts();
    showToast(`"${product.title}" stok/fiyat güncellendi.`);
  };

  const handleSeedDemo = async () => {
    const count = await seedInitialProductsToFirestore();
    await loadAllData();
    await refreshProducts();
    showToast(
      count > 0
        ? `${count} demo ürün Firestore'a yüklendi.`
        : "Demo ürünleri zaten aktif."
    );
  };

  // Settings & Theme save
  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings(settings);
      await refreshSettings();
      showToast("Tüm ayarlar ve görünüm değişiklikleri yayınlandı.");
    } finally {
      setSavingSettings(false);
    }
  };

  // Order status & payment approval
  const handleOrderStatusChange = async (
    orderId: string,
    orderStatus: OrderStatus
  ) => {
    await updateOrderStatus(orderId, { orderStatus });
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus } : o))
    );
    showToast("Sipariş durumu güncellendi.");
  };

  const handleApproveOrderPayment = async (orderId: string) => {
    await updateOrderStatus(orderId, { paymentStatus: "paid" });
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: "paid" } : o))
    );
    showToast("Ödeme onaylandı! Satış toplamına ve grafiğe eklendi.");
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm("Bu siparişi kalıcı olarak silmek istiyor musunuz?")) {
      return;
    }
    await deleteOrder(orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast("Sipariş silindi.");
  };

  const handleCreateTestOrder = async (
    method: "paytr" | "iban" | "whatsapp"
  ) => {
    const targetBrand: BrandId =
      channelFilter === "all"
        ? Math.random() > 0.5
          ? "brownie"
          : "brownie-bag"
        : channelFilter;
    const pool = products.filter((p) => p.brand === targetBrand && p.active);
    const chosen = pool[0] || products[0];
    if (!chosen) {
      showToast("Test siparişi için önce en az bir ürün olmalıdır.");
      return;
    }
    const unitPrice =
      chosen.discountPrice && chosen.discountPrice < chosen.price
        ? chosen.discountPrice
        : chosen.price;
    const shipping =
      unitPrice >= settings.freeShippingLimit ? 0 : settings.shippingFee;
    const total = unitPrice + shipping;
    const paymentStatus: PaymentStatus =
      method === "paytr"
        ? "paid"
        : method === "iban"
        ? "pending_iban"
        : "pending_whatsapp";

    const created = await createOrder({
      merchantOid: `TEST-${method.toUpperCase()}-${Date.now().toString().slice(-5)}`,
      customerName:
        method === "paytr"
          ? "Test Müşteri (PayTR)"
          : method === "iban"
          ? "Test Müşteri (IBAN)"
          : "Test Müşteri (WhatsApp)",
      customerPhone: "0555 000 00 00",
      customerEmail: "test@brownie.com",
      customerAddress: "Test Mahallesi, Lüks Sokak No:1",
      city: "İstanbul / Beşiktaş",
      note: "Yönetici panelinden oluşturulan test siparişi",
      items: [
        {
          productId: chosen.id,
          brand: chosen.brand,
          title: chosen.title,
          price: unitPrice,
          image: chosen.images[0] || "",
          quantity: 1,
          selectedVariants: {},
        },
      ],
      subtotal: unitPrice,
      shippingCost: shipping,
      total,
      paymentMethod: method,
      paymentStatus,
      orderStatus: "preparing",
    });

    setOrders((prev) => [created, ...prev]);
    showToast(
      method === "paytr"
        ? "PayTR test siparişi ödendi olarak eklendi ve grafiğe yansıdı!"
        : `${method === "iban" ? "IBAN" : "WhatsApp"} test siparişi onay bekleyenlere düştü.`
    );
  };

  // Admin Users actions
  const handleCreateAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.username.trim() || !newUserForm.password.trim()) {
      showToast("Kullanıcı adı ve şifre zorunludur.");
      return;
    }
    await saveAdminUser({
      fullName: newUserForm.fullName.trim() || newUserForm.username.trim(),
      username: newUserForm.username.trim(),
      email: newUserForm.email.trim(),
      password: newUserForm.password,
      role: newUserForm.role,
      active: true,
    });
    setNewUserForm({
      fullName: "",
      username: "",
      email: "",
      password: "",
      role: "editor",
    });
    await loadAllData();
    showToast("Yeni panel kullanıcısı eklendi.");
  };

  const handleDeleteAdminUser = async (u: AdminUser) => {
    if (adminUsers.length <= 1) {
      showToast("En az bir aktif yönetici kalmalıdır.");
      return;
    }
    if (!window.confirm(`"${u.fullName}" kullanıcısını silmek istediğinize emin misiniz?`)) {
      return;
    }
    await deleteAdminUser(u.id);
    await loadAllData();
    showToast("Kullanıcı silindi.");
  };

  // Coupon actions
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponForm.code.trim()) return;
    await saveCoupon({
      ...newCouponForm,
      active: true,
    });
    setNewCouponForm({
      code: "",
      type: "percentage",
      value: 10,
      minCartAmount: 1000,
      brand: "all",
    });
    await loadAllData();
    await refreshCoupons();
    showToast("İndirim kuponu oluşturuldu.");
  };

  const handleToggleCoupon = async (c: DiscountCoupon) => {
    await saveCoupon({ ...c, active: !c.active });
    await loadAllData();
    await refreshCoupons();
    showToast(c.active ? "Kupon pasife alındı." : "Kupon aktifleştirildi.");
  };

  const handleDeleteCoupon = async (id: string) => {
    await deleteCoupon(id);
    await loadAllData();
    await refreshCoupons();
    showToast("Kupon silindi.");
  };

  // Real Accounting Metrics:
  // ONLY confirmed/paid orders (PayTR paid OR manually approved IBAN/WhatsApp) count toward Revenue & Chart!
  const filteredOrdersByChannel = useMemo(() => {
    if (channelFilter === "all") return orders;
    return orders.filter((o) =>
      o.items.some((i) => i.brand === channelFilter)
    );
  }, [orders, channelFilter]);

  const paidOrders = useMemo(
    () =>
      filteredOrdersByChannel.filter(
        (o) => o.paymentStatus === "paid" && o.orderStatus !== "cancelled"
      ),
    [filteredOrdersByChannel]
  );

  const pendingApprovalOrders = useMemo(
    () =>
      filteredOrdersByChannel.filter(
        (o) =>
          (o.paymentStatus === "pending_iban" ||
            o.paymentStatus === "pending_whatsapp") &&
          o.orderStatus !== "cancelled"
      ),
    [filteredOrdersByChannel]
  );

  const pendingApprovalAmount = useMemo(
    () => pendingApprovalOrders.reduce((acc, o) => acc + o.total, 0),
    [pendingApprovalOrders]
  );

  // Timeframe window boundaries
  const dateRangeStart = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    if (dateRange === "daily") {
      start.setHours(0, 0, 0, 0);
    } else if (dateRange === "weekly") {
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (dateRange === "this_month") {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    } else if (dateRange === "last_30_days") {
      start.setDate(now.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setMonth(now.getMonth() - 11, 1);
      start.setHours(0, 0, 0, 0);
    }
    return start;
  }, [dateRange]);

  const paidOrdersInRange = useMemo(
    () =>
      paidOrders.filter((o) => {
        const dt = new Date(o.createdAt);
        return !Number.isNaN(dt.getTime()) && dt >= dateRangeStart;
      }),
    [paidOrders, dateRangeStart]
  );

  const totalRevenue = useMemo(
    () => paidOrdersInRange.reduce((acc, o) => acc + o.total, 0),
    [paidOrdersInRange]
  );

  const brownieRevenue = useMemo(
    () =>
      paidOrdersInRange.reduce(
        (acc, o) =>
          acc +
          o.items
            .filter((i) => i.brand === "brownie")
            .reduce((s, i) => s + i.price * i.quantity, 0),
        0
      ),
    [paidOrdersInRange]
  );

  const brownieBagRevenue = useMemo(
    () =>
      paidOrdersInRange.reduce(
        (acc, o) =>
          acc +
          o.items
            .filter((i) => i.brand === "brownie-bag")
            .reduce((s, i) => s + i.price * i.quantity, 0),
        0
      ),
    [paidOrdersInRange]
  );

  // Real Data-Driven Interactive Line Chart Series (Daily / Weekly / This Month / Last 30 Days / Yearly)
  const chartSeries = useMemo(() => {
    const points: {
      key: string;
      shortLabel: string;
      fullDate: string;
      amount: number;
      count: number;
    }[] = [];
    const now = new Date();

    if (dateRange === "daily") {
      const todayLabel = now.toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const slots = [0, 3, 6, 9, 12, 15, 18, 21];
      slots.forEach((h) => {
        const endH = h + 3;
        const pad = (n: number) => String(n).padStart(2, "0");
        points.push({
          key: `h-${h}`,
          shortLabel: `${pad(h)}:00`,
          fullDate: `${todayLabel} • ${pad(h)}:00–${pad(endH === 24 ? 23 : endH)}:${endH === 24 ? "59" : "00"}`,
          amount: 0,
          count: 0,
        });
      });
      paidOrdersInRange.forEach((o) => {
        const dt = new Date(o.createdAt);
        const slotIdx = Math.min(Math.floor(dt.getHours() / 3), 7);
        points[slotIdx].amount += o.total;
        points[slotIdx].count += 1;
      });
    } else if (dateRange === "yearly") {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        points.push({
          key,
          shortLabel: d.toLocaleDateString("tr-TR", { month: "short" }),
          fullDate: d.toLocaleDateString("tr-TR", {
            month: "long",
            year: "numeric",
          }),
          amount: 0,
          count: 0,
        });
      }
      paidOrdersInRange.forEach((o) => {
        const dt = new Date(o.createdAt);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
        const target = points.find((p) => p.key === key);
        if (target) {
          target.amount += o.total;
          target.count += 1;
        }
      });
    } else {
      const totalDays =
        dateRange === "weekly"
          ? 7
          : dateRange === "this_month"
          ? now.getDate()
          : 30;
      for (let i = totalDays - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        points.push({
          key,
          shortLabel:
            i === 0
              ? "Bugün"
              : d.toLocaleDateString("tr-TR", {
                  day: "2-digit",
                  month: "short",
                }),
          fullDate: d.toLocaleDateString("tr-TR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
          amount: 0,
          count: 0,
        });
      }
      paidOrdersInRange.forEach((o) => {
        const key = (o.createdAt || "").slice(0, 10);
        const target = points.find((p) => p.key === key);
        if (target) {
          target.amount += o.total;
          target.count += 1;
        }
      });
    }

    const maxAmount = Math.max(...points.map((p) => p.amount), 0);
    return { points, maxAmount };
  }, [paidOrdersInRange, dateRange]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.active && p.stock <= 5).slice(0, 5),
    [products]
  );

  const activeProductsCount = useMemo(
    () => products.filter((p) => p.active).length,
    [products]
  );

  const totalStockCount = useMemo(
    () => products.reduce((acc, p) => acc + (p.stock || 0), 0),
    [products]
  );

  const avgOrderValue =
    paidOrdersInRange.length > 0
      ? Math.round(totalRevenue / paidOrdersInRange.length)
      : 0;

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (brandFilter !== "all" && p.brand !== brandFilter) return false;
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, brandFilter, productSearch]);

  // Loading state
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0C0C0E] flex items-center justify-center text-white">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
      </div>
    );
  }

  // ==================== LOGIN SCREEN ====================
  if (!isAuthenticated) {
    return (
      <AdminLoginOverlay
        onAuthenticate={handleAuthenticate}
        onSuccessComplete={handleLoginSuccessComplete}
      />
    );
  }

  const currentUserDisplay =
    localAdmin?.fullName || firebaseUser?.email || "Yönetici";
  const currentUserSub =
    localAdmin?.email || localAdmin?.username || "admin@brownie";

  // ==================== MAIN IKAS-INSPIRED SHELL ====================
  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0C0C0E] text-gray-300 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.06]">
        {!sidebarCollapsed && (
          <div className="flex items-center min-w-0">
            <img
              src="/logos/brownie-logo.png"
              alt="BROWNIE"
              className="h-7 w-auto max-w-[148px] object-contain object-left"
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          title={sidebarCollapsed ? "Menüyü Genişlet" : "Menüyü Daralt"}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 text-[13px]">
        <SidebarItem
          icon={Home}
          label="Giriş"
          active={activeTab === "dashboard"}
          collapsed={sidebarCollapsed}
          onClick={() => switchTab("dashboard")}
        />

        {/* Expandable Ürünler Menu (like ikas) */}
        <div>
          <button
            type="button"
            onClick={() => {
              if (sidebarCollapsed) {
                switchTab("products");
              } else {
                setProductsMenuOpen((v) => !v);
              }
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg font-medium transition-colors ${
              activeTab === "products" || activeTab === "stock"
                ? "bg-[#222226] text-white"
                : "text-gray-300 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <ShoppingBag className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">Ürünler</span>}
            </span>
            {!sidebarCollapsed &&
              (productsMenuOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
              ))}
          </button>

          {!sidebarCollapsed && productsMenuOpen && (
            <div className="mt-1 ml-7 pl-2 border-l border-white/10 space-y-0.5">
              <button
                type="button"
                onClick={() => switchTab("products")}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                  activeTab === "products"
                    ? "text-white font-semibold bg-white/[0.08]"
                    : "text-gray-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                Tüm Ürünler ({products.length})
              </button>
              <button
                type="button"
                onClick={() => switchTab("stock")}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                  activeTab === "stock"
                    ? "text-white font-semibold bg-white/[0.08]"
                    : "text-gray-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                Stok &amp; Fiyat Listesi
              </button>
            </div>
          )}
        </div>

        <SidebarItem
          icon={ShoppingCart}
          label="Siparişler"
          badge={orders.length > 0 ? String(orders.length) : undefined}
          active={activeTab === "orders"}
          collapsed={sidebarCollapsed}
          onClick={() => switchTab("orders")}
        />

        <SidebarItem
          icon={Percent}
          label="İndirimler"
          active={activeTab === "discounts"}
          collapsed={sidebarCollapsed}
          onClick={() => switchTab("discounts")}
        />

        {/* Dedicated Theme & Layout Studio */}
        <div className="pt-2 mt-2 border-t border-white/[0.06]">
          <SidebarItem
            icon={Palette}
            label="Tema & Görünüm"
            highlight
            active={activeTab === "theme"}
            collapsed={sidebarCollapsed}
            onClick={() => switchTab("theme")}
          />
          <SidebarItem
            icon={Users}
            label="Yöneticiler"
            active={activeTab === "users"}
            collapsed={sidebarCollapsed}
            onClick={() => switchTab("users")}
          />
          <SidebarItem
            icon={Settings}
            label="Ayarlar"
            active={activeTab === "settings"}
            collapsed={sidebarCollapsed}
            onClick={() => switchTab("settings")}
          />
        </div>

        {/* Satış Kanalları (just like ikas) */}
        {!sidebarCollapsed && (
          <div className="pt-4 mt-4 border-t border-white/[0.06]">
            <div className="px-3 mb-2 flex items-center justify-between text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              <span>Satış Kanalları</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-gray-300 text-[10px]">
                2
              </span>
            </div>
            <div className="space-y-1">
              <Link
                href="/shop/brownie"
                target="_blank"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-gray-500 leading-none">
                      Online Mağaza
                    </p>
                    <p className="text-xs font-medium text-white truncate mt-0.5">
                      BROWNIE
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-3 h-3 text-gray-500 shrink-0" />
              </Link>

              <Link
                href="/shop/brownie-bag"
                target="_blank"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-gray-500 leading-none">
                      Online Mağaza
                    </p>
                    <p className="text-xs font-medium text-white truncate mt-0.5">
                      BROWNIE BAG
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-3 h-3 text-gray-500 shrink-0" />
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Profile Card */}
      <div className="p-3 border-t border-white/[0.06]">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white/[0.03]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#F5EFE6]0/20 text-[#C5A059] flex items-center justify-center text-xs font-bold shrink-0">
              {currentUserDisplay.charAt(0).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {currentUserDisplay}
                </p>
                <p className="text-[10px] text-gray-500 truncate">
                  {currentUserSub}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Çıkış Yap"
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-white/5 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-gray-900 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? "w-[72px]" : "w-[248px]"
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[82vw] h-full z-10">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (ikas-style) */}
        <header className="h-16 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <select
              value={channelFilter}
              onChange={(e) =>
                setChannelFilter(e.target.value as "all" | BrandId)
              }
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 bg-white outline-none focus:border-[#A67C3B]"
            >
              <option value="all">Tüm Satış Kanalları</option>
              <option value="brownie">BROWNIE (Takı &amp; Aksesuar)</option>
              <option value="brownie-bag">BROWNIE BAG (Çanta &amp; Deri)</option>
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Canlı Mağazayı Aç</span>
              <ExternalLink className="w-3 h-3 text-gray-400" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#241608] hover:bg-[#3A2410] text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ürün Ekle</span>
            </button>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-gray-900 text-white text-xs font-medium shadow-xl border border-white/10">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {loadingData && products.length === 0 ? (
            <div className="py-24 flex items-center justify-center text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#8A6228]" />
            </div>
          ) : null}

          {/* ==================== 1. GİRİŞ (DASHBOARD) ==================== */}
          {activeTab === "dashboard" && (
            <div className="space-y-5">
              {/* Real KPI + Real 7-Day Sales Chart Card */}
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                {/* KPI Strip — Reconciled with Selected Timeframe */}
                <div className="grid grid-cols-2 lg:grid-cols-5 border-b border-gray-200">
                  <KpiBox
                    title="Onaylı Toplam Satış"
                    value={formatPrice(totalRevenue)}
                    badge={
                      paidOrdersInRange.length > 0
                        ? `${paidOrdersInRange.length} ödenen`
                        : "₺0"
                    }
                    active
                  />
                  <KpiBox
                    title="Onaylı Sipariş"
                    value={String(paidOrdersInRange.length)}
                    badge="Kredi Kartı & Onaylı"
                  />
                  <KpiBox
                    title="Onay Bekleyen (IBAN / WhatsApp)"
                    value={String(pendingApprovalOrders.length)}
                    badge={formatPrice(pendingApprovalAmount)}
                  />
                  <KpiBox
                    title="Ortalama Sepet"
                    value={formatPrice(avgOrderValue)}
                    badge="Sipariş başı"
                  />
                  <KpiBox
                    title="Aktif Ürün & Stok"
                    value={`${activeProductsCount} / ${totalStockCount}`}
                    badge="Ürün / Adet"
                  />
                </div>

                {/* REAL Interactive Line/Area Sales Chart with Hover Date Tooltip & Timeframe Selector */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">
                        Onaylı Satış Grafiği
                      </h3>
                      <p className="text-xs text-gray-500">
                        Tarih ve tutar detayını görmek için grafiğin üzerinde gezinin.
                      </p>
                    </div>

                    {/* Timeframe Switcher Box (Günlük / Haftalık / Bu Ay / Son 1 Ay / Yıllık) */}
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F5EFE6] border border-[#E7E0D6]">
                      {(
                        [
                          { id: "daily", label: "Günlük" },
                          { id: "weekly", label: "Haftalık" },
                          { id: "this_month", label: "Bu Ay (Takvim)" },
                          { id: "last_30_days", label: "Son 30 Gün" },
                          { id: "yearly", label: "Yıllık" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setDateRange(opt.id);
                            setHoveredPointIdx(null);
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                            dateRange === opt.id
                              ? "bg-[#241608] text-[#F8F6F2] shadow-sm"
                              : "text-[#5C4938] hover:text-[#241608]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Smooth Line & Area SVG Chart */}
                  {(() => {
                    const pts = chartSeries.points;
                    const W = 800;
                    const H = 200;
                    const padL = 12;
                    const padR = 12;
                    const padT = 18;
                    const padB = 16;
                    const plotW = W - padL - padR;
                    const plotH = H - padT - padB;
                    const maxVal = chartSeries.maxAmount;

                    const coords = pts.map((p, idx) => {
                      const x =
                        pts.length <= 1
                          ? padL + plotW / 2
                          : padL + (idx / (pts.length - 1)) * plotW;
                      const y =
                        maxVal === 0
                          ? padT + plotH
                          : padT + plotH - (p.amount / maxVal) * plotH;
                      return { ...p, x, y };
                    });

                    // Build smooth cubic curve path (classic rising/falling line!)
                    let linePath = "";
                    coords.forEach((c, idx) => {
                      if (idx === 0) {
                        linePath = `M ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
                      } else {
                        const prev = coords[idx - 1];
                        const cx = ((prev.x + c.x) / 2).toFixed(1);
                        linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${c.y.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
                      }
                    });
                    const areaPath =
                      coords.length > 0
                        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                        : "";

                    const activePt =
                      hoveredPointIdx !== null ? coords[hoveredPointIdx] : null;

                    const handleChartPointerMove = (
                      e: React.MouseEvent<HTMLDivElement>
                    ) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      if (rect.width <= 0 || coords.length === 0) return;
                      const raw = (e.clientX - rect.left) / rect.width;
                      const clamped = Math.max(0, Math.min(1, raw));
                      const nearest = Math.round(
                        clamped * Math.max(coords.length - 1, 0)
                      );
                      setHoveredPointIdx((prev) =>
                        prev === nearest ? prev : nearest
                      );
                    };

                    // Synchronized fluid transition shared by vertical line, dot, AND tooltip!
                    const syncTransition = {
                      type: "spring" as const,
                      stiffness: 240,
                      damping: 28,
                      mass: 0.75,
                    };

                    // Pick clean evenly spaced X-axis labels (max 7 so mobile & desktop stay clean)
                    const labelStep = Math.max(1, Math.ceil(coords.length / 7));

                    return (
                      <div className="relative">
                        {/* Synchronized Spring Tooltip (Moves in 1:1 lockstep with vertical line & dot!) */}
                        {activePt && (
                          <motion.div
                            initial={false}
                            animate={{
                              left: `${Math.min(
                                Math.max((activePt.x / W) * 100, 12),
                                84
                              )}%`,
                            }}
                            transition={syncTransition}
                            className="pointer-events-none absolute -top-2 z-20 px-3 py-2 rounded-lg bg-[#241608] text-[#F8F6F2] shadow-xl border border-[#C5A059]/40 text-xs whitespace-nowrap"
                            style={{ transform: "translateX(-50%)" }}
                          >
                            <p className="text-[10px] text-[#C5A059] font-medium">
                              {activePt.fullDate}
                            </p>
                            <p className="font-bold text-sm mt-0.5">
                              {formatPrice(activePt.amount)}{" "}
                              <span className="text-[11px] font-normal text-[#D6C7B5]">
                                ({activePt.count} sipariş)
                              </span>
                            </p>
                          </motion.div>
                        )}

                        <div
                          className="w-full h-56 relative select-none cursor-pointer"
                          onMouseMove={handleChartPointerMove}
                          onClick={handleChartPointerMove}
                          onMouseLeave={() => setHoveredPointIdx(null)}
                        >
                          <svg
                            viewBox={`0 0 ${W} ${H}`}
                            className="w-full h-full overflow-visible"
                            preserveAspectRatio="none"
                          >
                            <defs>
                              <linearGradient
                                id="brownieSalesArea"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="0%"
                                  stopColor="#C5A059"
                                  stopOpacity="0.28"
                                />
                                <stop
                                  offset="100%"
                                  stopColor="#C5A059"
                                  stopOpacity="0"
                                />
                              </linearGradient>
                            </defs>

                            {/* Subtle Horizontal Gridlines */}
                            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                              const gy = padT + plotH * ratio;
                              return (
                                <line
                                  key={ratio}
                                  x1={padL}
                                  y1={gy}
                                  x2={W - padR}
                                  y2={gy}
                                  stroke={ratio === 1 ? "#D6CEC2" : "#F1EDE6"}
                                  strokeWidth={ratio === 1 ? "1.5" : "1"}
                                />
                              );
                            })}

                            {/* Area Fill & Smooth Line */}
                            {areaPath && (
                              <path d={areaPath} fill="url(#brownieSalesArea)" />
                            )}
                            {linePath && (
                              <path
                                d={linePath}
                                fill="none"
                                stroke="#241608"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                              />
                            )}

                            {/* Static Data Dots for Non-Zero Values */}
                            {coords.map((c) =>
                              c.amount > 0 ? (
                                <circle
                                  key={c.key}
                                  cx={c.x}
                                  cy={c.y}
                                  r="3"
                                  fill="#C5A059"
                                  stroke="#241608"
                                  strokeWidth="1.5"
                                />
                              ) : null
                            )}

                            {/* Synchronized Spring Vertical Hairline + Active Date Dot */}
                            {activePt && (
                              <>
                                <motion.g
                                  initial={false}
                                  animate={{ x: activePt.x }}
                                  transition={syncTransition}
                                >
                                  <line
                                    x1={0}
                                    y1={padT}
                                    x2={0}
                                    y2={padT + plotH}
                                    stroke="#C5A059"
                                    strokeWidth="1.3"
                                    strokeDasharray="3 3"
                                  />
                                </motion.g>
                                <motion.g
                                  initial={false}
                                  animate={{ x: activePt.x, y: activePt.y }}
                                  transition={syncTransition}
                                >
                                  <circle
                                    cx={0}
                                    cy={0}
                                    r="5.5"
                                    fill="#241608"
                                    stroke="#C5A059"
                                    strokeWidth="2.5"
                                  />
                                </motion.g>
                              </>
                            )}
                          </svg>

                          {/* Subtle Empty State Hint Centered When ₺0 */}
                          {maxVal === 0 && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <span className="px-3.5 py-1.5 rounded-full bg-[#FAF6F0]/90 border border-[#EAE3D7] text-xs text-[#6B5744]">
                                Bu dönemde henüz onaylı satış yok (₺0)
                              </span>
                            </div>
                          )}
                        </div>

                        {/* X-Axis Labels */}
                        <div className="flex justify-between text-[11px] text-gray-400 mt-1 px-2">
                          {coords.map((c, idx) => {
                            const show =
                              idx === 0 ||
                              idx === coords.length - 1 ||
                              idx % labelStep === 0;
                            return (
                              <span
                                key={`lbl-${c.key}`}
                                className={show ? "opacity-100" : "hidden sm:inline opacity-0"}
                              >
                                {c.shortLabel}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Actionable 2-Column Workspace: Pending Approvals + Test Order & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT: Pending IBAN & WhatsApp Approvals */}
                <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">
                        Onay Bekleyen Siparişler (IBAN &amp; WhatsApp)
                      </h3>
                      <p className="text-xs text-gray-500">
                        Ödemesi hesabınıza geçen siparişleri onaylayın; onaylananlar satış grafiğine düşer.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FAF6F0] text-[#8A6228] border border-[#EAE3D7] shrink-0">
                      {pendingApprovalOrders.length} bekliyor
                    </span>
                  </div>

                  {pendingApprovalOrders.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-400">
                      Şu an onay bekleyen IBAN veya WhatsApp siparişi bulunmuyor.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 max-h-[340px] overflow-y-auto">
                      {pendingApprovalOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-gray-900">
                                {order.customerName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 truncate">
                              {order.items
                                .map((i) => `${i.title} (x${i.quantity})`)
                                .join(", ")}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-bold text-gray-900 mr-1">
                              {formatPrice(order.total)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleApproveOrderPayment(order.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                            >
                              Ödemeyi Onayla ✓
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(order.id)}
                              title="Siparişi Sil"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* RIGHT: Recent Confirmed Sales + Low Stock Alerts */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Recent Confirmed Sales (Pure Accounting) */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-3.5 border-b border-gray-100 flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                        Son Onaylı Satışlar
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("orders")}
                        className="text-[11px] font-semibold text-[#8A6228] hover:underline"
                      >
                        Tüm Siparişler
                      </button>
                    </div>
                    {paidOrders.length === 0 ? (
                      <div className="p-5 text-center text-xs text-gray-400">
                        Henüz onaylanmış satış kaydı yok.
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 max-h-[210px] overflow-y-auto">
                        {paidOrders.slice(0, 5).map((order) => (
                          <div
                            key={order.id}
                            className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 truncate">
                                {order.customerName}
                              </p>
                              <p className="text-[11px] text-gray-500 truncate">
                                {order.items.map((i) => i.title).join(", ")}
                              </p>
                            </div>
                            <span className="font-bold text-emerald-700 shrink-0">
                              +{formatPrice(order.total)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Low Stock Alert Box */}
                  <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                        Kritik Stok (5 ve Altı)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("stock")}
                        className="text-[11px] font-semibold text-[#8A6228] hover:underline"
                      >
                        Stok Listesi
                      </button>
                    </div>
                    {lowStockProducts.length === 0 ? (
                      <p className="text-xs text-gray-400">
                        Tüm ürünlerin stoğu yeterli seviyede.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {lowStockProducts.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between text-xs py-1 border-b border-gray-50 last:border-0"
                          >
                            <span className="truncate pr-2 text-gray-800 font-medium">
                              {p.title}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold text-[10px] shrink-0">
                              {p.stock} adet
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom 3 Channel Revenue Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#C5A059]" />
                      BROWNIE (Onaylı Satış)
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Aktif
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-gray-900">
                      {formatPrice(brownieRevenue)}
                    </span>
                    <span className="text-xs text-gray-400">
                      {products.filter((p) => p.brand === "brownie").length} ürün
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-amber-700" />
                      BROWNIE BAG (Onaylı Satış)
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Aktif
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-gray-900">
                      {formatPrice(brownieBagRevenue)}
                    </span>
                    <span className="text-xs text-gray-400">
                      {products.filter((p) => p.brand === "brownie-bag").length} ürün
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600 flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-[#8A6228]" />
                      Onay Bekleyen Tutar (IBAN / WA)
                    </span>
                    <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                      {pendingApprovalOrders.length} sipariş
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-gray-900">
                      {formatPrice(pendingApprovalAmount)}
                    </span>
                    <span className="text-xs text-gray-400">
                      onay sonrası grafiğe eklenir
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. ÜRÜNLER ==================== */}
          {activeTab === "products" && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(["all", "brownie", "brownie-bag"] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBrandFilter(b)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        brandFilter === b
                          ? "bg-gray-900 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {b === "all"
                        ? "Tümü"
                        : b === "brownie"
                        ? "BROWNIE"
                        : "BROWNIE BAG"}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Ürün veya kategori ara..."
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 text-xs outline-none focus:border-[#A67C3B] w-52"
                    />
                  </div>
                  {isFirebaseConfigured && (
                    <button
                      type="button"
                      onClick={handleSeedDemo}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Database className="w-3.5 h-3.5" />
                      Demo Yükle
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile Touch-Friendly Product Cards (Zero horizontal cutoff on phones) */}
              <div className="md:hidden divide-y divide-gray-100">
                {filteredProducts.map((p) => (
                  <div key={p.id} className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        className="w-14 h-14 rounded-xl object-cover border border-gray-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A6228]">
                          {p.brand === "brownie" ? "BROWNIE" : "BROWNIE BAG"} • {p.category}
                        </p>
                        <p className="text-sm font-semibold text-gray-900 line-clamp-2 mt-0.5">
                          {p.title}
                        </p>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="text-sm font-bold text-gray-900">
                            {formatPrice(p.discountPrice ?? p.price)}
                          </span>
                          {p.discountPrice && (
                            <span className="text-xs text-gray-400 line-through">
                              {formatPrice(p.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            p.stock <= 0
                              ? "bg-red-50 text-red-700"
                              : p.stock <= 5
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {p.stock} adet
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            p.active
                              ? "bg-[#F5EFE6] text-[#8A6228]"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {p.active ? (
                            <>
                              <Eye className="w-3 h-3" /> Yayında
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Gizli
                            </>
                          )}
                        </button>
                      </div>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(p);
                            setModalOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] text-[#8A6228] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Düzenle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="p-1.5 rounded-lg text-red-600 bg-red-50"
                          aria-label="Ürünü Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Ürün</th>
                      <th className="px-4 py-3">Marka</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Fiyat</th>
                      <th className="px-4 py-3">Stok</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images[0]}
                              alt={p.title}
                              className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                            <span className="font-medium text-gray-900 line-clamp-1 max-w-[240px]">
                              {p.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {p.brand === "brownie" ? "BROWNIE" : "BROWNIE BAG"}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{p.category}</td>
                        <td className="px-4 py-3 font-semibold text-gray-900">
                          {formatPrice(p.discountPrice ?? p.price)}
                          {p.discountPrice && (
                            <span className="block text-[10px] text-gray-400 line-through font-normal">
                              {formatPrice(p.price)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              p.stock <= 0
                                ? "bg-red-50 text-red-700"
                                : p.stock <= 5
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {p.stock} adet
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(p)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              p.active
                                ? "bg-[#F5EFE6] text-[#8A6228]"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {p.active ? (
                              <>
                                <Eye className="w-3 h-3" /> Yayında
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" /> Gizli
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-gray-500 hover:text-[#8A6228] hover:bg-[#F5EFE6]"
                              title="Düzenle"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50"
                              title="Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 2B. STOK & FİYAT LİSTESİ ==================== */}
          {activeTab === "stock" && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-gray-200">
                <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-[#8A6228]" />
                  Hızlı Stok &amp; Fiyat Güncelleme
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Ürünlerin stok adetlerini ve satış fiyatlarını satır içinden hızla güncelleyin.
                </p>
              </div>
              <div className="divide-y divide-gray-100">
                {products.map((p) => (
                  <QuickStockRow
                    key={p.id}
                    product={p}
                    onSave={handleQuickStockPriceSave}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ==================== 3. SİPARİŞLER ==================== */}
          {activeTab === "orders" && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    Sipariş Yönetimi ({orders.length})
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Onaylı: {paidOrders.length} • Onay Bekleyen: {pendingApprovalOrders.length}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCreateTestOrder("paytr")}
                    className="px-3 py-1.5 rounded-lg bg-[#241608] text-white text-xs font-semibold hover:bg-[#3A2410]"
                  >
                    + PayTR Test
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCreateTestOrder("iban")}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] text-[#241608] border border-[#DDD4C6] text-xs font-semibold hover:bg-[#F2EAE0]"
                  >
                    + IBAN Test
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCreateTestOrder("whatsapp")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100"
                  >
                    + WhatsApp Test
                  </button>
                </div>
              </div>
              {orders.length === 0 ? (
                <div className="p-12 text-center text-sm text-gray-400">
                  Henüz kayıtlı sipariş bulunmuyor. Yukarıdan test siparişi oluşturabilir veya müşterilerin siparişlerini buradan takip edebilirsiniz.
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {orders.map((order) => {
                    const needsApproval =
                      order.paymentStatus === "pending_iban" ||
                      order.paymentStatus === "pending_whatsapp";
                    return (
                      <div
                        key={order.id}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm text-gray-900">
                              {order.customerName}
                            </span>
                            <span className="text-xs text-gray-500">
                              ({order.customerPhone})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                order.paymentStatus === "paid"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">
                            {order.city} — {order.customerAddress}
                          </p>
                          <p className="text-xs text-gray-700">
                            {order.items
                              .map((i) => `${i.title} (x${i.quantity})`)
                              .join(", ")}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <span className="font-bold text-sm text-gray-900">
                            {formatPrice(order.total)}
                          </span>
                          {needsApproval && (
                            <button
                              type="button"
                              onClick={() => handleApproveOrderPayment(order.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              Ödemeyi Onayla ✓
                            </button>
                          )}
                          <select
                            value={order.orderStatus}
                            onChange={(e) =>
                              handleOrderStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium bg-white"
                          >
                            {(
                              Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]
                            ).map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            title="Siparişi Sil"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== 4. İNDİRİMLER ==================== */}
          {activeTab === "discounts" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleCreateCoupon}
                className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-5 space-y-4"
              >
                <h2 className="text-base font-semibold text-gray-900">
                  Yeni İndirim Kuponu
                </h2>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Kupon Kodu
                  </label>
                  <input
                    type="text"
                    required
                    value={newCouponForm.code}
                    onChange={(e) =>
                      setNewCouponForm({
                        ...newCouponForm,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="Örn: YAZ20"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm uppercase font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      İndirim Tipi
                    </label>
                    <select
                      value={newCouponForm.type}
                      onChange={(e) =>
                        setNewCouponForm({
                          ...newCouponForm,
                          type: e.target.value as "percentage" | "fixed",
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs"
                    >
                      <option value="percentage">Yüzde (%)</option>
                      <option value="fixed">Sabit Tutar (₺)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Değer
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={newCouponForm.value}
                      onChange={(e) =>
                        setNewCouponForm({
                          ...newCouponForm,
                          value: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Min. Sepet (₺)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newCouponForm.minCartAmount}
                      onChange={(e) =>
                        setNewCouponForm({
                          ...newCouponForm,
                          minCartAmount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Geçerli Marka
                    </label>
                    <select
                      value={newCouponForm.brand}
                      onChange={(e) =>
                        setNewCouponForm({
                          ...newCouponForm,
                          brand: e.target.value as "all" | BrandId,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs"
                    >
                      <option value="all">Tüm Markalar</option>
                      <option value="brownie">Sadece BROWNIE</option>
                      <option value="brownie-bag">Sadece BROWNIE BAG</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#241608] hover:bg-[#3A2410] text-white text-xs font-semibold"
                >
                  Kuponu Oluştur
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-gray-200">
                  <h2 className="text-base font-semibold text-gray-900">
                    Kayıtlı Kuponlar ({coupons.length})
                  </h2>
                </div>
                <div className="divide-y divide-gray-100">
                  {coupons.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-gray-900">
                            {c.code}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F5EFE6] text-[#8A6228] text-[11px] font-semibold">
                            {c.type === "percentage"
                              ? `%${c.value}`
                              : formatPrice(c.value)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Min. Sepet: {formatPrice(c.minCartAmount)} •{" "}
                          {c.brand === "all"
                            ? "Tüm Mağazalar"
                            : c.brand === "brownie"
                            ? "BROWNIE"
                            : "BROWNIE BAG"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            c.active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {c.active ? "Aktif" : "Pasif"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 5. TEMA & GÖRÜNÜM STÜDYOSU ==================== */}
          {activeTab === "theme" && (
            <ThemeEditorPanel
              settings={settings}
              onChange={(next) => {
                setSettings(next);
                setThemeDirty(true);
              }}
              onSave={async () => {
                await handleSaveSettings();
                setThemeDirty(false);
              }}
              saving={savingSettings}
            />
          )}

          {/* ==================== 6. KULLANICILAR ==================== */}
          {activeTab === "users" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleCreateAdminUser}
                className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#8A6228]" />
                  <h2 className="text-base font-semibold text-gray-900">
                    Yeni Yönetici / Kullanıcı Ekle
                  </h2>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Ad Soyad
                  </label>
                  <input
                    type="text"
                    required
                    value={newUserForm.fullName}
                    onChange={(e) =>
                      setNewUserForm({ ...newUserForm, fullName: e.target.value })
                    }
                    placeholder="Örn: Ahmet Yılmaz"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Kullanıcı Adı
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserForm.username}
                      onChange={(e) =>
                        setNewUserForm({
                          ...newUserForm,
                          username: e.target.value,
                        })
                      }
                      placeholder="ahmet"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Şifre
                    </label>
                    <input
                      type="password"
                      required
                      value={newUserForm.password}
                      onChange={(e) =>
                        setNewUserForm({
                          ...newUserForm,
                          password: e.target.value,
                        })
                      }
                      placeholder="••••••"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      E-posta (opsiyonel)
                    </label>
                    <input
                      type="email"
                      value={newUserForm.email}
                      onChange={(e) =>
                        setNewUserForm({ ...newUserForm, email: e.target.value })
                      }
                      placeholder="ornek@site.com"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Yetki Rolü
                    </label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) =>
                        setNewUserForm({
                          ...newUserForm,
                          role: e.target.value as AdminRole,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs"
                    >
                      <option value="super_admin">Süper Yönetici</option>
                      <option value="editor">Editör</option>
                      <option value="viewer">Görüntüleyici</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#241608] hover:bg-[#3A2410] text-white text-xs font-semibold"
                >
                  Kullanıcıyı Kaydet
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-gray-900">
                    Panel Kullanıcıları ({adminUsers.length})
                  </h2>
                </div>
                <div className="divide-y divide-gray-100">
                  {adminUsers.map((u) => (
                    <div
                      key={u.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#F5EFE6] text-[#8A6228] flex items-center justify-center font-bold text-xs shrink-0">
                          {u.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {u.fullName}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            @{u.username}
                            {u.email ? ` • ${u.email}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">
                          <Shield className="w-3 h-3 text-[#8A6228]" />
                          {ROLE_LABELS[u.role]}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdminUser(u)}
                          className="p-1.5 text-gray-400 hover:text-red-600"
                          title="Kullanıcıyı Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 7. AYARLAR ==================== */}
          {activeTab === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 max-w-3xl space-y-5"
            >
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Genel Mağaza &amp; Ödeme Ayarları
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  WhatsApp sipariş hattı, kargo kuralları ve duyuru metinlerini buradan düzenleyin.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Mağaza Adı
                  </label>
                  <input
                    type="text"
                    value={settings.storeName || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, storeName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    WhatsApp Sipariş Numarası (905XXXXXXXXX)
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        whatsappNumber: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    İletişim E-posta
                  </label>
                  <input
                    type="email"
                    value={settings.storeEmail || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, storeEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Instagram Linki
                  </label>
                  <input
                    type="text"
                    value={settings.instagramUrl || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, instagramUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Üst Duyuru Bandı Metni
                </label>
                <input
                  type="text"
                  value={settings.announcementText}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementText: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Ücretsiz Kargo Limiti (₺)
                  </label>
                  <input
                    type="number"
                    value={settings.freeShippingLimit}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        freeShippingLimit: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Standart Kargo Ücreti (₺)
                  </label>
                  <input
                    type="number"
                    value={settings.shippingFee}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        shippingFee: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.paytrEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, paytrEnabled: e.target.checked })
                  }
                  className="rounded accent-[#241608]"
                />
                <span>PayTR Kredi Kartı Ödeme Seçeneğini Göster</span>
              </label>

              {/* IBAN / Havale & EFT Bilgileri */}
              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">
                      IBAN / Havale &amp; EFT Ödeme Bilgileri
                    </h4>
                    <p className="text-xs text-gray-500">
                      Ödeme ekranında müşterilere gösterilecek banka ve IBAN bilgileri.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings.ibanInfo?.enabled ?? true}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          ibanInfo: {
                            enabled: e.target.checked,
                            bankName: settings.ibanInfo?.bankName || "",
                            accountHolder: settings.ibanInfo?.accountHolder || "",
                            iban: settings.ibanInfo?.iban || "",
                            note: settings.ibanInfo?.note || "",
                          },
                        })
                      }
                      className="rounded accent-[#241608]"
                    />
                    <span>Aktif</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Banka Adı
                    </label>
                    <input
                      type="text"
                      value={settings.ibanInfo?.bankName || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          ibanInfo: {
                            enabled: settings.ibanInfo?.enabled ?? true,
                            bankName: e.target.value,
                            accountHolder: settings.ibanInfo?.accountHolder || "",
                            iban: settings.ibanInfo?.iban || "",
                            note: settings.ibanInfo?.note || "",
                          },
                        })
                      }
                      placeholder="Örn: Garanti BBVA / Ziraat Bankası"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Alıcı Ad Soyad / Ünvan
                    </label>
                    <input
                      type="text"
                      value={settings.ibanInfo?.accountHolder || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          ibanInfo: {
                            enabled: settings.ibanInfo?.enabled ?? true,
                            bankName: settings.ibanInfo?.bankName || "",
                            accountHolder: e.target.value,
                            iban: settings.ibanInfo?.iban || "",
                            note: settings.ibanInfo?.note || "",
                          },
                        })
                      }
                      placeholder="Örn: Yunus Altay / BROWNIE"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    IBAN Numarası
                  </label>
                  <input
                    type="text"
                    value={settings.ibanInfo?.iban || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        ibanInfo: {
                          enabled: settings.ibanInfo?.enabled ?? true,
                          bankName: settings.ibanInfo?.bankName || "",
                          accountHolder: settings.ibanInfo?.accountHolder || "",
                          iban: e.target.value.toUpperCase(),
                          note: settings.ibanInfo?.note || "",
                        },
                      })
                    }
                    placeholder="TR00 0000 0000 0000 0000 0000 00"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Müşteri Bilgilendirme Notu
                  </label>
                  <input
                    type="text"
                    value={settings.ibanInfo?.note || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        ibanInfo: {
                          enabled: settings.ibanInfo?.enabled ?? true,
                          bankName: settings.ibanInfo?.bankName || "",
                          accountHolder: settings.ibanInfo?.accountHolder || "",
                          iban: settings.ibanInfo?.iban || "",
                          note: e.target.value,
                        },
                      })
                    }
                    placeholder="Açıklama kısmına sipariş numaranızı yazınız."
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#241608] hover:bg-[#3A2410] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {savingSettings && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Ayarları Kaydet</span>
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {modalOpen && (
        <ProductFormModal
          initialProduct={editingProduct}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}

function SidebarItem({
  icon: Icon,
  label,
  active,
  collapsed,
  badge,
  highlight,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  collapsed: boolean;
  badge?: string;
  highlight?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg font-medium transition-colors ${
        active
          ? "bg-[#222226] text-white"
          : highlight
          ? "text-[#C5A059] hover:bg-[#C5A059]/15 hover:text-[#E2C27D]"
          : "text-gray-300 hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      <span className="flex items-center gap-3 min-w-0">
        <Icon className="w-4 h-4 shrink-0" />
        {!collapsed && <span className="truncate">{label}</span>}
      </span>
      {!collapsed && badge && (
        <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-semibold text-gray-200">
          {badge}
        </span>
      )}
    </button>
  );
}

function KpiBox({
  title,
  value,
  badge,
  active = false,
}: {
  title: string;
  value: string;
  badge: string;
  active?: boolean;
}) {
  return (
    <div
      className={`p-4 sm:p-5 border-r border-b lg:border-b-0 border-gray-100 last:border-r-0 relative ${
        active ? "bg-[#FAF6F0]" : ""
      }`}
    >
      <p className="text-xs text-gray-500 font-medium">{title}</p>
      <div className="mt-2 flex items-baseline gap-2 flex-wrap">
        <span className="text-lg sm:text-xl font-bold text-gray-900">
          {value}
        </span>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
          {badge}
        </span>
      </div>
      {active && (
        <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#241608]" />
      )}
    </div>
  );
}

function QuickStockRow({
  product,
  onSave,
}: {
  product: Product;
  onSave: (
    p: Product,
    stock: number,
    price: number,
    discountPrice: number | null
  ) => Promise<void>;
}) {
  const [stock, setStock] = useState(product.stock);
  const [price, setPrice] = useState(product.price);
  const [discountInput, setDiscountInput] = useState<string>(
    product.discountPrice ? String(product.discountPrice) : ""
  );
  const [saving, setSaving] = useState(false);

  const parsedDiscount =
    discountInput.trim() === "" || Number(discountInput) <= 0
      ? null
      : Number(discountInput);

  const dirty =
    stock !== product.stock ||
    price !== product.price ||
    parsedDiscount !== (product.discountPrice ?? null);

  return (
    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <img
          src={product.images[0]}
          alt={product.title}
          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-900 truncate">
            {product.title}
          </p>
          <p className="text-[11px] text-gray-500">
            {product.brand === "brownie" ? "BROWNIE" : "BROWNIE BAG"} •{" "}
            {product.category}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-gray-500">Normal (₺):</span>
          <input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-24 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[#8A6228] font-medium">
            İndirimli (₺):
          </span>
          <input
            type="number"
            min={0}
            placeholder="Yok"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            className="w-24 px-2.5 py-1.5 rounded-lg border border-[#DDD4C6] bg-[#FAF6F0] text-xs font-semibold"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-gray-500">Stok:</span>
          <input
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
            className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold"
          />
        </div>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onSave(product, stock, price, parsedDiscount);
            } finally {
              setSaving(false);
            }
          }}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#241608] text-white hover:bg-[#3A2410] disabled:opacity-40"
        >
          {saving ? "..." : "Kaydet"}
        </button>
      </div>
    </div>
  );
}
