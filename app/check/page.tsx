"use client";

import { useEffect, useState } from "react";
import { Shell } from "../components/Shell";
import { api } from "@/lib/client";
import type { FitReport } from "@/lib/types";

type CheckRow = { id: number; query: string; result: FitReport };

export default function CheckPage() {
  const [text, setText] = useState("");
  const [report, setReport] = useState<FitReport | null>(null);
  const [history, setHistory] = useState<CheckRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ checks: CheckRow[] }>("/api/state")
      .then((state) => setHistory(state.checks))
      .catch(() => undefined);
  }, []);

  async function onCheck() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ report: FitReport }>("/api/check", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setReport(result.report);
      setHistory((rows) => [{ id: Date.now(), query: text, result: result.report }, ...rows].slice(0, 12));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check that piece.");
    } finally {
      setBusy(false);
    }
  }

  async function saveConsidering() {
    if (!report) return;
    setBusy(true);
    try {
      await api("/api/garments", {
        method: "POST",
        body: JSON.stringify({
          name: report.parsed.name,
          brand: report.parsed.brand,
          category: report.parsed.category,
          size: report.parsed.size,
          status: "considering",
          fitNotes: report.headline,
          sourceText: text,
        }),
      });
      setError("");
      setReport({ ...report, paragraphs: [...report.paragraphs, "Saved to the wardrobe as a piece you are considering."] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that piece.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <section className="panel">
        <h1>Check fit</h1>
        <p className="muted">
          Describe a piece you want. Include brand and size when you have them. The read uses your usual sizes, brand size-up rules, and fit notes from clothes you already own.
        </p>
        <label htmlFor="piece">New piece</label>
        <textarea
          id="piece"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="RRL western shirt, medium, slim fit"
        />
        <button type="button" onClick={onCheck} disabled={busy || !text.trim()}>
          {busy ? "Checking…" : "Describe the fit"}
        </button>
        {error ? <p className="error">{error}</p> : null}
      </section>

      {report ? (
        <section className="panel">
          <span className={`verdict ${report.verdict}`}>{report.headline}</span>
          <h2>{report.parsed.name}</h2>
          {report.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {report.comparisons.length ? (
            <ul>
              {report.comparisons.map((item) => (
                <li key={`${item.id}-${item.note}`}>{item.note}</li>
              ))}
            </ul>
          ) : null}
          <button type="button" className="secondary" onClick={saveConsidering} disabled={busy}>
            Save as considering
          </button>
        </section>
      ) : null}

      {history.length ? (
        <section className="panel">
          <h2>Recent checks</h2>
          {history.map((row) => (
            <p key={row.id}>
              <strong>{row.result?.headline ?? "Checked"}.</strong> {row.query}
            </p>
          ))}
        </section>
      ) : null}
    </Shell>
  );
}
