import { parseArgs } from "node:util";
import { searchAdvisories, getAdvisory } from "../src/advisory-client.js";

const usage = `사용법:
  node scripts/advisories.mjs search [검색어] [--limit 1~50] [--json]
  node scripts/advisories.mjs show <게시글 번호> [--json]`;

try {
  const { values, positionals: [command, ...args] } = parseArgs({
    options: { json: { type: "boolean" }, limit: { type: "string" }, help: { type: "boolean" } },
    allowPositionals: true
  });
  if (values.help) {
    console.log(usage);
  } else {
    let result;
    if (command === "search") {
      if (values.limit !== undefined && !/^\d{1,2}$/.test(values.limit)) throw new Error("--limit는 1~50 사이 숫자여야 합니다.");
      result = await searchAdvisories({ query: args.join(" "), limit: values.limit === undefined ? undefined : Number(values.limit) });
    } else if (command === "show" && args.length === 1 && values.limit === undefined) {
      result = await getAdvisory({ id: args[0] });
    } else {
      throw new Error(usage);
    }

    if (values.json) console.log(JSON.stringify(result));
    else {
      const records = result.advisories ?? [result.advisory];
      if (!records.length) console.log("공개 공지가 없습니다.");
      for (const row of records) console.log(`${row.id}  ${row.publishedAt ?? "날짜 없음"}  ${row.title}\n  ${row.link}`);
    }
  }
} catch (error) {
  console.error(error.name === "ZodError" ? "입력값을 확인하세요.\n" + usage : error.message);
  process.exitCode = 1;
}
