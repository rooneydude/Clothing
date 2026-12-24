import { json, requireViewer } from "@/lib/guard";
import { getProfile, listBrands, listChecks, listGarments } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const [profile, brands, garments, checks] = await Promise.all([
    getProfile(),
    listBrands(),
    listGarments(),
    listChecks(),
  ]);
  return json({
    profile,
    brands,
    garments,
    checks,
    viewer: identity.name || "Signed in",
    simulated: identity.simulated,
  });
}
