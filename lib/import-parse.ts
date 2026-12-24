import { classify, extractSize, matchBrand } from "./classify";
import { asNumber, asString, asStringList, normalizeKey } from "./text";
import type { Brand, Category, FitOverall, GarmentInput, Profile } from "./types";


export type ImportPlan = {
  profile?: Partial<Profile> & { brands?: { name: string; aliases: string[]; sizeUp: boolean }[] };
  garments: GarmentInput[];
  warnings: string[];
};

const CATEGORIES = new Set(["tops", "bottoms", "outer", "shoes", "unknown"]);
const FITS = new Set(["", "great", "good", "mixed", "poor"]);

function categoryOf(value: string, fallbackText: string): Category {
  const key = value.trim().toLowerCase();
  if (CATEGORIES.has(key)) return key as Category;
  return classify(`${value} ${fallbackText}`);
}

function fitOf(value: string): FitOverall {
  const key = value.trim().toLowerCase();
  return FITS.has(key) ? (key as FitOverall) : "";
}

function garmentFromObject(value: Record<string, unknown>, brands: Brand[]): GarmentInput | null {
  const name = asString(value.name) || asString(value.title) || asString(value.item);
  const notes = asString(value.fitNotes) || asString(value.fit) || asString(value.notes);
  const source = asString(value.sourceText) || name;
  if (!name && !source) return null;
  const text = [asString(value.brand), name, asString(value.size), notes].filter(Boolean).join(" ");
  const brand = asString(value.brand) || matchBrand(text, brands)?.name || "";
  const category = categoryOf(asString(value.category), text);
  const size = asString(value.size) || extractSize(text, category);
  return {
    name: name || source.slice(0, 140),
    brand,
    category,
    size,
    status: asString(value.status) === "considering" ? "considering" : "owned",
    fitOverall: fitOf(asString(value.fitOverall) || asString(value.fitRating)),
    fitNotes: notes,
    chest: asNumber(value.chest),
    shoulder: asNumber(value.shoulder),
    sleeve: asNumber(value.sleeve),
    length: asNumber(value.length),
    waist: asNumber(value.waist),
    rise: asNumber(value.rise),
    inseam: asNumber(value.inseam),
    thigh: asNumber(value.thigh),
    sourceText: source,
  };
}

function profileFromObject(value: Record<string, unknown>): ImportPlan["profile"] {
  const fit = value.fit && typeof value.fit === "object" ? (value.fit as Record<string, unknown>) : {};
  const outer = fit.outer && typeof fit.outer === "object" ? (fit.outer as Record<string, unknown>) : {};
  const exclude =
    value.exclude && typeof value.exclude === "object" ? (value.exclude as Record<string, unknown>) : {};
  const brands = Array.isArray(value.brands)
    ? value.brands
        .map((item) => {
          if (!item || typeof item !== "object") return null;
          const row = item as Record<string, unknown>;
          const name = asString(row.name);
          if (!name) return null;
          return {
            name,
            aliases: asStringList(row.aliases),
            sizeUp: row.sizeUp === true,
          };
        })
        .filter((item): item is { name: string; aliases: string[]; sizeUp: boolean } => item !== null)
    : undefined;

  const profile: NonNullable<ImportPlan["profile"]> = {};
  const ownerName = asString(value.owner) || asString(value.ownerName);
  if (ownerName) profile.ownerName = ownerName;
  const notes = asString(value.notes);
  if (notes) profile.notes = notes;
  const tops = asStringList(fit.tops ?? value.tops);
  if (tops.length) profile.tops = tops;
  const bottoms = asStringList(fit.bottoms ?? value.bottoms);
  if (bottoms.length) profile.bottoms = bottoms;
  const preferred = asString(fit.bottomsPreferred) || asString(value.bottomsPreferred);
  if (preferred) profile.bottomsPreferred = preferred;
  const outerUk = asString(outer.uk) || asString(value.outerUk);
  if (outerUk) profile.outerUk = outerUk;
  const outerNotes = asString(outer.notes) || asString(value.outerNotes);
  if (outerNotes) profile.outerNotes = outerNotes;
  if (typeof exclude.shoes === "boolean") profile.excludeShoes = exclude.shoes;
  const rise = asStringList(exclude.rise ?? value.excludeRise);
  if (rise.length) profile.excludeRise = rise;
  if (brands) profile.brands = brands;
  return Object.keys(profile).length ? profile : undefined;
}

function parseCsv(text: string, brands: Brand[]): GarmentInput[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((header) => normalizeKey(header).replace(/ /g, ""));
  if (!headers.includes("name") && !headers.includes("item")) return [];
  const garments: GarmentInput[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line);
    const row: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? "";
    });
    if (!row.name && row.item) row.name = row.item;
    if (!row.fitnotes && row.fit) row.fitNotes = row.fit;
    if (row.fitnotes) row.fitNotes = row.fitnotes;
    if (row.fitoverall) row.fitOverall = row.fitoverall;
    const garment = garmentFromObject(row, brands);
    if (garment) garments.push(garment);
  }
  return garments;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseLines(text: string, brands: Brand[]): GarmentInput[] {
  const garments: GarmentInput[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split("|").map((part) => part.trim()).filter(Boolean);
    const sizeLike = /^(xxs|xs|s|m|l|xl|xxl|small|medium|large|\d{2}|uk\s*\d{2})$/i;
    let name = line;
    let brand = "";
    let size = "";
    let fitNotes = "";
    let fitOverall: FitOverall = "";
    if (parts.length >= 2 && sizeLike.test(parts[1])) {
      name = parts[0];
      size = parts[1];
      fitOverall = fitOf(parts[2] ?? "");
      fitNotes = parts.slice(fitOverall ? 3 : 2).join(" | ");
    } else if (parts.length >= 3) {
      brand = parts[0];
      name = parts[1];
      size = parts[2];
      fitNotes = parts.slice(3).join(" | ");
      fitOverall = fitOf(parts[3] ?? "");
    } else if (parts.length === 2) {
      name = parts[0];
      fitNotes = parts[1];
    }
    const body = [brand, name, size, fitNotes, line].filter(Boolean).join(" ");
    brand = brand || matchBrand(body, brands)?.name || "";
    const category = classify(body);
    size = size || extractSize(body, category);
    const fitMatch = `${fitNotes} ${line}`.match(/\b(great|good|mixed|poor)\b/i);
    garments.push({
      name: name.slice(0, 140),
      brand,
      category,
      size,
      fitNotes,
      fitOverall: fitOverall || (fitMatch ? fitOf(fitMatch[1]) : ""),
      status: "owned",
      sourceText: line,
    });
  }
  return garments;
}

export function parseImport(text: string, brands: Brand[]): ImportPlan {
  const trimmed = text.trim();
  const warnings: string[] = [];
  if (!trimmed) return { garments: [], warnings: ["Nothing to import."] };

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        const garments = parsed
          .map((item) =>
            item && typeof item === "object"
              ? garmentFromObject(item as Record<string, unknown>, brands)
              : typeof item === "string"
                ? parseLines(item, brands)[0]
                : null,
          )
          .filter((item): item is GarmentInput => Boolean(item));
        return { garments, warnings };
      }
      if (parsed && typeof parsed === "object") {
        const obj = parsed as Record<string, unknown>;
        const profile = profileFromObject(obj);
        const nested = Array.isArray(obj.garments) ? obj.garments : Array.isArray(obj.clothes) ? obj.clothes : [];
        const garments = nested
          .map((item) =>
            item && typeof item === "object" ? garmentFromObject(item as Record<string, unknown>, brands) : null,
          )
          .filter((item): item is GarmentInput => Boolean(item));
        if (!profile && garments.length === 0) {
          const single = garmentFromObject(obj, brands);
          return { garments: single ? [single] : [], warnings };
        }
        return { profile, garments, warnings };
      }
    } catch {
      warnings.push("That looked like JSON but did not parse. Trying line import instead.");
    }
  }

  const csv = parseCsv(trimmed, brands);
  if (csv.length) return { garments: csv, warnings };

  const garments = parseLines(trimmed, brands);
  if (!garments.length) warnings.push("No garments found in that paste.");
  return { garments, warnings };
}
