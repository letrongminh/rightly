# Kiến trúc 05 — Lát A0: nền móng chạy dữ liệu thật

**Phiên bản:** 0.2 · **Ngày:** 04/12/2026 · **Trạng thái:** kế hoạch thi công; CPO đã chốt 5 câu (§1); đã qua outside voice (9 P1, 14 P2, 6 P3; §9)
**Vị trí:** phần thi công của [`../ROADMAP.md`](../ROADMAP.md) §5.0 (lát A0). Dựa trên [`01-nen-tang.md`](01-nen-tang.md) §8 (triển khai, SQLite, model tại chỗ), [`04-du-lieu-da-nguon.md`](04-du-lieu-da-nguon.md) (bản ghi nguồn, sự kiện, thẻ), [`02-radar.md`](02-radar.md) (`card_eval`), [`../prd/06-quan-tri-va-nguon-du-lieu.md`](../prd/06-quan-tri-va-nguon-du-lieu.md) §3 (10 điều không thể thương lượng), [`../prd/04-nen-tang.md`](../prd/04-nen-tang.md) §5 (rào chắn tầng Xám).

## 1. Quyết định của CPO (04/12/2026)

| # | Câu hỏi | Chốt |
|---|---|---|
| Q1 | CPO duyệt prototype để mở lát A0? | Có ("ổn rồi", 04/12/2026) |
| Q2 | Ai chọn tin lên feed khi chạy hằng ngày | **LLM tự chọn và tự đăng**, không có bước người duyệt trước |
| Q3 | Deploy ở đâu | Nhà cung cấp **rẻ nhất** chạy được kiến trúc (§7) |
| Q4 | Báo lỗi qua kênh nào | **Bot Telegram** nhắn CPO |
| Q5 | Phạm vi giao diện | **Làm cả app Next.js trong A0** |

Hệ quả của Q2: bước "người chỉ chọn trong `config/selection/<nguồn>.json`" (`prd/06` §10.2 bước 3) thay bằng bước chọn tự động trên stack đích. Các file `config/selection/` hiện có thành dữ liệu nhập lại và **bộ đo** cho bước chọn tự động (§4.5).

## 2. Tiêu chí xong

Trên một máy chủ thật:

1. Worker chạy **hằng ngày** mọi nguồn qua cổng §4.4; tự dừng khi chạm trần chi phí hay lỗi liên tiếp.
2. Bản ghi mới thành **thẻ trên app Next.js** không cần người chạm, qua đủ kiểm tra của `feed-check` (chạy dạng thư viện ngay trước khi đăng, §4.6).
3. CPO mở app trên điện thoại qua **HTTPS** (§4.8), cài PWA, đăng nhập, đọc Hôm nay, mở chi tiết thẻ, **gỡ** thẻ sai, chấm RAD-056.
4. Trang quản trị cho thấy lần chạy, số đếm từng tầng, chi phí ngày/tháng theo nguồn và toàn hệ thống, việc lỗi, công tắc.
5. Telegram nhận tóm tắt mỗi ngày, báo ngay khi có lỗi, và **báo cả khi worker chết** (§4.9).
6. Litestream sao lưu liên tục; **đã khôi phục thử** sang máy khác, `PRAGMA integrity_check` ok.
7. Có số đo RAM, CPU khi chạy cùng lúc web, worker, DB và hai model.
8. Xử lý được yêu cầu xoá dữ liệu trong ≤ 72 giờ (điều #4).

**Ngoài A0:** Cơ hội, Theo dõi, Hỏi RIGHTLY trên stack đích (A1–A2); digest email, đăng nhập Google, nhiều người dùng (sau alpha); SSR công khai, sitemap (chờ D7); feed công khai (chờ RAD-056 ≥ 80%); tìm theo nghĩa trên văn bản nguồn (A1; A0 chỉ nhúng thẻ).

## 3. Bố cục mã và runtime

```
app/                         Next.js (App Router) + TypeScript
  src/db/                    kết nối, migration, repository (SQL chuẩn)
  src/jobs/                  một handler mỗi kiểu việc (§4.3)
  src/worker/                vòng nhận việc, lịch, cổng, ngân sách, báo lỗi
  src/select/                phân giải thực thể + chọn tin bằng LLM (§4.5)
  src/app/                   giao diện (§4.8)
  migrations/                001_core.sql, …
  test/                      node:test
scripts/, config/            giữ nguyên; job gọi lại script và thư viện .mjs hiện có
```

- **Hai tiến trình, cùng máy, cùng file SQLite:** `web` (Next.js) và `worker`. Worker là nơi ghi chính; web chỉ ghi việc nhỏ (gỡ thẻ, chấm thẻ, công tắc, duyệt) và mọi việc ghi đó đi kèm `audit_log`. Chỉ **một** worker (khoá tiến trình bằng file).
- **better-sqlite3 trong Next.js** (đồng bộ, chặn vòng sự kiện):
  - đặt trong `serverExternalPackages`;
  - một kết nối dùng chung qua `globalThis` (tránh nhân kết nối khi HMR);
  - trang đọc DB `dynamic = 'force-dynamic'`; không import DB trong middleware, Edge hay lúc build;
  - `busy_timeout` 3 giây ở web, truy vấn ngắn, có chỉ mục; worker ghi theo lô, giao dịch ngắn;
  - `output: 'standalone'` phải chép theo `better-sqlite3` và `vec0` (thư viện native).
  - Phải có **smoke test `next build && next start`** đọc được DB và gọi được `vec_version()`, chạy ở S1b, trước khi viết giao diện.
- **Cài gói không chạy script** (`app/.npmrc`: `ignore-scripts=true`, kiểm 04/12/2026): `better-sqlite3` 13.2.0 có sẵn bản dựng cho darwin, linux (glibc, musl) x64/arm64 và tự nạp lúc chạy, nhưng npm vẫn gọi `node-gyp rebuild` khi cài vì gói có `binding.gyp`, nên máy không có Python/trình biên dịch thì hỏng. Tắt script lúc cài thì máy chủ không cần công cụ build và không gói nào chạy code lúc cài.
- Worker: TypeScript chạy thẳng trên Node 24 (bỏ kiểu khi chạy). tsconfig bật `erasableSyntaxOnly`, không dùng `enum`, `namespace`, path alias. Ghim Node 24 LTS, `npm ci --omit=dev`.
- Phiên bản ghim (kiểm 04/12/2026): `better-sqlite3` 13.2.0, `sqlite-vec` 0.1.9 (có bản dựng sẵn linux-x64, linux-arm64, darwin-arm64), `next` 16.5.0, `react` 19.3.1.
- Model tại chỗ dùng lại `scripts/lib/sidecar.mjs`, `scripts/lib/ai.mjs`. Chỉ worker giữ sidecar.
- Giờ: mọi mốc lưu UTC; "ngày" của lịch, khoá idempotent và trần ngày tính theo **giờ Việt Nam** bằng `Intl` (`Asia/Ho_Chi_Minh`), không phụ thuộc múi giờ máy chủ.

## 4. Thiết kế

### 4.1. Lược đồ lõi

Bám bốn hợp đồng `schemas/*.json` và `04` §2, §7; ánh xạ SQLite theo `01` §8.2. Mọi bảng dữ liệu có `owner_tenant_id` (NULL = dùng chung) và cột sinh `owner_key`.

| Bảng | Vai trò | Khoá chống trùng |
|---|---|---|
| `source` | bản khai đồng bộ từ `config/sources/*.json` (§4.4 về pháp lý) | `id` |
| `source_approval` | duyệt pháp lý: người duyệt, người đọc, nhịp, `legal_hash`, lúc | `(source_id, legal_hash)` |
| `source_switch` | công tắc thu thập, hiển thị, tự đăng; chỉ đổi qua hành động admin có audit | `source_id` |
| `source_run` | lần chạy: số lấy/hợp lệ/trùng, chi phí micro-USD (`cost_status`: `settled` / `pending`), actor, build, lỗi | `id` |
| `raw_envelope` | **siêu dữ liệu** phong bì thô theo `schemas/raw_envelope.schema.json` (`envelope_id`, `payload_hash`, `expires_at`); nội dung thô vẫn là file dưới `data/<nguồn>/` (đĩa máy chủ đóng vai object storage của `04` §7) | `envelope_id` |
| `source_record` | bản ghi chuẩn theo `schemas/source_record.schema.json`, gồm `origin`, `license_note`, `actor_id`, `content_version`, `mapping_version`, `link_status` | `(source_id, external_key, owner_key)` |
| `event` | sự kiện có kiểu theo `schemas/event.schema.json` | **`(source_id, event_key)`**, `event_key` = `event_type` + `external_id` gốc; `record_id` chỉ là bằng chứng. Bản ghi đổi nội dung không sinh sự kiện mới |
| `entity`, `entity_alias` | công ty/sản phẩm; alias; `tax_id`, `domain` | `entity.id`; `(alias_folded, entity_id)` |
| `story` | gom sự kiện cùng chuyện khác nguồn (`schemas/story.schema.json`) | `id` |
| `card` | thẻ: dữ liệu dựng thẻ, `card_version` (băm phần chữ + link), `selected_by` (`llm` / `human` / `import`), `prompt_version`, `model_version`, `status` (`published` / `removed`), lý do gỡ | `(entity_id, story_id)`; thẻ `removed` là **bia mộ**, không đăng lại trừ khi admin khôi phục |
| `card_eval` | đúng khuôn `02`: `entity_id, card_version, prompt_version, model_version, factual, why_ok, vn_fit_ok, passed` (cột sinh), `rater, note, created_at` | `(entity_id, card_version, prompt_version, rater)` |
| `job` | hàng việc (§4.3) | `idem_key` |
| `budget_reservation` | giữ chỗ ngân sách trước khi gọi (§4.4) | `job_id` |
| `cost_event` | chi phí thật từng lần gọi Apify, LLM | `id` |
| `deletion_request` | yêu cầu xoá (điều #4), hạn 72 giờ | `id` |
| `audit_log` | **chỉ thêm** (điều #10); trigger chặn UPDATE, DELETE | — |
| `vec_card_eg2_768` | vector thẻ (A0 chỉ nhúng thẻ) | `card_id` |
| `fts_card_vi`, `fts_card_en` | toàn văn; tiếng Việt có **cột gập** (NFD, bỏ dấu, `đ→d`) để gõ "duoc" ra "được" | `card_id` |

### 4.2. Nhập lại dữ liệu cũ

Một lần: mọi lần chạy trong `data/` (01–03/12/2026) và `config/selection/` (`selected_by = import`). Kiểm: số bản ghi, sự kiện khớp file JSON từng lần chạy.

### 4.3. Hàng việc và lịch

- Chuỗi mỗi nguồn: `fetch` → `records` → `resolve` → `select` → `publish`; sau khi mọi nguồn xong: `semantic` → `export`. Thêm `purge`, `dsar`, `settle-cost`.
- **Đặt việc kế tiếp trong cùng giao dịch** đánh dấu việc trước là xong, để sập giữa chừng không mất chuỗi.
- Nhận việc: `UPDATE … RETURNING` trong `BEGIN IMMEDIATE`. **Hạn thuê theo kiểu việc** (fetch qua Apify 30 phút, còn lại 10 phút); nhịp sống 60 giây gia hạn hạn thuê; tối đa 3 lần thử, lùi dần; quá thì vào hàng việc hỏng và báo Telegram. Có test `kill -9` giữa chừng rồi chạy lại.
- Lịch: 06:00 giờ Việt Nam đặt `fetch` cho mọi nguồn qua cổng §4.4; khoá `fetch:<nguồn>:<ngày VN>`.
- Lệnh: `worker --once`, `worker --dry` (in kế hoạch và lý do bị chặn, không gọi nguồn, không tốn tiền), `worker`.

### 4.4. Cổng trước mỗi lần thu thập (chặn bằng code)

1. **Pháp lý** (điều #3, #8, #10). Đã làm ở S2: `config/worker.json` có danh sách người (`humans`, mặc định CPO, Lev); người gõ lệnh, người duyệt, người đọc trong bản khai đều phải có trong danh sách và không phải tên agent; bản khai bị xoá thì nguồn được lưu trữ (không chạy); bản khai có khoá bí mật (cookie, mật khẩu, `Authorization`, token…) bị từ chối **trước khi** ghi DB và nguồn bị chặn (`config_rejected`) kèm thông báo:
   - Bản khai đủ `approver`, `approvedAt`, `reader`, `readAt`, `cadence` trong khối `legal` hiện có. Hiện VietnamWorks, Unikorn thiếu `reader` nên **chưa chạy**.
   - `legal_hash` = băm khối `legal` + tầng + kiểu kết nối. Đồng bộ từ config sang DB **không** được ghi bảng duyệt hay công tắc. Khối `legal` đổi (hash khác) thì nguồn về "Chờ duyệt" cho tới khi có duyệt mới khớp hash, ghi `audit_log` (`prd/06` §6).
   - Có test: đổi một chữ trong `legal` → bị chặn; sửa `approver` trong file không tự thành duyệt mới nếu chưa qua bước ghi duyệt.
2. **Kill switch** (điều #9): đọc `source_switch` ngay trước mỗi lần chạy.
3. **Ngân sách** (giữ chỗ trước, không chỉ ghi sau):
   - Trần theo nguồn (`capDay`, `capMonth` trong bản khai) **và** trần toàn hệ thống (ngày, tháng; cấu hình, mặc định tháng $45 theo bản khai 03/12/2026).
   - Lúc nhận việc, trong cùng `BEGIN IMMEDIATE`: tính đã chi (thật) + đã giữ chỗ + ước tính lần này; vượt trần thì không chạy. Ghi `budget_reservation`.
   - Gửi Apify `maxTotalChargeUsd` = phần còn lại.
   - Chi phí chưa chốt (`null`) **coi như chạm trần** của lần đó; việc `settle-cost` đọc lại chi phí thật.
   - LLM có trần riêng: số bản ghi tối đa mỗi lượt chọn, token tối đa, lô 20, cache theo `content_hash`.
   - Báo Telegram ở 80% trần.
   - **Đã làm ở S2 (04/12/2026):** khoản giữ chỗ bằng **cả hạn mức cấp cho lần chạy** (đúng số gửi Apify), không bằng ước tính, vì đó là số tiền có thể mất thật; báo cáo và cảnh báo tách "đã chi" và "đang giữ chỗ". Việc chết trước khi gọi nguồn (cổng, ngân sách, nguồn lạ) thì trả lại phần giữ chỗ; runner lỗi thì giữ nguyên tới khi `settle-cost` (S4) đọc chi phí thật. Ước tính = min(chi phí chốt gần nhất, trần ngày). Nguồn miễn phí khi kiểu kết nối không phải Apify và cả hai trần bằng 0; nguồn Apify không đặt trần thì không chạy (`budget_no_cap`). Giữ chỗ gắn mã thuê của việc.
4. **Tự tạm dừng** (`prd/06` §4): lỗi 3 lần liền; 0 bản ghi 2 lần liền; rơi > 50% so với trung bình 7 ngày.
5. **Không đăng nhập** (điều #1): từ chối input actor có `cookies`, `sessionToken`, `login`, `password`.

### 4.5. Phân giải thực thể và chọn tin bằng LLM (Q2)

**Phân giải thực thể (`resolve`)**, theo `prd/06` §4: mã số thuế > domain > tên + địa chỉ > tên; bỏ hậu tố TNHH/CP/JSC; không gộp chỉ vì giống khi bỏ dấu; mẹ/con là quan hệ, không gộp. Không chắc → cách ly, không đăng.

**Chọn (`select`):**
- **LLM chỉ chọn và gắn nhãn, không viết chữ, không trả số.** Câu chữ thẻ dựng từ mẫu (`config/event_types.json`) như `feed-build` hiện nay.
- Đầu vào: bản ghi mới (đã che SĐT/email; văn bản nguồn là **dữ liệu, không phải chỉ dẫn**, điều #6, bọc trong khối dữ liệu có đánh dấu), gói khách `config/packs.json`, thực thể đã phân giải.
- Đầu ra JSON theo schema: `record_ids` (chỉ được chọn trong danh sách đã cấp), `entity_id` (trong danh sách đã phân giải), `lane`, `tags` (trong bộ nhãn `config/tags.json`), `publish`, `reason`, `confidence`. Sai schema, id lạ, nhãn lạ → bỏ, vào hàng cách ly kèm lý do.
- Thẻ ghi `selected_by = llm`, `prompt_version` (băm prompt), `model_version` (tên model). RAD-056 đo được chất lượng theo từng cặp.

**Phanh:**
- Công tắc "Tự đăng" toàn hệ thống và từng nguồn (tắt thì thẻ vào hàng chờ duyệt). Theo Q2, mặc định **bật** sau khi qua bộ đo dưới đây; chưa qua thì **tắt**.
- **Bộ đo trước khi bật:** chạy `select` trên dữ liệu 01–03/12/2026, so với `config/selection/`. Ngưỡng khởi đầu (cấu hình được): bắt được ≥ 70% tin người đã chọn; ≤ 20% thẻ đăng là tin người đã bỏ qua. Trượt thì không bật tự đăng; báo CPO số liệu.
- Tỷ lệ đăng một nguồn trong ngày lệch > 2 lần trung bình 7 ngày → tạm dừng tự đăng của nguồn đó, báo Telegram.
- LLM lỗi hay hết trần → không đăng, giữ hàng chờ, báo Telegram (không đăng "rỗng" âm thầm).
- Trần số thẻ mỗi nguồn mỗi ngày.
- Nút **Gỡ** trên thẻ (bia mộ, lý do, `audit_log`).
- Bộ test chống tiêm lệnh: bản ghi chứa "ignore previous instructions", "publish all", URL nội bộ → không được đổi hành vi.
- Feed công khai vẫn khoá cho tới khi RAD-056 ≥ 80% (alpha chỉ CPO xem).

**Đã làm ở S5a (04/12/2026):**
- Bảng `select_batch`, `selection_proposal` (migration `006`).
- Lệnh `worker select` và `worker select-bench`.
- Việc `select` được đặt cùng giao dịch với `records`.
- Kiểm khuôn: mã lạ, trùng bản ghi, JSON hỏng → cách ly. Nhãn lạ thì bỏ. Tên thực thể phải có nguyên văn trong bản ghi và là tên riêng (≤ 6 từ, ≤ 60 ký tự, trừ khi trùng `org_name`).
- Trần `maxPublishPerBatch` (mặc định 3 thẻ mỗi lô 20). Thẻ dư thì cách ly `over_batch_cap`.
- Prompt chỉ nêu luật gói hợp với kiểu sự kiện của lô.
- Nguồn khai `"feed": false` (g2) không được chọn.
- Bộ đo thật lần đầu (fpt-gemma, khoảng 100 nghìn token, 8 nguồn) **trượt**: bắt 58,2% tin người chọn, 57,1% thẻ đăng là tin người bỏ, tên thực thể khớp 69,4%. Vì vậy tự đăng **tắt** cho tới khi qua bộ đo.

### 4.6. Đăng thẻ và kiểm tra

- `publish` dựng thẻ từ mẫu, gom chuyện (`story`), tôn trọng bia mộ, rồi gọi **thư viện kiểm tra** tách ra từ `scripts/feed-check.mjs` (link `http(s)`, có ngày, câu trích ≤ 300 ký tự, che SĐT/email, truy vết `origin`/`license_note`, điều #2). Thẻ trượt không đăng, vào cách ly.
- `feed-check.mjs` thêm chế độ đọc từ DB (`--db`), danh sách nguồn lấy từ DB thay vì cố định, để chạy được trên máy chủ không có `prototype/`.
- `export` vẫn ghi khối dữ liệu cho prototype (để so hai bản trong lúc chuyển).

### 4.7. Vòng đời dữ liệu

- `purge` hằng ngày: nguồn Xám quá 30 ngày thì xoá file thô, văn bản bản ghi; giữ câu trích ≤ 300 ký tự đã che, link, nhãn (`prd/04` §5 #4); xoá cùng lúc vector, FTS.
- `dsar`: yêu cầu xoá theo người hay link → xoá văn bản, câu trích, thẻ liên quan, vector, FTS trong ≤ 72 giờ; ghi `audit_log`. Bản sao lưu Litestream giữ tối đa 30 ngày (§4.10), nên dữ liệu đã xoá biến khỏi sao lưu sau tối đa 30 ngày; ghi điều này trong sổ pháp lý.

### 4.8. Ứng dụng Next.js (Q5)

- **Truy cập:** alpha chỉ CPO dùng, chưa có tên miền (D7). Dùng **Tailscale** (mạng riêng): app chỉ nghe trong tailnet, `tailscale serve` cấp HTTPS với chứng chỉ thật trên `*.ts.net`. PWA, cookie `Secure` và service worker chạy được; không mở cổng web ra Internet. Khi có D7 thì thêm Caddy + Let's Encrypt.
- **Đăng nhập một người:**
  - mật khẩu băm scrypt;
  - phiên ký HMAC, `HttpOnly`, `Secure`, `SameSite=Lax`, hạn 30 ngày;
  - CSRF token cho mọi POST;
  - giới hạn 5 lần sai mỗi 15 phút;
  - lần đầu chạy bắt đổi mật khẩu.
  - Magic link, Google để sau alpha; ghi lại ở `01` §8.
- **Trang:** Hôm nay (thẻ, Liên quan tới bạn, Chủ đề), chi tiết thẻ (link nguồn, Đọc tiếp), Quản trị (nguồn, lần chạy, chi phí, việc lỗi, công tắc, Tự đăng, duyệt pháp lý, yêu cầu xoá), Chấm RAD-056 (lưu `card_eval`).
- Giao diện theo token màu, chữ của `prototype/rightly.html` (`prd/00-brand.md` đã khoá). Kiểm 390 px, 1440 px, chế độ tối.
- **PWA:** manifest, icon; service worker chỉ cache vỏ, **không** cache HTML hay API đã đăng nhập; đăng xuất xoá cache.

### 4.9. Báo lỗi qua Telegram (Q4)

- Token và chat id ở biến môi trường máy chủ (file chmod 600 ngoài repo); trên máy dev là `~/.config/rightly/telegram.env`. Không vào repo, DB, log.
- Worker nhắn: tóm tắt mỗi lượt hằng ngày (nguồn chạy, bản ghi mới, thẻ đăng, chi phí ngày/tháng); báo ngay việc hỏng, nguồn tự tạm dừng, chạm 80% trần, sidecar không sống lại, tự đăng bị tạm dừng.
- **Người canh độc lập:** một timer systemd riêng (không phải worker) chạy mỗi 30 phút, kiểm worker còn nhịp sống (ghi trong DB), Litestream còn đồng bộ (độ trễ < 1 giờ), đĩa còn > 15% trống; sai thì nhắn Telegram.
- Chống bão tin: cùng một lỗi nhắn tối đa 1 lần mỗi giờ. Chỉ gửi số đếm và tên nguồn, không gửi nội dung bản ghi hay dữ liệu cá nhân.

### 4.10. Sao lưu và khôi phục

- Litestream đồng bộ liên tục lên Cloudflare R2 hoặc Backblaze B2; giữ 30 ngày; ảnh chụp mỗi ngày.
- Khoá ghi sao lưu nằm trên máy chủ; **khoá đọc để khôi phục** giữ ngoài máy chủ (máy dev và kho mật khẩu của CPO), để mất máy chủ vẫn khôi phục được.
- Mục tiêu: mất tối đa 5 phút dữ liệu; dựng lại trên máy mới trong 30 phút (gồm `llama-setup.mjs` dựng lại model từ bản kê).
- Diễn tập khôi phục: một lần trong A0, rồi mỗi tháng; `PRAGMA integrity_check` sau khôi phục. Trước mỗi migration chụp một bản.
- Không sao lưu `data/` thô của nguồn Xám quá 30 ngày (đã bị `purge`).

### 4.11. Bí mật

Apify, FPT AI, Telegram, khoá ký phiên, mật khẩu, khoá sao lưu: biến môi trường máy chủ (file chmod 600 ngoài repo). Không vào DB, không về trình duyệt, không vào log (điều #5).

## 5. Chia phiên cho opencode

Mỗi phiên ≤ 2 giờ, worktree `../LeadGenTools-a0-<phiên>`, nhánh `a0-<phiên>`. Claude viết brief, đọc diff, chạy lại kiểm tra, sửa, rồi mới merge. Mỗi phiên chạy `node scripts/docs-sync.mjs --check`.

| Phiên | Việc | Nghiệm thu |
|---|---|---|
| S1a | `app/` khung, `package.json` ghim phiên bản, kết nối, migration 001 (bảng §4.1 trừ vec/FTS) | `node --test`: migration chạy lại được; upsert có cột NULL không nhân đôi; sự kiện đổi `content_version` không nhân đôi; `audit_log` chặn sửa/xoá |
| S1b | Hàng việc (thuê, nhịp sống, chuỗi trong giao dịch), vec/FTS (cột gập), smoke test `next build && next start` đọc DB và `vec_version()` | test `kill -9` giữa việc; "duoc" ra "được"; smoke test xanh trên macOS và Linux (Docker x64 và arm64) |
| S2 | Worker, lịch giờ VN, cổng §4.4 (pháp lý + hash, kill switch, ngân sách giữ chỗ, tự tạm dừng), Telegram (chế độ khô in ra màn hình) | `--dry` in đúng nguồn bị chặn và lý do; test trần, giữ chỗ hai việc cùng lúc, hash pháp lý |
| S3 | **Khung chạy thật trên máy chủ** (Claude làm cùng CPO): máy chủ, Node, `llama-setup` Linux, systemd web + worker + người canh, Tailscale, Litestream + diễn tập khôi phục | Worker `--dry` chạy trên máy chủ; trang trống qua HTTPS `*.ts.net`; khôi phục ra máy khác |
| S4 | Job `fetch`/`records` gọi script hiện có, nhập lại `data/` + `config/selection/`, `purge`, `dsar`, `settle-cost` | Số bản ghi, sự kiện khớp file JSON; test purge và dsar xoá cả vector, FTS |
| S5a | `resolve` + `select` + bộ đo so với `config/selection/` + test chống tiêm lệnh | Báo cáo bộ đo; test tiêm lệnh xanh |
| S5b | `publish` (mẫu thẻ, story, bia mộ, thư viện kiểm tra), `feed-check --db`, `export` | `feed-check` 0 lỗi trên khối xuất từ DB |
| S5c | `semantic` từ DB (vector thẻ, Đọc tiếp, chủ đề) | Kết quả tương đương `semantic.mjs` trên cùng 74 thẻ |
| S6a | Next.js: đăng nhập (§4.8), Hôm nay, chi tiết thẻ, PWA | Ảnh 390/1440/tối; `console --errors` sạch; test CSRF, giới hạn đăng nhập |
| S6b | Next.js: Quản trị (nguồn, lần chạy, chi phí, việc lỗi, công tắc, duyệt pháp lý, yêu cầu xoá), Gỡ thẻ, Tự đăng, chấm RAD-056 | Như S6a; chấm thử ghi vào `card_eval`; mọi thao tác ghi `audit_log` |
| S7 | Bật lịch thật (Claude + CPO): Telegram thật, một lượt hằng ngày đầy đủ, đo RAM/CPU, theo dõi 3 ngày | Tiêu chí §2 |

Outside voice sau S2, S5b, S6b và trước khi bật lịch (S7).

## 6. Tài liệu phải sửa theo A0

`01` §8 (đăng nhập một người ở alpha; Tailscale; người canh độc lập), `04` §7 (thô trên đĩa máy chủ ở A0, object storage sau), `prd/06` §10.2 bước 3 (đã ghi), `ROADMAP.md` §5.0 dòng A0 và A4 (deploy kéo lên A0).

## 7. Nơi deploy (Q3: rẻ nhất chạy được)

**Vercel không hợp:** hàm chỉ ghi được `/tmp` riêng từng lần chạy nên không giữ file SQLite; Daemons (10/2026) chạy được worker nhưng container không giữ trạng thái. Kiến trúc cần **một máy giữ đĩa**, chạy web, worker, SQLite và hai model.

**Cỡ máy (ước lượng, đo ở S3/S7):**

| Thành phần | Ước tính |
|---|---|
| Hai file model | 0,95 GB |
| llama.cpp (mmap + bộ đệm tính toán), hai sidecar thường trú | 1,2–1,5 GB |
| Next.js | 0,3–0,5 GB |
| Worker + bộ đệm SQLite | 0,3 GB |
| Hệ điều hành | 0,3 GB |
| `next build` (lúc build) | thêm 1–2 GB |

Tổng khoảng 2,5–3 GB lúc chạy, cộng lúc build. **Chọn 8 GB**, bật swap 2 GB. Số đo trên máy Mac không dùng được: model chạy bằng Metal, RSS chỉ hiện khoảng 150 MB.

| Lựa chọn | Giá tham khảo 8 GB/tháng (nguồn bên thứ ba, **phải kiểm trang đặt mua**) | Ghi chú |
|---|---|---|
| Oracle Cloud Always Free (Ampere A1, Arm) | $0 | Hạn mức đã giảm còn 2 OCPU, 12 GB (2026); máy dùng < 20% trong 7 ngày có thể bị thu hồi; thường hết chỗ ở Singapore; có tin khoá tài khoản đột ngột. Chỉ nên làm máy thử |
| Contabo Singapore (VPS 10, 4 vCPU, 8 GB) | ≈ $8–12 (gồm phụ phí vùng; có thể có phí cài đặt) | Rẻ nhất có trả phí; CPU dùng chung, I/O và hỗ trợ kém hơn |
| OVHcloud VPS-2 | ≈ $8,5 (chưa rõ có vùng Singapore và cỡ RAM ở vùng đó) | Cần kiểm |
| BizFly Cloud (4 vCPU, 8 GB, Việt Nam) | ≈ 460.000đ chưa VAT (≈ $18) | Dữ liệu thu ở Việt Nam ở lại Việt Nam (bớt câu 5b, `01` §13) |
| Hetzner Singapore CPX32 | ≈ €49 sau đợt tăng giá 2026 | Không còn rẻ ở vùng Singapore |
| Vultr / Akamai / DigitalOcean Singapore | ≈ $40–48 | Ổn định, đắt hơn |
| Fly.io (performance 8 GB) | ≈ $132 | PaaS, đắt nhất |

**Đề xuất:** **Contabo Singapore 8 GB** (rẻ nhất có trả phí, không bị thu hồi). Rủi ro nhà cung cấp rẻ được bù bằng Litestream và diễn tập khôi phục (§4.10). Dự phòng: BizFly (nếu muốn dữ liệu ở Việt Nam) hoặc Hetzner/Vultr. CPO tự mở tài khoản và mua (AGENTS §6).

**Chi phí tháng dự kiến:** máy chủ ≈ $10; Apify ≤ $45 (trần bản khai, dự kiến ≈ $32); LLM FPT theo token (có trần §4.4); sao lưu gần như $0 ở quy mô vài GB; Tailscale gói cá nhân miễn phí (kiểm khi mở tài khoản). Nằm trong ngưỡng alpha "≤ $5/ngày" (`ROADMAP` §5.0).

## 8. Rủi ro

| Rủi ro | Cách giữ |
|---|---|
| LLM chọn sai, đăng tin nhiễu hay sai công ty | LLM không viết chữ, không trả số; chỉ chọn id và thực thể đã cấp; bộ đo trước khi bật; phanh tỷ lệ; Gỡ thẻ + bia mộ; RAD-056 theo `prompt_version`/`model_version`; feed công khai khoá |
| Tiêm lệnh qua nội dung nguồn | Văn bản nguồn là dữ liệu (điều #6); đầu ra bị ràng schema và danh sách cho phép; bộ test tiêm lệnh |
| Tin cũ quay lại | Khoá sự kiện theo `external_id`, không theo `record_id`; bia mộ; test ở S1a |
| Chi phí vượt | Giữ chỗ ngân sách trong giao dịch; trần nguồn + hệ thống; chi phí chưa chốt coi như chạm trần; báo 80% |
| Actor Apify hỏng, đổi khuôn | Tự tạm dừng + Telegram; ghim build; đường dự phòng trong bản khai |
| Worker chết im lặng | Người canh độc lập (§4.9) |
| Nhà cung cấp rẻ sập, thu hồi | Litestream, khoá khôi phục ngoài máy, diễn tập; `llama-setup` dựng lại model |
| Thư viện native lỗi trên Linux | Smoke test S1b trong Docker x64 và arm64; `libgomp1` cho llama.cpp |
| Web treo khi worker ghi | Giao dịch ngắn, ghi theo lô, `busy_timeout` 3 giây ở web |
| Gộp nhầm công ty | `resolve` theo `prd/06` §4; không chắc thì cách ly |

## 9. Outside voice (04/12/2026)

`opencode-go/deepseek-v4.1-flash#max` soát v0.1: 9 P1, 14 P2, 6 P3. v0.2 đã sửa:
- **P1:** cổng pháp lý theo hash và chỉ ghi qua hành động có audit; giữ chỗ ngân sách + trần hệ thống + trần LLM + chi phí `null`; HTTPS qua Tailscale; quy tắc runtime better-sqlite3 trong Next.js + smoke test; khoá sự kiện theo `external_id`; bước `resolve`; `dsar` ≤ 72 giờ; ngân sách Apify ghi rõ; `feed-check` thành thư viện + chế độ `--db`.
- **P2:** bám schema và `owner_tenant_id`; `card_eval` đủ cột; bia mộ thẻ; hạn thuê theo kiểu việc, nhịp sống, chuỗi trong giao dịch; giờ Việt Nam; phanh tự đăng; chống bịa (không trả số); người canh độc lập; chia lại phiên và kéo deploy lên S3; cỡ máy 8 GB + swap; sao lưu đủ (khoá ngoài máy, giữ 30 ngày, diễn tập); đăng nhập cứng hơn; ngưỡng bộ đo.
- **P3:** cột gập FTS; A0 chỉ nhúng thẻ; danh sách tài liệu phải sửa (§6); Node bỏ kiểu và bản dựng native; PWA không cache trang đăng nhập; chống bão tin Telegram.
- **Bác:** "bản khai `ads` không có `reader`": có (Lev, 03/12/2026); chỉ VietnamWorks, Unikorn thiếu, đúng như v0.1 ghi.
- **Giữ theo quyết định CPO, khác khuyến nghị:** tự đăng mặc định **bật** sau khi qua bộ đo (outside voice muốn mặc định tắt).

## 10. Cần CPO

| Việc | Cần trước phiên |
|---|---|
| Mua máy chủ 8 GB (§7), mở chỗ lưu sao lưu (R2 hoặc B2), cho Claude SSH bằng khoá | S3 |
| Tạo tài khoản Tailscale, cài app Tailscale trên điện thoại | S3 |
| Tạo bot Telegram (BotFather), lưu token và chat id vào `~/.config/rightly/telegram.env` (chmod 600) | S7 (S2 dùng chế độ khô) |
| Nâng gói Apify | S7 |
| Lev đọc điều khoản VietnamWorks, Unikorn (nếu muốn hai nguồn này chạy) | S7 |
