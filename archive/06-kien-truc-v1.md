# Kiến trúc sản phẩm — Demand Signal Agent

**Phiên bản:** 1.0 · **Ngày:** 28/11/2026
**Liên quan:** [`../PRD.md`](../PRD.md) (yêu cầu) · Bối cảnh quyết định đã lưu trữ ở [`../archive/`](README.md)

---

## 1. Ba nguyên tắc kiến trúc

Mọi quyết định kỹ thuật dưới đây đều suy ra từ ba nguyên tắc này. Nếu một thiết kế vi phạm một trong ba, nó sai.

**1. Một xương sống, nhiều lớp nhìn.**
Chỉ có **6 đối tượng dữ liệu và một vòng lặp**. Mọi tính năng là một *view* (đọc) trên đó. Thêm tính năng không được thêm đối tượng thứ bảy.

**2. Thu thập dùng chung, phán đoán riêng từng tenant.**
Dữ liệu công khai và nhãn khách quan (người thật? vendor? vai trò?) **giống nhau cho mọi khách** → thu thập và gán nhãn **một lần**. Chỉ phần *liên quan tới offer của ai* mới tính riêng. Đây đồng thời là lời giải **chi phí** và **hào dữ liệu**.

> **Chính xác về hào:** dữ liệu thô **không phải** hào — nó mua được (xem §5.6). Hào là **nhãn + outcome tích luỹ** trên corpus đó, và **độ phủ thị trường local**. Đừng nhầm hai thứ.

**3. LLM gán nhãn, code đếm và xếp hạng.**
LLM chỉ trả nhãn rời rạc. Mọi phép tính điểm, xếp hạng, và chọn NBA là code thuần, có version, kiểm thử được. Đổi model không được đổi ngưỡng.

---

## 2. Xương sống dữ liệu — 6 đối tượng

```
SIGNAL ──► PERSON ──► DECISION ──► ACTION ──► OUTCOME ──┐
   ▲                                                    │
   │                                                    ▼
   └───────────────── LEARNING ◄──────────────────────────┘
```

**Phân biệt rõ hai loại bảng** — để câu kiểm tra ở PRD §15 không bị hở:

- **6 đối tượng xương sống** ở trên: đây là thứ *chảy qua vòng lặp* và là thứ mọi tính năng mới phải là view của nó.
- **Bảng phụ trợ** (`thread`, `enrichment`, `pipeline`, `weight`, `tenant`, `query`): hạ tầng để xương sống chạy. Chúng **không phải** đối tượng nghiệp vụ mới, và không mở đường cho tính năng mới.

Quy tắc: nếu một tính năng cần **đối tượng nghiệp vụ thứ bảy** → không làm. Nếu nó chỉ cần thêm cột vào bảng phụ trợ → được.

### 2.1. Phạm vi tenant — quyết định thiết kế quan trọng nhất

| Đối tượng | Phạm vi | Vì sao |
|---|---|---|
| `thread`, `signal`, `person` | **Dùng chung (shared)** | Dữ liệu công khai, giống nhau cho mọi tenant |
| `enrichment` (nhãn khách quan) | **Dùng chung** | "Đây có phải bot không" không phụ thuộc bạn bán gì |
| `decision`, `action`, `outcome`, `pipeline` | **Riêng từng tenant** | Phụ thuộc offer, và là dữ liệu kinh doanh của khách |
| `learning` | **Hai tầng**: prior dùng chung + delta riêng tenant | Giải cold-start, xem §8 |

> **Quy tắc cứng:** luồng người dùng **dán tay** là dữ liệu riêng của tenant — **không được** vào corpus dùng chung. Xem §11.

### 2.2. Lược đồ

```sql
-- ============ SHARED: nguồn và cấu trúc ============
thread(
  id, platform, community, market, lang, url, title,
  created_at, rules_risk, rules_note,
  latest_reply_at, node_count, checks jsonb, discovered_at
)

signal(                          -- một bình luận hoặc bài
  id, thread_id, parent_id, depth, platform,
  author_handle, author_url, text, created_at, url,
  market, lang, community,
  -- tín hiệu tính bằng code, không cần LLM
  branch_latest_at, branch_velocity, reply_count,
  unanswered bool, metoo_count int, is_ask bool, is_op bool,
  -- vòng đời dữ liệu
  first_seen_at, last_seen_at, new_on_recheck bool,
  retention_days int, purged_at,
  -- nguồn gốc (BẮT BUỘC — xem §5.6)
  origin,                   -- official_api | self_crawl | provider:apify | provider:brightdata | pasted
  license_note,             -- điều khoản áp dụng, để biết khi nào phải xoá
  content_hash
)

person(                          -- gộp theo người trong một nền tảng
  id,                       -- hash(platform:handle)
  platform, handle, display_name, profile_url,
  role_self_stated, org_self_stated, org_type,
  identity_links jsonb,     -- CHỈ khi họ tự công khai liên kết
  first_seen_at, last_seen_at
)

-- ============ SHARED: nhãn khách quan (tenant-agnostic) ============
enrichment(
  signal_id, person_id,
  is_human bool, is_promo bool,
  relation,                 -- buyer | competitor | vendor_other | peer | unknown
  persona,                  -- asker | complainer | recommender | connector | practitioner | vendor | other
  authority int,            -- 0..3, chỉ từ vai trò tự nêu
  org_type,
  model_version, prompt_version, computed_at
)

-- ============ RIÊNG TENANT: phán đoán ============
decision(
  id, tenant_id, person_id, entry_signal_id,
  relevance bool, intent int,        -- nhãn phụ thuộc offer
  pain text, angle text, quote text,
  score numeric, score_breakdown jsonb, confidence numeric,
  verdict,                           -- act | wait | skip
  reason text,                       -- 1 câu, đọc được
  nba_type, nba_payload jsonb, alternatives jsonb,
  model_version, prompt_version, computed_at, expires_at
)

action(
  id, tenant_id, decision_id, channel,
  draft_text, variant, lang,
  repetition jsonb,                  -- {max_sim, question_ratio, help_ratio}
  status,                            -- suggested | accepted | sent | skipped
  sent_at, external_comment_id,
  survival_status, survival_checked_at
)

outcome(
  id, tenant_id, action_id, person_id,
  stage,                             -- contacted | responded | call | deal | wrong_person | no_response
  deal_value numeric, reason_code,   -- enum, không free-text
  recorded_by, recorded_at, source   -- user_tap | auto_detect
)

pipeline(                            -- view ghi được trên outcome
  tenant_id, person_id, stage, stage_changed_at, owner
)

-- ============ HỌC ============
weight(
  scope,                             -- global | tenant
  segment_key,                       -- persona|signal|channel|market
  n int, good int, wrong int,
  weight numeric,                    -- kẹp 0.3..1.6
  updated_at
)

-- ============ TENANT ============
tenant(
  id, name, offer, target, competitors jsonb, hypotheses jsonb,
  markets jsonb, platforms jsonb, plan,
  cost_cap_usd_day numeric, cost_spent_usd_day numeric,
  created_at
)

query(                               -- đăng ký truy vấn, phục vụ crawl dùng chung
  id, platform, q, market, lang,
  owner_tenants jsonb,               -- tenant nào đã đăng ký
  interval_minutes int, last_run_at, enabled
)
```

### 2.3. Vòng lặp

```
SIGNAL ──(enrichment)──► PERSON ──(judgment theo tenant)──► DECISION
   ▲                                                          │
   │                                                          ▼
   │                                                       ACTION ──► OUTCOME
   │                                                          │          │
   └────────── crawl / recheck ───────────────────────────────┘          │
                                                                         ▼
                                                                     LEARNING
```

---

## 3. Sơ đồ thành phần

```
┌──────────────────────────────────────────────────────────────┐
│ 1. ACQUISITION  (dùng chung, không biết tenant nào)          │
│                                                              │
│  Query Registry ──► Scheduler ──► Adapter (HN/YT/Local/Paste)│
│       ▲                              │                       │
│       │ đăng ký truy vấn             │ threads + signals     │
├───────┼──────────────────────────────┼───────────────────────┤
│ 2. CORPUS (Postgres, shared)         ▼                       │
│    thread · signal · person · community                      │
├──────────────────────────────────────────────────────────────┤
│ 3. ENRICHMENT (dùng chung)                                   │
│    LLM pass 1 → is_human, is_promo, relation, persona,       │
│                  authority, org_type                         │
│    Code       → unanswered, metoo, heat, velocity            │
├──────────────────────────────────────────────────────────────┤
│ 4. JUDGMENT (riêng tenant, fan-out)                          │
│    Prefilter (code, rẻ) → LLM pass 2 (relevance, intent,     │
│    pain, angle) → Scoring (code) → NBA (code+LLM)            │
├──────────────────────────────────────────────────────────────┤
│ 5. ACTION & OUTCOME (riêng tenant)                           │
│    draft · anti-repetition · sent · reply detection          │
│    outcome tap → pipeline                                    │
├──────────────────────────────────────────────────────────────┤
│ 6. LEARNING                                                  │
│    segment tally → weight (global prior + tenant delta)      │
├──────────────────────────────────────────────────────────────┤
│ 7. VIEWS (riêng tenant, chỉ đọc)                             │
│    queue · person360 · pipeline · validator · gtm-knowledge  │
└──────────────────────────────────────────────────────────────┘
        │
        ▼
   Web app (hosted)  ·  REST API  ·  MCP
```

**Ranh giới quan trọng:** lớp 1–3 **không biết tenant nào tồn tại**. Nó chỉ nhận truy vấn và trả dữ liệu công khai. Đây là điều làm crawl dùng chung khả thi, và làm chi phí không tăng tuyến tính theo số khách.

---

## 4. Luồng dữ liệu end-to-end

```
[T] Query Registry gom truy vấn từ mọi tenant, dedupe
        │
        ▼
[S] Scheduler chạy crawl.discover theo interval của từng query
        │  → danh sách thread mới (chưa có trong corpus)
        ▼
[S] crawl.expand: bung cây cho các thread đáng giá
        │  Reddit: morechildren + continue-this-thread
        │  X: conversation + quote
        │  YouTube: comments.list cho đủ trả lời
        │  HN: items đệ quy
        ▼
[S] Compute code-signals: unanswered, metoo, heat, velocity
        │
        ▼
[S] crawl.recheck: thread đến hạn 6/24/72h → chỉ thêm node mới
        │
        ▼
[S] enrich.batch: LLM pass 1 trên node mới (tenant-agnostic)
        │
        ▼
        ├─────────────► [T] judge.fan-out mỗi tenant:
        │                   prefilter theo offer (code)
        │                   → LLM pass 2 (relevance/intent/pain/angle)
        │                   → score (§7)
        │                   → verdict + reason + NBA
        │                   → ghi decision, đẩy vào queue
        │
        ▼
[User] mở hàng đợi → accept / skip (kèm lý do)
        │
        ▼
[T] nba.generate: 2–3 phương án, kiểm tra lặp khuôn
        │
        ▼
[User] đăng tay, bấm "Đã gửi"
        │
        ▼
[T] outcome.poll: phát hiện phản hồi trên comment đã track
        │  → outcome + pipeline stage
        ▼
[S+T] learn.update: tally theo segment → weight
```

---

## 5. Acquisition — thu thập dùng chung

### 5.1. Query Registry

Đây là điểm nối giữa "nhiều tenant" và "một crawler".

- Mỗi tenant đăng ký truy vấn của mình (sinh tự động từ offer + đối thủ + hypothesis, người dùng duyệt).
- Registry **dedupe** truy vấn trùng giữa các tenant → `owner_tenants[]`.
- Crawl chạy **một lần cho mỗi truy vấn**, kết quả vào corpus dùng chung.
- Tenant mới đăng ký một truy vấn đã có → **không tốn thêm chi phí crawl**, chỉ tốn chi phí phán đoán.

**Đây là lý do cấu trúc khiến chi phí giảm khi số khách tăng.** Xem §9.

### 5.2. Hợp đồng adapter nền tảng

Mỗi nền tảng là một module, **không sửa lõi**:

```ts
interface PlatformAdapter {
  id: string                                  // "reddit@apify" · "hn@official" · "bsky@jetstream"
  tier: "T1_OWN" | "T2_RENT"                  // xem §5.6
  origin: string                              // ghi vào signal.origin
  enabled(cfg): boolean
  seeds(query, ctx): Promise<Seed[]>          // tìm điểm vào
  expand(seed, ctx): Promise<ExpandResult>    // bung đủ cây
  refresh(seed, ctx): Promise<ExpandResult>   // quét lại (có thể chỉ trả snapshot)
  rules?(community, ctx): Promise<Rule[]>     // luật cộng đồng
  verify?(externalId, ctx): Promise<Status>   // câu trả lời còn sống?
  capabilities(): Capabilities                // BẮT BUỘC — xem dưới
  retentionDays: number                       // ràng buộc vòng đời dữ liệu
}

interface Capabilities {
  incremental: boolean        // có trả "chỉ cái mới từ T" hay luôn snapshot?
  fullTree: boolean           // có bung được cả cây / nhánh ẩn?
  rules: boolean              // có đọc được luật cộng đồng?
  survival: boolean           // có kiểm tra được bình luận còn sống?
  maxNodesPerThread?: number  // trần cứng của nhà cung cấp
  costPerResult?: number      // để tính chi phí trước khi chạy
}
```

**Vì sao cần `capabilities()`:** nó là thứ giữ cho hệ thống không nói dối. Không có nó, scheduler sẽ gọi `refresh()` với giả định "chỉ node mới" trên một adapter luôn trả snapshot — và hoá đơn tăng gấp N lần trong im lặng. Với nó, scheduler hạ nhịp quét lại và ghi log `degraded` cho nguồn đó.

Thêm nền tảng **hoặc đổi nhà cung cấp** = thêm một file + một dòng đăng ký + một mục trong bảng pháp lý của PRD §10. **Không sửa lõi.** Đây là điều kiện để quyết định "thuê hay tự xây" trở thành quyết định cấu hình, không phải quyết định kiến trúc.

### 5.3. Chính sách bung cây

| | Chính sách |
|---|---|
| Lọc trước | LLM triage 0–3; chỉ bung các luồng `demand ≥ 1`. **Không** loại ở cấp thread chỉ vì người đăng là đối thủ |
| Số lượng | `max(minExpand=5, ceil(pending × 0.2))`, trần `maxExpandPerRun` |
| Độ sâu | Trần `maxNodesPerThread` để một thread khổng lồ không làm nổ chi phí |
| Lưu ý | **"20%" là sàn, không phải trần** — PRD 1.0 ghi sai. Với 10 thread chờ, hệ thống bung 5 (50%) |

**Sửa lỗi thiết kế so với prototype:** code hiện tại loại **cả thread** nếu người đăng là đối thủ. Sai. Phần bình luận dưới bài của một đối thủ thường là nơi **người mua tụ tập** (họ đang cân nhắc, so sánh, than phiền). Luật đúng:

- Loại ở cấp **node** (bình luận của chính đối thủ/vendor), **không** loại ở cấp thread.
- Với thread do đối thủ đăng: vẫn bung cây, chỉ giảm ưu tiên của node gốc, giữ nguyên các bình luận của người khác.
- Ngoại lệ duy nhất được loại thread: bài thuần quảng cáo, không có thảo luận thật (do `numComments` và mật độ vendor quyết định, không do `relation`).

### 5.4. Lịch quét lại

- `recheckHours: [6, 24, 72]` tính từ `discovered_at`, mỗi mốc chỉ chấm node mới.
- Luồng "nóng" (có trả lời trong 2h) hạ interval xuống 15 phút — **chỉ khi** tenant có plan cho phép, vì đây là chi phí.
- Hết 72h: thread chuyển sang trạng thái nguội, chỉ quét lại nếu có outcome mở.

### 5.5. Vòng đời dữ liệu (ràng buộc pháp lý)

Ràng buộc thật cần code, không chỉ ghi trong doc:

| Nguồn | Ràng buộc | Cách xử lý |
|---|---|---|
| YouTube | Phải xoá/refresh dữ liệu API trong **30 ngày** | `retention_days=30`; sau đó chỉ giữ **aggregate** (số đếm, từ vựng, đối tượng ẩn danh) |
| Mặc định | Tự xoá sau **180 ngày** | Job `purge` hằng đêm; soft-delete + hard-delete |
| Yêu cầu xoá | Xoá người theo yêu cầu | Giữ hash tombstone để không thu lại |

> **Nguyên tắc:** tách **dữ liệu thô (hết hạn)** khỏi **dữ liệu tổng hợp (bền)**. Nhờ vậy GTM knowledge và validator vẫn sống sau khi dữ liệu thô hết hạn — và điều này cũng giải quyết xung đột 30 ngày của YouTube.

### 5.6. Nhà cung cấp dữ liệu bên thứ ba

**Quyết định D1 (PRD §10.1): MVP dùng MỘT provider (Apify) cho mọi nguồn cần auth hoặc nhiều bước — kể cả nguồn đang miễn phí như YouTube. Chỉ giữ HN ở đường không provider vì nó đã có code và không cần cấu hình.**

Hai lý do:

1. **Crawl là đầu vào, không phải hào.** Rủi ro chưa được kiểm chứng là **UX của lớp quyết định**, nên thuê đầu vào để kiểm chứng lớp quyết định là đánh đổi đúng.
2. **Thứ mua được không phải dữ liệu mà là số bề mặt phải quản.** Mỗi nguồn tự viết là một bộ auth + hạn mức + output schema + retry model riêng. Một provider gộp chúng thành một. Ở MVP, công bảo trì đó lớn hơn tiền API — với YouTube, corpus v1 tiết kiệm được **$0,70**.

#### Nguyên tắc: nhà cung cấp nằm *sau* adapter, không bao giờ *trong* lõi

```
[Lõi]  scheduler → PlatformAdapter (interface) → { hn@official
                                                  { yt@official
                                                  { bsky@jetstream      ← T1 tự chủ
                                                  { reddit@apify        ← T2 thuê
                                                  { reddit@inhouse      ← T2 thay thế sau này
```

Hệ quả:

- Lõi **không import** SDK của Apify/Bright Data. Chỉ adapter biết.
- Đổi nhà cung cấp = viết một file adapter mới, đăng ký, **không đụng schema, không đụng scheduler**.
- Có thể chạy **song song hai adapter cho cùng nền tảng** (vd `reddit@apify` + `reddit@inhouse`) để so sánh chất lượng hoặc chuyển dần.

#### Bắt buộc: truy vết nguồn gốc

`signal.origin` và `signal.license_note` là **NOT NULL**, không có ngoại lệ. Ba việc chúng cho phép:

1. **Xoá theo nguồn.** Nếu Apify đổi điều khoản hoặc một actor vi phạm, phải xoá được toàn bộ dữ liệu từ nguồn đó bằng một câu lệnh.
2. **Đo chất lượng theo nguồn.** Cùng một người, dữ liệu từ hai nguồn có thể khác nhau về độ đầy đủ. Phải biết judgment sai vì LLM hay vì dữ liệu thiếu.
3. **Đo chi phí theo nguồn.** `cost_event` phải ghi `origin`, nếu không thì không biết cái gì đắt.

#### `refresh()` với nhà cung cấp: đọc kỹ `capabilities()`

Đây là cạm bẫy tốn tiền nhất. Phần lớn actor trả **snapshot toàn bộ**, không có "chỉ cái mới từ T".

```ts
// SAI: giả định mọi adapter đều incremental
await adapter.refresh(seed)              // trả 500 node, 495 node đã có → trả tiền cho 495 node vô ích

// ĐÚNG: scheduler đọc capabilities để chọn nhịp
const cap = adapter.capabilities()
const interval = cap.incremental ? NORMAL : SPARSE   // 6h → 24h/72h
await adapter.refresh(seed)              // dedupe bằng content_hash
```

**Quy tắc:** nhịp quét lại của một nguồn do `capabilities().incremental` quyết định, **không** do cấu hình chung. Nếu không incremental, ghi log `degraded` và hạ nhịp — trung thực về độ mới còn hơn giả vờ.

#### Trần chi phí phải tính trước, không ước lượng sau

`capabilities().costPerResult` tồn tại để scheduler tính chi phí **trước khi chạy**, đối chiếu `tenant.cost_cap_usd_day`:

```
ước tính = số seed dự kiến × costPerResult × hệ số bung cây
nếu ước tính > trần còn lại → hạ số seed, không dừng sản phẩm
```

Không có bước này thì một query rộng có thể đốt hết ngân sách tháng trong một lần chạy.

#### Điều **không** được làm, kể cả khi nhà cung cấp cho phép

| Không làm | Vì sao |
|---|---|
| Dùng actor yêu cầu **cookie phiên** / đăng nhập | Đúng thứ PRD cấm. Rủi ro ToS đang mua, không phải tính năng |
| **Xuất bản hàng loạt** nội dung thô cho người dùng | Không nhà cung cấp nào bán được quyền nội dung. Chỉ trích dẫn ngắn + link |
| Cho phép **export toàn văn** corpus | Biến sản phẩm thành kho phát tán nội dung — rủi ro pháp lý khác hẳn |
| Đưa dữ liệu nhà cung cấp vào **corpus dùng chung** mà không ghi `origin` | Không xoá được theo nguồn khi điều khoản thay đổi |

#### Bù lại: kiến trúc phải chịu được việc provider chết

Dùng một provider cho mọi nguồn là đánh đổi có chủ ý. Bốn cơ chế bắt buộc để đổi lấy lợi ích đó:

| Cơ chế | Cài đặt |
|---|---|
| **Đường sống độc lập** | HN adapter không phụ thuộc provider. Provider chết thì sản phẩm vẫn trả hàng đợi từ HN, có banner báo suy giảm. Không có nghĩa là "nguồn tốt nhất", nghĩa là "không im lặng" |
| **Actor dự phòng theo nguồn** | Mỗi nguồn cấu hình `actors: [primary, fallback]`; lỗi 3 lần liên tiếp → tự chuyển, ghi log, báo nội bộ |
| **Đo chi phí theo nguồn** | Provider trả một hoá đơn; phải đọc metadata mỗi lần chạy (số record, plan tier) và ghi `cost_event(origin, actor, records, usd)`. Không làm thì không biết nguồn nào đắt để mà cắt |
| **Health check hằng ngày** | Một query mẫu cố định cho mỗi nguồn; so số kết quả với trung bình 7 ngày. Rơi > 50% → cảnh báo (dấu hiệu actor hỏng hoặc bị chặn) |

> Điểm cuối dễ bỏ nhất và đắt nhất: **actor hỏng thường không báo lỗi, chỉ trả ít dữ liệu hơn.** Không có health check thì sản phẩm âm thầm nghèo dần.

---

## 6. Enrichment — nhãn khách quan dùng chung

Đây là chỗ tách lớn nhất so với code hiện tại. Prompt hiện tại (`classify.js`) trộn hai loại nhãn vào một lượt gọi — nghĩa là **phải gọi lại cho từng tenant**, dù 80% nhãn không phụ thuộc tenant.

### 6.1. Tách hai lượt

| Lượt | Nhãn | Phụ thuộc tenant? | Chạy khi nào |
|---|---|---|---|
| **Pass 1 — enrichment** | `is_human`, `is_promo`, `relation`, `persona`, `authority`, `org_type` | **Không** | Một lần cho mỗi node mới |
| **Pass 2 — judgment** | `relevance`, `intent`, `pain`, `quote`, `angle` | **Có** | Mỗi tenant, chỉ trên candidate đã prefilter |

**Hệ quả chi phí:** pass 1 chia đều cho N tenant. Pass 2 chỉ chạy trên ~5–10% corpus (sau prefilter), và prompt ngắn hơn nhiều vì không cần ngữ cảnh nặng.

### 6.2. Prefilter bằng code (trước pass 2)

Để không gọi LLM cho mọi node với mọi tenant:

1. `is_human && !is_promo && relation ∉ {competitor, vendor_other}`
2. Khớp từ khoá/ngữ nghĩa với offer của tenant (embedding hoặc BM25 trên `offer + competitors + hypotheses`)
3. `intent_prior > 0` theo tín hiệu code (có `?`, có "looking for", có "alternatives to", me-too)

Chỉ node qua cả ba mới vào pass 2. Prefilter này là **code**, chạy rẻ, và **phải version hoá** vì nó ảnh hưởng recall.

### 6.3. Hợp đồng prompt

- Mọi prompt có `prompt_version`; kết quả lưu kèm version.
- `response_format: json_object`; có fallback khi endpoint không nhận (đã có trong `llm.js`).
- Không bao giờ để LLM trả số điểm cuối — chỉ trả nhãn rời rạc (PRD §8).
- Cache theo `content_hash` để chạy lại không tốn tiền.

---

## 7. Judgment — phán đoán theo tenant

### 7.1. Chấm điểm

Cài đặt **đúng một** công thức (PRD §8):

```ts
score = intent
      * (1 + authority / 3)
      * heatWeight(branch_latest_at)     // 1.25 / 1.10 / 0.85 / 0.60 / 0.35 / 0.80
      * (signal.unanswered ? 1.30 : signal.reply_count < 3 ? 1.10 : 1.0)
      * (1 + 0.10 * Math.min(5, signal.metoo_count))
      * (thread.rules_risk === "high" ? 0.85 : 1.0)
      * clamp(personaWeight(segment), 0.30, 1.60)

personScore = max(score) * (1 + 0.15 * Math.min(3, relatedCount - 1))
```

Điều kiện `score = 0`: `!is_human || is_promo || relation ∈ {competitor, vendor_other} || is_op || !relevance`.

### 7.2. `reason` — bắt buộc, đọc được

Đây là thứ PRD 1.0 thiếu và là thứ tạo niềm tin. `reason` được **sinh bằng code** từ `score_breakdown`, không để LLM viết tự do:

```
"Chưa ai trả lời câu hỏi về chi phí; nhánh còn nóng (2 giờ);
 họ tự nêu là Head of Ops ở một BPO → quyết định chi."
```

Lưu ý: câu `reason` phải cùng ngôn ngữ với UI, **không** cùng ngôn ngữ với bình luận (lỗi của code hiện tại: `angle` luôn tiếng Việt cho thread tiếng Anh).

### 7.3. Chọn NBA

NBA là **hàm tất định** trên `(nba_eligibility × persona × rules_risk × branch_state × outcome_history)`, theo taxonomy đóng ở PRD §9. Không để LLM tự chọn loại NBA — chỉ để LLM viết nội dung.

### 7.4. Hạn dùng và xếp hạng lại

- `decision.expires_at`: 72h với nhánh nóng, 7 ngày với nhánh ấm.
- Queue là **view tính lại mỗi lần đọc**, không phải bảng materialized — để tránh hàng đợi cũ.
- Nếu outcome cho thấy người này đã được tiếp cận → không vào hàng đợi nữa.

---

## 8. Learning — hai tầng

Vấn đề: một tenant mới không có outcome nào, nên `w_persona` không học được (cần ≥3). Giải bằng hai tầng:

```
weight = clamp( global_prior(segment) × tenant_delta(segment), 0.30, 1.60 )
```

| Tầng | Nguồn | Khi nào dùng |
|---|---|---|
| **global_prior** | Tổng hợp **ẩn danh** outcome từ mọi tenant | Ngay từ ngày đầu — giải cold start |
| **tenant_delta** | Outcome của riêng tenant | Khi tenant có ≥3 outcome/segment |

**Ràng buộc riêng tư:** global_prior chỉ dùng **số đếm tổng hợp**, không bao giờ chứa danh tính người, nội dung câu trả lời, hay giá trị deal của tenant. Đây là opt-in khi tạo tài khoản, và phải nêu rõ.

Học từ cả **bỏ qua có lý do** (`skip` + `reason_code`) — nguồn dữ liệu âm quan trọng hơn dữ liệu dương, vì mọi người ít bấm "deal" hơn nhiều.

---

## 9. Mô hình chi phí

Giả định: corpus dùng chung nhận **5.000 node mới/ngày** trên toàn bộ truy vấn của mọi tenant; N tenant cùng segment.

| Thành phần | Ai trả | Công thức | Số/ngày |
|---|---|---|---|
| **Thuê dữ liệu (T2)** | **Chung** | 5.000 node × ~$0,25/1.000 ≈ **$1,25** | **$1,25 tổng**, chia N |
| Crawl discover + expand (T1) | Chung | Theo `query.interval`, không theo tenant | Hằng số, ~$0 (API miễn phí) |
| **Enrichment pass 1** | **Chung** | 5.000 node ÷ 20 node/call = 250 call | 250 call **tổng**, chia N |
| Judgment prefilter | Riêng | Code, ~0 chi phí | ~0 |
| **Judgment pass 2** | **Riêng** | ~10% corpus = 500 candidate ÷ 20 = 25 call/tenant | 25 call/tenant |
| NBA generate | Riêng | 1 call/decision, ~40/ngày | 40 call/tenant |

Đối chiếu với kiến trúc hiện tại (một worker/tenant, chấm lại mọi thứ):

| | Hiện tại | Kiến trúc mới | Cải thiện |
|---|---|---|---|
| Chi phí/tenant/ngày | $0,35–1,00 | **~$0,10–0,55** | ~2–4× |
| Tăng N tenant | Tuyến tính | **Dưới tuyến tính** (phần chung chia đều) | — |
| Trần chi phí | Không có | `tenant.cost_cap_usd_day`, chặn cứng theo nền tảng | — |

**Kết luận:** ở $99/tháng (~$3,3/ngày), chi phí biến đổi $0,10–0,55/ngày = **3–17% doanh thu**. Vẫn dương và bền. Ở $19/tháng thì không thể.

**Điều đáng chú ý về chi phí thuê dữ liệu:** ở giá $0,25/1.000 bình luận, thuê dữ liệu **cùng bậc** với chi phí LLM, không phải bội số. Nghĩa là quyết định "thuê hay tự xây" **không** nên dựa trên chi phí ở quy mô nhỏ — nên dựa trên tốc độ và rủi ro. Chỉ khi volume lớn hoặc cần deltas thì tự xây mới thắng.

**Bắt buộc phải code (hiện PRD yêu cầu nhưng 0 dòng code):**
- **Ước tính chi phí trước khi chạy** một query/tenant (§5.6) — nếu vượt trần còn lại thì hạ số seed, không dừng sản phẩm.
- Trần chi phí mỗi tenant/ngày → chạm trần thì hạ tần suất, không dừng sản phẩm.
- Trần chi phí mỗi nền tảng → chạm trần thì tắt nền tảng đó và báo người dùng.
- Đếm chi phí theo tenant **và theo `origin`** ngay mỗi lần gọi, không ước lượng sau.

---

## 10. Kiến trúc triển khai

Nguyên tắc: **nhàm chán, một ngôn ngữ, ít thành phần.**

| Thành phần | Chọn | Vì sao |
|---|---|---|
| Ngôn ngữ | **TypeScript** toàn bộ | Prototype hiện tại đã là JS/ESM; giữ một ngôn ngữ giảm biên |
| Web/API | **Next.js** (app + route handlers) hoặc Fastify | Một deploy, một repo |
| DB | **Postgres** + `jsonb` cho nhãn | Đủ cho cả corpus, queue, và views; không cần vector DB riêng ở v1 (dùng `pgvector` khi cần) |
| Job queue | **pg-boss** hoặc **BullMQ** | pg-boss tránh thêm Redis; BullMQ nếu cần throughput cao |
| LLM | Adapter OpenAI-compatible; mặc định **FPT AI + DeepSeek-V4.1-Flash** | Đã có trong `llm.js`; giữ khả năng đổi model |
| Cron/Scheduler | Trong worker process, dùng queue | Không cần dịch vụ ngoài |
| Auth | Magic link hoặc OAuth | Đơn giản, đủ cho ICP |
| Observability | Log có cấu trúc + bảng `cost_event` | Phải thấy được: mỗi tenant tốn bao nhiêu, mỗi lần chạy lỗi gì |

**Không dùng ở v1:** Kubernetes, microservices, Kafka, vector DB riêng, Redis cluster. Chưa có lý do.

> Mọi lựa chọn OSS cho từng lớp ở đây — kèm license và độ khớp — cùng toàn bộ nguồn dữ liệu và giá, đã được rà soát riêng: xem [`../NGHIEN-CUU-OSS-VA-DU-LIEU.md`](../NGHIEN-CUU-OSS-VA-DU-LIEU.md). Ba kết luận chính: (1) OpenMagpie (Apache-2.0) gần trùng kiến trúc — dùng làm blueprint cho lớp acquisition; (2) thứ đáng adopt nhất là eval + observability, vì hào là chất lượng phán đoán; (3) không adopt CRM mã nguồn mở, và YouTube phải dùng API chính thức thay vì thuê.

### 10.1. Tiến trình

```
web (Next.js)          — UI, API, auth
worker-crawl           — acquisition + enrichment (shared)
worker-judge           — judgment fan-out theo tenant
worker-schedule        — cron: discover, recheck, purge, outcome.poll
```

Tất cả đọc/ghi cùng một Postgres. Có thể chạy chung một process ở v1 và tách khi tải tăng.

---

## 11. Multi-tenancy và cô lập

| Loại dữ liệu | Phạm vi | Ai đọc được |
|---|---|---|
| thread, signal, person (công khai) | Shared | Mọi tenant, qua view của mình |
| enrichment (nhãn khách quan) | Shared | Mọi tenant |
| decision, action, outcome, pipeline | Tenant | Chỉ tenant sở hữu |
| **luồng dán tay** | **Tenant** | **Chỉ tenant** — không vào corpus |
| weight (global) | Shared, ẩn danh | Nội bộ hệ thống |
| weight (tenant delta) | Tenant | Chỉ tenant sở hữu |

**Quy tắc cứng:** dán tay là dữ liệu riêng. Người dùng dán luồng LinkedIn/Facebook của họ vào — đó có thể là nội dung họ có quyền xem nhưng **không đồng nghĩa được phép chia sẻ** cho tenant khác. Cột `tenant_id` là NOT NULL trên bảng `pasted_thread`.

### 11.1. Overlap rate — cái đồng hồ, không phải cái trần

Theo quyết định "không xây trần tăng trưởng", hệ thống **không chặn** khách cùng ngách. Nhưng phải **đo**:

```
overlap_rate(segment) = |person được gợi ý cho ≥2 tenant cùng segment|
                      / |person được gợi ý cho bất kỳ tenant nào trong segment|
```

- Ghi lại theo tuần, hiển thị trong dashboard nội bộ.
- Không có ngưỡng chặn. Khi overlap cao, phản ứng đúng là **mở nguồn mới** (thêm diễn đàn local), không phải từ chối khách.
- Vì scoring theo offer riêng, hai tenant khác offer tự động nhận tập khác nhau → overlap chỉ cao khi offer trùng thật.

---

## 12. API surface

REST, versioned, mọi endpoint đều tenant-scoped qua auth.

```
# Hàng đợi và quyết định
GET    /v1/queue?date=&platform=&market=&limit=
GET    /v1/decisions/:id
POST   /v1/decisions/:id/accept
POST   /v1/decisions/:id/skip          body: {reason_code}
GET    /v1/decisions/:id/context       # nhánh hội thoại + me-too + lịch sử

# Hành động
POST   /v1/actions                    # sinh 2-3 phương án
POST   /v1/actions/:id/regenerate
POST   /v1/actions/:id/check-repetition
POST   /v1/actions/:id/sent            body: {external_comment_id?}

# Kết quả và CRM
POST   /v1/outcomes                    body: {person_id, stage, deal_value?, reason_code?}
GET    /v1/pipeline
GET    /v1/persons/:id                 # Person 360

# Views
GET    /v1/views/validator?hypothesis_id=
GET    /v1/views/gtm-knowledge?market=&segment=
GET    /v1/views/weekly

# Nguồn vào
POST   /v1/threads/paste               # luồng dán tay (tenant-private)
GET    /v1/queries                     # truy vấn đã đăng ký
POST   /v1/queries

# Vận hành
GET    /v1/meta/cost?period=
GET    /v1/meta/overlap?segment=
GET    /healthz
```

**MCP:** mỗi endpoint đọc chính (`queue`, `decisions/:id`, `views/*`) có một tool tương ứng, để khách dùng qua agent riêng. Ghi (accept/sent/outcome) cần xác nhận của người dùng — không cho agent tự ghi outcome.

---

## 13. Mở rộng

| Muốn thêm | Phải sửa | Không được sửa |
|---|---|---|
| Một nền tảng mới | 1 file adapter + đăng ký + mục pháp lý PRD §10 | Lõi, schema, UI |
| Một view mới (validator mới, báo cáo mới) | 1 route đọc + 1 component | Schema, pipeline |
| Một ngôn ngữ/thị trường | `market`/`lang` đã có trong schema; thêm adapter | Schema |
| Một loại NBA mới | PRD §9 + hàm chọn NBA | Đối tượng dữ liệu |
| Một tầng học mới | `weight.scope` | Đối tượng dữ liệu |

**Nếu phải thêm đối tượng thứ bảy → đó là sản phẩm khác, không làm.**

---

## 14. Di trú từ prototype hiện tại

Hiện có hai artifact **dùng hai mô hình dữ liệu khác nhau** và không nối được với nhau (`*.v3conv.json` không có `version` nên v3 từ chối mở; phải chạy `merge-v3` bằng tay).

### 14.0. Hiện trạng kỹ thuật (audit 28/11/2026)

Ảnh chụp để không mất dấu vết. Đây là điểm xuất phát, không phải danh sách việc cần làm — việc cần làm ở PRD §7.

| Phát hiện | Bằng chứng | Hệ quả |
|---|---|---|
| **v3 không có lưu trữ trình duyệt** | `localStorage`/`sessionStorage`/`IndexedDB` = **0 hit**; lưu = tải JSON về, mở = upload lên | Đóng tab mất toàn bộ sổ cái + bảng hiệu chuẩn. Không thể là sản phẩm |
| Worker **có** lưu trạng thái bền | `store.js` — ghi tmp + rename | Giữ nguyên cơ chế này khi lên server |
| `.v3conv.json` **thiếu trường `version`** | `export.js` xuất `{conv:...}`; loader v3 từ chối mọi file không có version 2/3 | Worker và v3 **không nối được tự động**; phải chạy `merge-v3` bằng tay |
| **Slot/cooldown/giới hạn ngày = 0 dòng code** | Không tồn tại ở cả một lẫn hai artifact | Cam kết chống spam hiện **không có lớp thực thi** (PRD D6) |
| Worker **không soạn câu trả lời** | `classify.js` chỉ yêu cầu `angle` ≤20 từ **tiếng Việt** | Luồng tiếng Anh/Nhật nhận gợi ý tiếng Việt. Soạn thảo chỉ có trong v3 |
| Điểm vào chưa đủ sâu | Reddit tìm ở mức **bài**, YouTube ở mức **video**; X/HN mới có cả bình luận | Trái với nguyên tắc #1 (đọc cả cây) |
| **Triage bỏ toàn bộ thread của đối thủ** | `pipeline.js` lọc `relation ∈ {competitor, vendor_other}` ở cấp thread | Mất luôn **người mua trong phần bình luận** của bài đối thủ — nơi người mua thường tụ tập. Xem §5.3 |
| Test chỉ chạy trên mock tự viết | `test/pipeline.test.js` thay `globalThis.fetch` bằng router tự tạo; 5/5 pass | Xác nhận tính nhất quán nội bộ, **không** xác nhận chất lượng mô hình. Chưa từng gọi API thật |
| Không có bộ mẫu đánh giá | Không có file gán nhãn nào; không có script đo accuracy | Mục tiêu "top-10 ≥6/10" chưa từng được đo |
| Vòng học cần ≥3 outcome/segment, ghi bằng CLI | `rank.js` + `cli.js` | Vòng học đúng về logic nhưng sai về cơ chế thu thập |

### 14.1. Việc đầu tiên: một schema duy nhất

Tạo `schema.sql` + `types.ts` cho 6 đối tượng. Đây là **single source of truth**. Cả worker, v3, và app mới đều đọc/ghi theo đó.

### 14.2. Đường di trú

| Từ | Sang | Ghi chú |
|---|---|---|
| `data/<project>.state.json` (`threads`, `nodes`, `seeds`, `rules`, `outcomes`, `replies`) | `thread`, `signal`, `person`, `outcome`, `action` | Script một lần; dữ liệu cũ đã có cấu trúc gần đúng |
| `personaW` trong state | `weight` (scope=tenant) | Giữ nguyên công thức kẹp 0.3–1.6 |
| `demand_signal_agent_v3.html` — ledger (`P`) | `tenant` + `decision` + view | v3 trở thành **nguồn tham chiếu cho view validator/GTM**, không phải lõi |
| `*.queue.csv` | — | Giữ như export tạm trong lúc chuyển |
| Luồng dán tay trong v3 | `pasted_thread` với `tenant_id` | Phải gắn tenant ngay, không để lẫn |

### 14.3. Điều phải xây lại, không port

- **Lưu trữ**: v3 không có (`localStorage` = 0 hit). Bỏ hoàn toàn cơ chế tải/up JSON.
- **Outcome tap**: đang là CLI. Phải là API + UI.
- **Slot/giới hạn ngày**: 0 dòng code. Viết mới.
- **Soạn trả lời trong worker**: hiện chỉ trả `angle` ≤20 từ tiếng Việt. Phải chuyển sang pipeline soạn thảo thật.

---

## 15. Quyết định kiến trúc còn mở

| # | Câu hỏi | Lựa chọn | Ảnh hưởng |
|---|---|---|---|
| 1 | Global prior khi nào? | v1 chỉ tenant-only (đơn giản) / v2 thêm global | Cold start vs độ phức tạp + rủi ro riêng tư |
| 2 | Local forum: API hay parse HTML? | Cần kiểm từng trang | Pháp lý + độ bền của adapter |
| 3 | Giữ v3 như app riêng hay gộp vào web app? | Gộp (khuyến nghị) / giữ để demo | Chi phí duy trì hai UI |
| 4 | Vector search ở v1? | `pgvector` muộn / BM25 trước | Recall của prefilter |
| 5 | Phát hiện phản hồi tự động hay để người dùng bấm? | Tự động (khuyến nghị, cho Reddit/HN) / bấm tay | Trải nghiệm vs công sức |
| 6 | Đa dự án trong một tenant (cho agency)? | v1: 1 tenant = 1 offer | Ảnh hưởng schema `tenant` |

---

## 16. Những gì kiến trúc này **không** làm

Ghi rõ để tránh trôi:

- **Không** cào khi đã đăng nhập; không tài khoản giả.
- **Không** tự đăng bài, tự gửi tin, tự nhắn riêng.
- **Không** tìm email/số điện thoại, không làm giàu dữ liệu liên hệ.
- **Không** suy đoán danh tính thật hay chức danh chưa được nêu.
- **Không** tự động ghi outcome thay người dùng (agent không được ghi outcome).
- **Không** đặt trần số khách theo ngách — chỉ đo.
