export type BrandId = "brownie" | "brownie-bag";

export interface ProductVariant {
  name: string; // e.g., "Renk", "Beden", "Taş Boyutu"
  options: string[];
}

export interface Product {
  id: string;
  brand: BrandId;
  category: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  images: string[];
  stock: number;
  featured: boolean;
  active: boolean;
  material?: string;
  dimensions?: string;
  variants?: ProductVariant[];
  createdAt: string; // ISO string
}

export interface CartItem {
  productId: string;
  brand: BrandId;
  title: string;
  price: number;
  image: string;
  quantity: number;
  selectedVariants: Record<string, string>;
}

export type PaymentMethod = "paytr" | "whatsapp";
export type PaymentStatus = "paid" | "pending_whatsapp" | "pending_paytr" | "failed";
export type OrderStatus = "preparing" | "shipped" | "delivered" | "cancelled";

export interface Order {
  id: string;
  merchantOid?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  city: string;
  note?: string;
  items: CartItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
}

export interface StoreSettings {
  whatsappNumber: string; // e.g., "905551234567"
  announcementText: string;
  freeShippingLimit: number;
  shippingFee: number;
  paytrEnabled: boolean;
  storeEmail?: string;
}
