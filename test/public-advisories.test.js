import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm, stat } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import express from "express";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("public API, CLI and stdio MCP expose the same bounded read-only advisory data", async t => {
  const dir = await mkdtemp(join(tmpdir(), "security-watch-readonly-"));
  const dbFile = join(dir, "test.sqlite");
  const systemsFile = join(dir, "systems.csv");
  process.env.SECURITY_WATCH_HOME = dir;
  process.env.DB_FILE = dbFile;
  process.env.SYSTEMS_FILE = systemsFile;
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(systemsFile, "TEST-PRIVATE-HOST");
  const { initDb, insertPost, listPosts } = await import("../src/db.js");
  const { publicAdvisoryRoutes } = await import("../src/public-advisory-routes.js");
  await initDb();
  const main = {
    id: "private-id", title: "가상 KISA 공지 Vite 100% 예시",
    link: "https://www.boho.or.kr/kr/bbs/view.do?bbsId=B0000133&nttId=10001&private=route-secret",
    publishedAt: "2026-12-17T00:00:00Z", content: "body-secret",
    matches: ["match-secret"], cves: ["cve-secret"]
  };
  insertPost(main);
  insertPost({ ...main, id: "not-kisa", title: "외부 링크 Vite", link: "https://example.com/kr/bbs/view.do?bbsId=B0000133&nttId=10002" });
  insertPost({ ...main, id: "not-board", title: "다른 게시판", link: "https://www.boho.or.kr/kr/bbs/view.do?bbsId=OTHER&nttId=10003" });

  const before = await Promise.all([readFile(dbFile), readFile(systemsFile)]);
  const times = await Promise.all([stat(dbFile), stat(systemsFile)]);
  const dbRows = listPosts();
  const app = express();
  app.use("/api/public-advisories", publicAdvisoryRoutes);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, "listening");
  const port = String(server.address().port);
  const base = `http://127.0.0.1:${port}/api/public-advisories`;
  const entry = { id: "10001", title: main.title, publishedAt: "2026-12-17",
    link: "https://www.boho.or.kr/kr/bbs/view.do?bbsId=B0000133&menuNo=205020&nttId=10001" };
  const childEnv = { ...process.env, SECURITY_WATCH_PORT: port };
  const cli = async (...args) => JSON.parse((await promisify(execFile)(process.execPath,
    [fileURLToPath(new URL("../scripts/advisories.mjs", import.meta.url)), ...args, "--json"], { env: childEnv })).stdout);
  const transport = new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL("../scripts/advisory-mcp.mjs", import.meta.url))],
    env: { SECURITY_WATCH_PORT: port }, stderr: "pipe"
  });
  const client = new Client({ name: "test-client", version: "1.0.0" });
  await client.connect(transport);
  t.after(() => client.close());
  assert.deepEqual((await client.listTools()).tools.map(tool => tool.name), ["search_advisories", "get_advisory"]);
  const search = { advisories: [entry] };
  const show = { advisory: entry };
  assert.deepEqual(await (await fetch(base)).json(), search);
  assert.deepEqual(await cli("search", "Vite", "--limit", "1"), search);
  assert.deepEqual(await cli("show", "10001"), show);
  assert.deepEqual((await client.callTool({ name: "search_advisories", arguments: { query: "Vite", limit: 1 } })).structuredContent, search);
  assert.deepEqual((await client.callTool({ name: "get_advisory", arguments: { id: "10001" } })).structuredContent, show);

  for (const keyword of ["body-secret", "match-secret", "cve-secret", "route-secret", "TEST-PRIVATE-HOST", "_", "public-id"]) {
    const resp = await fetch(`${base}?query=${encodeURIComponent(keyword)}`);
    assert.deepEqual(await resp.json(), { advisories: [] }, keyword);
  }
  assert.deepEqual(await (await fetch(`${base}?query=100%25`)).json(), search);
  for (const suffix of ["?limit=0", "?limit=51", "?limit=1&limit=2", "?status=done", `?query=${"x".repeat(161)}`, "/not-a-number"]) {
    assert.equal((await fetch(base + suffix)).status, 400);
  }
  assert.equal((await fetch(base + "/10002")).status, 404);
  assert.equal((await fetch(base, { headers: { Origin: "https://external.example" } })).status, 403);
  assert.equal((await fetch(base, { headers: { "X-Forwarded-For": "192.0.2.1" } })).status, 403);
  assert.equal((await fetch(base, { method: "POST" })).status, 404);
  assert.deepEqual(listPosts(), dbRows);
  assert.deepEqual(await Promise.all([readFile(dbFile), readFile(systemsFile)]), before);
  assert.deepEqual((await Promise.all([stat(dbFile), stat(systemsFile)])).map(s => s.mtimeMs), times.map(s => s.mtimeMs));
});
