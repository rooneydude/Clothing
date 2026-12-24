import { sql } from "./db";
import { parseJsonList } from "./text";
import type { Brand, Category, FitOverall, Garment, GarmentInput, GarmentStatus, Profile } from "./types";
import { EMPTY_PROFILE } from "./types";

type ProfileRow = {
  owner_name: string;
  notes: string;
  tops: string;
  bottoms: string;
  bottoms_preferred: string;
  outer_uk: string;
  outer_notes: string;
  exclude_shoes: boolean;
  exclude_rise: string;
};

type BrandRow = {
  id: number;
  name: string;
  aliases: string;
  size_up: boolean;
};

type GarmentRow = {
  id: number;
  name: string;
  brand: string;
  category: string;
  size: string;
  status: string;
  fit_overall: string;
  fit_notes: string;
  chest: number | string | null;
  shoulder: number | string | null;
  sleeve: number | string | null;
  length: number | string | null;
  waist: number | string | null;
  rise: number | string | null;
  inseam: number | string | null;
  thigh: number | string | null;
  source_text: string;
};

function num(value: number | string | null): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function asCategory(value: string): Category {
  if (value === "tops" || value === "bottoms" || value === "outer" || value === "shoes") return value;
  return "unknown";
}

function asFit(value: string): FitOverall {
  if (value === "great" || value === "good" || value === "mixed" || value === "poor") return value;
  return "";
}

function asStatus(value: string): GarmentStatus {
  return value === "considering" ? "considering" : "owned";
}

function mapGarment(row: GarmentRow): Garment {
  return {
    id: Number(row.id),
    name: row.name,
    brand: row.brand,
    category: asCategory(row.category),
    size: row.size,
    status: asStatus(row.status),
    fitOverall: asFit(row.fit_overall),
    fitNotes: row.fit_notes,
    chest: num(row.chest),
    shoulder: num(row.shoulder),
    sleeve: num(row.sleeve),
    length: num(row.length),
    waist: num(row.waist),
    rise: num(row.rise),
    inseam: num(row.inseam),
    thigh: num(row.thigh),
    sourceText: row.source_text,
  };
}

export async function getProfile(): Promise<Profile> {
  const rows = await sql<ProfileRow>("select * from profile where id = 1");
  const row = rows[0];
  if (!row) return EMPTY_PROFILE;
  return {
    ownerName: row.owner_name,
    notes: row.notes,
    tops: parseJsonList(row.tops),
    bottoms: parseJsonList(row.bottoms),
    bottomsPreferred: row.bottoms_preferred,
    outerUk: row.outer_uk,
    outerNotes: row.outer_notes,
    excludeShoes: Boolean(row.exclude_shoes),
    excludeRise: parseJsonList(row.exclude_rise),
  };
}

export async function saveProfile(profile: Profile): Promise<Profile> {
  await sql(
    `update profile set
      owner_name = $1,
      notes = $2,
      tops = $3,
      bottoms = $4,
      bottoms_preferred = $5,
      outer_uk = $6,
      outer_notes = $7,
      exclude_shoes = $8,
      exclude_rise = $9,
      updated_at = now()
    where id = 1`,
    [
      profile.ownerName,
      profile.notes,
      JSON.stringify(profile.tops),
      JSON.stringify(profile.bottoms),
      profile.bottomsPreferred,
      profile.outerUk,
      profile.outerNotes,
      profile.excludeShoes,
      JSON.stringify(profile.excludeRise),
    ],
  );
  return getProfile();
}

export async function listBrands(): Promise<Brand[]> {
  const rows = await sql<BrandRow>("select id, name, aliases, size_up from brands order by name");
  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    aliases: parseJsonList(row.aliases),
    sizeUp: Boolean(row.size_up),
  }));
}

export async function replaceBrands(
  brands: { name: string; aliases: string[]; sizeUp: boolean }[],
): Promise<Brand[]> {
  await sql("delete from brands");
  for (const brand of brands) {
    await sql("insert into brands (name, aliases, size_up) values ($1, $2, $3)", [
      brand.name,
      JSON.stringify(brand.aliases),
      brand.sizeUp,
    ]);
  }
  return listBrands();
}

export async function upsertBrand(brand: {
  name: string;
  aliases: string[];
  sizeUp: boolean;
}): Promise<void> {
  const existing = await sql<{ id: number }>("select id from brands where lower(name) = lower($1)", [
    brand.name,
  ]);
  if (existing[0]) {
    await sql("update brands set aliases = $1, size_up = $2 where id = $3", [
      JSON.stringify(brand.aliases),
      brand.sizeUp,
      existing[0].id,
    ]);
    return;
  }
  await sql("insert into brands (name, aliases, size_up) values ($1, $2, $3)", [
    brand.name,
    JSON.stringify(brand.aliases),
    brand.sizeUp,
  ]);
}

export async function listGarments(): Promise<Garment[]> {
  const rows = await sql<GarmentRow>("select * from garments order by updated_at desc, id desc");
  return rows.map(mapGarment);
}

export async function getGarment(id: number): Promise<Garment | null> {
  const rows = await sql<GarmentRow>("select * from garments where id = $1", [id]);
  return rows[0] ? mapGarment(rows[0]) : null;
}

export async function insertGarment(input: GarmentInput): Promise<Garment> {
  const rows = await sql<GarmentRow>(
    `insert into garments (
      name, brand, category, size, status, fit_overall, fit_notes,
      chest, shoulder, sleeve, length, waist, rise, inseam, thigh, source_text
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    returning *`,
    [
      input.name,
      input.brand ?? "",
      input.category ?? "unknown",
      input.size ?? "",
      input.status ?? "owned",
      input.fitOverall ?? "",
      input.fitNotes ?? "",
      input.chest ?? null,
      input.shoulder ?? null,
      input.sleeve ?? null,
      input.length ?? null,
      input.waist ?? null,
      input.rise ?? null,
      input.inseam ?? null,
      input.thigh ?? null,
      input.sourceText ?? "",
    ],
  );
  return mapGarment(rows[0]);
}

export async function updateGarment(id: number, input: GarmentInput): Promise<Garment | null> {
  const current = await getGarment(id);
  if (!current) return null;
  const next = { ...current, ...input, name: input.name || current.name };
  const rows = await sql<GarmentRow>(
    `update garments set
      name = $1, brand = $2, category = $3, size = $4, status = $5,
      fit_overall = $6, fit_notes = $7, chest = $8, shoulder = $9, sleeve = $10,
      length = $11, waist = $12, rise = $13, inseam = $14, thigh = $15,
      source_text = $16, updated_at = now()
    where id = $17
    returning *`,
    [
      next.name,
      next.brand,
      next.category,
      next.size,
      next.status,
      next.fitOverall,
      next.fitNotes,
      next.chest,
      next.shoulder,
      next.sleeve,
      next.length,
      next.waist,
      next.rise,
      next.inseam,
      next.thigh,
      next.sourceText,
      id,
    ],
  );
  return rows[0] ? mapGarment(rows[0]) : null;
}

export async function deleteGarment(id: number): Promise<boolean> {
  const rows = await sql<{ id: number }>("delete from garments where id = $1 returning id", [id]);
  return rows.length > 0;
}

export async function saveCheck(query: string, resultJson: string): Promise<void> {
  await sql("insert into fit_checks (query_text, result_json) values ($1, $2)", [query, resultJson]);
}

export async function listChecks(): Promise<{ id: number; query: string; result: unknown; createdAt: string }[]> {
  const rows = await sql<{ id: number; query_text: string; result_json: string; created_at: string | Date }>(
    "select id, query_text, result_json, created_at from fit_checks order by id desc limit 12",
  );
  return rows.map((row) => ({
    id: Number(row.id),
    query: row.query_text,
    result: JSON.parse(row.result_json) as unknown,
    createdAt: String(row.created_at),
  }));
}
