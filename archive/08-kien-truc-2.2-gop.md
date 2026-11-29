# Kiến trúc sản phẩm — Demand Signal Agent

**Phiên bản:** 2.2 · **Ngày:** 29/11/2026 · **Khớp với:** [`PRD-PIPELINE.md`](../PRD-PIPELINE.md) (Giai đoạn 3) và [`PRD.md`](../PRD.md) (Radar, GĐ1–2)
**Thay thế:** Kiến trúc 1.0 (lưu ở [`archive/06-kien-truc-v1.md`](06-kien-truc-v1.md)). §17 liệt kê thay đổi.

> ⚠️ **PRD 4.0 (29/11/2026) đổi thứ tự sản phẩm:** Radar miễn phí (giai đoạn 1–2) đi trước Pipeline (giai đoạn 3). Tài liệu này mô tả **Pipeline và lớp thu thập dùng chung**; phần riêng của Radar (occurrence, chủ đề nỗi đau, watchlist, digest, trang SEO, nhật ký đọc) nằm ở [`KIEN-TRUC-RADAR.md`](../KIEN-TRUC-RADAR.md).

> **Quy ước trích dẫn:** luôn ghi rõ **tên file**, không viết `PRD §x` trần.
> `PRD-PIPELINE.md §x` → spec **Pipeline (GĐ3)** — tài liệu này mô tả nó.
> `PRD.md §x` → spec **Radar (GĐ1–2)**.
> `KIEN-TRUC-…md §x` → kiến trúc tương ứng.

---

> 📦 **ĐÃ TÁCH — Đợt 3, 29/11/2026.**
> Bản gộp 2.2 tách thành [`../KIEN-TRUC-NEN-TANG.md`](../KIEN-TRUC-NEN-TANG.md) (nền tảng, lớp thu thập dùng chung) và [`../KIEN-TRUC-PIPELINE.md`](../KIEN-TRUC-PIPELINE.md) (phán đoán, NBA, vòng học).
> Giữ lại làm lịch sử: **số mục đã đổi** so với hai tài liệu mới, và các trích dẫn `#Lxxx` bên ngoài trỏ về đây.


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

**Phân biệt hai loại bảng** để câu kiểm tra ở PRD-PIPELINE §15 không bị hở:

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
| `weight` | **Hai tầng:** prior dùng chung (ẩn danh, opt-in) + delta tenant | §8 |

> **Quy tắc cứng:** mọi truy vấn đọc `signal`/`thread`/`party` phải lọc `owner_tenant_id IS NULL OR owner_tenant_id = :tenant`. Cài ở tầng repository, có test riêng. Đây là lỗi rò dữ liệu dễ xảy ra nhất.
>
> **Ràng buộc cùng phạm vi (khoá ngoại):** bản ghi dùng chung **không được** tham chiếu bản ghi riêng tenant. Cụ thể: `signal.subject_party_id`, `party.org_party_id`, `signal.thread_id` phải trỏ tới bản ghi có cùng `owner_tenant_id` hoặc `owner_tenant_id IS NULL` (khi chính nó dùng chung thì đích phải dùng chung). Kiểm bằng trigger trong Postgres. Trạng thái kiểu "đã từng phản hồi" **không** lưu trên `party`, mà suy ra từ `action`/`outcome` của đúng tenant.

### 2.2. Lược đồ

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
  UNIQUE NULLS NOT DISTINCT (source_id, external_id, owner_tenant_id)   -- upsert, chạy lại không tạo trùng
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
  is_metoo bool, metoo_parent_id NULL, -- "me too" kế thừa intent của cha − 1 (§7.1)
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
  trigger_strength int NULL,    -- 0..3 (PRD-PIPELINE §8.2)
  topics text[],
  pii_found bool,
  model_version, prompt_version, computed_at
)

-- ============ RIÊNG TENANT: phán đoán ============
decision(
  id, tenant_id, project_id, party_id, entry_signal_id,
  lane,                         -- conversation | trigger
  relation_to_offer,            -- buyer | competitor | vendor_other | peer | unknown — THEO OFFER (pass 2)
  relevance bool, intent int NULL, fit int NULL,
  pain text, angle text, quote text,
  score numeric, score_breakdown jsonb,
  confidence numeric,           -- 0..1 (§7.3)
  risk jsonb,                   -- {mod_delete, community_sensitivity, overlap, outreach_quota}
  expected jsonb NULL,          -- {response_rate, n, source: prior|tenant}
  verdict,                      -- act | review | wait | skip
  reason text,                  -- sinh bằng code từ score_breakdown
  nba_type, nba_payload jsonb, alternatives jsonb,
  rank_segment_key,             -- persona|signal_kind|source_id|market (KHÔNG có opener_style)
  status,                       -- pending | served | accepted | skipped | expired | superseded
  review_confirmed_at NULL,     -- người dùng bấm "Tôi đã kiểm tra" cho verdict = review
  skip_reason_code NULL,        -- enum: wrong_person | competitor | not_relevant | too_old | risky | thread_cap | expired | other
  decided_at NULL,
  version int, is_current bool, -- tính lại khi có trả lời mới → version mới, bản cũ = superseded (giữ lịch sử)
  model_version, prompt_version, scoring_version, computed_at, expires_at,
  UNIQUE (project_id, entry_signal_id, version)
)

action(
  id, tenant_id, project_id, decision_id NULL,  -- NULL chỉ cho action dm/offline tạo khi ghi outcome tay
  channel,                      -- public_reply | own_channel_reply | dm | org_public_channel | offline
  opener_style,                 -- help_answer | resource_share | case_story | clarify_question | honest_pitch
  draft_text, variant, lang,
  expertise_refs uuid[],        -- mục kho chuyên môn được trích (D7)
  tracked_link_id NULL,
  repetition jsonb,             -- {max_sim, question_ratio, help_ratio}
  status,                       -- suggested | accepted | posted | skipped
  edited_by_user bool, original_draft_text NULL,   -- "sửa rồi chấp nhận": lưu bản gốc để đo
  accepted_at, posted_at, posted_detected_by, -- auto_recheck | user_tap
  source_id, learn_segment_key, -- snapshot lúc accept: rank_segment_key + opener_style
  external_comment_id,
  survival_status, survival_checked_at,
  UNIQUE (decision_id, variant)
)

outcome(
  id, tenant_id, action_id NOT NULL, party_id,
  stage,                        -- posted | responded | clicked | call | deal | lost | wrong_person | no_response
  deal_value numeric, currency, reason_code,   -- enum, không free-text
  source,                       -- auto_recheck | tracked_link | calendar | timeout | user_tap
  match_confidence numeric NULL, -- với auto_recheck (§7.7)
  occurred_at, recorded_at,
  idempotency_key UNIQUE,       -- chống ghi trùng từ webhook/recheck
  UNIQUE (action_id, stage)
)

pipeline(                        -- view ghi được trên outcome
  tenant_id, party_id, stage, stage_changed_at, owner
)

-- ============ HỌC ============
weight(
  scope,                        -- global | tenant
  tenant_id NULL,
  segment_type,                 -- rank | learn
  segment_key,                  -- rank: persona|signal_kind|source_id|market · learn: rank + |opener_style
  n int, good int, deals int, wrong int,   -- đếm theo ACTION duy nhất đã chín (§8.1)
  posterior numeric,            -- §8
  weight numeric,               -- kẹp 0.3..1.6
  updated_at
)

-- ============ TENANT VÀ CẤU HÌNH ============
tenant(                          -- = workspace (đơn vị tính tiền)
  id, name, segment,            -- A_ai_consulting | B_saas | other
  plan, notify jsonb,           -- {zalo, telegram, email, quiet_hours, max_per_day}
  prior_opt_in bool,            -- mặc định false (opt-in)
  hourly_cost numeric NULL,     -- đơn giá giờ khách tự khai, cho E7
  cost_cap_usd_day numeric, cost_spent_usd_day numeric,
  created_at
)

project(                         -- = một offer; gói giá bán theo số project
  id, tenant_id, name,
  offer, target, competitors jsonb, hypotheses jsonb,
  markets jsonb, platforms jsonb,
  lane_ratio jsonb,             -- mặc định {conversation: 7, trigger: 3}
  channel_benchmarks jsonb,     -- [{channel, period, currency, spend, conversations|leads}] — cùng đơn vị với E7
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
  legal_register_ref,           -- mục trong sổ đăng ký pháp lý (PRD K9); grey không có thì không bật được
  enabled bool, kill_reason, killed_at,
  actors jsonb,                 -- [primary, fallback, ...] — grey phải có ≥ 2
  recheck_hours int[], retention_days int,
  cost_cap_usd_day numeric,
  updated_at, updated_by
)

tenant_channel(                  -- kết nối own-channel (A7)
  id, tenant_id, source_id,     -- "fb_own_page@graph"
  external_id,                  -- page_id
  token_encrypted, scopes text[], status,   -- active | revoked | error
  connected_at, revoked_at
)

tenant_identity(                 -- handle của chính tenant: loại "tác giả là tenant" (§7.1) và khớp posted (§7.7)
  tenant_id, platform, handle, verified_by,   -- oauth | user_declared
  UNIQUE (tenant_id, platform, handle)
)

limit_config(                    -- giá trị giới hạn D6, có version
  version, platform, per_day, per_community_day, cooldown_minutes, active_from
)

feature_suspension(              -- tạm khoá tính năng theo workspace (sự cố an toàn > 5%)
  tenant_id, feature,           -- warm_outreach | hot_notify
  reason, started_at, until NULL, lifted_by NULL
)

subscription(tenant_id, plan, price, currency, period_start, period_end)   -- cho E7

cost_allocation(cost_event_id, tenant_id, project_id, share numeric, usd numeric)   -- phân bổ phần chung

expertise_item(                  -- kho chuyên môn (D7)
  id, tenant_id, kind,          -- case | faq | pricing | doc | link
  title, body, url, embedding vector NULL, created_at
)

capture(                         -- chụp 1 chạm (A11, A12)
  id, tenant_id, via,           -- paste | bot_zalo | bot_telegram | share | extension
  raw_payload NULL,             -- đã che PII TRƯỚC khi lưu; xoá sau 30 ngày (raw_expires_at)
  source_url NULL, thread_id NULL,
  source_visibility,            -- public | private_group
  attested_by_user bool, attested_at NULL,   -- bắt buộc với private_group (PRD A11): là thành viên, chỉ dùng cho mình
  raw_expires_at,               -- 30 ngày; private_group: 7 ngày
  parsed_at, status
)

tracked_link(id, tenant_id, action_id, code, target_url, clicks int, first_click_at)

thread_claim(                    -- trần mỗi thread (D8): giữ suất lúc HIỂN THỊ
  thread_id, tenant_id, decision_id,
  status,                       -- reserved | active | released
  reserved_at, expires_at,      -- reserved hết hạn sau 24 giờ nếu không accept
  UNIQUE (thread_id, tenant_id)
)

outreach_ledger(                 -- rào chắn warm_outreach (D9)
  tenant_id, org_party_id, action_id,
  status,                       -- reserved (lúc accept) | posted | released
  reserved_at, posted_at
  -- kiểm "1 lần/30 ngày" trong transaction có advisory lock theo (tenant_id, org_party_id): chống race xuyên ngày
)

rate_limit_counter(              -- slot / giới hạn ngày (D6), theo limit_config hiện hành
  tenant_id, platform, community NULL, day,   -- community NULL = cấp nền tảng; day theo Asia/Ho_Chi_Minh
  reserved int, posted int, last_posted_at, limit_version,
  PRIMARY KEY (tenant_id, platform, coalesce(community, ''), day)
)

decision_event(                  -- nhật ký hàng đợi, append-only (K8)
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

deletion_request(id, subject_ref_hash, received_at, due_at, status, completed_at, tombstone_hash,  -- K5, due_at = +72 giờ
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
│ 2. CORPUS (Postgres)  thread · signal · party  (owner_tenant_id)  │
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
[T] prefilter (code) → LLM pass 2 (có relation_to_offer) → score theo làn (§7.1)
    → confidence + risk (§7.3) → verdict theo ngưỡng (§7.1) + reason
    → NBA (§7.4) → ghi decision (status = pending)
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
[S+T] recheck tìm câu của người dùng trong thread    → outcome: posted     (§7.7, nguồn hỗ trợ)
[S+T] recheck thấy có trả lời dưới câu đó           → outcome: responded  (§7.7)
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
- **Lấy bù 30 ngày (G3):** khi dự án mới đăng ký, với mỗi truy vấn, so `query.coverage_from` với `now − 30 ngày`. Corpus đã phủ đủ thì dùng ngay; thiếu khoảng nào thì chạy `backfill` đúng khoảng đó (trần chi phí riêng). Dữ liệu thô đã purge vẫn còn `quote` + nhãn, đủ để chấm điểm.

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

Thêm nguồn hoặc đổi provider = thêm một file adapter + một dòng `source_config` + một mục ở PRD-PIPELINE §10.2. **Không sửa lõi.**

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
| **Văn bản gốc từ grey** | Xoá sau **30 ngày** | `raw_expires_at = first_seen + 30d`; job `purge` đặt `text = NULL`, giữ `quote` + nhãn + link |
| YouTube | Xoá/refresh trong 30 ngày | Sau 30 ngày xoá **cả `text` lẫn `quote`**; chỉ giữ số liệu tổng hợp không chứa nội dung (đếm theo segment, nhãn) |
| Capture từ nhóm kín | Riêng tư, tối thiểu | `raw_payload` và `signal.text` xoá sau **7 ngày**; không bao giờ vào corpus dùng chung |
| PII trong nội dung | Không lưu SĐT/email cá nhân | Che **trước khi** ghi DB (§6.0), áp cho `signal.text`, `signal.quote`, `thread.title`, `capture.raw_payload`; `pii_masked = true` |
| `thread.title`, `capture.raw_payload` | Xoá sau **30 ngày** như văn bản gốc | Cùng job `purge` |
| Mặc định | Tự xoá sau **180 ngày** nếu không có decision `accepted`, action hay outcome | Soft-delete rồi hard-delete |
| Yêu cầu xoá | Xử lý ≤ 72 giờ (K5) | `deletion_request` (due_at = +72 giờ, cảnh báo khi còn 24 giờ) → xoá party + signal → ghi `tombstone` để không thu lại → cập nhật `downstream` |
| **Hệ thống ngoài** | Xoá phải lan ra ngoài DB | **Provider:** xoá dataset/run của actor ngay sau khi nhập (job `provider_cleanup`). **LLM:** chỉ dùng endpoint không lưu dữ liệu hoặc có DPA quy định thời hạn. **Backup:** xoay vòng ≤ 35 ngày; `deletion_request.downstream.backups_expire_at` ghi ngày bản backup cuối cùng còn chứa dữ liệu hết hạn |
| Token fanpage của tenant | Mã hoá khi lưu; xoá ngay khi tenant ngắt kết nối | |
| Capture | Riêng tenant; xoá theo tenant | |

> **Nguyên tắc:** tách **dữ liệu thô (hết hạn)** khỏi **dữ liệu tổng hợp (bền)**. GTM knowledge, prior và báo cáo vẫn sống sau khi dữ liệu thô hết hạn.

### 5.6. Nhà cung cấp bên thứ ba

**Quyết định D1 giữ nguyên (PRD-PIPELINE §10.2):** MVP dùng **một provider (Apify)** cho mọi nguồn cần nhiều bước. Provider nằm *sau* adapter, không bao giờ *trong* lõi.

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

### 5.7. Tầng Xám — cài đặt rào chắn (PRD-PIPELINE §10.3)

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

### 5.8. Kênh của chính tenant (A7)

- Kết nối bằng OAuth Facebook Login for Business. Quyền tối thiểu để đọc bài và bình luận trên Page của tenant.
- Đăng ký **Page webhooks** (feed) để nhận bình luận gần thời gian thực; poll mỗi giờ làm dự phòng.
- Token mã hoá (KMS hoặc pgcrypto), không bao giờ trả về client, thu hồi được.
- **Chỉ đọc.** Không dùng quyền đăng/trả lời. Người dùng tự trả lời trên Facebook.
- *Cần kiểm chứng ở Cổng 0:* tên quyền chính xác và yêu cầu App Review cho từng quyền.

### 5.9. Nguồn sự kiện kích hoạt (A10)

| Nguồn | Adapter | Đầu ra |
|---|---|---|
| Tin tuyển dụng (TopCV, ITviec, VietnamWorks) | `jobs@apify` (grey) | `signal.kind = job_post`, `subject_party_id` = tổ chức; `enrichment.trigger_type` |
| Gói thầu | `tender@muasamcong` (green) | `signal.kind = tender` |
| Doanh nghiệp mới, gọi vốn | P1 | `company_registration`, `funding` |

Không có `thread`. Tổ chức được dedupe theo domain, mã số thuế hoặc tên chuẩn hoá. `party.public_channels` **chỉ** lấy từ chính tin đăng hoặc website tổ chức.

### 5.10. Capture Gateway (A11, A12)

| Kênh | Cơ chế | Ghi chú |
|---|---|---|
| Paste | `POST /v1/capture` (text hoặc link) | Có sẵn trong prototype v3 |
| Bot Telegram | Webhook bot; người dùng forward tin/đường link | Map `chat_id → tenant` qua mã liên kết một lần |
| Bot Zalo OA | Webhook OA nhận tin người dùng gửi tới OA | *Cần kiểm chứng ở Cổng 0:* forward tin từ nhóm sang OA có giữ nội dung/tác giả không |
| Share (PWA) | Web Share Target API | P1 |
| Extension | Đọc DOM trang đang xem khi người dùng bấm; không tự cuộn/mở trang/chạy nền | P1, chờ luật sư (Q7) |

**Nhóm kín:** khi capture từ nhóm kín (người dùng chọn hoặc hệ thống nhận ra URL nhóm kín), bắt buộc `attested_by_user` (là thành viên, nội dung chỉ dùng cho chính mình) trước khi xử lý; đặt `source_visibility = private_group`, thời hạn thô 7 ngày.

Luồng xử lý: `capture` → **PII mask** → LLM tách thành node (tác giả, nội dung, quan hệ cha–con nếu có) → `thread(kind=captured, source_tier=capture, owner_tenant_id)` + `signal` → enrichment → judgment **chỉ cho tenant đó**.

Bot cũng dùng chiều ngược lại cho **Notifier** (H1, H3).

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
2. Khớp ngữ nghĩa với offer của tenant (BM25 trước, `pgvector` khi cần)
3. `intent_prior > 0` theo tín hiệu code (có `?`, "tìm", "ai biết", "thay thế cho", me-too)
4. Signal có `owner_tenant_id` chỉ đi vào fan-out của đúng tenant đó

Prefilter **phải version hoá** vì nó ảnh hưởng recall (chỉ số recall ở PRD-PIPELINE §5.2).

**Me-too (code, trước scoring):** `is_metoo` do code đặt (cụm "same here", "+1", "mình cũng vậy"… ngắn, là con trực tiếp). Node me-too **không** gọi pass 2 để lấy intent; `intent = max(0, parent.intent − 1)`, các nhãn khác kế thừa từ cha.

### 6.3. Hợp đồng prompt

- Mọi prompt có `prompt_version`; kết quả lưu kèm version.
- `response_format: json_object`, có fallback (đã có trong `llm.js`).
- LLM không bao giờ trả số điểm cuối, chỉ trả nhãn rời rạc.
- Cache theo `content_hash`.
- Bộ mẫu đánh giá: 300 tín hiệu (pass 1 + 2) và 100 câu trả lời (D11). Chạy lại mỗi lần đổi prompt/model.

---

## 7. Judgment — phán đoán theo tenant

### 7.1. Chấm điểm — hai làn

```ts
// Làn hội thoại (PRD-PIPELINE §8.1)
score = intent
      * (1 + authority / 3)
      * heatWeight(branch_latest_at)          // 1.25 / 1.10 / 0.85 / 0.60 / 0.35 / 0.80
      * (unanswered ? 1.30 : reply_count < 3 ? 1.10 : 1.0)
      * (1 + 0.10 * Math.min(5, metoo_count))
      * (thread.ads_prohibited ? 0.85 : 1.0)  // cờ riêng, KHÔNG dùng rules_risk
      * learnWeight(rankSegment)              // §8, segment KHÔNG có opener_style; kẹp 0.30..1.60

partyScore = max(score) * (1 + 0.15 * Math.min(3, relatedCount - 1))

// Làn sự kiện (PRD-PIPELINE §8.2)
orgScore = trigger_strength * fit
         * recencyWeight(created_at)          // ≤7d 1.2 · ≤30d 1.0 · ≤60d 0.6 · cũ hơn: loại
         * Math.min(1.45, 1 + 0.15 * otherEventsIn60d)   // sự kiện KHÁC, dedupe theo signal.event_key
         * learnWeight(rankSegment)
```

`score = 0` khi: `!is_human || is_promo || relation_to_offer ∈ {competitor, vendor_other} || !relevance || authorIsTenant`.
**Chủ bài (`is_op`) không bị loại**: ở nhóm FB, người hỏi thường chính là người đăng bài. `authorIsTenant` = tác giả là chính tenant (handle đã khai trong cấu hình own-channel).

**Ngưỡng (`verdictFromScore`, PRD-PIPELINE §8.3, có `scoring_version`):**

```ts
function verdictFromScore(lane, s, confidence): Verdict {
  if (s === 0) return "skip"
  const act = lane === "conversation" ? s >= 2.0 : s >= 4.0
  if (!act) return "wait"
  return confidence < 0.5 ? "review" : "act"
}
```

**Ghép hàng đợi:** hai làn không trộn điểm. Pool chỉ gồm decision `verdict ∈ {act, review}`, chưa hết hạn, NBA khả thi. Số dòng mỗi làn = phần dư lớn nhất trên `project.lane_ratio` (chuẩn hoá về tổng 1; làn có tỉ lệ 0 thì bỏ). Làn thiếu thì nhường cho làn kia. Thứ hạng lúc hiển thị được ghi vào `decision_event` (`rank`), để "Top-10" tái lập được.

### 7.2. `reason` — sinh bằng code

Sinh từ `score_breakdown`, cùng ngôn ngữ với UI:

```
"Chưa ai trả lời câu hỏi về chi phí; nhánh còn nóng (2 giờ);
 họ tự nêu là chủ một công ty logistics 50 người → người quyết định."

"Công ty X tuyển 2 vị trí AI engineer trong 10 ngày; đã có gói thầu
 'chuyển đổi số' tháng trước → nhu cầu tự động hoá đang mở."
```

### 7.3. Độ tin cậy, rủi ro, kết quả kỳ vọng *(mới — C5, C6, C7)*

```ts
// Hàm tất định, có version (scoring_version); giá trị khởi đầu, hiệu chuẩn ở Cổng 1
labelAgreement =                // pass 2 chạy 2 lần (nhiệt độ > 0) cho candidate có score ≥ ngưỡng act
    sameRelation && sameIntent        ? 1.0
  : sameRelation && |Δintent| === 1   ? 0.7
  :                                     0.4

dataCompleteness =              // 0.5..1.0
    0.5
  + 0.25 * (hasParentChain || lane === "trigger")   // có ngữ cảnh nhánh cha (capture thường thiếu)
  + 0.25 * (hasSelfStatedRole || lane === "trigger")

segmentEvidence = Math.min(1, 0.5 + nReal(rankSegment) / 40)   // nReal: không tính pseudo-count

confidence = labelAgreement * dataCompleteness * segmentEvidence     // 0.1..1.0
verdict    = verdictFromScore(lane, score, confidence)               // §7.1
```

**Hiệu chuẩn (Cổng 1):** trên bộ 300 tín hiệu gán nhãn tay, vẽ tỷ lệ "đáng hành động" theo dải confidence. Ngưỡng 0,5 chỉ giữ nếu dải < 0,5 có precision thấp hơn rõ rệt; đổi thì tăng `scoring_version`.

| `risk` | Cách tính (dùng chung, ẩn danh, làm trơn) |
|---|---|
| `mod_delete` | `(xoá_c + 1·p_all) / (posted_c + 1)` với `p_all` = tỷ lệ bị xoá toàn hệ thống; `xoá_c`, `posted_c` = số lượt bị xoá / đã đăng trong cộng đồng c (từ `safety_incident` kind `mod_deleted`). Cộng thêm 0,2 nếu `rules_risk = high` |
| `community_sensitivity` | Như trên nhưng với mọi `safety_incident` (xoá, ban, báo cáo) trong 30 ngày |
| `overlap` | Số tenant đã `thread_claim` thread này |
| `outreach_quota` | Hạn mức `warm_outreach` còn lại trong ngày |

`expected = { response_rate, n, source }` = `good / n` của `rankSegment` (§8.1: `good` là số action có phản hồi). **Chỉ hiển thị khi `n` thật ≥ 20** (gộp prior + tenant, không tính pseudo-count). Dưới mức đó ghi "chưa đủ dữ liệu". C7 là P1: tắt bằng cờ `decision.expected` ở beta.

### 7.4. Chọn NBA và rào chắn

NBA là **hàm tất định**, theo taxonomy đóng ở PRD-PIPELINE §9.1. LLM chỉ viết nội dung, không chọn loại.

```ts
function chooseNBA(d, ctx): NBA {
  if (d.verdict === "skip")                   return "skip"
  if (d.verdict === "wait")                   return "wait"
  // từ đây: verdict ∈ {act, review}; review vẫn có NBA nhưng accept cần review_confirmed
  if (d.lane === "trigger")
    return outreachAllowed(d, ctx) ? "warm_outreach" : "wait"
  if (ctx.thread.is_own_channel)              return "reply_own_channel"
  if (respondedBefore(ctx.tenant, ctx.party)) return "dm_after_reply"   // suy ra từ outcome của đúng tenant
  if (activeClaims(ctx.thread, { excluding: ctx.tenant }) >= ctx.cap)
                                              return "skip"             // D8, skip_reason: thread_cap
  if (ctx.thread.ads_prohibited || !ctx.expertiseMatch)
                                              return "reply_help_only"
  if (ctx.signal.metoo_count >= 2)            return "reply_to_parent"
  if (ctx.enrichment.persona === "complainer"
      && mentionsCompetitor(ctx))             return "reply_switch"
  if (ctx.signal.unanswered && isHot(ctx))    return "reply_now"        // isHot: trả lời mới nhất ≤ 48 giờ
  return "wait"                               // mặc định an toàn, KHÔNG phải reply_now
}

function outreachAllowed(d, ctx): boolean {   // PRD-PIPELINE §9.1 — rào chắn warm_outreach
  return d.score >= 4.0                         // ngưỡng PRD-PIPELINE §8.3
      && ctx.org.public_channels.length > 0
      && outreachReservedOrPostedToday(ctx.tenant) < 5   // tính cả reserved
      && !touchedOrgWithin(ctx.tenant, ctx.org, 30 /* ngày */)
      && ctx.trigger.verifiable                 // url nguồn còn sống
}
```

Có **bảng sự thật** (truth table) làm test cho đủ 9 NBA, gồm các ca biên: đã có trả lời nhưng chưa nguội → `wait`; `review` → vẫn sinh NBA nhưng `accept` bị chặn tới khi xác nhận.

**Thực thi rào chắn ở server, trong transaction:**

| Rào chắn | Lúc nào | Cách chống vượt khi đồng thời |
|---|---|---|
| **Trần thread (D8)** | Khi **impression** (`POST /queue/impressions`, idempotent): `thread_claim` = `reserved`, hết hạn 24 giờ. Accept → `active`. Skip/hết hạn → `released` | `SELECT … FOR UPDATE` trên thread (hoặc advisory lock theo `thread_id`); đếm `reserved + active`; `UNIQUE (thread_id, tenant_id)` |
| **Slot ngày (D6)** | Khi **accept**: `rate_limit_counter.reserved++`; khi posted: `posted++`; huỷ: `reserved--` | Advisory lock theo `(tenant, platform, day)`; vượt trần → API trả **429** kèm thời điểm mở lại |
| **Quota outreach (D9)** | Khi **accept**: `outreach_ledger` = `reserved`; posted → `posted`; huỷ/hết hạn 48 giờ → `released` | Lock theo `(tenant, day)`; đếm `reserved + posted` |
| **Chấp nhận hợp lệ** | `POST /accept` | Chỉ nhận `verdict = act`, hoặc `review` đã có `review_confirmed_at`; NBA ∈ {wait, skip} → **422** |

### 7.5. Soạn lời *(mới — D1, D7)*

1. Truy xuất (RAG) top-k `expertise_item` theo `pain` + `angle`.
2. Sinh 2–3 phương án, mỗi phương án **một `opener_style`** khác nhau. Ở beta, thứ tự hiển thị cố định theo trung bình tốt nhất; bandit (§8.2) là P1, bật bằng cờ.
3. **Kiểm tra grounding (D7):**
   - `case_story`, `resource_share`, `honest_pitch` **bắt buộc** có ≥ 1 `expertise_refs`; câu trích phải khớp nội dung mục đó. Không có mục phù hợp → không sinh 3 kiểu này.
   - `help_answer`, `clarify_question` **không được nhắc sản phẩm/dịch vụ**: kiểm bằng danh sách tên sản phẩm + LLM; vi phạm thì sinh lại, không chỉ đổi nhãn.
4. Kiểm tra lặp khuôn so với **mọi action đã posted của workspace** (D3), cùng tỷ lệ kết thúc bằng câu hỏi và tỷ lệ giúp/chào.
5. Có nhắc sản phẩm thì bắt buộc có câu tự nhận là người làm ra nó (D4). Kiểm bằng code + LLM.
6. Tracked link (tuỳ chọn) chỉ chèn khi cộng đồng không cấm link.

### 7.6. Hạn dùng và xếp hạng lại

- `decision.expires_at` theo dải heat của `branch_latest_at` (cùng bảng `w_heat` PRD-PIPELINE §8.1): **nóng** ≤ 2 ngày → 72 giờ; **ấm** ≤ 7 ngày → 7 ngày; cũ hơn → `verdict = wait` (không vào hàng đợi); làn sự kiện → 30 ngày.
- Queue là **view tính lại mỗi lần đọc**, không phải bảng materialized.
- Party đã được tiếp cận (có action `posted`) thì **tạm** không vào hàng đợi **30 ngày**, trừ NBA `dm_after_reply`. Sau 30 ngày, party quay lại nếu có tín hiệu mới hoặc sự kiện kích hoạt mới (đúng với cửa sổ 30 ngày của `warm_outreach`).
- Thread có trả lời mới → tính lại score của các decision trong thread, tạo **bản ghi version mới** (`version + 1`, `is_current = true`), bản cũ chuyển `superseded`; đặt lại `expires_at`. Decision đã `accepted` không bị tính lại.

### 7.7. Outcome: phát hiện, gán nguồn, pipeline *(mới ở 2.1)*

**Ma trận phủ tự phát hiện** (đo độ chính xác ở Cổng 1; nguồn dưới ngưỡng thì dùng nút bấm):

| Nguồn | `posted` | `responded` | Cách khớp |
|---|---|---|---|
| Fanpage của khách (Graph API) | ✅ | ✅ | ID bình luận từ API; tác giả là Page/handle đã khai |
| YouTube API | ✅ | ✅ | Tìm theo channel ID người dùng khai, trong thread đã accept |
| FB nhóm/fanpage qua provider (🟠) | ⚠️ cần đo | ⚠️ cần đo | Handle khai báo + độ giống văn bản với lời đã soạn; handle có thể không ổn định khi không đăng nhập (Kiến trúc §15 #4) |
| Capture, tuyển dụng, `warm_outreach` | ❌ | ❌ | Nút bấm tay |

**Thuật toán khớp `posted`:** trong lần recheck của thread đã accept, tìm node mới có `author_handle` = handle người dùng khai **và** độ giống ≥ 0,6 với một phương án của action (sau khi người dùng có thể đã sửa). `match_confidence ≥ 0,8` thì ghi tự động; 0,6–0,8 thì hỏi người dùng xác nhận 1 chạm; dưới 0,6 thì bỏ.
**`responded`:** node có `parent_id` = node đã khớp `posted`, **tác giả = `decision.party`** (chính người được tiếp cận), trong 14 ngày. Với `warm_outreach` và tin nhắn riêng: chỉ ghi khi người dùng xác nhận hoặc tin đến từ kênh đã xác minh (fanpage của khách). Trả lời của người khác ghi `other_engagement` trong `nba_payload`, **không** tính là phản hồi, không vào North Star hay learning.

**Thứ tự và tính nhất quán của outcome:**
- `call` hoặc `deal` mà chưa có `responded` → tự thêm `responded` (`source = implied`), vì không thể có cuộc gọi mà chưa có phản hồi.
- `no_response` ghi ở cuối cửa sổ 14 ngày là **tạm**. Phản hồi đến muộn hơn: cập nhật pipeline (`Đang trao đổi`) nhưng **không** đổi kết quả learning của cohort đó (đã chốt ở ngày 14).
- `deal`, `lost` là trạng thái cuối; outcome đến sau trạng thái cuối bị từ chối (409) trừ khi người dùng mở lại.

**Gán nguồn (attribution):** mọi outcome có `action_id` NOT NULL. Ghi tay ở kênh riêng tư mà chưa có action → tạo action `channel = dm | offline` gắn party. Một party có nhiều action thì outcome gán cho action **mới nhất đã posted trước `occurred_at`** trong cùng dự án, trừ khi người dùng chọn action khác.

**Cửa sổ chín (cohort):** action chỉ được đếm vào learning khi đã qua **đủ 14 ngày** kể từ `posted_at`, **kể cả khi đã có phản hồi sớm**. Kết quả được chốt ở ngày 14. Đếm sớm các action thành công sẽ đẩy tỷ lệ lên cao một cách giả tạo.

**Chuyển trạng thái pipeline** (không lùi; trạng thái cuối là `Deal`, `Mất`, `Đóng`):

| Outcome | Pipeline |
|---|---|
| (decision `accepted`) | `Mới` |
| `posted` | `Đã tiếp cận` |
| `responded` | `Đang trao đổi` |
| `clicked` | (không đổi) |
| `call` | `Cuộc gọi` |
| `deal` | `Deal` |
| `lost` | `Mất` |
| `wrong_person`, `no_response` | `Đóng` (không tính là `Mất`) |

**Sự cố an toàn:** `safety_incident` do người dùng khai (beta) hoặc từ kiểm tra còn sống (D10, P1). Tỷ lệ trên 30 ngày, tối thiểu 20 lượt posted; vượt 5% thì tắt `warm_outreach` và thông báo nóng của workspace.

---

## 8. Learning — prior chung × delta tenant (công thức chuẩn duy nhất)

Đây là **bản chuẩn duy nhất** cho PRD F1/F2. Mọi chỗ khác chỉ tham chiếu tới đây.

### 8.1. Đơn vị đếm

- **Mẫu = một action duy nhất** đã `posted` và **đã đủ 14 ngày** (cohort cố định, §7.7). Không đếm theo số dòng outcome, không đếm sớm action đã có phản hồi.
- `good` = số action có **ít nhất một** outcome ∈ {responded, call, deal}. Vì `call` và `deal` đều đi sau phản hồi, `good` cũng chính là số action có phản hồi; `expected.response_rate` (§7.3) dùng đúng biến này. Luôn `0 ≤ good ≤ n`. `deal` được đếm riêng cho báo cáo, không vào trọng số.
- Hai loại segment:
  - **`rank`** = `persona | signal_kind | source_id | market` — dùng khi **chấm điểm** (lúc này chưa có lời).
  - **`learn`** = `rank | opener_style` — dùng sau khi có action (bandit, báo cáo kiểu mở lời).

### 8.2. Trọng số xếp hạng (F1)

```
-- prior chung, LOẠI dữ liệu của chính tenant (leave-one-tenant-out)
p_g(seg, −t)  = (good_g(seg) − good_t(seg) + 1) / (n_g(seg) − n_t(seg) + 2)

-- tỷ lệ của tenant ở segment, co về prior
p_t(seg)      = (good_t(seg) + α · p_g(seg, −t)) / (n_t(seg) + α)          α = 10

-- tỷ lệ nền của tenant (mọi segment), làm trơn, có dự phòng
p_g_all(−t)   = (good_g_all − good_t_all + 1) / (n_g_all − n_t_all + 2)
p_ref(t)      = (good_t_all + β · p_g_all(−t)) / (n_t_all + β)              β = 20

weight(seg)   = clamp( p_t(seg) / p_ref(t), 0.30, 1.60 )
```

- **Tenant mới** (`n_t = 0`): `p_t = p_g(seg)` và `p_ref = p_g_all`, nên `weight = p_g(seg) / p_g_all`. Không có chia cho 0, và prior chung có tác dụng ngay ngày đầu.
- **Tenant không opt-in:** thay `p_g` bằng bộ tham số **seed cố định** (tính từ dữ liệu Cổng 1, có version), không đọc dữ liệu tenant khác. Dữ liệu của tenant đó cũng **không** đóng góp vào prior.
- `weight(seg)` ứng với `w_learn` / `learnWeight(rankSegment)` ở §7.1. Đây là cách hiểu chính xác của "`global_prior × tenant_delta`" trong PRD: `tenant_delta` = độ lệch của tenant so với prior, thể hiện qua phép co.

**Ràng buộc riêng tư:** `weight(scope=global)` chỉ chứa số đếm theo segment. Segment có < 3 tenant đóng góp thì không dùng làm prior (chống suy ngược), rơi về segment cha (bỏ dần `market`, rồi `source_id`).

**Golden test bắt buộc:** một bộ `(n, good)` cố định cho 3 tenant × 4 segment, kết quả `weight` được commit vào repo.

### 8.3. Thử nghiệm kiểu mở lời (F3, P1 — tắt bằng cờ `learning.bandit` ở beta)

Với mỗi decision có ≥ 2 phương án:
- **80%** lượt: phương án có trung bình hậu nghiệm cao nhất lên đầu.
- **20%** lượt: chọn theo Thompson sampling trên `Beta(1 + good + α·p_g, 1 + (n − good) + α·(1 − p_g))` theo `learn` segment.

Trần khám phá 20% vì vậy là **cứng**. Ghi `assignment` vào `nba_payload` (phương án nào hiện đầu, nhánh 80/20) để đo. Mẫu số của bandit là **số lần hiển thị**; mẫu số của learning là **số action posted**; hai số không dùng lẫn.

### 8.4. Học từ dữ liệu âm (F4)

`skip_reason_code` và `wrong_person` cập nhật bộ đếm riêng `skip_rate` theo `rank` segment, dùng để **hạ prefilter/score**, không trộn vào `good/n`.

---

## 9. Mô hình chi phí

### 9.1. Công thức

```
C_t (chi phí/workspace/ngày) = C_shared / N  +  C_private,t

C_shared  = thu thập grey + enrichment pass 1        (chia cho N workspace cùng truy vấn)
C_private = judgment pass 2 + soạn lời + capture + own-channel
N         = số workspace dùng chung bộ truy vấn của ngách
```

Phần dùng chung của một lần chạy được **phân bổ trước** theo `query.owner_projects` (chia đều) và trừ vào trần của từng tenant. Chạm trần của một tenant thì tenant đó không nhận thêm kết quả mới từ lần chạy, chứ không chặn lần chạy của người khác.

### 9.2. Giả định (phải đo lại ở Cổng 0)

| Thành phần | Giả định | $/ngày |
|---|---|---|
| Thu thập grey | 5.000 node/ngày × $0,25–1,00/1.000 *(giá FB chưa đo)* | 1,25–5,00 (chung) |
| Enrichment pass 1 | 250 call | 0,15–0,30 (chung) |
| Judgment pass 2 + soạn lời + grounding | ~25 + ~60 call | 0,10–0,20 (riêng) |
| Nguồn green (YouTube API, Graph API) | Trong hạn mức miễn phí | ~0 |
| Recheck + retry | +20% trên thu thập grey (snapshot, §5.4) | đã gộp vào 1,25–5,00 × 1,2 khi tính ngân sách |
| Embedding (prefilter, RAG) + thông báo | Nhỏ | 0,01–0,03 (riêng) |
| Hosting, DB, giám sát | ~$150/tháng cố định cho toàn hệ thống | 5,00 / ngày ÷ tổng số workspace (chi phí cố định, **không** nằm trong trần biến đổi) |

### 9.3. Chi phí theo N

| N workspace/ngách | C_shared / N | C_t | % doanh thu Solo ($79 ≈ $2,63/ngày) |
|---|---|---|---|
| 1 | 1,40–5,30 | **1,50–5,50** | 57–209% |
| 5 | 0,28–1,06 | **0,38–1,26** | 14–48% |
| 10 | 0,14–0,53 | **0,24–0,73** | 9–28% |
| 20 | 0,07–0,27 | **0,17–0,47** | 6–18% |

**Kết luận:**
- Trần $0,50/ngày (PRD-PIPELINE §5.2) chỉ đạt khi **N ≥ 10** với giá grey thấp, hoặc **N ≥ 20** với giá grey cao. PRD đã đặt trần beta là **$1,00**.
- Beachhead **một ngách** là điều kiện kinh tế, không chỉ là lựa chọn chiến lược: N tăng nhanh nhất khi mọi workspace dùng chung một bộ truy vấn.
- Ở giai đoạn N nhỏ (Cổng 1–2), phải **giới hạn khối lượng grey theo ngách** (ví dụ 1.500 node/ngày) thay vì 5.000, và ưu tiên nguồn green.
- Cổng 0 cho giá FB > $1/1.000 thì cân nhắc giữ Solo ở $99 hoặc giới hạn nguồn grey ở Solo (PRD-PIPELINE §11).

### 9.4. Ngân sách thu thập theo ngách — cách **bảo đảm** trần beta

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

Scheduler dừng nhận thêm node grey của ngách khi chạm ngân sách ngày; phần còn lại ưu tiên nguồn green và capture. Với N nhỏ và giá cao, độ phủ grey **thấp đi** chứ chi phí không vượt trần. Đây là đánh đổi có chủ ý, phải hiển thị trong dashboard nội bộ (K6).

### 9.5. Cách tính E7 (hiệu quả chi phí)

```
cost_project_month = subscription.price × (1 / số project của tenant)          -- phân bổ đều phí gói
                   + Σ cost_allocation.usd (project, tháng)                     -- dữ liệu + LLM phần của project
                   + giờ_làm × tenant.hourly_cost
giờ_làm            = Σ (accepted_at − opened_at) từ decision_event + 3 phút × số action posted (ước lượng thời gian đăng)
CPConv             = cost_project_month / số cuộc hội thoại thật (PRD-PIPELINE §5 "Đơn vị đo")
```

So với `project.channel_benchmarks` **cùng đơn vị** (chi phí mỗi cuộc hội thoại hoặc mỗi lead). Nếu khách chỉ nhập CAC thì hiển thị riêng, không đặt cạnh nhau. ROI chỉ tính khi có `deal_value` + biên lợi nhuận khách khai.

**Bắt buộc phải code:** ước tính chi phí trước khi chạy; ngân sách grey theo ngách (§9.4); phân bổ phần chung theo `owner_projects` vào `cost_allocation`; trần theo tenant và theo nguồn; `cost_event` ghi `run_id`, `source_id`, `origin`, `actor_id`, `quantity`, `unit_price` mỗi lần chạy.

---

## 10. Kiến trúc triển khai

Nguyên tắc: **nhàm chán, một ngôn ngữ, ít thành phần.**

| Thành phần | Chọn | Vì sao |
|---|---|---|
| Ngôn ngữ | **TypeScript** toàn bộ | Prototype là JS/ESM |
| Web/API | **Next.js** (app + route handlers) | Một deploy; PWA + Web Share Target |
| DB | **Postgres** + `jsonb` + `pgvector` (kho chuyên môn) | Một DB cho corpus, queue, RAG |
| Job queue | **pg-boss** | Không thêm Redis |
| LLM | Adapter OpenAI-compatible; mặc định **FPT AI + DeepSeek-V4.1-Flash** | Có trong `llm.js` |
| Bot | Webhook Telegram + Zalo OA trong route handlers | Không cần dịch vụ riêng |
| Tracked link | Route `/l/:code` (302), ghi click | Trong cùng app |
| Mã hoá token | `pgcrypto` hoặc KMS của cloud | Token fanpage của tenant |
| Auth | Magic link / Google OAuth | |
| Observability | Log có cấu trúc + `cost_event` + dashboard nội bộ (K6) | Phải thấy: chi phí theo nguồn, sức khoẻ actor, phụ thuộc grey |

**Không dùng ở v1:** Kubernetes, microservices, Kafka, vector DB riêng, Redis cluster.

> Lựa chọn OSS và nguồn dữ liệu chi tiết: [`NGHIEN-CUU-OSS-VA-DU-LIEU.md`](../NGHIEN-CUU-OSS-VA-DU-LIEU.md). Lưu ý: tài liệu đó viết trước PRD 3.0, chưa có nguồn FB/TikTok/tuyển dụng/thầu.

### 10.1. Tiến trình

```
web (Next.js)       — UI, API, auth, webhooks (bot, Page, lịch), /l/:code
worker-acquire      — discover/expand/recheck nguồn dùng chung; health check
worker-tenant-in    — own-channel ingest, capture parse
worker-enrich       — PII mask + pass 1
worker-judge        — fan-out, scoring, NBA, guardrails, notifier
worker-schedule     — cron: recheck, purge, outcome detection, learn.update, grey_dependency
```

Tất cả đọc/ghi cùng một Postgres. Ở v1 có thể chạy chung một process, tách ra khi tải tăng.

---

## 11. Multi-tenancy và cô lập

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

### 11.1. Overlap — đồng hồ **và** trần mỗi thread

1.0 chỉ đo, không chặn. 2.0 giữ nguyên **không chặn khách theo ngách**, nhưng thêm **trần mỗi thread** (D8), vì cộng đồng VN nhỏ và cháy nhanh hơn.

```
overlap_rate(tuần)    = |distinct thread có event served cho ≥ 2 tenant| / |distinct thread có event served|
thread_cap(community) = mặc định 2; cộng đồng nhạy cảm (community_sensitivity cao) = 1
```

Suất được giữ khi **hiển thị** (`reserved`, 24 giờ), chuyển `active` khi accept, nhả khi skip/hết hạn (§7.4). Tenant không còn suất thì không được hiển thị thread đó (`skip_reason = thread_cap`). Overlap cao kéo dài thì phản ứng đúng là **mở nguồn mới**, không phải từ chối khách.

---

## 12. API surface

REST, versioned, mọi endpoint tenant-scoped qua auth.

```
# Dự án
CRUD   /v1/projects

# Hàng đợi và quyết định
GET    /v1/queue?project=&lane=&source=&market=&limit=   # chỉ đọc, không có tác dụng phụ
POST   /v1/queue/impressions                body: {session_id, items: [{decision_id, rank}]}   # idempotent: served + giữ suất
POST   /v1/events                           body: {decision_id, event_type: opened, session_id}  # idempotent
GET    /v1/decisions/:id
GET    /v1/decisions/:id/context            # nhánh hội thoại / chuỗi sự kiện + lịch sử
POST   /v1/decisions/:id/confirm-review     # verdict = review → cho phép accept
POST   /v1/decisions/:id/accept             body: {action_id}   # 422 nếu verdict/NBA không hợp lệ; 429 nếu vượt slot/quota
POST   /v1/decisions/:id/skip               body: {skip_reason_code}

# Hành động
GET    /v1/decisions/:id/actions            # 2–3 phương án đã soạn khi mở (tạo nếu chưa có)
PATCH  /v1/actions/:id                      body: {draft_text}   # đặt edited_by_user, giữ original_draft_text
POST   /v1/actions/:id/regenerate
POST   /v1/actions/:id/check-repetition
POST   /v1/actions/:id/posted               body: {external_comment_id?}   # dự phòng khi không tự phát hiện được

# Kết quả, CRM, báo cáo
POST   /v1/outcomes                         body: {action_id | {party_id, channel: dm|offline}, stage, occurred_at,
                                                   deal_value?, currency?, reason_code?, idempotency_key}
POST   /v1/outcomes/:id/confirm             # xác nhận khớp tự động có match_confidence 0,6–0,8
POST   /v1/safety-incidents                 body: {action_id, kind}
GET    /v1/pipeline
GET    /v1/parties/:id
GET    /v1/views/weekly
GET    /v1/views/cost-efficiency?project=   # E7: chi phí mỗi cuộc hội thoại vs channel_benchmarks; ROI khi có deal
GET    /v1/views/gtm-knowledge?market=&segment=

# Thiết lập và nguồn vào
POST   /v1/setup/community-map              # đề xuất bản đồ cộng đồng (G2)
POST   /v1/setup/backfill                   # lấy bù 30 ngày (G3)
GET    /v1/queries · POST /v1/queries
CRUD   /v1/expertise                        # kho chuyên môn (G4, D7)
POST   /v1/capture                          # paste / share target
POST   /v1/channels/facebook-page/connect   # OAuth own-channel
DELETE /v1/channels/:id

# Webhooks (không qua auth tenant; xác thực chữ ký)
POST   /hooks/telegram · /hooks/zalo-oa · /hooks/fb-page · /hooks/calendar
GET    /l/:code                             # tracked link

# Riêng tư
POST   /v1/privacy/deletion-requests        # công khai, cho chủ thể dữ liệu (K5) → tạo deletion_request
GET    /v1/admin/deletion-requests?status=  # nội bộ: theo dõi hạn 72 giờ

# Vận hành (nội bộ)
GET    /v1/meta/cost?period=&by=source|tenant
GET    /v1/meta/grey-dependency
GET    /v1/meta/overlap?segment=
POST   /v1/admin/sources/:id/kill           body: {reason, purge?}
GET    /healthz
```

**MCP (P2):** chỉ mở các endpoint đọc. Ghi (accept/posted/outcome) cần người dùng xác nhận. Agent bên ngoài **không** được ghi outcome.

---

## 13. Mở rộng

| Muốn thêm | Phải sửa | Không được sửa |
|---|---|---|
| Một nguồn mới | 1 file adapter + 1 dòng `source_config` (**khai `tier`**) + mục PRD-PIPELINE §10.2 | Lõi, schema, UI |
| Một kênh capture mới | 1 handler trong Capture Gateway | Lõi, schema |
| Một view mới | 1 route đọc + 1 component | Schema |
| Một loại sự kiện kích hoạt | Giá trị mới cho `signal.kind` / `trigger_type` | Đối tượng dữ liệu |
| Một loại NBA mới | PRD-PIPELINE §9 + `chooseNBA` | Đối tượng dữ liệu |
| Một kiểu mở lời mới | PRD-PIPELINE §9.2 + enum `opener_style` | Đối tượng dữ liệu |
| Một tầng học mới | `weight.scope` | Đối tượng dữ liệu |

**Nếu phải thêm đối tượng thứ bảy → đó là sản phẩm khác, không làm.**

---

## 14. Di trú từ prototype hiện tại

### 14.0. Hiện trạng kỹ thuật (audit 28/11/2026)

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
| Vòng học cần ≥ 3 outcome, ghi bằng CLI | `rank.js`, `cli.js` | Thay bằng §8 + ghi tự động |
| **Chưa có nguồn nào cho VN** *(mới)* | Adapter hiện có: HN, X, Reddit, YouTube | Toàn bộ nguồn beachhead (FB, fanpage, jobs, thầu) phải viết mới |

### 14.1. Việc đầu tiên: một schema duy nhất

Tạo `schema.sql` + `types.ts` theo §2.2 (6 đối tượng + bảng phụ trợ). Đây là **single source of truth** cho worker, v3 và app mới.

### 14.2. Đường di trú

| Từ | Sang | Ghi chú |
|---|---|---|
| `data/<project>.state.json` | `thread`, `signal`, `party(kind=person)`, `outcome`, `action` | Script một lần; `source_tier = green` cho HN/YouTube API |
| `personaW` | `weight(scope=tenant)` | Chuyển sang posterior §8; giữ kẹp 0.3–1.6 |
| `demand_signal_agent_v3.html` (ledger) | `tenant` + `decision` + view | v3 là tham chiếu cho view GTM/validator |
| Luồng dán tay trong v3 | `capture(via=paste)` → `thread(kind=captured, owner_tenant_id)` | Gắn tenant ngay |

### 14.3. Điều phải xây mới, không port

- Lưu trữ và multi-tenant (v3 không có).
- Toàn bộ adapter VN + `source_config` + kill switch + health check.
- Own-channel (Graph API, webhook, token mã hoá).
- Capture Gateway + bot.
- PII mask + vòng đời 30 ngày.
- Outcome tự ghi (author match, tracked link, lịch).
- Guardrails ở server: slot, `thread_claim`, `outreach_ledger`.
- Soạn lời có RAG + `opener_style`.

---

## 15. Quyết định kiến trúc còn mở

| # | Câu hỏi | Lựa chọn | Khi nào chốt |
|---|---|---|---|
| 1 | Actor nào cho nhóm FB/fanpage | Chọn theo số liệu Cổng 0 (độ phủ bình luận, giá, input schema không có cookie) | Hết Cổng 0 |
| 2 | Quyền Graph API chính xác cho own-channel + tiến độ App Review PPCA | Kiểm ở Cổng 0 | Hết Cổng 0 |
| 3 | Bot Zalo OA nhận được tin forward từ nhóm (nội dung + tác giả)? | Thử ở Cổng 0; không được thì dùng Telegram + paste | Hết Cổng 0 |
| 4 | Phát hiện "posted" bằng author match có tin cậy với FB grey (handle có ổn định khi không đăng nhập)? | Đo ở Cổng 1; tỷ lệ thấp thì dùng nút bấm tay + tracked link | Cổng 1 |
| 5 | Embedding model cho tiếng Việt (prefilter + RAG) | BM25 trước; `pgvector` + model đa ngôn ngữ khi recall < 60% | Cổng 1 |
| 5a | Giá trị ngưỡng `act` (2,0 / 4,0), α = 10, β = 20, cửa sổ chín 14 ngày | Giá trị khởi đầu; tinh chỉnh bằng dữ liệu Cổng 1, ghi `scoring_version` | Hết Cổng 1 |
| 5b | Provider/LLM đặt ở nước ngoài có phát sinh nghĩa vụ chuyển dữ liệu ra nước ngoài theo luật VN? | Theo ý kiến luật sư (PRD K9) | Cổng 0a, trước mọi thu thập grey |
| 6 | Phân quyền người dùng cho agency (nhiều khách trong một workspace) | **Đa dự án đã chốt** (`project`); còn mở: vai trò, quyền xem pipeline giữa người dùng | Trước gói Team |
| 7 | Giữ v3 như app riêng? | Gộp vào web app (khuyến nghị) | Cổng 2 |

**Đã chốt ở 2.0:**
- Global prior có từ Cổng 2 (opt-in, seed từ Cổng 1, §8).
- YouTube dùng API chính thức (tầng green), đồng bộ với PRD 3.1.
- `relation` (đối thủ/khách) là nhãn theo offer, nằm ở pass 2.
- Phát hiện phản hồi tự động là mặc định (§4).
- Nguồn local VN qua provider/crawler trang công khai (§5.6).

---

## 16. Những gì kiến trúc này **không** làm

- **Không** có adapter nào đăng nhập, dùng cookie, dùng tài khoản của khách hay tài khoản giả. `requiresLogin: false` là kiểu literal.
- **Không** lưu hay yêu cầu thông tin đăng nhập mạng xã hội của khách. Own-channel chỉ dùng OAuth token, chỉ đọc.
- **Không** tự đăng bài, tự gửi tin, tự nhắn riêng, tự gửi `warm_outreach`, không có follow-up tự động.
- **Không** tìm email/SĐT cá nhân; che PII trước khi lưu. `party.public_channels` chỉ chứa kênh công khai của **tổ chức**.
- **Không** suy đoán danh tính thật hay chức danh chưa được nêu.
- **Không** để agent bên ngoài ghi outcome. Hệ thống **được** tự ghi những outcome quan sát được (posted, responded, clicked, call); `deal` và `lost` luôn do người dùng ghi.
- **Không** chặn khách theo ngách; chỉ có trần **mỗi thread**.
- **Không** trả nội dung thô hàng loạt qua API hay export.

---

## 17. Thay đổi so với kiến trúc 1.0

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

### 17.1. Sửa ở 2.1 theo review độc lập (29/11/2026)

Nguồn: [`reviews/2026-11-29-opencode-prd3-kientruc2.md`](../reviews/2026-11-29-opencode-prd3-kientruc2.md). Danh sách đối chiếu với PRD ở PRD-PIPELINE §16.1.

| Vấn đề | Sửa |
|---|---|
| `relation` là nhãn dùng chung | Pass 1 chỉ có `sells_something`/`sells_what`; `decision.relation_to_offer` ở pass 2 (§6.1) |
| Vòng phụ thuộc `opener_style` ↔ score | `rank_segment_key` (không có opener) cho scoring; `learn_segment_key` snapshot trên action (§8.1) |
| Công thức học: chia cho 0, đếm trùng, `good > n` | §8.2 leave-one-out, `p_ref` làm trơn, đếm theo action duy nhất đã chín; `UNIQUE (action_id, stage)` |
| Không đo được TTD/acceptance/overlap/grey | `decision_event` + `POST /v1/events`; định nghĩa đơn vị ở §5.7, §11.1 |
| Outcome không gắn action | `outcome.action_id NOT NULL`, action `dm/offline`, quy tắc gán nguồn (§7.7) |
| `chooseNBA` mặc định `reply_now`; outreach không có ngưỡng; review accept được | §7.4: mặc định `wait`, `score ≥ 4,0`, 422 cho accept không hợp lệ |
| `is_op` bị chấm 0 | Bỏ; chỉ loại khi tác giả là chính tenant (§7.1) |
| Rào chắn vượt được khi đồng thời | Giữ suất lúc hiển thị, lock + unique, đếm reserved (§7.4); `rate_limit_counter` |
| Thiếu `source_id`, `project`, `tax_id`, `deletion_request`, `skip_reason_code` | Thêm vào §2.2 |
| Capture/tiêu đề không bị xoá; FK chéo phạm vi | §5.5, §2.1 |
| Phát hiện posted/responded chưa có thuật toán | Ma trận phủ + thuật toán khớp + ngưỡng xác nhận (§7.7) |
| Bandit không bảo đảm trần 20% | 80/20 cứng (§8.3) |
| Me-too, `w_stack`, `ads_prohibited`, backfill, suppression vĩnh viễn | §6.2, §7.1, §5.1, §7.6 |
| Bảng chi phí không có N, vượt trần | §9 viết lại theo N |

### 17.2. Sửa ở 2.2 theo review lần hai (29/11/2026)

Nguồn: [`reviews/2026-11-29-opencode-review-2-prd31-kientruc21.md`](../reviews/2026-11-29-opencode-review-2-prd31-kientruc21.md).

| Vấn đề | Sửa |
|---|---|
| Thu thập grey trước khi có ý kiến pháp lý | `source_config.legal_register_ref` bắt buộc với grey; PRD Cổng 0a trước spike |
| Capture nhóm kín không có căn cứ | `capture.source_visibility`, `attested_by_user`, thô 7 ngày (§5.5, §5.10) |
| Đếm sớm action thành công làm lệch tỷ lệ | Cohort cố định 14 ngày (§7.7, §8.1) |
| `responded` tính cả người khác | Chỉ tính chính `decision.party`; còn lại là `other_engagement` (§7.7) |
| Outcome thiếu thứ tự/nhất quán | Tự thêm `responded` khi có `call/deal`; `no_response` tạm; trạng thái cuối khoá (§7.7) |
| "1 tenant = 1 offer" còn sót | §15 #6 sửa; đa dự án đã chốt |
| Thiếu bảng kết nối own-channel, `source_config` không có `capture` | `tenant_channel`, `tenant_identity`; `tier` có `capture`, thêm `scope` |
| Độ tin cậy/rủi ro không có công thức số | §7.3: hàm tất định + hiệu chuẩn ở Cổng 1 |
| Không có cơ chế khoá tính năng | `feature_suspension` |
| Chống ghi trùng; `GET /queue` có tác dụng phụ | Unique cho thread/signal/decision/action; `GET /queue` chỉ đọc, `POST /queue/impressions` idempotent; phiên = ngắt sau 30 phút |
| D6 không có giá trị; thiếu `thread_cap` trong enum; race quota 30 ngày | `limit_config` (giá trị ở PRD D6), counter theo cộng đồng; enum bổ sung; advisory lock theo (tenant, org) |
| "Sửa rồi chấp nhận" không làm được | Soạn nháp khi mở dòng; `PATCH /v1/actions/:id`; accept theo `action_id` (§4, §12) |
| Nóng/ấm chưa định nghĩa; ghi đè version | Theo dải heat; `decision.version`, `superseded` (§7.6) |
| E7 thiếu dữ liệu | `subscription`, `cost_allocation`, `cost_event` có quantity/unit_price; công thức §9.5 |
| Trần $1 không bảo đảm khi N nhỏ; thiếu chi phí vận hành | Ngân sách grey theo ngách (§9.4); thêm recheck/retry, embedding, hosting (§9.2) |
| YouTube giữ quote; xoá không lan ra ngoài; PII chỉ regex | §5.5: xoá quote YouTube, `provider_cleanup`, LLM không lưu, backup ≤ 35 ngày; §6.0: NER + bộ kiểm |
| Phiên đầu ≥ 10 dòng không bảo đảm | PRD G3: mục tiêu + trạng thái rỗng có hướng dẫn |
| Reply survival là KPI beta nhưng D10 ở P1 | PRD-PIPELINE §5.2: chuyển sang Cổng 3 |

