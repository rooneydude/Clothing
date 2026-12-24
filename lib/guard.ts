import { requireIdentity, type VerifiedIdentity } from "../cursor/identity";

export async function requireViewer(
  request: Request,
  options?: { allowPreview?: boolean },
): Promise<VerifiedIdentity | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (request.method !== "GET" && request.method !== "HEAD") {
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") {
      return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
    }
    if (identity.stage === "preview" && !options?.allowPreview) {
      return Response.json(
        { error: "Preview cannot change the wardrobe. Open the live app to save changes." },
        { status: 403 },
      );
    }
  }
  return identity;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 200_000) {
    throw new Error("That paste is too large.");
  }
  if (text.trim() === "") return {};
  return JSON.parse(text) as unknown;
}
