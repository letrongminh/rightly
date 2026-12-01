#!/usr/bin/env node
// [ĐÃ THAY] Dùng scripts/feed-build.mjs (sự kiện có kiểu + mẫu, kien-truc/04). File này giữ để đối chiếu, không chạy nữa: nó ghi đè RIGHTLY_EXT bằng văn viết tay.
// Đưa bản ghi đã chọn của một nguồn vào khối RIGHTLY_EXT trong prototype/rightly.html (mỗi nguồn một khoá).
//
// Dùng:
//   node scripts/ext-import.mjs <nguồn> data/<nguồn>/curated-<runId>.json
//   nguồn: tender | vnw | reddit | g2 | ads
//
// File curated là bước "trích trường ngữ nghĩa" (prd/06 §4) do người làm: chọn bản ghi theo external_id và viết phần RIGHTLY nói.
// Phần dữ kiện (link, ngày, tên tổ chức, câu gốc, số liệu) lấy nguyên từ bản ghi chuẩn của lần chạy, không gõ tay.
//   Tin:     { "ids": ["..."], "entity": "slug", "name": "Tên hiển thị", "lane": "invest|product|event", "what": "...", "pain": "...", "rel": {"kind","text"} }
//   Chủ đề:  { "topic": "slug", "name": "...", "pain": "...", "quotes": [{"id": "...", "text": "Dịch tiếng Việt", "needType": "seeking|complaint|pricing|comparison"}], "mentions": [{"entity","name","sentiment"}] }

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const [src, curatedPath] = process.argv.slice(2);
if (!src || !curatedPath) { console.error("Dùng: node scripts/ext-import.mjs <nguồn> <file curated>"); process.exit(1); }
const runId = fs.readFileSync(path.join(ROOT, `data/${src}/latest.txt`), "utf8").trim();
const norm = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${src}/normalized-${runId}.json`), "utf8"));
const log = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${src}/run-${runId}.json`), "utf8"));
const cur = JSON.parse(fs.readFileSync(path.resolve(curatedPath), "utf8"));
const byId = Object.fromEntries(norm.map(r => [r.external_id, r]));
const SNAP = new Date(2026, 10, 30);          // ngày chụp của bản demo (TODAY trong prototype)
const vnDate = s => { const d = new Date(s); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const ageDays = s => Math.max(0, Math.floor((SNAP - new Date(s)) / 864e5));
const COLORS = ["#0F766E", "#1D4ED8", "#7C3AED", "#B45309", "#BE123C", "#0369A1", "#4D7C0F"];
const cut = (t, n = 300) => (t.length > n ? t.slice(0, n - 1) + "…" : t);   // trần câu trích ≤ 300 ký tự (prd/04 §5 #4)
const money = u => u == null ? "—" : `$${String(u).replace(".", ",")}`;

// Cấu hình từng nguồn: mục trong D.sources, bản khai cho trang quản trị, cách dựng thẻ từ bản ghi
const CFG = {
  tender: {
    source: { id: "tender", name: "Báo Đấu thầu (thông báo mời thầu)", lane: "invest", tier: "Trang tìm kiếm công khai · chạy thử", cost: "$0", family: "commercial", credibility: 0.9 },
    get spec() { return { id: "s-tender", name: "Thông báo mời thầu phần mềm, AI, chuyển đổi số", lane: "Đầu tư", family: "commercial", connector: "list_detail", tier: "green",   // dữ liệu công bố theo Luật Đấu thầu (prd/04 §3: như muasamcong)
      schedule: "Chưa chạy theo lịch (chạy thử tay)", capDay: 0, capMonth: 0, dedupe: "external_id = mã TBMT (IB…) + phiên bản",
      params: [["Trang", "thongtindauthau.com.vn/TimKiemThongBaoMoiThau (Báo Đấu thầu, cơ quan của Bộ Tài chính)"], ["Tìm theo", "Tên gói thầu"], ["Từ khoá", log.input.queries.join(" | ")], ["Giãn cách", `${log.input.delay_ms / 1000} giây giữa hai truy vấn`], ["Kết quả mỗi truy vấn", "Trang đầu (15 dòng, mới nhất trước)"]],
      legal: { terms: "Thông báo mời thầu là dữ liệu công bố theo Luật Đấu thầu (cùng nội dung với muasamcong, tầng Xanh theo prd/04 §3); robots.txt không chặn trang tìm kiếm. Căn cứ này cần người duyệt pháp lý ký trước khi chạy theo lịch", purpose: "Phát hiện cơ quan, doanh nghiệp đang mở thầu mua phần mềm, dịch vụ AI, chuyển đổi số: tín hiệu cho khách bán vào khu vực công", pii: "Không (tên cơ quan, tên gói thầu)", abroad: "Không" },
      backups: "Đường 2: muasamcong.mof.gov.vn (nguồn gốc). Ô tìm kiếm ở đó bắt buộc reCAPTCHA nên không tự động; chỉ dùng để người tra mã IB. Đường 3: đăng ký nhận tin của Báo Đấu thầu.",
      notesExtra: "Trang tìm kiếm không có link riêng từng thông báo: mỗi tin kèm mã TBMT (IB…) và mã thông tin để tra lại." }; },
    card(rs, c) {
      const r = rs[0];
      return { date: r.date, outlet: "Báo Đấu thầu",
        badges: [["", `Đăng báo ${vnDate(r.date)}`], ["", r.notify_no || r.info_code]],
        links: rs.map(x => ({ label: `Báo Đấu thầu · tra mã ${x.notify_no || x.info_code}`, url: x.url })),
        desc: `Bên mời thầu: ${r.buyer}. Gói thầu: “${r.package}”${r.project ? `. Dự án: “${r.project}”` : ""}. ${r.issue ? r.issue + ", " : ""}mã thông báo ${r.notify_no}${r.notify_ver ? "-" + r.notify_ver : ""}, mã thông tin ${r.info_code}. ${r.verify}.`,
        quote: { label: "Thông báo gốc", text: `${r.buyer} · ${r.package}`, foot: `${r.issue || "Báo Đấu thầu"} · ${r.notify_no || r.info_code}`, linkLabel: `Mở trang tra cứu, gõ mã ${r.notify_no || r.info_code}` } };
    },
  },
  vnw: {
    oppSrc: "VietnamWorks", oppPlatform: "job", oppRisk: "Tin tuyển dụng công khai. Liên hệ công ty qua kênh chính thức, không nhắn ứng viên hay nhân viên tuyển dụng. Chưa xác minh người phụ trách.",
    source: { id: "vnw", name: "VietnamWorks (tin tuyển dụng)", lane: "invest", tier: "API công khai của trang · chạy thử", cost: "$0", family: "commercial", credibility: 0.85 },
    get spec() { return { id: "s-vnw", name: "Công ty phần mềm, SaaS tuyển sales, BD, growth trên VietnamWorks", lane: "Đầu tư", family: "commercial", connector: "http_json", tier: "grey",   // trang tuyển dụng là ví dụ tầng Xám (prd/04 §3)
      schedule: "Chưa chạy theo lịch (chạy thử tay)", capDay: 0, capMonth: 0, dedupe: "external_id = jobId",
      params: [["Endpoint", "ms.vietnamworks.com/job-search/v1.0/search (API trang web tự gọi, không đăng nhập)"], ["Ngành", `${log.input.industry.name} (id ${log.input.industry.id})`], ["Từ khoá", log.input.queries.join(" | ")], ["Nhóm chức năng giữ lại", "Sales, Marketing"], ["Tuổi tin tối đa", `${log.input.max_age_days} ngày`]],
      legal: { terms: "Tin tuyển dụng công khai; robots.txt chỉ chặn hồ sơ, nộp đơn, đăng nhập", purpose: "Phát hiện công ty phần mềm, SaaS đang mở rộng đội bán: tín hiệu họ cần thêm khách", pii: "Không giữ tên người liên hệ; che SĐT, email trong mô tả", abroad: "Không" },
      backups: "Đường 2: CareerViet (đang dùng). ITviec trả 403, TopCV và Glints chặn trình duyệt tự động: không dùng nếu không có thoả thuận.",
      notesExtra: "" }; },
    card(rs, c) {
      const r = rs[0], latest = rs.map(x => x.updated || x.date).sort().pop(), exp = rs.map(x => x.expires).filter(Boolean).sort()[0];
      return { date: latest, outlet: "VietnamWorks",
        badges: [["", `Cập nhật ${vnDate(latest)}`], ["", rs.length > 1 ? `${rs.length} vị trí bán hàng, growth` : exp ? `Hạn ${vnDate(exp)}` : r.function.split(" › ").pop()]],
        links: rs.map(x => ({ label: `VietnamWorks · ${x.title}`, url: x.url })),
        hiring: [...new Set(rs.map(x => x.function.split(" › ").pop()))].join(", ") + (r.city.length ? " · " + r.city.join(", ") : ""),
        desc: r.company_profile ? `Công ty tự giới thiệu trên VietnamWorks: “${r.company_profile.slice(0, 260)}${r.company_profile.length > 260 ? "…" : ""}”` : "—",
        quote: { label: "Mô tả công việc gốc", text: cut(r.description), foot: `${r.company} · ${r.title}` } };
    },
  },
  g2: {
    vn: ["maybe", "Đánh giá từ người dùng ngoài Việt Nam."],
    feed: false,   // link dựng theo mẫu URL, chưa mở kiểm được → không lên feed (điều #2); chỉ dùng nghiên cứu định vị nội bộ
    source: { id: "g2", name: "G2 (đánh giá phần mềm)", lane: "product", tier: "Apify actor · chạy thử", cost: "$0,001/đánh giá", family: "conversation", credibility: 0.6 },
    get spec() { return { id: "s-g2", name: "G2: đánh giá 1–3 sao của công cụ tìm khách, dữ liệu lead", lane: "Sản phẩm", family: "conversation", connector: "apify_actor", tier: "grey",
      schedule: "Chưa chạy theo lịch (chạy thử tay)", capDay: 0.1, capMonth: 2, dedupe: "external_id = reviewId",
      params: [["Actor", "azzouzana/g2-scraper (LIMITED_PERMISSIONS, không có trường đăng nhập)"], ["Bản build ghim", log.build], ["Sản phẩm", log.input.products.join(" | ")], ["Lọc sao", `≤ ${log.input.maxStars} sao`], ["Trong", `${log.input.lookbackDays} ngày`], ["Số đánh giá mỗi sản phẩm", String(log.input.perProduct)], ["Giá", "$0,001 / đánh giá; trần tối thiểu $0,10 mỗi lần chạy"], ["Token", "Kho bí mật phía server: apify"]],
      legal: { terms: "Đánh giá công khai; G2 chặn truy cập trực tiếp và trình duyệt tự động (403) nên đi qua Apify", purpose: "Biết khách của đối thủ than gì (dữ liệu sai, giá, hỗ trợ) để RIGHTLY định vị và để khách chào đúng lúc", pii: "Không giữ tên người viết; chỉ giữ quy mô công ty, quốc gia", abroad: "Có: Apify (EU), G2 (Mỹ)" },
      backups: "Đường 2: Capterra qua actor azzouzana/capterra-reviews-scraper. Đường 3: G2 có API cho nhà cung cấp, chỉ đọc được đánh giá của sản phẩm mình.",
      notesExtra: "Lý do: link đánh giá dựng theo mẫu URL của G2 (actor trả slug “undefined”), chưa mở kiểm được vì G2 chặn trình duyệt tự động (điều #2). Chỉ dùng làm nghiên cứu định vị nội bộ, không chạy theo lịch. Clay: 0 đánh giá ≤ 3 sao trong 180 ngày." }; },
    card(rs, c) {
      const latest = rs.map(x => x.date).sort().pop(), r = rs[0];
      return { date: latest, outlet: "G2",
        badges: [["", `${rs.length} đánh giá ≤ 3 sao`], ["", `mới nhất ${vnDate(latest)}`]],
        links: rs.map(x => ({ label: `G2 · ${x.stars}★ · ${vnDate(x.date)} · ${x.title.slice(0, 60)}`, url: x.url })),
        desc: `Từ ${rs.length} đánh giá ${r.product} trên G2 (${[...new Set(rs.map(x => x.segment).filter(Boolean))].join(", ")}), đăng ${vnDate(rs.map(x => x.date).sort()[0])}–${vnDate(latest)}.`,
        quote: { label: "Đánh giá gốc", text: cut(`“${r.title}” — ${r.dislikes}`), foot: `${r.product} · ${r.stars}/${r.scale}★ · ${r.segment} · ${vnDate(r.date)}`, linkLabel: "Mở trên G2" } };
    },
  },
  ads: {
    oppSrc: "Thư viện quảng cáo Meta", oppPlatform: "ads", oppRisk: "Quảng cáo công khai. Liên hệ qua website hoặc trang chính thức của công ty, không nhắn vào bình luận quảng cáo. Chưa xác minh người phụ trách.",
    source: { id: "ads", name: "Thư viện quảng cáo Meta (Việt Nam)", lane: "invest", tier: "Apify actor (Xám) · chạy thử", cost: "$0,0058/quảng cáo", family: "commercial", credibility: 0.8 },
    get spec() { return { id: "s-ads", name: "Ai đang chạy quảng cáo tìm khách (Meta Ad Library)", lane: "Đầu tư", family: "commercial", connector: "apify_actor", tier: "grey",   // qua provider → Xám
      schedule: "Chưa chạy theo lịch (chạy thử tay)", capDay: 0.5, capMonth: 10, dedupe: "external_id = adArchiveID",
      params: [["Actor", "apify/facebook-ads-scraper (chính chủ Apify, LIMITED_PERMISSIONS, không có trường đăng nhập)"], ["Bản build ghim", log.build], ["Quốc gia", "VN · chỉ quảng cáo đang chạy"], ["Từ khoá", log.input.keywords.join(" | ")], ["Số quảng cáo mỗi từ khoá", String(log.input.perQuery)], ["Trang “Giới thiệu” (SĐT, địa chỉ)", "Tắt"], ["Giá", "$0,0058 / quảng cáo (gói Free)"], ["Token", "Kho bí mật phía server: apify"]],
      legal: { terms: "Thư viện quảng cáo Meta công khai, xem không cần đăng nhập; API chính thức ads_archive chỉ trả quảng cáo chính trị ngoài EU", purpose: "Biết doanh nghiệp phần mềm, AI nào đang trả tiền quảng cáo tìm khách: dấu hiệu có ngân sách tăng trưởng", pii: "Không (tên trang doanh nghiệp, nội dung quảng cáo); không lấy trang Giới thiệu", abroad: "Có: Apify (EU), Meta (Mỹ)" },
      backups: "Đường 2: Meta Ad Library API (ads_archive) nếu Meta mở cho quảng cáo thương mại ở Việt Nam. Đường 3: actor data_xplorer/facebook-ads-library ($0,0005/quảng cáo).",
      notesExtra: "Tìm theo từ khoá kéo nhiều nhiễu (nệm, mỹ phẩm, khoá học); cần lọc theo danh mục trang hoặc danh sách trang theo dõi." }; },
    card(rs, c) {
      // Ngày của tin = ngày mẫu quảng cáo MỚI NHẤT bắt đầu chạy (không dùng ngày chụp, để không gắn "Mới" cho quảng cáo cũ)
      const first = rs.map(x => x.date).sort()[0], seen = log.finished, newest = [...rs].sort((a, b) => b.date.localeCompare(a.date))[0];
      return { date: newest.date, outlet: "Thư viện quảng cáo Meta", eventWindow: 30,
        badges: [["", rs.length > 1 ? `Mẫu mới nhất từ ${vnDate(newest.date)}` : `Chạy từ ${vnDate(newest.date)}`], ["", `${rs.length} mẫu đang chạy ngày ${vnDate(seen)}`]],
        links: rs.map(x => ({ label: `Meta Ad Library · ${x.page_name} · từ ${vnDate(x.date)}`, url: x.url })),
        desc: `Trang “${rs[0].page_name}” có ${rs.length} mẫu quảng cáo đang chạy ở Việt Nam khi chụp ngày ${vnDate(seen)} (trên ${[...new Set(rs.flatMap(x => x.platforms || []))].map(p => p.charAt(0) + p.slice(1).toLowerCase().replace("_", " ")).join(", ")}).`,
        quote: { label: "Quảng cáo gốc", text: cut(newest.text), foot: `${newest.page_name} · chạy từ ${vnDate(newest.date)}${rs.length > 1 ? ` · mẫu đầu tiên từ ${vnDate(first)}` : ""}`, linkLabel: "Mở trong Thư viện quảng cáo" } };
    },
  },
  reddit: {
    source: { id: "reddit", name: "Reddit (thảo luận công khai)", lane: "demand", tier: "Apify actor · chạy thử", cost: "$0,004/bài", family: "conversation", credibility: 0.55 },
    get spec() { return { id: "s-reddit", name: "Reddit: người bán B2B than gì về tìm khách, dữ liệu lead, công cụ", lane: "Nỗi đau", family: "conversation", connector: "apify_actor", tier: "grey",
      schedule: "Chưa chạy theo lịch (chạy thử tay)", capDay: 0.2, capMonth: 4, dedupe: "external_id = id bài",
      params: [["Actor", `apify/reddit-scraper (chính chủ Apify, LIMITED_PERMISSIONS, không có trường đăng nhập)`], ["Bản build ghim", log.build], ["Truy vấn", log.input.queries.join(" | ")], ["Số bài mỗi truy vấn", String(log.input.perQuery)], ["Sắp xếp, khoảng thời gian", "Mới nhất, 30 ngày"], ["Giá", "$0,004 / bài (gói Free)"], ["Token", "Kho bí mật phía server: apify"]],
      legal: { terms: "Bài công khai; Reddit chặn JSON công khai (403) nên đi qua Apify; API chính thức của Reddit cần đăng ký ứng dụng", purpose: "Hiểu nỗi đau của người bán B2B (tìm khách, dữ liệu lead, công cụ đối thủ) để dựng chủ đề Nỗi đau", pii: "Không giữ tên người dùng; che SĐT, email; trích dịch ẩn danh, kèm link bài gốc", abroad: "Có: Apify (EU), Reddit (Mỹ)" },
      backups: "Đường 2: Reddit Data API chính thức (đăng ký ứng dụng, có giới hạn miễn phí). Đường 3: actor solidcode/reddit-scraper ($0,003/bài).",
      notesExtra: "Nhiều nhiễu: truy vấn “AI SDR” kéo cả bài về radio SDR, chứng khoán; bài đúng chủ đề tập trung ở r/sales, r/SaaS, r/gtmengineering." }; },
  },
};

const conf = CFG[src];
if (!conf) throw new Error(`Chưa có cấu hình cho nguồn ${src}`);
// Link chéo nguồn: lấy từ bản ghi chuẩn của nguồn khác, không gõ tay. "extra": [{"src":"vnw","id":"2131138"}]
const cross = c => (c.extra || []).map(x => { const d = path.join(ROOT, `data/${x.src}`), rid = fs.readFileSync(path.join(d, "latest.txt"), "utf8").trim();
  const r = JSON.parse(fs.readFileSync(path.join(d, `normalized-${rid}.json`), "utf8")).find(y => y.external_id === x.id);
  if (!r?.url) throw new Error(`Link chéo ${x.src}/${x.id} không có trong lần chạy ${rid}`);
  return { label: `${x.src === "vnw" ? "VietnamWorks" : x.src} · ${r.title || r.page_name || r.package}`, url: r.url }; });
const items = [], rel = [], topics = [], decisions = [];
cur.forEach((c, k) => {
  if (c.topic) {
    const qs = c.quotes.map(q => { const r = byId[q.id]; if (!r) throw new Error(`Không thấy ${q.id}`); if (!r.url || !r.date) throw new Error(`${q.id} thiếu link hoặc ngày (điều #2)`);
      return { text: q.text, needType: q.needType, orig: (r.title + (r.text ? " — " + r.text : "")).slice(0, 240) + ((r.title + r.text).length > 240 ? "…" : ""), url: r.url, date: vnDate(r.date), days: ageDays(r.date), community: r.community, upvotes: r.metrics.upvotes, comments: r.metrics.comments }; });
    topics.push({ slug: c.topic, name: c.name, pain: c.pain, quotes: qs, mentions: c.mentions || [],
      stats: { posts: qs.length, comments: qs.reduce((a, q) => a + (q.comments || 0), 0), upvotes: qs.reduce((a, q) => a + (q.upvotes || 0), 0), communities: [...new Set(qs.map(q => q.community))], newest: Math.min(...qs.map(q => q.days)) } });
    return;
  }
  const rs = c.ids.map(id => { const r = byId[id]; if (!r) throw new Error(`Không thấy ${id} trong lần chạy ${runId}`); if (!r.url || !r.date) throw new Error(`${id} thiếu link hoặc ngày (điều #2)`); return r; });
  const v = conf.card(rs, c), id = `${src}${k + 1}`, days = ageDays(v.date);
  const r0 = rs[0];
  items.push({ id, origin: r0.origin, source_tier: conf.spec.tier,   // tầng theo bản khai (nguồn sự thật), không theo nhãn cũ trong bản ghi
    license_note: r0.license_note, entity: c.entity, lane: c.lane || conf.source.lane, name: c.name, color: COLORS[k % COLORS.length], days, score: c.score || 70, strong: !!c.strong, fresh: days <= 1,
    what: c.what, pain: c.pain || "", vn: c.vn || conf.vn || ["yes", ""], badges: v.badges, src: [src], outlet: v.outlet, links: [...v.links, ...cross(c)], quote: v.quote,
    detail: { desc: v.desc, market: "—", hiring: v.hiring || "—", mentions: "—" } });
  if (c.rel) rel.push({ id, kind: c.rel.kind, text: c.rel.text });
  // Cơ hội (tab Cơ hội): chỉ cho công ty trong nhóm khách đã khai; hạn tính từ dữ kiện, không gõ tay
  if (c.opp) {
    const did = `${src}o${k + 1}`, exp = rs.map(x => x.expires).filter(Boolean).sort()[0];
    // Hạn: tin tuyển dụng → ngày hết hạn của tin; quảng cáo → 30 ngày kể từ mẫu mới nhất (cùng luật "sự kiện ≤ 30 ngày" của Cơ hội). Quá hạn thì không thành cơ hội.
    const deadlineDays = exp ? Math.ceil((new Date(exp) - SNAP) / 864e5) : v.eventWindow ? v.eventWindow - days : null;
    if (deadlineDays == null) throw new Error(`${c.entity}: không có dữ kiện để tính hạn cơ hội`);
    if (deadlineDays < 1) { console.log(`  bỏ cơ hội ${c.entity}: sự kiện đã quá hạn (${days} ngày)`); return; }
    items[items.length - 1].opp = did;
    decisions.push(Object.assign({ id: did, tier: conf.spec.tier, eventSrc: conf.oppSrc || conf.source.name, platform: conf.oppPlatform || "other", eventDays: days, deadlineDays,
      offer: "Mời dùng thử sớm và xin góp ý, chưa chào giá", offerHelp: true, triggerStrength: 3, confidence: 0.7,
      channel: "Trang liên hệ trên website hoặc LinkedIn công ty", color: items[items.length - 1].color,
      riskNote: conf.oppRisk || "Nguồn công khai. Liên hệ công ty qua kênh chính thức. Chưa xác minh người phụ trách.",
      drafts: [{ style: "honest_pitch", k: null, text: c.opp.draft }] }, (({ draft, ...o }) => o)(c.opp)));
  }
});

const block = { asOf: vnDate(log.finished), run: { id: log.run_id, actor: log.actor || null, build: log.build || null, origin: log.origin || null, finished: log.finished, fetched: log.fetched, valid: log.valid, duplicates: log.duplicates, cost_usd: log.cost_usd, cleanup: log.provider_cleanup },
  source: conf.source, spec: conf.spec, feed: conf.feed !== false, items, rel, topics, decisions };
const html = path.join(ROOT, "prototype/rightly.html");
let s = fs.readFileSync(html, "utf8");
const re = /\/\*RIGHTLY_EXT_START\*\/window\.RIGHTLY_EXT = ([\s\S]*?);\/\*RIGHTLY_EXT_END\*\//;
const m = s.match(re); if (!m) throw new Error("Không thấy khối RIGHTLY_EXT trong rightly.html");
const ext = JSON.parse(m[1]); ext[src] = block;
s = s.replace(re, () => `/*RIGHTLY_EXT_START*/window.RIGHTLY_EXT = ${JSON.stringify(ext)};/*RIGHTLY_EXT_END*/`);
fs.writeFileSync(html, s);
console.log(`Đã nhập nguồn ${src}: ${items.length} tin, ${decisions.length} cơ hội, ${topics.length} chủ đề, ${rel.length} dòng "Liên quan tới bạn" · lần chạy ${runId} · chi phí ${money(log.cost_usd)}`);
