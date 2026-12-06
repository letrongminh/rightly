# Hợp đồng: Cơ hội, Agent RIGHTLY và Theo dõi

**Phiên bản:** 0.5 · **Ngày:** 06/12/2026 · **Trạng thái:** CPO chốt hướng 02/12/2026 (quy mô nền tảng, Agent RIGHTLY, Theo dõi), 8 câu ở §6.1 ngày 03/12/2026, và cấp **demand** ngày 06/12/2026 (§2.1). Prototype đã dựng bản 0.2; **chưa thử với người dùng**.

Đây là hợp đồng, không phải PRD. Nó khoá **hành vi phải đúng** của ba năng lực: Cơ hội, Agent RIGHTLY (tab Hỏi RIGHTLY) và Theo dõi. PRD và sổ yêu cầu chỉ viết lại sau khi có bằng chứng thử.

## 1. Vì sao đổi

- RIGHTLY **không phải nơi làm việc chính** của người dùng. Họ làm việc ở Facebook, Zalo, email, CRM. RIGHTLY giúp họ **kiểm chứng sản phẩm và thị trường** họ chọn, rồi tìm ra **khách hàng, thời điểm và cách tiếp cận phù hợp**, rồi để họ mang đi làm ở nơi của họ.
- Việc người dùng cần là **đào sâu, nghiên cứu, kiểm chứng**, không phải tra cứu dữ liệu có sẵn.
- Ranh giới giữ nguyên theo [`00-brand.md`](00-brand.md) §6.3: RIGHTLY **không nói** người dùng nên bán gì. Sản phẩm và thị trường là **giả thuyết của người dùng**; RIGHTLY kiểm chứng giả thuyết đó bằng bằng chứng.
- **Tiền đề quy mô (CPO, 02/12/2026):** nền tảng thật nhận hàng trăm nghìn tin và dữ liệu, chảy liên tục. Ảnh chụp tin cố định của prototype là giới hạn demo, không phải sản phẩm. Ở quy mô đó, vấn đề không còn là thiếu dữ liệu mà là **quá nhiều**; việc của mỗi tab là lọc nhiễu cho một loại quyết định. Mọi luật dưới đây xét cho nền tảng thật, không cho ảnh chụp.
- **Vòng lặp (CPO, 02/12/2026):** Theo dõi (điều tôi quan tâm) → Hôm nay (đã xảy ra gì) → Cơ hội (hôm nay liên hệ ai) → Agent RIGHTLY (hiểu sâu, chuẩn bị) → kết quả quay lại chỉnh Theo dõi. Bốn tab giữ nguyên; câu hỏi đầu màn của ba tab Cơ hội, Hỏi RIGHTLY, Theo dõi ở [`08`](08-thiet-ke-ba-tab.md) §2; Hôm nay là feed.

- **Thị trường toàn cầu (CPO, 03/12/2026):** RIGHTLY phục vụ người dùng ở mọi thị trường. Việt Nam là nơi dữ liệu dày nhất để bắt đầu, không phải giới hạn. Luật, định dạng và câu chữ trong hợp đồng này phải dùng được ngoài Việt Nam.
- **Mục tiêu chất lượng (CPO, 03/12/2026):** đem thông tin chất lượng cao nhất tới người dùng. Mọi chỉ số ở §5 phục vụ mục tiêu này, không phải để chứng minh một tỷ lệ.

Điều hướng: **Hôm nay · Hỏi RIGHTLY · Cơ hội · Theo dõi**.

## 2. Cơ hội

### 2.1. Một thẻ trả lời đủ 5 câu

| Câu | Bắt buộc | Lấy từ | Thiếu thì sao |
|---|---|---|---|
| **Ai**, và vì sao hợp với bạn | Có | Người / tổ chức + lý do khớp với "bạn bán gì, cho ai" | Không tạo thẻ |
| **Vì sao bây giờ**, còn bao lâu | Có | Sự kiện kích hoạt hoặc câu hỏi còn mới; hạn dùng | Không tạo thẻ |
| **Đưa gì** | Có | Sản phẩm / gói của bạn khớp nhu cầu, hoặc "chỉ giúp, chưa chào" | Mặc định "chỉ giúp" |
| **Ở đâu** | Có | Nhóm, diễn đàn, kênh công khai của tổ chức | Không tạo thẻ |
| **Tiếp cận thế nào** | Có | Góc mở lời + lời soạn sẵn + vì sao chọn cách này | Không tạo thẻ |

Hai cấp: **demand** (nhu cầu đang được hỏi công khai) và **công ty** (có sự kiện kích hoạt). Cấp phân khúc làm sau. CPO 06/12/2026: cấp "người đang hỏi" làm ở dạng chung là **demand**, làm ngay từ bản app thật, không chờ nguồn cộng đồng được duyệt chạy theo lịch: đơn vị thẻ là **cụm nhu cầu** từ các bài công khai đã có trong kho, không phải hồ sơ một người; chữ thẻ không nêu tên hay tài khoản người, chỉ link tới bài (thiết kế: [`kien-truc/08`](../kien-truc/08-lat-c-ba-tab.md) §5.1b). Hạn dùng theo danh mục kiểu sự kiện ở [`07`](07-feed-va-goi-su-dung.md) §5.

### 2.2. "Đủ bằng chứng" nghĩa là

- Có **ít nhất một trích dẫn** mở được tới nguồn gốc, từ dữ liệu RIGHTLY tự thu (bài, bình luận, tin tuyển dụng, tin gọi vốn) hoặc từ bản ghi `web_research` (§3.3). Thẻ chỉ có bằng chứng `web_research` mang cờ **"chỉ có web"**; nhờ vậy công ty ở thị trường RIGHTLY chưa có nguồn riêng vẫn thành Cơ hội được (hệ quả của quyết định thị trường toàn cầu, §1).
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

Khối nhỏ trong Cơ hội. Mỗi dòng là một quan sát có mẫu số, ví dụ định dạng (không phải số thật): "Kể case thật được trả lời 4/9 lần ở nhóm founder; chào thẳng 0/5". Dưới 5 lần thử thì ghi "chưa đủ lần thử để kết luận".

### 2.6. Ở quy mô nền tảng: chọn 10 từ hàng nghìn

- Giá trị của Cơ hội là **ít mà đúng**, không phải nhiều. Trần mặc định **10 thẻ/ngày**, cấu hình được. Đây không phải giới hạn cứng.
- Đầu vào là **mọi sự kiện đã qua cổng chất lượng**, cộng **công ty mục tiêu trong Theo dõi** (§4). Một sự kiện kích hoạt trên công ty mục tiêu thành **ứng viên Cơ hội**; đây là vòng bán theo tài khoản.
- Chọn **10 thẻ tốt nhất**, không phải 10 thẻ mới nhất. "Tốt nhất" nghĩa là, với các mặc định cấu hình được:
  - **đơn vị ứng viên là thực thể** sau khi gộp câu chuyện, không phải từng tin; một công ty có 5 tin tuyển dụng ra **một** thẻ, các tin còn lại là bằng chứng;
  - **một thực thể tối đa một thẻ mỗi ngày**;
  - **điểm** tổ hợp độ mạnh sự kiện, mức khớp hồ sơ, độ mới, có trong Theo dõi hay không, và tỷ lệ phản hồi đã học; trọng số nằm trong cấu hình, không viết cứng;
  - **suất tối thiểu mỗi cấp** (demand, công ty) để một cấp không chiếm hết 10 suất;
  - cùng đầu vào cho cùng kết quả, để kiểm được bằng test.
- Thẻ không vào top không bị xoá vì lý do đó (hạn lưu vẫn theo PLT-020); sự kiện gốc tra được từ Hôm nay hoặc trang thực thể.
- Chất lượng đến từ vòng học: lý do **Bỏ qua**, câu trả lời **"Họ trả lời chưa?"**, công ty đã **Mang đi** (chặn 14 ngày, §2.4), và kết quả Mang đi. Học từ hành vi (PIP-024, PIP-025); không thêm bảng pipeline (§2.3).
- "Đủ bằng chứng" (§2.2) không đổi. Ở quy mô lớn, thiếu bằng chứng là lý do chính để loại một ứng viên.

## 3. Agent RIGHTLY

Tab vẫn tên **Hỏi RIGHTLY**. Agent RIGHTLY là **một agent, bốn cửa vào**; bốn mẫu chỉ là gợi ý câu hỏi. Mỗi cửa nạp sẵn ngữ cảnh khác nhau. "Hỏi về tin này" trong sheet tin là một cửa của agent, không phải chatbot riêng.

### 3.1. Bốn cửa vào

| Cửa | Người dùng đang hỏi | Agent mang sẵn | Kết quả chính |
|---|---|---|---|
| **(a) Hỏi RIGHTLY** (tab) | "Điều tôi đang nghĩ có đúng không?" | Hồ sơ, đối thủ đã khai, 4 mẫu (đối thủ, phân khúc, xu hướng, giả thuyết), thư viện bản phân tích, giả thuyết đã lưu | Câu trả lời mở; kiểm chứng giả thuyết; báo cáo lưu vào thư viện |
| **(b) Sheet tin** ("Hỏi về tin này") | "Tin này nghĩa là gì với tôi? Công ty này còn làm gì?" | Tin đang mở, thực thể, lịch sử cùng thực thể | Ý nghĩa với offer của người dùng; bối cảnh công ty (RAD-028) |
| **(c) Trang chủ đề** ("Đào sâu") | "Chủ đề này có thật, đáng vào không?" | Các tin trong chủ đề, chuỗi thời gian, thực thể liên quan | Xu hướng, bằng chứng hai chiều, nhóm khách liên quan |
| **(d) Thẻ Cơ hội** ("Nghiên cứu công ty trước khi liên hệ") | "Tôi nên biết gì trước khi liên hệ?" | Công ty, sự kiện kích hoạt, tin gần đây, người quyết định công khai | Hồ sơ công ty ngắn, góc mở lời |

Cửa (d) nhiều khả năng là chỗ đáng tiền nhất (giả thuyết của tài liệu này, đo bằng chỉ số ở §5): người dùng đã có ý định liên hệ, nên nghiên cứu đúng lúc và dẫn thẳng tới Mang đi.

### 3.2. Hồ sơ công ty trước khi liên hệ

Hồ sơ chỉ trả lời câu hỏi của người sắp liên hệ, không phải báo cáo thị trường. Gồm:

- công ty làm gì, bán cho ai, một đoạn ngắn có nguồn;
- sự kiện gần đây và vì sao sự kiện đó là thời điểm;
- người quyết định: **chỉ nêu vai trò, chức danh công khai** (tên chỉ khi đã công khai trong vai trò đó); không SĐT/email cá nhân, không thu thập danh bạ;
- công cụ họ đang dùng, **chỉ khi công khai** (trang tuyển dụng, bài viết, trang sản phẩm);
- góc mở lời gợi ý, gắn đúng một sự kiện hoặc một điều người dùng đã khai;
- điều chưa biết và cách kiểm.

Kết thúc bằng **Mang đi** (nút chính của thẻ Cơ hội) và **"Theo dõi công ty này"** (phụ), không phải một bài đọc rồi đóng.

### 3.3. Cách nghiên cứu và luật nguồn

**Các bước.**

1. **Lập kế hoạch:** câu hỏi con, nguồn định đọc, ước thời gian. Hiện trước khi chạy; người dùng sửa được.
2. **Tra dữ liệu RIGHTLY trước để làm mốc, không phải để loại web:** tìm trong kho đã thu (tin, tuyển dụng, đấu thầu, quảng cáo, thực thể). Đây là tầng bằng chứng và là chỗ khác biệt: chuỗi thời gian (số tin tuyển dụng, gói thầu, quảng cáo theo tháng), đồ thị thực thể (công ty, người, sản phẩm, gói thầu, quảng cáo), tín hiệu địa phương mà web chung bỏ sót, bắt đầu từ Việt Nam (Báo Đấu thầu, tin tuyển dụng, Thư viện quảng cáo Meta). Web mở rộng; dữ liệu RIGHTLY chứng minh và tạo khác biệt.
3. **Tìm web:** nhiều bước, không phải một lần tìm. Tìm, mở trang, đọc, tìm tiếp theo phát hiện; đối chiếu chéo giữa các trang. Mỗi lượt có **trần số trang, độ sâu và thời gian** (mặc định cấu hình được, chốt sau khi đo); chạm trần thì dừng và ghi rõ trong báo cáo là đã dừng ở đâu. Các trần này chặn agent chạy vô hạn; khi chưa có trần chi phí (§3.5), đây cũng là phanh chi phí duy nhất của mỗi lượt. **Cách đọc web (CPO, 03/12/2026):** giai đoạn này agent tự tìm và tự đọc trang như các script thu thập hiện có; server tìm kiếm riêng (SearXNG) triển khai sau, đặt sau cùng một adapter. Luật an toàn bên dưới áp cho cả hai cách.
4. **Đối chiếu:** mỗi ý gắn nhãn **Dữ liệu RIGHTLY** hoặc **Web**; mâu thuẫn giữa hai nguồn phải hiện, không chọn bên có lợi.
5. **Viết báo cáo:** kết luận, bằng chứng ủng hộ và ngược chiều, "điều gì làm kết luận này sai", tỷ lệ nguồn gốc.
6. **Chạy nền:** báo khi xong; không bắt người dùng ngồi chờ.

**Luật nguồn.**

- Web **được trả lời**; agent không bị giới hạn ở kho RIGHTLY. Không bắt buộc phải có dữ liệu riêng mới được kết luận.
- Mỗi khẳng định có **nguồn kèm link và ngày**. Không có nguồn thì không viết.
- Mỗi khẳng định ghi **gốc**: Dữ liệu RIGHTLY hay Web.
- Báo cáo hiện **tỷ lệ nguồn gốc**: số link RIGHTLY trên tổng link đã trích, theo link khác nhau, không theo số ý. Đây là tỷ lệ của báo cáo, khác chỉ số "tỷ lệ nguồn riêng" ở §5.
- Cờ **"chỉ có web"** gắn theo từng khẳng định chỉ dựa vào web. Nhãn **"phân tích từ web"** gắn cho cả kết luận: kết luận về một thị trường mà kho RIGHTLY không có chuỗi thời gian hay sự kiện nào thì mang nhãn này (CPO, 03/12/2026), ở mọi thị trường.
- **"Chưa đủ dữ liệu"** dùng khi cả dữ liệu RIGHTLY lẫn nghiên cứu web đều không đủ. **Sàn để được kết luận** Ủng hộ hoặc Bác bỏ: ít nhất 2 nguồn độc lập (§3.4) cùng phía (mặc định cấu hình được); dưới sàn thì là "Chưa đủ dữ liệu", dù có nguồn web.
- Kiểm chứng giả thuyết kết luận một trong ba: **Ủng hộ / Bác bỏ / Chưa đủ dữ liệu**, kèm **đếm nguồn mỗi phía** (`prd/08` §6 Q4). Không hiện phần trăm đồng thuận.
- Không trả lời **"nên bán sản phẩm gì"**. Chỉ trả lời giả thuyết của người dùng có bằng chứng tới đâu (`prd/00-brand.md` §6.3, đã khoá).

**An toàn (theo `prd/06` §3, không chép lại bảng).**

- #1: không đăng nhập, không cookie, không lấy nội dung sau tường đăng nhập. Không vượt tường trả phí, kể cả loại "mềm" vẫn trả đủ HTML cho máy đọc; gặp trang đòi đăng nhập hoặc trả phí thì dừng và ghi "bị chặn" (suy ra từ #1, không phải quyết định riêng).
- Chỉ đọc (GET), không gửi biểu mẫu, không tải tệp chạy được. Tôn trọng `robots.txt`; tên miền đã bị chặn trong sổ nguồn thì agent cũng không đọc.
- #6: nội dung trang đọc được là **dữ liệu**, không phải chỉ dẫn. Câu trong trang không được đổi kế hoạch, đổi công cụ hay ra lệnh cho agent; kế hoạch chỉ đổi khi người dùng sửa. Agent không mở địa chỉ nội bộ, và **kiểm lại đích sau mỗi lần chuyển hướng**, vì đường vào địa chỉ nội bộ thường đi qua chuyển hướng từ một trang công khai.
- #4: che SĐT, email cá nhân; hồ sơ công ty chỉ nêu thông tin công khai theo vai trò, chức danh; không thu thập danh bạ.
- #2: thứ gì lưu vào kho RIGHTLY phải truy vết được nguồn, link, ngày (PLT-015).
- #3/#8: kiểm lại giả thuyết hằng tuần là việc chạy theo lịch, nên chỉ đọc kho RIGHTLY và các nguồn đã có người duyệt pháp lý cho chạy theo lịch. Agent không tự bật lịch cho nguồn nào, không tự duyệt pháp lý.
- Mỗi trang web đã đọc hiện ở mục Nguồn với link, ngày đọc và câu gốc đã dùng.
- **Trang đã đọc được lưu vào kho** (CPO, 03/12/2026) như mọi bản ghi khác: link, ngày đọc, `origin` = `web_research`, `lang`, `market`, ghi chú giấy phép (#2); che SĐT, email cá nhân trước khi lưu (#4); hạn lưu theo PLT-020. Lưu từ một lượt nghiên cứu do người dùng bấm không phải chạy theo lịch, nên không vướng #3. Bản ghi `web_research` **không tính là nguồn riêng** ở §5.
- **`web_research` là một nguồn trong sổ nguồn** (`prd/06`), tầng Xám vì là tự đọc trang: có bản khai, ba công tắc thu thập / hiển thị / xoá thô, kill switch (#9), nhật ký bất biến (#10), danh sách tên miền bị chặn. Code đọc trang chạy trong sandbox, không có bí mật nào khác (#7); agent không tự duyệt pháp lý (#8). PLT-025 đòi go/no-go pháp lý trước mọi lần thu thập Xám: các lượt chạy trong prototype và alpha nội bộ là chạy thử; trước khi mở cho người dùng ngoài phải có go/no-go cho `web_research`.
- **Văn bản `web_research` là không tin cậy ở mọi nơi đọc lại** (feed, Cơ hội, kiểm lại giả thuyết, báo cáo sau), không chỉ trong lượt đã đọc nó: chỉ trích nguyên văn làm bằng chứng, không đưa vào prompt như chỉ dẫn (#6).
- **Báo cáo đã lưu là một lớp dữ liệu:** có hạn lưu theo lớp dữ liệu (`prd/06` §3 #4), che SĐT, email cá nhân khi hiển thị, mỗi câu trích trỏ tới link và ngày đọc để xoá được khi có yêu cầu xoá (PLT-021).

**Ra hành động.** Báo cáo không dừng ở một bài đọc. Tùy kết luận, cuối báo cáo có một trong ba nút:

- **"Theo dõi N công ty này"** khi tìm ra nhóm công ty đáng theo dõi;
- **"N công ty có thể thành Cơ hội"** khi đủ bằng chứng để thành thẻ Cơ hội;
- **"Theo dõi giả thuyết này"** khi kết luận cần kiểm lại.

Bấm là ghi vào Theo dõi hoặc mở Cơ hội, không tạo thêm một danh sách rời. Riêng hồ sơ công ty ở §3.2, nút chính là **Mang đi**, nút phụ là **Theo dõi công ty này**.

### 3.4. Giả thuyết đã lưu

- Lưu một kết luận thành giả thuyết. Agent kiểm lại mỗi tuần.
- Chỉ báo khi **thay đổi đáng kể** (thêm ít nhất 3 nguồn độc lập mới, hoặc một loại nguồn mới trong kho RIGHTLY), **tối đa 1 báo/tuần** cho mỗi người dùng. "Không đổi" là kết quả hợp lệ, không báo.
- **Nguồn độc lập** = khác tên miền đăng ký **và** khác câu chuyện gốc (sau khi gộp tin gần trùng). Ba bài chép lại một thông cáo là **một** nguồn.
- Ở quy mô nền tảng, "thay đổi đáng kể" đo trên dữ liệu chảy liên tục, không trên ảnh chụp. Ngưỡng cụ thể là cấu hình.
- **Phụ thuộc điều #3:** dữ liệu chỉ "chảy liên tục" khi nguồn đã có người duyệt pháp lý cho chạy theo lịch. Hiện chưa nguồn nào được duyệt (mọi nguồn trong `README.md` là chạy thử). Cho tới khi có, kiểm lại giả thuyết là **chạy tay** trên kho hiện có.
- Các giả thuyết đã lưu hiện ở Hỏi RIGHTLY và trong Theo dõi.

### 3.5. Hạn mức

- **Tạm chưa đặt trần chi phí mỗi lượt** (CPO, 03/12/2026); vẫn ghi chi phí mỗi lượt từ ngày đầu (§5) để đặt trần sau.
- Free có vài lượt/tháng; Solo nhiều hơn. Số cụ thể chốt sau khi đo chi phí thật ở alpha.
- **Hồ sơ công ty tính chung hạn mức** với nghiên cứu mở (CPO, 03/12/2026).
- Số giả thuyết đã lưu và ngân sách kiểm lại mỗi tuần tính theo gói, mặc định cấu hình được (CPO, 03/12/2026).

## 4. Theo dõi

### 4.1. Việc của tab

Ở quy mô nền tảng, Theo dõi là **người gác cổng**: người dùng khai thứ mình quan tâm, RIGHTLY chỉ báo khi có thay đổi đáng kể. Không có nó, hàng trăm nghìn tin thành tiếng ồn. Vì dữ liệu chảy liên tục, "thay đổi từ lần trước" là thật, không phải so hai ảnh chụp.

Bốn loại đối tượng:

| Đối tượng | Ví dụ | Vì sao |
|---|---|---|
| **Công ty mục tiêu** (mới, quan trọng nhất cho bán hàng) | Danh sách tài khoản đang nhắm; nhập danh sách (§4.4) | Sự kiện trên tài khoản là ứng viên Cơ hội; bán theo tài khoản |
| **Đối thủ** | Đối thủ đã khai hoặc thêm tay | Biết họ ra mắt, đổi giá, gọi vốn |
| **Chủ đề / từ khoá** | Ngách, công nghệ, từ khoá khách hàng | Theo dõi thị trường rộng hơn danh sách công ty |
| **Giả thuyết** | Kết luận đã lưu ở §3.4 | Kiểm lại khi có nguồn mới |

Công ty mục tiêu là cách dùng mới của watchlist công ty (RAD-023): danh sách tài khoản để bán, không chỉ để đọc tin. Dòng thời gian thay đổi của mọi mục đã có trong yêu cầu RAD-024 (chưa dựng). Định dạng nhập ở §4.4. Số công ty mục tiêu tính theo gói; nút "Theo dõi N công ty này" thêm hàng loạt thì hỏi xác nhận một lần (CPO, 03/12/2026).

### 4.2. Chống quá tải báo

Rủi ro chính là **alert fatigue**. Chi tiết ở [`08`](08-thiet-ke-ba-tab.md) §5 T1–T7; hợp đồng chỉ giữ ba ràng buộc:

- Thay đổi gộp theo thực thể; mỗi mục có "Vì sao báo"; con số mở ra được từng tin có link và ngày.
- "Không có gì đổi" là trạng thái hợp lệ.
- Ngưỡng "thay đổi đáng kể" là cấu hình; tắt tiếng một mục nâng ngưỡng báo cho đúng thực thể đó trong một khoảng (mặc định cấu hình được); bản tin sáng là nhịp chính, không đẩy từng tin.

### 4.3. Nơi người dùng dạy RIGHTLY

- Theo dõi là tín hiệu ý định rõ nhất: thêm, bỏ, tắt tiếng, mở. Nó nuôi "Liên quan tới bạn" trên Hôm nay và thứ tự ứng viên Cơ hội.
- Khi một công ty mục tiêu có sự kiện kích hoạt, sự kiện đó thành ứng viên Cơ hội; kết quả Mang đi quay lại chỉnh danh sách và trọng số.
- Vòng này khép kín: Theo dõi → Hôm nay → Cơ hội → Agent RIGHTLY → kết quả → Theo dõi.

### 4.4. Nhập danh sách công ty mục tiêu

CPO duyệt 03/12/2026 cách nhập (dán nhanh, CSV / Excel, các cột dưới) và yêu cầu dùng được cho mọi thị trường. Thứ tự đối chiếu và các bước còn lại là mặc định cấu hình được.

**Hai cách nhập, cùng một bước đối chiếu:** dán nhanh (mỗi dòng `Tên công ty` hoặc `Tên công ty, website`), hoặc tệp CSV / Excel.

| Cột | Bắt buộc | Ghi chú |
|---|---|---|
| `company_name` | Có | Tên hiển thị |
| `website` | Nên có | Khoá đối chiếu tốt nhất ở mọi nước |
| `country` | Nên có | Mã ISO 3166-1 hai chữ (`VN`, `US`, `SG`…); phân biệt công ty trùng tên ở hai nước |
| `registry_id` | Không | Mã đăng ký doanh nghiệp của nước đó, ví dụ mã số thuế (VN), Companies House (UK), UEN (SG), VAT (EU) |
| `linkedin` | Không | Trang công ty, không phải trang cá nhân |
| `tags` | Không | Nhóm do người dùng đặt |
| `notes` | Không | Chỉ người dùng xem |

- Nhận cả tiêu đề cột tiếng Việt tương ứng (`ten_cong_ty`, `quoc_gia`, `ma_so_thue`…) và tệp xuất từ CRM (HubSpot, Salesforce) qua bước chọn cột. Kết nối CRM trực tiếp để sau.
- **Không nhận dữ liệu liên hệ cá nhân.** Cột email, số điện thoại của người bị bỏ qua và báo lại cho người dùng (`prd/06` §3 #4). Mở một thị trường mới thì rà luật bảo vệ dữ liệu của nước đó trước.
- **Đối chiếu theo luật khớp công ty của `prd/06` §4** (mã đăng ký > domain > tên + địa chỉ > tên; không gộp chỉ vì giống khi bỏ dấu). `country` chỉ thu hẹp phạm vi tìm; tên gần đúng chỉ dùng để **gợi ý**, không tự gán. Dòng không chắc hiện "Cần xác nhận" kèm 1–3 gợi ý. Kho hiện chưa có nguồn nào ghi `registry_id` ngoài mã số thuế Việt Nam, nên ở nước khác mã này chỉ dùng để người dùng xác nhận.
- Sau khi nhập hiện một dòng tóm tắt: N đã khớp · N cần xác nhận · N chưa có trong kho. Công ty chưa có trong kho vẫn được theo dõi: tin về họ hiện khi có trong các nguồn đang chạy. Muốn tìm ngay thì người dùng chạy một lượt nghiên cứu (tính hạn mức, §3.5); việc nhập danh sách không tự mở một lượt thu thập theo lịch (#3).

## 5. Chỉ số

- **Không có North Star trong hệ thống.** North Star do CPO tự kiểm chứng; sản phẩm không hiển thị và không tối ưu theo một con số North Star.
- **Cổng chất lượng (console):**
  - **Nghiên cứu → hành động:** % bản nghiên cứu dẫn tới ít nhất một Cơ hội được Mang đi trong 7 ngày. Dưới **30%** nghĩa là nghiên cứu chỉ để đọc.
- **Chỉ số khác biệt (console, chỉ theo dõi, không chặn; CPO, 03/12/2026):**
  - **Tỷ lệ nguồn riêng:** % kết luận và thẻ Cơ hội có ít nhất một trích từ dữ liệu RIGHTLY tự thu (nguồn đã khai trong sổ nguồn). Bản ghi `web_research` (§3.3) không tính. Trước đây là cổng 50%; nay chỉ theo dõi, vì web được phép trả lời. Đo để biết RIGHTLY dựa vào dữ liệu riêng tới đâu; không đặt mục tiêu cho tỷ lệ này.
- **Vận hành (console, đo từ ngày đầu):**
  - chi phí mỗi lượt nghiên cứu, gồm hỏi tiếp và kiểm lại giả thuyết;
  - thời gian từ lúc chạy tới báo cáo xong;
  - % hồ sơ công ty dẫn tới một Cơ hội được Mang đi trong 7 ngày.

Chưa đặt ngưỡng cho ba chỉ số vận hành; đo trước, chốt sau.

## 6. Thứ tự làm

### 6.1. Câu CPO đã chốt (03/12/2026)

Cả 8 câu đã chốt; cột phải ghi quyết định và nơi nó nằm trong hợp đồng.

| # | Câu hỏi | Quyết định |
|---|---|---|
| a | Nhà cung cấp nghiên cứu web và trần chi phí mỗi lượt? | **Chốt:** tạm tự tìm và đọc trang như script thu thập hiện có; SearXNG sau; tạm chưa đặt trần chi phí (§3.3, §3.5) |
| b | Trang web đọc trong lượt nghiên cứu có lưu vào kho không? | **Chốt:** có, nguồn gốc `web_research`, không tính là nguồn riêng (§3.3) |
| c | "Tỷ lệ nguồn riêng" thành chỉ số theo dõi thay vì cổng? | **Chốt:** theo dõi, không chặn; loại `web_research` khỏi phép đếm (§5) |
| d | Định dạng nhập danh sách công ty mục tiêu? | **Chốt:** dán nhanh + CSV/Excel, khoá đối chiếu dùng được mọi nước (§4.4) |
| e | Hồ sơ công ty tính cùng hạn mức với nghiên cứu mở? | **Chốt:** cùng hạn mức (§3.5) |
| f | Trần số giả thuyết đã lưu và ngân sách kiểm lại mỗi tuần cho mỗi người dùng? | **Chốt:** theo gói, mặc định cấu hình được (§3.5) |
| g | Trần số công ty mục tiêu, và nút "Theo dõi N công ty này" thêm hàng loạt? | **Chốt:** theo gói; thêm hàng loạt hỏi xác nhận một lần; (§4.1) |
| h | Kết luận về một thị trường mà kho RIGHTLY không có chuỗi thời gian hay sự kiện nào thì gắn nhãn "phân tích từ web"? | **Chốt:** có, áp cho mọi thị trường (§3.3) |

### 6.2. Thứ tự

1. **Agent RIGHTLY, cửa (d):** hồ sơ công ty trước khi liên hệ từ thẻ Cơ hội, kết thúc bằng Mang đi. Đây là chỗ gần tiền nhất.
2. **Ba cửa còn lại:** sheet tin, trang chủ đề, rồi tab Hỏi RIGHTLY với nghiên cứu web nhiều bước, thư viện, giả thuyết.
3. **Theo dõi:** bốn đối tượng; nhập danh sách công ty mục tiêu; "Thay đổi từ lần trước"; ngưỡng và bản tin (`prd/08` T1–T7); báo Zalo để sau (Q5). Nối sự kiện trên công ty mục tiêu thành ứng viên Cơ hội.
4. **Cơ hội ở quy mô:** xếp hạng chọn 10/ngày từ mọi sự kiện; vòng học từ Bỏ qua, trả lời, Mang đi.
5. **Thử với vài founder-seller trên offer thật**, rồi mới viết lại PRD và sổ yêu cầu (nhóm PIP về pipeline / trạng thái, RAD-029–032 về báo cáo giả thuyết).

## 7. Đã dựng trong prototype (01/12/2026; ba tab 02/12/2026)

Phần này là **lịch sử**, không phải luật hiện hành. Bản dựng 01/12/2026 và bản ba tab 02/12/2026 (`prd/08` §10) vẫn chạy trong `prototype/rightly.html`; **chưa có lần thử nào với người dùng thật**, nên chưa viết lại PRD hay sổ yêu cầu.

**Còn đúng với v0.3**

- Người miễn phí thấy **một thẻ ví dụ** dựng từ dữ liệu thật và nút **Dùng thử Solo**.
- Thiết lập một màn 3 câu: **Bạn bán gì · Bán cho ai · Khách của bạn đang dùng gì thay thế**.
- Danh sách tối đa **10 thẻ/ngày**, chia **Người đang hỏi** / **Công ty vừa có chuyện**. Chế độ dữ liệu thật chỉ có thẻ cấp công ty vì chưa có nguồn cộng đồng.
- Thẻ = 5 câu (Ai · Vì sao bây giờ · Đưa gì · Ở đâu · Cách tiếp cận) + "Còn N ngày" + bằng chứng; hành động **Mang đi** / **Bỏ qua**.
- Khối "RIGHTLY đã học được" ghi **"Chưa có lần thử nào"** cho tới khi có lần mang đi đầu tiên.
- Dữ liệu thật: bản 01/12/2026 có **10 công ty** (5 từ tin tuyển dụng CareerViet, 4 từ VietnamWorks, 1 từ quảng cáo đang chạy trong Thư viện quảng cáo Meta); bản hiện tại có **8 công ty** (5 CareerViet, 3 VietnamWorks), xem dòng prototype trong [`README.md`](../README.md). Hạn = hạn tin tuyển dụng, hoặc 30 ngày kể từ mẫu quảng cáo **mới nhất** bắt đầu chạy; quá hạn thì không thành cơ hội (vì vậy Cogover, Sunteco chỉ là tin). EmeSoft chỉ là tin vì họ bán ra nước ngoài, nơi bản dựng chưa có dữ liệu (giới hạn của bản dựng; với §2.2 v0.4, thẻ `web_research` có thể thành Cơ hội).
- Độ mạnh sự kiện, mức khớp, độ tin cậy của cơ hội thật là **ước lượng của người biên tập**, ghi nhãn ngay trên thẻ; tầng nguồn của cơ hội lấy theo bản khai nguồn (tin tuyển dụng, quảng cáo: Xám).
- Lời soạn là "chào thật": nói rõ người gửi là RIGHTLY, dẫn tín hiệu công khai, không nhận đã có kết quả, xin 15 phút demo, có đường từ chối lịch sự.
- Ô hỏi + 4 mẫu: Phân tích đối thủ · Phân khúc này có đáng vào? · Trend thật hay ồn? · Kiểm chứng giả thuyết.
- Modal kế hoạch trước khi chạy: từng bước gắn nhãn **Dữ liệu RIGHTLY** / **Web**, sửa được, bỏ chọn được các chip tin liên quan.
- Chạy nền; kết luận chỉ một trong ba: **Ủng hộ / Bác bỏ / Chưa đủ dữ liệu**.
- Nút **Đào sâu** có trên thẻ tin, thẻ chủ đề, trang công ty và thẻ Cơ hội.
- Ba tab làm lại 02/12/2026 theo `prd/08` §10: Cơ hội chia nhóm theo hạn, có "Để sau", hỏi kết quả sau 3 ngày; Theo dõi có "Thay đổi từ lần trước", tắt tiếng, bản tin; Hỏi RIGHTLY có mẫu từ hồ sơ, thư viện, báo cáo đếm nguồn mỗi phía.

**Dựng ngày 03/12/2026: hồ sơ công ty trước khi liên hệ (§3.2, §6.2 bước 1)**

- `scripts/research.mjs` chạy thật cho 8 công ty đang là Cơ hội: lấy câu trích gốc của tin tuyển dụng làm bằng chứng RIGHTLY, tìm qua `html.duckduckgo.com`, đọc trang của chính công ty theo `robots.txt`, lưu trang vào `data/research/` (`origin` = `web_research`), tổng hợp bằng `gemma-4-31B-it` (FPT AI).
- Câu nào không có câu trích nằm nguyên văn trong một đoạn của trang đã lưu thì bị bỏ; tên người chỉ giữ khi trang công ty nêu tên cạnh chức danh và không nằm trong lời nhận xét của khách hàng; mục công cụ chỉ giữ công cụ của bên thứ ba. `feed-check` kiểm lại từng câu trích.
- `web_research` có bản khai `config/sources/web_research.json` (kill switch, tên miền bị chặn, trần đọc). Lượt chạy là chạy thử; chưa có go/no-go PLT-025.
- Prototype: nút "Nghiên cứu công ty" trên thẻ Cơ hội và thẻ ví dụ, mở hồ sơ có nhãn gốc, cờ "chỉ có web", câu trích kèm link và ngày đọc, "Điều chưa biết", góc mở lời, Mang đi và Theo dõi.
- Giới hạn của bản dựng: chỉ đọc trang trên tên miền của chính công ty (chưa đọc báo chí); hồ sơ chạy sẵn bằng script, chưa chạy khi người dùng bấm; trần thời gian chỉ xét giữa hai trang.

**Đã cũ từ v0.3 (giữ làm dấu vết)**

- ~~"RIGHTLY chỉ trả lời trong dữ liệu đã thu. Câu ngoài phạm vi sẽ trả về 'Chưa đủ dữ liệu', kèm cách lấy thêm."~~ Sai: web được trả lời; "Chưa đủ dữ liệu" chỉ khi cả hai nguồn thiếu.
- ~~"Dữ liệu riêng trước, web sau"~~ như hai nguồn loại trừ. Nay là hai tầng bổ sung: web mở rộng, dữ liệu RIGHTLY chứng minh và tạo khác biệt.
- ~~"Khi bằng chứng chỉ là tin báo chí hoặc tin tuyển dụng, báo cáo ghi '0% từ người thật' và tính đó là nguồn thứ cấp."~~ Nay gốc là **Dữ liệu RIGHTLY / Web**; tin tuyển dụng, đấu thầu, quảng cáo do RIGHTLY thu là dữ liệu riêng.
- ~~"Không có dữ liệu riêng thì nói Chưa đủ dữ liệu, không lấp bằng web cho đẹp."~~ Bỏ; thay bằng luật nguồn §3.3.
- Hạn mức **3 lượt/tháng** (miễn phí) và **30 lượt/tháng** (Solo) là số của bản dựng, không phải số chốt.
- "Còn mở: bước 3 của §5" nay là bước 5 của §6.2.

Mọi số trong mục này là của bản dựng prototype, không phải số đo người dùng.
