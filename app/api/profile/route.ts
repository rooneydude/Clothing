import { json, readJson, requireViewer } from "@/lib/guard";
import { getProfile, listBrands, replaceBrands, saveProfile } from "@/lib/store";
import { asString, asStringList } from "@/lib/text";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json({ error: "Could not read that profile." }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Profile is required." }, 400);
  const row = body as Record<string, unknown>;
  const current = await getProfile();
  const profile: Profile = {
    ownerName: asString(row.ownerName) || current.ownerName,
    notes: typeof row.notes === "string" ? row.notes : current.notes,
    tops: row.tops === undefined ? current.tops : asStringList(row.tops),
    bottoms: row.bottoms === undefined ? current.bottoms : asStringList(row.bottoms),
    bottomsPreferred:
      row.bottomsPreferred === undefined ? current.bottomsPreferred : asString(row.bottomsPreferred),
    outerUk: row.outerUk === undefined ? current.outerUk : asString(row.outerUk),
    outerNotes: row.outerNotes === undefined ? current.outerNotes : asString(row.outerNotes),
    excludeShoes: typeof row.excludeShoes === "boolean" ? row.excludeShoes : current.excludeShoes,
    excludeRise: row.excludeRise === undefined ? current.excludeRise : asStringList(row.excludeRise),
  };
  const saved = await saveProfile(profile);
  let brands = await listBrands();
  if (Array.isArray(row.brands)) {
    const next = row.brands
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const brand = item as Record<string, unknown>;
        const name = asString(brand.name);
        if (!name) return null;
        return { name, aliases: asStringList(brand.aliases), sizeUp: brand.sizeUp === true };
      })
      .filter((item): item is { name: string; aliases: string[]; sizeUp: boolean } => item !== null);
    brands = await replaceBrands(next);
  }
  return json({ profile: saved, brands });
}
