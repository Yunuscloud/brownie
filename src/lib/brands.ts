import { BrandId } from "@/types";

export interface BrandConfig {
  id: BrandId;
  name: string;
  displayName: string;
  tagline: string;
  subtitle: string;
  description: string;
  logo: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
  muted: string;
  border: string;
  isDark: boolean;
  allCategoryLabel: string;
  categories: string[];
  heroImage: string;
}

export const BRANDS: Record<BrandId, BrandConfig> = {
  brownie: {
    id: "brownie",
    name: "BROWNİE",
    displayName: "BROWNİE",
    tagline: "Zamansız Mücevher & Özel Koleksiyon",
    subtitle: "Takı, Bilezik, Kolye, Tesbih & Özel Seri",
    description:
      "Koyu espresso zarafeti ve şampanya altını dokunuşlarıyla tasarlanan el işçiliği aksesuarlar, doğal taş tesbihler ve ikonik mücevherler.",
    logo: "/logos/brownie-logo.png",
    bg: "#241608",
    surface: "#2F1E0E",
    text: "#F8F6F2",
    accent: "#C5A059",
    muted: "#B5A592",
    border: "rgba(197, 160, 89, 0.22)",
    isDark: true,
    allCategoryLabel: "Tüm Aksesuarlar",
    categories: [
      "Tüm Aksesuarlar",
      "Bilezik",
      "Kolye",
      "Tesbih",
      "Yüzük & Özel Seri",
    ],
    heroImage:
      "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85",
  },
  "brownie-bag": {
    id: "brownie-bag",
    name: "BROWNIE bag",
    displayName: "BROWNIE bag",
    tagline: "Lüks Çanta & İtalyan Deri Koleksiyonu",
    subtitle: "Omuz Çantası, El Çantası, Crossbody & Cüzdan",
    description:
      "Sıcak krem ve karamel tonlarında seçkin hakiki deri işçiliği. Gündüzden geceye uzanan kusursuz silüetler ve zamansız çanta tasarımları.",
    logo: "/logos/brownie-bag-logo.png",
    bg: "#F9F2E7",
    surface: "#F1E6D6",
    text: "#47190E",
    accent: "#B48349",
    muted: "#7D5A47",
    border: "rgba(71, 25, 14, 0.14)",
    isDark: false,
    allCategoryLabel: "Tüm Çantalar",
    categories: [
      "Tüm Çantalar",
      "Omuz Çantası",
      "El Çantası",
      "Crossbody",
      "Cüzdan & Kartlık",
    ],
    heroImage:
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=85",
  },
};

export function isValidBrand(value: string): value is BrandId {
  return value === "brownie" || value === "brownie-bag";
}
