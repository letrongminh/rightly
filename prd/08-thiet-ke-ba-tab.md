# Thiết kế lại: Hỏi RIGHTLY, Cơ hội, Theo dõi

**Phiên bản:** 0.3 · **Ngày:** 03/12/2026 (H4: thị trường mặc định lấy từ hồ sơ, không cứng Việt Nam, theo tiền đề thị trường toàn cầu) · **Trạng thái:** đã qua outside voice (§9), CPO đã chốt §6 ngày 01/12/2026. Đã dựng vào prototype ngày 02/12/2026 (§10). `prd/05` v0.3 (02/12/2026) thay luật nguồn và nhãn hành động ở §4.1, H3, H5, H10, H11 của tài liệu này; Q4 giữ cách đếm nguồn, nhãn gốc theo `prd/05` §3.3.
**Bằng chứng:** [`../research/R09-ux-ba-tab.md`](../research/R09-ux-ba-tab.md) (đối thủ, hành vi người dùng, hiện trạng).
**Liên quan:** [`05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md) (hợp đồng Cơ hội, Agent RIGHTLY và Theo dõi; tài liệu này **không đổi** các luật trong đó, trừ các điểm ghi ở §6) · [`07-feed-va-goi-su-dung.md`](07-feed-va-goi-su-dung.md) §9 (Hỏi RIGHTLY, Đào sâu, Theo dõi dùng chung dữ liệu) · [`00-brand.md`](00-brand.md) (giọng, không đổi).

Đây là đề xuất thiết kế, không phải PRD. Nó nói mỗi tab trả lời việc gì, màn đầu tiên trông thế nào, và cái gì phải đúng. Câu chữ trong khung vẽ là chữ minh hoạ, không phải dữ liệu thật.

## 1. Vì sao làm lại

Hôm nay đã có feed dựng từ sự kiện có kiểu, câu chuyện gộp và tìm kiếm theo nội dung. Ba tab còn lại thì chưa ([R09](../research/R09-ux-ba-tab.md) §4):

- **Hỏi RIGHTLY** là một màn trống. Người dùng không biết RIGHTLY biết gì, chưa thấy một bản phân tích nào, và không tìm lại được câu đã hỏi.
- **Cơ hội** phải qua 3 màn mới tới thẻ đầu tiên. Danh sách không xếp theo độ gấp, và không có điểm kết thúc.
- **Theo dõi** thực chất là trang cài đặt. Nó không trả lời câu "từ lần trước tới giờ, cái tôi theo dõi có gì đổi".

## 2. Nguyên tắc chung cho cả ba tab

1. **Một tab, một việc, một câu hỏi ở đầu màn.**
   - Cơ hội: "Hôm nay nên liên hệ ai?"
   - Hỏi RIGHTLY: "Điều tôi đang nghĩ có đúng không?"
   - Theo dõi: "Có gì đổi ở thứ tôi quan tâm?"
2. **Màn đầu tiên là nội dung, không phải giải thích.** Gộp băng "dữ liệu chụp ngày…" thành một chip một dòng, bấm vào thì mở chi tiết; nội dung băng giữ nguyên. **Không gọi là "Hôm nay" khi dữ liệu không phải của hôm nay:** tiêu đề nhóm lấy từ tuổi của ảnh chụp ("Hôm nay" chỉ khi chụp trong ngày, còn lại "Từ 1/12 · 3 ngày trước"). Gợi ý cài app chỉ hiện sau lần Mang đi đầu tiên (lúc đó mới có lý do), và không hiện trong màn đầu. Các quy tắc theo tuổi ảnh chụp chỉ áp cho prototype; bản thật dùng dữ liệu liên tục.
3. **Bằng chứng phải soi được, không chỉ để trấn an.** Người dùng tin link kể cả khi link sai và hiếm khi mở nguồn; khoảng 1/4 trích dẫn của công cụ AI không đỡ được câu đi kèm ([R09](../research/R09-ux-ba-tab.md) §3.2). Một đoạn trích đặt cạnh ý chỉ là **nhãn**, nó còn làm người đọc tin hơn, nên không được coi là đã kiểm chứng. Vì vậy mỗi bằng chứng phải có:
   - đoạn trích là **đúng câu gốc** chứa sự kiện, cụm kích hoạt được đánh dấu (không tóm tắt lại);
   - **chip loại nguồn** (tin tuyển dụng · quảng cáo · báo · người thật trên mạng xã hội) và ngày của chính nó;
   - trên thẻ: **cơ cấu loại nguồn** của toàn bộ bằng chứng (ví dụ "1 tin tuyển dụng"), để một tin đơn lẻ không trông như cả thị trường đồng ý;
   - nếu có bằng chứng ngược chiều thì hiện **một dòng ngược chiều**.
4. **Ít mà đúng, có điểm kết thúc.**
   - Mỗi hàng việc có trạng thái "xong" ("Hết Cơ hội hôm nay", "Không có gì đổi từ thứ Hai").
   - Ít có thể là bình thường. Một nhà cung cấp tự công bố rằng chỉ 19–31% công ty trong mẫu của họ có tín hiệu trong một quý ([R09](../research/R09-ux-ba-tab.md) §3.1); số này chưa kiểm chứng và không áp được cho từng ngày.
   - Nhưng "ít" **không được che lỗi nguồn**. Trạng thái trống luôn kèm bảng trạng thái từng nguồn: tên nguồn · lần đọc thành công gần nhất · số tin · lỗi. Câu chữ tách rõ "đã đọc, không có gì khớp" với "nguồn đang lỗi".
5. **Một quyết định mỗi thẻ, trong tầm ngón cái.** Ở 390px, nút chính nằm ở nửa dưới thẻ, cao tối thiểu 44px.
6. **Cùng một đối tượng, cùng một bộ hành động ở mọi nơi.** Công ty hay sản phẩm luôn có **Theo dõi · Đào sâu**. Có Cơ hội thì thêm **Mang đi**. Trang thực thể (`#e-…`) là nơi gom tất cả.
7. **Không có số việc phải làm trên tab** (`prd/05` §2.3: "không có số việc phải làm"). Prototype hiện đang hiện số trên tab Cơ hội, nên phải bỏ (Q6).
   - Mỗi tab chỉ có **một chấm** khi có thứ mới kể từ lần mở trước: Cơ hội mới, thay đổi mới, bản phân tích chạy xong.
   - Tóm tắt số nằm trong trạng thái "xong" của tab, ví dụ "đã mang đi 3 · để sau 1".
8. **Một mã thực thể cho cả ba tab, có chặn liên hệ lặp.** Công ty đã được Mang đi trong 14 ngày qua thì **không vào lại hàng Cơ hội**. Nó chỉ hiện dòng lịch sử "Bạn đã tiếp cận 3 ngày trước" (`prd/05` §2.4) ở Theo dõi và trang thực thể. 14 ngày là mặc định cấu hình được (`prd/06`).
9. **Hôm nay và Cơ hội chia việc rõ:** Hôm nay cho biết **điều gì đã xảy ra** trên thị trường; Cơ hội cho biết **hôm nay nên liên hệ ai**. Hôm nay chỉ dẫn sang Cơ hội qua dải "N cơ hội mới" đã có.

## 3. Cơ hội — "Hôm nay nên liên hệ ai?"

### 3.1. Việc của người dùng

Đọc lý do, chọn lời, mang đi gửi ở nơi của mình, nhanh. **Giả thuyết thiết kế** (chưa có số đo; R09 §3.4 chỉ cho thấy người bán thiếu thời gian, không cho con số mỗi thẻ): một thẻ quyết được trong khoảng 30 giây. Con số này phải đo ở buổi thử với founder-seller (`prd/05` §6.2 bước 5) bằng chỉ số "thời gian tới lần Mang đi đầu" ở §7. Hợp đồng [`05`](05-co-hoi-va-hoi-rightly.md) §2 giữ nguyên: thẻ 5 câu, Mang đi, trạng thái tự suy ra, không có bảng pipeline.

### 3.2. Màn đầu (390px)

```
┌──────────────────────────────────┐
│ Cơ hội              [Bán RIGHTLY▾]│
│ Từ 1/12 · 3 sắp hết hạn · 4 khác │  ← tiêu đề theo tuổi ảnh chụp
├──────────────────────────────────┤
│ SẮP HẾT HẠN                      │
│ ┌──────────────────────────────┐ │
│ │ GT  Global Technology Sol.   │ │
│ │ Khớp: bán cho đội SaaS B2B   │ │  ← điều bạn đã khai (bắt buộc)
│ │ Tuyển Sales B2B – ERP        │ │  ← vì sao bây giờ (1 dòng)
│ │ “…tự tìm doanh nghiệp cần…”  │ │  ← đúng câu gốc
│ │ [Tin tuyển dụng] CareerViet ·│ │  ← chip loại nguồn, ngày
│ │ 24/11 · hạn thật: còn 2 ngày │ │  ← loại hạn
│ │ Ước lượng của biên tập: Khớp │ │  ← nhãn khi xếp theo ước lượng
│ │ ── Lời mở đầu (1/3) ──────── │ │
│ │ Chào anh/chị phụ trách…      │ │
│ │ [Mang đi → LinkedIn] Để sau  │ │  ← nút ghi kênh (câu "Ở đâu")
│ │                      Bỏ qua  │ │  ← mở 1 chạm chọn lý do
│ └──────────────────────────────┘ │
│ TUẦN NÀY                         │
│ …                                │
│ ─ RIGHTLY đã học được (0 lần) ─  │
└──────────────────────────────────┘
```

### 3.3. Thay đổi so với bản đang có

| # | Đổi | Vì sao |
|---|---|---|
| C1 | **Chia nhóm theo độ gấp, tách loại hạn:** "Sắp hết hạn (≤ 3 ngày)" **chỉ gồm hạn thật** (hạn tin tuyển dụng). Hạn suy ra (30 ngày từ quảng cáo mới nhất, `prd/07` §5) ghi "cửa sổ gợi ý", không vào nhóm gấp. Trong nhóm xếp theo điểm prototype đang dùng; điểm này dựa trên ước lượng của người biên tập, nên thẻ mang nhãn ước lượng | Hiện nay thẻ còn 2 ngày đứng sau thẻ còn 28 ngày; không được báo gấp bằng một hạn tự suy ra |
| C2 | **Lời soạn nằm ngay trên thẻ** (lời đầu tiên, có nút chuyển 1/3). Mang đi được ngay từ danh sách. Thẻ trong danh sách phải có dòng **"Khớp: <đúng một điều bạn đã khai>"** (`prd/05` §2.2). Nút chính ghi kênh ("Mang đi → LinkedIn", lấy từ câu "Ở đâu"). **Bỏ qua** mở một chạm chọn lý do (không đúng khách · đã liên hệ · sai thời điểm · khác), như `prd/05` §2.3 | Bỏ một lần bấm cho việc chính mà vẫn giữ đủ hợp đồng. Chi tiết 5 câu vẫn mở được |
| C3 | **Thêm "Để sau"** (ẩn thẻ tới sáng mai, hoặc chọn ngày trước hạn). "Để sau" không phải một cột hay trạng thái hiển thị | Superhuman: hôm nay, ngày khác, hay xong. **Cần CPO chốt (Q2)**, vì `prd/05` §2.3 chỉ có Mang đi và Bỏ qua |
| C4 | **Trạng thái kết thúc:** quyết hết thì hiện "Đã xem hết Cơ hội từ ảnh chụp 1/12", kèm tóm tắt (đã mang đi 3, để sau 1). Không có thẻ nào thì hiện bảng trạng thái từng nguồn (§2 nguyên tắc 4), tách "đã đọc, không khớp" với "nguồn lỗi" | Có điểm kết thúc, và không che lỗi nguồn |
| C5 | **Rút ngắn đường vào:** sau màn 3 câu, đi thẳng tới danh sách. Hoạt cảnh "Đang tìm" thu thành một dòng trạng thái trên đầu danh sách, thẻ hiện dần | Hiện phải qua 3 màn |
| C6 | **Hỏi kết quả 3 ngày sau khi Mang đi:** một dòng trên thẻ đã mang đi, ví dụ "Họ trả lời chưa? Có · Chưa". Kết quả này nuôi khối "RIGHTLY đã học được" | `prd/05` §2.4: ưu tiên tự phát hiện, tự khai là dự phòng. Không có câu trả lời thì không học được |
| C9 | **Chặn liên hệ lặp** theo §2 nguyên tắc 8 | `prd/05` §2.4 chống tiếp cận lặp |
| C7 | **"RIGHTLY đã học được" lên đầu** khi đã có ≥ 5 lần thử, dạng một dòng có mẫu số. Dưới 5 lần thì giữ ở cuối | `prd/05` §2.5 |
| C8 | **Gom theo loại tín hiệu** dạng chip lọc (Đang tuyển đội bán · Đang chạy quảng cáo · Vừa gọi vốn), lấy từ `event_type` | Học từ "plays" của Unify/UserGems, nhưng chỉ lọc, không tự gửi |

### 3.4. Không làm

Không gửi hộ, không chuỗi gửi tự động, không bảng Kanban, không đếm "việc phải làm" ngoài huy hiệu số thẻ chưa quyết.

## 4. Hỏi RIGHTLY — "Điều tôi đang nghĩ có đúng không?"

### 4.1. Việc của người dùng

Kiểm một ý định bán (đối thủ, phân khúc, xu hướng, giả thuyết) bằng bằng chứng thật, rồi quyết có làm hay không. Luật nguồn, an toàn và kết luận của Agent RIGHTLY ở [`05`](05-co-hoi-va-hoi-rightly.md) §3; tài liệu này không chép lại. Tab Hỏi RIGHTLY là một cửa của cùng agent.

### 4.2. Màn đầu (390px)

```
┌──────────────────────────────────┐
│ Hỏi RIGHTLY                      │
│ ┌──────────────────────────────┐ │
│ │ Hỏi về đối thủ, phân khúc…   │ │
│ └──────────────────────────────┘ │
│ BẮT ĐẦU TỪ ĐIỀU BẠN ĐÃ KHAI      │
│ • ChatGPT for Sales mạnh, yếu ở  │  ← mẫu điền sẵn từ hồ sơ
│   đâu với khách của tôi?         │
│ • Công ty AI đang tuyển đội bán  │
│   có đáng tập trung không?       │
│ RIGHTLY ĐANG CÓ                  │
│ 44 tin · 3 chủ đề · 6 nguồn · 1/12│  ← cho biết có gì để hỏi
│ BẢN PHÂN TÍCH CỦA BẠN            │
│ (trống) → Xem một bản mẫu        │  ← bản mẫu dựng từ dữ liệu thật
└──────────────────────────────────┘
```

### 4.3. Thay đổi so với bản đang có

| # | Đổi | Vì sao |
|---|---|---|
| H1 | **Mẫu điền sẵn từ hồ sơ** (đối thủ đã khai, nhóm khách đã khai) thay cho 4 chip chung chung. Bốn loại mẫu giữ nguyên | Bắt đầu từ chính câu hỏi của người dùng |
| H2 | **"RIGHTLY đang có":** một dòng đếm tin, chủ đề, nguồn, ngày chụp; bấm thì ra danh sách nguồn | Người dùng phải biết RIGHTLY biết gì trước khi hỏi |
| H3 | **Bản phân tích mẫu** dựng từ dữ liệu thật hiện có, ghi nhãn "Bản mẫu". Phải tuân đủ luật `prd/05` §3.3; thiếu dữ liệu riêng thì bản mẫu dựa vào web, mỗi ý gắn cờ "chỉ có web"; chỉ ghi "Chưa đủ dữ liệu" khi cả hai nguồn đều thiếu | Cho thấy kết quả trông thế nào trước khi tiêu một lượt |
| H4 | **Làm rõ ngay trong modal kế hoạch**, không thêm màn: các điểm mơ hồ thành ô chọn có sẵn giá trị mặc định ("Thị trường: {thị trường trong hồ sơ} ▾ · Khách: SME ▾"; hồ sơ chưa khai thị trường thì ô này để trống và bắt chọn), người dùng xác nhận một lần | ChatGPT deep research có thể hỏi lại trước khi chạy; trên điện thoại, thêm màn là thêm ma sát |
| H5 | **Báo cáo theo khuôn cố định:**<ul><li>kết luận kèm **đếm nguồn mỗi phía** ("4 nguồn ủng hộ · 1 ngược · 2 chưa rõ"), **không hiện phần trăm đồng thuận**;</li><li>**giữ tỷ lệ nguồn gốc** Dữ liệu RIGHTLY / Web mà `prd/05` §3.3 bắt buộc;</li><li>mỗi ý kèm đoạn trích đúng câu gốc, chip loại nguồn, ngày, cờ "chỉ có web";</li><li>có mục "điều gì làm kết luận này sai" và mục lục.</li></ul> | Consensus bị chê vì phần trăm đồng thuận che sắc thái và thiên lệch mẫu. Tỷ lệ nguồn gốc là cam kết trung thực của sản phẩm, phải giữ |
| H6 | **Hỏi tiếp trong cùng luồng** (giữ ngữ cảnh, mỗi lần hỏi tiếp tính một lượt) | Perplexity, ChatGPT |
| H7 | **Thư viện "Bản phân tích của bạn":** danh sách các lần đã chạy, mỗi bản có trạng thái Đang chạy, Xong hoặc Đang theo dõi | Hiện không tìm lại được |
| H8 | **Phân tích đối thủ ra thẻ đối thủ cố định** (đang làm gì, mạnh, yếu với khách của bạn, bằng chứng), lưu được và cập nhật hằng tuần qua Theo dõi | Battlecard của Klue/Crayon |
| H9 | **Hạn mức hiện ở bước kế hoạch, không ở màn đầu** ("Lượt này dùng 1/3 lượt tháng này"). Hết lượt thì màn đầu nói rõ, và vẫn cho dùng thư viện, giả thuyết đã lưu, bản mẫu | Giá trị trước, giới hạn sau |
| H11 | **Ba trạng thái đầu phải thiết kế riêng:**<ul><li>chưa khai hồ sơ: khai đối thủ ngay tại chỗ bằng một ô, không đẩy sang Cơ hội;</li><li>chưa có dữ liệu riêng: nói rõ RIGHTLY chưa có gì về chủ đề này; agent vẫn tìm web và gắn cờ "chỉ có web";</li><li>hết lượt: như H9</li></ul> | Hồ sơ hiện khai ở màn 3 câu của Cơ hội; người vào Hỏi RIGHTLY trước sẽ chỉ thấy mẫu chung |
| H10 | **Ra hành động:** kết luận chỉ ra nhóm khách thì có nút "N công ty có thể thành Cơ hội". Giả thuyết đáng theo dõi thì có "Theo dõi giả thuyết này" | `prd/05` §3.3, mục "Ra hành động" |

## 5. Theo dõi — "Có gì đổi ở thứ tôi quan tâm?"

### 5.1. Việc của người dùng

Biết ngay khi đối thủ, công ty hay giả thuyết mình quan tâm có thay đổi đáng kể, và không bị làm phiền khi không có gì.

### 5.2. Màn đầu (390px)

```
┌──────────────────────────────────┐
│ Theo dõi                         │
│ 3 thay đổi từ thứ Hai     [Đã xem]│
├──────────────────────────────────┤
│ ChatGPT for Sales · đối thủ      │
│ 3 tin mới · mới nhất 29/11 ›     │  ← mở ra từng tin, có link, ngày
│ “OpenAI just put Apollo, Clay…”  │
│ [X] @bretonwill · 28/11          │
│ Vì sao báo: đối thủ bạn đã khai  │
│                       [Tắt tiếng]│
├──────────────────────────────────┤
│ Giả thuyết: “Công ty AI tuyển    │
│ đội bán cần tìm khách”           │
│ Ủng hộ · +2 nguồn mới (VNW)      │
├──────────────────────────────────┤
│ ĐANG THEO DÕI (6)                │
│ Đối thủ 3 · Công ty 2 · Giả thuyết 1│
│ BÁO CHO TÔI: Bản tin sáng 7:00 · │
│ Zalo khi: đối thủ ra mắt, gọi vốn│
│ Sản phẩm của bạn ›               │  ← hồ sơ thu thành một dòng
└──────────────────────────────────┘
```

Khung trên là ví dụ; bản đầu chỉ có bản tin, Zalo để sau (Q5); chưa liệt kê đủ bốn loại đối tượng, đủ ở [`05`](05-co-hoi-va-hoi-rightly.md) §4.1.

### 5.3. Thay đổi so với bản đang có

| # | Đổi | Vì sao |
|---|---|---|
| T1 | **Đầu trang là "Thay đổi từ lần trước"**, gộp theo thực thể (dùng câu chuyện gộp đã có). Mỗi dòng có "Vì sao báo". Con số gộp ("3 tin mới") luôn mở ra được thành từng tin, mỗi tin có link và ngày (`AGENTS.md` §7); không có con số nào không truy được | Owler Daily Snapshot. Hiện Theo dõi không trả lời câu này |
| T2 | **Không có gì đổi là một trạng thái hợp lệ:** "Không có gì đổi từ thứ Hai. RIGHTLY đã đọc N tin mới" | `prd/05` §3.4: "Không đổi" là kết quả hợp lệ |
| T3 | **Đối thủ đã khai tự vào danh sách theo dõi**, ghi nhãn "từ hồ sơ của bạn", bỏ được. Mặc định chỉ vào "Thay đổi từ lần trước" và bản tin, **không báo Zalo** | Hiện đối thủ đã khai không được theo dõi; tự theo dõi không được tự sinh thêm thông báo |
| T4 | **Hai nhịp báo, một nút chỉnh chính:** bản tin (tóm tắt, mặc định 1 lần/ngày) và báo Zalo ngay (bản đầu: để sau, Q5). Báo Zalo **chỉ cho các loại sự kiện người dùng tích chọn** (danh sách lấy từ `config/event_types.json`); đây là chỗ duy nhất phải chọn theo loại | Owler: Daily Snapshot + Instant Insight cho 15 loại sự kiện (Wikipedia; blog Owler 2021 ghi 17). Founder không làm việc cấu hình trên điện thoại |
| T5 | **Mỗi mục có Tắt tiếng (7 ngày hoặc hẳn)**, có nút hoàn tác ngay sau khi bấm và dòng "đã tắt tiếng tới 8/12" luôn hiện trên mục đó. Bỏ "Chỉ báo khi…" theo từng mục (gộp vào T4) | Feedly AI. Bằng chứng "báo nhiều thì bị tắt" đến từ tin tức và y tế, không phải phần mềm B2B ([R09](../research/R09-ux-ba-tab.md) §3.3), nên chỉ dùng làm định hướng |
| T6 | **Hồ sơ "Sản phẩm của bạn" thu thành một dòng** ở cuối, mở ra để sửa. Hồ sơ vẫn là nguồn cho "Liên quan tới bạn" | Hiện hồ sơ chiếm màn đầu |
| T7 | **Trần báo là mặc định cấu hình được** (`prd/06`): bản tin 1 lần/ngày; Zalo tối đa 3 lần/ngày; giả thuyết 1 lần/tuần | Không tự đặt giới hạn cứng ngoài 10 điều không thể thương lượng |

## 6. Quyết định cần CPO chốt

**CPO đã chốt ngày 01/12/2026:**
- Q1: giữ 4 tab.
- Q2, Q3, Q6, Q7: duyệt cả bốn; `prd/05` §2.3–2.4 đã sửa theo.
- Q4: đếm nguồn mỗi phía.
- Q5: **để sau**. Đợt này Theo dõi chỉ làm "Thay đổi từ lần trước" và bản tin; T4 chỉ còn phần bản tin.

| # | Câu hỏi | Đề xuất | Đụng tới |
|---|---|---|---|
| Q1 | Giữ đủ 4 tab và tên tab hiện tại? | **Giữ.** Chỉ đổi nội dung bên trong | Quyết định UX ngày 30/11 (4 tab) |
| Q2 | Thêm "Để sau" vào Cơ hội (C3)? | **Thêm**, dạng hẹn lại, không thành cột hay trạng thái hiển thị | `prd/05` §2.3 |
| Q3 | Hỏi kết quả 3 ngày sau khi Mang đi (C6)? | **Có**, một dòng, bỏ qua được | `prd/05` §2.4 (tự khai là dự phòng) |
| Q4 | Báo cáo Hỏi RIGHTLY hiện đếm nguồn mỗi phía, không hiện phần trăm đồng thuận (H5)? Tỷ lệ nguồn gốc "từ người thật / từ web" vẫn giữ | **Đếm nguồn**; không sửa câu nào của `prd/05` §3.2 (từ v0.3 là §3.3) | `prd/05` §3.2, nay §3.3 |
| Q5 | Báo Zalo ngay theo loại sự kiện (T4) có nằm trong bản đầu không? | **Có trong prototype** (mô phỏng); bản thật cần Zalo OA và phụ thuộc D7 | `ROADMAP.md` §6 D7 |
| Q6 | Bỏ số trên tab Cơ hội (prototype đang hiện số), chỉ còn một chấm "có mới"? | **Bỏ số**, đúng câu "không có số việc phải làm" của `prd/05` §2.3 | `prd/05` §2.3; prototype hiện tại |
| Q7 | Công ty đã Mang đi trong 14 ngày không vào lại hàng Cơ hội (C9)? | **Có**, 14 ngày là mặc định cấu hình được | `prd/05` §2.4 |

## 7. Đo thế nào

Không có North Star trong hệ thống ([`05`](05-co-hoi-va-hoi-rightly.md) §5). Các chỉ số dưới đây chỉ hiện ở console nội bộ:

| Tab | Chỉ số | Dấu hiệu xấu |
|---|---|---|
| Cơ hội | % thẻ được quyết (Mang đi, Để sau, Bỏ qua) trong ngày; thời gian từ mở tab tới lần Mang đi đầu | Dưới 50% thẻ được quyết: thẻ chưa đủ rõ |
| Cơ hội | % lần Mang đi có câu trả lời "Có/Chưa" sau 3 ngày | Dưới 30%: không học được |
| Hỏi RIGHTLY | % bản phân tích được mở lại hoặc chuyển thành Theo dõi / Cơ hội trong 7 ngày | Trùng với cổng "Nghiên cứu → hành động" của `prd/05` §5 |
| Theo dõi | % thay đổi được xem; số lần Tắt tiếng trên 100 lần báo | Tắt tiếng nhiều: báo sai thứ |
| Hỏi RIGHTLY | Chi phí mỗi lượt, gồm hỏi tiếp và bản mẫu; chi phí kiểm lại hằng tuần (giả thuyết, thẻ đối thủ) mỗi người dùng | `prd/05` §5 yêu cầu đo chi phí từ ngày đầu; hỏi tiếp và kiểm lại là hai thứ nhân chi phí lớn nhất |

## 8. Làm vào prototype theo thứ tự

0. **Lớp trung thực trước bố cục:** tiêu đề theo tuổi ảnh chụp, bảng trạng thái nguồn khi trống, dòng "Khớp", chip loại nguồn, tách loại hạn, bỏ số trên tab (nếu CPO chốt Q6).
1. **Cơ hội:** C1, C2, C4, C5, C9, rồi C3 và C6 nếu CPO chốt Q2 và Q3.
2. **Theo dõi:** T1, T2, T3, T6, rồi T4, T5 và T7.
3. **Hỏi RIGHTLY:** H1, H2, H9, H7, H3, rồi H5, H4, H6, H8 và H10.

Mỗi bước kiểm như mọi thay đổi prototype (`AGENTS.md` §3): ảnh 390px, 1440px và tối; console sạch; feed-check.

Dữ liệu thật vẫn theo luật `AGENTS.md` §7. Bản phân tích mẫu, "Thay đổi từ lần trước" và các thẻ đều dựng từ tin có link và ngày; thiếu nguồn thì ẩn kèm ghi chú.

## 9. Outside voice (01/12/2026)

`console-neo-fci/DeepSeek-V4.1-Flash`, chỉ đọc, đọc bản 0.1: 5 P1, 7 P2, 4 P3. Claude kiểm từng điểm với `prd/05`, `AGENTS.md` và R09; **nhận hết**, đã sửa vào bản 0.2:

- **P1:**
  - đoạn trích đặt cạnh ý chỉ là nhãn, nó còn làm người đọc tin hơn chứ không phải đã kiểm chứng → nguyên tắc 3;
  - "ít là bình thường" có thể che lỗi nguồn, và chữ "Hôm nay" sai khi ảnh chụp cũ → nguyên tắc 2 và 4, C4;
  - huy hiệu số trái `prd/05` §2.3 → nguyên tắc 7, Q6;
  - H5 bỏ nhầm tỷ lệ nguồn gốc mà `prd/05` §3.2 bắt buộc → H5, Q4;
  - thẻ trong danh sách thiếu dòng "Khớp" bắt buộc theo `prd/05` §2.2 → C2.
- **P2:**
  - thiếu chặn liên hệ lặp → nguyên tắc 8, C9, Q7;
  - con số gộp không truy được tới từng tin → T1;
  - Hỏi RIGHTLY thiếu các trạng thái chưa khai hồ sơ, chưa có dữ liệu, hết lượt → H11, H9;
  - "30 giây" bị trình bày như số liệu → thành giả thuyết cần đo (§3.1);
  - Mang đi không ghi kênh, Bỏ qua không có lý do → C2;
  - hỏi lại thêm màn → gộp vào modal kế hoạch (H4);
  - quá nhiều nút chỉnh thông báo, tắt tiếng không hoàn tác được → T4, T5, T3.
- **P3:**
  - chưa chia việc giữa Hôm nay và Cơ hội → nguyên tắc 9;
  - hạn suy ra từ quảng cáo bị xếp vào nhóm gấp → C1;
  - thiếu chỉ số chi phí → §7;
  - R09 cần ghi chú nguồn rõ hơn (Reuters dẫn lại qua bên thứ hai, Owler 15/17 loại, tên bài arXiv) → đã sửa trong R09.

## 10. Đã dựng trong prototype (02/12/2026)

Ba phiên opencode chạy song song, mỗi phiên một worktree. Claude gộp, kiểm, sửa. **Chưa thử với người dùng thật.**

- **Bước 0 và Cơ hội:** C1–C9 và Q6 đã có. "Hỏi kết quả sau 3 ngày" (C6) chỉ hiện sau 3 ngày mô phỏng (Prototype › Sang ngày mới).
- **Theo dõi:** T1, T2, T3, T5, T6, T7 và phần bản tin của T4. Báo Zalo theo loại sự kiện chưa làm (Q5).
- **Hỏi RIGHTLY:** H1, H2, H3, H4, H5, H6, H7, H9, H10, H11. H8 (thẻ đối thủ cập nhật hằng tuần) chưa làm.
- **Sửa khi kiểm:**
  - Theo dõi đếm và liệt kê từng tin của câu chuyện nhiều tin, không còn "+2 link";
  - "RIGHTLY đang có" không đếm khối X cũ đã bỏ;
  - bản mẫu ghi đúng loại nguồn (trang của hãng, người thật trên X) và tỷ lệ nguồn gốc;
  - `ageDays` tính theo ngày lịch giờ Việt Nam. Trước đó tuổi tin bị thiếu một ngày khi tin đăng giữa ngày, ví dụ "Cập nhật 30/11" hiện "hôm nay".
