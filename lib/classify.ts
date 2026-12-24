import type { Brand, Category } from "./types";
import { normalizeKey } from "./text";

const SHOE_RE =
  /\b(shoes?|trainers?|sneakers?|boots?|loafers?|oxford shoes?|derbys?|brogues?|sandals?|slippers?)\b/i;
const OUTER_RE =
  /\b(jackets?|coats?|g9|harringtons?|parkas?|blazers?|overshirts?|anoraks?|windbreakers?|gilets?|macs?|trench(?:es)?|duffles?|duffels?|chore coats?)\b/i;
const BOTTOM_RE =
  /\b(jeans?|trousers?|chinos?|pants|shorts?|denims?|twill)\b/i;
const TOP_RE =
  /\b(shirts?|tees?|t-shirts?|polos?|knits?|sweaters?|jumpers?|hoodies?|sweatshirts?|henleys?|cardigans?|oxfords?)\b/i;

const TOP_SIZE_RE =
  /(?:^|[^a-z0-9])(xxs|xs|s|m|l|xl|xxl|xxxl|small|medium|large)(?=$|[^a-z0-9])/i;
const WAIST_RE = /\b(?:w(?:aist)?\s*)?(\d{2})(?:\s*[x×/]\s*\d{2})?\b/i;
const OUTER_SIZE_RE = /\b(?:uk\s*)?(3[6-9]|4[0-8])(?:r|l|s)?\b/i;

const TOP_WORD: Record<string, string> = {
  xxs: "XXS",
  xs: "XS",
  small: "S",
  s: "S",
  medium: "M",
  m: "M",
  large: "L",
  l: "L",
  xl: "XL",
  xxl: "XXL",
  xxxl: "XXXL",
};

export function classify(text: string): Category {
  if (SHOE_RE.test(text)) return "shoes";
  if (OUTER_RE.test(text)) return "outer";
  if (BOTTOM_RE.test(text)) return "bottoms";
  if (TOP_RE.test(text)) return "tops";
  return "unknown";
}

export function isShoes(text: string): boolean {
  return SHOE_RE.test(text);
}

export function normalizeTopSize(raw: string): string {
  const key = raw.trim().toLowerCase();
  return TOP_WORD[key] ?? raw.trim().toUpperCase();
}

export function nextTopSize(size: string): string | undefined {
  const order = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
  const idx = order.indexOf(normalizeTopSize(size));
  return idx >= 0 ? order[idx + 1] : undefined;
}

export function extractSize(text: string, category: Category): string {
  if (category === "tops") {
    const found = text.match(TOP_SIZE_RE);
    return found ? normalizeTopSize(found[1]) : "";
  }
  if (category === "bottoms") {
    const found = text.match(WAIST_RE);
    return found ? found[1] : "";
  }
  if (category === "outer") {
    const found = text.match(OUTER_SIZE_RE);
    if (found) return found[1];
    const top = text.match(TOP_SIZE_RE);
    return top ? normalizeTopSize(top[1]) : "";
  }
  const top = text.match(TOP_SIZE_RE);
  if (top) return normalizeTopSize(top[1]);
  const waist = text.match(WAIST_RE);
  return waist ? waist[1] : "";
}

export function matchBrand(text: string, brands: Brand[]): Brand | undefined {
  const hay = ` ${normalizeKey(text)} `;
  let best: Brand | undefined;
  let bestLen = 0;
  for (const brand of brands) {
    const names = [brand.name, ...brand.aliases];
    for (const name of names) {
      const key = normalizeKey(name);
      if (key.length < 2) continue;
      if (hay.includes(` ${key} `) && key.length > bestLen) {
        best = brand;
        bestLen = key.length;
      }
    }
  }
  return best;
}

export function findExcluded(text: string, terms: string[]): string[] {
  const hay = text.toLowerCase();
  return terms.filter((term) => term && hay.includes(term.toLowerCase()));
}
