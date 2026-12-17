import { get, Agent } from "node:http";
import { SearchInput, ShowInput, SearchOutput, ShowOutput } from "./public-advisories.js";

async function read(path, schema) {
  const port = process.env.SECURITY_WATCH_PORT ?? "3080";
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error("SECURITY_WATCH_PORT는 1~65535 사이의 포트여야 합니다.");
  }
  // Use an explicit agent, fixed loopback destination and no redirects or proxy env.
  const agent = new Agent();
  try {
    return await new Promise((resolve, reject) => {
      const req = get({ agent, hostname: "127.0.0.1", port, path, signal: AbortSignal.timeout(5000) }, res => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(res.statusCode === 404 && path.includes("/api/public-advisories/") &&
            /^application\/json\b/i.test(res.headers["content-type"] || "")
            ? "공개 공지를 찾을 수 없습니다." : `공개 공지 조회 실패 (HTTP ${res.statusCode})`));
          return;
        }
        if (!/^application\/json\b/i.test(res.headers["content-type"] || "")) {
          res.destroy();
          reject(new Error("Security Watch 공지 응답 형식이 다릅니다."));
          return;
        }
        const chunks = [];
        let size = 0;
        res.on("data", chunk => {
          size += chunk.length;
          if (size > 128 * 1024) {
            res.destroy();
            reject(new Error("공지 응답이 허용 크기를 초과했습니다."));
          } else chunks.push(chunk);
        });
        res.on("error", () => reject(new Error("공지 응답을 읽지 못했습니다.")));
        res.on("end", () => {
          try { resolve(schema.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")))); }
          catch { reject(new Error("Security Watch 공지 응답 형식이 다릅니다.")); }
        });
      });
      req.on("error", () => reject(new Error("로컬 Security Watch에 연결하지 못했습니다. 실행 여부와 포트를 확인하세요.")));
    });
  } finally {
    agent.destroy();
  }
}

export function searchAdvisories(input = {}) {
  const { query, limit } = SearchInput.parse(input);
  const params = new URLSearchParams();
  if (query) params.set("query", query);
  if (limit !== undefined) params.set("limit", String(limit));
  return read(`/api/public-advisories?${params}`, SearchOutput);
}
export function getAdvisory(input) {
  const { id } = ShowInput.parse(input);
  return read(`/api/public-advisories/${id}`, ShowOutput);
}
