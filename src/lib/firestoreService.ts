import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import {
  AdminUser,
  DiscountCoupon,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from "@/types";
import {
  DEFAULT_ADMIN_USERS,
  DEFAULT_COUPONS,
  DEFAULT_FOOTER_SETTINGS,
  DEFAULT_LAYOUT_SETTINGS,
  DEFAULT_SETTINGS,
  DEFAULT_SITE_COPY,
  DEFAULT_THEME_SETTINGS,
  SEED_PRODUCTS,
} from "./seedData";

const LOCAL_PRODUCTS_KEY = "brownie_demo_products_v1";
const LOCAL_ORDERS_KEY = "brownie_demo_orders_v1";
const LOCAL_SETTINGS_KEY = "brownie_demo_settings_v1";
const LOCAL_ADMIN_USERS_KEY = "brownie_admin_users_v1";
const LOCAL_COUPONS_KEY = "brownie_coupons_v1";
export const STORE_SYNC_CHANNEL = "brownie_store_sync";
export const STORE_SYNC_TS_KEY = "brownie_store_sync_ts";

export type SyncTopic = "products" | "settings" | "coupons" | "all";

export function notifyStoreSync(topic: SyncTopic = "all"): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(STORE_SYNC_CHANNEL);
      ch.postMessage({ topic, ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage.setItem(
      STORE_SYNC_TS_KEY,
      JSON.stringify({ topic, ts: Date.now() })
    );
  } catch {
    // ignore
  }
}

function normalizeBrandSpelling(value?: string): string | undefined {
  if (!value) return value;
  return value.replace(/BROWNİE/g, "BROWNIE");
}

function mergeStoreSettings(partial?: Partial<StoreSettings>): StoreSettings {
  const mergedLayout = {
    ...DEFAULT_LAYOUT_SETTINGS,
    ...(partial?.theme?.layout || {}),
  };
  const rawBrownie = {
    ...DEFAULT_THEME_SETTINGS.brands.brownie,
    ...(partial?.theme?.brands?.brownie || {}),
  };
  const rawBrownieBag = {
    ...DEFAULT_THEME_SETTINGS.brands["brownie-bag"],
    ...(partial?.theme?.brands?.["brownie-bag"] || {}),
  };
  const mergedBrands = {
    brownie: {
      ...rawBrownie,
      displayName: normalizeBrandSpelling(rawBrownie.displayName) || "BROWNIE",
      splitImage:
        rawBrownie.splitImage || DEFAULT_THEME_SETTINGS.brands.brownie.splitImage,
      slides:
        rawBrownie.slides !== undefined
          ? rawBrownie.slides
          : DEFAULT_THEME_SETTINGS.brands.brownie.slides,
    },
    "brownie-bag": {
      ...rawBrownieBag,
      displayName:
        normalizeBrandSpelling(rawBrownieBag.displayName) || "BROWNIE BAG",
      splitImage:
        rawBrownieBag.splitImage ||
        DEFAULT_THEME_SETTINGS.brands["brownie-bag"].splitImage,
      slides:
        rawBrownieBag.slides !== undefined
          ? rawBrownieBag.slides
          : DEFAULT_THEME_SETTINGS.brands["brownie-bag"].slides,
    },
  };
  return {
    ...DEFAULT_SETTINGS,
    ...(partial || {}),
    storeName:
      normalizeBrandSpelling(partial?.storeName) || DEFAULT_SETTINGS.storeName,
    ibanInfo: {
      ...(DEFAULT_SETTINGS.ibanInfo || {
        enabled: true,
        bankName: "Garanti BBVA",
        accountHolder: "BROWNIE LUXURY",
        iban: "TR00 0006 2000 0000 0000 0000 00",
        note: "Havale/EFT açıklama kısmına ad soyadınızı veya sipariş numaranızı yazmayı unutmayınız.",
      }),
      ...(partial?.ibanInfo || {}),
    },
    theme: {
      layout: mergedLayout,
      brands: mergedBrands,
      footer: {
        ...DEFAULT_FOOTER_SETTINGS,
        ...(partial?.theme?.footer || {}),
      },
      copy: {
        ...DEFAULT_SITE_COPY,
        ...(partial?.theme?.copy || {}),
      },
      deviceOverrides: {
        desktop: { ...(partial?.theme?.deviceOverrides?.desktop || {}) },
        tablet: { ...(partial?.theme?.deviceOverrides?.tablet || {}) },
        mobile: { ...(partial?.theme?.deviceOverrides?.mobile || {}) },
      },
    },
  };
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

type CloudCollection =
  | "products"
  | "orders"
  | "settings"
  | "adminUsers"
  | "coupons";

async function readCloud<T>(
  collectionName: CloudCollection,
  localKey: string,
  fallback: T
): Promise<T> {
  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/api/store?collection=${collectionName}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          ok: boolean;
          cloud: boolean;
          data: T | null;
        };
        if (json.ok && json.cloud && json.data !== null && json.data !== undefined) {
          writeLocal(localKey, json.data);
          return json.data;
        }
      }
    } catch {
      // fall back cleanly to localStorage
    }
  }
  return readLocal<T>(localKey, fallback);
}

async function writeCloud<T>(
  collectionName: CloudCollection,
  localKey: string,
  value: T
): Promise<void> {
  writeLocal(localKey, value);
  if (typeof window === "undefined") return;
  try {
    await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collection: collectionName, data: value }),
    });
  } catch {
    // keep local write even if network hiccups
  }
}

// ==================== PRODUCTS ====================

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  if (!isFirebaseConfigured || !db) {
    const local = await readCloud<Product[]>(
      "products",
      LOCAL_PRODUCTS_KEY,
      SEED_PRODUCTS
    );
    return includeInactive ? local : local.filter((p) => p.active);
  }

  try {
    const productsRef = collection(db, "products");
    const q = query(productsRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return includeInactive ? SEED_PRODUCTS : SEED_PRODUCTS.filter((p) => p.active);
    }

    const items = snapshot.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<Product, "id">) }) as Product
    );
    return includeInactive ? items : items.filter((p) => p.active);
  } catch (error) {
    console.error("Firestore fetchProducts fallback:", error);
    return includeInactive ? SEED_PRODUCTS : SEED_PRODUCTS.filter((p) => p.active);
  }
}

export async function fetchProductById(id: string): Promise<Product | null> {
  if (!isFirebaseConfigured || !db) {
    const local = await readCloud<Product[]>(
      "products",
      LOCAL_PRODUCTS_KEY,
      SEED_PRODUCTS
    );
    return local.find((p) => p.id === id || p.slug === id) || null;
  }

  try {
    const docRef = doc(db, "products", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<Product, "id">) };
    }
    const seedMatch = SEED_PRODUCTS.find((p) => p.id === id || p.slug === id);
    return seedMatch || null;
  } catch {
    return SEED_PRODUCTS.find((p) => p.id === id || p.slug === id) || null;
  }
}

export async function saveProduct(
  product: Omit<Product, "id"> & { id?: string }
): Promise<Product> {
  const now = new Date().toISOString();

  if (!isFirebaseConfigured || !db) {
    const existing = await readCloud<Product[]>(
      "products",
      LOCAL_PRODUCTS_KEY,
      SEED_PRODUCTS
    );
    if (product.id) {
      const updated = existing.map((p) =>
        p.id === product.id ? ({ ...product, id: product.id } as Product) : p
      );
      const existsInList = existing.some((p) => p.id === product.id);
      const finalList = existsInList
        ? updated
        : [{ ...product, id: product.id } as Product, ...existing];
      await writeCloud("products", LOCAL_PRODUCTS_KEY, finalList);
      notifyStoreSync("products");
      return { ...product, id: product.id } as Product;
    } else {
      const newProduct: Product = {
        ...product,
        id: `prod-${Date.now()}`,
        createdAt: product.createdAt || now,
      };
      await writeCloud("products", LOCAL_PRODUCTS_KEY, [newProduct, ...existing]);
      notifyStoreSync("products");
      return newProduct;
    }
  }

  if (product.id) {
    const { id, ...rest } = product;
    await setDoc(doc(db, "products", id), rest, { merge: true });
    notifyStoreSync("products");
    return { id, ...rest } as Product;
  } else {
    const docRef = await addDoc(collection(db, "products"), {
      ...product,
      createdAt: product.createdAt || now,
    });
    notifyStoreSync("products");
    return { ...product, id: docRef.id, createdAt: product.createdAt || now };
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = await readCloud<Product[]>(
      "products",
      LOCAL_PRODUCTS_KEY,
      SEED_PRODUCTS
    );
    await writeCloud(
      "products",
      LOCAL_PRODUCTS_KEY,
      existing.filter((p) => p.id !== id)
    );
    notifyStoreSync("products");
    return;
  }
  await deleteDoc(doc(db, "products", id));
  notifyStoreSync("products");
}

export async function seedInitialProductsToFirestore(): Promise<number> {
  if (!isFirebaseConfigured || !db) return 0;
  let count = 0;
  for (const item of SEED_PRODUCTS) {
    const { id, ...rest } = item;
    await setDoc(doc(db, "products", id), rest, { merge: true });
    count++;
  }
  notifyStoreSync("products");
  return count;
}

// ==================== ORDERS ====================

export async function fetchOrders(): Promise<Order[]> {
  if (!isFirebaseConfigured || !db) {
    return readCloud<Order[]>("orders", LOCAL_ORDERS_KEY, []);
  }
  try {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<Order, "id">) }) as Order
    );
  } catch (error) {
    console.error("Firestore fetchOrders error:", error);
    return readLocal<Order[]>(LOCAL_ORDERS_KEY, []);
  }
}

export async function createOrder(
  orderData: Omit<Order, "id" | "createdAt">
): Promise<Order> {
  const createdAt = new Date().toISOString();

  if (!isFirebaseConfigured || !db) {
    const existing = await readCloud<Order[]>("orders", LOCAL_ORDERS_KEY, []);
    const newOrder: Order = {
      ...orderData,
      id: orderData.merchantOid || `ORD-${Date.now()}`,
      createdAt,
    };
    await writeCloud("orders", LOCAL_ORDERS_KEY, [newOrder, ...existing]);
    return newOrder;
  }

  try {
    if (orderData.merchantOid) {
      await setDoc(doc(db, "orders", orderData.merchantOid), {
        ...orderData,
        createdAt,
      });
      return { ...orderData, id: orderData.merchantOid, createdAt };
    }
    const ref = await addDoc(collection(db, "orders"), {
      ...orderData,
      createdAt,
    });
    return { ...orderData, id: ref.id, createdAt };
  } catch (error) {
    console.error("Firestore createOrder error:", error);
    const fallbackOrder: Order = {
      ...orderData,
      id: orderData.merchantOid || `ORD-${Date.now()}`,
      createdAt,
    };
    return fallbackOrder;
  }
}

export async function updateOrderStatus(
  orderId: string,
  updates: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = await readCloud<Order[]>("orders", LOCAL_ORDERS_KEY, []);
    await writeCloud(
      "orders",
      LOCAL_ORDERS_KEY,
      existing.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
    );
    return;
  }
  await updateDoc(doc(db, "orders", orderId), updates);
}

export async function deleteOrder(orderId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = await readCloud<Order[]>("orders", LOCAL_ORDERS_KEY, []);
    await writeCloud(
      "orders",
      LOCAL_ORDERS_KEY,
      existing.filter((o) => o.id !== orderId)
    );
    return;
  }
  await deleteDoc(doc(db, "orders", orderId));
}

export async function updateOrderPaymentByMerchantOid(
  merchantOid: string,
  paymentStatus: PaymentStatus
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    const directRef = doc(db, "orders", merchantOid);
    const directSnap = await getDoc(directRef);
    if (directSnap.exists()) {
      await updateDoc(directRef, { paymentStatus });
      return;
    }
    const q = query(
      collection(db, "orders"),
      where("merchantOid", "==", merchantOid)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      await updateDoc(d.ref, { paymentStatus });
    }
  } catch (error) {
    console.error("updateOrderPaymentByMerchantOid error:", error);
  }
}

// ==================== SETTINGS ====================

export async function fetchStoreSettings(): Promise<StoreSettings> {
  if (!isFirebaseConfigured || !db) {
    const raw = await readCloud<Partial<StoreSettings>>(
      "settings",
      LOCAL_SETTINGS_KEY,
      DEFAULT_SETTINGS
    );
    return mergeStoreSettings(raw);
  }
  try {
    const snap = await getDoc(doc(db, "settings", "store"));
    if (snap.exists()) {
      return mergeStoreSettings(snap.data() as Partial<StoreSettings>);
    }
    return mergeStoreSettings(DEFAULT_SETTINGS);
  } catch (error) {
    console.error("Firestore fetchStoreSettings fallback:", error);
    return mergeStoreSettings(DEFAULT_SETTINGS);
  }
}

export async function saveStoreSettings(
  settings: StoreSettings
): Promise<StoreSettings> {
  const normalized = mergeStoreSettings(settings);
  if (!isFirebaseConfigured || !db) {
    await writeCloud("settings", LOCAL_SETTINGS_KEY, normalized);
    notifyStoreSync("settings");
    return normalized;
  }
  await setDoc(doc(db, "settings", "store"), normalized, { merge: true });
  notifyStoreSync("settings");
  return normalized;
}

// ==================== ADMIN USERS ====================

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  if (!isFirebaseConfigured || !db) {
    const users = await readCloud<AdminUser[]>(
      "adminUsers",
      LOCAL_ADMIN_USERS_KEY,
      DEFAULT_ADMIN_USERS
    );
    return users.length > 0 ? users : DEFAULT_ADMIN_USERS;
  }
  try {
    const snap = await getDocs(collection(db, "adminUsers"));
    if (snap.empty) return DEFAULT_ADMIN_USERS;
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<AdminUser, "id">) }) as AdminUser
    );
  } catch {
    return readLocal<AdminUser[]>(LOCAL_ADMIN_USERS_KEY, DEFAULT_ADMIN_USERS);
  }
}

export async function saveAdminUser(
  user: Omit<AdminUser, "id" | "createdAt"> & { id?: string; createdAt?: string }
): Promise<AdminUser> {
  const createdAt = user.createdAt || new Date().toISOString();
  const id = user.id || `admin-${Date.now()}`;
  const fullUser: AdminUser = { ...user, id, createdAt };

  if (!isFirebaseConfigured || !db) {
    const existing = await fetchAdminUsers();
    const exists = existing.some((u) => u.id === id);
    const next = exists
      ? existing.map((u) => (u.id === id ? fullUser : u))
      : [...existing, fullUser];
    await writeCloud("adminUsers", LOCAL_ADMIN_USERS_KEY, next);
    return fullUser;
  }
  const { id: docId, ...rest } = fullUser;
  await setDoc(doc(db, "adminUsers", docId), rest, { merge: true });
  return fullUser;
}

export async function deleteAdminUser(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = await fetchAdminUsers();
    await writeCloud(
      "adminUsers",
      LOCAL_ADMIN_USERS_KEY,
      existing.filter((u) => u.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, "adminUsers", id));
}

export async function authenticateAdminUser(
  identifier: string,
  password: string
): Promise<AdminUser | null> {
  const users = await fetchAdminUsers();
  const norm = identifier.trim().toLowerCase();
  const found = users.find(
    (u) =>
      u.active &&
      (u.username.toLowerCase() === norm ||
        (u.email && u.email.toLowerCase() === norm)) &&
      u.password === password
  );
  return found || null;
}

// ==================== COUPONS / DISCOUNTS ====================

export async function fetchCoupons(): Promise<DiscountCoupon[]> {
  if (!isFirebaseConfigured || !db) {
    return readCloud<DiscountCoupon[]>(
      "coupons",
      LOCAL_COUPONS_KEY,
      DEFAULT_COUPONS
    );
  }
  try {
    const snap = await getDocs(collection(db, "coupons"));
    if (snap.empty) return DEFAULT_COUPONS;
    return snap.docs.map(
      (d) =>
        ({ id: d.id, ...(d.data() as Omit<DiscountCoupon, "id">) }) as DiscountCoupon
    );
  } catch {
    return readLocal<DiscountCoupon[]>(LOCAL_COUPONS_KEY, DEFAULT_COUPONS);
  }
}

export async function saveCoupon(
  coupon: Omit<DiscountCoupon, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  }
): Promise<DiscountCoupon> {
  const createdAt = coupon.createdAt || new Date().toISOString();
  const id = coupon.id || `coupon-${Date.now()}`;
  const full: DiscountCoupon = {
    ...coupon,
    code: coupon.code.trim().toUpperCase(),
    id,
    createdAt,
  };

  if (!isFirebaseConfigured || !db) {
    const existing = await fetchCoupons();
    const exists = existing.some((c) => c.id === id);
    const next = exists
      ? existing.map((c) => (c.id === id ? full : c))
      : [full, ...existing];
    await writeCloud("coupons", LOCAL_COUPONS_KEY, next);
    notifyStoreSync("coupons");
    return full;
  }
  const { id: docId, ...rest } = full;
  await setDoc(doc(db, "coupons", docId), rest, { merge: true });
  notifyStoreSync("coupons");
  return full;
}

export async function deleteCoupon(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = await fetchCoupons();
    await writeCloud(
      "coupons",
      LOCAL_COUPONS_KEY,
      existing.filter((c) => c.id !== id)
    );
    notifyStoreSync("coupons");
    return;
  }
  await deleteDoc(doc(db, "coupons", id));
  notifyStoreSync("coupons");
}
