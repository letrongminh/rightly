# Kiến trúc 04 — Dữ liệu đa nguồn: hợp đồng giữa các lớp

**Phiên bản:** 0.3 · **Ngày:** 03/12/2026 (§7: SQLite, `sqlite-vec`, bảng `job`) · **Trạng thái:** đề xuất, đã qua outside voice (24 phát hiện, đã sửa), chờ CPO duyệt
**Vị trí:** phần chi tiết của [`../KIEN-TRUC.md`](../KIEN-TRUC.md). **Mở rộng**, không thay thế, [`01-nen-tang.md`](01-nen-tang.md) §2 (xương sống 6 đối tượng) và §5 (thu thập), [`02-radar.md`](02-radar.md) §3, §5 (entity, occurrence, card).
**Sản phẩm dùng nó:** [`../prd/07-feed-va-goi-su-dung.md`](../prd/07-feed-va-goi-su-dung.md) (feed, mẫu trình bày, gói trường hợp dùng) · [`../prd/06-quan-tri-va-nguon-du-lieu.md`](../prd/06-quan-tri-va-nguon-du-lieu.md) (bản khai nguồn, trang quản trị) · [`../prd/05-co-hoi-va-hoi-rightly.md`](../prd/05-co-hoi-va-hoi-rightly.md) (Cơ hội, Hỏi RIGHTLY).

## 1. Vấn đề phải giải

RIGHTLY sống bằng **nhiều nguồn, nhiều kiểu dữ liệu, nhiều nhà cung cấp**, và cả ba sẽ đổi liên tục:

- **Nhà cung cấp đổi:** Apify đổi actor hoặc giá, một actor bị gỡ, chuyển sang API chính thức hoặc tự đọc trang.
- **Nguồn mới:** admin thêm nguồn hằng tuần.
- **Kiểu dữ liệu mới:** kết quả thầu, thay đổi lãnh đạo, đánh giá app…
- **Cách trình bày đổi:** câu chữ thẻ, làn, trọng số.
- **Trường hợp dùng mới:** khách bán cho khu vực công, agency, nhà đầu tư.

Prototype hiện ghép chặt các tầng này:
- `curated-*.json` chứa đoạn văn do người viết;
- `ext-import.mjs` có hàm dựng thẻ riêng cho từng nguồn;
- logic hạn Cơ hội nằm trong code của nguồn.

Hệ quả: thêm một nguồn phải sửa ba chỗ, và đổi câu chữ phải nhập lại dữ liệu. Tài liệu này khoá **các đường nối** để mỗi thay đổi ở trên chỉ chạm **một** chỗ, và chỗ đó là **cấu hình** khi có thể.

**Thước đo thành công của kiến trúc:**

| Thay đổi | Chạm vào | Không được chạm |
|---|---|---|
| Đổi nhà cung cấp của một nguồn | Một khối trong bản khai: binding + ánh xạ L0 → L1 của đường đó | Bản ghi, sự kiện, feed, Cơ hội |
| Thêm nguồn, khi **đã có** connector cùng kiểu và kiểu sự kiện phù hợp | Một bản khai (kết nối + ánh xạ) | Code |
| Thêm nguồn cần kiểu kết nối mới | Một connector mới (code dùng chung, viết một lần) + bản khai | Lớp L1 trở xuống |
| Thêm kiểu sự kiện mới | Một mục trong danh mục kiểu sự kiện (lược đồ + mẫu + luật) | Code lõi |
| Đổi câu chữ thẻ | Mẫu trình bày | Dữ liệu (render lại, không lấy lại) |
| Thêm trường hợp dùng | Một gói cấu hình | Code, dữ liệu dùng chung |
| Đổi luật tạo Cơ hội | Luật của kiểu sự kiện hoặc của gói | Nguồn |

## 2. Năm lớp và hợp đồng giữa chúng

```
Provider ─► [L0 Gói thô] ─► [L1 Bản ghi nguồn] ─► [L2 Sự kiện] ─► [L4 Câu chuyện] ─► Thẻ / Cơ hội / Hỏi / Theo dõi
                                                   │      ▲
                                                   ▼      │
                                              [L3 Thực thể]
            ── L0–L4: dùng chung (owner_tenant_id NULL) hoặc riêng tenant (fanpage, capture) ──
            ── chỉ riêng tenant: mức liên quan, Cơ hội, phán đoán ──
```

**Phạm vi dữ liệu theo `01-nen-tang.md` §2.1, áp cho mọi lớp.** `RawEnvelope`, `SourceRecord`, `Event`, `story` đều có `owner_tenant_id` (NULL = dùng chung; NOT NULL = fanpage của tenant hoặc capture). Mọi truy vấn đọc ở L1–L4, feed, mức liên quan đều lọc `owner_tenant_id IS NULL OR owner_tenant_id = :tenant`, cài ở tầng repository, có test riêng. Bản ghi dùng chung không được trỏ tới bản ghi riêng tenant.

Mỗi mũi tên là một **hợp đồng có phiên bản** (JSON Schema, `schema_version`). Lớp sau chỉ phụ thuộc hợp đồng của lớp trước, **không bao giờ** phụ thuộc nguồn hay nhà cung cấp cụ thể.

| Lớp | Là gì | Ánh xạ vào kiến trúc hiện có | Sửa được không | Giữ bao lâu |
|---|---|---|---|---|
| **L0 Gói thô** (`raw_envelope`) | Đầu ra nguyên của provider, bọc trong phong bì chuẩn | Prototype: file `data/<nguồn>/raw-<run>.json` (đang có). Backend: `raw_payload` (`01-nen-tang.md` §2.2) | Không | 30 ngày (`prd/04` §5 #4), rồi xoá |
| **L1 Bản ghi nguồn** (`source_record`) | Một quan sát đã chuẩn hoá: một tin tuyển dụng, một bài, một thông báo thầu, một quảng cáo | Bảng phụ trợ mới, là nguồn của `signal`/`thread` | Chỉ thêm, không sửa (append-only, §2.2) | `text` như văn bản gốc: NULL sau 30 ngày với nguồn Xám/capture (`signal.text`, `01-nen-tang.md` §2.2); giữ `quote` ≤ 300, `content_hash`, nhãn, link. YouTube: xoá cả câu trích |
| **L2 Sự kiện** (`signal`, giá trị `kind` mở rộng) | Một việc có kiểu, trường có kiểu, trỏ về bản ghi làm bằng chứng | `signal` (xương sống, `kind` = `event_type`) | Qua **lớp ghi đè** có phiên bản | Như bản ghi |
| **L3 Thực thể** (`party`, `entity`) | Công ty, sản phẩm, chủ đề, cùng tên gọi khác và quan hệ | `party(kind=organization)`, `entity(kind=company/product/topic)` | Admin (trang Công ty đã có) | Lâu dài |
| **L4 Câu chuyện** (`story`) | Các sự kiện của một thực thể trong một cửa sổ thời gian: **cách gom thẻ khi hiển thị** | View tính lúc đọc trên `occurrence`. `occurrence` (`02-radar.md`) **giữ nguyên** là đơn vị lưu, đo và khoá (reaction, digest, `change_event`, `ask_thread`) | Admin tách, gộp, ghim, ẩn (ghi đè theo `story_id` xác định) | Tính lại được |

**Riêng tenant**, không nằm ở các lớp trên: mức liên quan với hồ sơ, Cơ hội (`decision`), phán đoán, theo dõi. Nguyên tắc 2 của `01-nen-tang.md` §1 giữ nguyên.

**Không có đối tượng nghiệp vụ thứ bảy:**
- `source_record` và `story` là bảng phụ trợ hoặc read model;
- sự kiện là `signal`;
- thực thể là `party` / `entity`.

### 2.1. L0 — Phong bì thô (`raw_envelope@1`)

```ts
interface RawEnvelope {
  schema_version: "raw_envelope@1"
  envelope_id: string            // uuid
  source_id: string              // "vnw", "tender", "ads"… (bản khai nguồn, prd/06)
  owner_tenant_id: string | null // NULL = dùng chung; NOT NULL = fanpage của tenant, capture
  provider: { kind: "apify_actor" | "http_json" | "html_list_detail" | "official_api" | "rss" | "manual" | "webhook",
              ref: string,       // "apify/facebook-ads-scraper@0.0.416", "ms.vietnamworks.com/job-search/v1.0"
              run_id: string }
  request: unknown               // payload THẬT đã gửi (không dựng lại)
  fetched_at: string             // ISO, UTC
  payload: unknown               // đã che SĐT, email TRƯỚC khi ghi (bước cố định, không phải tuỳ chọn của ánh xạ)
  payload_hash: string
  expires_at: string             // fetched_at + 30 ngày
}
```

**Quy tắc:**
- **Hình dạng dữ liệu của provider chỉ tồn tại trong `payload`.** Không lớp nào phía sau đọc `payload`, trừ bộ ánh xạ L0 → L1 của chính nguồn đó.
- **Che thông tin cá nhân là bước cố định của connector**, chạy cho mọi nguồn trước khi ghi L0, không nằm trong ánh xạ. Một nguồn không thể "quên" che (điều #4).
- **Đổi provider** = đổi khối binding + ánh xạ L0 → L1 của đường đó trong bản khai. L1 trở xuống không đổi.
- **Xoá theo hạn:** L0 có `expires_at`, job xoá chạy mỗi ngày.

### 2.2. L1 — Bản ghi nguồn (`source_record@1`)

```ts
interface SourceRecord {
  schema_version: "source_record@1"
  record_id: string              // = source_id + ":" + external_id + ":" + content_version + ":" + mapping_version (xác định, idempotent)
  source_id: string
  owner_tenant_id: string | null
  external_id: string            // id ổn định của nguồn (jobId, IB…-00, adArchiveID, reviewId)
  content_version: number        // tăng khi content_hash đổi
  content_hash: string           // hash trên payload của chính bản ghi ở L0 (sau che PII), không trên text đã ánh xạ
  mapping_version: string        // phiên bản ánh xạ đã sinh ra bản ghi này
  record_type: string            // "job_post" | "tender_notice" | "ad" | "post" | "review" | "news_article" | …
  url: string | null
  link_status: "verified" | "unverified" | "no_permalink"   // quyết định được lên feed hay không (điều #2)
  lookup_hint: string | null     // khi no_permalink: "Tra mã IB2600598650 trên muasamcong / Báo Đấu thầu"
  dates: { published_at: string | null, observed_at: string, starts_at?: string, expires_at?: string, deadline_at?: string }
  lang: string | null
  title: string | null
  text: string | null            // NULL sau hạn lưu thô của tầng nguồn
  quote: string | null           // ≤ 300 ký tự, giữ bền (trừ YouTube)
  org: { name: string, external_ref?: string } | null       // tổ chức đứng sau bản ghi (nhà tuyển dụng, bên mời thầu, trang quảng cáo)
  metrics: Record<string, number>  // likes, comments, stars, collation_count… — số, không chữ
  attrs: Record<string, unknown>   // trường riêng của record_type, có lược đồ theo record_type
  provenance: { envelope_id: string, provider_ref: string, run_id: string, origin: string,
                source_tier: "green" | "grey" | "capture", license_note: string }
}
```

**Quy tắc:**
- **Mọi ngày có kiểu.** `published_at` là ngày nguồn đăng, `observed_at` là ngày RIGHTLY thấy, `starts_at` là ngày bắt đầu (quảng cáo), `expires_at` / `deadline_at` là hạn. Lỗi đã gặp: ngày đăng báo thầu bị hiểu nhầm, quảng cáo cũ bị gắn "Mới". Trường `date` của bản ghi chuẩn ở `prd/06` §5 và trong script hiện tại được hiểu là `published_at`.
- **`link_status` là dữ liệu, không phải ngoại lệ trong code.** Feed chỉ nhận `verified` hoặc `no_permalink` có `lookup_hint`. `unverified` không lên feed; đây là trường hợp G2.
- **Chỉ thêm, không sửa (append-only).** Nội dung ở nguồn đổi thì thêm dòng với `content_version` mới; đổi ánh xạ thì chạy lại và thêm dòng với `mapping_version` mới. Đọc mặc định lấy dòng mới nhất; sự kiện trỏ tới `record_id` cụ thể. Ngoại lệ duy nhất là job xoá theo hạn (đặt `text` = NULL), ghi vào nhật ký.
- **Trong một lượt chạy,** cùng `external_id` xuất hiện nhiều lần thì giữ bản có ngày cập nhật mới nhất, không giữ bản thấy đầu tiên.
- **Khoá duy nhất** khớp `01-nen-tang.md` §2.2: `(source_id, external_id, owner_tenant_id)` cho bản mới nhất, cộng `(content_version, mapping_version)` cho lịch sử.
- **Lược đồ `attrs` theo `record_type`** sống trong danh mục (§4), không trong code.

### 2.3. L2 — Sự kiện (`signal` có kiểu, `event@1`)

```ts
interface Event {
  schema_version: "event@1"
  event_id: string               // xác định: event_type + khoá riêng của kiểu lấy từ bản ghi (vd hiring:vnw:2127650, tender:IB2600598650-00)
                                 // KHÔNG chứa slug hay tên thực thể: gộp, đổi tên thực thể không sinh sự kiện mới
  event_type: string             // = signal.kind; danh mục §3.3: "hiring" | "tender" | "ad_running" | "funding" | …
  owner_tenant_id: string | null
  subject: { party_id?: string, entity_id?: string }  // tổ chức → party_id (signal.subject_party_id); sản phẩm, chủ đề → entity_id (chỉ Radar)
  objects?: { party_id?: string, entity_id?: string, role: string }[]   // "competitor", "buyer", "investor", "product"
  fields: Record<string, FieldValue>                  // theo lược đồ của event_type
  occurred_at: string            // chọn từ dates của bản ghi theo luật của event_type (vd ad_running → starts_at mẫu mới nhất)
  evidence: { record_id: string, span?: [number, number], quote?: string }[]   // ≥ 1
  strength: 0 | 1 | 2 | 3        // tính bằng code từ fields theo luật của event_type
  producer: { extractor: string, extractor_version: string, model?: string, prompt_version?: string }
}

interface FieldValue {
  value: string | number | boolean | null
  origin: "copied" | "extracted" | "translated" | "inferred" | "editor"   // quyết định cách hiển thị
  evidence_span?: [number, number]     // bắt buộc với copied / extracted / translated (span trên văn bản GỐC)
}
```

**Quy tắc:**
- **Mọi giá trị đều có `origin`.**
  - `copied`: chép nguyên văn từ bản ghi, có vị trí trích (span).
  - `extracted`: máy tách ra, phải có span, và bộ kiểm (§6) xác nhận giá trị nằm trong span đó.
  - `translated`: bản dịch của một đoạn `copied`. Bộ kiểm span chạy trên đoạn gốc; giao diện cho mở câu gốc (RAD-057).
  - `inferred`: suy luận. Giao diện **bắt buộc** gắn "Suy ra".
  - `editor`: người sửa, nằm ở lớp ghi đè (§5).
- **Con số chỉ được là `copied` hoặc `extracted`.** Không có con số `inferred`.
- **`event_id` xác định:** chạy lại cùng dữ liệu cho cùng sự kiện, không sinh trùng.
- **Một taxonomy:** `event_type` chính là giá trị `signal.kind` (mở rộng bộ giá trị hiện có `job_post | tender | funding…`). `occurrence.reason` và `enrichment.trigger_type` của `02-radar.md` ánh xạ từ `event_type` qua danh mục, không đặt bộ tên riêng.
- **Chủ thể giữ khoá xương sống.** Pipeline vẫn đọc `signal.subject_party_id`; `entity` chỉ là lớp đọc của Radar (`02-radar.md` §3.1), không đảo chiều phụ thuộc.
- **Một bản ghi có thể sinh 0..n sự kiện;** một sự kiện có thể dựa trên nhiều bản ghi (ví dụ 2 tin tuyển dụng cùng công ty trong một tuần).

### 2.4. L3 — Thực thể

Dùng `party` và `entity` hiện có, thêm các phần sau:
- `entity_alias(entity_id, alias, source_id, confidence, decided_by)`: hàng chờ khớp tên ở trang Công ty (`prd/06` §8).
- `entity_relation(from, to, kind, evidence, origin)`: `competitor_of`, `parent_of`, `sells_to_segment`… Quan hệ phụ thuộc offer (ví dụ "đối thủ của tôi") **không** lưu ở đây; nó thuộc hồ sơ tenant.
- **Khoá khớp thực thể** theo thứ tự tin cậy: mã số thuế → tên miền → `external_ref` của nguồn → tên chuẩn hoá. Khớp dưới ngưỡng thì vào hàng chờ, không tự gộp.
- **Gộp, tách thực thể không sửa sự kiện.** Chủ thể được giải lúc đọc qua `entity_alias` và `merged_into` (alias → thực thể chính). Gộp hay tách là một bản ghi; chạy lại L4 cho kết quả đúng. Mẹ/con là quan hệ, không gộp (`prd/06` §4).

### 2.5. L4 — Câu chuyện (read model)

- `story(story_id, subject, window_anchor, occurrence_ids[], lead_occurrence_id, status: new | developing | stale)`. Ghim, ẩn, gộp, tách là **ghi đè** (§5.1) theo `story_id`, không phải cột.
- **`story_id` xác định** = chủ thể chính (sau khi giải alias) + `window_anchor` (tuần ISO của sự kiện đầu tiên trong chuỗi). Cửa sổ đóng theo tuần, không trượt, nên ghi đè và mức liên quan không mất đích khi tính lại.
- **Luật gom** (code có phiên bản): các sự kiện cùng chủ thể, cách nhau không quá N ngày, nối vào cùng câu chuyện. N lấy từ `event_type.story_window_days` nếu có, không thì từ mặc định của công thức feed (30 ngày) — CPO chọn cả hai, 01/12/2026. Sự kiện **mạnh nhất** làm tiêu đề.
- **Một chủ thể, một thẻ** trong feed tại một thời điểm (như RAD-008 đang áp cho `occurrence`).
- **Tính lại được hoàn toàn** từ L2 và L3, cộng thao tác của admin (lưu dạng ghi đè).

### 2.6. Riêng tenant

- `relevance(tenant_id, occurrence_id, matched_rules[], kind: rival | buyer | cost | watch | market…, score)`; mức của câu chuyện = cao nhất trong các `occurrence` của nó. Đây là "Liên quan tới bạn", **sinh từ luật đã khớp** (§4.3), không phải văn viết.
- `decision` (Cơ hội) sinh từ `event` theo luật Cơ hội của `event_type` cùng gói của tenant. Hạn lấy từ trường ngày có kiểu, **không đặt tay**.

## 3. Ba đường nối chống ghép chặt

### 3.1. Provider ↔ Connector ↔ Nguồn

```
Bản khai nguồn (prd/06)  ──dùng──►  Connector (rss | http_json | html_list_detail | apify_actor | official_api | manual | webhook)
                                        └─ provider binding: { kind, ref, build, cost_cap_per_run, cost_cap_month }
```

- **Connector** là code dùng chung, viết một lần cho mỗi kiểu (thư viện kết nối ở `prd/06` §7).
- **Provider binding** là cấu hình: actor nào, build nào, endpoint nào. Mỗi nguồn khai sẵn **đường dự phòng** (ví dụ Reddit: `apify/reddit-scraper` → `solidcode/reddit-scraper` → Reddit Data API), cùng ánh xạ L0 → L1 riêng cho từng đường.
- Đổi đường nghĩa là đổi binding đang bật, rồi chạy thử và so số bản ghi với mốc chuẩn (sức khoẻ nguồn, `prd/06` §8).
- **Connector và adapter:** connector là tầng **dưới** `SourceAdapter` của `01-nen-tang.md` §5.2. Nguồn phẳng (đấu thầu, tuyển dụng, quảng cáo, báo) chỉ dùng connector, mỗi lượt chạy ra danh sách `RawEnvelope`. Nguồn hội thoại dạng cây (Facebook, Reddit, X) dùng `SourceAdapter` (`seeds/expand/refresh`), adapter gọi connector để lấy dữ liệu và cũng trả `RawEnvelope`; `capabilities()` khai theo kiểu connector:

| Kiểu connector | Dùng cho | `capabilities()` |
|---|---|---|
| `http_json`, `html_list_detail`, `rss`, `official_api` | Nguồn phẳng | `listing` |
| `apify_actor` | Phẳng hoặc cây, tuỳ actor | `listing` hoặc `expand`, `refresh` |
| `webhook` | Kênh riêng của tenant | `push` |
| `manual` | Capture, nhập tay | `push` |

- **Runner chung:** prototype đi tới một lệnh `scripts/fetch.mjs --source <id>` đọc `config/sources/<id>.json`; các script `<nguồn>-fetch.mjs` hiện tại là bước tạm (§10).

### 3.2. Ánh xạ là dữ liệu, không phải code

Mỗi bản khai nguồn có một khối `mapping` có phiên bản, gồm ba phần:

```yaml
record:                          # L0 → L1: mỗi trường là đường dẫn JSONata + danh sách bước biến đổi có sẵn, không viết code
  record_type: job_post
  external_id: $.jobId
  url: $.jobUrl
  dates.published_at: $.approvedOn
  dates.expires_at: $.expiredOn
  org.name: $.companyName
  text: { path: $.jobDescription, steps: [strip_html] }   # che PII đã chạy ở connector, không khai ở đây
  attrs.function: $.jobFunction.parentName
  link_status: verified
events:                          # L1 → L2
  - event_type: hiring
    when: attrs.function in ["Sales", "Marketing"]
    subject: org                 # khớp thực thể qua §2.4
    fields:
      role: { from: title, origin: copied }
      seniority: { llm: "cấp bậc của vị trí", enum: [junior, mid, senior, lead], origin: extracted }
    occurred_at: dates.published_at
filters:                         # bỏ trước khi sinh sự kiện, có đếm lý do
  - drop_if: dates.published_at < now - 30d   reason: older_than_30d
```

- **Phần `llm` chỉ được trả nhãn rời rạc hoặc vị trí trích.** Không được trả văn tự do (nguyên tắc 3 của `01-nen-tang.md` §1, áp cho cả trình bày).
- **Agent tích hợp sinh khối `mapping`** (`prd/06` §7). Admin xem trước với 20 bản ghi thật, rồi duyệt. Code connector không đổi.
- **Đổi `mapping` thì chạy lại từ L1** (§5.2), không cần lấy lại dữ liệu từ nguồn.

### 3.3. Danh mục là cấu hình có phiên bản

Năm danh mục sau lưu trong cấu hình (bảng `registry_item(kind, key, version, body jsonb, status)`; prototype: file JSON trong `config/`), admin sửa được, có lịch sử và hoàn tác. **Mỗi quy tắc có đúng một chủ sở hữu** ở đây; tài liệu sản phẩm chỉ chép ví dụ.

| Danh mục | Mỗi mục gồm | Ai dùng |
|---|---|---|
| **Kiểu bản ghi** (`record_type`) | Lược đồ `attrs` | Ánh xạ L0 → L1 |
| **Kiểu sự kiện** (`event_type`) | Lược đồ `fields`; luật `occurred_at`; luật `strength`; cửa sổ gom; **mẫu trình bày**; `opportunity { create, deadline_from, fallback_days }`; hạn hiển thị; `evidence_class`; ánh xạ sang `occurrence.reason` | L2, L4, thẻ, Cơ hội |
| **Bộ kiểm giọng** | Danh sách cụm cấm, độ dài câu tối đa, luật dấu câu | Cổng L2 → thẻ |
| **Công thức feed** | Làn = truy vấn trên sự kiện/câu chuyện; trọng số xếp hạng; trần đa dạng | Feed |
| **Gói trường hợp dùng** | Lược đồ hồ sơ; kiểu sự kiện bật; công thức feed; luật liên quan; câu chữ riêng; **chỉ được thu hẹp** luật Cơ hội của kiểu sự kiện (tắt, rút ngắn hạn), không đặt hạn mới | Tenant |

Một kiểm tra tự động (prototype: trong `docs-sync` hoặc script riêng) đảm bảo mỗi `event_type` có đủ lược đồ, mẫu, luật `occurred_at`, `strength`, `opportunity`.

Chi tiết sản phẩm của các danh mục: `../prd/07-feed-va-goi-su-dung.md`.

## 4. Luật xếp hạng và liên quan cũng là cấu hình

- `strength` là hàm của `fields`, khai trong `event_type`. Ví dụ `hiring`: 1 vị trí → 1; ≥ 2 vị trí bán hàng hoặc "người bán đầu tiên" → 3.
- Điểm thẻ = tổ hợp có trọng số của độ mới, `strength`, độ tin của nguồn và số nguồn độc lập trong câu chuyện. Trọng số nằm trong công thức feed. Code chỉ cài **phép tính**, không cài con số.
- **Luật liên quan** khai trong gói. Ví dụ: `buyer` khi `event_type ∈ {hiring, ad_running}` và `subject` thuộc phân khúc khách đã khai; `rival` khi `subject ∈ đối thủ đã khai`. Mỗi lần khớp ghi lại luật nào đã khớp, để thẻ hiện "Khớp: …" thay vì văn viết.

## 5. Sửa, chạy lại và dấu vết

### 5.1. Lớp ghi đè

- `override(target_kind, target_id, field, value, reason, actor, created_at, superseded_by)`.
- Áp lúc đọc (L2 → L4 → thẻ). Bản ghi và sự kiện gốc không đổi.
- Hoàn tác là đánh dấu ghi đè bị thay. Mọi ghi đè vào nhật ký bất biến (`prd/06` điều #10).

### 5.2. Chạy lại (replay)

- Mỗi tầng là **hàm thuần** trên đầu vào cùng phiên bản cấu hình: `L1 = map(L0, mapping@v)`, `L2 = extract(L1, mapping@v, event_type@v)`, `L4 = group(L2, rules@v)`.
- Đổi cấu hình ở tầng nào thì chạy lại **từ tầng đó**, theo `producer.*_version`. Không lấy lại từ nguồn, trừ khi L0 đã hết hạn và cần trường mới.
- Mọi lần chạy lại có `dry_run`: so số lượng và mẫu khác biệt trước khi ghi.

### 5.3. Dấu vết (lineage)

Từ một thẻ phải truy ngược được về câu chuyện → sự kiện → trường (với `origin`, span) → bản ghi (`content_version`) → phong bì → lần chạy (`input_sent`, chi phí) → bản khai (phiên bản) → người duyệt. Đây là điều #2 của `prd/06` §3, cài thành dữ liệu.

## 6. Cổng chất lượng giữa các lớp

Bản ghi hoặc sự kiện không qua cổng thì vào **hàng cách ly** kèm lý do, không rơi im lặng. Admin xem hàng này ở trang Chất lượng.

| Cổng | Kiểm gì |
|---|---|
| L0 → L1 | Đúng lược đồ; có `external_id`; ngày parse được, kèm múi giờ; đã che SĐT, email (regex có dấu chấm, gạch); không có tên cá nhân |
| L1 → L2 | Trường `copied` / `extracted` **tìm thấy trong span**; con số trong `fields` có trong văn bản gốc; enum hợp lệ; có ≥ 1 bằng chứng |
| L2 → thẻ | `link_status` hợp lệ; câu trích ≤ 300 ký tự; **bộ kiểm giọng** (`prd/07` §4) đạt; trường `inferred` có nhãn |
| Nguồn | Số bản ghi lệch > 50% so với mốc chuẩn → cảnh báo; chi phí chạm trần → dừng lần chạy |

## 7. Lưu trữ

| Thứ | Ở đâu | Ghi chú |
|---|---|---|
| L0 phong bì | Object storage (S3-compatible), khoá `source_id/run_id/envelope_id.json` | Vòng đời xoá sau 30 ngày |
| L1–L4, danh mục, ghi đè, nhật ký | SQLite (cột chuẩn + JSON cho `attrs` / `fields`; [`01-nen-tang.md`](01-nen-tang.md) §8.2) | Nguồn sự thật duy nhất |
| Tìm theo nghĩa cho Hỏi RIGHTLY | `sqlite-vec` (vector EmbeddingGemma 2) và FTS5 trên `source_record.text` và câu trích | Chỉ mục **dựng lại được**. Xoá `text` hoặc câu trích theo hạn thì xoá embedding tương ứng cùng lúc. Dựng **sau khi** có nguồn chạy theo lịch |
| Chuỗi thời gian | View vật chất hoá: số sự kiện theo tuần × `event_type` × thực thể/chủ đề | Chỉ dựng khi có nguồn chạy theo lịch (điều #3). Trước đó ghi "chưa đo được" |
| Hàng việc giữa các tầng | Bảng `job` trong SQLite | Mỗi tầng một hàng, chạy lại được, idempotent theo id xác định |

Chưa cần kho dữ liệu riêng. Chuyển sang kho riêng chỉ khi số liệu đo được buộc phải làm, và hợp đồng L1/L2 không đổi khi chuyển.

## 8. Phục vụ Hỏi RIGHTLY, Đào sâu, Theo dõi

- **Kho bằng chứng:** câu trả lời trích tới `record_id` cùng span. Không có span thì không được trích.
- **Loại bằng chứng gắn theo nguồn:** `evidence_class: firsthand | secondary` (người thật hỏi hoặc than vs báo, tin tuyển dụng). Tỷ lệ "từ người thật" được tính, không đoán.
- **Dòng thời gian thực thể:** sự kiện xếp theo `occurred_at`. Đào sâu một Cơ hội bắt đầu từ đây.
- **Theo dõi:** đăng ký trên thực thể, `event_type` hoặc truy vấn đã lưu. Sự kiện mới khớp thì sinh `change_event` (`02-radar.md` §8.1). Giả thuyết đã lưu là truy vấn chạy lại hằng tuần.

## 9. Vận hành

- **Mỗi nguồn có bảng sức khoẻ:** lần chạy gần nhất, số lấy về / không trùng / bị lọc (kèm lý do) / dùng được, chi phí, so với mốc chuẩn.
- **Trần chi phí theo lần chạy và theo tháng**, tính từ nhịp chạy. Nếu trần tháng nhỏ hơn số lần chạy nhân chi phí mỗi lần, bản khai báo lỗi ngay lúc lưu.
- **Công tắc** thu thập / hiển thị / xoá thô (`prd/06` §6) tác động đúng lớp: thu thập → L0; hiển thị → lọc ở L4 và thẻ; xoá thô → L0.
- **Kiểm thử hợp đồng:** mỗi ánh xạ có bộ bản ghi mẫu kèm L1/L2 kỳ vọng. Repo **chưa có CI**: prototype chạy bộ mẫu bằng một lệnh cục bộ (cùng chỗ với `--dry` đang có); CI thêm ở bước 5. Đổi provider phải qua bộ mẫu này.

## 10. Lộ trình áp vào prototype (không chờ backend)

| Bước | Làm gì | Bỏ được gì | Trạng thái (01/12/2026) |
|---|---|---|---|
| 1 | Thêm `schemas/` (JSON Schema của 4 hợp đồng) và `config/` (kiểu sự kiện, mẫu, công thức feed, gói), đều là JSON trong repo | Khối `CFG` viết cứng trong `ext-import.mjs` | **Đã làm:** 4 lược đồ; 10 kiểu sự kiện (5 đang dùng, 5 chờ nguồn), công thức feed, bộ kiểm giọng, 2 gói, 5 bản khai nguồn, nhãn thực thể |
| 2 | Script fetch ghi `RawEnvelope` + `SourceRecord`; ánh xạ đọc từ bản khai | Hàm `normalize` riêng trong từng script | **Một phần:** `scripts/records.mjs` bọc lần chạy cũ thành phong bì rồi ánh xạ theo bản khai. Ads, Reddit, G2 ánh xạ từ payload thô của actor; Đấu thầu, VietnamWorks không có bản thô nên bọc bản chuẩn hoá (`legacy_normalized`). Phong bì che SĐT, email trên toàn payload (giữ trường khoá); `content_version` tăng khi cùng mã có nội dung khác giữa các lần chạy. Script fetch chưa tự ghi phong bì, chưa có runner chung; bản thô do script fetch ghi vẫn chưa che |
| 3 | Bước `extract` sinh `Event` từ ánh xạ; file `curated` chỉ còn **chọn** (`event_id` lên feed) và **ghi đè** có lý do | Đoạn `what` viết tay | **Đã làm:** sự kiện sinh theo ánh xạ, độ mạnh theo luật của kiểu sự kiện; bản chọn ở `config/selection/` (mã bản ghi, nhãn thực thể, thư mời). Ghi đè hỗ trợ tiêu đề, tên, câu trích nhưng chưa có mục nào dùng |
| 4 | Prototype dựng câu chuyện và thẻ từ `Event` + mẫu trình bày | `RIGHTLY_EXT` dạng tự do | **Một phần:** `scripts/feed-build.mjs` dựng câu chuyện và thẻ lúc build (sửa mẫu → chạy lại, không lấy lại dữ liệu); prototype hiện thẻ 4 dòng, bảng dữ kiện, "Khớp". Câu chuyện gom chéo nguồn theo thực thể người đã duyệt trong bản chọn (chưa khớp tự động theo mã số thuế, tên miền). Trang quản trị › Mẫu tiêu đề sửa phần chữ của mẫu, xem trước, kiểm giọng, dựng lại tiêu đề trong trình duyệt từ biến của mẫu (`item.vars`). X đã chuyển (kiểu `social_post`). Tin nhập tay (blog, báo) chưa thành sự kiện có kiểu; prototype gộp chúng với thẻ từ nguồn cùng thực thể theo cùng luật cửa sổ (một thực thể = một thẻ), `feed-check` kiểm không còn hai thẻ cùng thực thể trong cửa sổ |
| 5 | Backend: SQLite theo §7, API đọc theo hợp đồng | localStorage làm kho dữ liệu | Chưa |

Bước 1–4 chạy được ngay, với các nguồn hiện có làm bộ thử. Bước 5 không đổi hợp đồng.

**Phần tối thiểu cho prototype (bước 1–4):** L0 là file JSON; một runner; một cổng chất lượng (lược đồ + span + bộ kiểm giọng) in ra danh sách cách ly; mẫu và danh mục là JSON; ghi đè là một file JSON có lý do. **Để tới bước 5:** object storage, hàng đợi, bảng lineage đầy đủ, pgvector, view chuỗi thời gian, trang quản trị sửa danh mục.

## 11. Xung đột với tài liệu hiện có (giải quyết khi tài liệu này được duyệt)

| Chỗ | Hiện nói | Tài liệu này đề xuất |
|---|---|---|
| `02-radar.md` §3.2, §5.1: `occurrence.body_vi` (2 đoạn), `consequence_vi`, `card.next_vi` | LLM viết văn "điều gì xảy ra + hệ quả", "Tiếp theo là gì" | Bỏ văn tự do. Tiêu đề lắp từ mẫu + bảng dữ kiện + câu trích; "hệ quả" thay bằng luật liên quan đã khớp (`prd/07` §4) |
| `prd/01-radar.md` RAD-050 | Dòng thứ hai của thẻ là "Vì sao đáng chú ý" | Giữ vị trí dòng, đổi nội dung thành bằng chứng `copied` (câu trích hoặc con số); cần sửa RAD-050 khi viết lại sổ yêu cầu |
| `02-radar.md` §5.2: `occurrence` sinh trực tiếp từ nguồn | Khoá idempotency `source_event_key` | `occurrence` vẫn là đơn vị lưu, đo, khoá. Nó được sinh từ `event@1`, với `source_event_key` = `event_id`. `story` chỉ là cách gom khi đọc, không bảng nào khoá theo `story_id` ngoài ghi đè |
| `01-nen-tang.md` §5.2: adapter trả `ExpandResult` | Hình dạng riêng | Connector là tầng dưới adapter (§3.1); đầu ra lưu trữ luôn là `RawEnvelope`, `ExpandResult` nằm trong `payload` |
| `01-nen-tang.md` §2.2: `signal.kind` có 6 giá trị | `comment \| post \| job_post \| tender \| company_registration \| funding` | Mở rộng thành danh mục `event_type` (§3.3); giữ `comment`, `post` cho hội thoại |
| `02-radar.md`: `occurrence.reason`, `enrichment.trigger_type` | Bộ tên riêng | Ánh xạ từ `event_type` trong danh mục |
| `prd/06` §5: bản ghi chuẩn có `date` | Một trường ngày | `date` = `published_at`; thêm các ngày có kiểu khác |
| `prd/04` §5 #4, `01-nen-tang.md` §5.5: hạn lưu thô, che PII | Đã có, áp cho `signal` | Áp nguyên cho L0, L1 (§2): không lớp mới nào được giữ văn bản gốc lâu hơn |
| `prototype`: `curated-*.json` chứa `what` viết tay | Người viết văn | Chỉ còn chọn `event_id` và ghi đè có lý do (§10 bước 3) |

## 12. Ngoài phạm vi

- Ghép danh tính người giữa các nền tảng (vẫn cấm ở Radar, `02-radar.md` §3.1).
- Kho dữ liệu riêng, luồng thời gian thực.
- Nguồn cần đăng nhập, cookie, vượt CAPTCHA (tầng 🔴, không tồn tại trong code).
