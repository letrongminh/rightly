# KIẾN TRÚC — RIGHTLY

**Phiên bản:** 4.2 · **Ngày:** 03/12/2026 (stack lưu trữ: SQLite thay Postgres, [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) §8.2) · **Trạng thái:** ✅ Có hiệu lực
**Đây là gì:** hub kiến trúc. Nó chốt **xương sống dữ liệu, luật chung và ranh giới giữa các phần**, rồi dẫn tới ba tài liệu chi tiết trong [`kien-truc/`](kien-truc/).
**Không chứa:** yêu cầu sản phẩm (→ [`PRD.md`](PRD.md)), giai đoạn và trạng thái (→ [`ROADMAP.md`](ROADMAP.md)).

## Cách đọc theo vai

| Vai | Thứ tự |
|---|---|
| Kỹ thuật mới vào | tài liệu này §1–§4 → [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) → phần tầng liên quan |
| Làm tầng 01 | [`kien-truc/02-radar.md`](kien-truc/02-radar.md) + [`prd/01-radar.md`](prd/01-radar.md) |
| Làm tầng 02–03 | [`kien-truc/03-phan-doan-va-hanh-dong.md`](kien-truc/03-phan-doan-va-hanh-dong.md) + [`prd/02-lens.md`](prd/02-lens.md) + [`prd/03-pipeline.md`](prd/03-pipeline.md) |
| Vận hành / chi phí | §5 tài liệu này + [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) §7 |
| Thêm nguồn, đổi nhà cung cấp, sửa feed (đề xuất, chờ duyệt) | [`kien-truc/04-du-lieu-da-nguon.md`](kien-truc/04-du-lieu-da-nguon.md) + [`prd/07-feed-va-goi-su-dung.md`](prd/07-feed-va-goi-su-dung.md) + [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md) |
| Thi công lát A0 (DB, worker, chọn tin bằng LLM; S1–S5a đã làm, phần còn lại thay bằng lát B) | [`kien-truc/05-lat-a0.md`](kien-truc/05-lat-a0.md) |
| Thi công lát B (bản tin công khai cho chuyên gia, tự đăng, đo mốc 25/12/2026) | [`kien-truc/06-lat-b-ban-tin.md`](kien-truc/06-lat-b-ban-tin.md) |
| Dây chuyền nội dung (template, LLM viết, bộ kiểm tự động, câu nối cá nhân) và thiết kế bản tin | [`kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md`](kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md) |

---

## 1. Kiến trúc tổng thể

Bốn lớp, một chiều phụ thuộc — lớp trên không bao giờ bị lớp dưới import ngược:

```
┌──────────────────────────────────────────────────────────────┐
│ 04  SẢN PHẨM                                                  │
│     Radar (feed, digest, SEO) · Lens (hàng đợi đã chấm)        │
│     Pipeline (NBA, soạn lời, outcome)                          │
├──────────────────────────────────────────────────────────────┤
│ 03  PHÁN ĐOÁN VÀ HỌC                                          │
│     chấm điểm · reason · confidence · hạn dùng · vòng học      │
├──────────────────────────────────────────────────────────────┤
│ 02  CORPUS DÙNG CHUNG                                         │
│     signal · thread · source · source_config                   │
│     read model Radar: entity · occurrence · card               │
├──────────────────────────────────────────────────────────────┤
│ 01  THU THẬP                                                  │
│     adapter → provider → dedupe → phân tầng dữ liệu            │
└──────────────────────────────────────────────────────────────┘
```

**Nguyên tắc:** thu thập **dùng chung**, phán đoán **riêng theo tenant**. Một người đọc thứ hai không làm tăng chi phí thu thập.

---

## 2. Xương sống dữ liệu

Hợp đồng dữ liệu tối thiểu dùng chung cho cả ba tầng. Schema đầy đủ: [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) §2.

| Khái niệm | Là gì | Vì sao nó là xương sống |
|---|---|---|
| **signal** | một đơn vị nội dung thô dùng chung: bài, bình luận, tin, tin tuyển dụng | đầu vào chung của cả ba tầng; Lens/Pipeline đọc trực tiếp |
| **entity** | thực thể: một sản phẩm, công ty, chủ đề (read model của Radar) | gộp lịch sử theo thực thể; chủ đề nỗi đau là view tổng hợp trên nhiều `signal` |
| **occurrence** | một lần thực thể xuất hiện, gắn ngày + nguồn | tách "thực thể" khỏi "lần xuất hiện" để không spam và để xếp hạng theo độ mới |
| **thread** | cây hội thoại (bài + bình luận) | nơi nhu cầu thật nằm |
| **source / source_config** | nguồn và cấu hình nguồn | bật/tắt, tầng dữ liệu, chi phí, kill switch |
| **person / organization** | đối tượng được hiểu | do Lens sở hữu, không thuộc corpus dùng chung |
| **decision · action · outcome** | quyết định, hành động, kết quả | bảng riêng tenant, do Pipeline sở hữu |

**Luật bất biến:** mọi bản ghi có `captured_at` (lúc thu thập) và `verified_at` (lúc kiểm lại). Không có hai trường này thì không được hiển thị cho người dùng như dữ liệu hiện tại.

---

## 3. Luật chung (áp cho mọi phần)

1. **Ba tầng dữ liệu, ranh giới cứng.** 🟢 Xanh dùng tự do · 🟠 Xám dùng có rào chắn · 🔴 Đỏ không bao giờ. Chi tiết: [`prd/04-nen-tang.md`](prd/04-nen-tang.md) §3, §5.
2. **Quyền dùng cho AI training là thuộc tính của nguồn**, không suy ra từ tầng dữ liệu. Cột `ai_training_allowed` mặc định `false`; hai đường `inference_only` / `training_allowed`.
3. **Kill switch từng nguồn**, có hiệu lực ≤ 1 giờ. Sản phẩm phải chạy được khi tắt mọi nguồn 🟠.
4. **Trần kép: USD và số bản ghi.** Trần USD không bảo vệ được khi giá là per-record.
5. **Idempotency bắt buộc.** Chạy lại không tạo bản trùng; UNIQUE theo `(source_id, external_id)` và `content_hash`.
6. **Tenant cách ly.** Dữ liệu tenant không bao giờ vào corpus dùng chung; prior chỉ đi lên dạng gộp, ẩn danh, opt-in.
7. **Người dùng luôn là người bấm gửi.** Hệ thống không tự đăng, không tự nhắn, không dùng thông tin đăng nhập của khách.
8. **Không lưu email/SĐT cá nhân** — che PII trong nội dung, không tìm thêm.

---

## 4. Luồng chính

```
nguồn ─► adapter ─► provider ─► dedupe ─► occurrence ─┐
                                                      ├─► RADAR: feed / digest / SEO
                                                      │
                                          ┌───────────┴──────────┐
                                          ▼                      ▼
                                       LENS                   (corpus)
                                  person / org
                                  score · reason
                                  confidence · expires_at
                                          │
                                          ▼
                                       PIPELINE
                                  hàng đợi → NBA → soạn lời
                                          │  (người dùng bấm gửi)
                                          ▼
                                      outcome 4 nấc
                                          │
                                          └──► trọng số học (prior × delta tenant)
                                                    │
                                                    └──► Lens (xếp hạng lại)
```

**Điểm nghẽn đã biết:** phán đoán chạy lại khi có tín hiệu mới; hàng đợi có hạn dùng (72 giờ / 7 ngày / 30 ngày theo độ nóng); chi phí phụ thuộc nguồn 🟠.

### 4.1. Đường thu thập của prototype (01/12/2026)

Đây là **đường prototype**, không phải kiến trúc đích. Một nguồn mới đi qua ba bước:

1. **Khai nguồn** ở trang quản trị `#qt` theo [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md): bản khai (cách lấy, lịch, khoá chống trùng, tầng pháp lý, trần chi phí), trạng thái, nhật ký. Chưa có người duyệt pháp lý thì chỉ được chạy thử, không chạy theo lịch.
2. **Chạy thử một lần:** script `scripts/<nguồn>-fetch.mjs` ghi bản chuẩn + nhật ký chạy. Nguồn đi qua Apify thì script ghim **actor và build**, đặt **trần USD mỗi lần chạy**, rồi **xoá dataset** trên Apify; Báo Đấu thầu và VietnamWorks gọi thẳng trang hoặc API công khai, không qua bên trung gian (`provider_cleanup`, [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) §5.5).
3. **Nhập theo sự kiện** ([`kien-truc/04-du-lieu-da-nguon.md`](kien-truc/04-du-lieu-da-nguon.md) §10): `scripts/records.mjs <nguồn>` đổi lần chạy thành bản ghi nguồn và sự kiện có kiểu theo ánh xạ trong `config/sources/<nguồn>.json`; người chỉ **chọn** bản ghi, gắn nhãn thực thể và viết thư mời trong `config/selection/<nguồn>.json`; `scripts/feed-build.mjs` lắp thẻ từ mẫu của kiểu sự kiện, "Liên quan" từ luật của gói, hạn Cơ hội từ ngày có kiểu, rồi ghi khối `RIGHTLY_EXT` và `RIGHTLY_REG`; `scripts/feed-check.mjs` kiểm lại. Bản khai trong quản trị sinh từ cùng khối. Nguồn X đi cùng luồng này (kiểu sự kiện `social_post`).

Bản thô ở `data/<nguồn>/` (đã gitignore); token Apify lấy từ biến môi trường `APIFY_TOKEN` hoặc `~/.config/rightly/apify.env`, không vào repo. Sáu nguồn đã chạy một lần ngày 01/12/2026 tốn ≈ $0,87 — xem [`prd/04-nen-tang.md`](prd/04-nen-tang.md) §4.1.

---

## 5. Triển khai và chi phí

| Hạng mục | Hiện trạng |
|---|---|
| Web app | chưa có — là khoảng cách lớn nhất (`PLT-017`) |
| Worker | `conversation-worker/` v0.4: chạy trên API giả lập, chưa gọi API thật. **Chỉ là tham chiếu** — prototype first, được viết lại toàn bộ trên stack đích (Next.js + SQLite + `sqlite-vec` + FTS5, embedding EmbeddingGemma 2 qua llama.cpp; [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) §8.2, [`kien-truc/02-radar.md`](kien-truc/02-radar.md) §15) |
| Multi-tenant | chưa có |
| Chi phí vận hành GĐ1 (Radar) | ~$5–15/ngày, chưa gồm Giả thuyết; không tăng theo số người đọc trừ Hỏi và digest ([`kien-truc/02-radar.md`](kien-truc/02-radar.md) §15.1) |
| Chi phí dữ liệu cầu (GĐ2–3) | $2,00/1.000 bình luận Facebook qua provider · TikTok rẻ hơn 2–6 lần · YouTube gần $0 |
| Trần ngân sách Pipeline beta (GĐ3, mỗi tenant) | $0,71/ngày ↔ ~350 bình luận/ngày (không đạt giả định "5.000 node/ngày" cũ) |

Nguồn: [`research/R04`](research/R04-nguon-du-lieu-va-phap-ly.md).

---

## 6. Nợ kiến trúc đã biết

| # | Nợ | Trạng thái |
|---|---|---|
| 1 | `kien-truc/03` phục vụ **cả tầng 02 và 03** (phán đoán + NBA + vòng học) trong một tài liệu | ⏳ Để ngỏ — tách khi tầng 02 thành việc thật |
| 2 | Chưa có hợp đồng API công khai (OpenAPI) cho tầng 03 | ⏳ Chưa làm |
| 3 | Chưa có sơ đồ dữ liệu tự sinh từ schema | ⏳ Chưa làm |

---

## 7. Dẫn chi tiết

| Tài liệu | Sở hữu |
|---|---|
| [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) | xương sống, schema corpus, thu thập, enrichment, chi phí, triển khai, multi-tenancy, API nền tảng, di trú |
| [`kien-truc/02-radar.md`](kien-truc/02-radar.md) | mô hình `entity`/`occurrence`/`card`, thu thập theo làn, feed, digest, SEO, API của tầng 01 |
| [`kien-truc/03-phan-doan-va-hanh-dong.md`](kien-truc/03-phan-doan-va-hanh-dong.md) | bảng riêng tenant, phán đoán, NBA, soạn lời, outcome, vòng học, API sản phẩm (tầng 02–03) |
| [`kien-truc/04-du-lieu-da-nguon.md`](kien-truc/04-du-lieu-da-nguon.md) | hợp đồng dữ liệu đa nguồn (đề xuất 0.1): 5 lớp phong bì thô → bản ghi → sự kiện → thực thể → câu chuyện, ánh xạ là dữ liệu, danh mục có phiên bản, ghi đè, chạy lại, dấu vết, cổng chất lượng |
