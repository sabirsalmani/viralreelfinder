"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import { parseProfiles } from "@/lib/profiles";
import { downloadCsv, type Reel } from "@/lib/csv";

const PRESETS = [10_000, 50_000, 100_000, 1_000_000];
const fmt = (n: number) => n.toLocaleString("en-US");

export default function Home() {
  const [text, setText] = useState("");
  const [profiles, setProfiles] = useState<string[]>([]);
  const [minViews, setMinViews] = useState(10000);
  const [limit, setLimit] = useState(30);
  const [runId, setRunId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const running = !!runId;

  const addProfiles = (list: string[]) =>
    setProfiles((p) => Array.from(new Set([...p, ...list])));

  const addFromText = () => {
    addProfiles(parseProfiles(text));
    setText("");
  };

  const onCsv = (file: File) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      complete: (res) => {
        const cells = res.data.flat().map(String);
        const found = parseProfiles(cells.join("\n"));
        if (!found.length) setError("No Instagram usernames/links found in CSV");
        else setError("");
        addProfiles(found);
      },
    });
  };

  const start = async () => {
    const all = Array.from(new Set([...profiles, ...parseProfiles(text)]));
    if (!all.length) return setError("Add at least one username or profile link");
    setProfiles(all);
    setText("");
    setError("");
    setReels(null);
    setStatus("STARTING");
    setElapsed(0);
    const r = await fetch("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profiles: all, resultsLimit: limit }),
    });
    const j = await r.json();
    if (!r.ok) {
      setStatus("");
      return setError(j.error || "Failed to start");
    }
    setRunId(j.runId);
  };

  const cancel = async () => {
    if (runId) await fetch(`/api/runs/${runId}`, { method: "DELETE" });
  };

  useEffect(() => {
    if (!runId) return;
    const t0 = Date.now();
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    let stopped = false;
    const poll = async () => {
      try {
        const r = await fetch(`/api/runs/${runId}`);
        const j = await r.json();
        if (stopped) return;
        if (!r.ok) throw new Error(j.error);
        setStatus(j.status);
        if (j.status === "SUCCEEDED") {
          const ir = await fetch(`/api/runs/${runId}/items`);
          const ij = await ir.json();
          if (!ir.ok) throw new Error(ij.error);
          setReels(ij.reels);
          setRunId(null);
        } else if (["FAILED", "ABORTED", "TIMED-OUT"].includes(j.status)) {
          setError(`Run ${j.status.toLowerCase()}${j.statusMessage ? ": " + j.statusMessage : ""}`);
          setRunId(null);
        }
      } catch (e) {
        setError((e as Error).message);
        setRunId(null);
      }
    };
    poll();
    timer.current = setInterval(poll, 5000);
    return () => {
      stopped = true;
      clearInterval(tick);
      if (timer.current) clearInterval(timer.current);
    };
  }, [runId]);

  const filtered = useMemo(
    () => (reels ?? []).filter((r) => r.views >= minViews).sort((a, b) => b.views - a.views),
    [reels, minViews]
  );

  return (
    <main className="wrap">
      <h1>Viral Reel Finder</h1>
      <p className="sub">Find Instagram reels posted since yesterday that crossed your views threshold.</p>

      <section className="card">
        <label>Usernames or profile links (comma, space or newline separated)</label>
        <textarea
          value={text}
          placeholder={"humansofny\nhttps://www.instagram.com/sillycorns.media/"}
          onChange={(e) => setText(e.target.value)}
          onBlur={addFromText}
        />
        {profiles.length > 0 && (
          <div className="chips">
            {profiles.map((p) => (
              <span className="chip" key={p}>
                @{p.split("/")[3]}
                <button onClick={() => setProfiles(profiles.filter((x) => x !== p))}>×</button>
              </span>
            ))}
          </div>
        )}
        <div className="row">
          <div>
            <label>Upload CSV (usernames or links)</label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => e.target.files?.[0] && onCsv(e.target.files[0])}
            />
          </div>
          <div>
            <label>Minimum views</label>
            <input type="number" min={0} value={minViews} onChange={(e) => setMinViews(Number(e.target.value) || 0)} />
            <div className="presets">
              {PRESETS.map((p) => (
                <button key={p} onClick={() => setMinViews(p)}>
                  {p >= 1_000_000 ? p / 1_000_000 + "M" : p / 1000 + "K"}
                </button>
              ))}
            </div>
          </div>
          <button className="btn" disabled={running} onClick={start}>
            Find Viral Reels
          </button>
        </div>
        <details>
          <summary>Advanced</summary>
          <div className="row">
            <div>
              <label>Reels to fetch per profile</label>
              <input type="number" min={1} max={200} value={limit} onChange={(e) => setLimit(Number(e.target.value) || 30)} />
            </div>
          </div>
        </details>
        {error && <div className="err">{error}</div>}
      </section>

      {running && (
        <section className="card status">
          <span>
            ⏳ Scraping… <b>{status}</b> · {elapsed}s
          </span>
          <button className="btn sec" onClick={cancel}>Cancel</button>
        </section>
      )}

      {reels && (
        <section className="card">
          <div className="head">
            <span>
              <b>{filtered.length}</b> of {reels.length} reels have ≥ {fmt(minViews)} views
            </span>
            <button className="btn" disabled={!filtered.length} onClick={() => downloadCsv(filtered)}>
              Download CSV
            </button>
          </div>
          {filtered.length ? (
            <table>
              <thead>
                <tr><th>Profile</th><th>Reel</th><th>Views</th><th>Likes</th><th>Comments</th><th>Posted</th></tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.url}>
                    <td>@{r.username}</td>
                    <td><a href={r.url} target="_blank" rel="noreferrer">Open ↗</a></td>
                    <td className="num">{fmt(r.views)}</td>
                    <td className="num">{fmt(r.likes)}</td>
                    <td className="num">{fmt(r.comments)}</td>
                    <td>{r.timestamp ? new Date(r.timestamp).toLocaleString() : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="sub">No reels meet the minimum views. Try lowering it.</p>
          )}
        </section>
      )}
    </main>
  );
}
