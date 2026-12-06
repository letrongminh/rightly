# E7. Theo dõi đối thủ và danh sách khách mục tiêu

**Kết quả sản phẩm:** người bán dán hay tải danh sách công ty mục tiêu, đối thủ trong hồ sơ tự vào Theo dõi, tắt tiếng một công ty tới hạn; sự kiện mới trên công ty mục tiêu thành ứng viên Cơ hội; báo trong app khi có tin mới.
**Bằng chứng nghiệm thu:** trên demo, dán 10 tên công ty → ≥ 1 khớp, phần còn lại "Cần xác nhận" có gợi ý; email/SĐT trong tệp bị bỏ và báo; `/theo-doi` có chấm tin mới.
**Kế hoạch kỹ thuật:** `kien-truc/08` phiên C3; `kien-truc/09` §8.5.

| Story | Việc | Trạng thái |
|---|---|---|
| E7-S1 | Theo dõi công ty từ thẻ, trang `/theo-doi`, chấm tin mới, xoá theo DSAR (migration 011) | Xong 06/12 (b252fcb) |
| E7-S2 | Đối thủ trong hồ sơ → Theo dõi (đồng bộ idempotent, `origin = 'profile'`) | Chưa làm (cần E3-S3) |
| E7-S3 | Nhập danh sách (dán nhanh + CSV), đối chiếu `tax_id > domain > tên gấp dấu`, bỏ liên hệ cá nhân | Chưa làm |
| E7-S4 | Tắt tiếng tới hạn; theo dõi chủ đề | Chưa làm |
| E7-S5 | Sự kiện trên công ty mục tiêu → ứng viên Cơ hội (nối E5-S5) | Chưa làm |
