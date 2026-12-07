# R09 — Hỏi RIGHTLY, Cơ hội, Theo dõi: đối thủ làm thế nào, người dùng cư xử ra sao

**Ngày:** 01/12/2026 · **Độ tin cậy:** trung bình. Phần lớn nguồn là trang trợ giúp hoặc blog của chính nhà cung cấp. Số liệu "tự công bố" được ghi rõ. Chưa xem giao diện sau đăng nhập của sản phẩm nào.

Dùng ở: `prd/08-thiet-ke-ba-tab.md` (đã xoá 08/12/2026: CPO bỏ thiết kế ba tab ngày 07/12/2026; tài liệu này còn là bằng chứng cũ).

---

## 1. Tóm tắt

1. **Nghiên cứu bằng AI đã có khuôn chung:** hỏi lại để rõ mục tiêu → cho xem kế hoạch và sửa được → chạy nền → báo cáo có mục lục và trích nguồn → hỏi tiếp trong cùng luồng. ChatGPT và Gemini đều làm vậy (§2.1). RIGHTLY đã có bước kế hoạch và chạy nền. Còn thiếu bốn thứ:
   - bước hỏi lại;
   - hỏi tiếp trong cùng luồng;
   - thư viện các bản đã chạy;
   - cách hiện kết luận có thể kiểm chứng ngay tại chỗ.
2. **Người dùng tin trích dẫn kể cả khi trích dẫn sai, và hiếm khi mở nguồn** (§3.2). Vì vậy chỉ gắn link là chưa đủ. Mỗi ý phải kèm **đoạn trích gốc ngay cạnh**, để người đọc kiểm mà không cần bấm.
3. **Công cụ bán hàng theo tín hiệu xoay quanh một hàng việc mỗi ngày:** tín hiệu → lý do → lời soạn → người duyệt rồi mới gửi (Common Room, Apollo, Unify; §2.2). Họ khác RIGHTLY ở chỗ họ gửi hộ. RIGHTLY để người dùng tự gửi ở Zalo, Facebook hay email.
4. **Theo dõi thất bại vì nhiễu chứ không vì thiếu.** Google Alerts bị chê vì nhiều rác. Feedly phải thêm tắt tiếng và lọc trùng. Owler gửi một bản tóm tắt mỗi ngày và chỉ báo riêng cho vài loại sự kiện (§2.3). Báo càng nhiều thì càng ít được dùng (§3.3).
5. **Tín hiệu giúp tăng tỷ lệ trả lời, nhưng số liệu đều do nhà cung cấp tự công bố** (§3.1). Không được dùng con số này để hứa với người dùng.

## 2. Đối thủ và sản phẩm tham chiếu

### 2.1. Nghiên cứu bằng AI (tham chiếu cho Hỏi RIGHTLY)

| Sản phẩm | Làm gì | Bài học cho RIGHTLY | Nguồn |
|---|---|---|---|
| ChatGPT deep research | Có thể hỏi lại để rõ mục tiêu trước khi chạy. Người dùng xem và sửa kế hoạch. Trong lúc chạy vẫn xem được tiến độ và dừng lại để đổi hướng. Báo cáo mở toàn màn hình, có mục lục và trích nguồn | Hỏi lại tối đa 2 câu khi câu hỏi mơ hồ. Cho dừng và đổi hướng giữa chừng. Báo cáo có mục lục | [OpenAI Help](https://help.openai.com/en/articles/10500283-deep-research-in-chatgpt) |
| Gemini Deep Research | Tạo kế hoạch, bấm "Edit plan" để sửa, rồi mới "Start research". Bản API gọi bước này là lập kế hoạch cùng người dùng | Kế hoạch là thứ người dùng chỉnh được, không chỉ để duyệt (RIGHTLY đã làm) | [Google Support](https://support.google.com/gemini/answer/15719111), [Gemini API](https://ai.google.dev/gemini-api/docs/deep-research) |
| Consensus | Với câu hỏi có/không, gom các nghiên cứu thành phân bố "yes / possibly / mixed / no". Bị chê vì gộp mất sắc thái, và phân bố có thể phản ánh thiên lệch xuất bản | Kết luận Ủng hộ / Bác bỏ / Chưa đủ dữ liệu nên đi kèm **số nguồn mỗi phía**, không hiện phần trăm. Ghi rõ đây là đếm trên mẫu RIGHTLY có, không phải toàn thị trường | [Consensus blog](https://consensus.app/home/blog/introducing-the-consensus-meter/), [phê bình của Aaron Tay](https://aarontay.substack.com/p/a-2025-deep-dive-of-consensus-promises) |
| Perplexity Spaces / Pages | Spaces gom các luồng hỏi và tệp theo chủ đề, mở lại được, hỏi tiếp được. Pages biến một luồng hỏi thành trang có tiêu đề và trích nguồn để chia sẻ | **Thư viện** các bản phân tích theo chủ đề (đối thủ, phân khúc). Một bản phân tích chia sẻ được dưới dạng trang (để sau, vì dính tên miền D7) | [Perplexity Help](https://intercom.help/perplexity-ai/en/articles/10352961-what-are-spaces), [TechCrunch 30/05/2024](https://techcrunch.com/2024/05/30/perplexity-ais-new-feature-will-turn-your-searches-into-sharable-pages) |
| Klue, Crayon (phân tích đối thủ) | Battlecard gọn, bản tin tuần, đẩy cảnh báo vào Slack/CRM. Người dùng khen bố cục battlecard; chê tạo nội dung cứng nhắc và điều hướng rối khi dữ liệu dày | Mẫu "Phân tích đối thủ" nên ra một **thẻ đối thủ** cố định (mạnh, yếu, đang làm gì, bằng chứng), cập nhật theo tuần, thay vì bài văn | [G2 Klue](https://www.g2.com/products/klue/reviews), [G2 so sánh](https://www.g2.com/compare/crayon-crayon) |

### 2.2. Bán hàng theo tín hiệu (tham chiếu cho Cơ hội)

| Sản phẩm | Làm gì | Bài học cho RIGHTLY | Nguồn |
|---|---|---|---|
| Common Room (RoomieAI) | Báo qua Slack khi có người mới vào nhóm khách, kèm **vì sao**. Nghiên cứu từng người, soạn lời từ tín hiệu, hành động bằng một chạm | Thẻ Cơ hội phải nói "vì sao bây giờ" ngay dòng đầu (RIGHTLY đã có). Báo ra ngoài app chỉ khi có cơ hội mới (Zalo, theo PIP) | [Common Room blog](https://www.commonroom.io/blog/roomieai-spark-zero-prep-prospecting/) (tự công bố) |
| Apollo | Trang chủ đưa việc AI đã xếp hạng lên đầu. "Danh sách việc ưu tiên mỗi ngày" vẫn ghi "coming soon". Đề xuất sửa chuỗi gửi và chờ người duyệt | Một hàng việc trong ngày, xếp theo độ gấp, có điểm kết thúc rõ ràng | [Apollo Insights](https://www.apollo.io/insights/how-can-i-use-ai-to-prioritize-my-daily-outreach-activities), [Apollo cho sales](https://www.apollo.io/solutions/sales-reps) (tự công bố) |
| Unify, UserGems, Warmly | "Plays": tín hiệu kích hoạt một chuỗi bước, có người duyệt. UserGems xếp hạng liên hệ rồi chuyển cho đúng người bán | RIGHTLY không gửi hộ (đúng `prd/05` §2.3), nhưng nên học **cách gom theo loại tín hiệu** (đang tuyển đội bán, đang chạy quảng cáo, vừa gọi vốn) | [Unify Plays](https://unifygtm.com/product/plays), [UserGems](https://usergems.com/blog/usergems-signal-platform) (tự công bố) |
| Superhuman | Phân loại thư theo một câu hỏi: hôm nay, ngày khác, hay xong. Một phím để đánh dấu xong. Chia hộp thư theo nhóm | Mỗi Cơ hội chỉ cần một quyết định: **Mang đi · Để sau · Bỏ qua**. Hết việc thì có trạng thái "xong hôm nay" | [Superhuman blog](https://blog.superhuman.com/inbox-zero-in-7-steps/), [chia hộp thư](https://blog.superhuman.com/how-to-split-your-inbox-in-superhuman/) |
| Reddit Pro (đã có trong [R08](R08-kien-truc-ung-dung-doi-thu.md) §M2) | Tab Trends: theo dõi từ khoá, tìm cuộc trò chuyện để tham gia, rồi trả lời ngay trong Reddit | Khám phá và hành động trong cùng một app (đã chốt D11) | [TechCrunch 08/05/2025](https://techcrunch.com/2025/05/08/reddit-intros-new-profile-tools-for-business-customers) |

### 2.3. Theo dõi và cảnh báo (tham chiếu cho Theo dõi)

| Sản phẩm | Làm gì | Bài học cho RIGHTLY | Nguồn |
|---|---|---|---|
| Owler | Daily Snapshot: một email tóm tắt mỗi ngày theo các công ty người dùng theo dõi. Instant Insight: chỉ báo riêng cho 15 loại sự kiện theo Wikipedia (blog Owler năm 2021 ghi 17) (gọi vốn, mua bán, đổi lãnh đạo…). Người dùng khen cảnh báo, chê thiết kế email | Hai nhịp báo: **một bản tóm tắt** và **báo ngay chỉ cho vài loại sự kiện người dùng chọn**. Loại sự kiện lấy từ `config/event_types.json` | [Wikipedia Owler](https://en.wikipedia.org/wiki/Owler), [G2 Owler](https://www.g2.com/products/owler/reviews) |
| Feedly AI (Leo) | Ưu tiên theo công ty, người, từ khoá. Tắt tiếng từ khoá (tạm hoặc hẳn). Lọc tin trùng trong luồng tin và cảnh báo từ khoá | Mỗi mục theo dõi có **Tắt tiếng** và **Chỉ báo khi…**. Tin trùng gộp thành câu chuyện (RIGHTLY đã làm ở feed) | [Feedly AI](https://feedly.com/new-features/posts/meet-feedly-ai-for-market-intelligence), [Feedly blog](https://blog.feedly.com/?p=11707) |
| Google Alerts | Miễn phí, nhưng bị chê nhiều rác, chậm, chỉ có nguồn Google, không có API | Điểm khác của RIGHTLY phải là **ít mà đúng**: mỗi thay đổi kèm lý do "vì sao báo bạn" | [Contify](https://contify.com/resources/blog/how-good-are-google-alerts-for-tracking-companies-a-litmus-test/), [Everything PR](https://everything-pr.com/google-alerts) |

## 3. Hành vi người dùng

### 3.1. Tín hiệu và tỷ lệ trả lời

- Tiếp cận dựa trên tín hiệu được báo có tỷ lệ trả lời gấp khoảng 3–5 lần tiếp cận chung chung. Mức gốc thường được dẫn là khoảng 3,4%; nhóm có tín hiệu khoảng 8–25%. **Tất cả do nhà cung cấp tự công bố, không có nghiên cứu độc lập**; chính Unify cũng ghi rằng chọn nhóm, thời điểm và quan hệ sẵn có đều có thể là nguyên nhân thật ([Autobound](https://autobound.ai/blog/signal-based-selling-complete-guide), [Unify](https://www.unifygtm.com/explore/signal-based-outreach-metrics)).
- Tần suất tín hiệu (tự công bố, mẫu của chính nhà cung cấp, đo theo quý chứ không theo ngày): Salesmotion đo 8.518 công ty trong quý 3/2026. 18,7% có sự kiện kích hoạt "cứng" (mua bán, gọi vốn, ra mắt). Tính cả tuyển dụng liên quan thì là 30,8% ([Salesmotion](https://salesmotion.io/blog/signal-based-outbound-metrics), tự công bố). Ý nghĩa: ngày ít cơ hội có thể là bình thường, nhưng số này không đo theo ngày và chưa kiểm chứng. Thiết kế không được dùng nó để che một nguồn đang lỗi; trạng thái trống phải kèm tình trạng từng nguồn.

### 3.2. Trích dẫn và lòng tin

- Một kiểm định năm 2023 trên 4 công cụ tìm kiếm AI: chỉ **51,5%** câu được trích dẫn hỗ trợ đầy đủ, và **74,5%** trích dẫn thật sự hỗ trợ câu đi kèm ([Liu, Zhang, Liang — arXiv 2304.09848](https://arxiv.org/abs/2304.09848); [Stanford HAI](https://hai.stanford.edu/news/generative-search-engines-beware-facade-trustworthiness)).
- Thí nghiệm ngẫu nhiên có đăng ký trước trên mẫu đại diện người Mỹ ("Human Trust in AI Search", Li và Aral, MIT): **link trích dẫn làm tăng lòng tin vào AI kể cả khi link sai hoặc bịa**. Người càng tin thì càng bấm nhiều và càng ít thời gian đánh giá kết quả ([arXiv 2504.06435](https://arxiv.org/html/2504.06435v1); tên tác giả lấy từ bản tóm tắt tìm kiếm, chưa đọc toàn văn).
- Hệ quả cho RIGHTLY: một đoạn trích đặt cạnh ý **không phải là đã kiểm chứng**. Theo hai nghiên cứu trên, nó còn có thể làm người đọc tin hơn. Bằng chứng phải soi được:
  - đúng câu gốc;
  - loại nguồn và ngày;
  - cơ cấu loại nguồn;
  - dòng ngược chiều nếu có;
  - cờ "chỉ có web" (đã có trong `prd/05` §3.2).

### 3.3. Báo nhiều thì người dùng tắt

- Reuters Institute: 79% người được hỏi không nhận tin báo nào trong một tuần bình thường, và 43% trong số đó đã chủ động tắt. **Dẫn lại qua bên thứ hai** ([nssmag](https://www.nssmag.com/en/article/42150)), chưa đọc báo cáo gốc. Bối cảnh là tin tức, không phải phần mềm B2B; con số gộp cả "không nhận" lẫn "đã tắt".
- Nghiên cứu lâm sàng có bình duyệt: mỗi lần nhắc thêm trong cùng một lượt khám làm khả năng nhắc được chấp nhận **giảm 30%** ([PMC5387195](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5387195/); bối cảnh y tế).
- Các con số "60% tắt thông báo trong tuần đầu" chỉ thấy trong blog của nhà cung cấp thông báo, **chưa kiểm chứng**.
- Hệ quả (chỉ là định hướng, vì cả hai bằng chứng không thuộc phần mềm B2B): Theo dõi phải có trần báo, gộp báo và tắt tiếng. `prd/05` §3.4 đã đặt mặc định tối đa 1 báo/tuần cho mỗi giả thuyết. Đây là mặc định cấu hình được ([`prd/06`](../prd/06-quan-tri-va-nguon-du-lieu.md)), không phải giới hạn cứng.

### 3.4. Thời gian của người bán

- Salesforce State of Sales: người bán chỉ dành **28%** thời gian để bán (ấn bản 2023). Ấn bản 2024 ghi việc không phải bán chiếm **70%** thời gian, và 59% người mua cho rằng người bán không chịu hiểu doanh nghiệp của họ ([Salesforce 2023](https://www.salesforce.com/news/stories/sales-research-2023/), [Salesforce 2024](https://salesforce.com/news/stories/sales-ai-statistics-2024)). Hai ấn bản đo khác nhau, không so trực tiếp.
- Hệ quả: một Cơ hội phải đọc và quyết được nhanh: một dòng lý do, một lời soạn sẵn, một nút. Số liệu không cho ra con số giây cụ thể; "30 giây mỗi thẻ" trong `prd/08` là giả thuyết cần đo.

### 3.5. Việt Nam

- Zalo có 80,2 triệu người dùng hằng tháng cuối quý 1/2026, khoảng 2,1 tỷ tin nhắn mỗi ngày ([Tuổi Trẻ](https://news.tuoitre.vn/vietnams-80-million-user-messaging-giant-zalo-puts-spotlight-on-parent-vngs-business-103251229150347905.htm)). Hệ sinh thái bán hàng Việt gần như toàn inbound và sống trong Zalo, Facebook ([R02](R02-viet-nam-va-sea.md) §bài học 1).
- Hệ quả:
  - Đầu ra của Cơ hội là **chép lời + mở kênh, hoặc gửi sang Zalo của chính mình** (đã có).
  - Báo ra ngoài app đi qua Zalo, không qua email.
  - Bố cục ưu tiên điện thoại (390px), nút trong tầm ngón cái.

## 4. Hiện trạng ba tab trong prototype (chụp ngày 01/12/2026)

| Tab | Thấy gì | Vấn đề |
|---|---|---|
| **Hỏi RIGHTLY** (`#search`) | Tiêu đề, băng "dữ liệu chụp ngày…", câu giới thiệu, ô hỏi, "Còn 3/3 lượt", 4 chip mẫu, một ví dụ bằng chữ, "Duyệt chủ đề và công ty" | Màn trống gần như hoàn toàn. Không cho thấy RIGHTLY biết gì (bao nhiêu công ty, chủ đề, nguồn). Không có bản phân tích mẫu. Không có lịch sử các lần đã hỏi. Hạn mức hiện trước giá trị. Mẫu không dùng ngữ cảnh người dùng đã khai (đối thủ đã khai: ChatGPT for Sales, HubSpot, Clay) |
| **Cơ hội** (`#viec`) | Khách: thẻ ví dụ 5 câu và "Dùng thử Solo". Sau đăng nhập: màn 3 câu → hoạt cảnh "Đang tìm" → "Xong, 7 công ty" → danh sách 7 thẻ, mỗi thẻ có "Tiếp cận có lý do" | Từ khi vào tới khi thấy thẻ đầu tiên phải qua 3 màn. Băng dữ liệu chụp và gợi ý cài app chiếm nửa màn hình đầu ở 390px. Danh sách không chia theo độ gấp (hạn 2 ngày đứng sau hạn 28 ngày). Không có "Để sau". Không có trạng thái "xong hôm nay". Khối "RIGHTLY đã học được" nằm cuối trang |
| **Theo dõi** (`#watch`) | Sản phẩm của bạn (3 dòng hồ sơ), Bản tin sáng, Giả thuyết đang theo dõi, Đang theo dõi, "Thêm cách theo dõi" | Thực chất là trang cài đặt. Hồ sơ chiếm màn đầu. Không có chỗ trả lời "từ lần trước tới giờ, cái tôi theo dõi có gì đổi". Đối thủ đã khai không tự được theo dõi. Không có tắt tiếng hay "chỉ báo khi…" |

Ảnh chụp: chạy prototype rồi mở `#search`, `#viec`, `#watch` ở 390px và 1440px; ảnh không đưa vào repo.

## 5. Chưa kiểm chứng

- Chưa xem giao diện sau đăng nhập của Apollo, Common Room, Unify, Klue và Crayon; mọi mô tả về các sản phẩm này lấy từ trang công khai.
- Chưa có số liệu Việt Nam về tỷ lệ tắt thông báo, hay về tỷ lệ trả lời khi tiếp cận dựa trên tín hiệu.
- Chưa phỏng vấn người dùng. Mọi hệ quả ở §3 là suy luận từ nguồn, cần kiểm bằng buổi thử với founder-seller (`prd/05` (đã xoá) §5 bước 3).
