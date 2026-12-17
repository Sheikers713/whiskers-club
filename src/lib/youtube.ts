/**
 * Video id from any usual YouTube link (watch, youtu.be, shorts, live, embed)
 * or a bare 11-character id. Null for anything else, so a wrong link shows
 * no player instead of a broken one.
 */
export function youtubeId(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  if (/^[\w-]{11}$/.test(raw)) return raw;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, first, second] = url.pathname.split("/");
    if (first === "watch") id = url.searchParams.get("v");
    else if (["shorts", "live", "embed", "v"].includes(first ?? "")) id = second ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Privacy-friendly embed address: no YouTube cookies until the visitor presses play. */
export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
}
