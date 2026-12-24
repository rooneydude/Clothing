import { describeFit } from "@/lib/fit";
import { json, readJson, requireViewer } from "@/lib/guard";
import { getProfile, listBrands, listGarments, saveCheck } from "@/lib/store";
import { asString } from "@/lib/text";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await requireViewer(request, { allowPreview: true });
  if (identity instanceof Response) return identity;
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json({ error: "Could not read that piece." }, 400);
  }
  const text = body && typeof body === "object" ? asString((body as Record<string, unknown>).text) : "";
  if (!text) return json({ error: "Describe the piece, including size if you know it." }, 400);
  if (text.length > 2000) return json({ error: "Keep the description under 2,000 characters." }, 400);

  const [profile, brands, garments] = await Promise.all([getProfile(), listBrands(), listGarments()]);
  const report = describeFit(text, profile, brands, garments);
  if (identity.stage !== "preview") {
    await saveCheck(text, JSON.stringify(report));
  }
  return json({ report });
}
