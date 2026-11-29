# Hướng đi v2 — Kiến trúc & lộ trình sau khi chốt lại định vị

> 📦 **TÀI LIỆU LƯU TRỮ — KHÔNG CÒN HIỆU LỰC.** Bản định hướng v2 (28/11/2026). Nội dung còn giá trị đã được rút gọn vào [`../PRD.md`](../PRD.md) (§5, §12, §13.1, §15) và [`../08-kien-truc-2.2-gop.md`](08-kien-truc-2.2-gop.md). Bản trước nó: [`01-danh-gia-huong-di.md`](01-danh-gia-huong-di.md).

**Ngày:** 28/11/2026 · **Thay thế:** phần §6 và §9 của [`01-danh-gia-huong-di.md`](01-danh-gia-huong-di.md)

Định vị đã chốt lại:

> **Chọn nhanh.** Người bán và người mua nhận tín hiệu nhanh nhất, kèm **next-best-action** hiệu quả nhất. Discovery & crawl sâu là engine mặc định. Bán lớp phán đoán, lớp học, lớp validator sản phẩm/dịch vụ, và lớp tri thức GTM — trên cả thị trường toàn cầu lẫn local. Xây lớp data (CRM / Customer 360) để giữ pipeline và deal. Không đặt trần tăng trưởng.

---

## 0. Cái gì đổi so với bản đánh giá trước

Tôi rút lại ba điểm, giữ nguyên bốn điểm.

| Điểm | Trước | Nay |
|---|---|---|
| **Đối thủ đã có Kite/Octolens** | "Khoảng trống không tồn tại" → coi như lý do không làm | **Rút lại.** Đối thủ tồn tại không phải lý do để không làm. Câu hỏi đúng là: *công việc đó đang được làm dở đến mức nào?* — và câu trả lời là **dở**: cả Kite lẫn Octolens đều lấy **bài đăng/câu mention làm đối tượng trung tâm** của UX; người dùng thì cần **quyết định trong 10 phút tới**. Đó là khe thật |
| **Crawl là commodity, đừng tự crawl** | Khuyên bỏ vai trò crawler, làm lớp phán đoán bên trên | **Rút lại.** Đúng như anh nói: crawl sâu là **engine** của lớp intelligent. Lớp phán đoán mọc trên dữ liệu nông của người khác chỉ là wrapper mỏng. Sở hữu crawl là điều kiện để phán đoán **không copy được** |
| **Trần mật độ theo ngách** | Đề nghị đặt trần, bán theo kiểu "chỉ 5 khách/ngách" | **Rút lại phần "đặt trần".** Không xây trần là đúng — nhưng phải **đo độ trùng lặp**, vì rủi ro vẫn còn (xem §6.3) |
| **Hào phải fund bằng ghi tay** | Vấn đề: vòng học phụ thuộc người dùng ghi tay | **Rút lại cách sửa.** CRM pipeline **chính là** cơ chế fund vòng học: khi pipeline sống trong sản phẩm, dữ liệu outcome là **phụ phẩm của công việc người dùng vốn đã làm**. Đây là cách đúng — xem §2 |
| Không có app | Vấn đề | **Giữ.** Đã xác nhận: chỉ có prototype. Đây vẫn là khoảng cách lớn nhất tới beta |
| Kinh tế đơn vị | Không đóng ở $19–49 | **Giữ** — và hướng mới làm nó *bắt buộc* phải sửa (§6.2) |
| Giấy phép nền tảng | Reddit/X là nút thắt | **Giữ** — và nó chuyển từ "rủi ro" thành **workstream chiến lược** (§6.1) |
| Vision ba chữ "nhất" mâu thuẫn | Vấn đề | **Đã được giải.** "Chọn nhanh + NBA" là **một** thesis, không phải ba. Tốt hơn bản cũ của tôi |

---

## 1. Thesis mới, phát biểu cho đo được

Câu "chọn nhanh + next-best-action" chỉ có giá trị nếu dịch được thành một nguyên tắc thiết kế và ba con số.

### Nguyên tắc thiết kế: **đối tượng trung tâm là QUYẾT ĐỊNH, không phải BÀI ĐĂNG**

Đây là chỗ đánh bại Kite/Octolens mà không cần tạo category mới. Cùng một dữ liệu, khác trọng tâm:

| | Kite / Octolens | Sản phẩm này |
|---|---|---|
| Đơn vị trung tâm của UI | Một **mention** / một **bài** | Một **quyết định**: *nên làm gì, với ai, lúc này* |
| Câu hỏi người dùng trả lời | "Có ai nhắc đến tôi không?" | "Trong 10 phút tới tôi nên làm gì?" |
| Kết thúc một phiên | Người dùng đã **đọc** xong | Người dùng đã **quyết** xong |
| Thước đo thành công | Coverage, số mention | **Thời gian tới quyết định**, tỷ lệ chấp nhận NBA |

Đây cũng chính là nỗi đau mà PRD của anh đã tự phát hiện: *"mở hồ sơ khách tiềm năng rồi thoát ra"*. Người dùng không thiếu thông tin — họ thiếu **một quyết định tự tin**. UX thắng không phải bằng đồ hoạ đẹp hơn, mà bằng **rút ngắn khoảng cách từ "thấy tín hiệu" tới "đã hành động" xuống còn một quyết định**.

### Ba con số thay cho North Star mơ hồ

| Chỉ số | Định nghĩa | Vì sao |
|---|---|---|
| **Time-to-decision** (TTD) | Từ lúc tín hiệu xuất hiện → lúc người dùng chấp nhận/bỏ qua NBA | Đây là "**chọn nhanh**". Đo bằng phút, không bằng ngày |
| **NBA acceptance** | % NBA được chấp nhận (người dùng bấm làm) | Đo được chất lượng phán đoán **trước** khi có doanh thu |
| **NBA hit rate** | % NBA được chấp nhận → có phản hồi thật | Đây là "**hiệu quả nhất**", và là dữ liệu nuôi lớp học |

North Star đề nghị: **số NBA được chấp nhận *và* có phản hồi / tuần / người dùng**. Một con số, gộp đúng cả hai vế của thesis.

---

## 2. Một xương sống, nhiều lớp nhìn — cách để "simple" mà vẫn "phát triển tối đa"

Đây là phần quan trọng nhất của tài liệu này.

**Vấn đề:** anh yêu cầu "Make it simple", nhưng danh sách vừa nêu gồm: discovery, crawl, phán đoán, học, validator, tri thức GTM, CRM/Customer 360, pipeline, deal tracking, NBA, global, local. Đó là **4–5 sản phẩm** của 4–5 đội. Với team 1–10 người, đây là mô tả sản phẩm **kém simple nhất** có thể viết ra.

**Giải pháp:** không cắt bớt lớp nào. Thay đổi **cấu trúc**: chỉ có **một mô hình dữ liệu 6 đối tượng và một vòng lặp**. Mọi "lớp" anh liệt kê đều là **một góc nhìn (view)** trên cùng mô hình đó, không phải một hệ thống riêng.

### Xương sống

```
SIGNAL ──► PERSON ──► DECISION ──► ACTION ──► OUTCOME ──┐
   ▲                                                    │
   │                                                    ▼
   └───────────────── LEARNING (trọng số, phân khúc) ◄───┘
```

| # | Đối tượng | Nội dung | Bơm bởi |
|---|---|---|---|
| 1 | **Signal** | Một bình luận/nhánh + bằng chứng: câu trích, link, độ nóng nhánh, chưa ai trả lời, me-too, rủi ro luật cộng đồng, market (global/local) | **Crawl** (engine) |
| 2 | **Person** | Gộp theo người qua nhiều luồng; vai trò/tổ chức tự nêu; intent, authority, persona; lịch sử tương tác | Signal + CRM |
| 3 | **Decision** | Có đáng trả lời không, **vì sao**, độ tin cậy, nên làm gì (trả lời công khai / chờ / bỏ qua) | **Lớp phán đoán** |
| 4 | **Action** | NBA: nội dung, kênh, thời điểm, kèm 2–3 phương án | Lớp phán đoán + lớp tri thức GTM |
| 5 | **Outcome** | Đã gửi / họ phản hồi / cuộc gọi / deal / sai người; stage pipeline | **CRM** |
| 6 | **Learning** | Trọng số theo persona × tín hiệu × kênh × market | Outcome |

### Ánh xạ các "lớp" anh liệt kê → view trên xương sống

| Lớp anh nêu | Thực chất là gì | Không phải là |
|---|---|---|
| Discovery & crawl sâu | Nguồn bơm **Signal** | Một sản phẩm riêng |
| Lớp phán đoán | Hàm tạo **Decision** | Lớp AI riêng |
| Next-best-action | **Action** + thứ tự ưu tiên | Một module riêng |
| CRM / Customer 360 | **Person + Action + Outcome**, có stage | Một CRM đầy đủ |
| Pipeline & deal tracking | View theo stage trên **Outcome** | Salesforce thu nhỏ |
| **Lớp validator** | **View tổng hợp**: gom Signal theo giả thuyết/segment → "nhu cầu có thật không, mạnh cỡ nào, ai đang hỏi" | Sản phẩm thứ hai |
| **Lớp tri thức GTM** | **View tổng hợp**: gom Decision+Outcome → "từ ngữ người mua dùng, phản đối hay gặp, mốc giá, kênh nào ra khách, ai là người quyết" | Báo cáo rời |
| Global vs local | Thuộc tính `market` trên **Signal** | Hai nhánh sản phẩm |
| Người bán & người mua | **Hai role đọc cùng xương sống**, khác view | Hai sản phẩm |

**Đây là câu trả lời cho "make it simple":** sáu đối tượng, một vòng lặp, và mọi thứ khác là `SELECT` trên đó. Khi cần thêm một "lớp", câu hỏi luôn là: *nó là view trên đối tượng nào, hay nó đòi một đối tượng thứ bảy?* Nếu là cái sau — nó là một sản phẩm khác, không làm bây giờ.

**Đây cũng là câu trả lời cho "để mọi thứ phát triển tối đa":** vì mọi lớp dùng chung một mô hình, thêm một view không nhân đôi chi phí dữ liệu. Anh có thể mở rộng validator, GTM knowledge, CRM… mà không phải crawl lại hay vận hành thêm một hệ thống. **Scope tối đa chỉ đạt được nếu mô hình dữ liệu tối thiểu.**

Một điều đáng chú ý: **v3 HTML hiện tại đã đúng hướng này** — sổ cái giả thuyết, khoảng trống hai phía, mốc giá, phản đối đều là view tổng hợp trên dữ liệu signal. Nó không phải scope creep; nó là **lớp validator + GTM knowledge**, và là artifact được xây nhiều nhất. Cái sai duy nhất là chúng chưa nằm trên cùng một mô hình dữ liệu với worker, và chưa có chỗ lưu.

---

## 3. v1: phiên bản nhỏ nhất mà vẫn là một sản phẩm

Để "make it simple" có nghĩa thực thi, v1 phải là **một** câu:

> **Mỗi sáng, một hàng đợi 10 người. Mỗi người: câu trích, lý do xếp hạng, một NBA. Một nút: Chấp nhận / Bỏ qua. Sau khi gửi: một nút ghi kết quả.**

Tất cả sáu đối tượng đều có mặt; không đối tượng nào bị cắt. Chỉ là mỗi đối tượng ở dạng mỏng nhất.

| Trong v1 | Ngoài v1 (v2+) |
|---|---|
| Crawl **HN + YouTube + dán tay** (hợp pháp, miễn phí) | Reddit/X programmatic (chờ giấy phép) |
| Signal + độ nóng + chưa trả lời + me-too + rủi ro luật | Re-scan 6/24/72h ở mức đầy đủ |
| Decision + lý do + độ tin cậy | Học theo persona (chờ đủ outcome) |
| **NBA: 2 phương án, có kiểm tra lặp khuôn** | Đa kênh, A/B |
| **Lưu trữ thật (hosted)** | Đa người dùng, phân quyền |
| **Outcome 1 cú bấm** | Pipeline đầy đủ, deal value, forecast |
| Person + tổ chức tự nêu | Customer 360, lịch sử đa chạm |
| **Validator view (đơn giản)** | GTM knowledge view đầy đủ |
| 1 dự án / 1 người dùng | Team, API, MCP |

**Bắt buộc phải đúng ngay trong v1** — đây là ba thứ fund cả sản phẩm về sau:

1. **Hosted, có lưu trữ.** Không phải CLI + file JSON. Không có lưu trữ thì không có lớp học, không có CRM, không có retention.
2. **Outcome 1 cú bấm.** Đây là huyết mạch của hào. Nếu phải chạy lệnh, vòng học chết.
3. **NBA có lý do.** Người dùng phải thấy *vì sao* — đó là thứ tạo niềm tin, và là dữ liệu để học.

**Điều phải đúng về kỹ thuật:** HN và YouTube là nguồn hợp pháp; dán tay phủ LinkedIn/FB/Reddit trong v1. Đây không phải giải pháp tạm — đây là cách duy nhất để có v1 mà không cần đàm phán giấy phép.

---

## 4. Lộ trình ba nấc

| Nấc | Mục tiêu | Thêm gì | Cổng ra |
|---|---|---|---|
| **1. Proof** (3–4 tuần) | Chứng minh **phán đoán** đúng, không cần code mới nhiều | Chạy tay trên 3 dự án thật; gán nhãn 300 bình luận; 30 câu trả lời gửi tay | Top-10 ≥6/10 đáng trả lời; phản hồi ≥15%; ≥1 cuộc gọi |
| **2. Product** (6–8 tuần) | v1 hosted: hàng đợi + NBA + outcome + lưu trữ | Host, auth, DB, cron, 1 tenant; HN + YouTube + paste | NBA acceptance ≥40%; TTD < 5 phút; 5 người dùng trả tiền |
| **3. Moat** (8–12 tuần) | Vòng học + CRM + validator | Persona learning; pipeline stage; validator view; shared crawl | NBA hit rate cải thiện theo tuần; cost/run < 20% giá bán; local market có kết quả |

Chỉ mở nấc sau khi qua cổng trước. Đây là kỷ luật mà PRD của anh đã viết đúng — chỉ cần giữ.

---

## 5. Ba quyết định chỉ anh quyết được

### 5.1. "Người mua" nghĩa là gì? — quyết định quan trọng nhất

Anh viết "giúp cả người bán **và người mua**". Có hai cách hiểu, dẫn tới hai công ty khác nhau:

| Cách hiểu | Nội dung | Hệ quả |
|---|---|---|
| **(a) Người mua là phân khúc khách hàng** | Bán sản phẩm cho cả người đi mua: "tôi nên chọn vendor nào, hỏi gì, giá bao nhiêu" | Doanh thu hai phía, nhưng là **marketplace hai phía** — bài toán khó nhất trong product. Cần density cả hai phía |
| **(b) Người mua là người hưởng lợi miễn phí** | Giúp người đang hỏi có câu trả lời tốt (miễn phí), nhờ đó tạo thiện chí và **giải bài toán kênh bị cháy** | Nhất quán với nguyên tắc "giúp trước". Biến "help first" thành cơ chế sản phẩm, không chỉ là đạo đức. **Đây là hướng tôi khuyên** |

(b) giải được đúng vấn đề lớn nhất của mô hình cũ: nếu sản phẩm *thật sự giúp người hỏi*, thì việc người bán xuất hiện không còn là khai thác — và kênh không bị cháy. Nhưng (b) vẫn phải **xây một phía trước**: hai phía cần density, mà v1 chưa có.

→ **Đề nghị:** v1 một phía (người bán), nhưng **thiết kế đối tượng `Person` và `Action` ngay từ đầu sao cho sau này người mua đọc được cùng dữ liệu**. Đừng xây hai phía bây giờ; đừng đóng cửa hai phía.

### 5.2. CRM: sổ cái hẹp, hay CRM thật?

Anh nói "CRM; Customer 360". Đây là **cơ chế fund hào đúng**, nhưng cũng là chỗ scope chết người.

**Ranh giới đề nghị:** mọi trường CRM phải thoả **một trong hai** điều kiện:
1. Engine **tự điền được** (từ Signal/Person), hoặc
2. **NBA cần đến nó** để ra quyết định.

Trường nào không thoả — bỏ. Không notes tự do vô hạn, không custom object, không email sync, không workflow builder.

Nếu CRM phải đầy đủ → đó là công ty khác, đối thủ là HubSpot/Attio/Pipedrive, và nó sẽ ăn hết nguồn lực của engine. **Đừng.**

### 5.3. v1 có hosted ngay không?

Có. Không có lựa chọn thay thế nếu ICP là người không chạy CLI. Và CRM + lớp học **bắt buộc** phải có server. Prototype cục bộ không thể đo retention — mà retention là câu hỏi sống còn.

---

## 6. Ba rủi ro sống còn sau khi đổi hướng

### 6.1. Giấy phép nền tảng — giờ là **workstream chiến lược**, không phải rủi ro kỹ thuật

Vì crawl là engine, quyền truy cập trở thành **tài sản chiến lược**. Trạng thái 28/11/2026:

- **Reddit:** RSS đã tắt 13/11/2026; public API chết 3/2027; API thương mại là hợp đồng doanh nghiệp. GummySearch chết ở đây với 140.000 người dùng.
- **X:** ~$0.005/lượt đọc, tìm gần chỉ 7 ngày. 1M post ≈ $5.000.
- **LinkedIn/FB:** chỉ dán tay; lại vừa có phán quyết 9/2026.
- **YouTube:** hợp pháp nhưng `search.list` giới hạn 100 call/ngày, và chính sách buộc **xoá/refresh dữ liệu trong 30 ngày** — xung đột với cửa sổ "độ nóng" 90 ngày mà anh thiết kế.
- **HN, StackExchange, GitHub, Qiita:** sạch, miễn phí — nhưng ý định mua thấp.

→ **Chiến lược: local-first không chỉ vì thị trường, mà vì dữ liệu.** Các diễn đàn local (Voz, Tinhte, Viblo, Zenn, Qiita, Pantip) **dễ truy cập hơn** Reddit/X/LinkedIn, ít bị khoá hơn, và chưa bị cào. Đây là lý do *kỹ thuật* để local-first, cộng với lý do thị trường (chưa ai làm, chưa bị cháy). PRD đang xếp local vào "Giai đoạn 2" — theo cả hai lý do, nó nên là **Giai đoạn 1**.

→ Reddit/X: **đàm phán, không phải code.** Đó là việc của founder/BD trong 3 tháng tới, song song với kỹ thuật.

### 6.2. Chi phí — hướng mới làm shared crawl thành **bắt buộc**, không còn là lựa chọn

Vì crawl là engine: **không thể chạy một crawler riêng cho mỗi khách.** $0.12–0.37/lần × 720 lần/tháng = $84–263/tháng/dự án, trước phí API nền tảng. Ở giá $19–49 là lỗ chắc chắn.

Hướng mới tự nó giải quyết: **một pool crawl dùng chung, chấm điểm riêng từng khách.** Crawl một lần, mọi người cùng ngách hưởng; mỗi người một lớp xếp hạng theo offer riêng. Điều này đồng thời: (a) chia chi phí → biên gộp dương; (b) tạo network effect dữ liệu → hào thật; (c) tăng độ mới.

Đây là lý do kiến trúc dữ liệu phải là **Signal dùng chung + Decision riêng** — đúng như xương sống ở §2. Chi phí và kiến trúc chỉ về cùng một chỗ.

### 6.3. Kênh bị cháy — không xây trần, nhưng phải **đo**

Anh nói không xây trần. Đồng ý — đặt trần bây giờ là tối ưu quá sớm. Nhưng rủi ro vẫn có thật: nếu 100 khách cùng ngách, họ được gợi ý nói chuyện với **cùng một tá người**, và kênh cháy cho tất cả.

Ba điều làm được thay vì đặt trần:

1. **Đo tỷ lệ trùng lặp** giữa các khách cùng ngách. Đây là **đồng hồ báo cháy**, không phải trần. Khi vượt ngưỡng, đó là tín hiệu phải mở nguồn mới — không phải phải chặn khách.
2. **Vì chấm điểm theo offer riêng**, hai khách khác offer xếp hạng khác nhau trên cùng corpus → tự giảm trùng. Chỉ trùng khi offer giống hệt.
3. **Mở nguồn** thay vì chặn khách: đó chính là local-first. Trần bị đẩy ra bằng cách mở rộng supply, không bằng cách từ chối khách. Đây là cách đúng, và nó nhất quán với "để mọi thứ phát triển tối đa".

---

## 7. Việc tuần này

1. **Chốt 5.1** — "người mua" là (a) hay (b). Mọi thứ khác chờ quyết định này.
2. **Không viết code mới.** Chạy nấc 1 (§4): 3 dự án thật, 300 bình luận gán nhãn, 30 câu trả lời gửi tay. Đo top-10, phản hồi, sống sót.
3. **Song song:** mở workstream giấy phép — một trang brief cho Reddit và X, gửi đi trong tháng này. Đây là đường dài, bắt đầu sớm.
4. **Viết lại mô hình dữ liệu 6 đối tượng** thành một file schema duy nhất, và migrate cả worker lẫn v3 về đó. Đây là việc duy nhất trong repo đáng làm ngay — vì nó là điều kiện của mọi thứ ở §2.

---

## Phụ lục — Ba câu để tự kiểm tra mỗi khi thêm tính năng

1. Tính năng này là **view** trên một trong 6 đối tượng, hay đòi **đối tượng thứ bảy**? (nếu thứ bảy → không làm)
2. Nó làm giảm **time-to-decision** hay chỉ làm tăng thông tin? (nếu chỉ tăng thông tin → không làm)
3. Nó tạo ra **outcome** mà vòng học dùng được, hay không? (nếu không → hoãn)
