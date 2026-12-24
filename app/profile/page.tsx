"use client";

import { useEffect, useRef, useState } from "react";
import { Shell } from "../components/Shell";
import { api } from "@/lib/client";
import type { Brand, Profile } from "@/lib/types";

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dirty = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api<{ profile: Profile; brands: Brand[] }>("/api/state")
      .then((state) => {
        if (cancelled || dirty.current) return;
        setProfile(state.profile);
        setBrands(state.brands);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the profile.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save() {
    if (!profile) return;
    setError("");
    setMessage("");
    try {
      const saved = await api<{ profile: Profile; brands: Brand[] }>("/api/profile", {
        method: "PUT",
        body: JSON.stringify({ ...profile, brands }),
      });
      setProfile(saved.profile);
      setBrands(saved.brands);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the profile.");
    }
  }

  if (!profile) {
    return (
      <Shell>
        <section className="panel">{error ? <p className="error">{error}</p> : <p className="muted">Loading profile…</p>}</section>
      </Shell>
    );
  }

  return (
    <Shell>
      <section className="panel" onChangeCapture={() => { dirty.current = true; }}>
        <h1>Fit profile</h1>
        <p className="muted">Usual sizes and rules used when a new piece is checked.</p>
        <label htmlFor="owner">Name</label>
        <input id="owner" value={profile.ownerName} onChange={(event) => { dirty.current = true; setProfile({ ...profile, ownerName: event.target.value }); }} />
        <div className="row">
          <div>
            <label htmlFor="tops">Top sizes</label>
            <input
              id="tops"
              value={profile.tops.join(", ")}
              onChange={(event) => setProfile({ ...profile, tops: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })}
            />
          </div>
          <div>
            <label htmlFor="bottoms">Bottom sizes</label>
            <input
              id="bottoms"
              value={profile.bottoms.join(", ")}
              onChange={(event) => setProfile({ ...profile, bottoms: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })}
            />
          </div>
        </div>
        <div className="row">
          <div>
            <label htmlFor="preferred">Preferred bottoms</label>
            <input
              id="preferred"
              value={profile.bottomsPreferred}
              onChange={(event) => setProfile({ ...profile, bottomsPreferred: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="outer">Outer UK size</label>
            <input id="outer" value={profile.outerUk} onChange={(event) => setProfile({ ...profile, outerUk: event.target.value })} />
          </div>
        </div>
        <label htmlFor="outerNotes">Outer notes</label>
        <input id="outerNotes" value={profile.outerNotes} onChange={(event) => setProfile({ ...profile, outerNotes: event.target.value })} />
        <label htmlFor="rise">Ruled-out rise or length words</label>
        <input
          id="rise"
          value={profile.excludeRise.join(", ")}
          onChange={(event) => setProfile({ ...profile, excludeRise: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })}
        />
        <label>
          <input
            type="checkbox"
            checked={profile.excludeShoes}
            onChange={(event) => setProfile({ ...profile, excludeShoes: event.target.checked })}
            style={{ width: "auto", marginRight: 8 }}
          />
          Leave shoes out of fit checks
        </label>
        <label htmlFor="notes">Fit notes</label>
        <textarea id="notes" value={profile.notes} onChange={(event) => setProfile({ ...profile, notes: event.target.value })} />
        <button type="button" onClick={save}>Save profile</button>
        {message ? <p>{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </section>

      <section className="panel" onChangeCapture={() => { dirty.current = true; }}>
        <h2>Brands</h2>
        {brands.map((brand, index) => (
          <div className="row" key={brand.id || brand.name}>
            <div>
              <label>Brand</label>
              <input
                value={brand.name}
                onChange={(event) => {
                  const next = [...brands];
                  next[index] = { ...brand, name: event.target.value };
                  setBrands(next);
                }}
              />
            </div>
            <div>
              <label>Size up</label>
              <select
                value={brand.sizeUp ? "yes" : "no"}
                onChange={(event) => {
                  const next = [...brands];
                  next[index] = { ...brand, sizeUp: event.target.value === "yes" };
                  setBrands(next);
                }}
              >
                <option value="no">Usual size</option>
                <option value="yes">Size up</option>
              </select>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="secondary"
          onClick={() => setBrands([...brands, { id: 0, name: "", aliases: [], sizeUp: false }])}
        >
          Add brand
        </button>
        <button type="button" onClick={save}>Save brands</button>
      </section>
    </Shell>
  );
}
