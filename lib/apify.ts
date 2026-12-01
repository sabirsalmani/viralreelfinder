import { ApifyClient } from "apify-client";

export const ACTOR_ID = "shu8hvrXbJbY3Eb9W";

export function getClient() {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error("APIFY_TOKEN is not set in .env.local");
  return new ApifyClient({ token });
}

/** Yesterday's date as YYYY-MM-DD (server local time). */
export function yesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function buildInput(urls: string[], resultsLimit: number) {
  return {
    addParentData: false,
    directUrls: urls,
    onlyPostsNewerThan: yesterday(),
    resultsLimit,
    resultsType: "reels",
    searchLimit: 10,
    searchType: "hashtag",
  };
}
