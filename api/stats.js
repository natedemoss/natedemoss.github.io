import { list } from "@vercel/blob";
import { createHash, timingSafeEqual } from "node:crypto";

export default async function stats(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") return res.status(405).end();
  const expected = process.env.N8_DASHBOARD_HASH;
  const auth = req.headers.authorization || "";
  const digest = createHash("sha256").update(auth.slice(7)).digest();
  if (!/^[a-f0-9]{64}$/.test(expected) || !auth.startsWith("Bearer ") ||
      !timingSafeEqual(digest, Buffer.from(expected, "hex"))) return res.status(401).end();

  const today = Math.floor(Date.now() / 86400000);
  const rows = Array.from({length:30}, (_,i) => ({
    date: new Date((today-i)*86400000).toISOString().slice(0,10),
    visits:0, views:0, downloads:0
  }));
  let cursor;
  do {
    const result = await list({prefix:"n8/", cursor, limit:1000});
    for (const {pathname} of result.blobs) {
      const [,reverse,event] = pathname.split("/");
      const i = today - (999999 - Number(reverse));
      if (i >= rows.length) return res.json(rows);
      const row = rows[i];
      if (!row) continue;
      if (event === "visit") row.visits++;
      if (event === "view" || event === "visit") row.views++;
      if (event === "download") row.downloads++;
    }
    cursor = result.hasMore && result.cursor;
  } while (cursor);
  res.json(rows);
}
