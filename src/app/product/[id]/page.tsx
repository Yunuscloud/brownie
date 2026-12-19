import React from "react";
import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { fetchProductById } from "@/lib/firestoreService";
import { BRANDS } from "@/lib/brands";
import { formatPrice } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await fetchProductById(id);

  if (!product) {
    return {
      title: "Ürün Bulunamadı",
      description: "Aradığınız ürün yayından kaldırılmış olabilir.",
    };
  }

  const brandName = BRANDS[product.brand]?.displayName || "BROWNIE";
  const effectivePrice =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const title = `${product.title} — ${formatPrice(effectivePrice)}`;
  const description = `${brandName} ${product.category}: ${product.description}`.slice(
    0,
    160
  );
  const ogImage = product.images[0];

  return {
    title,
    description,
    openGraph: {
      title: `${product.title} | ${brandName}`,
      description,
      type: "website",
      locale: "tr_TR",
      images: ogImage ? [{ url: ogImage, alt: product.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} | ${brandName}`,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await fetchProductById(id);

  const productSchema = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        description: product.description,
        image: product.images,
        brand: {
          "@type": "Brand",
          name: BRANDS[product.brand]?.displayName || "BROWNIE",
        },
        offers: {
          "@type": "Offer",
          priceCurrency: "TRY",
          price:
            typeof product.discountPrice === "number" &&
            product.discountPrice > 0 &&
            product.discountPrice < product.price
              ? product.discountPrice
              : product.price,
          availability:
            product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        },
      }
    : null;

  return (
    <>
      {productSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
        />
      )}
      <ProductDetailClient productId={id} />
    </>
  );
}
