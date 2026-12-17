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
import { Order, OrderStatus, PaymentStatus, Product, StoreSettings } from "@/types";
import { DEFAULT_SETTINGS, SEED_PRODUCTS } from "./seedData";

const LOCAL_PRODUCTS_KEY = "brownie_demo_products_v1";
const LOCAL_ORDERS_KEY = "brownie_demo_orders_v1";
const LOCAL_SETTINGS_KEY = "brownie_demo_settings_v1";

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

// ==================== PRODUCTS ====================

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  if (!isFirebaseConfigured || !db) {
    const local = readLocal<Product[]>(LOCAL_PRODUCTS_KEY, SEED_PRODUCTS);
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
    const local = readLocal<Product[]>(LOCAL_PRODUCTS_KEY, SEED_PRODUCTS);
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
    const existing = readLocal<Product[]>(LOCAL_PRODUCTS_KEY, SEED_PRODUCTS);
    if (product.id) {
      const updated = existing.map((p) =>
        p.id === product.id ? ({ ...product, id: product.id } as Product) : p
      );
      const existsInList = existing.some((p) => p.id === product.id);
      const finalList = existsInList
        ? updated
        : [{ ...product, id: product.id } as Product, ...existing];
      writeLocal(LOCAL_PRODUCTS_KEY, finalList);
      return { ...product, id: product.id } as Product;
    } else {
      const newProduct: Product = {
        ...product,
        id: `prod-${Date.now()}`,
        createdAt: product.createdAt || now,
      };
      writeLocal(LOCAL_PRODUCTS_KEY, [newProduct, ...existing]);
      return newProduct;
    }
  }

  if (product.id) {
    const { id, ...rest } = product;
    await setDoc(doc(db, "products", id), rest, { merge: true });
    return { id, ...rest } as Product;
  } else {
    const docRef = await addDoc(collection(db, "products"), {
      ...product,
      createdAt: product.createdAt || now,
    });
    return { ...product, id: docRef.id, createdAt: product.createdAt || now };
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = readLocal<Product[]>(LOCAL_PRODUCTS_KEY, SEED_PRODUCTS);
    writeLocal(
      LOCAL_PRODUCTS_KEY,
      existing.filter((p) => p.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, "products", id));
}

export async function seedInitialProductsToFirestore(): Promise<number> {
  if (!isFirebaseConfigured || !db) return 0;
  let count = 0;
  for (const item of SEED_PRODUCTS) {
    const { id, ...rest } = item;
    await setDoc(doc(db, "products", id), rest, { merge: true });
    count++;
  }
  return count;
}

// ==================== ORDERS ====================

export async function fetchOrders(): Promise<Order[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<Order[]>(LOCAL_ORDERS_KEY, []);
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
    const existing = readLocal<Order[]>(LOCAL_ORDERS_KEY, []);
    const newOrder: Order = {
      ...orderData,
      id: orderData.merchantOid || `ORD-${Date.now()}`,
      createdAt,
    };
    writeLocal(LOCAL_ORDERS_KEY, [newOrder, ...existing]);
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
    const existing = readLocal<Order[]>(LOCAL_ORDERS_KEY, []);
    writeLocal(
      LOCAL_ORDERS_KEY,
      existing.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
    );
    return;
  }
  await updateDoc(doc(db, "orders", orderId), updates);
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
    return readLocal<StoreSettings>(LOCAL_SETTINGS_KEY, DEFAULT_SETTINGS);
  }
  try {
    const snap = await getDoc(doc(db, "settings", "store"));
    if (snap.exists()) {
      return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error("Firestore fetchStoreSettings fallback:", error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveStoreSettings(
  settings: StoreSettings
): Promise<StoreSettings> {
  if (!isFirebaseConfigured || !db) {
    writeLocal(LOCAL_SETTINGS_KEY, settings);
    return settings;
  }
  await setDoc(doc(db, "settings", "store"), settings, { merge: true });
  return settings;
}
