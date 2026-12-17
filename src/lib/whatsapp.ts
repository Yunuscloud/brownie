import { BRANDS } from "./brands";
import { formatPrice } from "./utils";
import { BrandId, CartItem, Product } from "@/types";

function cleanPhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export function buildSingleProductWhatsAppUrl(params: {
  whatsappNumber: string;
  product: Product;
  selectedVariants: Record<string, string>;
  productUrl: string;
}): string {
  const { whatsappNumber, product, selectedVariants, productUrl } = params;
  const brandName = BRANDS[product.brand].displayName;
  const effectivePrice = product.discountPrice ?? product.price;

  const variantEntries = Object.entries(selectedVariants);
  const variantLine =
    variantEntries.length > 0
      ? `\n• Seçilen Varyant: ${variantEntries
          .map(([k, v]) => `${k}: ${v}`)
          .join(" / ")}`
      : "";

  const message = [
    `Merhaba ${brandName}, web sitenizden hızlı sipariş vermek istiyorum:`,
    "",
    `• Marka: ${brandName}`,
    `• Ürün: ${product.title}`,
    `• Fiyat: ${formatPrice(effectivePrice)}${variantLine}`,
    `• Ürün Linki: ${productUrl}`,
    "",
    "Stok ve gönderim detayları hakkında bilgi alabilir miyim?",
  ].join("\n");

  return `https://wa.me/${cleanPhone(whatsappNumber)}?text=${encodeURIComponent(
    message
  )}`;
}

export function buildCartWhatsAppUrl(params: {
  whatsappNumber: string;
  items: CartItem[];
  total: number;
  customer?: {
    name?: string;
    phone?: string;
    city?: string;
    address?: string;
    note?: string;
  };
}): string {
  const { whatsappNumber, items, total, customer } = params;

  const itemLines = items.map((item, idx) => {
    const brandName = BRANDS[item.brand].displayName;
    const variants = Object.entries(item.selectedVariants)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    const variantSuffix = variants ? ` (${variants})` : "";
    return `${idx + 1}. [${brandName}] ${item.title}${variantSuffix} x${
      item.quantity
    } — ${formatPrice(item.price * item.quantity)}`;
  });

  const customerLines =
    customer && (customer.name || customer.address)
      ? [
          "",
          "Teslimat Bilgileri:",
          customer.name ? `• Ad Soyad: ${customer.name}` : "",
          customer.phone ? `• Telefon: ${customer.phone}` : "",
          customer.city ? `• Şehir: ${customer.city}` : "",
          customer.address ? `• Adres: ${customer.address}` : "",
          customer.note ? `• Not: ${customer.note}` : "",
        ].filter(Boolean)
      : [];

  const message = [
    "Merhaba, BROWNİE / BROWNIE bag web sitesinden sepetimdeki ürünleri sipariş vermek istiyorum:",
    "",
    ...itemLines,
    "",
    `Toplam Tutar: ${formatPrice(total)}`,
    ...customerLines,
  ].join("\n");

  return `https://wa.me/${cleanPhone(whatsappNumber)}?text=${encodeURIComponent(
    message
  )}`;
}

export function buildSupportWhatsAppUrl(
  whatsappNumber: string,
  activeBrand: BrandId
): string {
  const brandName = BRANDS[activeBrand].displayName;
  const message = `Merhaba, ${brandName} koleksiyonu hakkında bilgi almak istiyorum.`;
  return `https://wa.me/${cleanPhone(whatsappNumber)}?text=${encodeURIComponent(
    message
  )}`;
}
