import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { serveStored } from "@/lib/serve-file";
import { sharePhoto } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Public gallery photos: only the resized WebP variants and the JPEG share
// picture for link previews (<key>.og.jpg) are served here.
export async function GET(_req: Request, ctx: RouteContext<"/media/[...key]">) {
  const { key } = await ctx.params;
  const path = key.join("/");
  const m = path.match(/^(photos\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.[a-z]+)\.(w480\.webp|w1200\.webp|og\.jpg)$/);
  if (!m) return new Response("Not found", { status: 404 });
  const asset = await db.mediaAsset.findFirst({ where: { storageKey: m[1], kind: "PHOTO" }, select: { isHidden: true } });
  if (!asset) return new Response("Not found", { status: 404 });
  if (asset.isHidden && !(await getCurrentUser())) return new Response("Not found", { status: 404 });
  if (m[2] === "og.jpg") {
    // Hidden photos never get a share picture: only public pages link to one.
    if (asset.isHidden) return new Response("Not found", { status: 404 });
    const data = await sharePhoto(m[1]);
    if (!data) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(data.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }
  return serveStored(path, "image/webp", { immutable: !asset.isHidden });
}
