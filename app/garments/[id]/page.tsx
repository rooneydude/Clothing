"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Shell } from "../../components/Shell";
import { api } from "@/lib/client";
import type { Garment } from "@/lib/types";

export default function GarmentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [garment, setGarment] = useState<Garment | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const dirty = useRef(false);

  useEffect(() => {
    let cancelled = false;
    dirty.current = false;
    api<{ garment: Garment }>(`/api/garments/${params.id}`)
      .then((data) => {
        if (!cancelled && !dirty.current) setGarment(data.garment);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load that piece.");
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  function edit(next: Garment) {
    dirty.current = true;
    setMessage("");
    setGarment(next);
  }

  async function save() {
    if (!garment) return;
    setError("");
    try {
      const data = await api<{ garment: Garment }>(`/api/garments/${garment.id}`, {
        method: "PATCH",
        body: JSON.stringify(garment),
      });
      setGarment(data.garment);
      setMessage("Fit notes saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function remove() {
    if (!garment) return;
    await api(`/api/garments/${garment.id}`, { method: "DELETE" });
    router.push("/");
  }

  if (!garment) {
    return (
      <Shell>
        <section className="panel">{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</section>
      </Shell>
    );
  }

  return (
    <Shell>
      <section className="panel">
        <h1>{garment.name}</h1>
        <label htmlFor="name">Name</label>
        <input id="name" value={garment.name} onChange={(event) => edit({ ...garment, name: event.target.value })} />
        <div className="row">
          <div>
            <label htmlFor="brand">Brand</label>
            <input id="brand" value={garment.brand} onChange={(event) => edit({ ...garment, brand: event.target.value })} />
          </div>
          <div>
            <label htmlFor="size">Size</label>
            <input id="size" value={garment.size} onChange={(event) => edit({ ...garment, size: event.target.value })} />
          </div>
        </div>
        <div className="row">
          <div>
            <label htmlFor="category">Category</label>
            <select
              id="category"
              value={garment.category}
              onChange={(event) => edit({ ...garment, category: event.target.value as Garment["category"] })}
            >
              <option value="tops">Tops</option>
              <option value="bottoms">Bottoms</option>
              <option value="outer">Outerwear</option>
              <option value="shoes">Shoes</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>
          <div>
            <label htmlFor="fit">Overall fit</label>
            <select
              id="fit"
              value={garment.fitOverall}
              onChange={(event) => edit({ ...garment, fitOverall: event.target.value as Garment["fitOverall"] })}
            >
              <option value="">Not rated</option>
              <option value="great">Great</option>
              <option value="good">Good</option>
              <option value="mixed">Mixed</option>
              <option value="poor">Poor</option>
            </select>
          </div>
        </div>
        <label htmlFor="status">Status</label>
        <select
          id="status"
          value={garment.status}
          onChange={(event) => edit({ ...garment, status: event.target.value as Garment["status"] })}
        >
          <option value="owned">Owned</option>
          <option value="considering">Considering</option>
        </select>
        <label htmlFor="notes">How it fits</label>
        <textarea
          id="notes"
          value={garment.fitNotes}
          onChange={(event) => edit({ ...garment, fitNotes: event.target.value })}
          placeholder="Chest is easy, sleeves a touch long, length is right."
        />
        <div className="row">
          {(
            [
              ["chest", "Chest"],
              ["shoulder", "Shoulder"],
              ["sleeve", "Sleeve"],
              ["length", "Length"],
              ["waist", "Waist"],
              ["rise", "Rise"],
              ["inseam", "Inseam"],
              ["thigh", "Thigh"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label htmlFor={key}>{label}</label>
              <input
                id={key}
                value={garment[key] ?? ""}
                onChange={(event) =>
                  edit({
                    ...garment,
                    [key]: event.target.value === "" ? null : Number(event.target.value),
                  })
                }
              />
            </div>
          ))}
        </div>
        <button type="button" onClick={save}>Save fit</button>
        <button type="button" className="secondary" onClick={remove} style={{ marginLeft: 8 }}>
          Remove
        </button>
        {message ? <p>{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </section>
    </Shell>
  );
}
