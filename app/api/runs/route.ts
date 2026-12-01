import { NextResponse } from "next/server";
import { ACTOR_ID, buildInput, getClient } from "@/lib/apify";
import { parseProfiles } from "@/lib/profiles";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const urls = parseProfiles((body.profiles as string[] | undefined)?.join("\n") ?? "");
    if (!urls.length) return NextResponse.json({ error: "No valid profiles" }, { status: 400 });
    const limit = Math.min(Math.max(Number(body.resultsLimit) || 30, 1), 200);
    const run = await getClient().actor(ACTOR_ID).start(buildInput(urls, limit));
    return NextResponse.json({ runId: run.id, datasetId: run.defaultDatasetId });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
