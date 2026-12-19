"use client";

import React, { useState } from "react";
import {
  X,
  Upload,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { BrandId, Product, ProductVariant } from "@/types";
import { slugify } from "@/lib/utils";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { saveStoreSettings } from "@/lib/firestoreService";
import { DEFAULT_LAYOUT_SETTINGS, DEFAULT_THEME_SETTINGS } from "@/lib/seedData";
import { useStore } from "@/context/StoreContext";

interface ProductFormModalProps {
  initialProduct?: Product | null;
  onClose: () => void;
  onSave: (product: Omit<Product, "id"> & { id?: string }) => Promise<void>;
}

export function ProductFormModal({
  initialProduct,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const { getBrandTheme, settings, refreshSettings } = useStore();
  const [brand, setBrand] = useState<BrandId>(
    initialProduct?.brand || "brownie"
  );
  const activeBrandTheme = getBrandTheme(brand);
  const brandCategories = activeBrandTheme.categories.filter(
    (c) => c !== activeBrandTheme.allCategoryLabel
  );

  const [category, setCategory] = useState<string>(
    initialProduct?.category || brandCategories[0] || ""
  );
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (brandCategories.includes(trimmed)) {
      setCategory(trimmed);
      setNewCategoryName("");
      return;
    }
    setAddingCategory(true);
    try {
      const currentBrandTheme = {
        ...DEFAULT_THEME_SETTINGS.brands[brand],
        ...(settings.theme?.brands?.[brand] || {}),
      };
      const updatedCategories = [...currentBrandTheme.categories, trimmed];
      await saveStoreSettings({
        ...settings,
        theme: {
          layout: {
            ...DEFAULT_LAYOUT_SETTINGS,
            ...(settings.theme?.layout || {}),
          },
          brands: {
            brownie:
              brand === "brownie"
                ? { ...currentBrandTheme, categories: updatedCategories }
                : {
                    ...DEFAULT_THEME_SETTINGS.brands.brownie,
                    ...(settings.theme?.brands?.brownie || {}),
                  },
            "brownie-bag":
              brand === "brownie-bag"
                ? { ...currentBrandTheme, categories: updatedCategories }
                : {
                    ...DEFAULT_THEME_SETTINGS.brands["brownie-bag"],
                    ...(settings.theme?.brands?.["brownie-bag"] || {}),
                  },
          },
        },
      });
      await refreshSettings();
      setCategory(trimmed);
      setNewCategoryName("");
    } finally {
      setAddingCategory(false);
    }
  };
  const [title, setTitle] = useState(initialProduct?.title || "");
  const [description, setDescription] = useState(
    initialProduct?.description || ""
  );
  const [price, setPrice] = useState(String(initialProduct?.price ?? ""));
  const [discountPrice, setDiscountPrice] = useState(
    initialProduct?.discountPrice ? String(initialProduct.discountPrice) : ""
  );
  const [stock, setStock] = useState(String(initialProduct?.stock ?? "10"));
  const [material, setMaterial] = useState(initialProduct?.material || "");
  const [dimensions, setDimensions] = useState(
    initialProduct?.dimensions || ""
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images || []);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [variants, setVariants] = useState<ProductVariant[]>(
    initialProduct?.variants || []
  );
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [active, setActive] = useState(initialProduct?.active ?? true);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleBrandChange = (nextBrand: BrandId) => {
    setBrand(nextBrand);
    const nextTheme = getBrandTheme(nextBrand);
    const cats = nextTheme.categories.filter(
      (c) => c !== nextTheme.allCategoryLabel
    );
    setCategory(cats[0] || "");
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadToCloudinary(file);
        uploadedUrls.push(res.url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Görsel yüklenirken hata oluştu."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleAddManualUrl = () => {
    if (!manualImageUrl.trim()) return;
    setImages((prev) => [...prev, manualImageUrl.trim()]);
    setManualImageUrl("");
  };

  const addVariantRow = () => {
    setVariants((prev) => [...prev, { name: "Renk", options: ["Altın"] }]);
  };

  const updateVariantName = (idx: number, name: string) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, name } : v))
    );
  };

  const updateVariantOptions = (idx: number, raw: string) => {
    const options = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, options } : v))
    );
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price) return;
    setSaving(true);
    try {
      await onSave({
        id: initialProduct?.id,
        brand,
        category,
        title: title.trim(),
        slug: initialProduct?.slug || slugify(title),
        description: description.trim(),
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        images:
          images.length > 0
            ? images
            : [
                "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",
              ],
        stock: Number(stock) || 0,
        featured,
        active,
        material: material.trim() || undefined,
        dimensions: dimensions.trim() || undefined,
        variants: variants.filter((v) => v.name.trim() && v.options.length > 0),
        createdAt: initialProduct?.createdAt || new Date().toISOString(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-t-3xl sm:rounded-3xl bg-[#241608] border border-[#C5A059]/30 text-[#F8F6F2] shadow-2xl sm:my-6 overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#C5A059]/20 flex items-center justify-between">
          <h3 className="font-serif text-xl sm:text-2xl font-semibold">
            {initialProduct ? "Ürünü Düzenle" : "Yeni Ürün Ekle"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#2F1E0E] hover:opacity-75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 space-y-5 max-h-[82dvh] sm:max-h-[78vh] overflow-y-auto"
        >
          {/* Brand & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Marka *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["brownie", "brownie-bag"] as BrandId[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => handleBrandChange(b)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                      brand === b
                        ? "bg-[#C5A059] text-[#241608] border-[#C5A059]"
                        : "bg-[#2F1E0E] text-[#F8F6F2] border-[#C5A059]/25"
                    }`}
                  >
                    {getBrandTheme(b).displayName}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Kategori *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              >
                {brandCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                  placeholder="Yeni kategori adı..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={addingCategory || !newCategoryName.trim()}
                  onClick={handleAddCategory}
                  className="px-3 py-2 rounded-xl bg-[#C5A059] text-[#241608] text-xs font-semibold inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
                >
                  {addingCategory ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Kategori Ekle</span>
                </button>
              </div>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
              Ürün Adı *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Aurelia 18K Altın Kaplama Kelepçe Bilezik"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
            />
          </div>

          {/* Price, Discount, Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Fiyat (₺) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                İndirimli Fiyat (₺)
              </label>
              <input
                type="number"
                min={0}
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="Opsiyonel"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Stok Adedi *
              </label>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
              Ürün Açıklaması
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ürünün işçiliği, dokusu ve lüks detaylarını yazın..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none resize-none"
            />
          </div>

          {/* Material & Dimensions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Materyal
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="Örn: %100 İtalyan Dana Derisi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Ölçüler
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="Örn: 28 x 21 x 11 cm"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-sm outline-none"
              />
            </div>
          </div>

          {/* Multi-Image Upload (Device + URL) */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059] block">
              Ürün Görselleri (Cihazdan Yükle veya Link Ekle)
            </label>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileUpload(e.dataTransfer.files);
              }}
              className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-[#C5A059]/40 bg-[#2F1E0E]/60 cursor-pointer hover:border-[#C5A059] transition-colors text-center"
            >
              {uploading ? (
                <Loader2 className="w-6 h-6 animate-spin text-[#C5A059]" />
              ) : (
                <Upload className="w-6 h-6 text-[#C5A059]" />
              )}
              <span className="text-xs font-medium">
                {uploading
                  ? "Fotoğraf optimize ediliyor ve yükleniyor..."
                  : "Cihazınızdan fotoğraf seçin veya sürükleyip bırakın"}
              </span>
              <span className="text-[11px] text-[#B5A592]">
                Telefon ve bilgisayardan çoklu fotoğraf yükleyebilirsiniz • Otomatik optimize edilir
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleFileUpload(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {uploadError && (
              <p className="text-xs text-amber-300">{uploadError}</p>
            )}

            {/* Manual URL Adder */}
            <div className="flex gap-2">
              <input
                type="url"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                placeholder="Veya fotoğraf bağlantısı yapıştırın..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleAddManualUrl}
                className="px-4 py-2 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/40 text-xs font-semibold hover:bg-[#C5A059] hover:text-[#241608] transition-colors"
              >
                Ekle
              </button>
            </div>

            {/* Uploaded Image Previews */}
            {images.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative w-20 h-24 rounded-xl overflow-hidden border border-[#C5A059]/30 group"
                  >
                    <img
                      src={url}
                      alt={`Görsel ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/75 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Variants */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C5A059]">
                Varyantlar (Renk / Ölçü)
              </label>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 text-xs text-[#C5A059] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Varyant Ekle
              </button>
            </div>

            {variants.map((v, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="text"
                  value={v.name}
                  onChange={(e) => updateVariantName(idx, e.target.value)}
                  placeholder="Varyant Adı (Örn: Renk)"
                  className="w-1/3 px-3 py-2 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-xs outline-none"
                />
                <input
                  type="text"
                  defaultValue={v.options.join(", ")}
                  onBlur={(e) => updateVariantOptions(idx, e.target.value)}
                  placeholder="Seçenekler (virgülle ayırın: Altın, Bronz)"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#2F1E0E] border border-[#C5A059]/25 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeVariantRow(idx)}
                  className="p-2 rounded-xl bg-[#2F1E0E] text-red-400 hover:bg-red-950"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Visibility & Featured Toggles */}
          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2.5 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#C5A059] w-4 h-4"
              />
              <span>Vitrinde Aktif (Görünür)</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#C5A059] w-4 h-4"
              />
              <span>Öne Çıkan Ürün</span>
            </label>
          </div>

          {/* Submit Footer */}
          <div className="pt-4 border-t border-[#C5A059]/20 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#2F1E0E] text-xs font-semibold uppercase tracking-wider"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#C5A059] text-[#241608] text-xs font-semibold uppercase tracking-wider flex items-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{initialProduct ? "Değişiklikleri Kaydet" : "Ürünü Yayınla"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
