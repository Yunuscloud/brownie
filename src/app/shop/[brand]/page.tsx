import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { isValidBrand } from "@/lib/brands";
import { StorefrontView } from "@/components/StorefrontView";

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
