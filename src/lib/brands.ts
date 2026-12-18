import { BrandId, ShowcaseTile } from "@/types";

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
  showShowcase?: boolean;
  showcaseTitle?: string;
  showcaseTiles?: ShowcaseTile[];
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
    name: "BROWNIE BAG",
    displayName: "BROWNIE BAG",
    tagline: "Lüks Çanta & İtalyan Deri Koleksiyonu",
    subtitle: "Omuz Çantası, El Çantası, Crossbody & Cüzdan",
    description:
      "Sıcak krem ve karamel tonlarında seçkin hakiki deri işçiliği. Gündüzden geceye uzanan kusursuz silüetler ve zamansız çanta tasarımları.",
    logo: "/logos/brownie-bag-logo.png",
    bg: "#FBF5EC",
    surface: "#F3E8D8",
    text: "#5C3A21",
    accent: "#B48349",
    muted: "#876347",
    border: "rgba(107, 68, 35, 0.16)",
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
