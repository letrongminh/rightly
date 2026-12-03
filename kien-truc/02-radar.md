# Kiến trúc 02 — Radar (tầng 01)

**Phiên bản:** 1.4 · **Ngày:** 03/12/2026 (§15: SQLite, hàng đợi `job`, embedding chạy llama.cpp theo [`01-nen-tang.md`](01-nen-tang.md) §8.2) · **Trạng thái:** ✅ Có hiệu lực
**Vị trí:** phần chi tiết của [`../KIEN-TRUC.md`](../KIEN-TRUC.md) §4.
**Khớp với:** [`../prd/01-radar.md`](../prd/01-radar.md) 4.4. Tài liệu này **chỉ mô tả phần riêng của Radar** và chỗ nó nối vào phần dùng chung ([`./01-nen-tang.md`](./01-nen-tang.md) §5).
**Tham chiếu thiết kế:** [`../research/R06-disrupt-radar.md`](../research/R06-disrupt-radar.md), [`evidence`](../research/R06-disrupt-radar.md).
**Review:** các sửa đổi theo review ghi ở §18.

---

## 1. Năm nguyên tắc

1. **Dùng lại lớp thu thập, thêm một "read model" cho người đọc.** Adapter, provider, dedupe, chi phí theo nguồn giữ nguyên như KIEN-TRUC-NEN-TANG §5. Radar thêm các bảng phục vụ đọc: thực thể, lần xuất hiện, chủ đề, nội dung thẻ. Xương sống 6 đối tượng của Pipeline không đổi.
2. **Thực thể ≠ lần xuất hiện.** Một sản phẩm, công ty hay chủ đề nỗi đau là một `entity`. Mỗi khi có tín hiệu mới đủ mạnh, sinh một `occurrence` gắn ngày. Feed là danh sách occurrence; trang SEO là trang của entity (và của occurrence sự kiện).
3. **Sinh một lần, phục vụ nhiều lần.** Tóm tắt, điểm, ảnh chia sẻ được tính trong worker và lưu lại. Request của người đọc chỉ đọc DB và cache, không gọi LLM (trừ Hỏi và Giả thuyết).
4. **LLM gán nhãn và viết, code tính điểm.** Đầu vào của điểm được lưu lại (`score_inputs`) cùng `scoring_version`; đổi model không đổi thang điểm. Thiếu đầu vào bắt buộc thì không có điểm, không quy đổi "chưa rõ" thành số.
5. **Mọi job chạy lại được.** Mỗi bản ghi sinh ra từ worker có khoá idempotency; chạy lại, chạy song song hay retry không tạo bản trùng và không gửi trùng.

---

## 2. Sơ đồ thành phần

```
┌────────────────────────────── NGUỒN ──────────────────────────────┐
│ Product Hunt · GitHub/Trendshift · HN · RSS startup VN            │
│ TopCV · ITviec · VietnamWorks · tin gọi vốn · muasamcong (GĐ2)    │
│ RSS/blog/changelog ông lớn quốc tế + VN                           │
│ Nhóm FB công khai · YouTube · Voz/Tinhte (GĐ2)                    │
└──────────────┬────────────────────────────────────────────────────┘
               │ adapter (KIEN-TRUC-NEN-TANG §5.2) → raw_item / signal
               ▼
┌──────────────────────────── WORKER (hàng đợi `job`) ──────────────┐
│ 1. ingest      : chuẩn hoá, dedupe (content_hash, external_id)    │
│ 2. resolve     : ghép về entity (domain, repo, PH slug, tên công ty)│
│ 3. metrics     : chụp số liệu theo ngày (sao, upvote, rank, tin tuyển)│
│ 4. enrich      : LLM → tóm tắt VI, nhãn, hợp VN                   │
│ 5. score       : code → score_inputs, điểm, huy hiệu, coverage    │
│ 6. occurrence  : quy tắc sinh lần xuất hiện (§5.2)                │
│ 7. demand      : nhãn nhu cầu → embedding → gom chủ đề (§6, GĐ2)  │
│ 8. change      : sinh sự kiện thay đổi cho watchlist (§8)         │
│ 9. digest      : dựng + gửi digest (email GĐ1, Zalo GĐ2)          │
│ 10. og         : sinh ảnh chia sẻ cho entity/occurrence mới       │
│ 11. hypothesis : chạy báo cáo giả thuyết theo hàng đợi (GĐ2)      │
│ 12. metrics_rollup : tính chỉ số sản phẩm hằng ngày               │
└──────────────┬────────────────────────────────────────────────────┘
               ▼
┌──────────────────── SQLite (+ sqlite-vec, FTS5) ──────────────────┐
│ entity · card · metric_snapshot · occurrence · occurrence_source  │
│ topic_week · topic_member · topic_quote · topic_mention           │
│ signal_embedding · topic_centroid                                 │
│ profile · watch · reaction · event_log · change_event · digest_run │
│ ask_thread · hypothesis_run · waitlist · referral                  │
│ (dùng chung với Pipeline: signal, thread, source_config, cost_event)│
└──────────────┬────────────────────────────────────────────────────┘
               ▼
┌──────────────────────── WEB (Next.js) ────────────────────────────┐
│ Trang SSR/ISR cho SEO · Feed (API) · Thị trường của tôi           │
│ Hỏi (stream) · Giả thuyết · Đăng nhập (guest, Google, Zalo)       │
│ /api/events · /og/* · sitemap · /r/:code (giới thiệu) · /d/:id (digest)│
└───────────────────────────────────────────────────────────────────┘
```

---

## 3. Mô hình dữ liệu

### 3.1. Quan hệ với xương sống Pipeline

| Radar | Liên hệ với Pipeline | Ghi chú |
|---|---|---|
| `entity(kind=company)` | Tương ứng `party(kind=organization)` | Khi vào GĐ3, ghép theo domain/mã số thuế |
| `entity(kind=topic)` | Tổng hợp nhiều `signal` (bình luận) | Chủ đề nỗi đau là **view tổng hợp** trên `signal`, không phải đối tượng nghiệp vụ mới |
| `entity(kind=product)` | Không có ở Pipeline | Chỉ phục vụ đọc |
| `occurrence`, `card`, `metric_snapshot`, `topic_*` | Bảng phụ trợ | Read model |
| `profile`, `watch`, `reaction`, `event_log` | Người đọc, không phải tenant | GĐ3: `profile` có thể nâng thành `tenant` |

Pipeline (GĐ3) **không** phụ thuộc bảng Radar; Radar đọc chung `signal`, `thread`, `source_config`, `cost_event`.

**Khoá tác giả.** Mọi phép đếm "người khác nhau" dùng `author_key = platform || ':' || coalesce(author_platform_id, author_handle)` lấy từ `signal`. Không ghép danh tính giữa các nền tảng ở Radar.

### 3.2. Lược đồ

```sql
-- ============ NỘI DUNG ============
entity(
  id, kind,                     -- product | company | topic
  slug UNIQUE,                  -- dùng cho URL SEO
  name, website NULL, github_repo NULL, ph_slug NULL, domain NULL,
  logo_url NULL, monogram,
  niche_ids text[],             -- ngách (ai_automation, saas, …)
  audience text[],              -- business | consumer | developer
  merged_into NULL,             -- entity bị gộp → redirect 301
  first_seen_at, last_occurrence_at, updated_at
)
UNIQUE (domain)      WHERE domain IS NOT NULL AND merged_into IS NULL
UNIQUE (github_repo) WHERE github_repo IS NOT NULL AND merged_into IS NULL
UNIQUE (ph_slug)     WHERE ph_slug IS NOT NULL AND merged_into IS NULL

entity_slug_history(old_slug PRIMARY KEY, entity_id, changed_at)   -- redirect khi đổi tên/gộp/tách

card(                            -- nội dung hiển thị của entity (có version)
  entity_id, version,
  what_vi,                      -- "Là gì": 1–2 câu
  pain_vi NULL,                 -- "Nỗi đau": chỉ cho product/topic; NULL nếu nguồn không cho thấy nỗi đau rõ
  vn_fit,                       -- yes | maybe | unknown
  vn_fit_reason NULL,
  next_vi NULL,                 -- RAD-050: "Tiếp theo là gì", NULL nếu nguồn không có căn cứ
  relevance int,                -- 0..3 với "AI & công nghệ cho doanh nghiệp"
  tags text[],
  model_version, prompt_version, created_at,
  PRIMARY KEY (entity_id, version)
)

metric_snapshot(                 -- số liệu theo ngày cho product/company
  entity_id, source_id, bucket_day,       -- ngày (Asia/Ho_Chi_Minh)
  stars int NULL,
  stars_gained int NULL, stars_gained_days int NULL,   -- nếu nguồn cho sẵn ("+520 tuần này")
  upvotes int NULL, trending_rank int NULL, trending_scope NULL,  -- daily | weekly
  open_roles int NULL, relevant_roles int NULL,
  funding_round NULL, funding_usd NULL,
  taken_at,
  PRIMARY KEY (entity_id, source_id, bucket_day)   -- chụp lại trong ngày = UPSERT
)

occurrence(
  id, entity_id, lane,          -- product | investment | event | demand
  event_day,                    -- ngày sự kiện (Asia/Ho_Chi_Minh)
  reason,                       -- new_entity | traction_jump | new_roles | funding | tender | launch | weekly_topic | market_event
  source_event_key UNIQUE,      -- khoá idempotency, xem §5.2
  slug UNIQUE,                  -- URL riêng: /su-kien/[slug] (event), anchor cho lane khác
  headline_vi NULL,             -- event: tiêu đề; topic: "↑3,1× tuần này"
  body_vi NULL,                 -- event: 2 đoạn (điều gì xảy ra + hệ quả)
  consequence_vi NULL,          -- event/investment: dòng thứ hai của thẻ thay cho "Nỗi đau"
  score_inputs jsonb,           -- đầu vào điểm theo schema của làn (§5.3)
  score int NULL,               -- 0..100; NULL = chưa đủ dữ liệu
  badges text[],
  coverage,                     -- provisional | partial | complete
  evidence_families text[],     -- RAD-051/052: nhóm nguồn độc lập trong 30 ngày (§5.4)
  lifecycle,                    -- detected | emerging | validated | established (§5.4)
  evidence_confidence,          -- low | medium | high (§5.4); evidence_score numeric lưu kèm để chỉnh ngưỡng
  evidence_score numeric,
  scoring_version, created_at, updated_at
)

occurrence_source(               -- nguồn của occurrence (lọc theo nguồn, chi tiết, đo theo nguồn)
  occurrence_id, source_id, origin, url,
  external_id NULL, signal_id NULL, raw_item_id NULL, published_at NULL,
  PRIMARY KEY (occurrence_id, url)
)

-- source_config (dùng chung, ../kien-truc/01-nen-tang.md) thêm hai cột cho Radar:
--   source_family  -- event | launch | conversation | search | adoption | commercial (§5.4)
--   credibility    -- 0..1, giá trị khởi đầu theo nguồn, chỉnh bằng bộ mẫu RAD-056

card_eval(                       -- RAD-056: bộ mẫu chấm chất lượng thẻ
  id, entity_id, card_version, prompt_version, model_version,
  factual bool, why_ok bool, vn_fit_ok bool,     -- 3 tiêu chí chấm tay
  passed bool GENERATED ALWAYS AS (factual AND why_ok AND vn_fit_ok) STORED,
  rater, note NULL, created_at,
  UNIQUE (entity_id, card_version, prompt_version, rater)
)

entity_claim(                    -- RAD-055: doanh nghiệp nhận trang (GĐ2)
  id, entity_id, profile_id,
  verify_email, verify_domain,  -- email phải thuộc entity.domain
  status,                       -- pending | verified | rejected | revoked
  official_desc NULL, official_links text[],      -- chủ trang chỉ sửa được hai trường này
  verified_at NULL, created_at,
  UNIQUE (entity_id) WHERE status = 'verified'   -- mỗi trang một chủ đã xác minh
)

editorial_pick(                  -- mục "Nỗi đau tuần này" biên tập tay trong digest (RAD-025, GĐ1; §8.2)
  id, week date,                 -- thứ Hai của tuần, giờ VN
  position smallint,             -- 1..3
  title_vi, quote_vi, source_url, niche_ids text[],
  created_by, created_at,
  UNIQUE (week, position)
)

-- ============ CHỦ ĐỀ NỖI ĐAU (GĐ2) ============
signal_embedding(signal_id PRIMARY KEY, model, embedding vector, created_at)

topic_centroid(topic_entity_id, model, centroid vector, member_count, updated_at,
               PRIMARY KEY (topic_entity_id, model))

topic_member(                    -- lịch sử gán bình luận vào chủ đề
  topic_entity_id, signal_id, author_key, need_type,  -- seeking | complaint | pricing | comparison
  similarity numeric, assignment_version,
  valid_from, valid_to NULL,    -- NULL = đang hiệu lực; tách/gộp đóng bản cũ, mở bản mới
  PRIMARY KEY (topic_entity_id, signal_id, valid_from)
)
UNIQUE (signal_id) WHERE valid_to IS NULL         -- một bình luận thuộc tối đa một chủ đề tại một thời điểm

topic_week(                      -- số liệu tuần, tính lại được
  topic_entity_id, week_start,
  distinct_authors int, asking_authors int,      -- asking = seeking | pricing | comparison
  communities int, need_ratio numeric,
  assignment_version, computed_at,
  PRIMARY KEY (topic_entity_id, week_start)
)

topic_mention(                   -- đối thủ/sản phẩm được nhắc trong chủ đề (thẻ topic, complaint_spike)
  topic_entity_id, entity_id, week_start,
  mentions int, complaint_mentions int, sample_signal_ids bigint[],
  PRIMARY KEY (topic_entity_id, entity_id, week_start)
)

topic_quote(                     -- câu trích ẩn danh đã chọn để hiển thị
  topic_entity_id, week_start, rank, quote_vi,   -- đã che PII, không tên, không link người viết
  source_community,
  PRIMARY KEY (topic_entity_id, week_start, rank)
)

-- ============ NGƯỜI ĐỌC ============
profile(
  id, kind,                     -- guest | user
  email NULL, email_verified_at NULL,
  google_sub NULL, zalo_id NULL, display_name NULL,
  niches text[],                -- chọn lúc onboarding
  digest_channel NULL,          -- email | zalo
  digest_confirmed_at NULL,     -- bật digest khi kênh đã xác nhận (double opt-in email / follow Zalo OA)
  digest_freq,                  -- daily | weekly | off
  digest_hour int DEFAULT 7,
  referral_code UNIQUE, referred_by NULL,
  guest_expires_at NULL,        -- guest: +30 ngày, gia hạn khi hoạt động
  merged_into NULL,             -- guest đã chuyển sang user
  created_at, last_seen_at
)
UNIQUE (lower(email)) WHERE kind = 'user' AND merged_into IS NULL
UNIQUE (google_sub)   WHERE google_sub IS NOT NULL
UNIQUE (zalo_id)      WHERE zalo_id IS NOT NULL

watch(id, profile_id, target_kind, target_id, created_at,   -- target: entity | niche | keyword
      UNIQUE (profile_id, target_kind, target_id))

reaction(profile_id, occurrence_id, kind, created_at,        -- save | like | dismiss
         PRIMARY KEY (profile_id, occurrence_id, kind))

event_log(                       -- append-only, nguồn của mọi chỉ số (RAD-046)
  id, profile_id, session_id, occurred_at,
  type,                         -- impression | read_1500 | open_detail | react | watch | share | digest_open
                                -- | digest_click | ask | hypothesis_create | waitlist_click | page_view | ui_latency
  occurrence_id NULL, entity_id NULL,
  ref_kind NULL, ref_id NULL,   -- referral | digest | search | direct
  props jsonb,
  idempotency_key UNIQUE
)

change_event(                    -- thay đổi đáng báo cho người theo dõi (§8)
  id, entity_id, kind,          -- new_occurrence | price_change | big_launch | complaint_spike | traction_jump
  dedupe_key UNIQUE,            -- vd "new_occurrence:<occurrence_id>", "complaint_spike:<topic>:<entity>:<week>"
  strength int,                 -- 0..3
  occurrence_id NULL, summary_vi, created_at
)

digest_run(
  id, profile_id, channel, scheduled_for,
  status,                       -- queued | sending | sent | skipped | failed
  change_event_ids bigint[],    -- đã đưa vào digest này (không gửi lại)
  items jsonb, sent_at NULL, opened_at NULL, provider_msg_id NULL,
  UNIQUE (profile_id, channel, scheduled_for)
)

ask_thread(id, profile_id, occurrence_id, preset NULL, question, answer_md, sources jsonb, created_at)

hypothesis_run(                  -- GĐ2
  id, profile_id, query, status,  -- queued | researching | complete | failed
  step int, steps_total int,
  report jsonb NULL,            -- §9.3
  verdict NULL,                 -- investigate | watch | pass
  feedback NULL, feedback_reason NULL,
  share_slug UNIQUE NULL,       -- có giá trị khi người tạo bật chia sẻ
  cost_usd numeric, model, prompt_version, created_at, completed_at
)

waitlist(                        -- cầu nối Pipeline (RAD-042–RAD-044)
  id, profile_id UNIQUE,
  sells_what, sells_to,                          -- bắt buộc
  company NULL, role NULL,                       -- chủ/quản lý · sales/marketing · nhân viên · khác
  acquisition_now NULL,                          -- hiện tìm khách bằng cách nào
  pain_now NULL,                                 -- khó nhất khi tìm khách hiện nay
  urgency NULL,                                  -- now | soon | exploring
  topic_entity_ids bigint[],                     -- chủ đề đã bấm "Xem N người"
  niche, icp_fit int, pain_score int, urgency_score int,   -- §12
  design_partner_status NULL,                    -- invited | active | declined
  created_at, updated_at
)

referral(code PRIMARY KEY, profile_id, clicks int, signups int)
```

---

## 4. Thu thập theo làn

| Làn | Adapter (KIEN-TRUC-NEN-TANG §5.2) | Nhịp | Ghép entity theo |
|---|---|---|---|
| Sản phẩm mới | `ph@api`, `trendshift@crawl`, `github@api`, `hn@algolia`, `vn_startup_rss@rss`, `hf@api` (RAD-053) | 2–6 giờ | domain → github_repo → hf_repo → ph_slug → tên chuẩn hoá |
| Ai đang đầu tư | `topcv@apify`, `itviec@crawl`, `vietnamworks@crawl`, `funding_rss@rss`, `muasamcong@crawl` (GĐ2) | 12–24 giờ | domain → tên công ty chuẩn hoá (bỏ "Công ty TNHH/CP…") |
| Sự kiện | `vendor_rss@rss` (danh sách cấu hình: OpenAI, Anthropic, Google, Microsoft, Meta, FPT, Viettel, VNG, MoMo, Zalo…) | 1–3 giờ | công ty phát hành |
| Nỗi đau (GĐ2) | `fb_group@apify`, `yt@official`, `voz@crawlee` — **cùng corpus `signal` với Pipeline** | 24 giờ | — (gom chủ đề ở §6) |
| Kiểm chứng (GĐ2) | `gtrends@official` (RAD-054, API alpha) — **không tạo entity hay occurrence mới**, chỉ ghi `occurrence_source` nhóm `search` cho entity/chủ đề đã có | 24 giờ | tên entity / tên chủ đề (truy vấn tiếng Việt, geo = VN) |

- Mọi occurrence ghi một hoặc nhiều dòng `occurrence_source` (RAD-006). Cùng một sự kiện từ nhiều nguồn gộp vào một occurrence, mỗi nguồn một dòng.
- Bật/tắt nguồn qua `source_config.enabled` (RAD-049).
- **Lượt truy cập web:** chưa có adapter. Chỉ số này không vào điểm, trigger hay huy hiệu cho tới khi chọn được một nguồn đo (§17 #8).

---

## 5. Từ dữ liệu thô đến thẻ

### 5.1. Enrich (LLM, một lần cho mỗi entity mới hoặc khi nội dung nguồn đổi)

Đầu vào: tên, mô tả nguồn, README/tagline, link. Đầu ra (JSON, `prompt_version`):

| Trường | Áp dụng | Ràng buộc |
|---|---|---|
| `what_vi` | mọi entity | 1–2 câu, ≤ 220 ký tự, nói **nó làm gì cho ai** |
| `pain_vi` | product, topic | 1 câu, khuôn *"[người dùng] phải [làm thủ công / chịu thiệt] thay vì [kết quả]"*. **Nguồn không cho thấy nỗi đau rõ → trả `null`**, không viết cho có |
| `relevance` | mọi entity | 0–3 với "AI & công nghệ cho doanh nghiệp" |
| `vn_fit` + lý do | product | `yes` / `maybe` / `unknown`; `unknown` thì không hiện (RAD-011, RAD-014) |
| `audience`, `niche_ids`, `tags` | mọi entity | Danh sách đóng |

- **Sự kiện thị trường:** `headline_vi`, `body_vi` 2 đoạn (*điều gì xảy ra* + *hệ quả cụ thể, số liệu*), `consequence_vi` 1 câu cho dòng thứ hai của thẻ, nhãn `impact` 0–3 và `vn_relevance` 0–3.
- **Ai đang đầu tư:** `consequence_vi` 1 câu ("Công ty X đang dồn lực vào …"); tin tuyển dụng gắn nhãn từng vị trí `relevant` (AI/data/chuyển đổi số) để đếm `relevant_roles`; nhãn `niche_relevance` 0–3.

**Kiểm tra sau LLM (code):** độ dài; `pain_vi` khác `null` thì phải khớp khuôn (regex "thay vì"); không lẫn tiếng Anh quá 30% từ. Sai thì sinh lại một lần; sai tiếp thì bỏ trường đó (để `null`) và hạ `coverage`.

### 5.2. Quy tắc sinh `occurrence`

| Làn | Sinh khi | `source_event_key` | Giới hạn |
|---|---|---|---|
| Sản phẩm mới | Entity mới có `relevance ≥ 2` | `new:<entity_id>` | ≤ 1 / entity / 7 ngày |
| | Tăng sao 7 ngày ≥ max(200, 20% mốc) **hoặc** vào top 10 trending ngày của PH/GitHub | `traction:<entity_id>:<iso_week>` | như trên |
| Ai đang đầu tư | ≥ 2 `relevant_roles` mới trong 14 ngày | `roles:<entity_id>:<window_start>` | ≤ 1 / entity / 14 ngày |
| | Tin gọi vốn | `funding:<entity_id>:<round>` | không giới hạn |
| | Gói thầu đúng ngách (GĐ2) | `tender:<mã gói thầu>` | không giới hạn |
| Sự kiện | Tin có `impact ≥ 1` | `event:<hash URL chuẩn hoá>`; tin trùng sự kiện (cùng công ty, tiêu đề rất giống, ±2 ngày) → thêm `occurrence_source` vào occurrence cũ | — |
| Nỗi đau | Chủ đề có `distinct_authors ≥ 5` trong tuần (§6.3) | `topic:<entity_id>:<week_start>` | 1 / chủ đề / tuần |

- **Mốc sao 7 ngày:** `stars` ở `metric_snapshot` 7 ngày trước. Chưa có mốc thì dùng `stars_gained` do nguồn cung cấp (Trendshift/GitHub trending), quy đổi theo `stars_gained_days`. Không có cả hai thì không xét trigger này.
- **Chống trùng:** `INSERT … ON CONFLICT (source_event_key) DO UPDATE` (cập nhật điểm/nguồn). Giới hạn theo cửa sổ được kiểm tra **trong cùng transaction** với `pg_advisory_xact_lock(entity_id)`, nên worker song song không vượt giới hạn.
- Hai sự kiện khác nhau của cùng công ty trong một ngày có hai `source_event_key` khác nhau, nên không bị gộp nhầm.

### 5.3. Đầu vào điểm, điểm và huy hiệu (code, PRD §8)

**`score_inputs` theo làn** (validate bằng schema trước khi tính; thiếu trường bắt buộc thì `score = NULL`):

| Làn | Trường | Bắt buộc |
|---|---|---|
| Sản phẩm mới | `relevance` (0–3), `traction_metrics` {`stars_growth_7d`?, `upvotes`?, `trending_rank`?}, `vn_fit` | `relevance` + ≥ 1 chỉ số lực kéo |
| Ai đang đầu tư | `event_strength` (0–3), `niche_relevance` (0–3) | cả hai |
| Sự kiện | `impact` (0–3), `vn_relevance` (0–3) | cả hai |
| Nỗi đau | xem §6.3 | `distinct_authors ≥ 5` |

```ts
// Sản phẩm mới
// traction: với mỗi chỉ số có mặt, lấy phân vị (percent_rank) trong tập occurrence cùng làn,
// cùng chỉ số, event_day trong 30 ngày trước; traction = trung bình các phân vị có mặt
parts   = [{w: 0.50, v: traction}, {w: 0.25, v: relevance / 3}]
if (vn_fit !== 'unknown') parts.push({w: 0.25, v: vn_fit === 'yes' ? 1 : 0.5})
score   = round(100 * Σ(w·v) / Σ(w))        // vn_fit chưa rõ → bỏ thành phần, chia lại trọng số

// Ai đang đầu tư
score   = round(100 * (0.60 * event_strength/3 + 0.40 * niche_relevance/3))

// Sự kiện
score   = round(100 * (0.60 * impact/3 + 0.40 * vn_relevance/3))

// coverage
coverage = complete    nếu đủ đầu vào bắt buộc + dòng thứ hai của thẻ (pain_vi hoặc consequence_vi) + vn_fit ≠ unknown (với product)
         | partial     nếu đủ đầu vào bắt buộc nhưng thiếu phần còn lại
         | provisional nếu thiếu đầu vào bắt buộc   → score = NULL ("chưa đủ dữ liệu")
```

Khi tập so sánh 30 ngày có dưới 20 occurrence (lúc mới chạy), dùng toàn bộ lịch sử của làn.

**Huy hiệu** sinh từ `metric_snapshot` và `topic_week`: `+520★/7 ngày`, `#8 trending hôm nay`, `Tuyển 3 vị trí AI`, `Gọi vốn Series A`, `↑3,1× tuần này · 47 người`. Chỉ hiện huy hiệu tính được từ dữ liệu đã lưu; tối đa 3, ưu tiên cái lớn nhất so với trung vị của làn.

### 5.4. Nhóm nguồn, vòng đời và độ tin cậy bằng chứng (RAD-050–RAD-052, PRD §8.3)

Job `evidence_rollup` chạy mỗi đêm sau `metrics_rollup`, idempotent theo `(occurrence_id, ngày)`:

```ts
// nhóm nguồn độc lập của entity trong 30 ngày, lấy từ occurrence_source ⨝ source_config
families = distinct(source_config.source_family)
           where occurrence.entity_id = E and occurrence_source.published_at >= now() - 30d
momentum = (entity là topic) ? growth (§6.3) : traction_jump gần nhất / trung vị 4 tuần

lifecycle =
  families.length >= 3 && families.includes('commercial')                          ? 'established'
: families.length >= 3 && (families.includes('conversation') || families.includes('search')) ? 'validated'
: families.length >= 2 || momentum >= 1.5                                           ? 'emerging'
:                                                                                     'detected'

evidence_score = 0.5 * min(1, families.length / 3)
               + 0.3 * avg(source_config.credibility của các nguồn góp mặt)
               + 0.2 * {complete: 1, partial: 0.5, provisional: 0}[coverage]
evidence_confidence = evidence_score >= 0.7 ? 'high' : evidence_score >= 0.4 ? 'medium' : 'low'
```

- Ghi kết quả vào occurrence mới nhất của entity; đổi nấc vòng đời sinh `change_event(kind = 'lifecycle_up')` với strength 2 (lên `validated`) hoặc 3 (lên `established`).
- "Nổi bật hôm nay" (top 5 trang chủ) loại occurrence có `evidence_confidence = 'low'` (RAD-052). Feed đầy đủ vẫn hiện, kèm nhãn.
- Nhóm `search` vắng mặt (chưa có quyền API, hoặc D10 trả lời "không") thì điều kiện `validated` chỉ còn dựa vào `conversation`.
- Thẻ (RAD-050): dòng bằng chứng = `"{families.length} nhóm nguồn · tin cậy {Thấp|Vừa|Cao} · {nấc vòng đời}"`; mục "Tiếp theo là gì" lấy từ `card.next_vi` (LLM viết lúc enrich, chỉ khi nguồn có căn cứ; không có thì NULL và ẩn mục).

---

## 6. Làn "Nỗi đau đang lên" (GĐ2)

### 6.1. Nhãn nhu cầu

Dùng lại corpus `signal` và pass 1 của KIEN-TRUC-NEN-TANG §6 (`is_human`, `is_promo`). Thêm một nhãn rẻ:
`need` = có/không đang nói về một vấn đề/nhu cầu; `need_type` ∈ {seeking, complaint, pricing, comparison}.
Chỉ bình luận `is_human && !is_promo && need` đi tiếp. Tên sản phẩm/công ty được nhắc → ghép về `entity` để ghi `topic_mention`.

### 6.2. Gom chủ đề

```
mỗi bình luận mới (đã che PII):
  v = embed(text) → signal_embedding
  t = topic gần nhất trong cùng ngách (cosine với topic_centroid)
  nếu sim(v, centroid(t)) ≥ 0,80 → topic_member(t, valid_from = now)
  ngược lại                    → pool chờ

mỗi đêm, với pool chờ của từng ngách:
  gom cụm (HDBSCAN hoặc agglomerative, khoảng cách cosine)
  cụm có ≥ 5 author_key khác nhau → LLM đặt tên "[ai] cần [gì]" + pain_vi → entity(kind=topic) mới
  cụm gần một topic cũ (≥ 0,75) → gộp vào topic cũ
  cập nhật topic_centroid (trung bình có trọng số theo thời gian, nửa đời 30 ngày)

hằng tuần, 20 topic lớn nhất mỗi ngách: LLM đề xuất TÁCH topic quá rộng / GỘP topic trùng nghĩa
```

**Tách/gộp và lịch sử:**
- Đóng các `topic_member` cũ (`valid_to = now`), mở bản mới với `assignment_version` mới. Thành viên được gán lại cho **toàn bộ 8 tuần gần nhất**, không chỉ từ hôm nay.
- **Tính lại** `topic_week` 8 tuần gần nhất của các topic bị ảnh hưởng, ghi `assignment_version`. Biểu đồ 8 tuần và tăng trưởng luôn đọc từ bản tính lại này.
- Topic bị gộp: `entity.merged_into`, slug cũ vào `entity_slug_history` (301). Topic bị tách: slug cũ trỏ về topic con lớn nhất.

### 6.3. Số liệu tuần và điểm

```
topic_week (tính lại mỗi đêm cho tuần hiện tại, và khi tách/gộp):
  distinct_authors = count(distinct author_key) trong tuần
  asking_authors   = count(distinct author_key) với need_type ∈ {seeking, pricing, comparison}
  communities      = số nhóm/kênh khác nhau
  need_ratio       = tỷ lệ bình luận seeking | pricing

growth = distinct_authors(tuần này) / max(1, trung bình distinct_authors 4 tuần trước)
hiển thị khi distinct_authors ≥ 5

score = round(100 * (0.40 * min(1, log2(growth+1)/2)
                   + 0.25 * min(1, distinct_authors / 50)
                   + 0.20 * need_ratio
                   + 0.15 * min(1, communities / 8)))
```

### 6.4. Câu trích ẩn danh

Chọn 3–5 bình luận đại diện (gần centroid nhất, khác cộng đồng, ưu tiên `seeking`). LLM viết lại **ngắn gọn, giữ nghĩa**, bỏ mọi chi tiết định danh (tên, công ty, số điện thoại, địa điểm cụ thể). Lưu vào `topic_quote`; **không lưu link tới người viết** ở tầng Radar.

### 6.5. "Xem N người đang hỏi" (RAD-042)

`N = count(distinct author_key)` của `topic_member` đang hiệu lực, trong 14 ngày, với `need_type ∈ {seeking, pricing, comparison}`. Người chỉ than phiền không tính vào N (họ vẫn tính vào quy mô chủ đề). Ghi chú dưới nút: "đếm theo tài khoản trên từng nền tảng". Radar chỉ hiện con số; danh sách người là của Pipeline (GĐ3).

---

## 7. Phục vụ feed

### 7.1. Truy vấn "Nổi bật"

Cursor gồm `as_of` (thời điểm tải trang đầu) và `(rank, occurrence_id)` của dòng cuối. Hệ số "đã đọc" và "đang theo dõi" chỉ tính sự kiện trước `as_of`, nên thứ tự không đổi khi người dùng cuộn và đọc thêm.

```sql
WITH ranked AS (
  SELECT o.*, e.slug AS entity_slug, e.name, c.what_vi, c.pain_vi, c.vn_fit,
         o.score
         * decay(o.event_day)                                   -- ≤1 ngày 1,0 · ≤3 ngày 0,85 · ≤7 ngày 0,6 · cũ hơn 0,3
         * CASE WHEN w.id IS NOT NULL THEN 1.3 ELSE 1 END
         * CASE WHEN r.id IS NOT NULL THEN 0.5 ELSE 1 END       AS rank
  FROM occurrence o
  JOIN entity e ON e.id = o.entity_id AND e.merged_into IS NULL
  LEFT JOIN LATERAL (SELECT * FROM card WHERE entity_id = e.id ORDER BY version DESC LIMIT 1) c ON true
  LEFT JOIN watch w ON w.profile_id = :profile AND w.target_kind = 'entity' AND w.target_id = e.id
                    AND w.created_at < :as_of
  LEFT JOIN LATERAL (SELECT id FROM event_log WHERE profile_id = :profile AND occurrence_id = o.id
                     AND type = 'read_1500' AND occurred_at < :as_of LIMIT 1) r ON true
  WHERE o.event_day >= current_date - 14
    AND (o.score IS NOT NULL OR w.id IS NOT NULL)               -- PRD §8.2
    AND (:lane IS NULL OR o.lane = :lane)
    AND (:niche IS NULL OR :niche = ANY(e.niche_ids))
    AND (:audience IS NULL OR :audience = ANY(e.audience))
    AND (:strong IS NOT TRUE OR o.score >= 60)
    AND (:source IS NULL OR EXISTS (SELECT 1 FROM occurrence_source s
                                    WHERE s.occurrence_id = o.id AND s.source_id = :source))
),
one_per_entity AS (                                             -- RAD-008: gộp TRƯỚC phân trang
  SELECT *, ROW_NUMBER() OVER (PARTITION BY entity_id ORDER BY rank DESC NULLS LAST, id) AS rn,
            COUNT(*)     OVER (PARTITION BY entity_id) AS sibling_count
  FROM ranked
)
SELECT * FROM one_per_entity
WHERE rn = 1
  AND (:cursor_rank IS NULL OR (coalesce(rank, -1), id) < (:cursor_rank, :cursor_id))
ORDER BY coalesce(rank, -1) DESC, id DESC
LIMIT 20;
```

- **Gộp:** mỗi entity hiện một lần trên toàn feed (giữ occurrence hạng cao nhất). `sibling_count > 1` → dòng "Có diễn biến mới", mở ra các occurrence còn lại.
- **"Mới nhất":** cùng khung, bỏ điều kiện điểm (gồm cả thẻ `score IS NULL` và thẻ chưa có `card`), sắp theo `(created_at, id)`.
- **"N mới từ lần trước":** đếm occurrence có `created_at > profile.last_seen_at`; client poll 60 giây, hiện pill, không tự chèn.
- **"Ẩn đã đọc":** loại occurrence có `read_1500` của profile.
- Thẻ thiếu `card` (chưa enrich xong) hiện tên + nguồn + nhãn "chưa đủ dữ liệu".

### 7.2. Ghi nhật ký hiển thị và đọc

Client dùng `IntersectionObserver` với ngưỡng 50% diện tích thẻ:
- `impression`: lần đầu thẻ đạt ngưỡng trong một phiên (mỗi occurrence tối đa 1 lần/phiên).
- `read_1500`: thẻ ở trên ngưỡng **liên tục** ≥ 1,5 giây (mỗi occurrence tối đa 1 lần/phiên).

Sự kiện gom theo lô, gửi `POST /api/events` mỗi 10 giây hoặc khi rời trang (`sendBeacon`). `idempotency_key = profile:session:type:occurrence`, server `ON CONFLICT DO NOTHING`.

### 7.3. Hiệu năng (RAD-022)

- Feed trang đầu render SSR, phần sau tải qua API (cursor).
- Font: 1 font variable + system fallback; JS client ≤ 150 KB gzip cho trang feed.
- Ảnh logo qua CDN, kích thước cố định.
- Hosting gần Việt Nam (Singapore) để TTFB < 300 ms; mục tiêu FCP < 2 giây trên 4G.

---

## 8. Thị trường của tôi, thay đổi và digest

### 8.1. Sinh `change_event`

| Nguồn | `kind` | `dedupe_key` | `strength` |
|---|---|---|---|
| Entity trong watchlist có occurrence mới | `new_occurrence` | `new_occurrence:<occurrence_id>` | theo `score`: ≥ 60 → 3, ≥ 30 → 2, còn lại 1 |
| Sự kiện của công ty được theo dõi, LLM gắn nhãn đổi giá / ra tính năng lớn | `price_change` / `big_launch` | `<kind>:<occurrence_id>` | 3 |
| `topic_mention.complaint_mentions` của một đối thủ tuần này ≥ 2× trung bình 4 tuần trước và ≥ 5 | `complaint_spike` | `complaint_spike:<topic>:<entity>:<week>` | 3 |
| Sản phẩm được theo dõi có occurrence `traction_jump` | `traction_jump` | `traction_jump:<occurrence_id>` | 2 |

`change_event` sinh theo entity, không theo người. Người nhận được tính lúc dựng digest:
- Watch **entity** → mọi change_event của entity đó.
- Watch **ngách** → change_event `new_occurrence` có `strength = 3` của entity trong ngách.
- Watch **từ khoá** (GĐ2) → khớp full-text trên `what_vi`, `pain_vi`, `body_vi`, tên topic.

### 8.2. Dựng và gửi digest

```
mỗi giờ, với profile có digest_confirmed_at IS NOT NULL, digest_hour = giờ hiện tại (ICT), đến hạn theo digest_freq:
  INSERT digest_run(profile, channel, scheduled_for) ON CONFLICT DO NOTHING   -- chỉ một worker giành được
  items = change_event của các mục đang theo dõi
          WHERE created_at > lần gửi thành công trước
            AND id NOT IN (change_event_ids của các digest đã gửi)
  nếu không có item nào strength ≥ 2 → status = skipped (nguyên tắc 6)
  lấy tối đa 5 item theo strength, rồi theo thời gian; ít hơn 5 thì gửi ít hơn (không độn tin chung)
  mỗi item 1 dòng + link /d/<digest_run_id>/<i>
  gửi với idempotency key = digest_run.id; status = sent, ghi change_event_ids
```

- `/d/:run/:i` ghi `event_log(type=digest_click, ref_kind=digest, ref_id=run)` rồi chuyển tới trang đích. **Không** đi qua `/r/:code`, nên không cộng lượt giới thiệu.
- Người mới chưa theo dõi gì: digest đầu tiên chỉ gửi khi đã chọn ngách và ngách có occurrence `strength = 3`.
- **Mục "Nỗi đau tuần này" (RAD-025, GĐ1):** người biên tập soạn trong trang admin một bản ghi `editorial_pick(week, position, title_vi, quote_vi, source_url, niche_ids)`, tối đa 3 mục/tuần. Digest đầu tiên của mỗi tuần (theo `digest_freq`) chèn các mục cùng ngách với profile, đặt sau phần thay đổi; mục này **đủ điều kiện gửi** kể cả khi không có `change_event` nào (nội dung biên tập, không phải độn tin). Link đi qua `/d/:run/:i` như mọi dòng khác, nên lượt bấm từng mục đo được.

| Kênh | Cách gửi | GĐ |
|---|---|---|
| Email | Nhà cung cấp email giao dịch (Resend/SES/Postmark); double opt-in đặt `email_verified_at` + `digest_confirmed_at`; pixel mở | GĐ1 |
| Zalo | Zalo OA: ZNS theo mẫu đã duyệt, hoặc tin tư vấn trong khung 48 giờ sau khi người dùng nhắn OA; người dùng follow OA → `digest_confirmed_at` | GĐ2 — *cần kiểm tra điều kiện duyệt mẫu ZNS và chi phí mỗi tin* |
| Cảnh báo tức thì (RAD-027) | Như trên, chỉ với `strength = 3`, tối đa 2 lần/ngày | GĐ2 |

### 8.3. Gợi ý theo dõi (RAD-023)

- Entity có ≥ 2 `read_1500` hoặc `open_detail` của profile mà chưa theo dõi.
- Ngách chiếm nhiều lượt đọc nhất trong 14 ngày nếu chưa theo dõi.
- 5 đối thủ phổ biến (nhiều watch nhất) trong ngách đã chọn.

Hiện trong tab "Thị trường của tôi" và sau khi bấm Theo dõi một mục.

---

## 9. Hỏi và Giả thuyết

### 9.1. Hỏi về tin/sự kiện (RAD-028, GĐ1)

- Ngữ cảnh: `headline_vi`, `body_vi`, nội dung các `occurrence_source` (đã lấy lúc ingest), entity liên quan.
- 5 câu gợi ý cố định: *Vì sao quan trọng · Ai hưởng lợi · Tiếp theo là gì · Rủi ro · Phân tích từng ý*.
- Trả lời stream, kèm nguồn; cache theo `(occurrence_id, preset)` — câu gợi ý trả từ cache cho mọi người.
- Giới hạn: khách 5 câu/ngày, tài khoản 30 câu/ngày.

### 9.2. Pipeline báo cáo giả thuyết (RAD-029–RAD-032, GĐ2)

Job bất đồng bộ, hiển thị 8 bước có tên và ghi rõ "tiến trình ước lệ":

| Bước | Việc |
|---|---|
| 1. Hiểu yêu cầu | LLM tách: sản phẩm/ý tưởng, người mua, thị trường, giả định chính |
| 2. Dữ liệu cầu nội bộ | Tìm topic + signal liên quan (embedding + full-text): số người nhắc, xu hướng 8 tuần (`topic_week`), câu trích ẩn danh |
| 3. Đối thủ nội bộ | Tìm entity sản phẩm/công ty liên quan trong Radar |
| 4. Tìm kiếm web | 10–20 truy vấn song song qua search API (Exa/Tavily/Brave) |
| 5. Tìm số liệu then chốt | Trích KPI, quy mô thị trường, giá |
| 6. Phản biện | Sinh lập luận phản bác, kiểm tra từng số liệu có nguồn không |
| 7. Viết báo cáo | JSON theo §9.3 |
| 8. Hoàn thiện | Kiểm tra: mọi số liệu có nguồn hoặc nhãn "ước tính"; verdict khớp lập luận |

### 9.3. Cấu trúc báo cáo (`hypothesis_run.report`)

```json
{
  "header": {"title": "...", "query": "..."},
  "kpis": [{"label": "...", "value": "...", "caption": "giới hạn của số liệu"}],
  "summary": {"mainConclusion": "...", "whatItIs": "...",
              "pains": [{"lead": "...", "detail": "..."}],
              "evidenceFor": [...], "evidenceAgainst": [...]},
  "internalDemand": {"topics": [{"slug": "...", "name": "...", "distinctAuthors7d": 47, "growth": 3.1}],
                     "quotes": ["..."], "note": "dữ liệu từ cộng đồng công khai tiếng Việt"},
  "market": {"rows": [{"segment": "vn_tam|vn_sam|vn_som", "value": "...", "basis": "nguồn | ước tính"}],
             "vnFit": {"bullets": [...], "conclusion": "..."}},
  "competitors": [{"company": "...", "role": "trực tiếp|gián tiếp", "website": "...",
                   "metrics": "...", "localAnalog": "..."}],
  "verdict": {"potential": "investigate|watch|pass",
              "factors": [{"factor": "audience|growth|competition|demand", "assessment": "..."}],
              "scenarios": [{"name": "...", "potential": "..."}]},
  "sources": [{"title": "...", "url": "..."}],
  "disclaimer": "..."
}
```

Khối `internalDemand` là **khác biệt so với Disrupt Radar**: báo cáo dùng dữ liệu cầu thật của Radar, không chỉ tìm kiếm web.

- **Quota (RAD-032):** khách 1 báo cáo, tài khoản 3/tháng; vượt thì đưa vào danh sách chờ Radar Pro.
- **Feedback:** Đồng ý/Không đồng ý + lý do lưu vào `hypothesis_run`, dùng làm bộ đánh giá prompt.
- **Chia sẻ:** bật chia sẻ → sinh `share_slug`, trang công khai `/gia-thuyet/[share_slug]`.
- **Xuất file (RAD-031):** PDF từ print stylesheet của trang báo cáo (worker render bằng headless Chromium khi bấm "Tải PDF"); Markdown sinh từ JSON.
- **Chế độ chụp (RAD-037):** `?capture=1` ẩn điều hướng, cố định khổ 1200×630 / 1080×1350 cho từng khối (KPI, verdict, câu trích) để chụp làm nội dung marketing. Báo cáo mẫu do team tạo bằng tài khoản nội bộ.

---

## 10. SEO, chia sẻ và giới thiệu

### 10.1. Route công khai (SSR/ISR)

| Route | Nội dung | Làm mới |
|---|---|---|
| `/` | Feed "Nổi bật" | ISR 10 phút |
| `/san-pham/[entity.slug]` | Entity sản phẩm: thẻ, số liệu, lịch sử occurrence | ISR 6 giờ + revalidate khi có occurrence mới |
| `/cong-ty/[entity.slug]` | Entity công ty: tuyển dụng, gọi vốn, danh sách sự kiện (link tới `/su-kien/…`) | như trên |
| `/su-kien/[occurrence.slug]` | Một tin thị trường + "Hỏi" | ISR 1 giờ |
| `/noi-dau/[entity.slug]` | Topic: tên, câu trích, biểu đồ 8 tuần, đối thủ hay nhắc (GĐ2) | revalidate khi tính lại `topic_week` |
| `/nganh/[niche]` | Trang ngách: top tuần | ISR 1 giờ |
| `/tong-hop/[slug]` | Bài tổng hợp: "Top 5 nỗi đau SME Việt về AI tuần 48" (RAD-035, GĐ2) | sinh hằng tuần |
| `/gia-thuyet/[share_slug]` | Báo cáo giả thuyết đã bật chia sẻ (GĐ2) | khi tạo |

- Mỗi trang là canonical của chính nó. Occurrence của làn sản phẩm/đầu tư/nỗi đau không có trang riêng; `occurrence.slug` dùng làm anchor (`/san-pham/abc#<slug>`).
- Mỗi trang có `title`, `description`, `canonical`, dữ liệu có cấu trúc (`Article`/`Organization`/`SoftwareApplication`).
- `sitemap.xml` chia theo loại, sinh lại mỗi giờ; `robots.txt` cho phép tất cả trang công khai.
- Slug cũ (`entity_slug_history`, `entity.merged_into`): `301` tới slug hiện hành.

### 10.2. Ảnh chia sẻ (RAD-034)

Route `/og/[kind]/[id].png` render bằng Satori/`next/og`: tên, 2 dòng thẻ, huy hiệu, logo Radar. Sinh lúc có occurrence mới, lưu object storage, cache CDN.

### 10.3. Chia sẻ và giới thiệu (RAD-036)

- Nút chia sẻ tạo link `/r/[code]?to=/san-pham/abc` → ghi `event_log(type=page_view, ref_kind=referral, ref_id=code)`; chỉ cộng `referral.clicks` khi người truy cập khác chủ mã; rồi chuyển hướng.
- Người được giới thiệu đăng ký → `profile.referred_by`, `referral.signups++`.
- Hệ số chia sẻ: xem §13.

---

## 11. Tài khoản

| Việc | Cách làm |
|---|---|
| Khách (RAD-038) | Lần đầu vào: tạo `profile(kind=guest)`, cookie httpOnly `rd_profile`, hết hạn 30 ngày, gia hạn khi hoạt động |
| Đăng nhập (RAD-039) | Auth.js: Google (GĐ1), Zalo OAuth (GĐ2), magic link email. Danh tính đã có (UNIQUE `google_sub`/`zalo_id`/email) → đăng nhập vào user đó, không tạo mới |
| Mời đăng nhập (RAD-040) | Client hiện lời mời khi bấm Lưu / Theo dõi / Bật digest, hoặc khách còn ≤ 5 ngày |
| Onboarding (RAD-041) | Sau 3 `read_1500`: sheet chọn 1–3 ngách + gợi ý 5 đối thủ phổ biến trong ngách (§8.3) |

**Chuyển lịch sử khách sang tài khoản** — một transaction, chạy lại được:

```
BEGIN
  INSERT INTO watch(profile_id, …)    SELECT :user, … FROM watch    WHERE profile_id = :guest ON CONFLICT DO NOTHING
  INSERT INTO reaction(profile_id, …) SELECT :user, … FROM reaction WHERE profile_id = :guest ON CONFLICT DO NOTHING
  DELETE FROM watch, reaction WHERE profile_id = :guest
  UPDATE event_log, ask_thread, hypothesis_run SET profile_id = :user WHERE profile_id = :guest
  waitlist: user chưa có → chuyển; đã có → giữ của user, gộp topic_entity_ids
  niches: user rỗng → lấy của guest; ngược lại hợp hai tập (tối đa 3, ưu tiên của user)
  digest_*: giữ của user nếu đã bật; nếu chưa → lấy của guest (vẫn cần xác nhận kênh)
  referred_by: giữ giá trị đầu tiên khác NULL
  UPDATE profile SET merged_into = :user WHERE id = :guest
COMMIT
→ đặt lại cookie rd_profile = :user
```

Request đến với cookie của guest đã `merged_into` → chuyển sang user và đặt lại cookie.

---

## 12. Cầu nối sang Pipeline (RAD-042–RAD-044, GĐ2)

```
waitlist_click → form:
  bắt buộc: bán gì · cho ai
  tuỳ chọn (một màn, ≤ 30 giây): công ty · vai trò · hiện tìm khách bằng cách nào
                                · khó nhất khi tìm khách là gì · mức gấp (cần ngay / vài tháng tới / đang tìm hiểu)
```

**Chấm đủ chuẩn (qualified):**

| Thành phần | Cách chấm | Thang |
|---|---|---|
| `icp_fit` | +1 bán B2B hoặc B2C giá trị cao · +1 khớp beachhead (tư vấn AI/automation, SaaS B2B) · +1 vai trò chủ/quản lý hoặc sales/marketing | 0–3 |
| `pain_score` | LLM chấm `pain_now` + `acquisition_now`: 0 không nêu · 1 chung chung · 2 vấn đề cụ thể về tìm khách | 0–2 |
| `urgency_score` | cần ngay 2 · vài tháng tới 1 · đang tìm hiểu 0 | 0–2 |
| Hành vi | số `waitlist_click` · số watch · số `hypothesis_create` | đếm |

```
qualified    = icp_fit ≥ 2 AND pain_score ≥ 1 AND urgency_score ≥ 1
invite_score = 4·icp_fit + 3·pain_score + 3·urgency_score
             + 2·min(3, waitlist_clicks) + 1·min(10, watches) + 1·min(3, hypotheses)
```

- **Design partner:** mời 10–15 người `qualified` có `invite_score` cao nhất làm design partner trước khi xây GĐ3; phỏng vấn, chạy Pipeline bán thủ công, cập nhật `design_partner_status`.
- **Đo phễu:** waitlist → qualified → design partner active → workspace hoạt động (GĐ3) → trả phí.
- Khi vào GĐ3: `profile` được nâng thành `tenant` (KIEN-TRUC-NEN-TANG §2.2), topic họ đã bấm thành truy vấn ban đầu của `project`.

**Cầu nối thứ hai — doanh nghiệp nhận trang (RAD-055):** nút "Đây là sản phẩm của tôi" → `entity_claim(status = pending)` → gửi mã xác minh tới email có tên miền khớp `entity.domain` → `verified`, trang hiện huy hiệu "Đã xác minh". Chủ trang thấy các `topic_mention` nhắc tới entity của mình và của đối thủ cùng ngách, kèm lời mời vào danh sách chờ (cùng form và cùng cách chấm ở trên; `waitlist.source = 'claim'` để đo riêng phễu này). Chủ trang không sửa được điểm, nhãn hay câu trích.

---

## 13. Chỉ số sản phẩm (RAD-046, RAD-047)

Tất cả tính từ `event_log`, job `metrics_rollup` chạy mỗi đêm. Tuần = thứ Hai–Chủ nhật theo giờ Việt Nam. Đơn vị đếm là **profile khác nhau** (sau khi gộp guest), trừ khi ghi khác.

| Chỉ số (PRD §5.2) | Tử số | Mẫu số | Cửa sổ |
|---|---|---|---|
| WAU | profile có ≥ 1 phiên với ≥ 3 `read_1500` **hoặc** ≥ 1 `digest_open` | — | tuần |
| WAU có watchlist | WAU có ≥ 3 watch tại cuối tuần | — | tuần |
| Giữ chân tuần 4 | profile của cohort còn là WAU ở tuần thứ 4 | profile có `read_1500` đầu tiên trong tuần cohort | cohort theo tuần |
| Tỷ lệ bấm digest (**cổng**) | `digest_run` có ≥ 1 `event_log(type=digest_click)` | `digest_run` status `sent` | tuần |
| Tỷ lệ mở digest (chỉ theo dõi) | `digest_run` có `opened_at` | `digest_run` status `sent` | tuần |
| Độ sâu phiên | **trung vị** số `read_1500` mỗi `session_id` | — | tuần |
| Đào sâu | WAU có `ask` hoặc `hypothesis_create` | WAU | tuần |
| Bấm "Xem N người đang hỏi" | profile có ≥ 1 `waitlist_click` | profile có ≥ 1 `impression` trên occurrence làn demand | tuần |
| Hệ số chia sẻ | profile **mới** có phiên đầu tiên `ref_kind=referral` | WAU | tuần |
| Danh sách chờ đủ chuẩn | waitlist `qualified` | — | luỹ kế |
| Thẻ có điểm | occurrence có `impression` và `score IS NOT NULL` | occurrence có `impression` | tuần |
| Tín hiệu mới mỗi ngày | occurrence theo `created_at`, theo làn và nguồn | — | ngày |

Dashboard nội bộ: một trang admin trong app, đọc bảng rollup. Độ trễ giao diện (RAD-048): client gửi `event_log(type=ui_latency)` khi hành động > 250 ms.

---

## 14. API

```
# Feed và nội dung
GET  /api/feed?lane=&niche=&audience=&source=&strong=1&sort=featured|newest&hideRead=1&cursor=
GET  /api/feed/new-count?since=
GET  /api/entities/:slug                    # entity + card + occurrence history + metrics
GET  /api/market-events/:slug               # occurrence sự kiện + nguồn
GET  /api/topics/:slug                      # GĐ2: topic + quotes + topic_week 8 tuần + N người

# Người đọc
POST /api/events                            body: [{type, occurrenceId?, entityId?, props, idempotencyKey}]
POST /api/reactions                         body: {occurrenceId, kind, cleared?}
GET  /api/watch · POST /api/watch · DELETE /api/watch/:id
GET  /api/watch/suggestions                 # §8.3
GET  /api/my-market?cursor=                 # GĐ2: dòng thời gian change_event của watchlist
PATCH /api/profile                          body: {niches?, digestChannel?, digestFreq?, digestHour?}
POST /api/digest/confirm                    # double opt-in

# Hỏi và giả thuyết
POST /api/ask                               body: {occurrenceId, preset?|question}   → stream
POST /api/hypotheses                        body: {query}   → {id}
GET  /api/hypotheses/:id                    # trạng thái + báo cáo
POST /api/hypotheses/:id/feedback           body: {verdict: agree|disagree, reason?}
POST /api/hypotheses/:id/share              → {shareSlug}
GET  /api/hypotheses/:id/export?format=pdf|md

# Cầu nối Pipeline
POST /api/waitlist                          body: {topicSlug?, sellsWhat, sellsTo, company?, role?, acquisitionNow?, painNow?, urgency?}

# Công khai
GET  /r/:code?to=                           # chia sẻ / giới thiệu
GET  /d/:runId/:i                           # click từ digest
GET  /og/:kind/:id.png
GET  /sitemap.xml · /robots.txt

# Nội bộ
GET  /admin/metrics · POST /admin/sources/:id/toggle · GET /admin/waitlist
```

---

## 15. Triển khai

| Thành phần | Chọn | Ghi chú |
|---|---|---|
| Web | Next.js (App Router, RSC), TypeScript | SSR/ISR cho SEO; PWA + Web Share Target (GĐ2) |
| Worker | Node + bảng `job` trong SQLite | Cùng repo, chạy process riêng, cùng máy với file DB |
| DB | SQLite (WAL) + `sqlite-vec` + FTS5 ([`01-nen-tang.md`](01-nen-tang.md) §8.2) | Một file cho Radar và lớp thu thập dùng chung |
| LLM | Adapter OpenAI-compatible (đã có `llm.js`): model rẻ cho enrich/nhãn; model mạnh hơn cho Hỏi và Giả thuyết | Ghi `cost_event` mỗi lần gọi |
| Embedding | EmbeddingGemma 2 (270M), llama.cpp tại chỗ; reranker `bge-reranker-v2-m3` cũng chạy llama.cpp ([`01-nen-tang.md`](01-nen-tang.md) §8.2) | Model khởi đầu; giữ hay đổi theo bộ 200 câu gán nhãn (§17 #3) |
| Search API | Exa / Tavily / Brave (một nhà cung cấp) | Cho Giả thuyết |
| Email | Resend / SES / Postmark | Digest GĐ1 |
| Zalo | Zalo OA + ZNS | GĐ2 |
| Lưu trữ file | S3-compatible | Ảnh OG, logo, PDF báo cáo |
| Hosting | Gần Việt Nam (Singapore) | Mục tiêu TTFB < 300 ms từ VN |

### 15.1. Ước tính chi phí vận hành *(ước tính, đo lại khi GĐ1 chạy ổn định)*

| Hạng mục | Giả định | $/ngày |
|---|---|---|
| Enrich thẻ | ~300 entity mới/ngày × ~2k token | 0,10–0,50 |
| Tóm tắt sự kiện | ~60 tin/ngày × ~3k token | 0,05–0,30 |
| Nhãn nhu cầu (GĐ2) | ~3.000 bình luận/ngày, gom 20/lần gọi | 0,10–0,40 |
| Embedding (GĐ2) | ~3.000 bình luận/ngày | < 0,05 |
| Thu thập qua provider | Tin tuyển dụng + nhóm FB | 1–5 |
| Hỏi | Cache câu gợi ý; ~200 câu tự do/ngày | 0,20–1,00 |
| Giả thuyết | ~$0,10–0,40/báo cáo × số báo cáo | theo quota |
| Hosting, DB, email | Cố định | 3–8 |

Tổng GĐ1 khoảng **$5–15/ngày**, chưa gồm Giả thuyết. Chi phí không tăng theo số người đọc (trừ Hỏi, Giả thuyết, digest), vì nội dung sinh một lần.

### 15.2. Kiểm thử bắt buộc

| Nhóm | Kiểm thử |
|---|---|
| Chạy lại / song song | Chạy job `occurrence`, `change`, `digest` hai lần và song song → không occurrence trùng, không vượt giới hạn cửa sổ, không gửi digest trùng |
| Thiếu dữ liệu | Entity thiếu chỉ số lực kéo / `vn_fit=unknown` / chưa có `card` → `score` và `coverage` đúng §5.3, thẻ vẫn hiện ở "Mới nhất" |
| Feed | Phân trang qua nhiều trang khi đang đọc → không lặp entity, không mất thẻ; bộ lọc nguồn/đối tượng/tín hiệu mạnh |
| Gộp tài khoản | Guest và user cùng watch một entity; đăng nhập hai lần; request cũ mang cookie guest |
| Chủ đề | Tách/gộp topic → `topic_week` 8 tuần tính lại, slug cũ 301, N người không đếm người chỉ than phiền |
| Chỉ số | Một người bấm nhiều lần → tỷ lệ bấm ≤ 100%; click digest không cộng giới thiệu |

---

## 16. Thứ tự xây

Thứ tự theo phụ thuộc kỹ thuật, không gắn thời hạn. Chuyển giai đoạn theo cổng ở PRD §12.

### 16.1. Giai đoạn 1

| Khối | Việc | Yêu cầu PRD |
|---|---|---|
| **1. Hợp đồng dữ liệu** | Schema §3.2 (gồm `score_inputs`, `occurrence_source`, slug occurrence, `metric_snapshot` theo ngày, mọi khoá UNIQUE/idempotency) · kiểm thử §15.2 nhóm "chạy lại" và "thiếu dữ liệu" | RAD-006 · RAD-008, RAD-012 |
| **2. Nội dung** | Adapter PH, Trendshift/GitHub, HN, Hugging Face, RSS sự kiện, RSS startup VN · enrich + kiểm tra · score + coverage · `evidence_rollup` (§5.4) · quy tắc occurrence · adapter tuyển dụng + gọi vốn · bộ mẫu `card_eval` | RAD-001–RAD-003, RAD-005, RAD-007 · RAD-009–RAD-011, RAD-014 · RAD-050–RAD-053 · RAD-056 |
| **3. Đọc** | Feed "Nổi bật"/"Mới nhất" + bộ lọc · trang entity/sự kiện SSR + sitemap + OG · chi tiết thẻ · `event_log` + impression/đọc 1,5 giây · reaction | RAD-015–RAD-017, RAD-019–RAD-022 · RAD-013 · RAD-033, RAD-034 · RAD-046 |
| **4. Giữ chân** | Guest + Google + gộp tài khoản · watchlist (entity, ngách) + gợi ý + change_event · digest email (double opt-in) · Hỏi · onboarding · referral · dashboard admin | RAD-038–RAD-041 · RAD-023, RAD-025 · RAD-028 · RAD-036 · RAD-047–RAD-049 |

### 16.2. Giai đoạn 2

| Khối | Việc | Yêu cầu PRD |
|---|---|---|
| **1. Corpus cầu** | Adapter nhóm FB/YouTube/Voz vào `signal` · nhãn nhu cầu · chọn model embedding · `gtrends@official` nếu D10 = có | RAD-004 · RAD-054 |
| **2. Chủ đề** | Gom chủ đề + lịch sử gán + `topic_week` + `topic_mention` · điểm topic · câu trích · trang `/noi-dau` · làn Nỗi đau | RAD-018 |
| **3. Thị trường của tôi** | Watchlist từ khoá + chủ đề · tab Thị trường của tôi · cảnh báo tức thì · digest Zalo · đăng nhập Zalo | RAD-023, RAD-024, RAD-026, RAD-027 · RAD-039 |
| **4. Đào sâu và cầu nối** | Giả thuyết (8 bước, báo cáo, quota, feedback, chia sẻ, xuất file, chế độ chụp) · "Xem N người đang hỏi" + danh sách chờ + chấm đủ chuẩn · design partner · trang tổng hợp tuần · gói thầu | RAD-029–RAD-032 · RAD-042–RAD-044 · RAD-035, RAD-037 · RAD-002 |
| **5. Vòng đời chủ đề và nhận trang** | `evidence_rollup` cho entity topic · `entity_claim` + xác minh email tên miền + phễu `source = 'claim'` | RAD-051 (chủ đề) · RAD-055 |

---

## 17. Quyết định còn mở

| # | Câu hỏi | Cách chốt | Chốt trước khi |
|---|---|---|---|
| 1 | Nguồn RSS startup/công nghệ Việt Nam cụ thể | Lập danh sách 10–20 nguồn, đo chất lượng; **thử thêm GDELT** (kiểm xem có bài tiếng Việt và có dịch không) | Viết adapter RSS VN (khối 2 GĐ1) |
| 2 | Lấy tin tuyển dụng: provider hay tự crawl | Theo giá và độ ổn định của actor | Viết adapter tuyển dụng (khối 2 GĐ1) |
| 3 | Model embedding tiếng Việt | Đo trên 200 câu gán nhãn | Khối 2 GĐ2 |
| 4 | Ngưỡng gom chủ đề (0,80 / 0,75) | Giá trị khởi đầu, chỉnh bằng kiểm tra tay 50 topic | Mở làn Nỗi đau cho người đọc |
| 5 | Zalo: ZNS (mẫu duyệt, tính phí) hay chỉ tin OA trong khung 48 giờ | Kiểm tra điều kiện Zalo | Khối 3 GĐ2 |
| 6 | Search API cho Giả thuyết | Chọn theo chất lượng kết quả tiếng Việt + giá | Khối 4 GĐ2 |
| 7 | Đường dẫn tiếng Việt có dấu hay không dấu | Mặc định không dấu (`/noi-dau/`) | Khối 3 GĐ1 |
| 8 | Nguồn đo lượt truy cập web (SimilarWeb hoặc tương đương) hay bỏ chỉ số này | Theo giá và độ phủ với sản phẩm nhỏ | Đưa traffic vào điểm/huy hiệu |
| 9 | Google Trends API alpha: được cấp quyền chưa, lượng tìm VN có đủ không (ROADMAP D10) | Nộp đơn ngay; thử 30 tên chủ đề/thực thể | Khối 1 GĐ2 |
| 10 | Giá trị khởi đầu của `source_config.credibility` và trọng số `evidence_score` | Đặt theo nguồn, chỉnh bằng `card_eval` | Khối 2 GĐ1 |

---

## 18. Nhật ký sửa đổi

### 1.3 (30/11/2026) — bằng chứng, vòng đời, nguồn bổ sung

Khớp PRD 4.4 nhóm J (RAD-050–RAD-056): `occurrence` thêm `evidence_families`, `lifecycle`, `evidence_confidence`, `evidence_score`; `card.next_vi`; `source_config.source_family`, `credibility`; bảng `card_eval`, `entity_claim`; §5.4 mới; adapter `hf@api`, `gtrends@official`; cầu nối thứ hai ở §12; khối 5 GĐ2 ở §16.2; §17 #1 thêm GDELT, thêm #9, #10. Không đổi số mục cũ.

### 1.1 (29/11/2026) — theo review opencode và chỉ đạo bỏ thời hạn

| Phát hiện | Sửa |
|---|---|
| P0 hợp đồng điểm thiếu | `occurrence.score_inputs` có schema theo làn và trường bắt buộc; `vn_fit=unknown` bỏ thành phần, chia lại trọng số; định nghĩa phân vị lực kéo (§5.3) |
| P0 cổng GĐ1 đo tuần 4 | Sửa ở PRD §12: cổng mở GĐ2 không dùng giữ chân tuần 4; giữ chân tuần 4 thành cổng trước GĐ3 |
| P1 feed ẩn thẻ, lỗi phân trang | `LEFT JOIN LATERAL card`; gộp entity bằng `ROW_NUMBER` trước phân trang; keyset cursor + `as_of` (§7.1) |
| P1 UNIQUE và idempotency | `source_event_key`, khoá advisory cho giới hạn cửa sổ; khoá cho `metric_snapshot`, `change_event`, `digest_run` (§3.2, §5.2, §8) |
| P1 nguồn của occurrence | Bảng `occurrence_source`; bộ lọc nguồn/đối tượng/tín hiệu mạnh (§3.2, §7.1) |
| P1 dữ liệu huy hiệu | `metric_snapshot` theo ngày có `stars_gained`, `trending_rank`; traffic không dùng cho tới khi có nguồn (§4, §17 #8) |
| P1 thẻ và route sự kiện | `pain_vi` có thể `NULL`; `consequence_vi` cho sự kiện/đầu tư; `occurrence.slug` cho `/su-kien/` (§5.1, §10.1) |
| P1 gộp tài khoản | UNIQUE danh tính; transaction `ON CONFLICT`; chuyển đủ dữ liệu; đặt lại cookie (§11) |
| P1 "N người đang hỏi" | `author_key` theo nền tảng; chỉ đếm seeking/pricing/comparison (§3.1, §6.5) |
| P1 lịch sử chủ đề | `signal_embedding`, `topic_centroid`, `topic_member` có `valid_from/valid_to`, `topic_week` tính lại, `topic_mention` (§3.2, §6) |
| P1 digest | Chỉ gửi kênh đã xác nhận; route `/d/` riêng; không độn tin chung (§8.2) |
| P1 đơn vị chỉ số | Bảng tử số/mẫu số/cửa sổ; định nghĩa `impression` (§7.2, §13) |
| P1 phễu đo tò mò | Form danh sách chờ thêm công ty/vai trò/vấn đề/mức gấp; `qualified` + `invite_score`; 10–15 design partner trước GĐ3 (§12) |
| P2 R-xx/API thiếu | Gợi ý theo dõi (§8.3); xuất file, chế độ chụp (§9.3); `watch.id` (§3.2) |
| P2 phạm vi so với thời lượng | **Bỏ** — theo chỉ đạo, không còn thời hạn cho giai đoạn; §16 thành thứ tự xây theo phụ thuộc |
| Kiểm thử | Thêm §15.2 |
