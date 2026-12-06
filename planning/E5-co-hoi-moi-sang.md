# E5. Người bán mở tab Cơ hội thấy thẻ có chứng và Mang đi được

**Kết quả sản phẩm:** thành viên team (cờ `tabs_c`) mở tab **Cơ hội** mỗi sáng thấy ≤ 10 thẻ: công ty vừa có sự kiện kích hoạt và nhu cầu đang được hỏi công khai (cấp demand), mỗi thẻ trả lời đủ 5 câu với câu trích nguyên văn, có lời soạn sẵn; bấm **Mang đi** (chép lời + mở bài gốc), Bỏ qua (một lý do), Để sau.
**Bằng chứng nghiệm thu:** trên demo, tài khoản CPO có cờ mở tab Cơ hội thấy ≥ 3 thẻ dựng từ dữ liệu thật của ngày, mỗi câu bấm ra được câu trích; Mang đi một thẻ → công ty đó không vào lại 14 ngày; người không có cờ không thấy tab nào (so ảnh Radar trước/sau).
**Kế hoạch kỹ thuật:** `kien-truc/08` §1–§5, phiên C0, C1a, C1b; hợp đồng `prd/05` §2.
**Khi nào:** sau lát B (sau 25/12).

| Story | Việc (phiên `kien-truc/08`) | Trạng thái |
|---|---|---|
| E5-S1 | Cờ `tabs_c` + `requireFeature` ở mọi route/API/lúc đặt việc; khung 4 tab (Radar · Hỏi RIGHTLY · Cơ hội · Theo dõi) chỉ khi có cờ (C0) | Chưa làm |
| E5-S2 | Hồ sơ 3 câu + múi giờ; tài khoản demo dùng hồ sơ RIGHTLY (C0; dùng chung với E3-S3) | Chưa làm |
| E5-S3 | Trang thực thể `/e/<id>`: tin đã đăng, sự kiện, Theo dõi · Đào sâu (C0) | Chưa làm |
| E5-S4 | Hồ sơ thực thể có chứng (`entity_profile`: ngành, nhóm khách, nước; mỗi trường có câu trích) (C1a) | Chưa làm |
| E5-S5 | Thẻ Cơ hội cấp công ty: ứng viên, xếp hạng, đóng băng danh sách ngày, 5 câu + lời soạn, kiểm từng câu, chặn 14 ngày (C1b) | Chưa làm |
| E5-S6 | Thẻ Cơ hội cấp demand: gom cụm tất định từ bài công khai đã có, không hồ sơ người, che `@handle` (C1b, `kien-truc/08` §5.1b) | Chưa làm |
| E5-S7 | Mang đi / Bỏ qua / Để sau + công tắc nguồn áp dụng lúc đọc (C1b) | Chưa làm |
