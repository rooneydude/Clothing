"use client";

import { useState } from "react";
import { Shell } from "../components/Shell";
import { api } from "@/lib/client";

export default function ImportPage() {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onImport() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ imported: number; profileUpdated: boolean; warnings: string[] }>("/api/import", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      const bits = [];
      if (result.profileUpdated) bits.push("fit profile updated");
      bits.push(`${result.imported} piece${result.imported === 1 ? "" : "s"} added`);
      if (result.warnings.length) bits.push(result.warnings.join(" "));
      setMessage(bits.join(". ") + ".");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <section className="panel">
        <h1>Import</h1>
        <p className="muted">
          Paste a fit profile, a list of clothes, CSV, or one piece per line. After import, open each piece and describe the fit.
        </p>
        <label htmlFor="paste">Clothes or profile</label>
        <textarea
          id="paste"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={"Sunspel t-shirt | M | good | chest easy, sleeves fine\nDrake's oxford shirt, medium, collar sits well"}
        />
        <button type="button" onClick={onImport} disabled={busy || !text.trim()}>
          {busy ? "Importing…" : "Import"}
        </button>
        {message ? <p>{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </section>
      <section className="panel">
        <h2>What works</h2>
        <ul>
          <li>A fit-profile JSON with tops, bottoms, outer size, brands, and rise rules.</li>
          <li>A JSON list of pieces with name, brand, size, and fit notes.</li>
          <li>CSV with a header row: name, brand, category, size, fitNotes.</li>
          <li>Plain lines, including “Brand | name | size | how it fits”.</li>
        </ul>
      </section>
    </Shell>
  );
}
