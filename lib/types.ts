export type Category = "tops" | "bottoms" | "outer" | "shoes" | "unknown";

export type FitOverall = "" | "great" | "good" | "mixed" | "poor";

export type GarmentStatus = "owned" | "considering";

export type Profile = {
  ownerName: string;
  notes: string;
  tops: string[];
  bottoms: string[];
  bottomsPreferred: string;
  outerUk: string;
  outerNotes: string;
  excludeShoes: boolean;
  excludeRise: string[];
};

export type Brand = {
  id: number;
  name: string;
  aliases: string[];
  sizeUp: boolean;
};

export type Garment = {
  id: number;
  name: string;
  brand: string;
  category: Category;
  size: string;
  status: GarmentStatus;
  fitOverall: FitOverall;
  fitNotes: string;
  chest: number | null;
  shoulder: number | null;
  sleeve: number | null;
  length: number | null;
  waist: number | null;
  rise: number | null;
  inseam: number | null;
  thigh: number | null;
  sourceText: string;
};

export type GarmentInput = {
  name: string;
  brand?: string;
  category?: Category;
  size?: string;
  status?: GarmentStatus;
  fitOverall?: FitOverall;
  fitNotes?: string;
  chest?: number | null;
  shoulder?: number | null;
  sleeve?: number | null;
  length?: number | null;
  waist?: number | null;
  rise?: number | null;
  inseam?: number | null;
  thigh?: number | null;
  sourceText?: string;
};

export type ParsedPiece = {
  text: string;
  name: string;
  brand: string;
  category: Category;
  size: string;
  sizeUp: boolean;
  excludedTerms: string[];
  shoes: boolean;
};

export type FitVerdict = "likely" | "mixed" | "unlikely" | "unknown";

export type FitReport = {
  verdict: FitVerdict;
  headline: string;
  paragraphs: string[];
  reasons: string[];
  parsed: ParsedPiece;
  comparisons: { id: number; name: string; note: string }[];
};

export const EMPTY_PROFILE: Profile = {
  ownerName: "",
  notes: "",
  tops: [],
  bottoms: [],
  bottomsPreferred: "",
  outerUk: "",
  outerNotes: "",
  excludeShoes: false,
  excludeRise: [],
};
