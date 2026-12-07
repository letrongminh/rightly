# Planning: EPIC và Story

**Từ 06/12/2026 (CPO):** mọi việc làm theo EPIC và Story ghi ở thư mục này. Kế hoạch kỹ thuật chi tiết vẫn ở `kien-truc/`; nhật ký đã làm vẫn ở `ROADMAP.md` §7. Thư mục này trả lời: **đang làm gì, để người dùng có được gì, xong chưa.**

## Luật

1. **EPIC = một kết quả sản phẩm**, không phải báo cáo hay tài liệu. Viết dưới dạng "ai làm được gì trên app đang chạy". Mỗi EPIC có **bằng chứng nghiệm thu**: một kịch bản người thật làm trên bản đang chạy (demo hay bản thật), kèm ảnh chụp 390/1440/tối hoặc số liệu từ DB thật. Tài liệu, phân tích, review chỉ là Story phụ trợ, không bao giờ là đầu ra của EPIC.
2. **Story = lát nhỏ nhất tự ra được giá trị**, làm trong ≤ 1 phiên (≤ 2 giờ), có tiêu chí nghiệm thu kiểm được (test, ảnh, truy vấn). Story kỹ thuật thuần (migration, bộ kiểm) được, nhưng phải nằm trong EPIC có kết quả sản phẩm.
3. **Trạng thái** (chỉ 5 giá trị): `Chưa làm` · `Đang làm` · `Chặn: <ai/cái gì>` · `Xong <ngày> (<commit>)` · `Bỏ (<lý do>)`.
4. **Làm một Story:** worktree `../LeadGenTools-<story>`, test + typecheck + build, thử tay trên bản sao DB demo, ảnh chụp nếu đổi giao diện; merge, deploy demo nếu người dùng thấy được; đánh dấu Story `Xong` ở đây + một dòng `ROADMAP.md` §7 (AGENTS.md §1).
5. **EPIC xong** khi mọi Story bắt buộc xong **và** kịch bản nghiệm thu chạy được trên bản đang chạy. Story phát sinh thêm vào EPIC đang mở, không mở EPIC mới cho việc lặt vặt.
6. Quyết định sản phẩm (thứ tự, phạm vi, cách hiện) hỏi CPO trực tiếp; không chạy outside voice cho chúng.

## EPIC

| # | EPIC: người dùng làm được gì | Khi nào | Trạng thái |
|---|---|---|---|
| [E1](E1-so-dau-toi-chuyen-gia.md) | **Chuyên gia nhận số bản tin mỗi sáng trên Telegram**, mở trên tên miền thật, tin mới mỗi ngày | Số thử 09/12, số đầu 11/12 | Đang làm (chặn bởi CPO: duyệt nguồn, tên miền, token Telegram, danh sách mời) |
| [E2](E2-tin-da-dang-luon-dung.md) | **Tin sai tự biến mất, người đã nhận được đính chính**; yêu cầu xoá dữ liệu cá nhân chạy trọn | Trước 11/12 (S1–S3), còn lại trước 15/12 | Đang làm |
| [E3](E3-tin-cua-minh.md) | **Chuyên gia đăng nhập Google, khai sản phẩm, thấy tin nói về mình** | 11–14/12 (đóng băng 15/12) | Chưa làm |
| [E4](E4-cpo-do-va-dieu-khien.md) | **CPO mở trang quản trị thấy số KILL/CONTINUE và Gỡ khẩn được**; người đọc chia sẻ, trả lời khảo sát | 09–21/12 | Chưa làm |
| [E5](E5-co-hoi-moi-sang.md) | **Người bán mở tab Cơ hội thấy ≤ 10 thẻ công ty + nhu cầu có chứng, Mang đi được** | Sau lát B (sau 25/12) | Chưa làm |
| [E6](E6-ho-so-cong-ty.md) | **Bấm "Đào sâu" trên thẻ Cơ hội → hồ sơ công ty từ web, mỗi câu có nguồn** | Sau E5 | Chưa làm |
| [E7](E7-theo-doi-day-du.md) | **Theo dõi đối thủ và danh sách khách mục tiêu**, nhập danh sách, tắt tiếng | Sau E5 | Một phần (Theo dõi công ty xong 06/12) |
| [E8](E8-hoi-rightly.md) | **Hỏi RIGHTLY một câu thị trường → báo cáo có nguồn độc lập, kết luận trung thực** | Sau E6 | Chưa làm |
| [E9](E9-rightly-tu-hoc.md) | **RIGHTLY cho biết cách tiếp cận nào được trả lời**, giả thuyết tự kiểm lại | Sau E5 | Chưa làm |
| [E10](E10-doc-nhu-alphasignal.md) | **Người đọc duyệt RIGHTLY như một sản phẩm tin AI chuyên nghiệp** (học AlphaSignal): lưới tin, trang bài, công ty, chủ đề, bản tin; rồi cách viết | Trước 15/12 (S1–S5), S6 trước 11/12 nếu kịp | Đang làm |

**Đóng băng D10:** từ 15/12 tới 25/12 không đổi gì người đọc bản tin thấy (trừ sửa lỗi, khảo sát, DSAR). E1–E4 phần người đọc phải xong trước 15/12; E5–E9 (lát C) sau 25/12, sau cờ `tabs_c` (`kien-truc/08`).

## Để sau (chưa thành EPIC)

Thị trường nguồn riêng thứ hai (Nhật, Philippines, D13) · giao diện tiếng Anh (D12) · digest email · Pipeline GĐ3 · Lens.
