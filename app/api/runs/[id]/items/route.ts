import { NextResponse } from "next/server";
import { getClient, yesterday } from "@/lib/apify";
import type { Reel } from "@/lib/csv";

type Ctx = { params: Promise<{ id: string }> };

/* eslint-disable @typescript-eslint/no-explicit-any */
function normalize(i: any): Reel | null {
  const url = i.url || (i.shortCode ? `https://www.instagram.com/reel/${i.shortCode}/` : "");
  if (!url) return null;
  const views = Number(i.videoPlayCount ?? i.videoViewCount ?? i.playCount ?? 0) || 0;
  return {
    username: i.ownerUsername || "",
    url,
    views,
    likes: Math.max(Number(i.likesCount) || 0, 0),
    comments: Number(i.commentsCount) || 0,
    timestamp: i.timestamp || "",
    caption: (i.caption || "").replace(/\s+/g, " ").slice(0, 300),
  };
}

export async function GET(_: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const client = getClient();
    const run = await client.run(id).get();
    if (!run) return NextResponse.json({ error: "Run not found" }, { status: 404 });
    const { items } = await client.dataset(run.defaultDatasetId).listItems({ limit: 5000 });
    const cutoff = Date.parse(`${yesterday()}T00:00:00`); // yesterday 00:00, server local time
    const seen = new Set<string>();
    const reels: Reel[] = [];
    for (const it of items) {
      const r = normalize(it);
      // Actor sometimes ignores onlyPostsNewerThan: enforce it ourselves.
      const t = r ? Date.parse(r.timestamp) : NaN;
      if (r && !Number.isNaN(t) && t >= cutoff && !seen.has(r.url)) {
        seen.add(r.url);
        reels.push(r);
      }
    }
    return NextResponse.json({ reels });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
