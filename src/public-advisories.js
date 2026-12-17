import { z } from "zod";

export const AdvisoryId = z.string().regex(/^\d{1,20}$/);
export const SearchInput = z.strictObject({
  query: z.string().trim().max(160).refine(s => s.split(/\s+/u).length <= 8).optional(),
  limit: z.number().int().min(1).max(50).optional()
});
export const ShowInput = z.strictObject({ id: AdvisoryId });

const Advisory = z.strictObject({
  id: AdvisoryId,
  title: z.string().max(300),
  publishedAt: z.iso.date().nullable(),
  link: z.string().refine(link => /^https:\/\/www\.boho\.or\.kr\/kr\/bbs\/view\.do\?bbsId=B0000133&menuNo=205020&nttId=\d{1,20}$/.test(link))
});
export const SearchOutput = z.strictObject({ advisories: z.array(Advisory).max(50) });
export const ShowOutput = z.strictObject({ advisory: Advisory });

export function publicAdvisoryId(value) {
  try {
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol) || u.port || u.username || u.password ||
        !["boho.or.kr", "www.boho.or.kr"].includes(u.hostname) || u.pathname !== "/kr/bbs/view.do" ||
        u.searchParams.getAll("bbsId").length !== 1 || u.searchParams.get("bbsId") !== "B0000133" ||
        u.searchParams.getAll("nttId").length !== 1) return null;
    const id = AdvisoryId.safeParse(u.searchParams.get("nttId"));
    return id.success ? id.data : null;
  } catch {
    return null;
  }
}

export function publicTitle(value) {
  return String(value ?? "").normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/gu, " ").trim().slice(0, 300);
}

export function publicAdvisory(row) {
  const date = new Date(row.published_at || NaN);
  const day = Number.isFinite(date.getTime()) ? date.toISOString().split("T")[0] : null;
  return {
    id: row.public_id,
    title: row.public_title,
    publishedAt: z.iso.date().safeParse(day).success ? day : null,
    link: `https://www.boho.or.kr/kr/bbs/view.do?bbsId=B0000133&menuNo=205020&nttId=${row.public_id}`
  };
}
