# E8. Hỏi RIGHTLY một câu thị trường → báo cáo có nguồn độc lập

**Kết quả sản phẩm:** người dùng gõ một câu hỏi thị trường (hay bấm "Hỏi về tin này", "Đào sâu" chủ đề), nhận báo cáo khuôn cố định: kết luận Ủng hộ / Bác bỏ / Chưa đủ dữ liệu, mỗi khẳng định có link + ngày, đếm nguồn độc lập (ba bản chép một thông cáo = một nguồn); hỏi tiếp được; báo cáo vào thư viện.
**Bằng chứng nghiệm thu:** trên demo, hai câu hỏi thật: một câu ra kết luận có ≥ 2 nguồn độc lập cùng phía, một câu trung thực "Chưa đủ dữ liệu"; mọi link mở được.
**Kế hoạch kỹ thuật:** `kien-truc/08` phiên C4a, C4b; `prd/05` §3.

| Story | Việc | Trạng thái |
|---|---|---|
| E8-S1 | Tab Hỏi RIGHTLY: câu hỏi mở, báo cáo khuôn H5, nguồn độc lập theo `site_key` + `syndication_key` (C4a) | Chưa làm (cần E6-S1, E6-S2) |
| E8-S2 | Thư viện báo cáo, hỏi tiếp (C4a) | Chưa làm |
| E8-S3 | Cửa "Hỏi về tin này" trong ngăn chi tiết và "Đào sâu" chủ đề/thực thể (C4b) | Chưa làm |
| E8-S4 | "RIGHTLY đang có" theo độ tươi từng nguồn; hành động từ báo cáo (Theo dõi N công ty) (C4b) | Chưa làm |
