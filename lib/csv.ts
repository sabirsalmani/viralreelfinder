import Papa from "papaparse";

export type Reel = {
  username: string;
  url: string;
  views: number;
  likes: number;
  comments: number;
  timestamp: string;
  caption: string;
};

export function reelsToCsv(reels: Reel[]): string {
  return Papa.unparse(
    reels.map((r) => ({
      username: r.username,
      reel_url: r.url,
      views: r.views,
      likes: r.likes,
      comments: r.comments,
      posted_at: r.timestamp,
      caption: r.caption,
    }))
  );
}

export function downloadCsv(reels: Reel[]) {
  const blob = new Blob([reelsToCsv(reels)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `viral-reels-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
