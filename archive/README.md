# Archive — tài liệu đã lưu trữ

Thư mục này giữ các tài liệu **đã hết hiệu lực** nhưng còn giá trị lịch sử: dấu vết quyết định, nguồn kiểm chứng, bản gốc.

> ⚠️ **Không dùng tài liệu trong thư mục này làm căn cứ ra quyết định.**
> Từ **Đợt 2 (29/11/2026)**, thư mục này **không còn tài liệu nào có hiệu lực** — bản Pipeline đã được nâng lên [`../prd/03-pipeline.md`](../prd/03-pipeline.md).

---

## Tài liệu có hiệu lực hiện tại

| Tài liệu | Nội dung |
|---|---|
| [`../PRD.md`](../PRD.md) | **PRD** (hub): brand tóm tắt, định vị, ba tầng + nền tảng, hợp đồng giữa tầng, chỉ số |
| [`../ROADMAP.md`](../ROADMAP.md) | **Roadmap**: giai đoạn, cổng, sổ trạng thái 129 yêu cầu, quyết định chờ |
| [`../KIEN-TRUC.md`](../KIEN-TRUC.md) | **Kiến trúc** (hub): 4 lớp, xương sống dữ liệu, luật chung, chi phí |
| [`../prd/00-brand.md`](../prd/00-brand.md) | Brand & Product Foundation (đã khoá) |
| [`../prd/01-radar.md`](../prd/01-radar.md) | PRD tầng 01 — Radar, 4.2 |
| [`../prd/02-lens.md`](../prd/02-lens.md) | PRD tầng 02 — Lens, 1.1 |
| [`../prd/03-pipeline.md`](../prd/03-pipeline.md) | PRD tầng 03 — Pipeline, 3.4 |
| [`../prd/04-nen-tang.md`](../prd/04-nen-tang.md) | PRD lớp nền tảng, 1.1 |
| [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) | Kiến trúc 01 — nền tảng, 3.2 |
| [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md) | Kiến trúc 02 — Radar, 1.2 |
| [`../kien-truc/03-phan-doan-va-hanh-dong.md`](../kien-truc/03-phan-doan-va-hanh-dong.md) | Kiến trúc 03 — phán đoán/NBA/vòng học (tầng 02–03), 3.2 |
| [`../README.md`](../README.md) | Bản đồ repo |

---

## Danh mục lưu trữ

| # | File | Là gì | Ngày | Vì sao lưu trữ | Đọc thay bằng |
|---|---|---|---|---|---|
| 01 | [`01-danh-gia-huong-di.md`](01-danh-gia-huong-di.md) | Đánh giá hướng đi ban đầu từ góc nhìn CPO: phán quyết, 5 vấn đề cấu trúc, khuyến nghị | 28/11/2026 | Định vị đã thay đổi sau đó; một số kết luận đã được rút lại | `../prd/00-brand.md` · `PRD.md` |
| 02 | [`02-huong-di-v2.md`](02-huong-di-v2.md) | Định hướng v2: xương sống 6 đối tượng, lộ trình 3 nấc, 3 quyết định | 28/11/2026 | Nội dung đã phân bổ vào PRD và kiến trúc | `PRD.md` §5, §12 · `../kien-truc/01-nen-tang.md` §2 |
| 03 | [`03-brief-canh-tranh.md`](03-brief-canh-tranh.md) | Brief cạnh tranh & thực trạng truy cập nền tảng, có nguồn | 28/11/2026 | Đã rút gọn vào nghiên cứu nguồn dữ liệu | `../research/R07-oss-va-du-lieu.md` §5 |
| 04 | [`04-prd-v1-nguyen-ban.pdf`](04-prd-v1-nguyen-ban.pdf) | PRD 1.0 nguyên bản, 16 trang | 28/11/2026 | Bản gốc — bị thay thế bởi PRD 2.0 | `PRD.md` §16 |
| 05 | [`05-prd-v2.md`](05-prd-v2.md) | PRD 2.0 — tách lớp thu thập, committed pipeline, MVP | 28/11/2026 | Bị thay thế bởi PRD 3.0 (đổi ICP, mở nguồn VN, ba tầng dữ liệu) | `PRD.md` §16 |
| 06 | [`06-kien-truc-v1.md`](06-kien-truc-v1.md) | Kiến trúc 1.0 — bản đầu tiên của xương sống và lớp thu thập | 28/11/2026 | Bị thay thế bởi Kiến trúc 2.x | `../kien-truc/01-nen-tang.md` §15 |
| 08 | [`08-kien-truc-2.2-gop.md`](08-kien-truc-2.2-gop.md) | Kiến trúc 2.2 — bản gộp: nền tảng + Pipeline trong một tài liệu | 29/11/2026 | **Đã tách** ở Đợt 3 (29/11/2026) | [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) + [`../kien-truc/03-phan-doan-va-hanh-dong.md`](../kien-truc/03-phan-doan-va-hanh-dong.md) |
| 07 | [`07-prd-v3.2.md`](07-prd-v3.2.md) | PRD 3.2 — sản phẩm **Pipeline**: hàng đợi + NBA, gói giá, cổng, phụ lục đối thủ | 29/11/2026 | **Đã nâng lên tài liệu sống** ở Đợt 2 (29/11/2026) | [`../prd/03-pipeline.md`](../prd/03-pipeline.md) |

---

## Chuỗi quyết định

```
04 PRD 1.0 (PDF)
      │
      ▼
01 Đánh giá hướng đi ──► 02 Định hướng v2
      │                        │
      └────────► 05 PRD 2.0 ◄──┘
                       │
                       ├──► PRD 4.1 (Radar)                        [gốc]
                       │
                       └──► 07 PRD 3.2 ──► PRD-PIPELINE (GĐ3)       [gốc]
                       │
                       └──► 06 Kiến trúc 1.0 ──► (2.2 gộp) ──► NEN-TANG 3.0   [gốc]
                                                          └──► PIPELINE 3.0    [gốc]
                                             └──► KIEN-TRUC-RADAR 1.1     [gốc]

BRAND-FOUNDATION 1.0 (chốt 29/11/2026) ──► áp cho toàn bộ sản phẩm      [gốc]
```

---

## Có được xoá thư mục này không?

**Được**, vì repo đã có git (baseline commit `be9ef83`, 29/11/2026) — xoá vẫn khôi phục được từ lịch sử.

Nhưng **không nên xoá ngay**, vì hai lý do:

1. `07-prd-v3.2.md` là bản gốc của `../prd/03-pipeline.md` — giữ để đối chiếu những gì đã đổi trong hai vòng review 3.1/3.2.
2. `01`–`03` là dấu vết của các quyết định định vị (vì sao đổi ICP, vì sao bỏ extension, vì sao chọn một provider). Khi có người mới hỏi "vì sao lại làm thế", đây là câu trả lời rẻ nhất.

Khi đã tách xong PRD Pipeline và team đã quen bộ tài liệu mới, xoá cả thư mục là hợp lý.
