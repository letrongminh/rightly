# Archive — tài liệu đã lưu trữ

Thư mục này giữ các tài liệu **đã hết hiệu lực** nhưng còn giá trị lịch sử (dấu vết quyết định, nguồn kiểm chứng, bản gốc).

**Tài liệu có hiệu lực hiện tại nằm ở thư mục gốc:**

- [`../PRD.md`](../PRD.md) — sản phẩm cần làm gì, cho ai, đo bằng gì
- [`../KIEN-TRUC-SAN-PHAM.md`](../KIEN-TRUC-SAN-PHAM.md) — làm bằng cách nào

> ⚠️ **Không dùng tài liệu trong thư mục này làm căn cứ ra quyết định**, trừ `07-prd-v3.2.md` cho Giai đoạn 3 (Pipeline). Chúng chứa các khẳng định đã được sửa (ví dụ: giá Octolens, phạm vi extension, công thức chấm điểm thứ hai). Chỉ đọc để tra cứu lịch sử.

---

## Danh mục

| # | File | Là gì | Vì sao lưu trữ | Đọc thay bằng |
|---|---|---|---|---|
| 01 | [`01-danh-gia-huong-di.md`](01-danh-gia-huong-di.md) | Đánh giá hướng đi ban đầu từ góc nhìn CPO: phán quyết, 5 vấn đề cấu trúc, khuyến nghị | Định vị đã thay đổi sau đó (rút lại 3 điểm). Phần phản biện vision không còn cần | `PRD.md` Phụ lục A · `KIEN-TRUC-SAN-PHAM.md` §14.0 |
| 02 | [`02-huong-di-v2.md`](02-huong-di-v2.md) | Định hướng v2: xương sống 6 đối tượng, lộ trình 3 nấc, 3 quyết định | Nội dung đã được phân bổ vào PRD và Kiến trúc | `PRD.md` §5, §12, §13 · `KIEN-TRUC-SAN-PHAM.md` §2 |
| 03 | [`03-brief-canh-tranh.md`](03-brief-canh-tranh.md) | Brief cạnh tranh & thực trạng truy cập nền tảng (28/11/2026), có nguồn | Đã rút gọn thành Phụ lục A của PRD | `PRD.md` Phụ lục A |
| 05 | [`05-prd-v2.md`](05-prd-v2.md) | PRD 2.0 (28/11/2026) | Được thay thế bởi PRD 3.0 sau buổi phân tích lỗ hổng 29/11: đổi ICP, mở nguồn VN, ba tầng dữ liệu, `warm_outreach` | `PRD.md` §16 |
| 07 | [`07-prd-v3.2.md`](07-prd-v3.2.md) | PRD 3.2 (29/11/2026), sản phẩm Pipeline: hàng đợi + NBA | PRD 4.0 đổi thứ tự: Radar miễn phí trước. **Ngoại lệ: vẫn là spec có hiệu lực cho Giai đoạn 3 (Pipeline)** | `PRD.md` §12, §16 |
| 06 | [`06-kien-truc-v1.md`](06-kien-truc-v1.md) | Kiến trúc 1.0 (28/11/2026) | Được thay thế bởi Kiến trúc 2.0, khớp PRD 3.0 | `KIEN-TRUC-SAN-PHAM.md` §17 |
| 04 | [`04-prd-v1-nguyen-ban.pdf`](04-prd-v1-nguyen-ban.pdf) | PRD 1.0 nguyên bản, 16 trang | Được thay thế bởi `PRD.md`. Giữ để đối chiếu những gì đã đổi | `PRD.md` §14 liệt kê mọi thay đổi |

---

## Chuỗi quyết định

```
04 PRD 1.0 (PDF)
      ↓  đánh giá
01 Đánh giá hướng đi  ──►  02 Định hướng v2
      ↓                        ↓  tổng hợp
      └──────────►  05 PRD 2.0  ──►  07 PRD 3.2  ──►  PRD 4.0 (Radar)  ──►  Kiến trúc sản phẩm
                                        (gốc)          (gốc, 2.0)
```

## Có được xoá thư mục này không?

Được — nếu team đã quen với `PRD.md` và `KIEN-TRUC-SAN-PHAM.md`. Nhưng lưu ý **repo này không có git**, nên xoá là mất vĩnh viễn, không khôi phục được. Nếu muốn giữ dấu vết quyết định, hãy `git init` trước rồi mới xoá.
