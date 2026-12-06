# E3. Chuyên gia đăng nhập Google, khai sản phẩm, thấy tin nói về mình

**Kết quả sản phẩm:** chuyên gia bấm "Đăng nhập bằng Google" trên điện thoại, khai 3 câu (bán gì, cho ai, đối thủ), rồi thấy trong Nhận định của tin liên quan một câu nối với sản phẩm của họ và nhãn "Đối thủ" / "Khách tiềm năng" trên tin chạm tới họ. Phản hồi, Lưu, Theo dõi gắn với tài khoản thật.
**Bằng chứng nghiệm thu:** một chuyên gia thật đăng nhập Google trên tên miền thật, khai hồ sơ, mở số kế tiếp thấy ≥ 1 câu nối đúng sản phẩm của họ (qua kiểm sự thật), ảnh chụp 390 px; người chưa khai hồ sơ thấy số y như cũ.
**Kế hoạch kỹ thuật:** `kien-truc/06` B2b, B4; `kien-truc/07` §3.3; `kien-truc/09` §2 (nhãn quan hệ, hộp hồ sơ).
**Hạn:** 11–14/12 (đóng băng 15/12).

| Story | Việc | Nghiệm thu | Trạng thái |
|---|---|---|---|
| E3-S1 | **Đăng nhập Google** (OAuth, phiên, CSRF token, giới hạn 5 lần lỗi/15 phút) | Test CSRF, giới hạn, thu hồi phiên; đăng nhập thật trên tên miền | Chặn: Google OAuth client + E1-S3 |
| E3-S2 | **"Đây là tôi":** nối mã mời (`invitee`) với tài khoản; link ký vẫn đếm khi đăng nhập thất bại trong trình duyệt nhúng Telegram | Test nối; mở trong Telegram không vỡ | Chưa làm |
| E3-S3 | **Hộp hồ sơ 3 câu** (sheet, bỏ qua được, sửa được ở `/dang-nhap`); đối thủ phân giải thành công ty qua `entity_alias`, không khớp thì "Cần xác nhận" | Ảnh 390/1440/tối; test phân giải | Chưa làm |
| E3-S4 | **Câu nối cá nhân trong Nhận định** (`personal_clause`, LLM viết, kiểm sự thật, cache theo mục hồ sơ khớp) | Câu trượt kiểm không hiện; hai người cùng mục dùng chung một dòng | Chưa làm |
| E3-S5 | **Nhãn quan hệ** "Đối thủ" / "Khách tiềm năng" trên thẻ, máy suy từ hồ sơ đã phân giải | Chỉ người đã khai thấy; không nhãn khi không chắc | Chưa làm |
