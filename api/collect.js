import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";

export default async function collect(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!["https://natedemoss.github.io", "https://www.nilabs.dev", "https://nilabs.dev"].includes(req.headers.origin)) return res.status(403).end();
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
  if (req.method !== "POST") return res.status(405).end();
  if (!req.headers["content-type"]?.startsWith("text/plain") ||
      typeof req.body !== "string" || !/^(visit|view|download)\/(home|pricing|product)$/.test(req.body))
    return res.status(400).end();
  if (/bot\b|crawler|spider|headless/i.test(req.headers["user-agent"] || "")) return res.status(204).end();

  // Reverse the day index so the latest entries are first in lexicographic lists.
  const day = 999999 - Math.floor(Date.now() / 86400000);
  await put("n8/" + day + "/" + req.body + "/" + randomUUID(), "1", { access: "private" });
  res.status(204).end();
}
