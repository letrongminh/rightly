# Tin nói về mình

**Người dùng làm được gì:** người xem bấm "Đăng nhập bằng Google" trên điện thoại. Họ khai sản phẩm mình làm và ngành / nhóm khách mình bán cho, chọn vài công ty quan tâm (tự vào Theo dõi). Từ đó tin nào chạm mảng của họ có một câu nối riêng ở cuối Nhận định, ví dụ "…cùng mảng CRM cho bán lẻ mà bạn đang làm". Đáng đọc, Không hợp, Theo dõi và Lưu dùng được thật, theo tài khoản.

**Nghiệm thu:** trên tên miền thật, một tài khoản Google mới đi trọn đường: đăng nhập → khai hồ sơ → thấy câu nối trên ít nhất một tin liên quan → bấm Đáng đọc → thoát ra, vào lại vẫn còn. Câu nối trượt kiểm nguồn thì không hiện. Hai người khai giống nhau dùng chung một câu nối (đỡ tốn LLM).

**CPO 07/12/2026:**
- làm trước ngày mở Radar công khai;
- **chỉ câu nối cá nhân được xưng "bạn"**, mọi chữ khác vẫn không xưng hô;
- hồ sơ không hỏi "đối thủ", câu nối không gọi ai là đối thủ hay khách (người đọc tự đánh giá);
- bỏ nhãn "Đối thủ" / "Khách tiềm năng" trên thẻ.

## Việc

| # | Việc | Nghiệm thu | Ước | Trạng thái |
|---|---|---|---|---|
| 1 | **Đăng nhập bằng Google:** phiên đăng nhập, chống giả mạo yêu cầu (CSRF), giới hạn 5 lần lỗi trong 15 phút, thu hồi phiên; Claude viết hướng dẫn từng bước để CPO tạo OAuth client | Test CSRF, giới hạn, thu hồi; đăng nhập thật trên tên miền | 1 | Chặn: tên miền + CPO tạo OAuth client |
| 2 | **Hộp hồ sơ:** sản phẩm gì, bán cho ngành / nhóm khách nào, tuỳ chọn "công ty quan tâm" (chọn thì tự Theo dõi); bỏ qua được, sửa được | Ảnh 390/1440; test lưu, sửa, tự Theo dõi | 0,5 | Xong 08/12/2026 (73b3c9d): `/profile`, `/api/profile`; thử bằng đăng nhập demo, Google login còn chặn |
| 3 | **Câu nối cá nhân:** LLM viết một mệnh đề nói tin chạm mảng nào của người đọc, qua bộ kiểm nguồn; dùng chung cho những người khai giống nhau | Câu trượt kiểm không hiện; hai người cùng hồ sơ dùng chung một dòng | 1 | Xong 08/12/2026 (484ae54): `/api/personal-clause` viết nền, writer phải nêu mục hồ sơ + cụm bằng chứng nguyên văn trong tin, auditor xác nhận; chạy thật bằng đăng nhập demo, Google login còn chặn |
