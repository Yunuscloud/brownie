"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Database,
  Lock,
} from "lucide-react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import {
  deleteProduct,
  fetchOrders,
  fetchProducts,
  fetchStoreSettings,
  saveProduct,
  saveStoreSettings,
  seedInitialProductsToFirestore,
  updateOrderStatus,
} from "@/lib/firestoreService";
import {
  BrandId,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from "@/types";
import { DEFAULT_SETTINGS } from "@/lib/seedData";
import { BRANDS } from "@/lib/brands";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/context/StoreContext";
import { ProductFormModal } from "./ProductFormModal";

type AdminTab = "dashboard" | "products" | "orders" | "settings";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  preparing: "Hazırlanıyor",
  shipped: "Kargoya Verildi",
  delivered: "Teslim Edildi",
  cancelled: "İptal Edildi",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Ödendi (PayTR)",
  pending_whatsapp: "WhatsApp Bekliyor",
  pending_paytr: "PayTR Bekliyor",
  failed: "Başarısız",
};

export function AdminDashboard() {
  const { refreshProducts, refreshSettings } = useStore();

  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [demoUnlocked, setDemoUnlocked] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loadingData, setLoadingData] = useState(false);

  const [brandFilter, setBrandFilter] = useState<"all" | BrandId>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthChecking(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [prods, ords, sets] = await Promise.all([
        fetchProducts(true),
        fetchOrders(),
        fetchStoreSettings(),
      ]);
      setProducts(prods);
      setOrders(ords);
      setSettings(sets);
    } finally {
      setLoadingData(false);
    }
  }, []);

  const isAuthorized = Boolean(user) || (!isFirebaseConfigured && demoUnlocked);

  useEffect(() => {
    if (isAuthorized) {
      loadAllData();
    }
  }, [isAuthorized, loadAllData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!isFirebaseConfigured || !auth) {
      setDemoUnlocked(true);
      return;
    }
    setLoggingIn(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setLoginError(
        "Giriş başarısız. E-posta veya şifrenizi kontrol edin (Firebase Authentication)."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (auth && user) {
      await signOut(auth);
    }
    setDemoUnlocked(false);
  };

  const handleSaveProduct = async (
    data: Omit<Product, "id"> & { id?: string }
  ) => {
    await saveProduct(data);
    await loadAllData();
    await refreshProducts();
    showToast(data.id ? "Ürün güncellendi." : "Yeni ürün vitrine eklendi.");
  };

  const handleToggleActive = async (product: Product) => {
    await saveProduct({ ...product, active: !product.active });
    await loadAllData();
    await refreshProducts();
    showToast(
      !product.active ? "Ürün vitrine çıkarıldı." : "Ürün vitrinden gizlendi."
    );
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("Bu ürünü kalıcı olarak silmek istiyor musunuz?")) {
      return;
    }
    await deleteProduct(id);
    await loadAllData();
    await refreshProducts();
    showToast("Ürün silindi.");
  };

  const handleSeedFirestore = async () => {
    const count = await seedInitialProductsToFirestore();
    await loadAllData();
    await refreshProducts();
    showToast(`${count} demo ürün Firestore veritabanına aktarıldı.`);
  };

  const handleOrderStatusChange = async (
    orderId: string,
    orderStatus: OrderStatus
  ) => {
    await updateOrderStatus(orderId, { orderStatus });
    await loadAllData();
    showToast("Sipariş durumu güncellendi.");
  };

  const handlePaymentStatusChange = async (
    orderId: string,
    paymentStatus: PaymentStatus
  ) => {
    await updateOrderStatus(orderId, { paymentStatus });
    await loadAllData();
    showToast("Ödeme durumu güncellendi.");
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings(settings);
      await refreshSettings();
      showToast("Mağaza ayarları canlı olarak güncellendi.");
    } finally {
      setSavingSettings(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#241608] text-[#F8F6F2] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#C5A059]" />
      </div>
    );
  }

  // ==================== LOGIN SCREEN ====================
  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-[#241608] text-[#F8F6F2] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-3xl bg-[#2F1E0E] border border-[#C5A059]/30 p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#241608] border border-[#C5A059]/40 flex items-center justify-center text-[#C5A059]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-serif text-3xl font-semibold">
              BROWNİE Yönetim Paneli
            </h1>
            <p className="text-xs text-[#B5A592]">
              BROWNİE &amp; BROWNIE bag mağaza, ürün ve sipariş yönetimi
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="p-4 rounded-2xl bg-[#241608] border border-[#C5A059]/35 text-xs text-[#F8F6F2]/90 space-y-2.5">
              <p className="font-semibold text-[#C5A059]">
                Firebase Henüz Yapılandırılmadı (Yerel Demo Modu)
              </p>
              <p className="text-[#B5A592] leading-relaxed">
                <code>.env.local</code> içine Firebase anahtarlarınızı girdiğinizde
                gerçek E-posta/Şifre doğrulaması otomatik aktifleşir. Şimdilik
                paneli yerel demo modunda test edebilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => setDemoUnlocked(true)}
                className="w-full py-2.5 rounded-xl bg-[#C5A059] text-[#241608] font-semibold uppercase tracking-wider"
              >
                Demo Modunda Panele Gir
              </button>
            </div>
          )}

          {isFirebaseConfigured && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-[#C5A059]">
                  Yönetici E-Posta
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@brownieluxury.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#241608] border border-[#C5A059]/25 text-sm outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-[#C5A059]">
                  Şifre
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-[#241608] border border-[#C5A059]/25 text-sm outline-none"
                />
              </div>

              {loginError && (
                <p className="text-xs text-red-400">{loginError}</p>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3.5 rounded-xl bg-[#C5A059] text-[#241608] text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2"
              >
                {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Giriş Yap</span>
              </button>
            </form>
          )}

          <div className="text-center pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#B5A592] hover:text-[#F8F6F2]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Mağaza Vitrinine Dön
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ==================== METRICS ====================
  const brownieCount = products.filter((p) => p.brand === "brownie").length;
  const bagCount = products.filter((p) => p.brand === "brownie-bag").length;
  const paytrOrdersCount = orders.filter(
    (o) => o.paymentMethod === "paytr"
  ).length;
  const whatsappOrdersCount = orders.filter(
    (o) => o.paymentMethod === "whatsapp"
  ).length;

  const visibleProducts =
    brandFilter === "all"
      ? products
      : products.filter((p) => p.brand === brandFilter);

  return (
    <div className="min-h-screen bg-[#1B1005] text-[#F8F6F2] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#241608]/95 backdrop-blur-md border-b border-[#C5A059]/20 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-lg bg-[#2F1E0E] border border-[#C5A059]/25 hover:border-[#C5A059]"
            title="Vitrine Dön"
          >
            <ArrowLeft className="w-4 h-4 text-[#C5A059]" />
          </Link>
          <div>
            <h1 className="font-serif text-lg sm:text-xl font-semibold leading-none">
              BROWNİE Admin
            </h1>
            <p className="text-[11px] text-[#B5A592] mt-0.5">
              {isFirebaseConfigured ? "Firebase Canlı Bağlantı" : "Yerel Demo Modu"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isFirebaseConfigured && (
            <button
              type="button"
              onClick={handleSeedFirestore}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2F1E0E] border border-[#C5A059]/30 text-xs hover:border-[#C5A059]"
            >
              <Database className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Demo Ürünleri Yükle</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2F1E0E] border border-[#C5A059]/25 text-xs hover:text-red-300"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Çıkış</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-[#241608] border-b border-[#C5A059]/15 px-4 sm:px-6 lg:px-8 overflow-x-auto no-scrollbar">
        <div className="max-w-7xl mx-auto flex items-center gap-2 py-2.5">
          {(
            [
              { id: "dashboard", label: "Özet", icon: LayoutDashboard },
              { id: "products", label: `Ürünler (${products.length})`, icon: Package },
              { id: "orders", label: `Siparişler (${orders.length})`, icon: ShoppingCart },
              { id: "settings", label: "Mağaza Ayarları", icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[#C5A059] text-[#241608]"
                    : "bg-[#2F1E0E] text-[#F8F6F2]/80 hover:text-[#F8F6F2]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-[#C5A059] text-[#241608] text-xs font-semibold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loadingData ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#C5A059]" />
          </div>
        ) : activeTab === "dashboard" ? (
          <div className="space-y-8">
            {/* Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#241608] border border-[#C5A059]/25">
                <p className="text-xs text-[#B5A592] uppercase tracking-wider">
                  Toplam Ürün
                </p>
                <p className="font-serif text-3xl font-semibold mt-2 text-[#F8F6F2]">
                  {products.length}
                </p>
                <p className="text-[11px] text-[#C5A059] mt-1">
                  {brownieCount} BROWNİE • {bagCount} BROWNIE bag
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#241608] border border-[#C5A059]/25">
                <p className="text-xs text-[#B5A592] uppercase tracking-wider">
                  Toplam Sipariş
                </p>
                <p className="font-serif text-3xl font-semibold mt-2 text-[#F8F6F2]">
                  {orders.length}
                </p>
                <p className="text-[11px] text-[#C5A059] mt-1">
                  {paytrOrdersCount} PayTR • {whatsappOrdersCount} WhatsApp
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#241608] border border-[#C5A059]/25">
                <p className="text-xs text-[#B5A592] uppercase tracking-wider">
                  PayTR Ödeme
                </p>
                <p className="font-serif text-2xl font-semibold mt-2 text-[#C5A059]">
                  {settings.paytrEnabled ? "Aktif" : "Pasif"}
                </p>
                <p className="text-[11px] text-[#B5A592] mt-1">
                  Ayarlar sekmesinden yönetilebilir
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#241608] border border-[#C5A059]/25">
                <p className="text-xs text-[#B5A592] uppercase tracking-wider">
                  Ücretsiz Kargo Limiti
                </p>
                <p className="font-serif text-2xl font-semibold mt-2 text-[#F8F6F2]">
                  {formatPrice(settings.freeShippingLimit)}
                </p>
                <p className="text-[11px] text-[#B5A592] mt-1">
                  WhatsApp: +{settings.whatsappNumber}
                </p>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="rounded-2xl bg-[#241608] border border-[#C5A059]/20 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">
                  Son Sipariş Kayıtları
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("orders")}
                  className="text-xs text-[#C5A059] hover:underline"
                >
                  Tümünü Gör
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="text-sm text-[#B5A592] py-6 text-center">
                  Henüz kayıtlı sipariş bulunmuyor. Müşteriler WhatsApp veya PayTR
                  ile sipariş verdiğinde burada anlık listelenir.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[#B5A592] border-b border-[#C5A059]/15">
                      <tr>
                        <th className="py-2.5 pr-4">Müşteri</th>
                        <th className="py-2.5 pr-4">Yöntem</th>
                        <th className="py-2.5 pr-4">Tutar</th>
                        <th className="py-2.5">Durum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C5A059]/10">
                      {orders.slice(0, 6).map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 pr-4 font-medium">
                            {ord.customerName}
                          </td>
                          <td className="py-3 pr-4 uppercase">
                            {ord.paymentMethod}
                          </td>
                          <td className="py-3 pr-4 text-[#C5A059] font-semibold">
                            {formatPrice(ord.total)}
                          </td>
                          <td className="py-3">
                            {ORDER_STATUS_LABELS[ord.orderStatus]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === "products" ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {(["all", "brownie", "brownie-bag"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBrandFilter(f)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      brandFilter === f
                        ? "bg-[#C5A059] text-[#241608]"
                        : "bg-[#241608] text-[#F8F6F2] border border-[#C5A059]/20"
                    }`}
                  >
                    {f === "all"
                      ? "Tümü"
                      : f === "brownie"
                      ? "BROWNİE"
                      : "BROWNIE bag"}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C5A059] text-[#241608] text-xs font-semibold uppercase tracking-wider"
              >
                <Plus className="w-4 h-4" />
                <span>Yeni Ürün Ekle</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="p-4 rounded-2xl bg-[#241608] border border-[#C5A059]/20 flex gap-4 items-center"
                >
                  <img
                    src={prod.images[0]}
                    alt={prod.title}
                    className="w-20 h-24 rounded-xl object-cover shrink-0 bg-[#2F1E0E]"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#2F1E0E] text-[#C5A059] border border-[#C5A059]/30">
                        {BRANDS[prod.brand].displayName}
                      </span>
                      <span className="text-[11px] text-[#B5A592]">
                        {prod.category}
                      </span>
                    </div>
                    <p className="font-serif text-base font-semibold truncate">
                      {prod.title}
                    </p>
                    <p className="text-xs text-[#C5A059] font-semibold">
                      {formatPrice(prod.discountPrice ?? prod.price)} • Stok:{" "}
                      {prod.stock}
                    </p>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(prod)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                          prod.active
                            ? "bg-emerald-950 text-emerald-300 border border-emerald-700/40"
                            : "bg-zinc-900 text-zinc-400 border border-zinc-700/40"
                        }`}
                      >
                        {prod.active ? (
                          <>
                            <Eye className="w-3 h-3" /> Vitrinde
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3" /> Gizli
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(prod);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg bg-[#2F1E0E] hover:text-[#C5A059]"
                        title="Düzenle"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="p-1.5 rounded-lg bg-[#2F1E0E] text-red-400 hover:bg-red-950"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === "orders" ? (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-2xl bg-[#241608] border border-[#C5A059]/20 p-12 text-center text-sm text-[#B5A592]">
                Henüz sipariş kaydı bulunmuyor.
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 rounded-2xl bg-[#241608] border border-[#C5A059]/20 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C5A059]/15 pb-3">
                    <div>
                      <p className="font-serif text-lg font-semibold">
                        {ord.customerName}
                      </p>
                      <p className="text-xs text-[#B5A592]">
                        {ord.customerPhone} • {ord.city} •{" "}
                        {new Date(ord.createdAt).toLocaleString("tr-TR")}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-base font-semibold text-[#C5A059]">
                        {formatPrice(ord.total)}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-[#B5A592]">
                        {ord.paymentMethod === "paytr" ? "PayTR" : "WhatsApp"}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#F8F6F2]/85">
                    <strong>Adres:</strong> {ord.customerAddress}
                    {ord.note ? ` • Not: ${ord.note}` : ""}
                  </p>

                  <div className="space-y-1.5">
                    {ord.items.map((item, i) => (
                      <div
                        key={i}
                        className="text-xs flex items-center justify-between bg-[#2F1E0E] px-3 py-2 rounded-lg"
                      >
                        <span>
                          [{BRANDS[item.brand].displayName}] {item.title} x
                          {item.quantity}
                        </span>
                        <span className="font-semibold">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#B5A592]">Ödeme:</span>
                      <select
                        value={ord.paymentStatus}
                        onChange={(e) =>
                          handlePaymentStatusChange(
                            ord.id,
                            e.target.value as PaymentStatus
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#2F1E0E] border border-[#C5A059]/25 text-xs outline-none"
                      >
                        {(
                          Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]
                        ).map((ps) => (
                          <option key={ps} value={ps}>
                            {PAYMENT_STATUS_LABELS[ps]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#B5A592]">Sipariş Durumu:</span>
                      <select
                        value={ord.orderStatus}
                        onChange={(e) =>
                          handleOrderStatusChange(
                            ord.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#2F1E0E] border border-[#C5A059]/25 text-xs outline-none"
                      >
                        {(
                          Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]
                        ).map((os) => (
                          <option key={os} value={os}>
                            {ORDER_STATUS_LABELS[os]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* SETTINGS TAB */
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-2xl bg-[#241608] border border-[#C5A059]/25 p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-serif text-2xl font-semibold">
              Mağaza Ayarları
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                WhatsApp Sipariş Telefon Numarası (Ülke Koduyla)
              </label>
              <input
                type="text"
                required
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    whatsappNumber: e.target.value,
                  }))
                }
                placeholder="905551234567"
                className="w-full px-4 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Üst Duyuru Bandı Metni
              </label>
              <input
                type="text"
                value={settings.announcementText}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    announcementText: e.target.value,
                  }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                  Ücretsiz Kargo Limiti (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.freeShippingLimit}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      freeShippingLimit: Number(e.target.value),
                    }))
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                  Standart Kargo Ücreti (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.shippingFee}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      shippingFee: Number(e.target.value),
                    }))
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/20 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">
                  PayTR Kredi Kartı Ödeme Sistemi
                </p>
                <p className="text-xs text-[#B5A592]">
                  Pasif yapıldığında müşteriler tek tıkla WhatsApp siparişine
                  yönlendirilir.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.paytrEnabled}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    paytrEnabled: e.target.checked,
                  }))
                }
                className="w-5 h-5 accent-[#C5A059] cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-3 rounded-xl bg-[#C5A059] text-[#241608] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2"
            >
              {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Ayarları Kaydet</span>
            </button>
          </form>
        )}
      </main>

      {/* Product Modal */}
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
