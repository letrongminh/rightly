# Archive — tài liệu đã lưu trữ

Thư mục này giữ các tài liệu **đã hết hiệu lực** nhưng còn giá trị lịch sử: dấu vết quyết định, nguồn kiểm chứng, bản gốc.

> ⚠️ **Không dùng tài liệu trong thư mục này làm căn cứ ra quyết định.**
> Từ **Đợt 2 (29/11/2026)**, thư mục này **không còn tài liệu nào có hiệu lực** — bản Pipeline đã được nâng lên [`../PRD-PIPELINE.md`](../PRD-PIPELINE.md).

---

## Tài liệu có hiệu lực hiện tại

| Tài liệu | Nội dung |
|---|---|
| [`../BRAND-FOUNDATION.md`](../BRAND-FOUNDATION.md) | Thương hiệu RIGHTLY — tên, tagline, vision, mission, 5 pillar, kiến trúc 3 tầng, quy tắc dùng |
| [`../PRD.md`](../PRD.md) | PRD **Radar** (GĐ1–2), phiên bản 4.1 |
| [`../PRD-LENS.md`](../PRD-LENS.md) | PRD **Lens** — tầng 02 Customer Intelligence (GĐ3), 1.0 |
| [`../PRD-PIPELINE.md`](../PRD-PIPELINE.md) | PRD **Pipeline** — tầng 03 Revenue Activation (GĐ3), 3.3 — nâng từ `07-prd-v3.2.md` |
| [`../PRD-NEN-TANG.md`](../PRD-NEN-TANG.md) | PRD **nền tảng dùng chung** (thu thập, tuân thủ, chi phí), 1.0 |
| [`../YEU-CAU.md`](../YEU-CAU.md) | Sổ yêu cầu: trạng thái của 129 yêu cầu `RAD`/`LEN`/`PIP`/`PLT` |
| [`../KIEN-TRUC-RADAR.md`](../KIEN-TRUC-RADAR.md) | Kiến trúc **Radar** (GĐ1–2), 1.1 |
| [`../KIEN-TRUC-NEN-TANG.md`](../KIEN-TRUC-NEN-TANG.md) | Kiến trúc **nền tảng** + lớp thu thập dùng chung, 3.1 |
| [`../KIEN-TRUC-PIPELINE.md`](../KIEN-TRUC-PIPELINE.md) | Kiến trúc **phán đoán + NBA + vòng học** (tầng 02 và 03), 3.1 |
| [`../README.md`](../README.md) | Bản đồ tài liệu toàn repo |

---

## Danh mục lưu trữ

| # | File | Là gì | Ngày | Vì sao lưu trữ | Đọc thay bằng |
|---|---|---|---|---|---|
| 01 | [`01-danh-gia-huong-di.md`](01-danh-gia-huong-di.md) | Đánh giá hướng đi ban đầu từ góc nhìn CPO: phán quyết, 5 vấn đề cấu trúc, khuyến nghị | 28/11/2026 | Định vị đã thay đổi sau đó; một số kết luận đã được rút lại | `BRAND-FOUNDATION.md` · `PRD.md` |
| 02 | [`02-huong-di-v2.md`](02-huong-di-v2.md) | Định hướng v2: xương sống 6 đối tượng, lộ trình 3 nấc, 3 quyết định | 28/11/2026 | Nội dung đã phân bổ vào PRD và kiến trúc | `PRD.md` §5, §12 · `KIEN-TRUC-NEN-TANG.md` §2 |
| 03 | [`03-brief-canh-tranh.md`](03-brief-canh-tranh.md) | Brief cạnh tranh & thực trạng truy cập nền tảng, có nguồn | 28/11/2026 | Đã rút gọn vào nghiên cứu nguồn dữ liệu | `NGHIEN-CUU-OSS-VA-DU-LIEU.md` §5 |
| 04 | [`04-prd-v1-nguyen-ban.pdf`](04-prd-v1-nguyen-ban.pdf) | PRD 1.0 nguyên bản, 16 trang | 28/11/2026 | Bản gốc — bị thay thế bởi PRD 2.0 | `PRD.md` §16 |
| 05 | [`05-prd-v2.md`](05-prd-v2.md) | PRD 2.0 — tách lớp thu thập, committed pipeline, MVP | 28/11/2026 | Bị thay thế bởi PRD 3.0 (đổi ICP, mở nguồn VN, ba tầng dữ liệu) | `PRD.md` §16 |
| 06 | [`06-kien-truc-v1.md`](06-kien-truc-v1.md) | Kiến trúc 1.0 — bản đầu tiên của xương sống và lớp thu thập | 28/11/2026 | Bị thay thế bởi Kiến trúc 2.x | `../KIEN-TRUC-NEN-TANG.md` §15 |
| 08 | [`08-kien-truc-2.2-gop.md`](08-kien-truc-2.2-gop.md) | Kiến trúc 2.2 — bản gộp: nền tảng + Pipeline trong một tài liệu | 29/11/2026 | **Đã tách** ở Đợt 3 (29/11/2026) | [`../KIEN-TRUC-NEN-TANG.md`](../KIEN-TRUC-NEN-TANG.md) + [`../KIEN-TRUC-PIPELINE.md`](../KIEN-TRUC-PIPELINE.md) |
| 07 | [`07-prd-v3.2.md`](07-prd-v3.2.md) | PRD 3.2 — sản phẩm **Pipeline**: hàng đợi + NBA, gói giá, cổng, phụ lục đối thủ | 29/11/2026 | **Đã nâng lên tài liệu sống** ở Đợt 2 (29/11/2026) | [`../PRD-PIPELINE.md`](../PRD-PIPELINE.md) |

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

1. `07-prd-v3.2.md` là bản gốc của `PRD-PIPELINE.md` — giữ để đối chiếu những gì đã đổi trong hai vòng review 3.1/3.2.
2. `01`–`03` là dấu vết của các quyết định định vị (vì sao đổi ICP, vì sao bỏ extension, vì sao chọn một provider). Khi có người mới hỏi "vì sao lại làm thế", đây là câu trả lời rẻ nhất.

Khi đã tách xong PRD Pipeline và team đã quen bộ tài liệu mới, xoá cả thư mục là hợp lý.
