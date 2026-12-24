import {
  classify,
  extractSize,
  findExcluded,
  isShoes,
  matchBrand,
  nextTopSize,
  normalizeTopSize,
} from "./classify";
import type {
  Brand,
  FitReport,
  FitVerdict,
  Garment,
  ParsedPiece,
  Profile,
} from "./types";

function usualSizes(profile: Profile, category: ParsedPiece["category"]): string[] {
  if (category === "tops") return profile.tops.map(normalizeTopSize);
  if (category === "bottoms") return [...profile.bottoms];
  if (category === "outer" && profile.outerUk) return [profile.outerUk];
  return [];
}

function sizedUp(category: ParsedPiece["category"], size: string): string | undefined {
  if (category === "tops") return nextTopSize(size);
  if (category === "bottoms") {
    const n = Number(size);
    return Number.isFinite(n) ? String(n + 1) : undefined;
  }
  if (category === "outer") {
    const n = Number(size);
    return Number.isFinite(n) ? String(n + 2) : undefined;
  }
  return undefined;
}

function sameSize(a: string, b: string): boolean {
  return a.trim().toUpperCase() === b.trim().toUpperCase();
}

function garmentLabel(item: Garment): string {
  if (!item.brand) return item.name;
  return item.name.toLowerCase().startsWith(item.brand.toLowerCase())
    ? item.name
    : `${item.brand} ${item.name}`;
}

function usualLabel(profile: Profile, category: ParsedPiece["category"]): string {
  if (category === "tops" && profile.tops.length) return profile.tops.join(" or ");
  if (category === "bottoms") {
    if (profile.bottomsPreferred) {
      const others = profile.bottoms.filter((size) => size !== profile.bottomsPreferred);
      return others.length
        ? `${profile.bottomsPreferred} (also ${others.join(", ")})`
        : profile.bottomsPreferred;
    }
    if (profile.bottoms.length) return profile.bottoms.join(" or ");
  }
  if (category === "outer" && profile.outerUk) return `UK ${profile.outerUk}`;
  return "";
}

function relevantOwned(piece: ParsedPiece, owned: Garment[]): Garment[] {
  const ranked = owned
    .filter((item) => item.category === piece.category)
    .map((item) => {
      const sameBrand = Boolean(piece.brand && item.brand.toLowerCase() === piece.brand.toLowerCase());
      const sizeMatch = Boolean(piece.size && item.size && sameSize(item.size, piece.size));
      let score = 0;
      if (sameBrand) score += 4;
      if (sizeMatch) score += 2;
      if (item.fitOverall === "great" || item.fitOverall === "good") score += 1;
      if (item.fitNotes) score += 1;
      return { item, score, keep: sameBrand || sizeMatch };
    })
    .filter((row) => row.keep)
    .sort((a, b) => b.score - a.score);
  return ranked.slice(0, 4).map((row) => row.item);
}

export function parsePiece(text: string, brands: Brand[], profile: Profile): ParsedPiece {
  const brand = matchBrand(text, brands);
  const category = classify(text);
  const size = extractSize(text, category);
  return {
    text,
    name: text.trim().slice(0, 140),
    brand: brand?.name ?? "",
    category,
    size,
    sizeUp: Boolean(brand?.sizeUp),
    excludedTerms: findExcluded(text, profile.excludeRise),
    shoes: isShoes(text),
  };
}

export function describeFit(
  text: string,
  profile: Profile,
  brands: Brand[],
  garments: Garment[],
): FitReport {
  const parsed = parsePiece(text, brands, profile);
  const owned = garments.filter((item) => item.status === "owned");
  const reasons: string[] = [];
  const paragraphs: string[] = [];
  let verdict: FitVerdict = "unknown";

  const usual = usualLabel(profile, parsed.category);
  if (parsed.brand) {
    reasons.push(`Brand read as ${parsed.brand}${parsed.sizeUp ? ", which is marked to size up" : ""}.`);
  }
  if (parsed.category !== "unknown") {
    reasons.push(`Treated as ${parsed.category}.`);
  }
  if (parsed.size) reasons.push(`Size read as ${parsed.size}.`);

  if (profile.excludeShoes && parsed.shoes) {
    verdict = "unlikely";
    paragraphs.push("Shoes are turned off in your fit profile, so this piece is outside what the wardrobe tracks.");
  } else if (parsed.excludedTerms.length) {
    verdict = "unlikely";
    paragraphs.push(
      `This description includes ${parsed.excludedTerms.join(", ")}, which your profile rules out. You prefer a natural or lower rise and a regular length.`,
    );
  } else if (parsed.category === "unknown" || !parsed.size) {
    verdict = "unknown";
    paragraphs.push(
      "I could not tell both the garment type and the size from that description. Add the category and size, for example “Sunspel t-shirt, medium” or “jeans, waist 31”.",
    );
  } else {
    const sizeKey = parsed.category === "tops" ? normalizeTopSize(parsed.size) : parsed.size;
    const usualList = usualSizes(profile, parsed.category);
    const matchesUsual = usualList.some((size) => sameSize(size, sizeKey));
    const upSizes = usualList.map((size) => sizedUp(parsed.category, size)).filter(Boolean) as string[];
    const matchesSizeUp = parsed.sizeUp && upSizes.some((size) => sameSize(size, sizeKey));
    const preferred =
      parsed.category === "bottoms" &&
      Boolean(profile.bottomsPreferred) &&
      sizeKey === profile.bottomsPreferred;

    if (!usual) {
      verdict = "unknown";
      paragraphs.push(
        `This looks like a ${parsed.category} in ${parsed.size}. Your profile does not have a usual size for ${parsed.category} yet, so I cannot judge the labeled size.`,
      );
    } else if (parsed.sizeUp && matchesUsual && !matchesSizeUp) {
      verdict = "mixed";
      const recommended = upSizes[0] ?? "the next size up";
      paragraphs.push(
        `${parsed.brand || "This brand"} is marked to size up. ${parsed.size} is your usual ${parsed.category} size, but this brand often runs small, so ${parsed.size} may feel tight. ${recommended} is the safer labeled size.`,
      );
    } else if (matchesSizeUp) {
      verdict = "likely";
      paragraphs.push(
        `${parsed.brand || "This brand"} is marked to size up from your usual ${usual}. ${parsed.size} is that size-up, so the labeled size is the one to try.`,
      );
    } else if (matchesUsual) {
      verdict = preferred || parsed.category !== "bottoms" ? "likely" : "mixed";
      if (preferred) {
        paragraphs.push(
          `Waist ${parsed.size} is your preferred bottoms size. A ${parsed.size} should sit where your usual trousers do, as long as the rise and length are regular.`,
        );
      } else if (parsed.category === "bottoms") {
        paragraphs.push(
          `Waist ${parsed.size} is wearable for you, but ${profile.bottomsPreferred || "your preferred size"} is the better match. Expect a slightly different sit through the waist.`,
        );
      } else if (parsed.category === "outer") {
        paragraphs.push(
          `UK ${parsed.size} matches your outerwear size${profile.outerNotes ? ` (${profile.outerNotes})` : ""}.`,
        );
      } else {
        paragraphs.push(
          `Size ${parsed.size} matches your usual top size of ${usual}. On labeled sizing alone, this should land close to the tops you already wear.`,
        );
      }
    } else {
      verdict = "unlikely";
      if (parsed.sizeUp) {
        paragraphs.push(
          `${parsed.brand || "This brand"} is marked to size up from your usual ${usual}. ${parsed.size} is outside that range, so it is likely to fit off.`,
        );
      } else {
        paragraphs.push(
          `Size ${parsed.size} is away from your usual ${parsed.category} size of ${usual}. Unless this brand runs unusually, the labeled size is a poor match.`,
        );
      }
    }
  }

  const close = relevantOwned(parsed, owned);
  const comparisons = close.map((item) => ({
    id: item.id,
    name: item.name,
    note: item.fitNotes
      ? `${garmentLabel(item)}${item.size ? `, size ${item.size}` : ""}${item.fitOverall ? `, fits ${item.fitOverall}` : ""}: ${item.fitNotes}`
      : `${garmentLabel(item)}${item.size ? `, size ${item.size}` : ""} is in the wardrobe.`,
  }));

  const warnings = owned.filter(
    (item) =>
      item.category === parsed.category &&
      (item.fitOverall === "poor" || item.fitOverall === "mixed") &&
      ((parsed.brand && item.brand.toLowerCase() === parsed.brand.toLowerCase()) ||
        (parsed.size && item.size && sameSize(item.size, parsed.size))),
  );
  for (const item of warnings.slice(0, 3)) {
    paragraphs.push(
      `Watch this against ${garmentLabel(item)}${item.size ? ` in ${item.size}` : ""}, which you marked ${item.fitOverall}${item.fitNotes ? `: ${item.fitNotes}` : "."}`,
    );
  }

  if (comparisons.length) {
    paragraphs.push("Owned pieces in the same brand or size are listed below, using the fit notes you saved.");
  } else if (owned.length === 0) {
    paragraphs.push(
      "No owned pieces are saved yet, so this read is from your size profile only. Import clothes you have and add how they fit, and later checks can compare against them.",
    );
  }

  const headline =
    verdict === "likely"
      ? "Likely to fit"
      : verdict === "mixed"
        ? "Possible, with caveats"
        : verdict === "unlikely"
          ? "Unlikely to fit well"
          : "Need a bit more detail";

  return {
    verdict,
    headline,
    paragraphs,
    reasons,
    parsed,
    comparisons,
  };
}
