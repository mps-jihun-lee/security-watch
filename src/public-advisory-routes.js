import { Router } from "express";
import { readPublicAdvisories } from "./db.js";
import { SearchInput, ShowInput } from "./public-advisories.js";

export const publicAdvisoryRoutes = Router();
const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const localHosts = new Set(["127.0.0.1", "[::1]", "localhost"]);

publicAdvisoryRoutes.use((req, res, next) => {
  if (!loopback.has(req.socket.remoteAddress) || !localHosts.has(req.hostname) ||
      req.headers.origin || req.headers["sec-fetch-site"] || req.headers.forwarded || req.headers["x-forwarded-for"]) {
    return res.status(403).json({ error: "로컬 CLI·MCP에서만 사용할 수 있습니다." });
  }
  res.set("Cache-Control", "no-store");
  next();
});
publicAdvisoryRoutes.get("/", (req, res) => {
  const { query, limit, ...rest } = req.query;
  const input = SearchInput.safeParse({
    ...rest, query, limit: typeof limit === "string" && /^\d{1,2}$/.test(limit) ? Number(limit) : limit
  });
  if (!input.success) return res.status(400).json({ error: "검색어(160자·8단어 이내) 또는 개수(1~50)를 확인하세요." });
  return res.json({ advisories: readPublicAdvisories(input.data) });
});
publicAdvisoryRoutes.get("/:id", (req, res) => {
  const input = ShowInput.safeParse({ id: req.params.id });
  if (!input.success || Object.keys(req.query).length) {
    return res.status(400).json({ error: "공개 게시글 번호를 확인하세요." });
  }
  const [advisory] = readPublicAdvisories(input.data);
  if (!advisory) return res.status(404).json({ error: "공개 공지를 찾을 수 없습니다." });
  return res.json({ advisory });
});
