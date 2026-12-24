import { parseImport } from "@/lib/import-parse";
import { json, readJson, requireViewer } from "@/lib/guard";
import {
  getProfile,
  insertGarment,
  listBrands,
  saveProfile,
  upsertBrand,
} from "@/lib/store";
import { asString } from "@/lib/text";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  let body: unknown;
  try {
    body = await readJson(request);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not read that import." }, 400);
  }
  const text = body && typeof body === "object" ? asString((body as Record<string, unknown>).text) : "";
  if (!text) return json({ error: "Paste clothes, a CSV, or a fit profile." }, 400);

  const brands = await listBrands();
  const plan = parseImport(text, brands);
  const current = await getProfile();
  let profile = current;
  if (plan.profile) {
    profile = await saveProfile({
      ownerName: plan.profile.ownerName ?? current.ownerName,
      notes: plan.profile.notes ?? current.notes,
      tops: plan.profile.tops ?? current.tops,
      bottoms: plan.profile.bottoms ?? current.bottoms,
      bottomsPreferred: plan.profile.bottomsPreferred ?? current.bottomsPreferred,
      outerUk: plan.profile.outerUk ?? current.outerUk,
      outerNotes: plan.profile.outerNotes ?? current.outerNotes,
      excludeShoes: plan.profile.excludeShoes ?? current.excludeShoes,
      excludeRise: plan.profile.excludeRise ?? current.excludeRise,
    });
    if (plan.profile.brands) {
      for (const brand of plan.profile.brands) await upsertBrand(brand);
    }
  }

  const saved = [];
  for (const garment of plan.garments.slice(0, 200)) {
    saved.push(await insertGarment(garment));
  }

  return json({
    profile,
    brands: await listBrands(),
    imported: saved.length,
    garments: saved,
    warnings: plan.warnings,
    profileUpdated: Boolean(plan.profile),
  });
}
