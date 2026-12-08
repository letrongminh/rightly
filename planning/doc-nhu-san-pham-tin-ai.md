# Đọc RIGHTLY như một sản phẩm tin AI

**Người dùng làm được gì:** mỗi sáng người xem mở RIGHTLY và làm được:
- đọc **Số hôm nay** (tiêu đề là một luận điểm, 3 câu mở, mục lục kèm phút đọc);
- lướt lưới tin;
- mở một tin, nắm ngay **Ý chính**;
- tìm bằng ⌘K;
- xem trang một công ty y như trang công ty của AlphaSignal;
- theo dõi công ty và chủ đề.

Hình mẫu là AlphaSignal ([`research/R10-alphasignal.md`](../research/R10-alphasignal.md)). Thiết kế ở [`DESIGN.md`](../DESIGN.md) v0.5; cách viết ở [`kien-truc/07`](../kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md) §12.

**Nghiệm thu:** trên app localhost (`deploy/local/run.sh`), ở 390 px và 1440 px:
- đi trọn đường Radar → Số hôm nay → một tin (có Ý chính) → trang công ty (có mô tả có nguồn, bấm một tháng thì lọc tin) → Theo dõi chủ đề → ⌘K tìm theo tab;
- có ảnh đặt cạnh ảnh AlphaSignal cùng màn; console sạch.

**CPO 07/12/2026:**
- phần đã làm "hiện tại ổn dù chưa xuất sắc như tôi muốn. Giữ rồi refine sau";
- nguyên tắc: RIGHTLY đưa tin hữu ích, người đọc tự đánh giá ai là đối thủ hay khách.

## Việc

| # | Việc | Nghiệm thu | Ước | Trạng thái |
|---|---|---|---|---|
| 1 | **Giao diện học AlphaSignal:** nền tối, thanh mục, Radar dạng lưới, trang tin dạng bài, trang Công ty và Chủ đề, lưu trữ `/issues` | Ảnh 390/1440/sáng; 287 test | — | Xong 07/12/2026 (08ce918) |
| 2 | **Cách viết học AlphaSignal** (template `radar@v6`): tiêu đề có chi tiết cụ thể, nhận định nói "tin này mở ra gì", ghi rõ số tự công bố | Bộ kiểm cứng giữ 100%; thẻ qua hết mọi kiểm tăng từ 4/12 lên 6/12 với LLM thật | — | Xong 07/12/2026 (ab1664c) |
| 3 | **Theo dõi công ty** từ thẻ, trang `/following`, chấm báo tin mới | Thử tay trên demo | — | Xong 06/12/2026 (b252fcb) |
| 4 | **Số mỗi ngày trên web:** khối "Số hôm nay" ở đầu Radar gồm tiêu đề số là một luận điểm, 3 câu mở (3 tin cụ thể rồi một câu gọi tên điểm chung) và mục lục kèm phút đọc. Câu nào trượt kiểm nguồn thì không hiện | Test kiểm từng câu; ảnh 390/1440 | 1 | Xong 08/12/2026 (fd40d5f) |
| 5 | **Ý chính trên trang tin:** 3–6 gạch đầu dòng, mỗi dòng một sự thật có đoạn chứng; viết lại các tin cũ để có khối này | Test kiểm từng dòng; ảnh trang tin | 1,5 | Chưa làm |
| 6 | **Ô tìm ⌘K có tab:** Tất cả / Tin / Công ty / Chủ đề; mục "Đang nóng" khi chưa gõ; dán link nguồn để tìm tin RIGHTLY viết về link đó | Test API; ảnh | 0,5 | Chưa làm |
| 7 | **Trang Công ty giống hệt AlphaSignal** (`alphasignal.ai/company/anthropicai`): đoạn mô tả có nguồn đọc từ web (làm gì, sản phẩm, mốc gần đây, mỗi câu có link); link web / GitHub / X; bấm một tháng để lọc tin; sắp xếp; bản `.md` cho agent. Không làm "góc mở lời", không lấy người giữ vai trò, không hiện số người theo dõi khi chưa có nguồn số thật | Mô tả ≥ 5 câu, mỗi câu mở được nguồn; lọc tháng đúng; ảnh cạnh ảnh AlphaSignal | 2,5 | Chưa làm |
| 8 | **Theo dõi chủ đề:** nút Theo dõi trên trang chủ đề; tin mới của chủ đề gom vào `/following` | Test; ảnh | 0,5 | Chưa làm |
| 9 | **Chỉnh dần giao diện và cách viết** tới khi CPO ưng: CPO chỉ chỗ chưa ưng, mỗi chỗ thành một việc ở đây | Theo từng việc | — | Chưa làm |
