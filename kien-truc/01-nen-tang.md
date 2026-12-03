# Kiến trúc 01 — Nền tảng: thu thập, corpus, chi phí

**Phiên bản:** 3.4 · **Ngày:** 03/12/2026 (§8.2: SQLite + `sqlite-vec` + FTS5, EmbeddingGemma 2 và reranker chạy llama.cpp, thay Postgres + `pgvector` + `pg-boss`) · **Trạng thái:** ✅ Có hiệu lực
**Vị trí:** phần chi tiết của [`../KIEN-TRUC.md`](../KIEN-TRUC.md) §2, §5.
**Phục vụ:** Radar (tầng 01) · Lens (tầng 02) · Pipeline (tầng 03) — lớp dùng chung.
**Liên quan:** [`../prd/04-nen-tang.md`](../prd/04-nen-tang.md) (yêu cầu nền tảng) · [`./02-radar.md`](./02-radar.md) · [`./03-phan-doan-va-hanh-dong.md`](./03-phan-doan-va-hanh-dong.md).

**Tài liệu này sở hữu:** xương sống dữ liệu và corpus · schema dùng chung · thu thập (§5) · enrichment (§6) · chi phí (§7) · triển khai (§8) · multi-tenancy (§9) · API nền tảng (§10) · mở rộng (§11) · di trú (§12) · lịch sử 2.x (§15).

**Không sở hữu:** bảng riêng tenant, judgment, NBA, vòng học → [`03-phan-doan-va-hanh-dong.md`](03-phan-doan-va-hanh-dong.md).

> **Quy ước trích dẫn:** `§x` là **tự tham chiếu** tới tài liệu này. Trích dẫn chéo luôn ghi rõ tên file — `KIEN-TRUC-PIPELINE §3.1`, ``../prd/02-lens.md` §5`.

---

## 1. Bốn nguyên tắc kiến trúc

Mọi quyết định kỹ thuật dưới đây đều suy ra từ bốn nguyên tắc này. Một thiết kế vi phạm bất kỳ nguyên tắc nào là sai.

**1. Một xương sống, nhiều lớp nhìn.**
Chỉ có **6 đối tượng dữ liệu và một vòng lặp**. Mọi tính năng là một *view* (đọc) trên đó. Thêm tính năng không được thêm đối tượng thứ bảy.

**2. Thu thập dùng chung, phán đoán riêng từng tenant.**
Dữ liệu công khai và nhãn khách quan (người thật? có đang bán gì không? loại sự kiện?) **giống nhau cho mọi khách**, nên chỉ cần thu thập và gán nhãn **một lần**. Chỉ phần *liên quan tới offer của ai* mới tính riêng.
**Ngoại lệ:** dữ liệu **thuộc về tenant** (fanpage của họ, nội dung họ chụp/forward) là riêng tenant, không bao giờ vào corpus dùng chung.

> **Chính xác về hào:** dữ liệu thô **không phải** hào, vì nó mua được (§5.6). Hào là **nhãn + outcome tích luỹ gộp giữa các tenant**, cộng với **độ phủ nguồn local**.

**3. LLM gán nhãn, code đếm và xếp hạng.**
LLM chỉ trả nhãn rời rạc. Mọi phép tính điểm, xếp hạng, chọn NBA và thực thi rào chắn là code thuần, có version, kiểm thử được.
**Nhãn nào phụ thuộc offer thì không được nằm ở lớp dùng chung.** "Đối thủ" là quan hệ với một offer cụ thể, nên thuộc judgment của từng dự án, không thuộc enrichment.

**4. Mọi nguồn đều có tầng, và mọi nguồn đều tắt được.** *(mới)*
Mỗi tín hiệu mang `source_tier` (🟢 green / 🟠 grey / capture). Mỗi nguồn có kill switch. **Sản phẩm phải vẫn chạy khi tắt toàn bộ nguồn grey.** Tầng 🔴 không tồn tại trong code: không adapter nào được phép đăng nhập.

---

## 2. Xương sống dữ liệu — 6 đối tượng

```
SIGNAL ──► PARTY ──► DECISION ──► ACTION ──► OUTCOME ──┐
   ▲                                                   │
   │                                                   ▼
   └───────────────── LEARNING ◄─────────────────────────┘
```

**Thay đổi ở 2.0:** `PERSON` đổi thành **`PARTY`** (`kind = person | organization`). Sự kiện kích hoạt (tuyển dụng, thầu, doanh nghiệp mới) là một loại **`SIGNAL`** có `subject` là một `PARTY` tổ chức. Nhờ vậy PRD 3.0 thêm được tổ chức và `warm_outreach` **mà không cần đối tượng thứ bảy**.

**Phân biệt hai loại bảng** để câu kiểm tra ở `../prd/03-pipeline.md` §13 không bị hở:

- **6 đối tượng xương sống:** là thứ *chảy qua vòng lặp*. Mọi tính năng mới phải là view của chúng.
- **Bảng phụ trợ:** `thread`, `enrichment`, `pipeline`, `weight`, `tenant`, `project`, `query`, `source_config`, `tenant_channel`, `tenant_identity`, `expertise_item`, `capture`, `tracked_link`, `thread_claim`, `outreach_ledger`, `limit_config`, `rate_limit_counter`, `decision_event`, `safety_incident`, `feature_suspension`, `notification`, `subscription`, `cost_event`, `cost_allocation`, `deletion_request`, `tombstone`. Đây là hạ tầng để xương sống chạy. Chúng **không phải** đối tượng nghiệp vụ mới.

**Quy tắc:** tính năng cần **đối tượng nghiệp vụ thứ bảy** thì không làm. Chỉ cần thêm bảng phụ trợ hoặc cột thì được.

### 2.1. Phạm vi tenant — quyết định thiết kế quan trọng nhất

| Dữ liệu | Phạm vi | Vì sao |
|---|---|---|
| `thread`, `signal`, `party` từ nguồn công khai (green/grey) | **Dùng chung** (`owner_tenant_id IS NULL`) | Giống nhau cho mọi tenant |
| `thread`, `signal`, `party` từ **fanpage của tenant** hoặc **capture** (paste, forward, share, extension) | **Riêng tenant** (`owner_tenant_id NOT NULL`) | Tenant có quyền xem, **không** đồng nghĩa được chia sẻ cho tenant khác |
| `enrichment` | Theo phạm vi của signal | "Có phải bot không" không phụ thuộc bạn bán gì |
| `decision`, `action`, `outcome`, `pipeline`, `decision_event`, `thread_claim`, `outreach_ledger`, `rate_limit_counter`, `expertise_item`, `tracked_link`, `safety_incident` | **Riêng tenant** (và theo `project_id` khi có) | Phụ thuộc offer; là dữ liệu kinh doanh của khách |
| `weight` | **Hai tầng:** prior dùng chung (ẩn danh, opt-in) + delta tenant | KIEN-TRUC-PIPELINE §4 |

> **Quy tắc cứng:** mọi truy vấn đọc `signal`/`thread`/`party` phải lọc `owner_tenant_id IS NULL OR owner_tenant_id = :tenant`. Cài ở tầng repository, có test riêng. Đây là lỗi rò dữ liệu dễ xảy ra nhất.
>
> **Ràng buộc cùng phạm vi (khoá ngoại):** bản ghi dùng chung **không được** tham chiếu bản ghi riêng tenant. Cụ thể: `signal.subject_party_id`, `party.org_party_id`, `signal.thread_id` phải trỏ tới bản ghi có cùng `owner_tenant_id` hoặc `owner_tenant_id IS NULL` (khi chính nó dùng chung thì đích phải dùng chung). Kiểm bằng trigger trong DB (SQLite có trigger `BEFORE INSERT/UPDATE`, §8.2). Trạng thái kiểu "đã từng phản hồi" **không** lưu trên `party`, mà suy ra từ `action`/`outcome` của đúng tenant.

### 2.2. Lược đồ — corpus, nhãn khách quan, tenant và cấu hình

```sql
-- ============ CORPUS: nguồn và cấu trúc ============
thread(
  id, platform, community, market, lang, url,
  kind,                         -- group_post | page_post | video | forum_thread | job_board | tender_list | captured
  source_id,                    -- FK source_config; NOT NULL
  source_tier,                  -- green | grey | capture
  title NULL,                   -- đã che PII; xoá cùng raw sau 30 ngày với nguồn grey/capture
  owner_tenant_id NULL,         -- NULL = dùng chung; NOT NULL = fanpage của tenant hoặc capture
  is_own_channel bool,          -- kênh của chính tenant (đổi luật loại "chủ kênh")
  created_at, rules_risk, rules_note,
  ads_prohibited bool,          -- cộng đồng cấm tự quảng cáo (khác rules_risk)
  latest_reply_at, node_count, checks jsonb, discovered_at,
  external_id,                  -- ID gốc trên nền tảng (post id, video id, URL chuẩn hoá)
  UNIQUE NULLS NOT DISTINCT (source_id, external_id, owner_tenant_id)   -- upsert, chạy lại không tạo trùng; SQLite: cột sinh external_key, owner_key (§8.2)
)

signal(                          -- bình luận, bài, hoặc sự kiện kích hoạt
  id, thread_id NULL, parent_id, depth, platform,
  kind,                         -- comment | post | job_post | tender | company_registration | funding
  subject_party_id,             -- người viết (hội thoại) hoặc tổ chức (sự kiện)
  author_handle, author_url,
  text NULL,                    -- NULL sau khi hết hạn thô (§5.5)
  quote,                        -- ≤ 300 ký tự, đã che PII, giữ bền
  created_at, url, market, lang, community,
  -- tín hiệu tính bằng code
  branch_latest_at, branch_velocity, reply_count,
  unanswered bool, metoo_count int, is_ask bool, is_op bool,
  is_metoo bool, metoo_parent_id NULL, -- "me too" kế thừa intent của cha − 1 (KIEN-TRUC-PIPELINE §3.1)
  event_key NULL,               -- khoá dedupe sự kiện: mã tin tuyển dụng / mã thầu / URL chuẩn hoá
  -- vòng đời
  first_seen_at, last_seen_at, new_on_recheck bool,
  raw_expires_at, purged_at, pii_masked bool,
  -- nguồn gốc (BẮT BUỘC, NOT NULL)
  source_id,                    -- FK source_config: khoá cho kill switch, purge, chi phí, segment
  source_tier, origin,          -- official_api | provider:apify | tenant_owned | capture:paste|bot|share|extension
  actor_id NULL,                -- actor provider đã trả về bản ghi này
  license_note, owner_tenant_id NULL,
  external_id, content_hash,
  UNIQUE NULLS NOT DISTINCT (source_id, external_id, owner_tenant_id)
)

party(                           -- người hoặc tổ chức
  id,                           -- hash(platform:handle) | hash(org:domain|tax_id|name)
  kind,                         -- person | organization
  platform NULL, handle NULL, display_name, profile_url,
  -- person
  role_self_stated, org_self_stated,
  org_party_id NULL,            -- CHỈ khi người đó tự nêu nơi làm việc
  identity_links jsonb,         -- CHỈ khi họ tự công khai liên kết
  -- organization
  website, tax_id NULL, normalized_name, industry, size_band, region,
  public_channels jsonb,        -- CHỈ kênh công khai của tổ chức: form, fanpage, email/hotline đã công bố
  owner_tenant_id NULL,
  first_seen_at, last_seen_at
  -- unique theo phạm vi: (owner_tenant_id, platform, handle) cho person;
  -- (owner_tenant_id, coalesce(tax_id, domain(website), normalized_name)) cho organization
)

-- ============ NHÃN KHÁCH QUAN (không phụ thuộc tenant) ============
enrichment(
  signal_id, party_id,
  is_human bool, is_promo bool,
  sells_something bool,         -- người này tự nêu đang bán/làm sản phẩm hoặc dịch vụ (khách quan)
  sells_what text NULL,         -- họ bán gì (tự nêu) — pass 2 dùng để xác định quan hệ với offer
  persona,                      -- asker | complainer | recommender | connector | practitioner | vendor | other
  authority int,                -- 0..3, chỉ từ vai trò tự nêu
  org_type,
  trigger_type NULL,            -- hiring_ai | hiring_digital | tender_software | new_company | funding | ...
  trigger_strength int NULL,    -- 0..3 (`../prd/02-lens.md` §5.2)
  topics text[],
  pii_found bool,
  model_version, prompt_version, computed_at
)

-- ============ TENANT VÀ CẤU HÌNH ============
tenant(                          -- = workspace (đơn vị tính tiền)
  id, name, segment,            -- A_ai_consulting | B_saas | other
  plan, notify jsonb,           -- {zalo, telegram, email, quiet_hours, max_per_day}
  prior_opt_in bool,            -- mặc định false (opt-in)
  hourly_cost numeric NULL,     -- đơn giá giờ khách tự khai, cho PIP-018
  cost_cap_usd_day numeric, cost_spent_usd_day numeric,
  created_at
)

project(                         -- = một offer; gói giá bán theo số project
  id, tenant_id, name,
  offer, target, competitors jsonb, hypotheses jsonb,
  markets jsonb, platforms jsonb,
  lane_ratio jsonb,             -- mặc định {conversation: 7, trigger: 3}
  channel_benchmarks jsonb,     -- [{channel, period, currency, spend, conversations|leads}] — cùng đơn vị với PIP-018
  created_at
)

query(                           -- đăng ký truy vấn, phục vụ thu thập dùng chung
  id, source_id, q, market, lang,
  owner_projects jsonb,
  coverage_from, coverage_to,   -- khoảng thời gian corpus đã phủ (cho backfill)
  interval_minutes int, last_run_at, enabled
)

source_config(                   -- kill switch + tầng (nguyên tắc 4)
  source_id,                    -- "fb_group@apify" | "fb_page@ppca" | "yt@official" | "fb_own_page@graph" | "capture:bot_zalo" | ...
  tier,                         -- green | grey | capture
  scope,                        -- shared | tenant (own-channel, capture: mỗi signal vẫn trỏ về source_id chung, phạm vi dữ liệu do owner_tenant_id quyết định)
  legal_register_ref,           -- mục trong sổ đăng ký pháp lý (PRD PLT-025); grey không có thì không bật được
  enabled bool, kill_reason, killed_at,
  actors jsonb,                 -- [primary, fallback, ...] — grey phải có ≥ 2
  recheck_hours int[], retention_days int,
  cost_cap_usd_day numeric,
  source_family NULL,           -- Radar: event | launch | conversation | search | adoption | commercial (02-radar.md §5.4)
  credibility numeric NULL,     -- Radar: 0..1, độ tin của nguồn khi tính evidence_score
  updated_at, updated_by
)

tenant_channel(                  -- kết nối own-channel (PLT-007)
  id, tenant_id, source_id,     -- "fb_own_page@graph"
  external_id,                  -- page_id
  token_encrypted, scopes text[], status,   -- active | revoked | error
  connected_at, revoked_at
)

tenant_identity(                 -- handle của chính tenant: loại "tác giả là tenant" (KIEN-TRUC-PIPELINE §3.1) và khớp posted (KIEN-TRUC-PIPELINE §3.7)
  tenant_id, platform, handle, verified_by,   -- oauth | user_declared
  UNIQUE (tenant_id, platform, handle)
)

limit_config(                    -- giá trị giới hạn PIP-006, có version
  version, platform, per_day, per_community_day, cooldown_minutes, active_from
)

feature_suspension(              -- tạm khoá tính năng theo workspace (sự cố an toàn > 5%)
  tenant_id, feature,           -- warm_outreach | hot_notify
  reason, started_at, until NULL, lifted_by NULL
)

subscription(tenant_id, plan, price, currency, period_start, period_end)   -- cho PIP-018

cost_allocation(cost_event_id, tenant_id, project_id, share numeric, usd numeric)   -- phân bổ phần chung

expertise_item(                  -- kho chuyên môn (PIP-007)
  id, tenant_id, kind,          -- case | faq | pricing | doc | link
  title, body, url, embedding vector NULL, created_at
)

capture(                         -- chụp 1 chạm (PLT-011, PLT-012)
  id, tenant_id, via,           -- paste | bot_zalo | bot_telegram | share | extension
  raw_payload NULL,             -- đã che PII TRƯỚC khi lưu; xoá sau 30 ngày (raw_expires_at)
  source_url NULL, thread_id NULL,
  source_visibility,            -- public | private_group
  attested_by_user bool, attested_at NULL,   -- bắt buộc với private_group (PRD PLT-011): là thành viên, chỉ dùng cho mình
  raw_expires_at,               -- 30 ngày; private_group: 7 ngày
  parsed_at, status
)

tracked_link(id, tenant_id, action_id, code, target_url, clicks int, first_click_at)

thread_claim(                    -- trần mỗi thread (PIP-008): giữ suất lúc HIỂN THỊ
  thread_id, tenant_id, decision_id,
  status,                       -- reserved | active | released
  reserved_at, expires_at,      -- reserved hết hạn sau 24 giờ nếu không accept
  UNIQUE (thread_id, tenant_id)
)

outreach_ledger(                 -- rào chắn warm_outreach (PIP-009)
  tenant_id, org_party_id, action_id,
  status,                       -- reserved (lúc accept) | posted | released
  reserved_at, posted_at
  -- kiểm "1 lần/30 ngày" trong transaction ghi (`BEGIN IMMEDIATE` ở SQLite, §8.2; advisory lock nếu chuyển Postgres): chống race xuyên ngày
)

rate_limit_counter(              -- slot / giới hạn ngày (PIP-006), theo limit_config hiện hành
  tenant_id, platform, community NULL, day,   -- community NULL = cấp nền tảng; day theo Asia/Ho_Chi_Minh
  reserved int, posted int, last_posted_at, limit_version,
  community_key GENERATED ALWAYS AS (ifnull(community, '')),   -- cột sinh, §8.2
  UNIQUE (tenant_id, platform, community_key, day)              -- biểu thức không được nằm trong PRIMARY KEY
)

decision_event(                  -- nhật ký hàng đợi, append-only (PLT-024)
  id, tenant_id, project_id, decision_id,
  event_type,                   -- served | opened | review_confirmed | accepted | edited_accepted | skipped | expired
  occurred_at, session_id, rank, lane, score, scoring_version, source_id,
  idempotency_key UNIQUE        -- served: hash(decision_id, session_id); opened: hash(decision_id, session_id, 'opened')
)
-- session: phiên = chuỗi sự kiện của một người dùng, ngắt khi không hoạt động > 30 phút (sinh ở client, server kiểm)

safety_incident(id, tenant_id, action_id, kind, source, occurred_at)  -- mod_deleted | banned | reported

notification(id, tenant_id, decision_id, channel, sent_at, opened_at)

cost_event(id, ts, run_id, tenant_id NULL, source_id, origin, actor_id, kind,   -- kind: acquire | llm | embed | notify | hosting
           quantity numeric, unit, unit_price numeric, usd numeric)

deletion_request(id, subject_ref_hash, received_at, due_at, status, completed_at, tombstone_hash,  -- PLT-021, due_at = +72 giờ
                 downstream jsonb)     -- {provider_dataset, llm_provider, backups_expire_at}: trạng thái xoá ở hệ thống ngoài

tombstone(hash, kind, reason, created_at)               -- xoá theo yêu cầu, chặn thu lại
```

### 2.3. Vòng lặp

```
SIGNAL ──(enrichment)──► PARTY ──(judgment theo tenant)──► DECISION
   ▲                                                         │
   │                                                         ▼
   │                                                      ACTION ──► OUTCOME
   │                                                         │      (tự ghi ưu tiên)
   └──── crawl / recheck / capture / own-channel webhook ────┘          │
                                                                        ▼
                                                                    LEARNING
                                                              (prior chung × delta tenant)
```

---

## 3. Sơ đồ thành phần

```
┌───────────────────────────────────────────────────────────────────┐
│ 1. ACQUISITION                                                    │
│  ┌ Dùng chung (không biết tenant) ───────────────────────────────┐ │
│  │ Query Registry → Scheduler → Adapters                         │ │
│  │   green: yt@official · fb_page@ppca · tender@muasamcong ·     │ │
│  │          search@exa · hn@algolia                              │ │
│  │   grey:  fb_group@apify · fb_page@apify · tiktok@apify ·      │ │
│  │          jobs@apify · voz@crawlee                             │ │
│  │ Source Control: source_config · health check · kill switch    │ │
│  └───────────────────────────────────────────────────────────────┘ │
│  ┌ Riêng tenant ─────────────────────────────────────────────────┐ │
│  │ Own-channel: Graph API + Page webhooks (token của tenant)     │ │
│  │ Capture Gateway: paste · bot Zalo OA/Telegram · share · ext.  │ │
│  └───────────────────────────────────────────────────────────────┘ │
├───────────────────────────────────────────────────────────────────┤
│ 2. CORPUS (SQLite)    thread · signal · party  (owner_tenant_id)  │
├───────────────────────────────────────────────────────────────────┤
│ 3. ENRICHMENT                                                     │
│    PII mask (code) → LLM pass 1 → is_human, sells_something,      │
│    persona, authority, trigger_type/strength, topics              │
│    Code → unanswered, metoo, heat, velocity                       │
├───────────────────────────────────────────────────────────────────┤
│ 4. JUDGMENT (riêng tenant, fan-out)                               │
│    Prefilter → LLM pass 2 (relation_to_offer, relevance,          │
│    intent|fit, pain, angle)                                       │
│    → Scoring 2 làn (code) → confidence + risk (code) → NBA (code) │
│    → Guardrails: thread_claim · outreach_ledger · daily slots     │
├───────────────────────────────────────────────────────────────────┤
│ 5. ACTION & OUTCOME (riêng tenant)                                │
│    draft (RAG trên expertise_item) · opener_style · anti-repeat   │
│    tracked link · posted/response detection · calendar webhook    │
│    → outcome → pipeline                                           │
├───────────────────────────────────────────────────────────────────┤
│ 6. LEARNING   tally → posterior (prior chung × delta) · bandit    │
├───────────────────────────────────────────────────────────────────┤
│ 7. DELIVERY & VIEWS                                               │
│    queue (2 làn) · context · pipeline · weekly · hiệu quả CP · GTM │
│    Notifier: Zalo/Telegram/email                                  │
└───────────────────────────────────────────────────────────────────┘
        │
        ▼
   Web app / PWA  ·  Bot Zalo/Telegram  ·  REST API  ·  (P2) MCP
```

**Ranh giới quan trọng:** các adapter dùng chung **không biết tenant nào tồn tại**. Đây là điều làm thu thập dùng chung khả thi. Own-channel và Capture **luôn biết tenant** và **luôn ghi `owner_tenant_id`**.

---

## 4. Luồng dữ liệu end-to-end

```
── NGUỒN ─────────────────────────────────────────────────────────────
[S] Query Registry gom truy vấn từ mọi tenant, dedupe
[S] Scheduler: chỉ chạy nguồn có source_config.enabled = true
        │ ước tính chi phí trước khi chạy (§5.6)
        ▼
[S] discover → expand (bung cây) → recheck (nhịp theo capabilities + tier)
[T] Own-channel: Page webhook / poll → signal (owner_tenant_id = T, is_own_channel)
[T] Capture: paste | forward bot | share | extension → LLM tách → signal (owner_tenant_id = T)
        │
        ▼
── CHUẨN HOÁ ─────────────────────────────────────────────────────────
[S] PII mask (code, regex SĐT/email VN) → ghi quote ≤ 300 ký tự
[S] Code-signals: unanswered, metoo, heat, velocity
[S] enrich.batch: LLM pass 1 trên node mới
        │
        ▼
── PHÁN ĐOÁN (fan-out mỗi tenant) ────────────────────────────────────
[T] prefilter (code) → LLM pass 2 (có relation_to_offer) → score theo làn (KIEN-TRUC-PIPELINE §3.1)
    → confidence + risk (KIEN-TRUC-PIPELINE §3.3) → verdict theo ngưỡng (KIEN-TRUC-PIPELINE §3.1) + reason
    → NBA (KIEN-TRUC-PIPELINE §3.4) → ghi decision (status = pending)
[T] GET /queue chỉ ĐỌC (không ghi gì, gọi lại bao nhiêu lần cũng được)
[Client] dòng thực sự hiện trên màn hình → POST /queue/impressions (idempotent theo decision+session)
    → decision_event: served + giữ suất thread_claim (reserved, 24 giờ, idempotent theo UNIQUE)
[T] Notifier (độc lập với hàng đợi): nba = reply_now → đẩy Zalo/Telegram/email, trừ khi feature_suspension
        │
        ▼
── NGƯỜI DÙNG ────────────────────────────────────────────────────────
[User] mở dòng (decision_event: opened)
[T] draft NGAY KHI MỞ: 2–3 action (status = suggested) × opener_style, RAG trên expertise_item,
    grounding check, anti-repetition (cả workspace); cache theo decision version
[User] xem / sửa một phương án (PATCH action, edited_by_user) → accept {action_id} | skip (skip_reason_code)
      accept chỉ hợp lệ khi verdict = act, hoặc review đã review_confirmed; chạy lại anti-repetition trên bản sửa
      accept: thread_claim → active; rate_limit_counter.reserved++; outreach_ledger reserved (nếu outreach)
[User] tự đăng
        │
        ▼
── KẾT QUẢ (tự ghi ưu tiên) ──────────────────────────────────────────
[S+T] recheck tìm câu của người dùng trong thread    → outcome: posted     (KIEN-TRUC-PIPELINE §3.7, nguồn hỗ trợ)
[S+T] recheck thấy có trả lời dưới câu đó           → outcome: responded  (KIEN-TRUC-PIPELINE §3.7)
[T]   hết 14 ngày sau posted, không phản hồi        → outcome: no_response (source = timeout)
[T]   /l/:code được click (P1)                     → outcome: clicked
[T]   webhook lịch (P1)                            → outcome: call
[User] bấm tay: call (beta) / deal / lost / wrong_person / sự cố / kênh riêng tư
        │
        ▼
[S+T] learn.update: posterior theo segment; bandit opener_style
```

---

## 5. Acquisition

### 5.1. Query Registry

- Mỗi dự án đăng ký truy vấn (sinh tự động từ offer + đối thủ + bản đồ cộng đồng, người dùng duyệt).
- Registry **dedupe** truy vấn trùng giữa các dự án thành `owner_projects[]`.
- Thu thập chạy **một lần cho mỗi truy vấn**. Tenant mới đăng ký một truy vấn đã có thì **không tốn thêm chi phí thu thập**.
- **Lấy bù 30 ngày (PIP-028):** khi dự án mới đăng ký, với mỗi truy vấn, so `query.coverage_from` với `now − 30 ngày`. Corpus đã phủ đủ thì dùng ngay; thiếu khoảng nào thì chạy `backfill` đúng khoảng đó (trần chi phí riêng). Dữ liệu thô đã purge vẫn còn `quote` + nhãn, đủ để chấm điểm.

### 5.2. Hợp đồng adapter

```ts
interface SourceAdapter {
  id: string                        // "fb_group@apify" · "yt@official" · "tender@muasamcong"
  tier: "green" | "grey"            // tầng 🔴 không có giá trị hợp lệ
  access: "official_api" | "provider" | "self_crawl"
  origin: string                    // ghi vào signal.origin
  requiresLogin: false              // kiểu literal: adapter cần đăng nhập không compile được
  enabled(cfg: SourceConfig): boolean
  seeds(query, ctx): Promise<Seed[]>
  expand(seed, ctx): Promise<ExpandResult>
  refresh(seed, ctx): Promise<ExpandResult>
  rules?(community, ctx): Promise<Rule[]>
  verify?(externalId, ctx): Promise<Status>
  capabilities(): Capabilities
  retentionDays: number
}

interface Capabilities {
  incremental: boolean
  fullTree: boolean
  rules: boolean
  survival: boolean
  authorMatch: boolean        // tìm được câu của một handle trong thread? (cho outcome tự ghi)
  maxNodesPerThread?: number
  costPerResult?: number
}

// Riêng tenant — không đi qua Query Registry
interface TenantChannelAdapter {
  id: string                        // "fb_own_page@graph"
  connect(tenantId, oauthCode): Promise<Connection>   // token mã hoá, tenant tự thu hồi được
  ingest(conn, since): Promise<ExpandResult>          // ghi owner_tenant_id
  webhook?(payload): Promise<ExpandResult>
}
```

**Vì sao cần `capabilities()`:** để hệ thống không nói dối về độ mới và chi phí. Scheduler đọc `incremental` để chọn nhịp quét lại, đọc `authorMatch` để biết nguồn nào hỗ trợ ghi outcome tự động. Nguồn không hỗ trợ thì UI hiện nút bấm tay thay thế.

Thêm nguồn hoặc đổi provider = thêm một file adapter + một dòng `source_config` + một mục ở `../prd/04-nen-tang.md` §4. **Không sửa lõi.**

### 5.3. Chính sách bung cây

| | Chính sách |
|---|---|
| Lọc trước | LLM triage 0–3; chỉ bung luồng `demand ≥ 1`. **Không** loại ở cấp thread chỉ vì người đăng là đối thủ |
| Số lượng | `max(minExpand=5, ceil(pending × 0.2))`, trần `maxExpandPerRun` |
| Độ sâu | Trần `maxNodesPerThread` |
| Lưu ý | "20%" là sàn, không phải trần |

**Loại ở cấp node, không ở cấp thread.** Phần bình luận dưới bài của đối thủ (kể cả fanpage đối thủ) thường là nơi **người mua tụ tập**. Chỉ loại bình luận của chính đối thủ/vendor.

**Kênh của chính tenant (`is_own_channel`):** không loại bình luận vì là "chủ kênh". Chỉ loại bình luận **của chính tenant**.

### 5.4. Lịch quét lại

| Tầng | Nhịp | Ghi chú |
|---|---|---|
| Green, incremental | 6 / 24 / 72 giờ | Luồng nóng (có trả lời trong 2 giờ) hạ xuống 15 phút nếu plan cho phép |
| Grey (snapshot) | 24 / 72 giờ | Dedupe bằng `content_hash`; ghi `degraded` |
| Own-channel | Realtime qua webhook; poll dự phòng 1 giờ | |
| Thread có action đang chờ outcome | Thêm mốc 24 giờ và 7 ngày sau `accepted_at` | Phục vụ phát hiện posted/responded |

Hết 72 giờ, thread chuyển sang trạng thái nguội, chỉ quét lại nếu có action đang chờ outcome.

### 5.5. Vòng đời dữ liệu (ràng buộc pháp lý — phải code)

| Dữ liệu | Ràng buộc | Cách xử lý |
|---|---|---|
| **Văn bản gốc từ grey** | Xoá sau **30 ngày** | `raw_expires_at = first_seen + 30d`; job `purge` đặt `text = NULL`, giữ `quote` + nhãn + link. **Trong cùng giao dịch** xoá dòng tương ứng ở bảng vector `vec0` và chỉ mục FTS5 (bảng ảo, không có khoá ngoại hay xoá dây chuyền; §8.2). Có test: sau `purge` không còn tìm thấy văn bản đó bằng KNN hay full-text |
| YouTube | Xoá/refresh trong 30 ngày | Sau 30 ngày xoá **cả `text` lẫn `quote`**; chỉ giữ số liệu tổng hợp không chứa nội dung (đếm theo segment, nhãn) |
| Capture từ nhóm kín | Riêng tư, tối thiểu | `raw_payload` và `signal.text` xoá sau **7 ngày**; không bao giờ vào corpus dùng chung |
| PII trong nội dung | Không lưu SĐT/email cá nhân | Che **trước khi** ghi DB (§6.0), áp cho `signal.text`, `signal.quote`, `thread.title`, `capture.raw_payload`; `pii_masked = true` |
| `thread.title`, `capture.raw_payload` | Xoá sau **30 ngày** như văn bản gốc | Cùng job `purge` |
| Mặc định | Tự xoá sau **180 ngày** nếu không có decision `accepted`, action hay outcome | Soft-delete rồi hard-delete |
| Yêu cầu xoá | Xử lý ≤ 72 giờ (PLT-021) | `deletion_request` (due_at = +72 giờ, cảnh báo khi còn 24 giờ) → xoá party + signal → ghi `tombstone` để không thu lại → cập nhật `downstream` |
| **Hệ thống ngoài** | Xoá phải lan ra ngoài DB | **Provider:** xoá dataset/run của actor ngay sau khi nhập (job `provider_cleanup`). **LLM:** chỉ dùng endpoint không lưu dữ liệu hoặc có DPA quy định thời hạn. **Backup:** xoay vòng ≤ 35 ngày; `deletion_request.downstream.backups_expire_at` ghi ngày bản backup cuối cùng còn chứa dữ liệu hết hạn. Với Litestream (§8.2): ghim `retention` ≤ 35 ngày trong cấu hình, `backups_expire_at` = ngày xoá + `retention`; xoá một dòng **không** xoá nó khỏi bản sao cũ, nên cam kết là "hết hạn theo vòng xoay", không phải xoá tức thì |
| Token fanpage của tenant | Mã hoá khi lưu; xoá ngay khi tenant ngắt kết nối | |
| Capture | Riêng tenant; xoá theo tenant | |

> **Nguyên tắc:** tách **dữ liệu thô (hết hạn)** khỏi **dữ liệu tổng hợp (bền)**. GTM knowledge, prior và báo cáo vẫn sống sau khi dữ liệu thô hết hạn.

### 5.6. Nhà cung cấp bên thứ ba

**Quyết định D1 của PRD 2.0 giữ nguyên (`../prd/04-nen-tang.md` §4):** MVP dùng **một provider (Apify)** cho mọi nguồn cần nhiều bước. Provider nằm *sau* adapter, không bao giờ *trong* lõi.

```
[Lõi] scheduler → SourceAdapter → { yt@official              🟢
                                  { fb_page@ppca             🟢 (nếu được duyệt)
                                  { tender@muasamcong        🟢
                                  { fb_group@apify           🟠 actor A / actor B
                                  { fb_page@apify            🟠
                                  { tiktok@apify, jobs@apify 🟠
```

- Lõi **không import** SDK của provider.
- Có thể chạy **song song hai adapter cho cùng nền tảng** (vd `fb_page@ppca` + `fb_page@apify`) để chuyển dần từ grey sang green.

**Truy vết nguồn gốc:** `signal.source_tier`, `origin`, `license_note` là **NOT NULL**; `actor_id` bắt buộc với provider. Nhờ đó có thể:
1. xoá theo nguồn hoặc theo actor bằng một câu lệnh,
2. đo chất lượng theo nguồn,
3. đo chi phí theo nguồn qua `cost_event`.

**Trần chi phí tính trước:**
```
ước tính = số seed × costPerResult × hệ số bung cây
nếu ước tính > min(trần tenant còn lại, trần nguồn còn lại) → hạ số seed, không dừng sản phẩm
```

**Checklist actor (bổ sung):** **loại ngay** actor nhận tham số `cookies`, `sessionToken`, `login`, `password`. Có test CI quét input schema của actor đã đăng ký.

**Không làm, kể cả khi provider cho phép:** dùng cookie/đăng nhập; xuất bản hàng loạt nội dung thô; export toàn văn; đưa dữ liệu vào corpus mà không có `origin`.

### 5.7. Tầng Xám — cài đặt rào chắn (`../prd/04-nen-tang.md` §5)

| Rào chắn | Cài đặt |
|---|---|
| **Kill switch** | `source_config.enabled`. Scheduler đọc mỗi lần chạy; tắt có hiệu lực ≤ 1 giờ. Tuỳ chọn `purge_on_kill` xoá dữ liệu thô của nguồn đó |
| **Actor dự phòng** | `actors[]` ≥ 2 với grey; lỗi 3 lần liên tiếp hoặc health check rơi > 50% thì tự chuyển actor, báo nội bộ |
| **Health check** | Mỗi nguồn một query mẫu cố định mỗi ngày; so số kết quả với trung bình 7 ngày. Actor hỏng thường **không báo lỗi, chỉ trả ít dữ liệu hơn** |
| **Phụ thuộc nguồn xám** | `grey_dependency = |distinct decision có event served, entry_signal.source_tier = grey| / |distinct decision có event served|`, theo tuần, toàn hệ thống và theo tenant; > 60% thì cảnh báo |
| **Sống sót khi tắt grey** | Test tích hợp bắt buộc: tắt mọi nguồn grey, hàng đợi vẫn trả kết quả từ green + capture + own-channel, có banner suy giảm |
| **Thu thập tối thiểu** | PII mask trước khi ghi; `quote` ≤ 300 ký tự; xoá thô sau 30 ngày; không ghép party giữa nền tảng trừ `identity_links` tự công khai |
| **Không phân phối lại** | API không có endpoint trả `signal.text` hàng loạt; export chỉ gồm quote + link + nhãn |

> **Đường sống độc lập** thay đổi so với 1.0: không còn là HN (người mua VN không ở HN), mà là **own-channel + capture + YouTube API + muasamcong**.

### 5.8. Kênh của chính tenant (PLT-007)

- Kết nối bằng OAuth Facebook Login for Business. Quyền tối thiểu để đọc bài và bình luận trên Page của tenant.
- Đăng ký **Page webhooks** (feed) để nhận bình luận gần thời gian thực; poll mỗi giờ làm dự phòng.
- Token mã hoá (KMS hoặc pgcrypto), không bao giờ trả về client, thu hồi được.
- **Chỉ đọc.** Không dùng quyền đăng/trả lời. Người dùng tự trả lời trên Facebook.
- *Cần kiểm chứng ở Cổng 0:* tên quyền chính xác và yêu cầu App Review cho từng quyền.

### 5.9. Nguồn sự kiện kích hoạt (PLT-010)

| Nguồn | Adapter | Đầu ra |
|---|---|---|
| Tin tuyển dụng (TopCV, ITviec, VietnamWorks) | `jobs@apify` (grey) | `signal.kind = job_post`, `subject_party_id` = tổ chức; `enrichment.trigger_type` |
| Gói thầu | `tender@muasamcong` (green) | `signal.kind = tender` |
| Doanh nghiệp mới, gọi vốn | P1 | `company_registration`, `funding` |

Không có `thread`. Tổ chức được dedupe theo domain, mã số thuế hoặc tên chuẩn hoá. `party.public_channels` **chỉ** lấy từ chính tin đăng hoặc website tổ chức.

### 5.10. Capture Gateway (PLT-011, PLT-012)

| Kênh | Cơ chế | Ghi chú |
|---|---|---|
| Paste | `POST /v1/capture` (text hoặc link) | Có sẵn trong prototype v3 |
| Bot Telegram | Webhook bot; người dùng forward tin/đường link | Map `chat_id → tenant` qua mã liên kết một lần |
| Bot Zalo OA | Webhook OA nhận tin người dùng gửi tới OA | *Cần kiểm chứng ở Cổng 0:* forward tin từ nhóm sang OA có giữ nội dung/tác giả không |
| Share (PWA) | Web Share Target API | P1 |
| Extension | Đọc DOM trang đang xem khi người dùng bấm; không tự cuộn/mở trang/chạy nền | P1, chờ luật sư (Q7) |

**Nhóm kín:** khi capture từ nhóm kín (người dùng chọn hoặc hệ thống nhận ra URL nhóm kín), bắt buộc `attested_by_user` (là thành viên, nội dung chỉ dùng cho chính mình) trước khi xử lý; đặt `source_visibility = private_group`, thời hạn thô 7 ngày.

Luồng xử lý: `capture` → **PII mask** → LLM tách thành node (tác giả, nội dung, quan hệ cha–con nếu có) → `thread(kind=captured, source_tier=capture, owner_tenant_id)` + `signal` → enrichment → judgment **chỉ cho tenant đó**.

Bot cũng dùng chiều ngược lại cho **Notifier** (PIP-030, PIP-032).

### 5.11. Đường prototype: bản khai → chạy thử → nhập có biên tập (01/12/2026)

**Đường prototype, không phải kiến trúc đích.** Trong lúc chưa có ứng dụng web:

1. **Bản khai nguồn** sống ở trang quản trị `#qt` theo [`../prd/06-quan-tri-va-nguon-du-lieu.md`](../prd/06-quan-tri-va-nguon-du-lieu.md): cách lấy, tầng pháp lý, trần chi phí, trạng thái, nhật ký. Chưa duyệt pháp lý thì chỉ chạy thử.
2. **Script fetch** (`scripts/x-apify-fetch.mjs`, `tender-fetch.mjs`, `vnw-fetch.mjs`, `reddit-fetch.mjs`, `g2-fetch.mjs`, `ads-fetch.mjs`) ghi `normalized-<run>.json` và `run-<run>.json`. Bốn script đi qua Apify (X, Reddit, G2, Meta Ad Library) **ghim actor + build**, đặt **trần USD mỗi lần chạy** và **xoá dataset** trên Apify ngay sau khi chạy (§5.5 `provider_cleanup`); `tender-fetch.mjs` và `vnw-fetch.mjs` gọi thẳng trang, API công khai.
3. **Nhập theo sự kiện** ([`kien-truc/04-du-lieu-da-nguon.md`](04-du-lieu-da-nguon.md) §10): `scripts/records.mjs <nguồn>` đổi lần chạy thành bản ghi nguồn và sự kiện có kiểu theo ánh xạ trong `config/sources/<nguồn>.json`; người chỉ **chọn** bản ghi, gắn nhãn thực thể và viết thư mời trong `config/selection/<nguồn>.json`; `scripts/feed-build.mjs` lắp thẻ từ mẫu của kiểu sự kiện, "Liên quan" từ luật của gói, hạn Cơ hội từ ngày có kiểu, rồi ghi khối `RIGHTLY_EXT` và `RIGHTLY_REG`; `scripts/feed-check.mjs` kiểm lại. Bản khai trong quản trị sinh từ cùng khối. Nguồn X đi cùng luồng này (kiểu sự kiện `social_post`).

Bản thô nằm trong `data/<nguồn>/` (đã gitignore). Sáu nguồn chạy một lần ngày 01/12/2026 tốn ≈ $0,87; chưa nguồn nào chạy theo lịch.

---

## 6. Enrichment — nhãn khách quan

### 6.0. PII mask *(mới, chạy trước mọi thứ)*

Code thuần, trước khi ghi `signal`:
- regex SĐT VN (`0|+84` + 9–10 số, có dấu cách/chấm), email, số CCCD 12 số;
- nhận dạng thực thể (NER tiếng Việt) cho **tên và địa chỉ của bên thứ ba** xuất hiện trong nội dung (không che tên tác giả công khai, vì cần để hiển thị nguồn);
- thay bằng `[SĐT]`, `[email]`, `[tên]`, `[địa chỉ]`; đặt `pii_found`, `pii_masked`.
- **Bộ kiểm:** 200 mẫu tiếng Việt gán nhãn tay; recall SĐT/email ≥ 95%, báo cáo recall tên/địa chỉ mỗi lần đổi model NER.

LLM **không bao giờ** nhận PII chưa che.

### 6.1. Tách hai lượt

| Lượt | Nhãn | Phụ thuộc tenant? | Chạy khi nào |
|---|---|---|---|
| **Pass 1 — enrichment** | `is_human`, `is_promo`, `sells_something`, `sells_what`, `persona`, `authority`, `org_type`, `trigger_type`, `trigger_strength`, `topics` | **Không** | Một lần cho mỗi node mới |
| **Pass 2 — judgment** | Làn hội thoại: **`relation_to_offer`**, `relevance`, `intent`, `pain`, `quote`, `angle`. Làn sự kiện: `relevance`, `fit`, `angle` | **Có** | Mỗi dự án, chỉ trên candidate đã prefilter |

> **Vì sao `relation` chuyển sang pass 2:** người tự nêu "mình đang làm phần mềm HRM" là **đối thủ** của dự án bán HRM nhưng có thể là **khách** của dự án tư vấn AI. Pass 1 chỉ ghi sự thật khách quan (`sells_something`, `sells_what`); pass 2 so với offer của từng dự án.

### 6.2. Prefilter bằng code

1. `is_human && !is_promo` (làn hội thoại), hoặc `trigger_strength ≥ 1` (làn sự kiện). **Không** loại người `sells_something` ở bước này: quan hệ với offer do pass 2 quyết định
2. Khớp ngữ nghĩa với offer của tenant (BM25 qua FTS5 trước, `sqlite-vec` khi cần; §8.2)
3. `intent_prior > 0` theo tín hiệu code (có `?`, "tìm", "ai biết", "thay thế cho", me-too)
4. Signal có `owner_tenant_id` chỉ đi vào fan-out của đúng tenant đó

Prefilter **phải version hoá** vì nó ảnh hưởng recall (chỉ số recall ở `../prd/03-pipeline.md` §5.2).

**Me-too (code, trước scoring):** `is_metoo` do code đặt (cụm "same here", "+1", "mình cũng vậy"… ngắn, là con trực tiếp). Node me-too **không** gọi pass 2 để lấy intent; `intent = max(0, parent.intent − 1)`, các nhãn khác kế thừa từ cha.

### 6.3. Hợp đồng prompt

- Mọi prompt có `prompt_version`; kết quả lưu kèm version.
- `response_format: json_object`, có fallback (đã có trong `llm.js`).
- LLM không bao giờ trả số điểm cuối, chỉ trả nhãn rời rạc.
- Cache theo `content_hash`.
- Bộ mẫu đánh giá: 300 tín hiệu (pass 1 + 2) và 100 câu trả lời (PIP-011). Chạy lại mỗi lần đổi prompt/model.

---

## 7. Mô hình chi phí

### 7.1. Công thức

```
C_t (chi phí/workspace/ngày) = C_shared / N  +  C_private,t

C_shared  = thu thập grey + enrichment pass 1        (chia cho N workspace cùng truy vấn)
C_private = judgment pass 2 + soạn lời + capture + own-channel
N         = số workspace dùng chung bộ truy vấn của ngách
```

Phần dùng chung của một lần chạy được **phân bổ trước** theo `query.owner_projects` (chia đều) và trừ vào trần của từng tenant. Chạm trần của một tenant thì tenant đó không nhận thêm kết quả mới từ lần chạy, chứ không chặn lần chạy của người khác.

### 7.2. Giả định (phải đo lại ở Cổng 0)

| Thành phần | Giả định | $/ngày |
|---|---|---|
| Thu thập grey | 5.000 node/ngày × $0,25–1,00/1.000 *(giá FB chưa đo)* | 1,25–5,00 (chung) |
| Enrichment pass 1 | 250 call | 0,15–0,30 (chung) |
| Judgment pass 2 + soạn lời + grounding | ~25 + ~60 call | 0,10–0,20 (riêng) |
| Nguồn green (YouTube API, Graph API) | Trong hạn mức miễn phí | ~0 |
| Recheck + retry | +20% trên thu thập grey (snapshot, §5.4) | đã gộp vào 1,25–5,00 × 1,2 khi tính ngân sách |
| Embedding (prefilter, RAG) + thông báo | Nhỏ | 0,01–0,03 (riêng) |
| Hosting, DB, giám sát | ~$150/tháng cố định cho toàn hệ thống | 5,00 / ngày ÷ tổng số workspace (chi phí cố định, **không** nằm trong trần biến đổi) |

### 7.3. Chi phí theo N

| N workspace/ngách | C_shared / N | C_t | % doanh thu Solo ($79 ≈ $2,63/ngày) |
|---|---|---|---|
| 1 | 1,40–5,30 | **1,50–5,50** | 57–209% |
| 5 | 0,28–1,06 | **0,38–1,26** | 14–48% |
| 10 | 0,14–0,53 | **0,24–0,73** | 9–28% |
| 20 | 0,07–0,27 | **0,17–0,47** | 6–18% |

**Kết luận:**
- Trần $0,50/ngày (`../prd/03-pipeline.md` §5.2) chỉ đạt khi **N ≥ 10** với giá grey thấp, hoặc **N ≥ 20** với giá grey cao. PRD đã đặt trần beta là **$1,00**.
- Beachhead **một ngách** là điều kiện kinh tế, không chỉ là lựa chọn chiến lược: N tăng nhanh nhất khi mọi workspace dùng chung một bộ truy vấn.
- Ở giai đoạn N nhỏ (Cổng 1–2), phải **giới hạn khối lượng grey theo ngách** (ví dụ 1.500 node/ngày) thay vì 5.000, và ưu tiên nguồn green.
- Cổng 0 cho giá FB > $1/1.000 thì cân nhắc giữ Solo ở $99 hoặc giới hạn nguồn grey ở Solo (`../prd/03-pipeline.md` §9).

### 7.4. Ngân sách thu thập theo ngách — cách **bảo đảm** trần beta

Trần $1,00/workspace/ngày không thể chỉ "công bố"; nó được thực thi bằng ngân sách:

```
grey_budget_niche/ngày = N × ($1,00 − C_private_ước_tính) / 1,2      (1,2 = recheck + retry)
nodes_tối_đa/ngày       = grey_budget_niche / giá_grey_mỗi_node
```

| N | Ngân sách grey/ngày | Số node tối đa @ $0,25/1.000 | @ $1,00/1.000 |
|---|---|---|---|
| 1 | $0,67 | ~2.700 | ~670 |
| 5 | $3,33 | 5.000 (trần nhu cầu; ngân sách cho ~13.000) | ~3.300 |
| 10 | $6,67 | 5.000 (trần nhu cầu) | ~6.700 → 5.000 |

Scheduler dừng nhận thêm node grey của ngách khi chạm ngân sách ngày; phần còn lại ưu tiên nguồn green và capture. Với N nhỏ và giá cao, độ phủ grey **thấp đi** chứ chi phí không vượt trần. Đây là đánh đổi có chủ ý, phải hiển thị trong dashboard nội bộ (PLT-022).

### 7.5. Cách tính PIP-018 (hiệu quả chi phí)

```
cost_project_month = subscription.price × (1 / số project của tenant)          -- phân bổ đều phí gói
                   + Σ cost_allocation.usd (project, tháng)                     -- dữ liệu + LLM phần của project
                   + giờ_làm × tenant.hourly_cost
giờ_làm            = Σ (accepted_at − opened_at) từ decision_event + 3 phút × số action posted (ước lượng thời gian đăng)
CPConv             = cost_project_month / số cuộc hội thoại thật (`../prd/03-pipeline.md` §5 "Đơn vị đo")
```

So với `project.channel_benchmarks` **cùng đơn vị** (chi phí mỗi cuộc hội thoại hoặc mỗi lead). Nếu khách chỉ nhập CAC thì hiển thị riêng, không đặt cạnh nhau. ROI chỉ tính khi có `deal_value` + biên lợi nhuận khách khai.

**Bắt buộc phải code:** ước tính chi phí trước khi chạy; ngân sách grey theo ngách (§7.4); phân bổ phần chung theo `owner_projects` vào `cost_allocation`; trần theo tenant và theo nguồn; `cost_event` ghi `run_id`, `source_id`, `origin`, `actor_id`, `quantity`, `unit_price` mỗi lần chạy.

---

## 8. Kiến trúc triển khai

Nguyên tắc: **nhàm chán, một ngôn ngữ, ít thành phần.**

| Thành phần | Chọn | Vì sao |
|---|---|---|
| Ngôn ngữ | **TypeScript** toàn bộ | Prototype là JS/ESM |
| Web/API | **Next.js** (app + route handlers) | Một deploy; PWA + Web Share Target |
| DB | **SQLite** + `sqlite-vec` + FTS5 (§8.2) | Một file cho corpus, hàng đợi, RAG |
| Job queue | Bảng `job` trong SQLite (§8.2) | Không thêm Redis |
| Embedding, rerank | EmbeddingGemma 2 (270M) và `bge-reranker-v2-m3`, chạy llama.cpp tại chỗ (§8.2) | Không gửi văn bản ra API ngoài để nhúng |
| LLM | Adapter OpenAI-compatible; mặc định **FPT AI + DeepSeek-V4.1-Flash** | Có trong `llm.js` |
| Bot | Webhook Telegram + Zalo OA trong route handlers | Không cần dịch vụ riêng |
| Tracked link | Route `/l/:code` (302), ghi click | Trong cùng app |
| Mã hoá token | Mã hoá tầng ứng dụng (AES-GCM), khoá trong KMS hoặc biến môi trường (§8.2) | Token fanpage của tenant |
| Auth | Magic link / Google OAuth | |
| Observability | Log có cấu trúc + `cost_event` + dashboard nội bộ (PLT-022) | Phải thấy: chi phí theo nguồn, sức khoẻ actor, phụ thuộc grey |

**Không dùng ở v1:** Kubernetes, microservices, Kafka, vector DB riêng, Redis cluster.

> Lựa chọn OSS và nguồn dữ liệu chi tiết: [`../research/R07-oss-va-du-lieu.md`](../research/R07-oss-va-du-lieu.md). Lưu ý: tài liệu đó viết trước PRD 3.0, chưa có nguồn FB/TikTok/tuyển dụng/thầu.

### 8.1. Tiến trình

```
web (Next.js)       — UI, API, auth, webhooks (bot, Page, lịch), /l/:code
worker-acquire      — discover/expand/recheck nguồn dùng chung; health check
worker-tenant-in    — own-channel ingest, capture parse
worker-enrich       — PII mask + pass 1
worker-judge        — fan-out, scoring, NBA, guardrails, notifier
worker-schedule     — cron: recheck, purge, outcome detection, learn.update, grey_dependency
```

Tất cả đọc/ghi cùng một file SQLite trên cùng máy (§8.2). Ở v1 có thể chạy chung một process, tách ra khi tải tăng; tách sang máy khác thì phải qua ngưỡng xem lại ở §8.2.

---

### 8.2. Lưu trữ, tìm kiếm và model chạy tại chỗ (CPO chốt 03/12/2026)

**Thay** Postgres 16 + `pgvector` + `pg-boss` và embedding `multilingual-e5-large` qua API. Lý do: nhẹ, nhanh, ít thành phần, đúng quy mô GĐ1–2 (một máy chủ, ghi theo lô, đọc nhiều). Lát A0 chưa mở nên đổi lúc này không phải viết lại code nào.

| Thành phần | Chọn | Ghi chú |
|---|---|---|
| DB | **SQLite** (bản chính thức), chế độ WAL, một file trên một máy chủ (VPS Singapore) | Web và worker chạy **cùng máy** với file DB. Chỉ truy cập qua tầng repository, viết SQL chuẩn, để giữ đường chuyển sang libSQL hoặc Postgres |
| Vector | **`sqlite-vec`**, bảng `vec0`, **ghim phiên bản** (chưa có bản 1.0) | Tìm vét toàn bộ (KNN chính xác). Chưa dùng chỉ mục ANN (DiskANN, IVF) vì còn alpha. **Phạm vi tenant:** KNN trả top-k toàn bảng rồi mới join, nên luật lọc `owner_tenant_id` (§2.1) phải nằm trong truy vấn vector: dùng partition key theo phạm vi (dùng chung / từng tenant), truy vấn phần dùng chung và phần của tenant rồi gộp. **Phiên bản model:** mỗi model một bảng `vec0` riêng (ví dụ `vec_signal_eg2_768`) và cột `embedding_model` ở bảng nguồn; đổi model là dựng bảng mới rồi chuyển, không trộn vector hai model |
| Full-text | **FTS5**, xếp hạng `bm25()`, **một bảng FTS cho mỗi nhóm ngôn ngữ** | Tiếng Việt, tiếng Anh: `unicode61` với `remove_diacritics 2`. Chữ `đ` không phải dấu nên tokenizer không gập: index thêm một cột đã gập ở tầng ứng dụng (NFD, bỏ dấu, `đ→d`) và gập câu truy vấn y như vậy, để gõ "duoc" ra "được". Tiếng Nhật (D13): bảng FTS riêng với `trigram` (truy vấn dưới 3 ký tự không khớp) |
| Hàng đợi | Bảng `job` trong chính SQLite | Nhận việc bằng `UPDATE … RETURNING` trong `BEGIN IMMEDIATE`; có **hạn thuê** (`locked_until`) và nhịp sống: worker chết giữa chừng thì việc tự trả về hàng sau khi hết hạn; số lần thử và hàng việc hỏng. Chạy lại được, idempotent theo id. Không thêm Redis |
| Driver | `better-sqlite3` (mặc định; nạp được extension `sqlite-vec`). SQLite tối thiểu 3.45 (JSONB; `RETURNING` cần 3.35) | `node:sqlite` còn thử nghiệm, chưa dùng |
| Sao lưu | **Litestream** sao lưu liên tục lên object storage (S3-compatible) | Thử khôi phục trước khi có người dùng thật |
| Mã hoá token | Mã hoá ở tầng ứng dụng (AES-GCM), khoá trong KMS hoặc biến môi trường của máy chủ | Thay `pgcrypto` |
| Embedding | **EmbeddingGemma 2, phần văn bản 270M**, file GGUF, chạy bằng **llama.cpp** (`llama-server --embeddings`) trên cùng máy chủ | 768 chiều; Matryoshka cắt được 512/256/128, chưa cắt khi chưa đo. Hơn 100 ngôn ngữ; ngữ cảnh 8.192 token theo [tài liệu Google](https://ai.google.dev/gemma/docs/embeddinggemma) cho bản 2 (bản 1 là 2.048), kiểm lại model card khi tải. Prompt **không** dùng tiền tố `passage: ` của e5: bản 1 dùng `task: search result \| query: …` cho truy vấn và `title: none \| text: …` cho tài liệu; lấy đúng định dạng của bản 2 từ model card và có test truy hồi trên câu mẫu. Không còn gửi văn bản ra API ngoài để nhúng |
| Reranker | **Giữ**, cũng chạy llama.cpp (chế độ rerank, `--pooling rank`), model `bge-reranker-v2-m3` bản GGUF | Chỉ chạy trên tối đa 20 ứng viên sau KNN: Đọc tiếp, gộp tin cùng chuyện, truy xuất cho Hỏi RIGHTLY. Không chạy trên mọi cặp lúc nạp |
| LLM | Không đổi (FPT AI qua adapter OpenAI-compatible) | |

**Ánh xạ từ Postgres trong các tài liệu kiến trúc:**

| Postgres | SQLite |
|---|---|
| `UNIQUE NULLS NOT DISTINCT (source_id, external_id, owner_tenant_id)` | Cột sinh cho **mọi** cột có thể NULL trong khoá: `external_key GENERATED ALWAYS AS (ifnull(external_id,''))`, `owner_key … (ifnull(owner_tenant_id,''))`; `UNIQUE (source_id, external_key, owner_key)`; upsert `ON CONFLICT (source_id, external_key, owner_key) DO UPDATE`. SQLite coi mỗi NULL là khác nhau, nên thiếu một cột là mất chống trùng |
| Biểu thức trong `PRIMARY KEY` (`rate_limit_counter`) | Cột sinh + `UNIQUE` (đã sửa ở §2.2) |
| `text[]` | Mảng JSON |
| `numeric` cho tiền | Số nguyên **micro-USD** (USD × 10⁶), để cộng dồn trần chi phí không trôi; tỷ lệ (0..1) dùng `REAL` |
| Trigger kiểm cùng phạm vi (§2.1) | Trigger `BEFORE INSERT/UPDATE` của SQLite |
| `jsonb` | JSON lưu dạng TEXT hoặc JSONB, đọc bằng hàm `json_*` |
| Advisory lock, `SELECT … FOR UPDATE` | `BEGIN IMMEDIATE` khoá ghi **cả file** (không theo dòng). Các giao dịch ghi chỉ tự xếp hàng khi mỗi kết nối đặt `busy_timeout` (đặt ở mọi kết nối, không lưu trong file). Giữ giao dịch ghi ngắn; worker ghi theo lô |
| `INSERT … ON CONFLICT DO UPDATE`, window function | Giống |
| `tsvector` / full-text | FTS5 |
| `pgvector` | `sqlite-vec` |
| `pg-boss` | Bảng `job` |

**Không dùng ở v1:** Turso Database (bản viết lại bằng Rust; [FAQ của dự án](https://github.com/tursodatabase/turso) ghi chưa sẵn sàng cho production) và libSQL server. [Supabase mua Turso ngày 02/10/2026](https://supabase.com/blog/supabase-is-acquiring-turso), nên hướng đi của Turso do bên mua quyết. libSQL là fork của SQLite, cùng định dạng file và phương ngữ SQL, nên là **đường nâng cấp gần nhất** khi cần truy cập qua mạng, bản sao hay chỉ mục vector có sẵn; chuyển vẫn phải kiểm lại driver và extension (`sqlite-vec` so với vector có sẵn của libSQL), không chỉ đổi chuỗi kết nối.

**Ngưỡng xem lại** (chuyển sang libSQL server hoặc Postgres; giá trị khởi đầu, đo lại khi có tải thật):
- cần từ 2 máy chủ ứng dụng trở lên;
- chờ khoá ghi p95 vượt 100 ms kéo dài;
- tìm KNN p95 vượt 200 ms, hoặc số vector vượt khoảng 1 triệu (1 triệu × 768 chiều × 4 byte ≈ 3 GB nếu lưu float32; int8 ≈ 0,75 GB), hoặc RAM máy chủ không còn đủ cho DB, hai model và web;
- file DB vượt vài chục GB.

**Cách chạy model tại chỗ (đã dựng 03/12/2026):**
- **Bản kê** `config/local-models.json` ghim bản llama.cpp **dựng sẵn** (v1.1.0 = build `b12774`, gói `macos-arm64`; không build từ nguồn) và hai file GGUF theo revision + sha256: `ggml-org/embeddinggemma-2-GGUF` → `embeddinggemma-2-Q8_0.gguf` (310 MB, chỉ phần văn bản, không tải `mmproj`), `gpustack/bge-reranker-v2-m3-GGUF` → `bge-reranker-v2-m3-Q8_0.gguf` (636 MB). Linux đã có trong bản kê (03/12/2026): `linux-x64` = `llama-b12774-bin-ubuntu-x64.tar.gz`, `linux-arm64` = `llama-b12774-bin-ubuntu-arm64.tar.gz` (bản CPU; release cùng build có bản CUDA, Vulkan nếu máy có GPU). Bản Linux cần gói hệ thống **`libgomp1`** (OpenMP; Ubuntu tối giản chưa có): setup kiểm bằng `ldd` và báo đúng lệnh `sudo apt-get install -y libgomp1`. Đã thử trong Docker Ubuntu 24.04.5 (glibc 2.39, Node 22): arm64 và x64 đều tải, kiểm sha256, chạy thử, nhúng và rerank chọn đúng câu, watchdog sống lại (2,1 giây; 3,6 giây ở x64 giả lập), cosine lệch bản macOS tối đa 0,002.
- **Tải:** `node scripts/llama-setup.mjs` (`--dry` để xem trước) tải vào `runtime/` (gitignore), kiểm sha256, giải nén **nguyên gói** llama.cpp (42 MB, 61 tệp); xoá mọi model, bản llama cũ hay file tải dở không còn trong bản kê.
- **Sidecar:** `scripts/lib/sidecar.mjs` dùng `spawn` chạy **mỗi vai trò một tiến trình** `llama-server` (embed cổng 8781 với `--embeddings`; rerank cổng 8782 với `--reranking`), chạy `--offline` (không tải model, không gọi mạng; model chỉ đến từ bản kê), chỉ nghe 127.0.0.1, tắt web UI, log ở `runtime/logs/<vai trò>.log`. Code gọi qua **HTTP** (`/v1/embeddings`, `/v1/rerank`).
- **Watchdog:** tiến trình chết hay không chạy được (`error`) → khởi động lại sau 1–30 giây (lùi dần); `/health` lỗi 3 lần liền (mỗi 10 giây, bỏ qua lúc đang nạp model) → giết và khởi động lại; quá 5 lần trong 10 phút → bỏ và báo lỗi; tiến trình cha thoát (kể cả Ctrl+C, SIGTERM) → giết mọi sidecar; `stop()` huỷ cả lượt chờ khởi động lại. Script cha bị SIGKILL thì sidecar có thể sót: lần chạy sau đọc `runtime/logs/<vai trò>.pid`, nhận ra đúng `llama-server` của mình trên cổng đó thì dừng nó; tiến trình lạ trên cổng thì báo lỗi. Kiểm bằng `node scripts/ai-check.mjs --watchdog` (giết sidecar embed giữa chừng, lời gọi kế tiếp nhận kết quả sau 2,3 giây) và bằng cách SIGKILL tiến trình cha (lần chạy sau dừng sidecar mồ côi rồi chạy tiếp, cuối cùng không còn `llama-server` nào).
- **Nhà cung cấp tại chỗ hay online** (`config/ai-providers.json`, `scripts/lib/ai.mjs`): mỗi vai trò embed, rerank, LLM chọn một nhà cung cấp; mặc định embed `local-eg2`, rerank `local-bge` (llama.cpp), LLM `fpt-gemma`. Online là API OpenAI-compatible theo tài khoản (FPT AI: `fpt-e5` = `multilingual-e5-large`, `fpt-bge` = `bge-reranker-v2-m3`); thêm nhà cung cấp khác = thêm một tài khoản và một mục. Đổi khi chạy bằng `--embed=` `--rerank=` `--llm=` hoặc `RIGHTLY_EMBED` / `RIGHTLY_RERANK` / `RIGHTLY_LLM`; trộn được (vd embed tại chỗ, rerank online). Mỗi nhà cung cấp embed khai prompt riêng (e5: `passage:`/`query:`) và **ngưỡng cosine riêng** (`params`), vì vector khác model không so được với nhau. Rerank khai thang điểm (`logit` thì đổi bằng sigmoid, `prob` giữ nguyên) để mọi nơi nhận xác suất 0..1. Cache tách theo nhà cung cấp + dấu vân tay model; chỉ cache của nhà cung cấp/model đã bỏ khỏi bản kê bị xoá. Key online chỉ đọc từ biến môi trường hoặc file ngoài repo. Đã thử 03/12/2026: tại chỗ, online FPT (e5 1024 chiều, 202 token), và trộn; cả ba chọn đúng câu khớp nhất.
- **llama.cpp không gọi model online.** Nó chỉ chạy model GGUF trên máy. Các tính năng có mạng trong gói: `-hf`/`--model-url` tải model khi khởi động (không dùng; tải và kiểm sha256 bằng `llama-setup.mjs`, sidecar chạy `--offline`); `--rpc` đẩy phép tính sang máy khác chạy `rpc-server` của chính mình (không phải API thuê ngoài); `llama-connect` mở `llama-server` ra ngoài qua WebRTC (**không dùng**: lộ sidecar). Model online (LLM của FPT AI) gọi thẳng API của nhà cung cấp; vì `llama-server` nói cùng giao thức OpenAI-compatible nên cùng một client đổi được giữa tại chỗ và online bằng URL gốc.
- **Rerank:** llama.cpp trả logit thô; `semantic.mjs` đổi sang xác suất bằng sigmoid. So với điểm FPT cũ trên 300 cặp: Pearson 0,895, lệch tuyệt đối trung bình 0,044, nên giữ ngưỡng rerank.
- **Prompt:** Đọc tiếp và gộp cùng chuyện dùng `task: sentence similarity | query: …`; chủ đề dùng `task: clustering | query: …` (với prompt similarity, chủ đề còn 5 và có một cụm 19 tin gom theo kiểu viết của nguồn; với prompt clustering ra 8 chủ đề có nghĩa).
- **Ngưỡng hiệu chỉnh theo phân vị** trên 2.699 cặp thẻ khác công ty (xếp hạng e5 và EmbeddingGemma 2 tương quan Spearman 0,656): `next_min_cos` 0,83 → 0,853; `topic_cos` 0,84 → 0,907 (trên vector clustering); `same_cos` 0,93 (trên mọi cặp e5) → 0,95.

**Kết quả trên 74 thẻ của ảnh chụp 1–2/12/2026** (e5 qua FPT → EmbeddingGemma 2 tại chỗ): Đọc tiếp 70 → 72 thẻ có gợi ý (321 → 333 gợi ý); cùng chuyện khác nguồn 0 → 0 nhóm; chủ đề 11 → 8. Lần chạy đầu (nhúng 74 thẻ hai prompt, 74 lượt rerank) mất 3 phút 44 giây trên máy dev; khởi động sidecar lần đầu 46 giây, những lần sau khoảng 2 giây. Cache cũ của e5 và FPT (556 mục) đã bị xoá; cache chỉ giữ mục của lần chạy gần nhất.

**Còn lại:**
- Chọn model cuối cùng vẫn qua bộ 200 câu gán nhãn ([`02-radar.md`](02-radar.md) §17 #3); EmbeddingGemma 2 là model khởi đầu.
- Đặt tên chủ đề vẫn gọi LLM `gemma-4-31B-it` của FPT AI.
- Chưa đo RAM, CPU khi chạy cùng DB, web và worker trên VPS thật (bản Linux đã chạy được trong Docker).

**Vị trí dữ liệu:** máy chủ ở Singapore (đã chọn ở [`02-radar.md`](02-radar.md) §15) vẫn là chuyển dữ liệu ra nước ngoài với dữ liệu thu ở Việt Nam; thuộc câu hỏi 5b ở §13 (CPO quyết theo PLT-025 từ 03/12/2026; ý kiến luật sư là khuyến nghị). Chạy embedding và rerank tại chỗ bớt một chỗ gửi văn bản ra bên thứ ba; LLM vẫn gửi.

**Đã kiểm:** hai sidecar llama.cpp và lớp ý nghĩa chạy trên máy dev (macOS arm64) như ghi ở trên. SQLite và `sqlite-vec` chưa dựng. Chưa đo RAM và CPU khi chạy cùng lúc DB, hai model, web và worker trên một VPS (giả định, phải đo ở A0). Thông tin model và thư viện lấy từ tài liệu công khai: Google AI (EmbeddingGemma), kho `tursodatabase/turso`, `asg017/sqlite-vec` (releases), tài liệu llama.cpp server, blog Supabase 02/10/2026.

## 9. Multi-tenancy và cô lập

| Dữ liệu | Phạm vi | Ai đọc được |
|---|---|---|
| thread/signal/party công khai (green/grey) | Shared | Mọi tenant, qua view của mình |
| thread/signal/party **own-channel, capture** | Tenant | **Chỉ tenant sở hữu** |
| enrichment | Theo signal | Như trên |
| decision, action, outcome, pipeline, expertise, tracked_link, outreach_ledger | Tenant | Chỉ tenant sở hữu |
| thread_claim | Tenant ghi, hệ thống đếm | Tenant chỉ thấy **số lượng**, không thấy là ai |
| decision_event, safety_incident | Tenant | Chỉ tenant sở hữu; số liệu tổng hợp ẩn danh cho chỉ số hệ thống |
| weight (global) | Shared, ẩn danh, opt-in | Nội bộ hệ thống |
| weight (tenant) | Tenant | Chỉ tenant sở hữu |

### 9.1. Overlap — đồng hồ **và** trần mỗi thread

1.0 chỉ đo, không chặn. 2.0 giữ nguyên **không chặn khách theo ngách**, nhưng thêm **trần mỗi thread** (PIP-008), vì cộng đồng VN nhỏ và cháy nhanh hơn.

```
overlap_rate(tuần)    = |distinct thread có event served cho ≥ 2 tenant| / |distinct thread có event served|
thread_cap(community) = mặc định 2; cộng đồng nhạy cảm (community_sensitivity cao) = 1
```

Suất được giữ khi **hiển thị** (`reserved`, 24 giờ), chuyển `active` khi accept, nhả khi skip/hết hạn (KIEN-TRUC-PIPELINE §3.4). Tenant không còn suất thì không được hiển thị thread đó (`skip_reason = thread_cap`). Overlap cao kéo dài thì phản ứng đúng là **mở nguồn mới**, không phải từ chối khách.

---

## 10. API — endpoint nền tảng

Endpoint nền tảng: thu thập, thiết lập, riêng tư, vận hành.

```
# Thiết lập và nguồn vào
POST   /v1/setup/community-map              # đề xuất bản đồ cộng đồng (PIP-027)
POST   /v1/setup/backfill                   # lấy bù 30 ngày (PIP-028)
GET    /v1/queries · POST /v1/queries
CRUD   /v1/expertise                        # kho chuyên môn (PIP-029, PIP-007)
POST   /v1/capture                          # paste / share target
POST   /v1/channels/facebook-page/connect   # OAuth own-channel
DELETE /v1/channels/:id

# Riêng tư
POST   /v1/privacy/deletion-requests        # công khai, cho chủ thể dữ liệu (PLT-021) → tạo deletion_request
GET    /v1/admin/deletion-requests?status=  # nội bộ: theo dõi hạn 72 giờ

# Vận hành (nội bộ)
GET    /v1/meta/cost?period=&by=source|tenant
GET    /v1/meta/grey-dependency
GET    /v1/meta/overlap?segment=
POST   /v1/admin/sources/:id/kill           body: {reason, purge?}
GET    /healthz
```

## 11. Mở rộng

| Muốn thêm | Phải sửa | Không được sửa |
|---|---|---|
| Một nguồn mới | 1 file adapter + 1 dòng `source_config` (**khai `tier`**) + mục `../prd/04-nen-tang.md` §4 | Lõi, schema, UI |
| Một kênh capture mới | 1 handler trong Capture Gateway | Lõi, schema |
| Một view mới | 1 route đọc + 1 component | Schema |
| Một loại sự kiện kích hoạt | Giá trị mới cho `signal.kind` / `trigger_type` | Đối tượng dữ liệu |
| Một loại NBA mới | `../prd/03-pipeline.md` §8 + `chooseNBA` | Đối tượng dữ liệu |
| Một kiểu mở lời mới | `../prd/03-pipeline.md` §8.2 + enum `opener_style` | Đối tượng dữ liệu |
| Một tầng học mới | `weight.scope` | Đối tượng dữ liệu |

**Nếu phải thêm đối tượng thứ bảy → đó là sản phẩm khác, không làm.**

---

## 12. Di trú từ prototype hiện tại

### 12.0. Hiện trạng kỹ thuật (audit 28/11/2026)

Giữ nguyên từ bản 1.0. Đây là điểm xuất phát.

| Phát hiện | Bằng chứng | Hệ quả |
|---|---|---|
| **v3 không có lưu trữ trình duyệt** | `localStorage`/`sessionStorage`/`IndexedDB` = **0 hit** | Đóng tab là mất toàn bộ dữ liệu |
| Worker **có** lưu trạng thái bền | `store.js`: ghi tmp + rename | Giữ cơ chế khi lên server |
| `.v3conv.json` **thiếu trường `version`** | `export.js` | Worker và v3 không nối tự động |
| **Slot/cooldown/giới hạn ngày = 0 dòng code** | — | Chống spam không có lớp thực thi |
| Worker **không soạn câu trả lời** | `classify.js` chỉ trả `angle` ≤ 20 từ tiếng Việt | Soạn thảo chỉ có trong v3 |
| Điểm vào chưa đủ sâu | Reddit mức bài, YouTube mức video | Trái nguyên tắc đọc cả cây |
| **Triage bỏ cả thread của đối thủ** | `pipeline.js` | Mất người mua trong bình luận bài đối thủ (§5.3) |
| Test chỉ chạy trên mock | `test/pipeline.test.js` | Chưa từng gọi API thật |
| Không có bộ mẫu đánh giá | — | "Top-10 ≥ 6/10" chưa từng được đo |
| Vòng học cần ≥ 3 outcome, ghi bằng CLI | `rank.js`, `cli.js` | Thay bằng KIEN-TRUC-PIPELINE §4 + ghi tự động |
| **Chưa có nguồn nào cho VN** *(mới)* | Adapter hiện có: HN, X, Reddit, YouTube | Toàn bộ nguồn beachhead (FB, fanpage, jobs, thầu) phải viết mới |

### 12.1. Việc đầu tiên: một schema duy nhất

Tạo `schema.sql` + `types.ts` theo §2.2 (6 đối tượng + bảng phụ trợ). Đây là **single source of truth** cho worker, v3 và app mới.

### 12.2. Đường di trú

| Từ | Sang | Ghi chú |
|---|---|---|
| `data/<project>.state.json` | `thread`, `signal`, `party(kind=person)`, `outcome`, `action` | Script một lần; `source_tier = green` cho HN/YouTube API |
| `personaW` | `weight(scope=tenant)` | Chuyển sang posterior KIEN-TRUC-PIPELINE §4; giữ kẹp 0.3–1.6 |
| `demand_signal_agent_v3.html` (ledger) | `tenant` + `decision` + view | v3 là tham chiếu cho view GTM/validator |
| Luồng dán tay trong v3 | `capture(via=paste)` → `thread(kind=captured, owner_tenant_id)` | Gắn tenant ngay |

### 12.3. Điều phải xây mới, không port

- Lưu trữ và multi-tenant (v3 không có).
- Toàn bộ adapter VN + `source_config` + kill switch + health check.
- Own-channel (Graph API, webhook, token mã hoá).
- Capture Gateway + bot.
- PII mask + vòng đời 30 ngày.
- Outcome tự ghi (author match, tracked link, lịch).
- Guardrails ở server: slot, `thread_claim`, `outreach_ledger`.
- Soạn lời có RAG + `opener_style`.

---

## 13. Quyết định kiến trúc còn mở

| # | Câu hỏi | Lựa chọn | Khi nào chốt |
|---|---|---|---|
| 1 | Actor nào cho nhóm FB/fanpage | Chọn theo số liệu Cổng 0 (độ phủ bình luận, giá, input schema không có cookie) | Hết Cổng 0 |
| 2 | Quyền Graph API chính xác cho own-channel + tiến độ App Review PPCA | Kiểm ở Cổng 0 | Hết Cổng 0 |
| 3 | Bot Zalo OA nhận được tin forward từ nhóm (nội dung + tác giả)? | Thử ở Cổng 0; không được thì dùng Telegram + paste | Hết Cổng 0 |
| 4 | Phát hiện "posted" bằng author match có tin cậy với FB grey (handle có ổn định khi không đăng nhập)? | Đo ở Cổng 1; tỷ lệ thấp thì dùng nút bấm tay + tracked link | Cổng 1 |
| 5 | Embedding model cho tiếng Việt (prefilter + RAG) | **Đã chốt model khởi đầu 03/12/2026:** EmbeddingGemma 2 (270M) qua llama.cpp, `sqlite-vec` (§8.2). Còn mở: giữ hay đổi sau bộ 200 câu gán nhãn; BM25 trước khi recall đủ | Cổng 1 |
| 5a | Giá trị ngưỡng `act` (2,0 / 4,0), α = 10, β = 20, cửa sổ chín 14 ngày | Giá trị khởi đầu; tinh chỉnh bằng dữ liệu Cổng 1, ghi `scoring_version` | Hết Cổng 1 |
| 5b | Provider/LLM đặt ở nước ngoài có phát sinh nghĩa vụ chuyển dữ liệu ra nước ngoài theo luật VN? | CPO quyết (PRD PLT-025, CPO là người duyệt pháp lý từ 03/12/2026); ý kiến luật sư là khuyến nghị | Cổng 0a, trước mọi thu thập grey |
| 6 | Phân quyền người dùng cho agency (nhiều khách trong một workspace) | **Đa dự án đã chốt** (`project`); còn mở: vai trò, quyền xem pipeline giữa người dùng | Trước gói Team |
| 7 | Giữ v3 như app riêng? | Gộp vào web app (khuyến nghị) | Cổng 2 |

**Đã chốt ở 2.0:**
- Global prior có từ Cổng 2 (opt-in, seed từ Cổng 1, KIEN-TRUC-PIPELINE §4).
- YouTube dùng API chính thức (tầng green), đồng bộ với PRD 3.1.
- `relation` (đối thủ/khách) là nhãn theo offer, nằm ở pass 2.
- Phát hiện phản hồi tự động là mặc định (§4).
- Nguồn local VN qua provider/crawler trang công khai (§5.6).

---

## 14. Những gì kiến trúc này **không** làm

- **Không** có adapter nào đăng nhập, dùng cookie, dùng tài khoản của khách hay tài khoản giả. `requiresLogin: false` là kiểu literal.
- **Không** lưu hay yêu cầu thông tin đăng nhập mạng xã hội của khách. Own-channel chỉ dùng OAuth token, chỉ đọc.
- **Không** tự đăng bài, tự gửi tin, tự nhắn riêng, tự gửi `warm_outreach`, không có follow-up tự động.
- **Không** tìm email/SĐT cá nhân; che PII trước khi lưu. `party.public_channels` chỉ chứa kênh công khai của **tổ chức**.
- **Không** suy đoán danh tính thật hay chức danh chưa được nêu.
- **Không** để agent bên ngoài ghi outcome. Hệ thống **được** tự ghi những outcome quan sát được (posted, responded, clicked, call); `deal` và `lost` luôn do người dùng ghi.
- **Không** chặn khách theo ngách; chỉ có trần **mỗi thread**.
- **Không** trả nội dung thô hàng loạt qua API hay export.

---

## 15. Thay đổi so với kiến trúc 1.0

| Mục | 1.0 | 2.0 |
|---|---|---|
| Nguyên tắc | 3 | 4 (thêm: mọi nguồn có tầng, mọi nguồn tắt được) |
| `PERSON` | Chỉ người | **`PARTY`** = người hoặc tổ chức; sự kiện kích hoạt là `SIGNAL` |
| Phạm vi dữ liệu | Shared trừ dán tay | Shared trừ **own-channel + capture** (`owner_tenant_id`) |
| Bảng phụ trợ | 6 | 26 (thêm `project`, `tenant_channel`, `tenant_identity`, `limit_config`, `feature_suspension`, `subscription`, `cost_allocation`, `source_config`, `expertise_item`, `capture`, `tracked_link`, `thread_claim`, `outreach_ledger`, `rate_limit_counter`, `decision_event`, `safety_incident`, `notification`, `cost_event`, `deletion_request`, `tombstone`) |
| Adapter | `tier: T1_OWN/T2_RENT` | `tier: green/grey`, `requiresLogin: false`, `authorMatch`; thêm `TenantChannelAdapter` |
| Nguồn | HN, YouTube, Reddit, X, local, paste | FB group/page, YouTube, TikTok, tuyển dụng, thầu, own-channel, Capture Gateway |
| Đường sống độc lập | HN | Own-channel + capture + YouTube API + muasamcong |
| Vòng đời | YouTube 30 ngày, mặc định 180 | + thô grey 30 ngày, PII mask, tombstone, xoá ≤ 72 giờ |
| Judgment | 1 công thức | 2 làn (hội thoại / sự kiện), confidence, risk, expected, guardrails ở server |
| Soạn lời | 2–3 phương án | + RAG kho chuyên môn, `opener_style`, grounding check |
| Outcome | Bấm tay; agent không ghi | Tự ghi posted/responded/clicked/call; tay cho deal/lost |
| Learning | ≥ 3 outcome/segment; prior để mở | Co Bayes về prior chung leave-one-out (α = 10), baseline làm trơn (β = 20), segment xếp hạng ≠ segment học, bandit 80/20 |
| Overlap | Chỉ đo | Đo + trần mỗi thread |
| Chi phí | 3–17% doanh thu @ $99 | Công thức `C_shared/N + C_private`; ≤ $0,50 chỉ khi N ≥ 10–20 workspace/ngách |

### 15.1. Sửa ở 2.1 theo review độc lập (29/11/2026)

Nguồn: bản review (đã xoá, xem git history). Danh sách đối chiếu với PRD ở `../prd/03-pipeline.md` §14.1.

| Vấn đề | Sửa |
|---|---|
| `relation` là nhãn dùng chung | Pass 1 chỉ có `sells_something`/`sells_what`; `decision.relation_to_offer` ở pass 2 (§6.1) |
| Vòng phụ thuộc `opener_style` ↔ score | `rank_segment_key` (không có opener) cho scoring; `learn_segment_key` snapshot trên action (KIEN-TRUC-PIPELINE §4.1) |
| Công thức học: chia cho 0, đếm trùng, `good > n` | KIEN-TRUC-PIPELINE §4.2 leave-one-out, `p_ref` làm trơn, đếm theo action duy nhất đã chín; `UNIQUE (action_id, stage)` |
| Không đo được TTD/acceptance/overlap/grey | `decision_event` + `POST /v1/events`; định nghĩa đơn vị ở §5.7, §9.1 |
| Outcome không gắn action | `outcome.action_id NOT NULL`, action `dm/offline`, quy tắc gán nguồn (KIEN-TRUC-PIPELINE §3.7) |
| `chooseNBA` mặc định `reply_now`; outreach không có ngưỡng; review accept được | KIEN-TRUC-PIPELINE §3.4: mặc định `wait`, `score ≥ 4,0`, 422 cho accept không hợp lệ |
| `is_op` bị chấm 0 | Bỏ; chỉ loại khi tác giả là chính tenant (KIEN-TRUC-PIPELINE §3.1) |
| Rào chắn vượt được khi đồng thời | Giữ suất lúc hiển thị, lock + unique, đếm reserved (KIEN-TRUC-PIPELINE §3.4); `rate_limit_counter` |
| Thiếu `source_id`, `project`, `tax_id`, `deletion_request`, `skip_reason_code` | Thêm vào §2.2 |
| Capture/tiêu đề không bị xoá; FK chéo phạm vi | §5.5, §2.1 |
| Phát hiện posted/responded chưa có thuật toán | Ma trận phủ + thuật toán khớp + ngưỡng xác nhận (KIEN-TRUC-PIPELINE §3.7) |
| Bandit không bảo đảm trần 20% | 80/20 cứng (KIEN-TRUC-PIPELINE §4.3) |
| Me-too, `w_stack`, `ads_prohibited`, backfill, suppression vĩnh viễn | §6.2, KIEN-TRUC-PIPELINE §3.1, §5.1, KIEN-TRUC-PIPELINE §3.6 |
| Bảng chi phí không có N, vượt trần | §7 viết lại theo N |

### 15.2. Sửa ở 2.2 theo review lần hai (29/11/2026)

Nguồn: bản review (đã xoá, xem git history).

| Vấn đề | Sửa |
|---|---|
| Thu thập grey trước khi có ý kiến pháp lý | `source_config.legal_register_ref` bắt buộc với grey; PRD Cổng 0a trước spike |
| Capture nhóm kín không có căn cứ | `capture.source_visibility`, `attested_by_user`, thô 7 ngày (§5.5, §5.10) |
| Đếm sớm action thành công làm lệch tỷ lệ | Cohort cố định 14 ngày (KIEN-TRUC-PIPELINE §3.7, KIEN-TRUC-PIPELINE §4.1) |
| `responded` tính cả người khác | Chỉ tính chính `decision.party`; còn lại là `other_engagement` (KIEN-TRUC-PIPELINE §3.7) |
| Outcome thiếu thứ tự/nhất quán | Tự thêm `responded` khi có `call/deal`; `no_response` tạm; trạng thái cuối khoá (KIEN-TRUC-PIPELINE §3.7) |
| "1 tenant = 1 offer" còn sót | §13 #6 sửa; đa dự án đã chốt |
| Thiếu bảng kết nối own-channel, `source_config` không có `capture` | `tenant_channel`, `tenant_identity`; `tier` có `capture`, thêm `scope` |
| Độ tin cậy/rủi ro không có công thức số | KIEN-TRUC-PIPELINE §3.3: hàm tất định + hiệu chuẩn ở Cổng 1 |
| Không có cơ chế khoá tính năng | `feature_suspension` |
| Chống ghi trùng; `GET /queue` có tác dụng phụ | Unique cho thread/signal/decision/action; `GET /queue` chỉ đọc, `POST /queue/impressions` idempotent; phiên = ngắt sau 30 phút |
| PIP-006 không có giá trị; thiếu `thread_cap` trong enum; race quota 30 ngày | `limit_config` (giá trị ở PRD PIP-006), counter theo cộng đồng; enum bổ sung; advisory lock theo (tenant, org) |
| "Sửa rồi chấp nhận" không làm được | Soạn nháp khi mở dòng; `PATCH /v1/actions/:id`; accept theo `action_id` (§4, §10) |
| Nóng/ấm chưa định nghĩa; ghi đè version | Theo dải heat; `decision.version`, `superseded` (KIEN-TRUC-PIPELINE §3.6) |
| PIP-018 thiếu dữ liệu | `subscription`, `cost_allocation`, `cost_event` có quantity/unit_price; công thức §7.5 |
| Trần $1 không bảo đảm khi N nhỏ; thiếu chi phí vận hành | Ngân sách grey theo ngách (§7.4); thêm recheck/retry, embedding, hosting (§7.2) |
| YouTube giữ quote; xoá không lan ra ngoài; PII chỉ regex | §5.5: xoá quote YouTube, `provider_cleanup`, LLM không lưu, backup ≤ 35 ngày; §6.0: NER + bộ kiểm |
| Phiên đầu ≥ 10 dòng không bảo đảm | PRD PIP-028: mục tiêu + trạng thái rỗng có hướng dẫn |
| Reply survival là KPI beta nhưng PIP-010 ở P1 | `../prd/03-pipeline.md` §5.2: chuyển sang Cổng 3 |

### 15.3. Thêm đường prototype (01/12/2026)

| Mục | Thêm |
|---|---|
| Khai nguồn | Bản khai ở `#qt` theo `../prd/06` (cách lấy, tầng, trần chi phí, trạng thái, nhật ký) |
| Chạy thử | Script fetch ghi `run-<run>.json`; nguồn qua Apify thì ghim actor + build, trần USD mỗi lần, xoá dataset Apify |
| Nhập | `records.mjs` (bản ghi, sự kiện) → `config/selection/` (người chọn, không viết văn) → `feed-build.mjs` (mẫu, luật gói) → `RIGHTLY_EXT`, `RIGHTLY_REG`; bản khai sinh từ khối này |

Đây là đường prototype; kiến trúc đích vẫn là adapter + Query Registry §5.1–§5.2.

