import { classify, extractSize } from "@/lib/classify";
import { json, readJson, requireViewer } from "@/lib/guard";
import { insertGarment, listGarments } from "@/lib/store";
import { asNumber, asString } from "@/lib/text";
import type { Category, FitOverall, GarmentStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

function categoryOf(value: string, text: string): Category {
  if (value === "tops" || value === "bottoms" || value === "outer" || value === "shoes" || value === "unknown") {
    return value;
  }
  return classify(text);
}

export async function GET(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  return json({ garments: await listGarments() });
}

export async function POST(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json({ error: "Could not read that garment." }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Garment is required." }, 400);
  const row = body as Record<string, unknown>;
  const name = asString(row.name);
  if (!name) return json({ error: "Give the piece a name." }, 400);
  const brand = asString(row.brand);
  const text = `${brand} ${name} ${asString(row.size)}`;
  const category = categoryOf(asString(row.category), text);
  const fit = asString(row.fitOverall);
  const status: GarmentStatus = asString(row.status) === "considering" ? "considering" : "owned";
  const fitOverall: FitOverall =
    fit === "great" || fit === "good" || fit === "mixed" || fit === "poor" ? fit : "";
  const garment = await insertGarment({
    name,
    brand,
    category,
    size: asString(row.size) || extractSize(text, category),
    status,
    fitOverall,
    fitNotes: asString(row.fitNotes),
    chest: asNumber(row.chest),
    shoulder: asNumber(row.shoulder),
    sleeve: asNumber(row.sleeve),
    length: asNumber(row.length),
    waist: asNumber(row.waist),
    rise: asNumber(row.rise),
    inseam: asNumber(row.inseam),
    thigh: asNumber(row.thigh),
    sourceText: asString(row.sourceText),
  });
  return json({ garment }, 201);
}
