const RESERVED = new Set([
  "p", "reel", "reels", "explore", "stories", "tv", "accounts", "direct", "tags", "about",
]);

/** Turn a username / @username / profile URL into a canonical profile URL, or null. */
export function normalizeProfile(raw: string): string | null {
  let s = raw.trim().replace(/^["']|["']$/g, "");
  if (!s) return null;
  let user: string | null = null;
  if (/instagram\.com/i.test(s)) {
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
      const first = u.pathname.split("/").filter(Boolean)[0];
      if (first && !RESERVED.has(first.toLowerCase())) user = first;
    } catch {
      return null;
    }
  } else {
    s = s.replace(/^@/, "");
    if (/^[A-Za-z0-9._]{1,30}$/.test(s)) user = s;
  }
  if (!user || !/^[A-Za-z0-9._]{1,30}$/.test(user)) return null;
  return `https://www.instagram.com/${user.toLowerCase()}/`;
}

/** Parse free text (commas / spaces / newlines) into unique profile URLs. */
export function parseProfiles(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(/[\s,;]+/)
        .map(normalizeProfile)
        .filter((x): x is string => !!x)
    )
  );
}
