# E9. RIGHTLY cho biết cách tiếp cận nào được trả lời

**Kết quả sản phẩm:** 3 ngày sau khi Mang đi, thẻ hỏi "Họ trả lời chưa?"; khối "RIGHTLY đã học được" trong Cơ hội ghi quan sát có mẫu số ("Kể case thật được trả lời 4/9 lần…", dưới 5 lần ghi "chưa đủ lần thử"); giả thuyết người dùng đặt được kiểm lại tay và báo khi có ≥ 3 nguồn độc lập mới.
**Bằng chứng nghiệm thu:** trên demo, sau ≥ 5 lần Mang đi có trả lời, khối học hiện đúng tỷ lệ khớp truy vấn tay; kiểm lại một giả thuyết đổi kết luận thì có báo trong app, không đổi thì không báo.
**Kế hoạch kỹ thuật:** `kien-truc/08` phiên C5a, C5b; `prd/05` §2.5, §5.

| Story | Việc | Trạng thái |
|---|---|---|
| E9-S1 | Hỏi kết quả sau 3 ngày (`opportunity_outcome`) (C5a) | Chưa làm (cần E5) |
| E9-S2 | Khối "RIGHTLY đã học được": một lần thử = một lần Mang đi có câu trả lời (C5a) | Chưa làm |
| E9-S3 | Giả thuyết + kiểm lại chạy tay, báo trong app tối đa 1 lần/tuần (C5b) | Chưa làm (cần E8) |
| E9-S4 | Chỉ số console `prd/05` §5 trên `/quan-tri` (C5b) | Chưa làm (cần E4-S1) |
