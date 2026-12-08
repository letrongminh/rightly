#!/usr/bin/env node
// Kiểm offline cho phong bì L0: che PII trước khi ghi, giữ mã/link, lược đồ, id xác định.
//
// Dùng: node scripts/test-envelope.mjs     (không gọi mạng, không đọc data/, dùng fixture trong file)
//
// Fixture bám đúng hình dạng hai provider thật: quảng cáo Meta (adArchiveID 16 chữ số, SĐT + email
// trong nội dung) và job VietnamWorks (jobId số, email liên hệ, link tin). Mỗi dòng ✓/✗; có ✗ thì exit 1.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { maskPayload, envelopes } from "./lib/apify.mjs";
import { validate, stableStringify } from "./lib/pipeline.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const sha256 = s => crypto.createHash("sha256").update(String(s)).digest("hex");
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, "schemas/raw_envelope.schema.json"), "utf8"));

// Một quảng cáo Meta như actor trả về, có SĐT, email, mã quảng cáo 16 chữ số và link
const AD = {
  adArchiveID: "1234567890123456",
  adArchiveId: "1234567890123456",
  pageID: "987654321098765",
  pageName: "Công ty Phần mềm ABC",
  url: "https://www.facebook.com/ads/library/?id=1234567890123456",
  snapshot: {
    title: "Tuyển đại lý phần mềm quản lý bán hàng",
    body: { text: "Liên hệ 0987.654.321 hoặc sales@abc.vn để nhận báo giá. Hotline 090-123-4567." },
    link_url: "https://abc.vn/landing?utm=facebook",
  },
  isActive: true,
};

// Một job VietnamWorks như API trả về: jobId là số, email liên hệ nằm trong mô tả
const JOB = {
  jobId: 1234567,
  jobTitle: "Sales Executive",
  companyName: "Công ty TNHH Phần mềm XYZ",
  jobUrl: "https://www.vietnamworks.com/sales-executive-1234567-jv",
  jobDescription: "<p>Gửi CV về hr@xyz.com.vn hoặc gọi 0912 345 678 trước ngày 30/12/2026.</p>",
  contactEmail: "hr@xyz.com.vn",
};

const RUN = "run-kiem-tra";
const FETCHED = "2026-12-01T08:00:00.000Z";
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(\+?84|0)(?:[\s.\-]?\d){8,10}/;
const hasPII = s => EMAIL_RE.test(String(s)) || PHONE_RE.test(String(s));

let fails = 0;
const check = (label, ok, detail = "") => {
  if (ok) console.log(`✓ ${label}`);
  else { fails++; console.log(`✗ ${label}${detail ? ` · ${detail}` : ""}`); }
};

// ---------- 1. Che PII trên từng bản ghi thô ----------

const adClean = maskPayload(AD);
const adText = adClean.snapshot.body.text;
check("SĐT trong nội dung quảng cáo đã che", !hasPII(adText) && adText.includes("[SĐT đã che]"), adText);
check("Email trong nội dung quảng cáo đã che", !EMAIL_RE.test(adText) && adText.includes("[email đã che]"), adText);
check("Mã quảng cáo 16 chữ số giữ nguyên", adClean.adArchiveID === "1234567890123456" && adClean.adArchiveId === "1234567890123456", String(adClean.adArchiveID));
check("pageID giữ nguyên", adClean.pageID === "987654321098765", String(adClean.pageID));
check("Link quảng cáo giữ nguyên", adClean.url === AD.url && adClean.snapshot.link_url === AD.snapshot.link_url);

const jobClean = maskPayload(JOB);
check("jobId giữ nguyên", jobClean.jobId === 1234567, String(jobClean.jobId));
check("Link tin tuyển dụng giữ nguyên", jobClean.jobUrl === JOB.jobUrl, jobClean.jobUrl);
check("Email liên hệ trong job đã che", jobClean.contactEmail === "[email đã che]", jobClean.contactEmail);
check("SĐT + email trong mô tả job đã che", !hasPII(jobClean.jobDescription), jobClean.jobDescription);

// ---------- 2. Phong bì: lược đồ, công thức, tính xác định ----------

const adEnvs = envelopes("ads", RUN, [AD], { request: { keywords: ["phần mềm CRM"] }, fetchedAt: FETCHED });
const jobEnvs = envelopes("vnw", RUN, [JOB], { request: { queries: ["sales"] }, fetchedAt: FETCHED });
const all = [...adEnvs, ...jobEnvs];

check("Dựng đúng số phong bì", adEnvs.length === 1 && jobEnvs.length === 1, `${adEnvs.length}/${jobEnvs.length}`);

const envErrs = all.flatMap((env, i) => validate(schema, env).map(e => `#${i} ${e}`));
check("Phong bì khớp schemas/raw_envelope.schema.json", envErrs.length === 0, envErrs.slice(0, 3).join(" · "));

const ad = adEnvs[0];
const expectedId = `env-ads-${sha256(`ads|${RUN}|1234567890123456|0`).slice(0, 12)}`;
check("envelope_id đúng công thức toEnvelopes", ad.envelope_id === expectedId, `${ad.envelope_id} ≠ ${expectedId}`);
check("payload_hash = sha256(JSON khoá sắp xếp của payload)", ad.payload_hash === sha256(stableStringify(ad.payload)));
check("expires_at = fetched_at + 30 ngày", ad.expires_at === new Date(new Date(FETCHED).getTime() + 30 * 864e5).toISOString(), ad.expires_at);
check("provider lấy từ bản khai nguồn", ad.provider.kind === "apify_actor" && ad.provider.ref === "apify/facebook-ads-scraper@0.0.416" && ad.provider.run_id === RUN, JSON.stringify(ad.provider));

const adAgain = envelopes("ads", RUN, [AD], { request: { keywords: ["phần mềm CRM"] }, fetchedAt: FETCHED })[0];
check("envelope_id xác định qua hai lần gọi", ad.envelope_id === adAgain.envelope_id, `${ad.envelope_id} ≠ ${adAgain.envelope_id}`);
check("payload_hash xác định qua hai lần gọi", ad.payload_hash === adAgain.payload_hash, `${ad.payload_hash} ≠ ${adAgain.payload_hash}`);

const jobAgain = envelopes("vnw", RUN, [JOB], { request: { queries: ["sales"] }, fetchedAt: FETCHED })[0];
check("envelope_id của job xác định qua hai lần gọi", jobEnvs[0].envelope_id === jobAgain.envelope_id, `${jobEnvs[0].envelope_id} ≠ ${jobAgain.envelope_id}`);

const underscoreEnv = envelopes("aws_ml", RUN, [{ id: "post-1", title: "x" }], { request: {}, fetchedAt: FETCHED })[0];
check("Mã nguồn có gạch dưới (aws_ml) vẫn ra envelope_id hợp lệ", /^env-[a-z0-9]+-[0-9a-f]{12}$/.test(underscoreEnv?.envelope_id ?? ""), underscoreEnv?.envelope_id);

// ---------- 3. Phong bì cũng không còn PII, kể cả khi đầu vào chưa che ----------

const envText = JSON.stringify(all);
check("Không còn SĐT/email trong toàn bộ phong bì", !hasPII(envText));
check("Phong bì giữ mã quảng cáo", ad.payload.adArchiveID === "1234567890123456" && ad.payload.url === AD.url);

// ---------- Kết luận ----------

// Lỗi đã gặp 01/12/2026: raw.map(maskPayload) truyền chỉ số vào tham số depth → từ phần tử thứ 13 không che gì.
// Kiểm cả mảng dài, theo đúng cách các script fetch gọi.
{
  const many = Array.from({ length: 20 }, (_, i) => ({ id: String(1000 + i), text: `Gọi 0987.654.321 hoặc mail a${i}@b.vn` }));
  const masked = many.map((x) => maskPayload(x));
  check("Mảng 20 phần tử: phần tử cuối vẫn được che", !/0987|@b\.vn/.test(masked[19].text), masked[19].text);
  for (const f of ["tender-fetch.mjs", "vnw-fetch.mjs", "x-apify-fetch.mjs"]) {
    const src = fs.readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
    check(`${f} không gọi .map(maskPayload) trực tiếp`, !/\.map\(maskPayload\)/.test(src));
  }
}

if (fails) { console.log(`\n✗ ${fails} kiểm tra hỏng`); process.exit(1); }
console.log("\n✓ Tất cả kiểm tra phong bì đều đạt");
