# E10. Người đọc duyệt RIGHTLY như một sản phẩm tin AI chuyên nghiệp

**Kết quả sản phẩm:** người đọc mở RIGHTLY (điện thoại hay máy tính) thấy một sản phẩm tin AI đúng chuẩn của loại sản phẩm này. Hình mẫu là AlphaSignal ([`research/R10-alphasignal.md`](../research/R10-alphasignal.md)). Người đọc làm được bốn việc:
- lướt lưới tin mới nhất hay tin được chấm "Đáng đọc" nhiều nhất;
- mở một tin dạng bài có đủ nguồn;
- duyệt theo **công ty** và **chủ đề**, mỗi trang có biểu đồ hoạt động và nút Theo dõi;
- đọc lại các số bản tin.

**Bằng chứng nghiệm thu:** trên demo, CPO đi trọn đường Radar → Công ty → một công ty → một tin → Đọc tiếp → Chủ đề → Bản tin, ở 390 px và 1440 px. Có ảnh chụp đặt cạnh ảnh AlphaSignal cùng màn. Console sạch.

**Nguồn thiết kế:** [`DESIGN.md`](../DESIGN.md) v0.5 (token và thành phần lấy từ AlphaSignal, đo bằng computed style ngày 07/12/2026).

**Quyết định CPO (07/12/2026):**
- "Copy cách họ làm UI/UX".
- Sau phần giao diện thì "học cả cách alphasignal viết nội dung".

**Lệch khỏi hình mẫu, có lý do:**

| Hình mẫu dùng | RIGHTLY làm | Lý do |
|---|---|---|
| Instrument Serif, Funnel Sans, CP Mono | Noto Serif Display hẹp, Inter Tight, JetBrains Mono | Các font gốc thiếu bộ tiếng Việt; CP Mono là font trả phí |
| Ảnh đầu thẻ | Ô chữ viết tắt của thực thể | Chưa có ảnh được phép dùng (D11) |
| Số upvote | Số "Đáng đọc" thật, lấy từ `card_feedback`; bằng 0 thì không in số | Không bịa số |
| Pro, quảng cáo | Không có | Đang trong cửa sổ đo 11–25/12 |

| Story | Việc | Nghiệm thu | Trạng thái |
|---|---|---|---|
| E10-S1 | **Hệ thị giác + khung trang:**<br>• nền tối mặc định, sáng chọn được<br>• chữ tiêu đề serif, meta mono viết hoa, viền 1 px góc vuông<br>• đầu trang có thanh mục RADAR · BẢN TIN · CHỦ ĐỀ · CÔNG TY và ô tìm ⌘K<br>• dưới 768 px có thanh mục đáy 5 biểu tượng | Ảnh 390, 1440, sáng; tiếng Việt đủ dấu ở mọi cỡ chữ; mục đang xem được đánh dấu | Xong 07/12/2026 (08ce918) |
| E10-S2 | **Radar dạng lưới:**<br>• tab MỚI NHẤT / ĐÁNG ĐỌC, lọc theo làn và chủ đề, đổi lưới/danh sách<br>• thẻ có ô thực thể, meta, tiêu đề, tóm tắt 2 dòng<br>• chân thẻ [▲ số thật · LÀN · Nguồn · Lưu · …]<br>• dưới 768 px: danh sách có ô nhỏ bên phải | Test thứ tự Đáng đọc; ảnh 3 cỡ; bấm ▲ khi đã đăng nhập thì số tăng 1 | Xong 07/12/2026 (08ce918) |
| E10-S3 | **Trang tin dạng bài** (`/t` và ngăn chi tiết):<br>• tiêu đề serif, khung NHẬN ĐỊNH<br>• danh sách "N nguồn" lấy đủ bản ghi của thẻ<br>• ĐỌC TIẾP: cùng chuyện, cùng công ty, mới nhất | Test đủ nguồn; ảnh 390 và 1440 | Xong 07/12/2026 (08ce918) |
| E10-S4 | **Công ty và chủ đề:**<br>• `/cong-ty`, `/cong-ty/<mã>`, `/chu-de`, `/chu-de/<nhãn>`<br>• mỗi trang có: giới thiệu bằng số thật, Hoạt động theo tháng, chủ đề hay công ty liên quan, Theo dõi, lưới tin<br>• chỉ dùng tin công khai | Test số đếm khớp DB, thực thể lạ trả 404; ảnh | Xong 07/12/2026 (08ce918) |
| E10-S5 | **Bản tin:**<br>• `/b` lưu trữ các số<br>• trang số theo khuôn email của hình mẫu: **tiêu đề số là luận điểm**, câu mở nêu 3 ví dụ rồi gọi tên mẫu hình (`kien-truc/07` §12.1), mục lục kèm thời gian đọc, tin chính, tin đánh số | Ảnh; số cũ vẫn mở được | Chưa làm |
| E10-S6 | **Viết như AlphaSignal (thẻ):**<br>• rút luật viết từ mẫu thật của họ ([`kien-truc/07` §12](../kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md))<br>• template v6: tiêu đề có động từ cụ thể và chi tiết cụ thể nhất; tóm tắt gói 2–3 chi tiết; nhận định trả lời "tin này mở ra gì"; ghi rõ số tự công bố<br>• `compose-bench --out` ghi chữ từng thẻ để so phiên bản | verify-bench giữ 100%; so v5 với v6 trên 12 thẻ holdout (LLM thật); tỷ lệ đạt kiểm không tụt | Xong 07/12/2026 (ab1664c) |
| E10-S8 | **Takeaways có kiểm** trên trang tin: 3–6 dòng, mỗi dòng một sự thật có đoạn chứng (trường ra mới, cột mới trong `card`) | Test kiểm từng dòng; ảnh trang tin | Chưa làm |
| E10-S7 | **Ô tìm có tab** Tất cả / Tin / Công ty / Chủ đề, kèm gợi ý "đang nóng" khi chưa gõ | Test API; ảnh | Chưa làm |
