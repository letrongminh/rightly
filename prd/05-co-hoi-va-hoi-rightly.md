# Hợp đồng: Cơ hội và Hỏi RIGHTLY

**Phiên bản:** 0.2 · **Ngày:** 01/12/2026 · **Trạng thái:** prototype đã dựng, chưa thử với người dùng

Đây là hợp đồng hai trang, không phải PRD. Nó khoá **hành vi phải đúng** của hai năng lực mới để dựng prototype. PRD và sổ yêu cầu chỉ viết lại sau khi prototype cho ra bằng chứng.

## 1. Vì sao đổi

- RIGHTLY **không phải nơi làm việc chính** của người dùng. Họ làm việc ở Facebook, Zalo, email, CRM. RIGHTLY giúp họ tìm ra **sản phẩm, thị trường, khách hàng, thời điểm và cách tiếp cận phù hợp**, rồi để họ mang đi làm ở nơi của họ.
- Việc người dùng cần là **đào sâu, nghiên cứu, kiểm chứng**, không phải tra cứu dữ liệu có sẵn.
- Ranh giới giữ nguyên theo [`00-brand.md`](00-brand.md) §6.3: RIGHTLY **không nói** người dùng nên bán gì. Sản phẩm và thị trường là **giả thuyết của người dùng**; RIGHTLY kiểm chứng giả thuyết đó bằng bằng chứng.

Điều hướng: **Hôm nay · Hỏi RIGHTLY · Cơ hội · Theo dõi**.

## 2. Cơ hội (thay cho Việc)

### 2.1. Một thẻ trả lời đủ 5 câu

| Câu | Bắt buộc | Lấy từ | Thiếu thì sao |
|---|---|---|---|
| **Ai**, và vì sao hợp với bạn | Có | Người / tổ chức + lý do khớp với "bạn bán gì, cho ai" | Không tạo thẻ |
| **Vì sao bây giờ**, còn bao lâu | Có | Sự kiện kích hoạt hoặc câu hỏi còn mới; hạn dùng | Không tạo thẻ |
| **Đưa gì** | Có | Sản phẩm / gói của bạn khớp nhu cầu, hoặc "chỉ giúp, chưa chào" | Mặc định "chỉ giúp" |
| **Ở đâu** | Có | Nhóm, diễn đàn, kênh công khai của tổ chức | Không tạo thẻ |
| **Tiếp cận thế nào** | Có | Góc mở lời + lời soạn sẵn + vì sao chọn cách này | Không tạo thẻ |

Hai cấp ở bản đầu: **người** (đang hỏi công khai) và **công ty** (có sự kiện kích hoạt). Cấp phân khúc làm sau.

### 2.2. "Đủ bằng chứng" nghĩa là

- Có **ít nhất một trích dẫn** từ dữ liệu RIGHTLY thu được (bài, bình luận, tin tuyển dụng, tin gọi vốn), mở được tới nguồn gốc.
- Lý do "vì sao hợp" nhắc **đúng một điều** người dùng đã khai (bán gì / cho ai / đối thủ).
- Độ tin cậy thấp thì thẻ ghi "Cần xem kỹ" trước khi mang đi.

### 2.3. Hành động chính: Mang đi

- **Mang đi** = sao chép lời và mở bài gốc, hoặc gửi sang Zalo của chính người dùng. Xuất Sheet / CRM để sau.
- **Bỏ qua** cần một lý do một chạm, dùng để học.
- **Để sau** (CPO duyệt 01/12/2026, `prd/08` Q2): ẩn thẻ tới sáng mai hoặc tới ngày chọn trước hạn. Đây là hẹn lại, không thành cột hay trạng thái hiển thị.
- Không có cột Đang chờ / Xong, không có bảng pipeline, không có số việc phải làm. Tab Cơ hội chỉ có một chấm khi có Cơ hội mới, không có số (CPO duyệt 01/12/2026, `prd/08` Q6).

### 2.4. Trạng thái tự suy ra, giấu khỏi giao diện

- Hệ thống vẫn ghi `mang_di`, `da_dang`, `ho_phan_hoi`, `khong_phan_hoi_14_ngay`. Ưu tiên tự phát hiện, tự khai là phương án dự phòng.
- Người dùng chỉ thấy **một dòng lịch sử** trên thẻ hoặc trang người đó, ví dụ "Bạn đã tiếp cận 3 ngày trước · họ đã trả lời".
- Lý do phải giữ: PIP-005 (chỉ gợi ý nhắn riêng sau khi họ phản hồi) và chống tiếp cận lặp.
- **Tự khai sau 3 ngày** (CPO duyệt 01/12/2026, `prd/08` Q3): thẻ đã Mang đi hiện một dòng "Họ trả lời chưa? Có · Chưa", bỏ qua được. Đây là đường dự phòng khi chưa tự phát hiện được.
- **Chặn liên hệ lặp** (CPO duyệt 01/12/2026, `prd/08` Q7): công ty đã Mang đi trong 14 ngày không vào lại hàng Cơ hội, chỉ hiện dòng lịch sử. 14 ngày là mặc định cấu hình được.

### 2.5. RIGHTLY đã học được

Khối nhỏ trong Cơ hội. Mỗi dòng là một quan sát có mẫu số, ví dụ: "Kể case thật được trả lời 4/9 lần ở nhóm founder; chào thẳng 0/5". Dưới 5 lần thử thì ghi "chưa đủ lần thử để kết luận".

## 3. Hỏi RIGHTLY (thay cho Khám phá)

### 3.1. Người dùng làm gì

- Gõ câu hỏi tự nhiên, hoặc chọn một trong 4 mẫu:
  - phân tích đối thủ;
  - phân khúc này có đáng vào không;
  - trend này thật hay chỉ ồn;
  - kiểm chứng một giả thuyết.
- Hoặc bấm **Đào sâu** trên thẻ tin, thẻ Cơ hội, trang công ty. Câu hỏi được điền sẵn ngữ cảnh.

### 3.2. Agent phải làm đúng thứ tự

1. **Cho xem kế hoạch trước khi chạy:** sẽ hỏi gì, tìm ở đâu, ước mất bao lâu. Người dùng sửa được.
2. **Dữ liệu riêng trước, web sau.** Dữ liệu riêng là người thật đang hỏi, than phiền, sự kiện, tuyển dụng, gọi vốn.
3. **Chạy nền**, báo khi xong. Không bắt người dùng ngồi chờ.
4. **Bản phân tích:**
   - mỗi ý có nguồn; ý nào chỉ có nguồn web thì gắn cờ "chỉ có web";
   - hiện tỷ lệ "từ người thật trên RIGHTLY" so với "từ web";
   - có mục bằng chứng ngược chiều và "điều gì làm kết luận này sai";
   - kiểm chứng giả thuyết kết luận một trong ba: **Ủng hộ / Bác bỏ / Chưa đủ dữ liệu**, kèm cách lấy thêm dữ liệu.
5. **Ra hành động:** nếu kết luận chỉ ra nhóm khách cụ thể thì đưa thẳng tới các thẻ Cơ hội tương ứng.

### 3.3. Không được làm

- Không viết một ý nào không có nguồn.
- Không trả lời "nên bán sản phẩm gì". Chỉ trả lời "giả thuyết của bạn có bằng chứng tới đâu".
- Không có dữ liệu riêng thì nói **Chưa đủ dữ liệu**, không lấp bằng web cho đẹp.

### 3.4. Giả thuyết đã lưu

- Lưu một kết luận thành giả thuyết. Agent kiểm lại mỗi tuần.
- Chỉ báo khi **thay đổi đáng kể** (thêm ít nhất 3 nguồn độc lập mới, hoặc một loại nguồn mới), **tối đa 1 báo/tuần** cho mỗi người dùng. "Không đổi" là kết quả hợp lệ, không báo.
- Các giả thuyết đã lưu hiện ở Hỏi RIGHTLY và trong Theo dõi.

### 3.5. Hạn mức

Mỗi lượt nghiên cứu có trần chi phí. Free có vài lượt/tháng; Solo nhiều hơn. Số cụ thể chốt sau khi đo chi phí thật ở alpha.

## 4. Chỉ số

- **Không có North Star trong hệ thống.** North Star do CPO tự kiểm chứng; sản phẩm không hiển thị và không tối ưu theo một con số North Star.
- Hai **cổng chất lượng nội bộ**, chỉ hiện ở console:
  - **Tỷ lệ nguồn riêng:** % kết luận và thẻ Cơ hội có ít nhất một trích từ dữ liệu RIGHTLY. Dưới 50% nghĩa là agent chỉ đang bọc web.
  - **Nghiên cứu → hành động:** % bản nghiên cứu dẫn tới ít nhất một Cơ hội được mang đi trong 7 ngày. Dưới 30% nghĩa là nghiên cứu chỉ để đọc.
- Thêm chi phí mỗi lượt nghiên cứu, đo từ ngày đầu.

## 5. Thứ tự làm

1. **Prototype lô A, Cơ hội:** thẻ 5 câu, Mang đi, dòng lịch sử tự suy ra, khối RIGHTLY đã học được, nút Đào sâu.
2. **Prototype lô B, Hỏi RIGHTLY:** ô hỏi + 4 mẫu, kế hoạch → chạy nền → bản phân tích có nguồn và tỷ lệ nguồn riêng / web, lưu giả thuyết.
3. Thử với vài founder-seller trên offer thật của họ, rồi mới viết lại PRD và sổ yêu cầu (nhóm PIP về pipeline / trạng thái, RAD-029–032 về báo cáo giả thuyết).

## 6. Đã dựng trong prototype (01/12/2026)

Trạng thái: có bản dựng để xem và bấm được trong `prototype/rightly.html`; **chưa có lần thử nào với người dùng thật**, nên chưa viết lại PRD hay sổ yêu cầu.

**Cơ hội**

- Người miễn phí thấy **một thẻ ví dụ** dựng từ dữ liệu thật và nút **Dùng thử Solo**.
- Thiết lập một màn 3 câu: **Bạn bán gì · Bán cho ai · Khách của bạn đang dùng gì thay thế**.
- Danh sách tối đa **10 thẻ/ngày**, chia **Người đang hỏi** / **Công ty vừa có chuyện**. Chế độ dữ liệu thật chỉ có thẻ cấp công ty vì chưa có nguồn cộng đồng.
- Thẻ = 5 câu (Ai · Vì sao bây giờ · Đưa gì · Ở đâu · Cách tiếp cận) + "Còn N ngày" + bằng chứng; hành động **Mang đi** / **Bỏ qua**.
- Khối "RIGHTLY đã học được" ghi **"Chưa có lần thử nào"** cho tới khi có lần mang đi đầu tiên.
- Dữ liệu thật: **10 công ty** (5 từ tin tuyển dụng CareerViet, 4 từ VietnamWorks, 1 từ quảng cáo đang chạy trong Thư viện quảng cáo Meta). Hạn = hạn tin tuyển dụng, hoặc 30 ngày kể từ mẫu quảng cáo **mới nhất** bắt đầu chạy; quá hạn thì không thành cơ hội (vì vậy Cogover, Sunteco chỉ là tin). EmeSoft chỉ là tin vì họ bán ra nước ngoài, nơi RIGHTLY chưa có dữ liệu.
- Độ mạnh sự kiện, mức khớp, độ tin cậy của cơ hội thật là **ước lượng của người biên tập**, ghi nhãn ngay trên thẻ; tầng nguồn của cơ hội lấy theo bản khai nguồn (tin tuyển dụng, quảng cáo: Xám).
- Lời soạn là "chào thật": nói rõ người gửi là RIGHTLY, dẫn tín hiệu công khai, không nhận đã có kết quả, xin 15 phút demo, có đường từ chối lịch sự.

**Hỏi RIGHTLY**

- Ô hỏi + 4 mẫu: Phân tích đối thủ · Phân khúc này có đáng vào? · Trend thật hay ồn? · Kiểm chứng giả thuyết.
- Modal kế hoạch trước khi chạy: từng bước gắn nhãn **Dữ liệu RIGHTLY** / **Web**, sửa được, bỏ chọn được các chip tin liên quan.
- Chạy nền; hạn mức **3 lượt/tháng** (miễn phí) và **30 lượt/tháng** (Solo).
- Kết luận chỉ một trong ba: **Ủng hộ / Bác bỏ / Chưa đủ dữ liệu**. Khi bằng chứng chỉ là tin báo chí hoặc tin tuyển dụng, báo cáo ghi **"0% từ người thật"** và tính đó là nguồn thứ cấp.
- Nút **Đào sâu** có trên thẻ tin, thẻ chủ đề, trang công ty và thẻ Cơ hội.

**Còn mở:** bước 3 của §5 — thử với founder-seller trên offer thật. Mọi số ở trên là của một lần dựng prototype, không phải số đo người dùng.
