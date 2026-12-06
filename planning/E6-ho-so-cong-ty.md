# E6. Bấm "Đào sâu" → hồ sơ công ty từ web, mỗi câu có nguồn

**Kết quả sản phẩm:** trên thẻ Cơ hội, người bán bấm **Đào sâu**, xác nhận kế hoạch tìm, và sau vài phút có hồ sơ công ty (làm gì, sự kiện gần đây, vai trò công khai, góc mở lời) đọc từ trang công khai, mỗi câu có link + câu trích; kết thúc bằng Mang đi hoặc Theo dõi.
**Bằng chứng nghiệm thu:** trên demo, tài khoản CPO chạy một lượt cho một công ty thật trong Cơ hội; hồ sơ hiện ≥ 5 câu, mỗi câu mở được nguồn; một trang có câu lệnh chèn không đổi được kế hoạch; tắt công tắc `web_research` → không lượt web nào chạy.
**Kế hoạch kỹ thuật:** `kien-truc/08` §5.2–§5.4, phiên C2a, C2b.

| Story | Việc | Trạng thái |
|---|---|---|
| E6-S1 | Fetcher cách ly, chống DNS rebinding/SSRF, robots, không đăng nhập; công tắc `web_research` (C2a) | Chưa làm |
| E6-S2 | Lượt nghiên cứu: kế hoạch xác nhận trước, bộ thực thi URL theo luật, lưu trang, viết + kiểm + Auditor (C2b) | Chưa làm |
| E6-S3 | Giới hạn: không chạy 00:00–08:00, ngân sách 300k token/ngày, tài khoản demo 5 lượt/ngày (C2b) | Chưa làm |
| E6-S4 | Giao diện hồ sơ trong ngăn chi tiết, kết thúc bằng Mang đi / Theo dõi (C2b) | Chưa làm |
