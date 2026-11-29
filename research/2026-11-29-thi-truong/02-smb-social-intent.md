# Nhóm công cụ SMB "tìm khách từ cộng đồng mạng" (Reddit/social intent) — khảo sát cho RIGHTLY

**Ngày khảo sát:** 29/11/2026 · **Thị trường tham chiếu:** Mỹ/global, giá USD · **Phạm vi:** 12 sản phẩm trong danh sách giao, ưu tiên 7 sản phẩm còn sống đầu tiên.
**Cách đọc bằng chứng:** ✅ = đọc trực tiếp trang chính thức ngày 29/11/2026 · ◐ = nguồn thứ cấp có ngày (bài so sánh, thư mục, Capterra…) · ⚠️ = chưa kiểm chứng. Không có giá nào trong tài liệu này lấy từ trí nhớ hay từ listing không ngày.

> **Kết luận một dòng:** Ở dải $19–99, cả một thế hệ sản phẩm đã biến "theo dõi từ khoá + chấm điểm ý định + soạn nháp" thành **hàng hoá**: phần lớn sản phẩm trong nhóm có cùng một bộ tính năng lõi, khác nhau chủ yếu ở *cách bán* (seat / credit / token / lead-tháng) và *mức liều lĩnh* (người dùng tự bấm gửi hay để máy gửi). Không ai bán được **lớp phán đoán có độ tin cậy + hạn dùng**, không ai có **vòng học từ outcome**, và không ai làm **tiếng Việt/nhóm Facebook Việt**. GummySearch chết không phải vì hết nhu cầu (135.000 người dùng, ~$35k MRR) mà vì **một hợp đồng cấp phép dữ liệu** — đây là ràng buộc số một cho lớp nền tảng của RIGHTLY.

---

## 1. Bảng tổng quan

| # | Sản phẩm | Làm gì (một câu) | Giá thật (đọc từ trang chính thức, 29/11/2026) | Còn sống? |
|---|---|---|---|---|
| 1 | **GummySearch** | Nghiên cứu khán giả Reddit: tìm subreddit, theo dõi từ khoá, pattern nỗi đau, báo cáo nội dung | Free · $29 Starter · $59 Pro · $199 Mega (`/pricing` vẫn còn, có băng-rôn "đã đóng") ✅ | ❌ Chết: ngừng bán 30/11/2025, đóng hẳn 01/12/2026 |
| 2 | **Prowlo** | Lớp dữ liệu Reddit + X cho AI agent qua MCP/REST/webhook, tự chạy pipeline riêng | $19/mo Pro (25 Watcher, 20 keyword, 200 live-read/ngày, 1 seat) · $79 Scale · Team từ $299 ✅ | ✅ |
| 3 | **AILeads** (`aileads.now`) | Tìm hội thoại người mua trên Reddit (+YouTube/Quora/LinkedIn), soạn nháp, đo "AI visibility" | $19/mo (trả năm) hoặc $26/mo · Startup $39/$69 · Agency custom ✅ | ✅ |
| 4 | **Redreach** | Tìm thread Reddit có ý định mua + **tự động DM hàng loạt** bằng extension, CRM + MCP | Startup $19 → Professional $79, thêm **$12/3 ngày** ✅ (từ `llms.txt` chính thức) | ✅ |
| 5 | **RedShip** | Theo dõi Reddit, chấm điểm liên quan, soạn nháp theo giọng người dùng, người dùng tự đăng | Founder $29 · Company $49 (Black Friday −50% năm đầu: $14,50/$24,50) ✅ | ✅ |
| 6 | **Subreddit Signals** | Theo dõi subreddit đã chọn, **phân loại ý định mua theo giai đoạn**, hàng đợi tương tác, attribution | Starter $29 (10 subreddit, 15 Lead Token/tuần) · Pro $59 (25 subreddit, 25 token) ✅ · Managed $2.000/mo ◐ | ✅ |
| 7 | **Pulse** (`usepulse.ai`) | Bán **"qualified leads/tháng"**: chấm điểm lead Reddit + AI visibility + AEO | Starter $29 (150 lead đủ chuẩn) · Growth $99 (1.500 lead) · Enterprise custom ✅ | ✅ |
| 8 | **Linkeddit** | **Đã pivot**: từ Reddit lead-gen sang tình báo đối thủ + "Answer Radar" (AI trích dẫn ai) | **Một gói $60/mo** "Compete" ✅ (giá cũ $29 Pro / $199 lifetime ◐) | ✅ (đã đổi nghề) |
| 9 | **Threvly** | Quét subreddit + thread Reddit rank Google, chấm **fit 0–100 kèm lý do 1 dòng**, gộp lead theo người, soạn nháp | **$50/mo một giá, mỗi sản phẩm** (tháng đầu miễn phí) ✅ | ✅ |
| 10 | **repco.ai** | "AI sales rep": chấm ý định 1–10 trên Reddit + LinkedIn rồi **tự gửi DM** từ tài khoản người dùng | Free $0 (250 credit, chỉ theo dõi) · Pro $69/mo (kèm mức $89/mo) ⚠️ chiều giá chưa rõ | ✅ |
| 11 | **ReplyGuy** | Sinh reply X/Twitter theo giọng người dùng; Reddit chỉ là nguồn mention phụ | Free · X Basic $19 (300 reply) · X Pro $49 · X Business $99 ✅ | ✅ |
| 12 | **Devi AI** (`ddevi.com`) | Theo dõi từ khoá 11+ nền tảng **kể cả nhóm Facebook kín, không cần admin**, phát hiện ý định mua, gợi ý reply/DM | Từ **$49,50/mo** ◐ (schema.org trên trang chính thức ghi $49,00; bảng giá render bằng JS nên không đọc trực tiếp) · +$2/nhóm | ✅ |

**Ghi chú bảng:** "giá thật" là giá niêm yết cho 1 người dùng, chưa gồm thuế; nhiều bên đang chạy khuyến mãi Black Friday (RedShip −50% năm đầu, Threvly tháng đầu free, AILeads giảm 27–43% khi trả năm, Pulse trả năm còn $19/$66). Giá khuyến mãi **không phải** giá chuẩn — cột trên ghi giá chuẩn, promo ghi trong ngoặc.

---

## 2. Phân tích từng sản phẩm

### 2.0. Vì sao bắt đầu bằng GummySearch

GummySearch là **sản phẩm tham chiếu về cả thành công lẫn cái chết** của cả nhóm này: nó định nghĩa lại "nghiên cứu khán giả Reddit" thành một sản phẩm $29–199 dễ dùng cho người không kỹ thuật, sống 4 năm, rồi bị xoá sổ bởi một điều khoản nền tảng. Mọi bài học về sau đều quy chiếu về nó.

---

### 2.1. GummySearch — cái chết của một sản phẩm ~$35k MRR (nguồn thứ cấp) vì một hợp đồng

**(a) Làm gì, phục vụ ai.** "Công cụ nghiên cứu thị trường" cho founder/marketer/indie hacker: tìm subreddit nơi khách hàng tụ tập, theo dõi từ khoá không giới hạn, khám phá pattern nỗi đau bằng AI, báo cáo hiệu quả nội dung, trending subreddit. Không bán lead, không soạn lời, không đăng bài — **thuần nghiên cứu**.

**(b) Giá thật.** Trang `/pricing/` vẫn trực tuyến ngày 29/11/2026 (có băng-rôn "GummySearch for Reddit is now closed"): **Free · $29 Starter · $59 Pro · $199 Mega**, trả năm giảm 33%. ✅ Đây là thang giá cuối cùng, không phải giá listing cũ.

**(c) Moat.** Từ khoá + phân loại subreddit + thư viện nội dung/curation của founder + thương hiệu cộng đồng. **Không có moat dữ liệu**: toàn bộ dữ liệu đến từ Reddit API mà ai trả tiền cũng lấy được — đúng chỗ chết.

**(d) Ba điểm mạnh đáng học.**
1. **Đóng cửa minh bạch và có lịch trình** (6/11/2025 thông báo → 30/11/2025 ngừng bán → 1/12/2025–30/11/2026 chỉ phục vụ khách cũ → 1/12/2026 xoá toàn bộ dữ liệu). Đây là mẫu "kill switch có đạo đức" mà RIGHTLY nên có sẵn trong PRD, không phải viết lúc khủng hoảng.
2. **Giữ khách cũ đến hết kỳ đã trả** (kể cả LTD đến 12/2026) — biến một cú chết thành tài sản thương hiệu; founder còn mở đường bán công ty cho bên có giấy phép.
3. **Tự viết trang "Alternatives"** thay vì để đối thủ viết — kiểm soát câu chuyện khi mất sản phẩm.

**(e) Ba câu then chốt.** Lớp phán đoán: **Một phần** — có "AI patterns/customer development" nhưng không có score/reason/confidence trên từng người. Hành động: **Không** — không NBA, không soạn lời, không đăng. Vòng học từ outcome: **Không** — báo cáo nội dung, không có outcome của người bán.

**(f) Bài học cho RIGHTLY.**
- `[PLT]` **Ràng buộc số 1: không có tầng dữ liệu riêng thì mọi thứ khác là tiền thuê nhà.** GummySearch chết khi Reddit chuyển sang API thương mại ~$0,24/1.000 call và từ chối cấp phép; ước tính của Prowlo: quét 500 subreddit mỗi 5 phút ≈ 3,6 triệu call/tháng ≈ **$864/tháng cho một khách**, trong khi gói base bán $48 (◐ blog Prowlo — xem mục 5, mức này lệch với bảng giá chính thức $29). Yêu cầu: **mỗi nguồn phải có "giá trần dữ liệu" và kịch bản nếu giá đó tăng 10 lần**; chỉ số "phụ thuộc nguồn Xám" (PLT-016, `PRD-NEN-TANG.md` §5) phải bổ sung thêm **chỉ số phụ thuộc chi phí theo nguồn** (nguồn nào >30% biến phí thì phải có đường Xanh thay thế đã kiểm).
- `[PLT]` **Giấy phép là điều kiện kinh doanh, không phải việc của pháp chế.** Điều khoản Reddit yêu cầu hợp đồng nhiều năm + chi tiêu tối thiểu sáu chữ số/năm (◐ Prowlo). Yêu cầu: trước khi mở bán gói trả phí đầu tiên, mỗi nguồn phải có **trạng thái giấy phép ghi trong sổ đăng ký nguồn** (đã có ở PLT-025) và **"ngưỡng quy mô phải xin phép"** — ví dụ: vượt 500 workspace dùng nguồn X thì bắt buộc đàm phán lại, không chờ bị gọi.
- `[RAD]` **Nghiên cứu thuần không có moat.** 135.000 người dùng không giữ được sản phẩm khi thứ duy nhất bán là "truy cập dữ liệu dễ hơn". Radar phải được định vị là **cửa vào**, không phải sản phẩm: giá trị nằm ở "nỗi đau đang lên" + bằng chứng + đường dẫn sang Lens/Pipeline, không nằm ở "feed tín hiệu".

**(g) Nguồn.** [gummysearch.com/final-chapter](https://gummysearch.com/final-chapter/) (6/11/2025) · [gummysearch.com/pricing](https://gummysearch.com/pricing/) (đọc 29/11/2026) · [trang trợ giúp "GummySearch is now closed"](https://gummysearch.com/docs/gummysearch-is-now-closed-6533h) · [Prowlo — Why GummySearch Shut Down](https://prowlo.com/blog/why-gummysearch-shut-down) (15/9/2026). Truy cập 29/11/2026.

---

### 2.2. Prowlo — bán "lớp dữ liệu" thay vì bán dashboard

**(a)** Lớp dữ liệu social cho **AI agent**: Reddit, X, Hacker News, Mastodon, RSS → embed, tìm kiếm ngữ nghĩa, trả JSON qua **MCP, REST, webhook**. Không có UI phân tích cho người bán; người dùng là người dựng agent.

**(b) Giá thật.** ✅ Pro **$19/mo** ($190/năm): 25 Watcher (mỗi Watcher = 1 kênh: subreddit, user Reddit, HN, Mastodon, RSS, X), quét mỗi giờ; Keyword Monitor 20 từ khoá toàn Reddit (quét ~hằng ngày); 12 tháng lịch sử; 200 live-read/ngày; 10 alert; 1 seat; 3 webhook. Scale **$79/mo** ($790/năm): 100 Watcher, 75 keyword, lịch sử không giới hạn. Team **từ $299/mo** (phải liên hệ). Trial 14 ngày **không cần thẻ**.

**(c) Moat.** Pipeline tự chạy (tự nhận "không dùng API thương mại của Reddit", không bị rate-limit), embed sẵn để tìm ngữ nghĩa, và **định dạng MCP** — moat là *hạ tầng + hợp đồng dữ liệu*, không phải nội dung.

**(d) Ba điểm mạnh.**
1. **Bán "slot" chứ không bán "seat"**: 25 Watcher = 25 đơn vị theo dõi, dùng thế nào tuỳ khách. Giá trị cảm nhận cao hơn "1 người dùng".
2. **Trial không cần thẻ** — đối lập với Subreddit Signals (bắt buộc thẻ). Trong nhóm này, không-thẻ là lợi thế chuyển đổi.
3. **Neo giá bằng chi phí thay thế**: "Reddit API $12.000/mo, X enterprise $42.000/năm" — dạy khách so sánh với hạ tầng, không so với tool khác cùng giá.

**(e)** Phán đoán: **Không** (chỉ dữ liệu thô + embed). Hành động: **Không** (agent của khách làm). Outcome learning: **Không**. Đây là sản phẩm *thay thế tầng nền tảng*, không phải đối thủ của Lens/Pipeline.

**(f)**
- `[PLT]` **MCP + REST + webhook là "cửa hàng" mới của dữ liệu.** Nếu RIGHTLY không mở API/MCP cho Lens, sẽ có bên bán "dữ liệu cộng đồng VN" cho agent của khách trước. Yêu cầu: **v1 của nền tảng phải có endpoint đọc (feed + entity + evidence) có phân quyền theo tầng dữ liệu**, không chỉ UI.
- `[PLT]` **Định giá theo đơn vị theo dõi (watch slot) thay vì seat** phù hợp với chi phí biến đổi của RIGHTLY (mỗi nguồn/subreddit/nhóm là một luồng quét). Đề xuất: gói Solo $79 tính theo **số nhóm/nguồn + số lượt chấm**, không theo người dùng — vì người dùng thật của SME Việt Nam thường 1–2 người.
- `[RAD]` **Đừng bao giờ để giá của mình phụ thuộc giá retail của nền tảng.** Prowlo sống được vì tự chủ pipeline; RIGHTLY phải coi "capture 1 chạm" + nguồn Xanh là *đường sống*, không phải tính năng phụ.

**(g)** [prowlo.com/pricing](https://prowlo.com/pricing) · [prowlo.com/faq](https://prowlo.com/faq) · [prowlo.com/blog/why-gummysearch-shut-down](https://prowlo.com/blog/why-gummysearch-shut-down). Truy cập 29/11/2026.

---

### 2.3. AILeads — "GEO" hoá Reddit: bán vị trí trong câu trả lời AI

**(a)** Tìm hội thoại người mua trên Reddit (Startup mở thêm YouTube, Quora, LinkedIn), soạn nháp "citation-ready", chấm **AI Visibility Score** hằng tuần (ChatGPT/Perplexity/Google AI), kèm kế hoạch nội dung SEO 3 tháng. Định vị: "Reddit là nguồn được AI trích dẫn nhiều nhất, hãy xuất hiện ở đó".

**(b) Giá thật.** ✅ Founder **$19/mo khi trả năm** (hiển thị cạnh $26/mo), 1 website, 1 GEO scan/tuần, 30 keyword, 1 nền tảng Reddit. Startup **$39/mo trả năm** (cạnh $69/mo), 5 website, 10 GEO scan/tuần, 4 nền tảng. Agency custom. Trang tự so sánh: "Startup thay Devi & ReplyGuy ($49/mo mỗi bên) — không tính theo lượt".

**(c) Moat.** Không có moat dữ liệu; moat là **gói ghép** (lead + GEO + nội dung) và giá rẻ. Điểm tự khai: 1.576+ người dùng ⚠️.

**(d) Ba điểm mạnh.**
1. **Bán "được AI trích dẫn" như KPI** — chuyển từ "tìm lead" sang "được nhắc trong câu trả lời", đúng tâm lý 2026.
2. **Định giá theo "không tính theo lượt"** — phản ứng trực tiếp với mệt mỏi credit của thị trường (đối lập repco/Pulse/Subreddit Signals).
3. **Nói rõ "post từ tài khoản của bạn, không bot, không shadowban"** — biến sự thận trọng thành lợi ích bán hàng.

**(e)** Phán đoán: **Một phần** (AI Visibility Score theo tuần; không có score+reason+confidence cho từng người). Hành động: **Có** (nháp + hướng dẫn đăng tay). Outcome learning: **Không** (đo visibility, không đo chuyển đổi).

**(f)**
- `[RAD]` **"Được AI trích dẫn" là một làn Radar mới, rẻ, và chưa ai làm ở VN.** Yêu cầu: Radar v1 nên có làn "thương hiệu/đối thủ đang được AI nhắc thế nào trong ngành của bạn" (quét ChatGPT/Perplexity/Google AI bằng 5–10 prompt ngành) — chi phí thấp, giá trị cảm nhận cao, tăng tốc độ hiểu "thị trường đang nghĩ gì".
- `[PIP]` **Đừng bán "số lượt"; bán "số quyết định đúng".** AILeads định giá theo website + scan, không theo credit; RIGHTLY nên có một gói **không đếm credit** (chỉ trần thread/ngày) để dễ bán cho SME — vì SME Việt Nam dị ứng với "credit".

**(g)** [aileads.now/pricing](https://www.aileads.now/pricing) · [aileads.now](https://www.aileads.now/). Truy cập 29/11/2026.

---

### 2.4. Redreach — phe "tự động gửi", và là mỏ vàng bài học về giới hạn tiếp cận

**(a)** Tìm thread Reddit có ý định mua (kể cả thread rank Google), gợi ý reply, theo dõi brand/đối thủ 24/7, và **gửi DM hàng loạt** qua Chrome extension (target: thành viên subreddit, người comment trong thread, hoặc CSV username).

**(b) Giá thật.** ✅ Theo `llms.txt` chính thức: **Startup $19 → Professional $79**, thêm **gói 3 ngày $12**; seat 1/2/3; từ 20–60 keyword tuỳ gói; MCP + REST API từ gói Growth. (Trang `/pricing` không render được bằng fetch; xem mục 5.) ⚠️ Một thư mục (indieai.directory, 15/9/2026) ghi $99/$199/$299 — **sai/không khớp** với nguồn chính thức, dùng để minh hoạ rằng listing bên thứ ba không đáng tin.

**(c) Moat.** Chrome extension chạy trên phiên đăng nhập của khách (không cần API), kho thread rank Google, và **bộ máy chống ban** — đây là moat *kỹ thuật liều lĩnh*, không phải moat dữ liệu.

**(d) Ba điểm mạnh.**
1. **Giới hạn tiếp cận được viết thành thông số sản phẩm**: delay ngẫu nhiên 1–60 giây giữa các tin, **hạn mức/ngày theo tuổi tài khoản**, ngẫu nhiên hoá mẫu tin, **tự động chặn gửi trùng người** (dedupe). Đây chính là "trần" mà RIGHTLY cần, nhưng Redreach đặt ở tầng *tài khoản*, không phải tầng *cộng đồng*.
2. **Spintax** — nhiều biến thể câu cho mỗi người nhận, để tránh bị nhận diện là khuôn mẫu. RIGHTLY làm ngược (kiểm tra lặp khuôn để *không* gửi trùng khuôn) nhưng cùng một logic: **khuôn mẫu là dấu hiệu bị chặn**.
3. **CRM nội bộ cho lead Reddit**: trạng thái DM, tỷ lệ phản hồi, nhắc follow-up, không nhắn trùng — tức là có **dữ liệu outcome thô** (ai trả lời), dù không thấy vòng học.

**(e)** Phán đoán: **Một phần** (AI relevance score + gợi ý reply; không có confidence/hạn dùng). Hành động: **Có, tự động** (DM hàng loạt) — ngược triết lý RIGHTLY. Outcome learning: **Một phần** (CRM ghi phản hồi, không đưa lại vào chấm điểm).

**(f)**
- `[PIP]` **Trần phải đặt ở cấp thread và cấp cộng đồng, không chỉ cấp người dùng.** Redreach giới hạn theo tài khoản (delay, tuổi tài khoản) nên 10 người bán cùng ngành vẫn có thể dội 1 thread. RIGHTLY đã có PIP-008 (trần mỗi thread) và đo overlap — **giữ bằng mọi giá, và biến nó thành điểm bán**: "thread này đã có 3 người trả lời, bạn là người thứ 4 — có nên không?".
- `[PIP]` **Kiểm tra lặp khuôn (PIP-003) phải so với toàn workspace và có "khuôn đã dùng 30 ngày"**, không chỉ câu vừa gửi: vì chất liệu để bị chặn là *pattern*, không phải *trùng lặp*.
- `[PIP]` **Không bao giờ bán tính năng tự gửi.** Redreach phải xây cả bộ chống ban để làm được điều đó — chi phí đó là chi phí chôn. RIGHTLY nên nói thẳng trong onboarding: "chúng tôi không gửi thay bạn, vì gửi thay là lý do các tool kia bị ban".
- `[PLT]` **Đừng xây trên phiên đăng nhập của khách** (extension tự động DM) — đây là vùng Đỏ của RIGHTLY (`PRD-NEN-TANG.md` §4). Ghi nhận: đối thủ có thể làm, nhưng đó là rủi ro sống còn về pháp lý và niềm tin.

**(g)** [redreach.ai/llms.txt](https://redreach.ai/llms.txt) · [redreach.ai](https://redreach.ai) · đối chiếu [headsup.bot — Redreach changes](https://headsup.bot/changes/redreach-ai) (7/9/2026). Truy cập 29/11/2026.

---

### 2.5. RedShip — phe "người dùng tự đăng", đánh mạnh vào SEO/compare

**(a)** Theo dõi hội thoại Reddit mô tả đúng vấn đề sản phẩm của bạn, chấm điểm liên quan, soạn nháp theo giọng bạn, **bạn tự đăng**; kèm theo dõi đối thủ, cơ hội SEO hằng tuần, theo dõi "AI citations".

**(b) Giá thật.** ✅ Founder **$29/mo** (1 sản phẩm, 10 keyword, 3 đối thủ, 1 seat, email/Slack) · Company **$49/mo** (3 sản phẩm, 30 keyword, 10 đối thủ, 3 seat, thêm webhook). Chạy Black Friday **−50% năm đầu**: $14,50 / $24,50.

**(c) Moat.** **Nội dung so sánh** (hàng chục trang `best-*-alternatives`, `vs` được viết riêng từng đối thủ, có ngày kiểm giá) + MCP + tốc độ ra tính năng. Đây là moat *phân phối*, không phải dữ liệu — và nó hiệu quả: họ tự công bố "2.255+ người dùng" ✅.

**(d) Ba điểm mạnh.**
1. **Mỗi trang so sánh đều ghi ngày kiểm giá và nói rõ thiên vị** ("we're obviously biased… leave you to decide"). Chuẩn bằng chứng này cao hơn hầu hết đối thủ — RIGHTLY nên copy *cách* họ làm, không copy nội dung.
2. **Đóng gói "bạn tự đăng" như lợi ích an toàn**, không như hạn chế.
3. **Giá theo sản phẩm/brand**, không theo người dùng — đúng với SME nhiều brand nhỏ.

**(e)** Phán đoán: **Một phần** (relevance scoring; không thấy reason/confidence). Hành động: **Có** (nháp + gợi ý, người dùng đăng). Outcome learning: **Không** (theo dõi SEO/AI citation, không theo dõi chuyển đổi).

**(f)**
- `[PLT]` **Trang so sánh có ngày kiểm giá là một tài sản nền tảng.** Yêu cầu: mọi trang "so sánh/đối thủ" của RIGHTLY phải có `verified_at` hiển thị và một script kiểm giá tự động (nếu không, 6 tháng sau cả bộ nội dung thành sai).
- `[PIP]` **Giá theo brand, không theo seat** cho phân khúc SME VN (một người bán có thể có 2–3 brand/ngành). Cân nhắc: Solo $79 = 2 brand, không phải 1.

**(g)** [redship.io/pricing](https://redship.io/pricing) · [redship.io/llms.txt](https://redship.io/llms.txt). Truy cập 29/11/2026.

---

### 2.6. Subreddit Signals — sản phẩm gần triết lý RIGHTLY nhất, và cách họ "bán sự khan hiếm"

**(a)** Theo dõi các subreddit đã chọn, **xếp hạng theo độ phù hợp + ý định mua + cơ hội tương tác**, hàng đợi tương tác (Engagement Queue), Comment Builder + Voice Profiles, "Pain Points Radar", tình báo đối thủ, và **attribution** (pixel ghi visit/chuyển đổi theo subreddit + nguồn AI: ChatGPT/Perplexity/Gemini/Copilot/Claude). Không tự đăng; chạy trên **API chính thức của Reddit**.

**(b) Giá thật.** ✅ Starter **$29/mo** ($24/mo trả năm, $288/năm): 1 brand, 10 subreddit, **15 Lead Token/tuần**. Pro **$59/mo** ($49,17/mo trả năm, $590/năm): 5 brand, 25 subreddit, **25 token/tuần**, attribution, Pain Points Radar, competitor intelligence, campaign automations. Trial 14 ngày **bắt buộc thẻ**. ◐ Gói Managed $2.000/mo (theo RedShip, đọc trang họ 14/9/2026 — không thấy trên trang giá chính thức).

**(c) Moat.** **Phân loại ý định mua** (theo trang chính thức: "toàn bộ phổ từ Problem-Aware đến Purchase-Ready"; RedShip mô tả 7 giai đoạn ◐) + **token hoá hành động** + attribution first-party. Không có moat dữ liệu (dùng API chính thức) — moat là *taxonomy + cách đóng gói*.

**(d) Ba điểm mạnh.**
1. **"Lead Token" là cách bán sự khan hiếm**: 15–25 lượt "mở khoá và hành động"/tuần. Vừa là trần tự nhiên chống spam, vừa là đơn vị giá dễ hiểu, vừa khiến khách thấy mỗi lượt có giá trị. **Đây là bài học trực tiếp cho "trần thread/slot ngày" của RIGHTLY.**
2. **Attribution là tính năng trả phí**: pixel first-party ghi visit + conversion theo subreddit và theo nguồn AI — biến "hoạt động" thành "kết quả đo được", dù chưa đưa kết quả ngược vào chấm điểm.
3. **Trung thực về giới hạn**: nói rõ không auto-post, có mục "Scope note" về dữ liệu, và trang FAQ thừa nhận "không có free tier, không chơi trò free tier".

**(e)** Phán đoán: **Một phần** (fit + intent stage + engagement opportunity; không thấy lý do/confidence/hạn dùng công khai). Hành động: **Có** (nháp, hàng đợi, người dùng đăng). Outcome learning: **Một phần** (đo visit/conversion; chưa có bằng chứng dùng để học lại mô hình chấm điểm).

**(f)**
- `[PIP]` **Token hoá "lượt hành động" theo tuần** thay vì "số lead": người dùng học được rằng mỗi câu trả lời là một quyết định có chi phí. RIGHTLY nên hiển thị **"slot còn lại hôm nay"** như một phần của UI, và **trần thread** là lý do hiển thị khi bị chặn (minh bạch thay vì im lặng).
- `[RAD]` **"Pain Points Radar" là tên gọi đáng học**: nó bán *nỗi đau đang lên* như một feed riêng, tách khỏi feed lead. RIGHTLY đã có làn này — nên đặt tên và tách thành bề mặt riêng trong Radar (không trộn với lead).
- `[PIP]` **Attribution phải là gói trả phí (PIP), không phải tính năng miễn phí**: đây là thứ chứng minh giá trị và là dữ liệu cho vòng học. Nhưng phải **nói rõ giới hạn** (pixel chỉ đo được click/visit, không đo được "khách nhắn Zalo").

**(g)** [subredditsignals.com/pricing](https://www.subredditsignals.com/pricing) · [subredditsignals.com](https://www.subredditsignals.com/) · [redship.io/reddit-tool/subredditsignals](https://redship.io/reddit-tool/subredditsignals) (14/9/2026). Truy cập 29/11/2026.

---

### 2.7. Pulse (usepulse.ai) — bán "qualified lead/tháng", tức là bán gần như theo kết quả

**(a)** Theo dõi Reddit 24/7 quanh từ khoá/đối thủ, chấm điểm lead, AI Visibility (quét ChatGPT/Gemini), "AEO opportunity engine", AI soạn nháp, cảnh báo Slack/Teams/email; gói Enterprise là **đội của Pulse chạy engagement hộ**.

**(b) Giá thật.** ✅ Starter **$29/mo** (~**150 lead đủ chuẩn**/tháng, 3.000 lead được chấm, 40 keyword, 5 đối thủ, 1 seat, +$15/seat) · Growth **$99/mo** (~1.500 lead, 30.000 chấm, 80 keyword, 20 đối thủ, 3 seat) · Enterprise custom. Trả năm: **$232/năm (~$19/mo)** và **$792/năm (~$66/mo)**. Bảo đảm hoàn tiền 3 ngày.

**(c) Moat.** **Đơn vị bán là "lead đủ chuẩn"** + API/white-label cho reseller (trang `/resellers` cho phép nhúng engine, tự đặt giá, giữ margin) + dữ liệu AI visibility. Đây là moat *phân phối qua kênh*.

**(d) Ba điểm mạnh.**
1. **Bán theo kết quả gần nhất trong nhóm**: khách mua "150 lead đủ chuẩn", không mua "40 keyword". Chuẩn "đủ" do họ định nghĩa nhưng ít nhất nó buộc họ phải nói về chất lượng.
2. **Có API mẫu trả về đúng thứ RIGHTLY cần**: `{ score: 94, intent: "high", draft: "…" }` — và họ gọi draft là "spam-safe reply". Tức là thị trường đã quen với *score + intent + draft* trong một payload.
3. **Có kênh reseller/white-label** — một cách mở rộng không cần bán trực tiếp, phù hợp nếu RIGHTLY muốn đi qua agency VN.

**(e)** Phán đoán: **Một phần** (score + intent; không có reason/confidence/hạn dùng công khai). Hành động: **Có** (draft + gửi tay; Enterprise thì Pulse làm hộ). Outcome learning: **Không** (AI visibility là chỉ số thị trường, không phải kết quả của người bán).

**(f)**
- `[PIP]` **Định nghĩa "lead đủ chuẩn" thành một con số công khai** (ví dụ: "≤ 10 lead/ngày, mỗi lead có bằng chứng + lý do + hạn dùng"). Đây là cách duy nhất để bán $79 khi đối thủ bán $29 kèm 150 lead: **bán độ chính xác, không bán số lượng.**
- `[PLT]` **Chuẩn bị endpoint kiểu reseller** (score + evidence + draft) ngay từ kiến trúc, kể cả chưa mở: nếu mở sau sẽ phải viết lại Lens. Yêu cầu: Lens API trả **score, reason, confidence, expires_at, risk** — thứ mà payload của Pulse *không* có.

**(g)** [usepulse.ai/pricing](https://usepulse.ai/pricing) · [usepulse.ai/resellers](https://usepulse.ai/resellers). Truy cập 29/11/2026.

---

### 2.8. Linkeddit — bằng chứng rằng "Reddit lead-gen" một mình không giữ được

**(a)** Trước đây: tìm lead Reddit, chấm ý định, viết nội dung, monitor từ khoá/đối thủ, MCP. **Hiện tại**: trang giá chỉ còn **một gói "Compete" $60/mo** — tình báo đối thủ hằng tuần (12 đối thủ, giá/ra mắt/gọi vốn/review G2-Capterra), Google rankings, **Answer Radar** (AI engine đang tiến cử ai, trích nguồn nào), Claude connector 34 tool. Tự công bố "10k+ founders and businesses" ✅.

**(b) Giá thật.** ✅ **$60/mo, một gói duy nhất**. ◐ Giá cũ theo listing 2025–đầu 2026: Pro $29/mo, Compete $99/mo, lifetime $199.

**(c) Moat.** Đo lường "AI trả lời ai" + dữ liệu review/đối thủ + MCP. Không còn moat Reddit.

**(d) Ba điểm mạnh.**
1. **Dám bỏ tính năng không có moat** và dồn vào thứ đo được (AI citation, đối thủ). Đây là *case study về sự sống còn*: Reddit lead-gen ở dải $19–49 đã quá đông.
2. **Giá một gói, không bậc thang** — giảm ma sát quyết định; phù hợp khi sản phẩm đã hẹp.
3. **MCP "34 tool"** — biến sản phẩm thành bộ công cụ cho agent, không phải dashboard.

**(e)** Phán đoán: **Một phần** (brief đối thủ "chấm điểm theo ưu tiên"; không có confidence). Hành động: **Một phần** (khuyến nghị/gap + fix, không soạn lời cho người bán). Outcome learning: **Một phần** (đo lại sau khi publish — "re-measurement"; đây là dạng vòng học hẹp).

**(f)**
- `[LEN]` **"Đo lại sau khi sửa" là mầm của vòng học** — RIGHTLY nên có bước "đo lại" tương tự: sau khi người dùng đăng câu trả lời, sau 7/30 ngày kiểm tra thread đó có thêm phản hồi/traffic không, và hiển thị "lần trước cách này hiệu quả/không".
- `[RAD]` **Cảnh báo chiến lược**: nếu một tool $60 pivot khỏi Reddit lead-gen sang "AI visibility", thì vùng "chấm điểm Reddit" đã bị ép giá. RIGHTLY **không được** định vị ở đó.

**(g)** [linkeddit.com/pricing](https://linkeddit.com/pricing) · [linkeddit.com/alternatives/alternative-to-redreach](https://linkeddit.com/alternatives/alternative-to-redreach) (giá cũ). Truy cập 29/11/2026.

---

### 2.9. Threvly — sản phẩm có *hình dạng* giống RIGHTLY nhất, và cũng là cảnh báo rõ nhất

**(a)** Quét bài mới trong 10 subreddit đã chọn + thread Reddit rank Google + tìm brand/đối thủ toàn Reddit; **chấm fit 0–100 kèm lý do 1 dòng**; gộp **lead theo người**; soạn nháp reply/DM đọc cả thread; báo cáo nỗi đau theo subreddit; MCP (Claude/Cursor…). Người dùng tự đăng.

**(b) Giá thật.** ✅ **$50/mo, một giá, mỗi sản phẩm** — không credit, không phí theo reply, không khoá năm. 1 sản phẩm, 10 subreddit, quét **10 phút/lần**, 5 tìm kiếm Google/sản phẩm; tối đa **10 brand mention/tháng từ tài khoản Reddit đã "warm"**; tháng đầu miễn phí (Black Friday), không cần thẻ.

**(c) Moat.** Tốc độ quét (10 phút) + **chất lượng lọc** (bỏ bài self-promo, tuyển dụng, rant — và **giải thích vì sao bỏ**) + gộp theo người + MCP + "không bao giờ tự đăng". Một phần moat nằm ở *thái độ* (an toàn, minh bạch) chứ không ở dữ liệu — họ dùng API chính thức của Reddit.

**(d) Ba điểm mạnh.**
1. **Lọc có lý do hiển thị**: bài bị bỏ ghi rõ "Skipped · Self-promotion" / "Skipped · Job post", kèm điểm fit. Đây là **cách lọc vendor/bot tốt nhất trong cả nhóm** — và là thứ RIGHTLY cần cho "nỗi đau đang lên" (bài seeding của đối thủ).
2. **Gộp lead theo người** + DM mở bằng chi tiết từ bài của chính họ — đúng hướng Lens (gộp theo người), dù chưa có confidence/hạn dùng.
3. **Một giá, không credit** — đơn giản hoá tối đa; "nếu một reply thành một khách thì đã hoàn vốn" là câu bán hàng rất mạnh cho SME.

**(e)** Phán đoán: **Một phần (gần nhất với "đủ")** — có score 0–100 + reason 1 dòng; **không có confidence, không có expires_at**. Hành động: **Có** (reply + DM draft, queue qua MCP, người dùng bấm gửi). Outcome learning: **Không** (có `get_stats`, `audience_report`; không thấy outcome → chấm điểm).

**(f)**
- `[LEN]` **Score + reason đã thành chuẩn ở $50; RIGHTLY phải bán thứ cao hơn: confidence + hạn dùng + rủi ro.** Yêu cầu cụ thể: thẻ Lens hiển thị "điểm 82/100 · vì sao: 3 dòng · tin được: cao/trung bình · còn 6 giờ để trả lời hữu ích". Không có "còn X giờ" thì Lens chỉ là một phiên bản tiếng Việt của Threvly.
- `[RAD]` **Danh sách "bị bỏ và vì sao" phải là bề mặt người dùng thấy** (không chỉ log nội bộ): nó chứng minh hệ thống không spam và dạy người dùng cách đọc cộng đồng. Yêu cầu: Radar có tab "Đã bỏ qua" với lý do (vendor/bot/tuyển dụng/rant/sai thị trường) và cho người dùng sửa lý do (dữ liệu vàng cho vòng học).
- `[PIP]` **"Warm account brand mentions" là vùng xám không nên chạm.** Threvly bán 10 lượt/tháng từ tài khoản được "warm" — nghe như seeding có trả tiền. RIGHTLY nên tuyên bố ngược lại và biến nó thành điểm khác biệt: "không tài khoản ảo, không upvote mua".

**(g)** [threvly.com/pricing](https://threvly.com/pricing) · [threvly.com/llms.txt](https://threvly.com/llms.txt) · [threvly.com](https://threvly.com/). Truy cập 29/11/2026.

---

### 2.10. repco.ai — bán "tần suất tiếp cận" và cho thấy trần tiếp cận nên đặt ở đâu

**(a)** "AI sales rep" cho Reddit + LinkedIn: theo dõi tín hiệu mua, chấm ý định **1–10**, soạn DM theo giọng người dùng và **gửi từ tài khoản của họ** (DM, comment, connection request). Định vị: "không cold email, không danh sách scrape, không SDR".

**(b) Giá thật.** Free **$0** (250 credit/tháng, chỉ theo dõi, "lower reach frequency") · Pro **$69/mo** (trang hiển thị cạnh mức $89/mo, có dòng "Save $120" khi trả năm; **chiều giá chưa rõ** ⚠️), 2.000 credit/tháng, gửi DM/comment/connection, "full reach frequency", mua thêm credit pack. Không cần thẻ; hoàn tiền 14 ngày.

**(c) Moat.** **Tần suất** và kênh (Reddit 15 phút, LinkedIn 2–4 giờ) + tài khoản người dùng làm kênh gửi. Không có moat dữ liệu.

**(d) Ba điểm mạnh.**
1. **Tần suất tiếp cận là một biến giá riêng** ("lower/full reach frequency"), tách khỏi số credit — đây là cách đóng gói "trần" tinh vi nhất trong nhóm.
2. **Ngưỡng chính xác + tuổi tín hiệu**: chỉ tín hiệu **≥6/10** mới vào inbox, **bài cũ hơn 48 giờ bị bỏ** ("hội thoại đã trôi"). Đây là **hạn dùng thô** — thứ gần nhất với `expires_at` của RIGHTLY mà đối thủ có.
3. **Nhịp quét theo nền tảng** (Reddit 15 phút, LinkedIn 2–4 giờ) vì "LinkedIn phát hiện nhanh hơn" — chi tiết vận hành đáng học cho nền tảng đa nguồn.

**(e)** Phán đoán: **Một phần** (score 1–10; ngưỡng; không có reason/confidence công khai). Hành động: **Có, tự động gửi** (ngược triết lý RIGHTLY). Outcome learning: **Không** (inbound monitoring có, học từ kết quả không thấy).

**(f)**
- `[LEN]` **Hạn dùng phải là một trường dữ liệu, không phải một câu chữ.** repco cắt ở 48 giờ cho tất cả; RIGHTLY nên làm theo *độ nóng của nhánh* (`PRD-LENS.md`: `expires_at` tính theo độ nóng — LEN-012/013) và hiển thị đếm ngược. Đây là khác biệt kỹ thuật rõ ràng và dễ demo.
- `[PIP]` **Bán "tần suất" như một biến giá**: gói Solo $79 = "tối đa 5 lượt ấm/ngày, 1 thread/ngày"; gói $199 = "10 lượt/ngày, 3 thread/ngày"; đây vừa là trần chống cháy kênh vừa là thang giá tự nhiên, không cần credit.
- `[PLT]` **Ghi nhận rủi ro cạnh tranh**: nếu đối thủ nước ngoài làm được auto-DM trên Reddit/LinkedIn, họ sẽ không làm được trên Facebook VN (không có API). Đó là hào của RIGHTLY — nhưng cũng là lý do phải giữ vùng Xám có rào chắn thay vì bỏ.

**(g)** [repco.ai/pricing](https://repco.ai/pricing) · [repco.ai/blog/reddit-linkedin-cross-platform-intent-detection](https://repco.ai/blog/reddit-linkedin-cross-platform-intent-detection) (24/4/2026). Truy cập 29/11/2026.

---

### 2.11. ReplyGuy — "reply quota" ở dải $19–99, và bài học về việc bán *phản ứng* thay vì *phán đoán*

**(a)** Sinh reply cho **X/Twitter** theo giọng người dùng ("Write Like Me™"), extension Chrome, chống bị nhận diện là AI; theo dõi mention Reddit/X và viết reply (theo RedShip ◐). Người dùng mục tiêu: người làm nội dung, agency.

**(b) Giá thật.** ✅ Free ($0, 10 reply/tháng) · X Basic **$19** (300 reply) · X Pro **$49** (500) · X Business **$99** (1.000, 10 user); trả năm −20%; hoàn tiền 30 ngày.

**(c) Moat.** Gần như không: "giọng của bạn" + extension + thương hiệu. Đây là sản phẩm **hàng hoá thuần** — mọi thứ đều copy được trong 2 tuần.

**(d) Ba điểm mạnh.**
1. **Đơn vị giá là "số reply"** — dễ hiểu, dễ mua, nhưng cũng là lời thú nhận rằng sản phẩm chỉ là *máy sinh câu*.
2. **"Anti-AI detection"** được bán như tính năng — bằng chứng rằng thị trường coi "giống người" là giá trị; RIGHTLY nên bán **"không cần giả vờ"** (người thật, tên thật, lý do thật).
3. **Free tier 10 reply** + hoàn tiền 30 ngày: mức cam kết thấp, dễ thử.

**(e)** Phán đoán: **Không** (không chấm điểm ai, không lý do). Hành động: **Có** (sinh lời, đăng tay). Outcome learning: **Không** (analytics engagement, không học từ chuyển đổi).

**(f)**
- `[PIP]` **Đừng bán "số câu".** ReplyGuy bán quota reply; thứ RIGHTLY bán là *quyết định nên nói gì với ai* — nếu giá tính theo câu, khách sẽ so với $19 và thấy đắt.
- `[PIP]` **Chống lặp khuôn là lợi thế đạo đức, không chỉ kỹ thuật.** ReplyGuy phải "giấu AI"; RIGHTLY nên nói "câu này không giống 12 câu bạn đã gửi tháng trước — sửa lại". Cùng một phép đo, ngược mục đích, và mục đích của RIGHTLY bán được cho người bán nghiêm túc.

**(g)** [replyguy.appendment.com/pricing](https://replyguy.appendment.com/pricing) · [redship.io/reddit-tool/replyguy](https://redship.io/reddit-tool/replyguy) ◐. Truy cập 29/11/2026.

---

### 2.12. Devi AI — đối thủ gần nhất về *bề mặt dữ liệu* (nhóm Facebook kín, đa ngôn ngữ)

**(a)** Theo dõi từ khoá trên **11+ nền tảng**: Facebook Groups (**công khai và kín, không cần quyền admin**), X, LinkedIn, Reddit, Nextdoor, Quora, YouTube, WhatsApp Groups, Bluesky, Telegram, Threads, TikTok, Craigslist. ChatGPT phát hiện ý định mua, reply/DM 1 click, webhook, đa ngôn ngữ, "Devi Anywhere" (assistant), white-label cho agency.

**(b) Giá thật.** ⚠️ Bảng giá render bằng JS nên **không đọc trực tiếp được**; schema.org trên chính trang ghi **$49,00/tháng**; Capterra/SoftwareAdvice ghi **$49,50/tháng** (◐, có ngày 2026). Cơ chế: **25 nhóm cơ bản**, mua thêm **$2/nhóm** (FB, WhatsApp, Reddit, Telegram); trial 10 ngày giá $1; trả năm tặng 2 tháng.

**(c) Moat.** **Độ phủ nền tảng + khả năng đọc nhóm kín không cần admin** — gần như chắc chắn dùng phiên đăng nhập/extension (vùng Đỏ theo `PRD-NEN-TANG.md` §4) hoặc quan hệ dữ liệu đặc biệt. Đây là moat *truy cập*, rất khó sao chép hợp pháp — và rất dễ mất.

**(d) Ba điểm mạnh.**
1. **Đa ngôn ngữ tuyên bố rõ** ("tất cả ngôn ngữ được hỗ trợ") — nghĩa là tiếng Việt **đã nằm trong tầm với của một tool $49**; RIGHTLY không còn "chưa ai làm tiếng Việt" như một hào tuyệt đối.
2. **Bán theo "nhóm" (25 nhóm, +$2/nhóm)** — đơn vị giá khớp trực giác người dùng Facebook VN ("tôi muốn theo dõi 25 nhóm") hơn là "keyword".
3. **White-label cho agency** — kênh phân phối mà RIGHTLY nên tính đến (agency VN bán lại cho SME).

**(e)** Phán đoán: **Một phần** (buyer-intent detection; không công bố score/reason/confidence). Hành động: **Có** (reply/DM 1 click, người dùng gửi). Outcome learning: **Không**.

**(f)**
- `[PLT]` **Đối thủ đọc được nhóm kín — RIGHTLY thì không (và không nên).** Hệ quả: phải thắng bằng **chất lượng phán đoán + đường Xanh hợp pháp**, và phải nói rõ điều đó trong bán hàng: "chúng tôi không đọc nhóm kín của bạn; chúng tôi đọc nhóm công khai + nội dung bạn chủ động chụp". Yêu cầu: **PLT-011/012 (capture 1 chạm) phải lên v1**, vì đó là con đường duy nhất để có dữ liệu nhóm kín một cách hợp pháp.
- `[RAD]` **Định giá theo "số nhóm"** là gợi ý mạnh cho gói Radar/Lens: người bán VN nghĩ theo nhóm, không theo keyword. Đề xuất: Solo $79 = 25 nhóm + 5 chủ đề; $199 = 100 nhóm + 20 chủ đề.
- `[LEN]` **Đa ngôn ngữ không phải hào; phán đoán tiếng Việt mới là hào.** Devi dịch từ khoá, nhưng không hiểu "chốt đơn", "ib", "sỉ", "combo", tiếng lóng ngành. Yêu cầu: Lens phải có **từ điển tín hiệu tiếng Việt theo ngành** (kế toán, HR, bán lẻ, mỹ phẩm…) làm tài sản, không chỉ prompt.

**(g)** [ddevi.com/en/pricing](https://ddevi.com/en/pricing) · [Capterra — Devi](https://www.capterra.co.uk/software/1033134/devi) ◐ · [SoftwareAdvice — Devi](https://www.softwareadvice.com/social-listening-tools/devi-profile/) ◐. Truy cập 29/11/2026.

---

## 3. Bảng khoảng trống

Ký hiệu: ✅ có, rõ ràng · ◐ một phần / có dấu hiệu · ❌ không có. Cột "phán đoán" = **score + reason + confidence (+ hạn dùng)** cùng lúc; chỉ có score mà không có reason/confidence thì tính ◐.

| Sản phẩm | Phán đoán (score+reason+confidence) | Hành động (NBA/soạn lời/đăng) | Vòng học từ outcome | Local VN |
|---|---|---|---|---|
| GummySearch (chết) | ◐ (AI pattern, không score theo người) | ❌ | ❌ | ❌ |
| Prowlo | ❌ (chỉ dữ liệu) | ❌ | ❌ | ❌ |
| AILeads | ◐ (AI visibility score theo tuần) | ✅ (nháp, đăng tay) | ❌ | ❌ |
| Redreach | ◐ (relevance score) | ✅ (DM tự động) | ◐ (CRM ghi phản hồi) | ❌ |
| RedShip | ◐ (relevance score) | ✅ (nháp, đăng tay) | ❌ | ❌ |
| Subreddit Signals | ◐ (fit + intent stage) | ✅ (queue + nháp) | ◐ (pixel attribution) | ❌ |
| Pulse | ◐ (score + intent) | ✅ (draft/tay; Enterprise làm hộ) | ❌ | ❌ |
| Linkeddit | ◐ (brief đối thủ có chấm ưu tiên) | ◐ (gap + fix, không soạn lời) | ◐ (đo lại sau publish) | ❌ |
| Threvly | ◐ **gần nhất**: score 0–100 + reason 1 dòng; thiếu confidence | ✅ (nháp + queue, người dùng gửi) | ❌ | ❌ |
| repco | ◐ (score 1–10 + ngưỡng 6 + cắt 48h = hạn dùng thô) | ✅ (tự gửi) | ❌ | ❌ |
| ReplyGuy | ❌ | ✅ (sinh lời) | ❌ | ❌ |
| Devi AI | ◐ (intent detection) | ✅ (1-click reply/DM) | ❌ | ◐ (đa ngôn ngữ, không có UI/ngữ cảnh VN) |
| **RIGHTLY (mục tiêu)** | **✅ score + reason + confidence + expires_at + risk** | **✅ NBA + soạn lời + người dùng bấm gửi** | **✅ outcome → vòng học** | **✅ tiếng Việt, nhóm FB VN, Voz/Tinhte/YouTube VN** |

**Đọc bảng:**
- **Cột 1 trống gần như hoàn toàn.** Không sản phẩm nào công bố *confidence* và *hạn dùng* cùng lúc; gần nhất là repco (cắt 48 giờ) và Threvly (score + reason). Đây là khoảng trống lớn nhất và rẻ nhất để RIGHTLY chiếm — vì nó là *cách trình bày*, không phải tính năng mới.
- **Cột 2 đã bão hoà.** 10/12 có soạn lời; 3/12 gửi tự động. "Soạn nháp" không còn là điểm bán.
- **Cột 3 gần như trống.** Chỉ có attribution (Subreddit Signals), CRM phản hồi (Redreach), đo lại (Linkeddit) — **không ai đưa outcome trở lại mô hình chấm điểm**. Vòng học của Pipeline là lãnh thổ chưa ai chiếm, nhưng cũng là thứ khó bán nhất (khách phải tin mới ghi outcome).
- **Cột 4 trống** ở nhóm sản phẩm này. Người chơi VN (xem §3.1) ở tầng thấp hơn: scrape + cảnh báo.

### 3.1. Ai đã làm local/tiếng Việt/SEA? (câu hỏi 4)

| Sản phẩm | Ai làm | Làm gì | Bằng chứng | Đánh giá |
|---|---|---|---|---|
| **One Stop Social** | Global, có UI tiếng Việt | Theo dõi 25 nhóm FB công khai/kín, từ khoá không giới hạn, webhook CRM/Slack | Chrome Web Store (listing tiếng Việt), $29 ◐ | Cùng tầng "alert" với RIGHTLY Radar, giá rẻ; **không phán đoán, không hành động** |
| **Devi AI** | Global, đa ngôn ngữ | Nhóm FB kín không cần admin + 10 nền tảng | §2.12 | **Nguy hiểm nhất**: một bước bản địa hoá nữa là chạm thị trường VN |
| **TrendScan** | **Founder Việt Nam** (Product Hunt 27/5/2026) | Theo dõi Reddit, chấm intent, cảnh báo Email/Slack/Discord | [Product Hunt](https://www.producthunt.com/products/trendscan-find-customers-on-reddit) | Sản phẩm Việt nhưng bán cho thị trường Reddit global; giá ⚠️ chưa kiểm chứng |
| **RedToLead** | Việt Nam (`redtolead.com`, "500+ marketers", trial 14 ngày) | Karma, AI comment/post, bắt lead, brand monitoring, extension | redtolead.com (đọc 29/11/2026) | Tầng "công cụ tăng trưởng Reddit"; giá ⚠️ chưa đọc được (render JS) |
| **ToolMKT AI** | Việt Nam (Chrome extension) | Chấm điểm nhóm FB, tìm bài tiềm năng, gợi ý comment | Chrome Web Store + ExtWise | **Chỉ 4 người dùng, bị gắn cờ "AI-detected potential malware"** trên socket.dev — chưa phải đối thủ |
| **tudongsale.com / MKT / akabiz / Sotel** | Việt Nam | Social listening nhóm FB, quét comment, bóc SĐT/UID hàng loạt | blog/trang sản phẩm (2026) | Tầng **dữ liệu thô + scrape**; giá trị thấp, rủi ro pháp lý cao |

**Kết luận câu 4:** "chưa ai làm tiếng Việt" là **sai**. Đã có: (i) tool ngoại có UI Việt và đọc được nhóm FB kín (One Stop Social, Devi); (ii) tool Việt ở tầng scrape/alert (MKT, Sotel, ToolMKT); (iii) tool Việt làm Reddit cho thị trường global (TrendScan, RedToLead). **Chưa có** ai làm *lớp phán đoán + hành động + vòng học* bằng tiếng Việt cho nhóm FB Việt. Khoảng trống là thật nhưng **hẹp và đang hẹp lại**: Devi chỉ cách một bước bản địa hoá, còn các tool Việt chỉ cách một bước "thêm LLM chấm điểm".

---

## 4. Bài học xếp theo giá trị

### 4.1. Bài học số 1 — Sống trên dữ liệu người khác là mô hình kinh doanh có ngày hết hạn `[PLT]`

GummySearch: 135.000 người dùng, ~$35k MRR, 4 năm, chết vì **không đạt được thoả thuận cấp phép API thương mại với Reddit** (thông báo 6/11/2025; ngừng bán 30/11/2025; đóng hẳn 1/12/2026). Không phải vì sản phẩm dở, không vì hết nhu cầu: **một điều khoản, một nhà cung cấp**.
Con số đáng nhớ: API thương mại Reddit ~$0,24/1.000 call; một khách quét 500 subreddit/5 phút ≈ 3,6 triệu call/tháng ≈ **$864/tháng**; giấy phép thương mại đòi hợp đồng nhiều năm + chi tiêu tối thiểu sáu chữ số/năm (◐ Prowlo).

**Yêu cầu cụ thể cho RIGHTLY:**
1. `[PLT]` **Bảng "giá trần dữ liệu" cho từng nguồn**: giá/1.000 đơn vị hiện tại, giá nếu tăng ×10, doanh thu/khách, và ngưỡng mà tại đó gói $79 thành lỗ. Nếu một nguồn không chịu được ×10, nó là **nguồn cầu nối**, phải ghi rõ trong sổ đăng ký nguồn (PLT-025).
2. `[PLT]` **Chỉ số phụ thuộc chi phí** bổ sung cho chỉ số phụ thuộc nguồn (PLT-016): nguồn nào >30% biến phí → phải có đường Xanh đã kiểm chứng song song. Đây là điều GummySearch không có: họ chỉ có *một* đường.
3. `[PLT]` **Kịch bản "mất nguồn trong 24 giờ"**: sản phẩm phải chạy được (dù nghèo hơn) khi tắt mọi nguồn Xám — đã có ở §5.1 nhưng cần **diễn tập thật** trước Cổng 1, không chỉ viết.
4. `[PLT]` **Không định giá gói nào dựa trên giá retail của nền tảng.** Gói $79 phải sống được với capture 1 chạm + nguồn Xanh + API chính thức, coi vùng Xám là *phần thưởng*, không phải *nền*.

### 4.2. Bài học số 2 — Lớp phán đoán đang dừng ở "score + reason"; confidence và hạn dùng là khoảng trống `[LEN]`

Threvly: **fit 0–100 + lý do 1 dòng**, người dùng tự đặt ngưỡng — đã là chuẩn ở **$50/tháng**. repco: ngưỡng **≥6/10** + **cắt bài cũ hơn 48 giờ**. Pulse: payload `{score, intent, draft}`. Subreddit Signals: fit + giai đoạn ý định.
**Không ai** công bố *confidence* (tin được đến đâu) và *expiry* (còn bao lâu thì còn giá trị) như hai trường riêng, có thể nhìn thấy, có thể kiểm chứng.

**Yêu cầu cụ thể:**
1. `[LEN]` **Ba trường bắt buộc trên mọi dòng Lens**: `score` (0–100) · `reason` (≤3 dòng, trích dẫn bằng chứng) · `confidence` (thấp/vừa/cao + lý do tin/không tin) · `expires_at` (đếm ngược). Thiếu một trường → không hiện. Điều này biến `PRD-LENS.md` (LEN-012/013) thành **khác biệt nhìn thấy được**, không chỉ là yêu cầu nội bộ.
2. `[LEN]` **Hiển thị hạn dùng bằng ngôn ngữ người bán**: "còn 6 giờ để trả lời hữu ích" thay vì "expires_at: 2026-11-30T05:00Z". Học từ repco (48h) nhưng tinh hơn: hạn dùng theo độ nóng của nhánh, không một con số cho tất cả.
3. `[LEN]` **Confidence phải có lý do phản bác** ("vì sao có thể sai"): đây là thứ không ai có, và nó đúng với triết lý "giúp trước, không spam" — người bán cần biết khi nào *không* nên nói.
4. `[LEN]` **Kiểm chứng confidence**: trong 200 mẫu gán nhãn của Cổng 1, đo xem dòng "confidence cao" có hit-rate cao hơn "confidence thấp" ≥1,5 lần không. Nếu không, confidence là trang trí — bỏ.

### 4.3. Bài học số 3 — "Không tự gửi" là lợi thế bán hàng, nhưng trần phải ở cấp *cộng đồng* `[PIP]`

Thị trường chia đôi rõ rệt:
- **Tự gửi**: Redreach (DM hàng loạt + delay 1–60s + hạn mức theo tuổi tài khoản + dedupe), repco (DM/comment/connection từ tài khoản người dùng), RedRover (đội của họ đăng), Bazzly (tài khoản karma cao). Tất cả đều phải xây **bộ máy chống ban** — chi phí chôn, rủi ro sống còn.
- **Người dùng bấm gửi**: Threvly, RedShip, AILeads, Subreddit Signals, Pulse (một phần), Redreach (phần inbound).

Điểm chung của nhóm tự gửi: **trần được đặt ở tài khoản** (delay, tuổi tài khoản, số DM/ngày). Không ai đặt trần ở **thread** hay **cộng đồng**.

**Yêu cầu cụ thể:**
1. `[PIP]` **Giữ PIP-008 (trần mỗi thread) và biến nó thành tính năng hiển thị**: "Thread này đã có 3 người bán cùng ngành trả lời trong 48h — RIGHTLY khuyên bạn bỏ qua" (với lý do + bằng chứng). Không đối thủ nào làm được vì không có dữ liệu đa tenant.
2. `[PIP]` **PIP-009 (warm_outreach 5/ngày, không follow-up tự động)** là điểm bán, không phải hạn chế: nói thẳng "chúng tôi giới hạn 5 lượt/ngày vì nhiều hơn là spam". Học Subreddit Signals: bán "token" để khách thấy khan hiếm có chủ đích.
3. `[PIP]` **Kiểm tra lặp khuôn phải so với 30 ngày và toàn workspace** (PIP-003 hiện so câu đã gửi — mở rộng thành *khuôn*, *cấu trúc mở đầu*, *tỷ lệ kết thúc bằng câu hỏi*). Redreach dùng spintax để *tránh bị phát hiện*; RIGHTLY dùng cùng phép đo để *không gửi trùng khuôn* — bán được cho người bán nghiêm túc.
4. `[PIP]` **Đừng bán "số câu/số lead"**: ReplyGuy bán 300 reply/$19, Pulse bán 150 lead/$29. Nếu RIGHTLY bán theo số lượng, sẽ thua ngay. Bán theo **hit-rate có bằng chứng** + **trần bảo vệ kênh**.

### 4.4. Bài học số 4 — Lọc vendor/bot phải là bề mặt người dùng thấy `[RAD]`

Threvly là ví dụ tốt nhất: bài bị bỏ hiện rõ **"Skipped · Self-promotion"**, **"Skipped · Job post"**, kèm điểm fit — người dùng học được vì sao. Redreach lọc theo "high purchase intent + relevance". repco lọc theo ngưỡng 6 + 48h. Subreddit Signals lọc theo fit/intent/engagement opportunity.

Với RIGHTLY, lọc vendor/bot quan trọng hơn ở thị trường VN: nhóm Facebook đầy bài seeding, bài "cần tìm đại lý" giả, bài của chính đối thủ — nếu Radar đọc sai, "nỗi đau đang lên" là **nỗi đau do đối thủ tạo ra**.

**Yêu cầu cụ thể:**
1. `[RAD]` **Tab "Đã bỏ qua"** với lý do phân loại: vendor/bot · tuyển dụng · rant · trùng lặp · sai thị trường · quá cũ. Người dùng sửa được lý do → dữ liệu huấn luyện.
2. `[RAD]` **Bộ phân loại "người bán giả làm người mua"**: dấu hiệu (tài khoản mới, bài đăng trùng nhiều nhóm, CTA ẩn, link Zalo trong comment đầu). Đây là tính năng *chưa ai có* trong nhóm này và là hào thật ở VN.
3. `[RAD]` **"Nỗi đau đang lên" phải chống nhiễu**: một chủ đề chỉ được coi là "đang lên" nếu xuất hiện từ ≥3 tác giả độc lập trong ≥2 nguồn, không tính bài của tài khoản bán hàng. Yêu cầu này phải nằm trong định nghĩa tín hiệu, không chỉ trong code.

### 4.5. Bài học số 5 — Giá: trần thị trường là $79 cho self-serve, $199 chỉ khi bán được bằng chứng `[PIP]`

Bản đồ giá thực tế (chuẩn, không promo):

| Mức | Ai ở đó | Đơn vị bán |
|---|---|---|
| $0–19 | ReplyGuy Basic, Prowlo Pro, AILeads Founder, Redreach Startup, GummySearch Free | entry, giới hạn mạnh |
| $29–50 | RedShip, Subreddit Signals, Pulse Starter, AILeads Startup, Threvly ($50), Devi ($49), GummySearch Starter/Pro | seat / brand / product / lead-tháng |
| $59–99 | Subreddit Signals Pro ($59), Linkeddit ($60), repco Pro ($69–89), Pulse Growth ($99), ReplyGuy Business ($99), Redreach Professional ($79) | scale |
| $199+ | GummySearch Mega (đã chết), Pulse Enterprise, Subreddit Signals Managed / RedRover (done-for-you, $2.000 ◐ / custom) | đội nhóm / dịch vụ / volume |

**Yêu cầu cụ thể:**
1. `[PIP]` **$79 là mức trần hợp lý cho self-serve** trong phân khúc này — nhưng chỉ sống nếu bán được *thứ đối thủ không có*: confidence + hạn dùng + trần cộng đồng + tiếng Việt. Ở $79 mà chỉ có "feed + nháp" thì khách sẽ so với Threvly $50 hoặc Pulse $29.
2. `[PIP]` **$199 chỉ bán được khi có bằng chứng kết quả** (attribution, báo cáo hiệu quả/chi phí, so sánh trước–sau). Subreddit Signals bán attribution ở gói $59 — RIGHTLY nên đặt attribution ở $199 và **đo được** bằng pixel/UTM + tự khai.
3. `[PIP]` **$399 phải là team/agency hoặc done-with-you** — không ai trong nhóm này bán $399 self-serve; mức đó cần người, SLA, hoặc nhiều brand. Nếu muốn $399, phải có ít nhất: nhiều brand, nhiều seat, API, và báo cáo cho khách của khách.
4. `[PIP]` **Giảm giá năm 25–40% là chuẩn** (Prowlo 2 tháng, AILeads 27–43%, Subreddit Signals ~17–20%, ReplyGuy 20%); trial **7–14 ngày** là chuẩn; **không cần thẻ** thắng **cần thẻ** ở phân khúc này (Prowlo/Threvly/repco không thẻ; Subreddit Signals bắt thẻ — và họ phải giải thích rất nhiều trong FAQ).
5. `[PIP]` **Đừng dùng credit.** AILeads và Threvly đều đang marketing *chống* credit ("không tính theo lượt", "một giá"). Với SME Việt Nam, credit gây mệt mỏi và khó dự đoán; trần thread/ngày dễ hiểu hơn.

### 4.6. Bài học số 6 — MCP/API đã thành tiêu chuẩn ở dải $19–60 `[PLT]`

Prowlo (bản chất là MCP), RedShip, Redreach (từ Growth), Threvly, Linkeddit (34 tool), Pulse (reseller API), AILeads (chưa rõ). Nghĩa là: **một bộ phận khách đã dùng AI assistant làm UI**, và tool không có MCP sẽ bị loại khỏi quy trình của họ.

**Yêu cầu cụ thể:**
1. `[PLT]` **MCP server cho Lens + Pipeline ở v2** (đọc entity, evidence, score, reason, confidence; soạn nháp; ghi outcome) — nhưng **không cho agent tự gửi** (đúng triết lý). Threvly là mẫu: "MCP có thể soạn và xếp hàng, không bao giờ đăng".
2. `[PLT]` **Giữ phán đoán ở server**: nếu trả score/reason/confidence qua API, phải kèm `expires_at` và `risk` — nếu không, agent sẽ lấy score rồi tự quyết, RIGHTLY mất quyền kiểm soát chất lượng.
3. `[PLT]` **Ưu tiên "đọc" trước "viết"**: API đọc (feed/entity/evidence) rẻ và an toàn; API ghi (outcome) chỉ mở khi có xác thực workspace.

### 4.7. Bài học số 7 — Vòng học từ outcome: chưa ai làm, nhưng phải làm *rẻ* `[PIP]`

Bằng chứng gần nhất: Subreddit Signals (pixel attribution visit/conversion theo subreddit + nguồn AI), Redreach (CRM ghi phản hồi, tỷ lệ trả lời), Linkeddit (đo lại sau publish). **Không ai** đưa outcome ngược vào mô hình chấm điểm. Đây là khoảng trống lớn nhất về kỹ thuật — và cũng là lý do RIGHTLY tồn tại (Pipeline).

**Yêu cầu cụ thể:**
1. `[PIP]` **Outcome phải ghi được trong ≤2 chạm** (nút "Đã đăng" / "Họ phản hồi" / "Chốt" / "Không"), và **tự phát hiện** khi có thể (đã có trong Cổng 1: đo độ chính xác tự phát hiện). Nếu ghi outcome đắt, vòng học sẽ rỗng — đây là rủi ro số 1 của Pipeline.
2. `[PIP]` **Tách "outcome tự khai" và "outcome đo được"**: tự khai dùng để học nhanh (có bias), đo được (pixel/UTM) dùng để bán bằng chứng. Đừng trộn hai loại trong cùng một báo cáo mà không ghi nhãn.
3. `[PIP]` **Học theo *kiểu mở lời*** (PIP-023 đã có: Thompson sampling, 80/20) — nhưng thêm **học theo *cộng đồng***: cùng một kiểu mở lời hiệu quả ở nhóm A, thảm hoạ ở nhóm B. Đây là thứ chỉ có khi dữ liệu đa tenant, và là moat thật của RIGHTLY.
4. `[PIP]` **Công bố "vòng học đang học được gì"** trong sản phẩm (ví dụ: "tuần này hệ thống học được: mở đầu bằng câu hỏi hợp với nhóm kế toán hơn"). Không đối thủ nào làm; nó biến vòng học từ hộp đen thành niềm tin.

### 4.8. Bài học số 8 — Cartel hoá nội dung so sánh là kênh phân phối rẻ nhất `[PLT]`

GummySearch chết → **25+ sản phẩm thay thế** (AlternativeTo), 8 sản phẩm được chính GummySearch giới thiệu, RedShip duy trì ~20 trang review + 15 trang so sánh có ngày kiểm giá, mỗi trang đều có bảng giá + "ai nên dùng". Đây là **SEO đối thủ** đang thắng: người dùng GummySearch đi tìm "GummySearch alternative" và rơi vào các trang này.

**Yêu cầu cụ thể:**
1. `[PLT]` **Bộ trang "thay thế X" cho thị trường VN** (thay thế Groups Watcher, One Stop Social, Devi, MKT, Sotel…) với `verified_at`, bảng giá thật, và nói rõ RIGHTLY khác gì. Đây là kênh tiếp cận khách đã có nhu cầu, rẻ hơn ads.
2. `[PLT]` **Mỗi trang phải có "khi nào KHÔNG nên dùng RIGHTLY"** — chuẩn trung thực của RedShip/GummySearch; ở thị trường VN đây là khác biệt niềm tin lớn.
3. `[PLT]` **Script kiểm giá tự động**: giá trong tài liệu so sánh phải được kiểm lại ≤30 ngày (RedShip ghi ngày từng nguồn; indieai ghi sai giá Redreach $99 → minh chứng listing không ngày là rác).

### 4.9. Bài học số 9 — "Research-only" là mô hình chết; "decision-only" cũng sẽ chết `[RAD][LEN]`

GummySearch bán nghiên cứu → chết vì phụ thuộc + hàng hoá. Linkeddit bán lead-gen Reddit → pivot sang tình báo đối thủ/AI visibility. Cả hai đều cho thấy: **một tầng đơn lẻ không giữ được khách**; khách ở lại khi có *đường đi từ hiểu → quyết → làm → đo*.

**Yêu cầu cụ thể:**
1. `[RAD]` Radar miễn phí phải **dẫn thẳng** vào một quyết định (nút "vì sao điều này quan trọng với tôi?" → Lens) — không phải một feed để đọc rồi đóng.
2. `[LEN]` Lens phải **trả lời một câu hỏi cụ thể của người bán** ("tuần này tôi nên nói chuyện với ai?"), không phải "hồ sơ người" để ngắm.
3. `[PIP]` Pipeline phải chứng minh **giá trị bằng số** trong 30 ngày đầu: số câu trả lời, số phản hồi, số cuộc gọi — nếu không, khách huỷ trước khi vòng học kịp học.

### 4.10. Bài học số 10 — Tốc độ và tần suất là tính năng; hãy nói ra `[RAD][PIP]`

Threvly quét **10 phút/lần** và bán nó; repco quét Reddit **15 phút**, LinkedIn **2–4 giờ** vì lý do kỹ thuật; Subreddit Signals bán "monitoring liên tục"; Threvly nhấn "the ask happens once, quyết định trong ~6 giờ".
**Bài học:** giá trị của tín hiệu giảm rất nhanh; "phát hiện trong 10 phút" là lời hứa bán được, "cập nhật hằng ngày" thì không.

**Yêu cầu cụ thể:**
1. `[RAD]` **Độ trễ phát hiện là cam kết công khai** (đã có chỉ số ≤6h Xanh / ≤24h Xám trong PRD) — hãy **hiển thị** trên từng tín hiệu ("phát hiện 12 phút trước") và so sánh với đối thủ trong bán hàng.
2. `[PIP]` **Hạn dùng gắn với độ trễ**: tín hiệu phát hiện sau 20 giờ có hạn dùng ngắn hơn tín hiệu phát hiện sau 10 phút. Đây là logic mà không ai làm, và nó chính xác về mặt hành vi.

---

## 5. Điều chưa kiểm chứng

| # | Điều | Vì sao chưa kiểm chứng | Ảnh hưởng |
|---|---|---|---|
| 1 | **Giá Redreach** ($19/$39/$79 + $12 3 ngày) | Trang `/pricing` trả 404; bảng giá render phía client, không đọc được bằng fetch; con số lấy từ `redreach.ai/llms.txt` **do chính Redreach công bố** (đáng tin hơn listing, nhưng không phải bảng giá UI) | Nếu sai, mức $79 trong bảng vẫn đúng vì đó là mức cao nhất được cả llms.txt và headsup.bot (7/9/2026) xác nhận |
| 2 | **Giá Devi AI** | Bảng giá render JS; schema.org trang chính thức ghi $49,00; Capterra/SoftwareAdvice ghi $49,50 | Dùng $49,50 (nguồn thứ cấp có ngày); có thể lệch $0,50 |
| 3 | **Chiều giá repco Pro** ($69 vs $89) | Trang hiển thị cả hai mức cạnh nhau ("$69/month $89/month") và dòng "Save $120" không khớp phép tính nào | Chỉ ảnh hưởng phân tích dải giá, không ảnh hưởng kết luận |
| 4 | **Gói Managed $2.000/mo của Subreddit Signals** | Không thấy trên trang giá chính thức; chỉ có trong bài review của RedShip (14/9/2026) | Không dùng để kết luận về giá; chỉ ghi nhận có dịch vụ done-for-you |
| 5 | **Giá cũ của Linkeddit** ($29 Pro / $99 Compete / $199 lifetime) | Trang giá hiện tại chỉ còn $60; giá cũ lấy từ listing 2025–2026 (linkeddit.com/alternatives, redship.io) | Dùng để minh hoạ pivot, không dùng làm giá hiện hành |
| 6 | **TrustMRR: RedShip ~$882 doanh thu 30 ngày** | Nguồn thứ cấp (TrustMRR, 22/11/2026), không xác minh độc lập | Không dùng trong kết luận; nếu đúng thì đây là tool rất nhỏ — củng cố "phân khúc này ai cũng nhỏ" |
| 7 | **"$35k MRR" của GummySearch** | Chỉ có trong bài LinkedIn của Malith Gamage (8/11/2025), không phải founder công bố | Dùng như bối cảnh, có ghi nguồn; con số 135.000 người dùng thì founder công bố (an toàn) |
| 8 | **Prowlo blog nói GummySearch bán $48/tháng gói base** | Lệch với bảng giá chính thức cuối cùng ($29/$59/$199) | Dùng bảng giá chính thức; ghi nhận mâu thuẫn để thấy blog đối thủ có thể sai |
| 9 | **Subreddit Signals có Slack alert hay không** | Trang chủ nói Pro cấu hình được Slack; một bài blog (forkoff.xyz, 7/7/2026) nói "không có email/Slack/webhook ở mọi gói" | Không ảnh hưởng kết luận; ghi nhận mâu thuẫn |
| 10 | **Giá TrendScan, RedToLead, ToolMKT** | Trang render JS / không có trang giá công khai; ToolMKT chỉ có 4 người dùng và bị gắn cờ malware trên socket.dev | Chỉ dùng để trả lời câu 4 (đã có người Việt làm), không dùng số |
| 11 | **RedRover** | Không truy cập được (timeout, DNS); chỉ có mô tả qua RedShip (18/4/2026) và subredditmarketing (7/11/2026): custom pricing theo **volume nội dung đăng**, không theo cuộc hẹn | Không dùng số; chỉ dùng để trả lời câu 3 (không ai bán theo cuộc hẹn) |
| 12 | **Số người dùng tự công bố** (AILeads 1.576+, RedShip 2.255+, Linkeddit 10k+, Devi 5.000+ doanh nghiệp, RedToLead 500+) | Đều là marketing tự khai, không kiểm chứng được | Không dùng để so sánh quy mô |
| 13 | **Devi "đọc nhóm kín không cần admin"** | Trang tự khai; **cơ chế** (phiên đăng nhập? extension? quan hệ dữ liệu?) không công bố | Ảnh hưởng đánh giá rủi ro pháp lý của đối thủ; RIGHTLY không nên suy đoán cơ chế, chỉ nên ghi "tự khai" |

---

## 6. Nguồn

Tất cả truy cập **29/11/2026**, trừ khi ghi ngày khác.

**Chính thức (trang sản phẩm / giá / llms.txt / tài liệu công bố):**
- GummySearch — [The Final Chapter](https://gummysearch.com/final-chapter/) (6/11/2025) · [Pricing](https://gummysearch.com/pricing/) · [Service Closure](https://gummysearch.com/docs/gummysearch-is-now-closed-6533h) · [Alternatives](https://gummysearch.com/gummysearch-alternatives/)
- Prowlo — [Pricing](https://prowlo.com/pricing) · [FAQ](https://prowlo.com/faq) · [Why GummySearch Shut Down](https://prowlo.com/blog/why-gummysearch-shut-down) (15/9/2026) · [GummySearch alternatives](https://prowlo.com/blog/gummysearch-shut-down-what-now) (17/3/2026)
- AILeads — [Pricing](https://www.aileads.now/pricing) · [Trang chủ](https://www.aileads.now/) · [AiLeads vs RedShip](https://www.aileads.now/compare/aileads-vs-redship) (9/8/2026)
- Redreach — [llms.txt](https://redreach.ai/llms.txt) · [Trang chủ](https://redreach.ai) · [HeadsUp — thay đổi giá](https://headsup.bot/changes/redreach-ai) (8/9/2026)
- RedShip — [Pricing](https://redship.io/pricing) · [llms.txt](https://redship.io/llms.txt) · [RedShip vs RedRover](https://redship.io/compare/redship-vs-redrover) (18/4/2026) · [RedShip vs Brand24](https://redship.io/compare/redship-vs-brand24)
- Subreddit Signals — [Pricing](https://www.subredditsignals.com/pricing) · [Trang chủ](https://www.subredditsignals.com/)
- Pulse — [Pricing](https://usepulse.ai/pricing) · [Resellers](https://usepulse.ai/resellers)
- Linkeddit — [Pricing](https://linkeddit.com/pricing) · [Alternative to Redreach](https://linkeddit.com/alternatives/alternative-to-redreach) · [Reddit Leads](https://linkeddit.com/reddit-leads)
- Threvly — [Pricing](https://threvly.com/pricing) · [llms.txt](https://threvly.com/llms.txt) · [Trang chủ](https://threvly.com/)
- repco — [Pricing](https://repco.ai/pricing) · [Cross-platform intent detection](https://repco.ai/blog/reddit-linkedin-cross-platform-intent-detection) (24/4/2026) · [Trang chủ](https://repco.ai/)
- ReplyGuy — [Pricing](https://replyguy.appendment.com/pricing)
- Devi AI — [Pricing](https://ddevi.com/en/pricing) · [Capterra](https://www.capterra.co.uk/software/1033134/devi) ◐ · [SoftwareAdvice](https://www.softwareadvice.com/social-listening-tools/devi-profile/) ◐

**Nguồn thứ cấp có ngày (dùng để đối chiếu, không dùng làm giá chính):**
- RedShip — [đánh giá AILeads](https://redship.io/reddit-tool/aileads) (13/9/2026) · [đánh giá Subreddit Signals](https://redship.io/reddit-tool/subredditsignals) (14/9/2026) · [Bazzly alternatives](https://redship.io/best-bazzly-alternatives) (13/9/2026) · [llms.txt danh mục 20 tool](https://redship.io/llms.txt)
- [TrustMRR — RedShip](https://trustmrr.com/startup/redship?metric=mrr) (22/11/2026) ⚠️
- [AlternativeTo — GummySearch alternatives](https://alternativeto.net/software/gummysearch/?p=2) (12/8/2026) — "more than 25 alternatives"
- [LinkedIn — Malith Gamage về GummySearch](https://www.linkedin.com/posts/malithmcr_the-35k-mrr-mistake-that-shut-down-gummysearch-activity-7393230207601750016-Ju4_) (8/11/2025) ⚠️
- [IndieAI — Redreach](https://indieai.directory/tools/redreach/) (15/9/2026) — ⚠️ giá $99/$199/$299 **mâu thuẫn** với nguồn chính thức
- [ForkOff — Best Reddit marketing tools 2026](https://forkoff.xyz/blog/reddit-marketing/best-reddit-marketing-tools-2026) (7/7/2026)
- [Launch Llama — Threvly](https://tools.launchllama.co/products/threvly) (20/11/2026) · [SimilarLabs — Prowlo](https://similarlabs.com/p/prowlo) (17/11/2026)
- [GTM Tech Index — Pulse](https://gtmtechindex.com/vendors/outx/alternatives) (23/11/2026)

**Việt Nam / SEA:**
- [Product Hunt — TrendScan](https://www.producthunt.com/products/trendscan-find-customers-on-reddit) (27/5/2026)
- [RedToLead](https://redtolead.com/) · [RedToLead trên Unikorn.vn](https://unikorn.vn/p/redtolead)
- [ToolMKT AI — Chrome Web Store](https://chromewebstore.google.com/detail/toolmkt-ai-t%C3%ACm-kh%C3%A1ch-h%C3%A0ng-tr%C3%AAn-facebook/mocolnncfiogaiiijfkjnoggmeplbfel) · [ExtWise](https://extwise.com/extension/toolmkt-ai-tim-khach-hang-tren-facebook/) · [socket.dev](https://socket.dev/chrome/package/mocolnncfiogaiiijfkjnoggmeplbfel) (cờ malware)
- [One Stop Social — Chrome Web Store (VI)](https://chromewebstore.google.com/detail/one-stop-social-ai-facebo/nkjdoilemjalabebiilamikinbnkaddg?hl=vi)
- [Tự Động Sale — social listening nhóm Facebook](https://tudongsale.com/blog/social-listening-nhom-facebook/) (3/11/2026) · [MKT Software — quét comment FB](https://mktsoftware.vn/phan-mem-quet-comment-facebook) (30/9/2026) · [Sotel](https://llm.dataforseo.com/sotel/) (28/7/2026)

**Tài liệu nội bộ đã đối chiếu (không sửa):** `PRD.md`, `PRD-LENS.md`, `PRD-PIPELINE.md`, `PRD-NEN-TANG.md`, `KIEN-TRUC-*`.

---

*Tài liệu này không sửa bất kỳ tệp PRD/kiến trúc/yêu cầu nào. Mọi đề xuất nằm trong §4 dưới dạng bài học + yêu cầu, chờ người quyết định.*
