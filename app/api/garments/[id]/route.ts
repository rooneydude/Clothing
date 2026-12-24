import { json, readJson, requireViewer } from "@/lib/guard";
import { deleteGarment, getGarment, updateGarment } from "@/lib/store";
import { asNumber, asString } from "@/lib/text";
import type { Category, FitOverall, GarmentInput, GarmentStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

function parseId(id: string): number | null {
  const value = Number(id);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const id = parseId((await context.params).id);
  if (!id) return json({ error: "Unknown garment." }, 404);
  const garment = await getGarment(id);
  if (!garment) return json({ error: "Unknown garment." }, 404);
  return json({ garment });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const id = parseId((await context.params).id);
  if (!id) return json({ error: "Unknown garment." }, 404);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json({ error: "Could not read that garment." }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Garment is required." }, 400);
  const row = body as Record<string, unknown>;
  const input: GarmentInput = { name: asString(row.name) };
  if (typeof row.brand === "string") input.brand = row.brand.trim();
  const category = asString(row.category);
  if (category === "tops" || category === "bottoms" || category === "outer" || category === "shoes" || category === "unknown") {
    input.category = category as Category;
  }
  if (typeof row.size === "string") input.size = row.size.trim();
  const status = asString(row.status);
  if (status === "owned" || status === "considering") input.status = status as GarmentStatus;
  const fit = asString(row.fitOverall);
  if (fit === "" || fit === "great" || fit === "good" || fit === "mixed" || fit === "poor") {
    input.fitOverall = fit as FitOverall;
  }
  if (typeof row.fitNotes === "string") input.fitNotes = row.fitNotes;
  for (const key of ["chest", "shoulder", "sleeve", "length", "waist", "rise", "inseam", "thigh"] as const) {
    if (key in row) input[key] = asNumber(row[key]);
  }
  const garment = await updateGarment(id, input);
  if (!garment) return json({ error: "Unknown garment." }, 404);
  return json({ garment });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const id = parseId((await context.params).id);
  if (!id) return json({ error: "Unknown garment." }, 404);
  const deleted = await deleteGarment(id);
  if (!deleted) return json({ error: "Unknown garment." }, 404);
  return json({ ok: true });
}
