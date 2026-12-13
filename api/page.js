import { readFile } from "node:fs/promises";
import { renderPublic } from "../server/public-pages.mjs";

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, "https://healpak.org");
    if (url.pathname === "/api/page") {
      url.pathname = "/" + String(req.query.route || "").replace(/^\/+/, "");
    }
    url.searchParams.delete("route");
    const result = await renderPublic(url, process.env, () => readFile("dist/site.html", "utf8"));
    res.writeHead(result.status, result.headers);
    res.end(result.body);
  } catch (error) {
    console.error("Public page unavailable", error.message);
    res.writeHead(503, { "Retry-After": "60" });
    res.end("Temporarily unavailable. Please try again.");
  }
}
