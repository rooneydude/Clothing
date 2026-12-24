"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "./components/Shell";
import { api } from "@/lib/client";
import type { Garment, Profile } from "@/lib/types";

type State = {
  profile: Profile;
  garments: Garment[];
  simulated: boolean;
};

export default function WardrobePage() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api<State>("/api/state")
      .then(setState)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load the wardrobe."));
  }, []);

  const garments = (state?.garments ?? []).filter((item) => filter === "all" || item.category === filter || item.status === filter);

  return (
    <Shell>
      <section className="panel">
        <h1>Wardrobe</h1>
        <p className="muted">
          Save the clothes you have and how they actually fit. Fit checks compare a new piece with these notes and your usual sizes.
        </p>
        {state?.simulated ? (
          <p className="muted">Local preview is using a simulated viewer, not a real sign-in.</p>
        ) : null}
        {state ? (
          <div className="chips">
            <span className="chip">Tops {state.profile.tops.join(", ") || "unset"}</span>
            <span className="chip">Bottoms {state.profile.bottomsPreferred || state.profile.bottoms.join(", ") || "unset"}</span>
            <span className="chip">Outer {state.profile.outerUk ? `UK ${state.profile.outerUk}` : "unset"}</span>
            <span className="chip">{state.garments.filter((item) => item.status === "owned").length} owned</span>
          </div>
        ) : null}
      </section>

      <section className="panel">
        <div className="row">
          <div>
            <label htmlFor="filter">Show</label>
            <select id="filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">Everything</option>
              <option value="owned">Owned</option>
              <option value="considering">Considering</option>
              <option value="tops">Tops</option>
              <option value="bottoms">Bottoms</option>
              <option value="outer">Outerwear</option>
            </select>
          </div>
          <div>
            <label>&nbsp;</label>
            <Link className="button" href="/import" style={{ display: "inline-block", textDecoration: "none" }}>
              Import clothes
            </Link>
          </div>
        </div>
        {error ? <p className="error">{error}</p> : null}
        {!state && !error ? <p className="muted">Loading wardrobe…</p> : null}
        {state && garments.length === 0 ? (
          <p className="muted">No pieces yet. Import what you own, then add fit notes on each one.</p>
        ) : null}
        <div className="grid" style={{ marginTop: 16 }}>
          {garments.map((item) => (
            <Link className="card" key={item.id} href={`/garments/${item.id}`}>
              <strong>{item.name}</strong>
              <div className="muted">
                {[item.brand, item.size, item.category, item.status].filter(Boolean).join(" · ")}
              </div>
              <p>{item.fitNotes || (item.fitOverall ? `Fit: ${item.fitOverall}` : "No fit note yet.")}</p>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  );
}
