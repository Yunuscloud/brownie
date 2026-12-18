import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRANDS, isValidBrand } from "@/lib/brands";
import { StorefrontView } from "@/components/StorefrontView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const { brand } = await params;
  if (!isValidBrand(brand)) {
    return { title: "Mağaza Bulunamadı" };
  }
  const cfg = BRANDS[brand];
  return {
    title: `${cfg.displayName} — ${cfg.tagline}`,
    description: cfg.description,
    openGraph: {
      title: `${cfg.displayName} | ${cfg.tagline}`,
      description: cfg.description,
      images: cfg.heroImage ? [{ url: cfg.heroImage, alt: cfg.displayName }] : undefined,
    },
  };
}

export default async function BrandShopPage({
  params,
}: {
  params: Promise<{ brand: string }>;
}) {
  const { brand } = await params;

  if (!isValidBrand(brand)) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#241608]" />}>
      <StorefrontView brand={brand} />
    </Suspense>
  );
}
