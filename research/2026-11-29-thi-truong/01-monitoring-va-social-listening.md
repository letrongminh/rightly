# Khảo sát nhóm mention monitoring / social listening — bài học cho RIGHTLY

**Mục đích:** mổ xẻ 10 sản phẩm theo dõi nhắc đến (mention monitoring) và lắng nghe xã hội (social listening) để trả lời bốn câu: (1) họ đã chuyển từ "thông báo" sang "hành động" được đến đâu; (2) họ xử lý nhiễu / bot / nhà cung cấp đội lốt người hỏi thế nào; (3) họ tính giá theo seat hay theo volume — và điều đó nói gì về $79/$199/$399 của RIGHTLY; (4) đã có ai bán theo *kết quả* (cuộc hẹn, deal) thay vì theo ghế chưa.

**Ngày truy cập toàn bộ nguồn:** 29/11/2026 (Asia/Saigon).
**Phạm vi:** chỉ trang chính thức (pricing, product, docs) + tài liệu sản phẩm công khai. Không đăng ký dùng thử, không dùng tài khoản trả tiền, không lấy giá từ trang listing cũ.
**Quy ước bằng chứng:** số nào đọc trực tiếp từ trang chính thức thì ghi kèm URL ở §6. Số nào chỉ thấy qua trang thứ ba hoặc chỉ thấy trong đoạn trích tìm kiếm thì **không** dùng làm kết luận, đưa vào §5 "Điều chưa kiểm chứng".

> **Kết luận một dòng:** cả nhóm đã đi được nửa đường từ *thông báo* sang *phán đoán*, nhưng chỉ **Kite** đi hết nửa sau (soạn lời → đăng có duyệt → đọc phản hồi), và **không ai** đóng vòng *outcome → chấm lại điểm*. Khoảng trống của RIGHTLY không phải "nghe nhiều hơn" mà là **phán đoán có độ tin cậy + hạn dùng** và **vòng học từ kết quả thật** — và khoảng giá $79–159 gần như bị bỏ trống.

---

## 1. Bảng tổng quan

| Sản phẩm | Làm gì (1 câu) | Giá thật (đọc từ trang chính thức) | Đơn vị tính / seat |
|---|---|---|---|
| **Octolens** | Social listening cho B2B tech: gom mention từ Reddit/X/LinkedIn/HN/GitHub/news/podcast, AI chấm relevance + intent + sentiment, đẩy sang Slack/email/API/MCP | Pro **$159/tháng** (billed annually; 15.000 mention, 10 keyword) · Scale **$499** (50.000 mention, 40 keyword, real-time, thêm news/podcast/newsletter/web) · Max **$1.599** (250.000 mention, 100 keyword, annual-only) · Enterprise/Agency custom | **Không theo seat**: seat không giới hạn ở mọi gói. Tính theo **mention + keyword**. Keyword thêm: $10 (Pro) / $5 (Scale, Max). Mention thêm: $0,013 / $0,01 / $0,008. Có spend cap |
| **Kite (kite.ai)** | "AI marketer" làm hết việc marketing: tìm thread người mua đang hỏi, đọc cả thread + luật cộng đồng, soạn câu trả lời, đăng lên Reddit sau khi duyệt, theo dõi phản hồi; kèm website/ads/video/email | **Free $0** (đủ sản phẩm, không subscription) · **Growth $100/tháng** = $100 credit AI, mua thêm khi cần · **Business custom** | **Credit theo việc** (mỗi hội thoại/tác vụ trừ credit). FAQ nói rõ **không giới hạn số người** trên một gói |
| **Syften** | Cảnh báo từ khoá theo thời gian thực trên cộng đồng (Reddit, HN, X, Bluesky, Mastodon, Lemmy, Indie Hackers, Slack cộng đồng, Discourse, Stack Exchange, GitHub, YouTube, podcast, web) | Entry **$29,95/tháng** · Standard **$49,95** · PRO **$119,95** · X monitoring **+$40** · YouTube **+$20** (add-on) | **Theo "filter" + kết quả/ngày**: 3/20/100 filter cộng đồng; 100/200/500 kết quả cộng đồng mỗi ngày; 1/5/20 filter web, 5/20/50 kết quả web/ngày; archive 7 ngày / 30 ngày / toàn bộ. Không tính seat |
| **F5Bot** | Cảnh báo từ khoá trên Reddit, Hacker News, Lobsters — bản miễn phí nổi tiếng nhất ngành, chạy từ 2017 | Free **$0** (5 keyword, 20 alert/ngày, 7 ngày lịch sử, chỉ dùng cá nhân) · Silver **$12,99/tháng** ($143/năm) · Gold **$49,99** ($549/năm) · Platinum **$214,99** ($2.364/năm) · Diamond từ **$500/tháng** | **Theo keyword + alert/ngày**: 5/20/200/300 keyword; trần 20/100/5.000/200.000 alert/ngày; **có trần riêng cho từng keyword** (10/30/100/500/ngày) |
| **Brand24** | Social listening đại chúng: 16 nhóm nguồn (social, news, blog, review, podcast, newsletter, Twitch…), sentiment, AI Brand Assistant, báo cáo white-label | Individual **$249** ($199 annual) · Team **$349** ($299) · Pro **$499** ($399) · Business **$699** ($599) · Enterprise **từ $1.499/tháng** (annual-only). Add-on: keyword thêm $25, 10.000 mention thêm $25, Smart Context Search $19, API $99 | **Theo keyword + mention**, **không theo seat** (unlimited user, trừ Individual = 1). 3/7/12/25 keyword; 2.000/10.000/40.000/100.000 mention/tháng |
| **Awario** | Social listening giá rẻ: theo dõi brand/đối thủ/theo dõi bán hàng, Boolean search, topic cloud, báo cáo PDF white-label | Starter **$49/tháng** ($29 billed annually) · Pro **$149** ($89) · Enterprise **$399** ($249) | **Theo topic + mention + seat**: 3/15/100 topic; 30.000/300.000/1.000.000 mention/tháng; **1/10/không giới hạn** thành viên. Keyword **không giới hạn trong mỗi topic** |
| **Mention** | Media monitoring doanh nghiệp (1 tỷ nguồn, real-time, dữ liệu 2 năm), sentiment, share of voice — nay là sản phẩm trong hệ Agorapulse | **Không công bố**: trang giá chỉ còn một gói "Company Plan", ô giá render bằng JS nên không đọc được số; CTA duy nhất là "Get a demo" | **Không đọc được** từ trang chính thức (không thấy công bố seat/volume). **Chưa kiểm chứng** |
| **Determ** | Media monitoring + social listening thiên châu Âu (đổi tên từ Mediatoolkit), có nguồn báo in/TV/radio | **Không đọc được** từ trang chính thức: `determ.com/pricing/` và bản tiếng Croatia đều trả nội dung rỗng (render động) | **Không đọc được** từ trang chính thức; nguồn thứ cấp nói tính theo topic + mention, unlimited user — **chưa kiểm chứng** |
| **Talkwalker (Lumen by Talkwalker)** | Social listening + media monitoring + social benchmarking quy mô lớn; đã sáp nhập vào hệ Hootsuite và đổi tên **Lumen by Talkwalker** | **Không công bố**: trang `/pricing` tồn tại nhưng nội dung render động (không đọc được số); toàn site chỉ có "Request a demo" / "Request a custom demo" | **Không công bố**. Doanh nghiệp, báo giá theo phạm vi — **chưa kiểm chứng** chi tiết |
| **Brandwatch** | Consumer & social intelligence doanh nghiệp (social listening + nghiên cứu người tiêu dùng), bán theo gói "standard to enterprise" | **Không công bố**: trang `/plans/` chỉ có "Choose the solution that's right for you" + "Request your Brandwatch demo" | **Không công bố**, báo giá sau demo — **chưa kiểm chứng** |

**Đọc nhanh bảng này:** dải giá thị trường chia làm ba cụm rõ rệt — **cụm cảnh báo giá rẻ $0–50** (F5Bot, Syften Entry/Standard, Awario Starter), **cụm "listening có AI" $159–499** (Octolens Pro/Scale, Brand24 Individual→Pro), **cụm enterprise không công bố giá** (Mention, Talkwalker, Brandwatch, Determ phần nào). Không ai đứng ở **$60–150** với một sản phẩm *có phán đoán + có hành động*. Đây là ô giá của RIGHTLY.

---

## 2. Phân tích từng sản phẩm

### 2.1. Octolens

**a) Làm gì, phục vụ ai.** Social listening cho **B2B tech** — tự định vị "The social listening platform for B2B tech". Gom mention từ social (Reddit, X, LinkedIn, Facebook, Instagram, Bluesky, TikTok, DEV), media (news 150k+ outlet, podcast có transcript, newsletter, YouTube, web), cộng đồng kỹ thuật (GitHub, Hacker News, Stack Overflow) và review (Trustpilot, App Store, Google Play). AI chấm **relevance (High/Medium/Low), intent (buy intent / user feedback / bug report / competitor mention / product question…), sentiment, language** rồi đẩy sang Slack, email digest, API, webhook, MCP. Phục vụ founder, marketing team, DevRel, agency của các công ty dev-tool/SaaS.

**b) Giá thật.** Trang `/pricing` (truy cập 29/11/2026), mặc định chọn **Annually**: Pro **$159/tháng** (15.000 mention, 10 keyword, social + community, refresh mỗi giờ); Scale **$499/tháng** (50.000 mention, 40 keyword, thêm podcast/news/web/newsletter, real-time); Max **$1.599/tháng** (250.000 mention, 100 keyword, annual-only, có "influencer & source map", "competitor analysis", "Octolens agents"); Enterprise/Agency custom. Add-on công khai: keyword thêm **$10** (Pro) hoặc **$5**; mention thêm **$0,013 / $0,01 / $0,008**. Seat **không giới hạn** ở cả ba gói. Lịch sử dữ liệu 2 năm (Pro) / không giới hạn. Trial 7 ngày. *Giá monthly có toggle nhưng tôi chỉ đọc được mức billed annually.*

**c) Moat.** (i) **Phủ nguồn rộng + đồng nhất một schema** — khoảng 19 nhóm nguồn (8 social + 5 media + 3 cộng đồng kỹ thuật + 3 nhóm review), cùng một endpoint `api.octolens.com/v1/mentions` trả JSON có sẵn sentiment/relevance/tag; (ii) **API + webhook + MCP có ở mọi gói** (kể cả gói rẻ nhất) — đây là moat phân phối, không phải moat dữ liệu; (iii) **tích hợp thật** với nơi đội làm việc: Slack, email digest, Attio (CRM), Linear (qua skill), MCP cho Claude/Cursor/Windsurf.

**d) Ba điểm mạnh đáng học.**
1. **Chấm điểm trước khi người đọc** — "AI decides whether a mention deserves your attention, using your company context, before it reaches you". Relevance ba mức + intent + sentiment + language, và **lọc theo từng trục** (Slack filter theo sentiment, platform, keyword, relevance). Đây là cách họ làm cho brand trùng từ thường ("Apple", "Linear") dùng được.
2. **Đóng gói "lớp phán đoán" thành Agent Skill có playbook công khai** — trang `/skills/top-posts-to-reply-to-today` in nguyên văn prompt: chấm "reply-worthiness" theo *câu hỏi trực tiếp, thread so sánh/đề xuất, hiểu sai cần đính chính, bài có hiển thị cao*; **bỏ** lời khen suông, **bỏ bài của nhân viên đối thủ**, bỏ thread đã cũ; **không độn cho đủ 5** ("fewer than 5 worthy posts means a shorter list"); draft 2–4 câu "helpful first, product second"; **bắt buộc tiết lộ quan hệ** khi draft giới thiệu sản phẩm; **"Nothing is posted — humans send from their own accounts."**
3. **Kinh tế học đơn vị công khai + trần chi tiêu** — bảng giá in rõ đơn giá mention, đơn giá keyword, và câu "Set a spend cap anytime"; có cả pricing calculator. Người mua tự tính được trước khi gặp sales.

**e) Ba câu then chốt.**
- **Lớp phán đoán (score + reason + confidence)?** **Một phần.** Có score (relevance High/Medium/Low), có tag intent/sentiment/language; **không công bố confidence** và **không có hạn dùng (expiry)** cho điểm. Bằng chứng: mục "Signal, not noise" của `/product` và bảng feature "AI relevance scoring / AI tagging / AI sentiment" ở `/pricing`.
- **Hành động (NBA, soạn lời, đăng bài)?** **Một phần — và mới chỉ ở tầng "skill", không phải tính năng lõi.** Sản phẩm không đăng bài; nhưng họ bán **playbook** để agent của khách làm: "Top 5 posts to reply to today" (draft 2–4 câu + góc + lý do), "Find leads in public conversations" (ICP-qualify + draft opener), "Surface early churn signals". Đây là **hành động uỷ thác cho agent của khách**, không phải nút bấm trong app.
- **Vòng học từ outcome?** **Không.** Không có nơi ghi kết quả (đã gửi chưa, có trả lời không, có thành cơ hội không) và không có cơ chế đưa kết quả quay lại chỉnh relevance. Bằng chứng: chuỗi "Coverage → Intelligence → Delivery" của `/product` kết thúc ở Delivery; không có bước outcome.

**f) Bài học cho RIGHTLY.**
- `[LEN]` **Bắt chước cách họ nói "vì sao bài này đáng đọc"** — mỗi thẻ phải có *1 dòng lý do* + *1 dòng góc hành động*. Yêu cầu cụ thể: trường `why_this_matters` (≤120 ký tự) và `suggested_angle` (≤120 ký tự) là **bắt buộc** trong payload Lens, không được null.
- `[PIP]` **Copy nguyên tắc "không độn cho đủ số"** — "Top 5" của Octolens được phép trả về 2. RIGHTLY phải ghi vào PRD-PIPELINE: hàng đợi ngày có thể ngắn hơn slot; **không bao giờ hạ tiêu chí để lấp slot**.
- `[PIP]` **Copy luật tiết lộ quan hệ** — mọi bản nháp có nhắc sản phẩm phải tự chèn câu "tôi làm ở…". Yêu cầu: bộ soạn lời có **hậu kiểm bắt buộc** — nếu bản nháp chứa tên sản phẩm mà thiếu câu tiết lộ thì **không cho vào hàng đợi**.
- `[PLT]` **Copy "spend cap"** — trần chi phí theo workspace, hiển thị realtime; áp cho chi phí thu thập + chi phí AI.
- `[RAD]` **Copy cấu trúc "Agent Skill"** — xuất digest dưới dạng playbook công khai để agent của khách chạy (kèm MCP), biến RIGHTLY thành *lớp dữ liệu cho agent* thay vì chỉ là app.

**g) Nguồn.** octolens.com/pricing · /product · /skills/top-posts-to-reply-to-today (truy cập 29/11/2026). Xem §6.

---

### 2.2. Kite (kite.ai)

**a) Làm gì, phục vụ ai.** "AI marketer" — không phải tool listening thuần. Kite tự nhận: "I make websites, ads, videos, newsletters and posts, and I tell you what worked, all from your own website." Với mention monitoring, nó có "watch" (lệnh lưu, chạy theo lịch): brand mentions, news coverage, public reviews; đọc bài mới kể từ lần trước, tự quyết có khớp yêu cầu không, im lặng khi không có gì; khi có thì báo trong Slack, trích nguyên văn và **đề xuất việc cần làm**. Phục vụ team marketing nhỏ / SMB / agency.

**b) Giá thật.** Trang `/pricing` (truy cập 29/11/2026): **Free $0** — "Access to the complete product", dùng trong web app hoặc Slack, 3.000+ tích hợp, không subscription; **Growth $100/tháng** — gồm **$100 credit AI mỗi tháng**, mua thêm credit bất cứ lúc nào, reset hằng tháng; **Business custom** — hạn mức riêng + hỗ trợ thiết kế workflow. FAQ nói: "Every conversation we have and every task I run draws from your credits"; "I don't cap the number of people who use me."

**c) Moat.** (i) **Ngữ cảnh doanh nghiệp tự dựng** — onboarding tự nghiên cứu positioning, sản phẩm, khách, đối thủ và lưu vào knowledge base; mọi việc sau dùng lại ngữ cảnh đó; (ii) **Truy cập dữ liệu không cần tài khoản khách**: X search built-in, Hacker News built-in, web research qua Exa, LinkedIn data built-in; chỉ Reddit cần kết nối tài khoản để đọc cả thread + luật subreddit + đăng; (iii) **3.000+ tích hợp** + sống trong Slack — nơi đội đã ở.

**d) Ba điểm mạnh đáng học.**
1) **Chuyển từ "từ khoá" sang "cách người mua hỏi"**: họ tìm cụm `"who can build" / "who knows a" / "who do you recommend" / "any suggestions for"` ghép với dịch vụ, rồi **loại trừ** `"hire me" / "I will build" / "we build"`. Đây chính là bộ lọc "nhà cung cấp đội lốt người hỏi" — làm ở tầng *truy vấn*, không phải tầng *hậu kiểm*.
2) **Đọc cả thread + luật cộng đồng trước khi quyết định**: "Is the person still choosing, or have they already picked something? What have they tried? What have others recommended? Is there a gap?" Và trước khi viết draft, **đọc rules của subreddit** (cấm link? chỉ được trả lời khi được hỏi? phải nói rõ mình làm ở công ty?). Với cộng đồng mà trả lời của vendor sẽ không hợp, Kite **nói thẳng là nên bỏ qua thread**.
3) **Kiểm tra danh tính người đăng bằng tín hiệu công khai**: đọc toàn bộ comment, tra profile công khai, **xem karma** "to tell a long-standing community member from an account created yesterday". Đây là cách xử lý bot/tài khoản mới mà không cần hạ tầng riêng.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Có.** Không chỉ score: nó ra **quyết định nhị phân có lý do** ("thread này đáng tham gia / không, vì…") trên cơ sở đọc cả thread + luật cộng đồng + lịch sử người đăng. Trang `/use-cases/find-buyer-conversations` mô tả rõ tiêu chí "asker còn đang chọn hay đã chọn xong". **Không công bố thang điểm số / confidence**, nhưng lý do thì hiện.
- **Hành động?** **Có — xa nhất trong nhóm.** Với Reddit đã kết nối: "Kite **posts the comment from that account as soon as you approve it** and sends you the link", trả lời được vào comment cụ thể trong thread, **đọc phản hồi, soạn tiếp câu trả lời follow-up, đăng khi duyệt**, và **sửa lại comment của chính nó** khi giá/link đổi. Trên X và site khác: **chỉ đưa draft + link, người dùng tự đăng**. Mặc định "proposes replies by default and posts nothing until you approve"; có thể nới quyền tự chủ khi đã tin.
- **Vòng học từ outcome?** **Một phần.** Có ba thứ: (i) theo dõi phản hồi sau khi đăng và trả lời tiếp; (ii) **ghi những gì người mua nói vào knowledge base** ("the complaints, objections, and comparisons that keep coming up"), dùng lại cho trang/email/positioning; (iii) tuyên bố "**I tell you what worked**" + "See what brought each customer" (quy công theo dõi được từ ads/website → khách). Nhưng **không thấy cơ chế chấm lại điểm phán đoán** dựa trên kết quả.

**f) Bài học cho RIGHTLY.**
- `[PIP]` **Đây là bằng chứng mạnh nhất rằng "người duyệt rồi mới gửi" là chuẩn thị trường, không phải điểm yếu.** Ngay cả sản phẩm tự động nhất nhóm cũng mặc định *propose → approve → post*, và chỉ auto-post ở đúng một kênh (Reddit) khi khách đã nối tài khoản. RIGHTLY giữ "không bao giờ tự gửi" — nhưng phải **nói rõ trong marketing** rằng đây là mức an toàn cao hơn Kite, vốn cần quyền ghi vào tài khoản khách.
- `[RAD]` **Dịch "luật cộng đồng" sang tiếng Việt**: trước khi gợi ý trả lời trong group FB/Zalo/diễn đàn VN, phải có **bảng luật nơi đăng** (cho phép link? cho phép bán? phải xưng danh?) — yêu cầu cụ thể: trường `channel_rules` + `reply_allowed` (yes/no/only-if-asked) gắn vào mỗi cơ hội ở Lens, hiển thị ở hàng đợi Pipeline.
- `[LEN]` **Copy tín hiệu "người đăng có thật không"** — karma/tuổi tài khoản/lịch sử comment là dữ liệu công khai, rẻ, và trả lời trực tiếp yêu cầu "lọc đối thủ đội lốt người hỏi".
- `[PIP]` **Copy "đọc cả thread, không chỉ bài đầu"** — quyết định "đáng tham gia" phải dựa trên: người hỏi còn đang chọn? đã ai trả lời đúng chưa? có khoảng trống nào chưa ai nói? RIGHTLY phải lưu trạng thái thread (đã có câu trả lời tốt / đã chốt) chứ không chỉ trạng thái "đã gửi".
- `[PLT]` **Mô hình credit theo việc** là cách tính giá công bằng hơn seat khi giá trị nằm ở "số việc đã làm" — đáng thử cho Pipeline.

**g) Nguồn.** kite.ai/pricing · kite.ai/use-cases/find-buyer-conversations (trang ghi "Updated Nov 24, 2026") · kite.ai/use-cases/brand-reputation-monitoring · kite.ai/use-cases/custom-alerts (truy cập 29/11/2026).

---

### 2.3. Syften

**a) Làm gì, phục vụ ai.** "Live keyword alert monitoring for online communities" — chạy từ 2019, do một người (Michael) vận hành, phục vụ founder/indie hacker/team nhỏ muốn bắt kịp hội thoại trên Reddit, Hacker News, X, Bluesky, Mastodon, Lemmy/PieFed, Indie Hackers, Slack cộng đồng, Discourse, Stack Exchange, GitHub, YouTube, Lobsters, podcast và web.

**b) Giá thật.** `/pricing` (truy cập 29/11/2026): Entry **$29,95/tháng** (3 filter cộng đồng, 100 kết quả/ngày, 1 filter web, 5 kết quả web/ngày, archive 7 ngày, có API) · Standard **$49,95** (20 filter, 200 kết quả/ngày, 5 filter web, 20 kết quả web/ngày, archive 30 ngày, Slack, **AI filtering**, API) · PRO **$119,95** (100 filter, 500 kết quả/ngày, 20 filter web, 50 kết quả web/ngày, archive toàn bộ, webhook, MCP). Add-on: **X +$40/tháng**, **YouTube +$20/tháng**. Trial 14 ngày ở mức PRO, không cần thẻ. Không tính theo seat.

**c) Moat.** (i) **Độ sâu cộng đồng** — không phải "social nghe hết" mà là *đúng chỗ dev/founder nói*: HN, Lobsters, Lemmy, Indie Hackers, Slack cộng đồng, Discourse; (ii) **Cú pháp lọc mạnh** (`site:`, `author:`, `replyto:`, `title:`, `type:post|comment|podcast`, `lang:`, `NOT`, wildcard, backtick literal, biến `${VAR}`, `$tag:` định tuyến); (iii) **API + MCP + webhook** — cho phép biến match thành hành động bằng agent riêng của khách.

**d) Ba điểm mạnh đáng học.**
1) **AI filtering là "accept/reject có lý do", không phải "score"** — `$accept:"true if ...; false otherwise"` chạy *sau* khi filter khớp, quyết định **có gửi thông báo hay không**. Điểm cực hay: **bài bị từ chối vẫn nằm trong archive và API**, API trả **verdict, lý do từ chối, trạng thái NSFW**. Tức là "im lặng nhưng không mất dữ liệu".
2) **Dạy người dùng viết tiêu chí đúng** — tài liệu cảnh báo câu prompt sai ("true **only when the post is about** Syften" sẽ loại bài chỉ nhắc thoáng qua) và đưa mẫu đúng ("true if the post **mentions** Syften…, **even briefly**"). Kèm **nghiên cứu công khai 1.000 match của từ khoá "Linear"** cho thấy từng bước lọc giảm nhiễu bao nhiêu và AI còn sai ở đâu.
3) **Trung thực về giới hạn kỹ thuật** — nêu rõ: thấy Reddit như người chưa đăng nhập, không theo dõi sửa bài, `replyto:` chỉ chạy trên Stack Exchange/HN/Indie Hackers, ngưỡng tin cậy nhận diện ngôn ngữ 0,8 (dưới ngưỡng vẫn gửi để không bỏ sót). Sự trung thực này chính là cách chống "hứa quá".

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần.** Có quyết định + lý do (AI verdict + rejection reason) và phân loại NSFW, nhưng **không có điểm số, không có confidence, không có hạn dùng**. Bằng chứng: mục "AI Filtering" trong `/documentation`.
- **Hành động?** **Không** trong sản phẩm. Chỉ cảnh báo + webhook/MCP; khách tự trả lời. Trang chủ có demo hội thoại với agent (`$syften-skill`) trong đó agent *draft 6 câu trả lời và giao cho người*, *like 8 bài X dương tính* — nhưng đó là **kịch bản minh hoạ**, không phải tính năng đóng gói như Octolens Skills.
- **Vòng học từ outcome?** **Không** tìm thấy. Không có nơi ghi "đã trả lời / có ai phản hồi / có ra khách".

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Copy mô hình "loại nhưng vẫn giữ"**: mọi item bị bộ lọc ồn loại phải lưu trong kho với `reject_reason` + `rejected_at` + cờ `nsfw/spam/vendor`, xem lại được; digest chỉ chứa item đã qua. Đây là hiện thực hoá "giúp trước, không spam" mà vẫn kiểm toán được.
- `[RAD]` **Copy cách viết tiêu chí "mentions… even briefly"**: prompt mặc định của RIGHTLY phải ưu tiên *bắt được* tín hiệu yếu rồi mới siết; tránh prompt kiểu "chỉ khi bài nói về X".
- `[LEN]` **Output của lớp phán đoán nên gồm cả "lý do từ chối"**, không chỉ lý do chấp nhận — người dùng tin hệ thống hơn khi thấy nó giải thích cả cái nó bỏ.
- `[RAD]` **Copy sự trung thực về coverage** (Reddit thấy như logged-out; không bắt được sửa bài…) — RIGHTLY phải công bố "coverage note" cho từng nguồn VN (Facebook group công khai / Zalo / forum) thay vì để người dùng tự phát hiện thiếu.
- `[PIP]` **`$tag:` = định tuyến theo đội/khách** — tương đương "hàng đợi theo owner" của Pipeline; làm sớm vì nó quyết định ai thấy gì.

**g) Nguồn.** syften.com (#pricing, trang chính) · syften.com/documentation (mục AI Filtering) · syften.com/social-listening-for-startups (truy cập 29/11/2026).

---

### 2.4. F5Bot

**a) Làm gì, phục vụ ai.** Cảnh báo từ khoá trên **Reddit, Hacker News, Lobsters** — bản miễn phí từ 2017, "430.000+ alert/ngày", phục vụ dev, indie hacker, PR/marketing agency, và cả người dùng ở Google/Microsoft/Amazon… (logo khách hàng trên trang chủ). Định vị: "Know the moment you're mentioned online".

**b) Giá thật.** `/tiers` (truy cập 29/11/2026): Free **$0** — 5 keyword, trần 10 alert/keyword/ngày, 20 alert/ngày, trễ tới 2 giờ, lịch sử 7 ngày, **chỉ dùng cá nhân** · Silver **$12,99/tháng** ($143/năm) — 20 keyword, 30/keyword/ngày, 100 alert/ngày, trễ ≤5 phút · Gold **$49,99/tháng** ($549/năm) — 200 keyword, 100/keyword/ngày, 5.000 alert/ngày, AI filtering (gồm $10 token/tháng, vượt tính theo token), RSS/JSON, Slack/Discord, mass keyword upload · Platinum **$214,99/tháng** ($2.364/năm) — 300 keyword, 500/keyword/ngày, 200.000 alert/ngày, **API & webhook** · Diamond **từ $500/tháng** custom.

**c) Moat.** (i) **Miễn phí + đã sống 9 năm** — moat phân phối/niềm tin, không phải công nghệ; (ii) **Ba nguồn đúng chỗ dev nói**, quét "every few minutes"; (iii) **RSS/JSON/API cho automation** ở các gói cao — biến alert thành nguyên liệu cho pipeline riêng.

**d) Ba điểm mạnh đáng học.**
1) **Thiết kế chống ngập ngay trong bảng giá**: *trần alert cho từng keyword* (10/30/100/500/ngày) để "một keyword quá sôi không ăn hết hạn mức ngày", cộng *trần alert toàn tài khoản* và *độ trễ điều chỉnh được* (instant / gom / theo giờ hẹn). Đây là "van an toàn" rất giống "trần thread, slot ngày" của Pipeline.
2) **Giới hạn "common words" ở gói free** — keyword phổ biến (tên brand trùng từ thường) **không được nhận** ở free, phải lên gói trả tiền. Một cách vừa chống nhiễu vừa tạo lý do nâng cấp, rất thẳng thắn.
3) **Đơn giản đến tàn nhẫn**: đăng ký bằng email, thêm keyword, nhận email — "up and running in under a minute". Không dashboard hoa mỹ. Với một tầng sản phẩm miễn phí của RIGHTLY (Radar), đây là chuẩn trải nghiệm để so.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần.** Có AI Filtering (mô tả bằng ngôn ngữ tự nhiên, chỉ từ Gold) + advanced flags (subreddit, loại trừ, require co-occurring). **Không score, không confidence, không lý do** hiển thị cho người dùng.
- **Hành động?** **Không.** Chỉ email/RSS/JSON/Slack; khách tự xử lý.
- **Vòng học từ outcome?** **Không.**

**f) Bài học cho RIGHTLY.**
- `[PIP]` **Copy "trần theo từng đơn vị"** (per-keyword cap) thay vì chỉ trần tổng: RIGHTLY nên có trần theo *từng watchlist*, *từng kênh*, *từng ngày* — để một chủ đề nóng không đốt hết slot.
- `[RAD]` **Copy "1 phút để có giá trị"**: Radar giai đoạn 1 phải cho người dùng thấy tín hiệu đầu tiên **trước khi** yêu cầu đăng nhập/thiết lập watchlist phức tạp.
- `[PLT]` **Copy cách dùng giới hạn để phân tầng giá** thay vì cắt tính năng: free bị giới hạn *độ phổ biến/tần suất*, trả tiền mua *tốc độ + phạm vi*. Ít gây ác cảm hơn "khoá tính năng".
- `[RAD]` **Chống nhiễu bằng ngưỡng phổ biến của từ khoá** — từ khoá quá phổ biến ở tiếng Việt ("shop", "giá", "mua") phải được cảnh báo ngay khi người dùng thêm, kèm gợi ý ghép cụm.

**g) Nguồn.** f5bot.com (trang chủ) · f5bot.com/tiers (truy cập 29/11/2026).

---

### 2.5. Brand24

**a) Làm gì, phục vụ ai.** Social listening đại chúng: 16 nhóm nguồn, 25+ triệu site, sentiment AI, reach/engagement, share of voice, AI Brand Assistant (chat tóm tắt + gợi ý bước tiếp theo), AI Events Detection (giải thích vì sao mention tăng vọt), báo cáo white-label/PDF/PPTX. Phục vụ SMB, team marketing/PR, agency (bán báo cáo cho khách).

**b) Giá thật.** Có **bản pricing.md chính thức** (máy đọc được) tại `brand24.com/pricing.md`, ghi "last_verified: 2026-06-10". Đối chiếu trang `/prices/` (truy cập 29/11/2026) thấy khớp: Individual **$249/tháng** ($199 annual) · Team **$349** ($299) · Pro **$499** ($399) · Business **$699** ($599) · Enterprise **từ $1.499/tháng**, annual-only. Add-on: keyword thêm **$25/tháng**, 10.000 mention thêm **$25/tháng**, **Smart Context Search $19/tháng**, **API $99/tháng** (chỉ Business; Enterprise gồm). Free trial 14 ngày, hoàn tiền 30 ngày.

**c) Moat.** (i) **Phủ nguồn rộng nhất ở tầm giá trung** (16 category, có review site, podcast, newsletter, Twitch); (ii) **Báo cáo bán được cho khách** (white-label từ Pro, QuickShare từ Business) — moat về *đầu ra thương mại* của agency; (iii) **MCP có ở mọi gói** + API trả phí — đang chuyển sang mô hình "nguồn dữ liệu cho agent".

**d) Ba điểm mạnh đáng học.**
1) **Trang giá dạy người mua cách nghĩ về chi phí**: bảng "cost per 1.000 mentions" giảm từ **$99,50** (Individual) → **$29,90** → **$9,98** → **$5,99** (Business). Người đọc tự thấy "lên gói là rẻ hơn mỗi mention". Kèm 3 chân dung mua và **worked example tổng tiền** ($199 / $418 / $842 / từ $1.499 mỗi tháng).
2) **Tách bạch rõ "metric tính tiền" vs "tính năng"**: họ nói thẳng users/sources/core AI **không** phải metric tính tiền; chỉ keyword (độ phức tạp) và mention (khối lượng) là metric. Đây là cách định giá dễ hiểu và dễ bán.
3) **Kinh tế học add-on cho tăng trưởng lệch** (asymmetric growth): cần thêm 1 keyword mà không cần cả gói trên → $25. Cộng với việc **tự nói ra mình không phù hợp với ai** ("not the right fit if budget under $200/month", "need image/video recognition → Talkwalker") — sự thẳng thắn này làm tăng độ tin cậy của cả trang.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần.** Có sentiment, AI Insights, **AI Brand Assistant "recommends what to do next — including explaining why coverage spiked"**, Smart Context Search (lọc nhiễu cho brand trùng từ thường). Nhưng **không có score + reason + confidence** kiểu hàng đợi quyết định; đầu ra là *báo cáo và chat*, không phải *thẻ quyết định*.
- **Hành động?** **Một phần.** AI Brand Assistant "can also help with brand responses when needed" — tức soạn nháp; **không đăng bài** (publishing thuộc Hootsuite/Sprout). Không có next-best-action theo từng người.
- **Vòng học từ outcome?** **Không.** Không có ghi nhận kết quả (đã trả lời, đã chốt khách) và không có cơ chế học.

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Copy "cost per 1.000 mentions"-style**: RIGHTLY nên công bố **"chi phí cho 1 người/tổ chức được chấm đủ điều kiện"** và **"chi phí cho 1 hành động đã gửi"** — vì đơn vị giá trị của ta là *người*, không phải *mention*. Đây là cách biện minh $199/$399 trước mắt người mua đã quen nhìn bảng mention.
- `[RAD]` **Copy "nói rõ mình không phù hợp với ai"** — trang giá RIGHTLY nên có khối "không phù hợp nếu…" (ví dụ: cần giám sát thương hiệu toàn cầu, cần nghe 50.000 mention/ngày, cần báo cáo PR). Giảm khách sai và tăng niềm tin.
- `[PIP]` **Copy add-on cho tăng trưởng lệch**: thêm 1 watchlist / thêm 1 kênh / thêm 1 owner mà không phải nhảy gói.
- `[PLT]` **MCP ở mọi gói** — Brand24 và Octolens đều làm; đây là kỳ vọng mới của thị trường 2026, không phải tính năng cao cấp.

**g) Nguồn.** brand24.com/pricing.md (bản chính thức máy đọc được, last_verified 2026-06-10) · brand24.com/prices/ (truy cập 29/11/2026).

---

### 2.6. Awario

**a) Làm gì, phục vụ ai.** Social listening giá rẻ cho brand nhỏ, freelancer, agency nhỏ: theo dõi brand/đối thủ/theo dõi bán hàng (social selling), Boolean search, sentiment, topic cloud, báo cáo PDF white-label, Slack, API. Có trang riêng cho "lead generation" và "social selling".

**b) Giá thật.** `/pricing/` (truy cập 29/11/2026), chọn Yearly: Starter **$29/tháng billed annually** ($49 nếu billed monthly) — 3 topic, keyword không giới hạn trong topic, 30.000 mention/tháng, 5.000 mention lưu/topic, **1 thành viên** · Pro **$89/tháng annual** ($149 monthly) — 15 topic, 300.000 mention/tháng, **10 thành viên** · Enterprise **$249/tháng annual** ($399 monthly) — 100 topic, 1.000.000 mention/tháng, thành viên không giới hạn. Trial 14 ngày ở mức Starter (tối đa 3 alert, 30.000 mention).

**c) Moat.** (i) **Giá/khối lượng mention rẻ nhất nhóm** (30.000 mention ở $29 so với 15.000 ở $159 của Octolens) — cạnh tranh bằng *giá trên mention*; (ii) **Đơn vị "topic" chứ không phải "keyword"**, keyword không giới hạn trong topic → người dùng nhét cả bộ biến thể tiếng Việt vào một topic mà không bị tính thêm; (iii) báo cáo white-label + API ngay cả gói thấp.

**d) Ba điểm mạnh đáng học.**
1) **"Topic" là đơn vị giá tốt hơn "keyword"** — khớp với cách người bán nghĩ ("theo dõi đối thủ X", "theo dõi ngành logistics") thay vì "theo dõi 12 từ khoá". Với tiếng Việt (nhiều biến thể dấu/không dấu/viết tắt), tính theo topic tránh phạt người dùng vì nói đúng.
2) **Định giá theo nhu cầu thực của người mua nhỏ**: 1 seat ở gói Starter là *giới hạn có chủ đích* — người mua nhỏ không cần 5 ghế, họ cần nhiều mention. Đây là biến thể ngược lại của "unlimited seat" và cũng hợp lý.
3) **Nói rõ giới hạn lưu trữ và hành vi khi vượt** (lưu 5.000/15.000/50.000 mention mỗi topic; vượt thì **thay mention cũ nhất**) — người dùng biết trước mất gì.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần.** Có sentiment, topic cloud, influencer identification; **không có score/reason/confidence**; không có "vì sao bài này đáng đọc".
- **Hành động?** **Không.** Không NBA, không soạn lời, không đăng. Có "social selling" nhưng là *gợi ý tương tác*, không phải hàng đợi hành động.
- **Vòng học từ outcome?** **Không.**

**f) Bài học cho RIGHTLY.**
- `[RAD]` **Đơn vị giá theo "watch topic" chứ không theo keyword** — Radar nên bán theo *watchlist/chủ đề* (mỗi chủ đề chứa nhiều biến thể tiếng Việt), tránh việc người dùng bị tính tiền vì viết "không dấu" và "có dấu".
- `[PLT]` **Công bố hành vi khi vượt hạn mức** (thay cũ / dừng / báo) — RIGHTLY phải chọn và nói rõ, đừng để người dùng phát hiện.
- `[RAD]` **Đừng đua giá trên mention.** Awario cho thấy cuộc chơi "mention/$" là cuộc chơi của hàng hoá; RIGHTLY không nên tham gia — càng không nên lấy mention làm metric chính.

**g) Nguồn.** awario.com/pricing/ (truy cập 29/11/2026).

---

### 2.7. Mention

**a) Làm gì, phục vụ ai.** Media monitoring doanh nghiệp: "1 tỷ nguồn", real-time, dữ liệu tới 2 năm, sentiment, share of voice, benchmark đối thủ, báo cáo white-label. Phục vụ PR/comms, brand management, agency lớn. Nay thuộc hệ **Agorapulse**.

**b) Giá thật.** **Không công bố đọc được.** Trang `/en/pricing/` (truy cập 29/11/2026) chỉ còn **một gói "Company Plan"**; ô giá và ô số render bằng JS nên nội dung trả về là rỗng (`Starting at $ ___`); mọi CTA là "Get a demo"/"Request a demo". Không có bảng so sánh nhiều gói, không có seat/volume công khai. → **Chưa kiểm chứng** (xem §5).

**c) Moat.** (i) **Độ phủ nguồn + chiều sâu lịch sử** (2 năm, 1 tỷ nguồn — theo trang chủ); (ii) **Review monitoring 75+ site review** (Google, Facebook, Trustpilot, Amazon, Glassdoor…); (iii) **Nằm trong Agorapulse** → bán kèm publishing/respond của Agorapulse.

**d) Ba điểm mạnh đáng học.**
1) **Nói thẳng về việc rút tính năng** — FAQ: "Why can't I access the 'Publish' and 'Respond' features in Mention anymore? … we have decided to progressively deprecate the 'Publish' and 'Respond' features… We recommend using Agorapulse." Đây là bài học về *quản trị kỳ vọng*: khi bỏ một năng lực, phải nói rõ và chỉ đường thay thế.
2) **Tập trung vào "hiểu" thay vì "làm"**: họ rút khỏi publishing để dồn vào listening/analytics — một quyết định ngược chiều Kite. Cho thấy thị trường đang *phân tách* hai nửa (nghe vs làm), và nửa "làm" bị Hootsuite/Agorapulse/Sprout thống trị.
3) **Bán theo "Company Plan" duy nhất + demo** — cực đơn giản về cấu trúc gói, đổi lại mất khả năng tự phục vụ. Với RIGHTLY (thị trường VN, cần self-serve), đây là **phản ví dụ**.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần.** Sentiment, share of voice, **influence scoring**, competitor benchmarking; không có score + reason + confidence cho từng hội thoại/người.
- **Hành động?** **Không nữa** — Publish/Respond đã bị khai tử và chuyển sang Agorapulse. Đây là bằng chứng mạnh nhất rằng **"đăng bài" là năng lực của social media suite, không phải của listening tool**.
- **Vòng học từ outcome?** **Không.**

**f) Bài học cho RIGHTLY.**
- `[PIP]` **Đừng cố trở thành công cụ đăng bài.** Ngay cả công cụ enterprise có publishing cũng bỏ nó. RIGHTLY nên giữ "soạn lời + người bấm gửi" và **tích hợp** với nơi người dùng vốn gửi (Zalo, Facebook, email, LinkedIn) thay vì tự đăng.
- `[PLT]` **Khi cắt/hoãn một năng lực, phải có FAQ nói rõ + đường thay thế** — copy mẫu câu của Mention.
- `[PLT]` **Phản ví dụ về giá "liên hệ"**: với thị trường VN, bắt gọi demo là giết self-serve. RIGHTLY nên công khai giá đầy đủ 3 gói.

**g) Nguồn.** mention.com/en/pricing/ · mention.com/en/publish/ (menu) (truy cập 29/11/2026).

---

### 2.8. Determ

**a) Làm gì, phục vụ ai.** Media monitoring + social listening thiên **châu Âu**, đổi tên từ **Mediatoolkit**; mạnh về nguồn báo in/TV/radio khu vực cùng nguồn online; phục vụ PR/comms, thương hiệu khu vực, mid-market châu Âu. Có app web, iOS, Android.

**b) Giá thật.** **Không đọc được từ trang chính thức.** `determ.com/pricing/`, `determ.com/` và bản tiếng Croatia `determ.com/hr/cijene/` đều trả nội dung **rỗng** khi fetch (ứng dụng render phía client). Không có bản `.md` (`/pricing.md` → 404). → **Chưa kiểm chứng**; các con số €99/€299 thấy trong đoạn trích tìm kiếm **không được dùng** trong báo cáo này (xem §5).

**c) Moat.** Theo mô tả công khai: **nguồn địa phương châu Âu** (báo in, TV, radio) mà các tool Mỹ yếu — đây là moat "địa lý dữ liệu", đúng dạng moat mà RIGHTLY cần ở VN. Chi tiết khác **chưa kiểm chứng**.

**d) Ba điểm mạnh *đáng học* (ở mức quan sát được).**
1) **Moat địa lý rõ ràng**: thay vì đua "25 triệu nguồn toàn cầu", họ bán "nguồn châu Âu mà tool Mỹ không có". Đây là tiền lệ trực tiếp cho luận điểm "nguồn Việt Nam là moat của RIGHTLY".
2) **Đổi tên có chủ đích** (Mediatoolkit → Determ) để thoát khỏi định vị "tool" và nhận định vị "media intelligence" — bài học về *đặt tên theo việc*, không theo công cụ.
3) **Không bán theo ghế** (thông tin từ nguồn thứ cấp — **chưa kiểm chứng** được từ trang chính thức, xem §5) — nếu đúng thì đây là mô hình "không bán ghế" lặp lại lần thứ tư trong nhóm, càng khẳng định seat không phải đơn vị giá của ngành này.

**e) Ba câu then chốt.** **Chưa kiểm chứng đủ** để trả lời Có/Không. Theo mô tả trang: có "all AI features" ở mọi gói, tức nghiêng về *phán đoán một phần*; **không thấy** dấu hiệu soạn lời/đăng bài; **không thấy** dấu hiệu vòng học outcome. Ghi rõ trong §5.

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Moat địa lý dữ liệu là moat hợp pháp và bền** — RIGHTLY nên công bố danh sách nguồn VN theo từng nhóm (báo, forum, group công khai, review, Zalo OA công khai…) như một *trang "Our data"* riêng. Brand24 có `brand24.com/our-data/`; Determ bán bằng "nguồn châu Âu". Đây là mục PRD-NEN-TANG nên có.
- `[PLT]` **Không được để trang giá phụ thuộc JS** nếu muốn AI/agent đọc được — đây là lỗi của cả Determ và Mention. RIGHTLY nên xuất **`pricing.md` máy đọc được** như Brand24.

**g) Nguồn.** determ.com (truy cập 29/11/2026; nội dung rỗng — xem §5).

---

### 2.9. Talkwalker (nay là Lumen by Talkwalker)

**a) Làm gì, phục vụ ai.** Social listening + media monitoring + social benchmarking quy mô lớn: sentiment, image/logo recognition (nhận diện logo trong ảnh/video), audience insights, customer feedback analytics, social content ratings. Phục vụ thương hiệu toàn cầu, sports, dược, FMCG, PR. **Đã sáp nhập vào hệ Hootsuite và đổi tên "Lumen by Talkwalker"** — trang chủ ghi: "Talkwalker is now Lumen by Talkwalker… Same data, same reports, same workflows and integrations."

**b) Giá thật.** **Không công bố.** Trang `/pricing` tồn tại nhưng nội dung render động; CTA trên toàn site là "Request a demo" / "Request a custom demo". Không có bảng giá, không có seat/volume công khai. → **Chưa kiểm chứng** con số (xem §5).

**c) Moat.** (i) **Phủ nguồn + đa ngôn ngữ quy mô lớn** (định vị "monitor everything"); (ii) **visual listening** — nhận diện logo trong ảnh/video, thứ Brand24 tự nhận là mình yếu hơn; (iii) **nằm trong hệ Hootsuite** → bán kèm publishing/social marketing.

**d) Ba điểm mạnh đáng học.**
1) **Bán một năng lực mà đối thủ tầm trung không có** (visual listening) thay vì bán "nhiều nguồn hơn" — bài học chọn *một* khác biệt kỹ thuật khó copy.
2) **Định vị lại sau sáp nhập rất rõ ràng**: giữ nguyên sản phẩm, đổi tên, và nói thẳng "same data, same reports" để không làm khách hoang mang. Bài học về truyền thông khi RIGHTLY đổi tên/gộp tầng.
3) **Trang chủ dùng ngôn ngữ "prepared for anything"** (quản trị rủi ro thương hiệu) thay vì "tăng doanh thu" — cho thấy nhóm enterprise bán *né rủi ro*, còn nhóm SMB bán *tìm khách*. RIGHTLY bán cả hai nhưng phải tách thông điệp.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần.** Sentiment, phân loại chủ đề, visual/logo detection; không có score + reason + confidence cho từng người/hội thoại.
- **Hành động?** **Không** trong Talkwalker; publishing/respond thuộc Hootsuite. Không NBA.
- **Vòng học từ outcome?** **Không.**

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Chọn một khác biệt kỹ thuật khó copy và công bố nó** — với RIGHTLY: *hiểu tiếng Việt* (teencode, viết không dấu, châm biếm, đại từ xưng hô) + *nguồn VN*. Nên có trang "Vì sao tiếng Việt khó" như Talkwalker có trang visual listening.
- `[RAD]` **Tách thông điệp "né rủi ro" và "tìm khách"** — Radar bán "không bỏ lỡ + hiểu thị trường", Pipeline bán "ra khách". Đừng trộn trong một câu tagline.
- `[PLT]` **Phản ví dụ giá "request a demo"** — không phù hợp VN self-serve.

**g) Nguồn.** talkwalker.com (trang chủ, xác nhận rebrand Lumen) · talkwalker.com/pricing (truy cập 29/11/2026; nội dung không đọc được).

---

### 2.10. Brandwatch

**a) Làm gì, phục vụ ai.** Consumer & social intelligence doanh nghiệp: social listening quy mô lớn + nghiên cứu người tiêu dùng, benchmarking, audience insights, quản trị thương hiệu. Phục vụ thương hiệu toàn cầu, agency lớn, team research.

**b) Giá thật.** **Không công bố.** Trang `/plans/` (truy cập 29/11/2026) chỉ có "Choose the solution that's right for you — With standard to enterprise plans available for each of our solutions…" và **"Request your Brandwatch demo"**. Không có bảng giá, không có seat/volume. → **Chưa kiểm chứng** con số (xem §5).

**c) Moat.** (i) **Chiều sâu dữ liệu lịch sử + quy mô** (định vị enterprise-only); (ii) **nghiên cứu người tiêu dùng** — không chỉ "nghe" mà còn "phân khúc/đo"; (iii) hợp đồng năm, khoá khách lớn.

**d) Ba điểm mạnh đáng học.**
1) **Bán "nghiên cứu", không bán "alert"** — định vị consumer intelligence cho phép giá cao gấp nhiều lần và hợp đồng năm. Bài học: RIGHTLY có thể bán **"báo cáo giả thuyết"** (Radar) như một sản phẩm *nghiên cứu* có giá riêng, không chỉ như tính năng miễn phí.
2) **Trang giá "chọn giải pháp" thay vì "chọn gói"** — với enterprise, câu hỏi không phải "gói nào" mà "giải pháp nào". Cách này không dùng được cho self-serve nhưng dùng được cho **trang so sánh ba tầng** của RIGHTLY.
3) **Enterprise gate giúp giữ biên lợi nhuận và tránh so sánh giá** — nhưng đánh đổi bằng việc **không thể để AI/agent trích dẫn giá**, và mất toàn bộ thị trường self-serve.

**e) Ba câu then chốt.**
- **Lớp phán đoán?** **Một phần** (phân loại, sentiment, consumer segmentation) — **chưa kiểm chứng** chi tiết vì không đọc được tài liệu sản phẩm đầy đủ trong phạm vi này.
- **Hành động?** **Không** — không NBA, không soạn lời, không đăng.
- **Vòng học từ outcome?** **Không.**

**f) Bài học cho RIGHTLY.**
- `[RAD]` **Bán báo cáo như sản phẩm nghiên cứu** — mô hình "Insights24" của Brand24 ($3.000–5.000 một lần) và định vị research của Brandwatch cho thấy có thị trường cho *một lần mua báo cáo*. RIGHTLY nên có gói "báo cáo giả thuyết" giá riêng bằng VND, dẫn vào gói tháng.
- `[PLT]` **Không đặt giá sau demo cho phân khúc SMB VN** — nhưng có thể giữ "Enterprise/agency" phía sau liên hệ (nhiều thương hiệu, nhiều workspace) để không kéo giá xuống.

**g) Nguồn.** brandwatch.com/plans/ (truy cập 29/11/2026).

---

### 2.11. Bốn góc đào sâu (tổng hợp xuyên sản phẩm)

#### (1) Từ "thông báo" sang "hành động" — họ đi được đến đâu?

Xếp theo mức tiến hoá:

| Mức | Sản phẩm | Bằng chứng |
|---|---|---|
| **0 — Chỉ thông báo** | F5Bot, Syften (lõi), Awario, Brand24 (lõi), Determ, Talkwalker, Brandwatch | Chỉ email/Slack/webhook/RSS; không soạn lời, không đăng |
| **1 — Thông báo + phán đoán** | Octolens, Brand24 (AI Brand Assistant), Syften (AI accept/reject) | Score/tag/lý do; đầu ra vẫn là *báo cáo* |
| **2 — Soạn nháp, người gửi** | Octolens (Agent Skills), Brand24 (AI Brand Assistant "help with responses") | Draft + góc + lý do; **"nothing is posted"** |
| **3 — Đăng sau khi duyệt, theo dõi phản hồi** | **Chỉ Kite**, và **chỉ trên Reddit** | "posts the comment from that account as soon as you approve it"; đọc phản hồi, soạn tiếp, sửa comment |
| **4 — Tự đăng không cần duyệt** | **Không ai** trong nhóm (Kite mặc định propose, có thể nới quyền khi đã tin) | "Kite proposes replies by default and posts nothing until you approve" |

Ba kết luận:

1. **"Top 5 nên trả lời" của Octolens không phải tính năng — là playbook.** Nó sống ở `/skills`, chạy qua MCP, do **agent của khách** thực thi, và kết thúc bằng **digest cho người**. Độ sâu thực tế: *chấm reply-worthiness* (câu hỏi trực tiếp, thread so sánh/đề xuất, hiểu sai cần đính chính, bài hiển thị cao) → *bỏ* lời khen suông / bài nhân viên đối thủ / thread đã cũ → draft 2–4 câu + bắt buộc tiết lộ quan hệ → **không độn cho đủ 5**. Đây là mức sâu *về tiêu chí*, nhưng **nông về quyền hành động**.
2. **Kite đã đăng bài được — nhưng chỉ Reddit, và cần tài khoản của khách.** Trên X và web: "Kite gives you the finished reply and a link to the post, and you publish it from your own account." Đây là ranh giới kỹ thuật + chính sách: Reddit có API bình luận; X/LinkedIn không mở (hoặc quá rủi ro).
3. **Xu hướng chung là *rút khỏi* đăng bài**: Mention khai tử Publish/Respond và đẩy sang Agorapulse. Nghĩa là "không bao giờ tự động gửi" của RIGHTLY **không phải nhược điểm cạnh tranh — là vị trí an toàn nhất và bền nhất**, miễn là lớp soạn lời đủ tốt.

#### (2) Xử lý nhiễu / bot / nhà cung cấp đội lốt người hỏi

| Cơ chế | Ai làm | Chi tiết |
|---|---|---|
| **Loại trừ cụm từ nhà cung cấp ngay trong truy vấn** | Kite | Ghép `"who do you recommend"` với dịch vụ rồi **loại** `"hire me"`, `"I will build"`, `"we build"` |
| **Bỏ bài của nhân viên đối thủ** | Octolens | Playbook top-5: "Skip: … posts by competitor employees" |
| **Kiểm tra danh tính người đăng** | Kite | Đọc profile công khai + **karma** để phân biệt thành viên lâu năm với "account created yesterday" |
| **AI accept/reject có lý do, giữ lại bài bị loại** | Syften | Verdict + rejection reason + NSFW; archive/API vẫn giữ |
| **Relevance theo ngữ cảnh công ty (brand trùng từ thường)** | Octolens, Syften, Brand24 (Smart Context Search $19) | High/Medium/Low; `$accept:`; lọc nhiễu cho tên phổ biến |
| **Trần nhiễu theo thiết kế** | F5Bot | trần alert/keyword/ngày; free không nhận "common words" |
| **Đọc luật cộng đồng trước khi trả lời** | Kite | Cấm link? chỉ trả lời khi được hỏi? phải xưng danh? → nếu không hợp thì **đề nghị bỏ qua thread** |
| **Cảnh báo bất thường (storm)** | Brand24 | Storm alerts khi mention tăng vọt (phát hiện khủng hoảng, cũng là phát hiện spam/bot burst) |

**Điều đáng chú ý: chưa ai có "bộ phát hiện nhà cung cấp" như một thành phần sản phẩm có tên.** Họ làm nó bằng *một dòng trong prompt* (Kite, Octolens). Với RIGHTLY — nơi "lọc đối thủ đội lốt người hỏi" là yêu cầu sống còn — đây nên là **thành phần hạng nhất có tên, có điểm, có lý do** (`supply_side_probability`), không phải một dòng prompt.

#### (3) Giá theo seat/volume và ảnh hưởng đến $79/$199/$399

Dữ liệu chuẩn hoá (annual, USD/tháng):

| Sản phẩm | Bậc vào | Bậc giữa | Bậc cao | Đơn vị | Seat |
|---|---|---|---|---|---|
| F5Bot | 0 | 12,99 | 49,99 / 214,99 | keyword + alert/ngày | không tính |
| Syften | 29,95 | 49,95 | 119,95 (+$40 X) | filter + kết quả/ngày | không tính |
| Awario | 29 | 89 | 249 | topic + mention | **1 / 10 / ∞** |
| Octolens | 159 | 499 | 1.599 | mention + keyword | ∞ |
| Brand24 | 199 | 299 / 399 | 599 / từ 1.499 | keyword + mention | ∞ (trừ Individual = 1) |
| Kite | 0 | 100 (credit) | custom | credit/tác vụ | ∞ |
| Mention / Talkwalker / Brandwatch / Determ | không công bố | — | — | — | — |

Bốn nhận định cho RIGHTLY:

1. **Không ai bán theo seat ở phân khúc này** — 4/6 sản phẩm công bố giá đều **seat không giới hạn**; chỉ Awario giới hạn thành viên và đó là điểm yếu của họ khi bán cho team. ⇒ **$79/$199/$399 của RIGHTLY nên giữ seat không giới hạn** trong từng tầng; nếu cần chặn, chặn bằng *số workspace/khách* (agency) chứ không bằng ghế.
2. **$79 đang nằm trong "vùng chết" nếu chỉ là alert.** Trần của cụm cảnh báo là ~$50 (Syften Standard $49,95, F5Bot Gold $49,99) và sàn của cụm "AI listening" là $159–199 (Octolens Pro, Brand24 Individual). $79 chỉ sống được nếu **không thể so với alert tool**: phải có thẻ 2 dòng "Là gì / Nỗi pain" + lý do + watchlist + digest — tức *phán đoán*, không phải *từ khoá*. Cụ thể: nếu trang giá $79 nói "theo dõi từ khoá", người mua sẽ so với $29 Awario. Nếu nói "mỗi sáng 5 cơ hội đã chấm điểm, kèm lý do", nó so với $159 Octolens.
3. **$199 là giá *rẻ* so với thị trường cho một tầng "hiểu từng người".** Octolens bán $159 chỉ để *đưa mention* (không chấm người, không soạn lời); Brand24 Individual $199–249 chỉ 3 keyword. Nếu Lens thực sự gộp theo người + score + lý do + confidence + hạn dùng, **$199 là underpriced** — nên xem lại, trừ khi mục tiêu là chiếm thị phần nhanh.
4. **$399 đối đầu trực diện Brand24 Pro $399** (real-time, AI insights, white-label, 12 keyword/40k mention). Để thắng, Pipeline phải bán thứ Brand24 không có: **hàng đợi quyết định + giới hạn an toàn + ghi outcome + vòng học**. Nếu $399 chỉ là "nhiều hơn $199", nó sẽ bị so sánh theo mention và thua.

#### (4) Có ai bán theo "kết quả" (cuộc hẹn, deal) thay vì theo seat chưa?

**Không.** Không sản phẩm nào trong 10 bán theo cuộc hẹn/deal. Các mô hình gần nhất:

- **Kite — credit theo việc** ($100/tháng = credit; mỗi tác vụ trừ credit). Bán *công sức*, không bán *kết quả*. Nhưng đây là bước gần nhất vì giá bám theo việc đã làm.
- **Brand24 — Insights24 $3.000–5.000 một lần**: bán *một báo cáo*, tức bán **deliverable**, không bán subscription. Gần với "bán kết quả" nhất trong nhóm.
- **Determ/Talkwalker/Brandwatch** — hợp đồng năm theo phạm vi, vẫn là *quyền truy cập*, không phải outcome.

⇒ **Bán theo outcome là khoảng trống thật, nhưng cũng là cái bẫy.** Không ai làm vì: (i) khó quy công (cuộc hẹn đến từ nhiều kênh); (ii) khách có thể game (tự đặt cuộc hẹn rác); (iii) doanh thu khó dự báo. RIGHTLY có lợi thế vì **tự ghi outcome trong Pipeline** — nhưng nên đi từng bước: **subscription + cam kết kết quả có điều kiện** (ví dụ: hoàn/credit nếu trong 30 ngày không có hàng đợi nào đạt ngưỡng chất lượng), **chưa** bán "trả theo cuộc hẹn" ở giai đoạn 1.

---

## 3. Bảng khoảng trống

Ký hiệu: ✅ có · 🟡 một phần · ❌ không · ❓ chưa kiểm chứng.

| Sản phẩm | Phán đoán (score + reason + confidence) | Hành động (NBA / soạn lời / đăng) | Outcome learning (kết quả → cải thiện điểm) | Local VN (tiếng Việt, nguồn VN, Zalo/FB group) |
|---|---|---|---|---|
| Octolens | 🟡 score + tag + "why" trong skill; **thiếu confidence, thiếu hạn dùng** | 🟡 draft qua Agent Skill; **không đăng** | ❌ | ❌ không có sản phẩm/nguồn VN |
| Kite | ✅ quyết định "đáng tham gia/không" + lý do, dựa trên cả thread + luật + karma; **không có thang điểm/confidence công bố** | ✅ draft + **đăng Reddit sau duyệt** + follow-up + sửa comment; X: draft | 🟡 theo dõi phản hồi + ghi knowledge base + "what worked"; **không chấm lại điểm** | ❌ không có sản phẩm/nguồn VN chuyên biệt (chỉ web search chung); không có luật group VN |
| Syften | 🟡 accept/reject + lý do + NSFW; **không score/confidence** | ❌ (webhook/MCP cho agent tự làm) | ❌ | 🟡 có `lang:vi`; không có nguồn VN |
| F5Bot | 🟡 AI filter + flags; **không score/lý do** | ❌ | ❌ | ❌ |
| Brand24 | 🟡 sentiment, AI Insights, AI Brand Assistant "recommends next steps"; không score/confidence | 🟡 "help with brand responses"; **không đăng** | ❌ | 🟡 đa ngôn ngữ, không có nguồn VN chuyên biệt |
| Awario | 🟡 sentiment, topic cloud; không score/confidence | ❌ | ❌ | 🟡 keyword đa ngôn ngữ; không có nguồn VN |
| Mention | 🟡 sentiment, share of voice, influence scoring | ❌ (**Publish/Respond đã khai tử**) | ❌ | ❓ |
| Determ | ❓ | ❓ | ❓ | ❌ với VN — nhưng là **tiền lệ moat địa lý** (bán "nguồn châu Âu") |
| Talkwalker (Lumen) | 🟡 sentiment, visual/logo; không score/confidence | ❌ (publishing thuộc Hootsuite) | ❌ | ❓ |
| Brandwatch | 🟡 (chưa kiểm chứng đầy đủ) | ❌ | ❌ | ❓ |
| **RIGHTLY (mục tiêu)** | **✅ score + reason + confidence + risk + hạn dùng** — *không ai trong nhóm có đủ bộ này* | **✅ NBA + soạn lời + người bấm gửi** (không tự đăng — đúng xu hướng) | **✅ outcome → vòng học** — *khoảng trống lớn nhất, không ai làm* | **✅ tiếng Việt + nguồn VN** — *khoảng trống lớn thứ hai* |

**Ba khoảng trống lớn nhất, xếp theo độ bền moat:**

1. **Outcome learning** — không ai làm. Bền vì cần dữ liệu *nội bộ của khách* (đã gửi, có trả lời, có hẹn, có deal) mà tool listening không có quyền truy cập. Đây là lý do RIGHTLY phải có Pipeline (nơi ghi outcome) chứ không chỉ Lens.
2. **Local VN** — không ai làm. Bền vì cần đầu tư ngôn ngữ + quan hệ nguồn, không copy được bằng tiền quảng cáo.
3. **Confidence + hạn dùng** — không ai làm. Bền vừa phải (copy được về kỹ thuật) nhưng tạo *cảm giác chuyên nghiệp* ngay và là điều kiện để bán cho người dùng khó tính (sales B2B, tài chính, tuyển dụng).

---

## 4. Bài học xếp theo giá trị

Mỗi bài: **điều học → tầng áp dụng → thay đổi cụ thể**. Xếp theo (giá trị chiến lược × độ khó copy của đối thủ).

### #1. Bán "lớp phán đoán", không bán mention — và thêm hai thứ không ai có: **confidence + hạn dùng**

- **Điều học:** cả nhóm đã nhận ra mention thô là hàng hoá. Octolens chấm relevance/intent/sentiment; Syften cho AI accept/reject kèm lý do; Brand24 thêm AI Brand Assistant. **Nhưng không ai trả lời được "tin được bao nhiêu?" và "còn đúng đến bao giờ?"** — đúng hai câu mà người bán B2B Việt Nam hỏi trước khi gọi.
- **Tầng:** `[LEN]` (chính), `[RAD]` (thẻ tín hiệu), `[PIP]` (hiển thị trước khi gửi).
- **Thay đổi cụ thể:**
  - Mọi đối tượng trong Lens có đủ **5 trường bắt buộc**: `score` (0–100) · `reason` (≤1 câu, tiếng Việt, không dùng từ nội bộ) · `confidence` (3 mức: thấp/vừa/cao, kèm *lý do của confidence*: số nguồn, độ mới, mức khớp danh tính) · `risk` (thấp/vừa/cao: rủi ro gửi sai người, sai thời điểm, sai kênh) · `expires_at` (mặc định +14 ngày, gia hạn được).
  - **Không cho vào hàng đợi Pipeline** nếu thiếu `confidence` hoặc đã quá `expires_at`.
  - Hiển thị confidence + hạn dùng **ngay trên thẻ**, không giấu trong tooltip.

### #2. "Không bao giờ tự gửi" là lợi thế thị trường, không phải nhược điểm — nhưng phải bù bằng chất lượng nháp

- **Điều học:** Octolens ghi thẳng "Nothing is posted — humans send from their own accounts." Kite mặc định "proposes replies by default and posts nothing until you approve", chỉ auto-post ở Reddit sau khi khách nối tài khoản. Mention **khai tử** Publish/Respond. ⇒ Cả ngành đang lùi khỏi tự đăng.
- **Tầng:** `[PIP]` + `[PLT]` (tuân thủ).
- **Thay đổi cụ thể:**
  - Giữ nguyên luật "người dùng luôn là người bấm gửi" — **và biến nó thành câu bán hàng**: "RIGHTLY không cần quyền ghi vào tài khoản của bạn" (đối lập trực tiếp với Kite, vốn cần nối tài khoản Reddit).
  - Bù lại, nháp phải đạt chuẩn Octolens: **2–4 câu, "helpful first, product second"**, kèm **1 dòng góc** và **1 dòng lý do**; và **luật tiết lộ quan hệ** bắt buộc khi nhắc sản phẩm.
  - Bộ hậu kiểm chặn gửi nếu: thiếu tiết lộ quan hệ · vượt trần thread · trùng khuôn với lần trước · kênh không cho phép (xem #4).

### #3. Lọc "nhà cung cấp đội lốt người hỏi" phải là **thành phần hạng nhất**, không phải một dòng prompt

- **Điều học:** Kite loại bằng cụm từ (`"hire me"`, `"I will build"`, `"we build"`) + kiểm tra karma + đọc profile; Octolens bỏ "posts by competitor employees" trong playbook. Hiệu quả, nhưng **không có tên, không có điểm, không giải thích được**.
- **Tầng:** `[PLT]` (bộ lọc dùng chung) → `[LEN]` (gắn vào người) → `[RAD]` (phân làn cung/cầu).
- **Thay đổi cụ thể:**
  - Thêm trường **`supply_side_probability` (0–100)** + `supply_side_signals[]` vào mọi hồ sơ Lens. Tín hiệu: cụm tự giới thiệu ("bên em", "inbox em", "em chuyên", "giá rẻ", "uy tín số 1", "liên hệ hotline"), tên miền/website trong bài, tài khoản mới, mật độ đăng bán, tên người đăng khớp danh sách đối thủ/nhà cung cấp đã biết.
  - **Ngưỡng ≥70 → chuyển sang làn CUNG của Radar** (vẫn có giá trị: đó là tín hiệu đối thủ đang săn khách ở đâu), **không vào hàng đợi Pipeline**.
  - 50–69 → vào hàng đợi nhưng **bắt buộc cảnh báo** "có dấu hiệu nhà cung cấp" + hạ confidence.
  - Duy trì **danh sách đối thủ/nhà cung cấp** theo ngành, cập nhật được bởi người dùng (đây là dữ liệu độc quyền, tạo switching cost).
  - Huấn luyện trên **dữ liệu VN**: cụm "ib em", "inbox", "ạ", "bên mình", "nhận làm", "giá tốt", "cam kết", "số lượng có hạn".

### #4. Luật nơi đăng là dữ liệu, không phải lời khuyên

- **Điều học:** Kite đọc rules của subreddit trước khi soạn và **đề nghị bỏ qua thread** nếu trả lời của vendor không hợp. Đây là thứ khiến việc tham gia hội thoại "không bị ban" — và là thứ các tool khác bỏ qua.
- **Tầng:** `[PIP]` (giới hạn an toàn) + `[RAD]` (hiển thị).
- **Thay đổi cụ thể:**
  - Mỗi cơ hội có `channel_rules`: `link_allowed` (yes/no) · `vendor_reply` (yes/no/only-if-asked) · `must_disclose` (yes/no) · `min_account_age` · ghi chú luật.
  - Hàng đợi Pipeline **không gợi ý kênh** nếu `vendor_reply = no`; thay bằng gợi ý kênh khác hoặc "chỉ theo dõi".
  - Với VN: xây bộ luật cho **group FB công khai, diễn đàn ngành, Zalo OA/cộng đồng** — đây là tài sản riêng, không copy được.

### #5. "Im lặng nhưng không mất dữ liệu"

- **Điều học:** Syften: AI quyết định cái gì **được thông báo**, nhưng bài bị từ chối **vẫn nằm trong archive/API**, kèm **verdict + lý do từ chối + NSFW**. Đây là cách họ vừa giảm nhiễu vừa không mất niềm tin.
- **Tầng:** `[RAD]` + `[PLT]`.
- **Thay đổi cụ thể:**
  - Mọi item bị loại lưu với `rejected_reason` (một trong ~8 mã cố định: ngoài chủ đề · nhà cung cấp · trùng lặp · quá cũ · ngôn ngữ · spam/bot · thiếu danh tính · do người dùng ẩn) + `rejected_at`.
  - Digest/hàng đợi **chỉ chứa item đã qua**; nhưng có màn "Đã bỏ qua hôm nay: N" mở ra xem được, và **một nút "tôi muốn xem lại loại này"** để hiệu chỉnh ngưỡng.
  - Cho người dùng **sửa ngưỡng bằng ví dụ** ("bài này đáng lẽ phải báo") — đó là tín hiệu huấn luyện rẻ nhất.

### #6. Đơn vị giá: volume + "việc đã làm", **không phải seat** — và công bố bảng chi phí đơn vị

- **Điều học:** 4/6 sản phẩm công bố giá đều **không bán theo ghế** (Octolens, Brand24: seat không giới hạn; Syften, F5Bot: không có khái niệm seat); Kite nói thẳng "I don't cap the number of people". Chỉ Awario bán seat — và đó là điểm yếu khi bán team. Brand24 in **cost/1.000 mention** để dạy người mua.
- **Tầng:** `[PLT]` (gói giá) + trang giá.
- **Thay đổi cụ thể:**
  - **Seat không giới hạn** ở cả $79/$199/$399; chặn bằng **số workspace/khách** (agency) và **số watchlist**.
  - Metric của RIGHTLY: **số người/tổ chức được chấm đủ điều kiện mỗi tháng** (Lens) + **số hành động đã gửi** (Pipeline). **Không** lấy mention làm metric.
  - Công bố bảng **"chi phí cho 1 người đủ điều kiện"** và **"chi phí cho 1 hành động"** giảm dần theo gói — y như Brand24 làm với mention. Điều này biện minh $399 mà không phải so mention.

### #7. Bán báo cáo một lần như sản phẩm dẫn vào

- **Điều học:** Brand24 bán **Insights24 $3.000–5.000** (một lần) như "cửa vào" trước khi mua subscription. Brandwatch định vị cả sản phẩm là *nghiên cứu* để giữ giá cao. Disrupt Radar bán báo cáo one-pager.
- **Tầng:** `[RAD]`.
- **Thay đổi cụ thể:**
  - Radar giai đoạn 1–2 nên có **"Báo cáo giả thuyết" bán lẻ bằng VND** (ví dụ 990k–2.490k/báo cáo, có nguồn + kết luận + hành động đề xuất), không chỉ là tính năng miễn phí.
  - Báo cáo phải kết thúc bằng **"3 việc nên làm tuần này"** — đó là cầu nối tự nhiên sang Lens/Pipeline.

### #8. Định giá theo "việc" (persona) chứ theo tính năng — và nói rõ mình **không** phù hợp với ai

- **Điều học:** Brand24 chia 5 gói theo *chân dung mua* (solo/team/pro/business/enterprise) và ghi thẳng "not the right fit if budget under $200/month". Octolens chia theo *nguồn* (social → media → intelligence). Syften chia theo *độ sâu cộng đồng*.
- **Tầng:** `[PLT]` (đóng gói) + nội dung trang giá.
- **Thay đổi cụ thể:**
  - Ba tầng giữ tên theo *việc* (Radar = "biết", Lens = "hiểu ai", Pipeline = "ra khách") — đã đúng; chỉ cần **một câu cho mỗi tầng nói rõ nó KHÔNG làm gì**.
  - Trang giá có khối **"RIGHTLY không phù hợp nếu…"** (cần báo cáo PR truyền thông · cần nghe toàn cầu · cần tự động đăng hàng loạt · ngân sách < X).

### #9. Lọc nhiễu bằng **trần theo từng đơn vị** + cảnh báo bất thường

- **Điều học:** F5Bot đặt **trần alert cho từng keyword** (10/30/100/500 mỗi ngày) để một keyword sôi không đốt hết hạn mức; cộng trần tài khoản + độ trễ điều chỉnh được. Brand24 có **Storm alerts** phát hiện mention tăng vọt.
- **Tầng:** `[PIP]` (giới hạn an toàn) + `[PLT]` (chi phí).
- **Thay đổi cụ thể:**
  - Trần **theo watchlist / theo kênh / theo ngày** (không chỉ trần tổng), cộng **trần thread** đã có.
  - **Cảnh báo bất thường**: nếu một chủ đề tăng >3× so với trung bình 7 ngày → thông báo "có thể là khủng hoảng hoặc spam/bot", kèm mẫu bài để người dùng xác nhận.
  - Khi chạm trần: **hiển thị rõ đã bỏ bao nhiêu** + cho phép nâng trần bằng credit (giống spend cap của Octolens).

### #10. MCP/API + "playbook" là kênh phân phối mới của 2026

- **Điều học:** Octolens đưa **MCP + API + webhook vào mọi gói** và bán **Agent Skills** (playbook công khai). Syften có MCP. Brand24 có MCP mọi gói + API $99. F5Bot có API từ Platinum. Đây là cách các tool nhỏ chen vào workflow của agent thay vì đấu dashboard.
- **Tầng:** `[PLT]` (API) + `[RAD]` (playbook).
- **Thay đổi cụ thể:**
  - Xuất **3 playbook chính thức** dạng markdown công khai (như Octolens `/skills`): "Digest 5 cơ hội mỗi sáng", "Chống khủng hoảng 1 giờ", "Tìm người đang tìm sản phẩm của bạn". Mỗi playbook nêu rõ **"không tự gửi"**.
  - API đọc công khai ngay từ gói thấp (không để dành enterprise như Brand24) — vì API là *phễu* chứ không phải *tính năng cao cấp*.

### #11. Học từ chính **lỗi** của họ: đừng để trang giá phụ thuộc JS, đừng bắt demo

- **Điều học:** Mention (giá render JS, chỉ còn "Company Plan" + demo), Determ (trang giá trả rỗng khi fetch), Talkwalker/Brandwatch (không công bố giá) — hậu quả: **không AI nào trích dẫn được giá của họ**, và không thể self-serve. Trong khi đó Brand24 xuất `pricing.md` máy đọc được, Octolens có pricing calculator.
- **Tầng:** `[PLT]` (kênh bán).
- **Thay đổi cụ thể:**
  - Xuất **`/pricing.md`** chính thức + **JSON** cho agent, có `last_verified`.
  - Trang giá phải **đọc được khi tắt JS** (server-render hoặc tĩnh), giá bằng VND, có bảng so sánh 3 tầng.
  - Không đặt giá sau demo cho phân khúc SMB.

### #12. Outcome → vòng học: làm **một** vòng kín đơn giản trước, đừng làm "AI tự học"

- **Điều học:** Không ai có vòng học thật. Kite gần nhất: theo dõi phản hồi sau khi đăng, ghi điều học được vào knowledge base, "tells you what worked". Nhưng **không chấm lại điểm phán đoán**. Nghĩa là RIGHTLY không cần "AI tự tiến hoá" để hơn họ — chỉ cần **một vòng kín có thể kiểm toán**.
- **Tầng:** `[PIP]` (chính) + `[LEN]` (nhận trọng số mới).
- **Thay đổi cụ thể:**
  - Ghi 4 trạng thái outcome: `đã gửi` → `có phản hồi` → `có cuộc hẹn` → `có cơ hội/deal` (đủ 4 nấc, không cần CRM).
  - Mỗi 2 tuần, tính **tỉ lệ phản hồi theo nhóm lý do** (ví dụ "vì họ đang so sánh đối thủ" vs "vì họ hỏi giá") → điều chỉnh **trọng số tiêu chí**, hiển thị cho người dùng *cái gì đã đổi* (minh bạch, không hộp đen).
  - **Không** tự đổi ngưỡng gửi; chỉ đổi thứ tự ưu tiên trong hàng đợi.

---

## 5. Điều chưa kiểm chứng

| # | Điều | Vì sao chưa kiểm chứng | Cách kiểm sau |
|---|---|---|---|
| 1 | **Giá của Mention** | Trang giá render JS; chỉ còn một "Company Plan"; ô số rỗng khi đọc; mọi CTA là demo | Đặt demo, hoặc đọc trang giá trong trình duyệt; đối chiếu G2/Capterra **có ghi ngày** |
| 2 | **Giá của Determ** | `determ.com/pricing/`, `determ.com/`, `determ.com/hr/cijene/` đều trả nội dung rỗng (client-side render); không có `.md` | Mở bằng trình duyệt; đoạn trích tìm kiếm có nhắc €99/€299 nhưng **tôi không đọc trực tiếp được nên không dùng** |
| 2b | **Định vị "nguồn châu Âu" + unlimited user của Determ** | Trang chính thức không đọc được; thông tin lấy từ nguồn thứ cấp | Mở trang bằng trình duyệt, đọc trang "data/coverage" |
| 3 | **Giá của Talkwalker (Lumen)** | `/pricing` tồn tại nhưng nội dung render động; site chỉ mời "Request a demo" | Đặt demo; hỏi trực tiếp |
| 4 | **Giá của Brandwatch** | `/plans/` chỉ có "standard to enterprise" + "Request your Brandwatch demo" | Đặt demo; đối chiếu review có ngày |
| 5 | **Giá monthly của Octolens** | Trang mặc định Annually; toggle Monthly có nhưng tôi chỉ đọc được mức billed annually | Bấm toggle Monthly |
| 5b | **Thứ tự giá monthly/annual của Awario** | Trang dùng toggle Yearly/Monthly; tôi suy ra $49/$149/$399 là mức **billed monthly** từ con số "Save up to 40%" ($29×12 so với $49×12 ≈ 41%) | Bấm toggle Monthly để xác nhận từng gói |
| 6 | **Octolens có confidence/expiry không** | Không thấy công bố trên marketing/docs công khai; có thể có trong app | Đăng ký trial 7 ngày, xem payload API thật |
| 7 | **Kite có thang điểm/confidence không** | Trang công khai mô tả *quyết định + lý do*, không mô tả score | Đọc docs.kite.ai; dùng free tier |
| 8 | **Kite có thật sự ghi outcome để cải thiện điểm không** | Trang nói "records what it learned" và "tells you what worked", nhưng không nói cơ chế | Dùng thử, kiểm chứng bằng thay đổi hành vi qua thời gian |
| 9 | **Mức phủ nguồn Việt Nam của cả nhóm** | Không sản phẩm nào công bố danh sách nguồn VN; không có trang "our data" cho VN | Test cùng 10 từ khoá tiếng Việt trên trial của Awario/Brand24/Syften, đếm kết quả trùng |
| 10 | **Khả năng xử lý tiếng Việt** (không dấu, teencode, châm biếm, đại từ) | Không nhà cung cấp nào công bố benchmark tiếng Việt | Tự xây bộ test 50 câu tiếng Việt, chấm thủ công |
| 11 | **Có ai bán theo cuộc hẹn/deal chưa** | Kết luận "không" dựa trên 10 sản phẩm này; có thể có tool ngách (outbound/lead-gen) bán theo cuộc hẹn | Khảo sát thêm nhóm lead-gen/outbound (Clay, Apollo, Unify, Trigify…) ở báo cáo khác |
| 12 | **Số liệu quy mô của Talkwalker/Determ** (số nguồn, số ngôn ngữ) | Chỉ thấy qua trang thứ ba, không đọc được từ trang chính thức trong phạm vi này | Đọc trang "data coverage" chính thức |
| 13 | **Chất lượng G2/Capterra có ngày** cho cả nhóm | Chưa truy cập trong lượt này | Bổ sung nếu cần trích dẫn rating |

**Nguyên tắc đã áp dụng:** chỗ nào không đọc được từ trang chính thức thì **không nêu số** — kể cả khi số đó xuất hiện trong kết quả tìm kiếm. Ví dụ: không dùng €99/€299 của Determ, không dùng "$800–1.000/tháng" của Brandwatch (chỉ là ước lượng bên thứ ba, dù chính Brand24 có nhắc), không dùng giá Syften $19,95/$39,95/$99,95 từ một trang listing (trang chính thức ghi $29,95/$49,95/$119,95 — **trang listing đã cũ**).

---

## 6. Nguồn

Tất cả truy cập **29/11/2026** (Asia/Saigon), trừ khi ghi khác.

**Octolens**
- https://octolens.com/pricing — bảng gói, add-on keyword/mention, seat không giới hạn, spend cap
- https://octolens.com/product — phủ nguồn, "Signal, not noise", relevance/intent/sentiment/language, API/MCP/webhook, Attio
- https://octolens.com/skills/top-posts-to-reply-to-today — playbook đầy đủ "Top 5 posts to reply to today" (tiêu chí reply-worthiness, loại trừ nhân viên đối thủ, tiết lộ quan hệ, "nothing is posted")
- https://octolens.com/skills — danh mục Agent Skills (churn signals, copy in customer language, Linear issues, find leads)
- https://octolens.com/docs/learn/faqs — trial Scale theo từng trường hợp, Flex keywords

**Kite**
- https://kite.ai/pricing — Free $0 / Growth $100 (credit) / Business custom; FAQ về credit và không giới hạn người
- https://kite.ai/use-cases/find-buyer-conversations (ghi "Updated Nov 24, 2026") — cách tìm thread, loại trừ cụm nhà cung cấp, đọc thread + luật subreddit, karma, đăng Reddit sau duyệt, X chỉ draft, ghi knowledge base
- https://kite.ai/use-cases/brand-reputation-monitoring — watch brand/news/reviews, tối đa 10 site, báo Slack + đề xuất việc làm
- https://kite.ai/use-cases/custom-alerts — watch theo lịch, "judges each one against what you asked for"

**Syften**
- https://syften.com/ — trang chủ + bảng giá (Entry $29,95 / Standard $49,95 / PRO $119,95; add-on X +$40, YouTube +$20); testimonial về lọc nhiễu
- https://syften.com/documentation — cú pháp lọc, **AI Filtering** (verdict + rejection reason + NSFW + archive/API), giới hạn kỹ thuật từng cộng đồng, `lang:` (có `vi`)
- https://syften.com/social-listening-for-startups — định vị "focused alerts rather than social publishing"

**F5Bot**
- https://f5bot.com/ — định vị, 3 nền tảng, 430.000 alert/ngày, từ 2017, tóm tắt gói
- https://f5bot.com/tiers — bảng đầy đủ: keyword, trần alert/keyword/ngày, trần alert tài khoản, độ trễ, lịch sử, AI filtering (kèm $10 token), API ở Platinum, Diamond từ $500

**Brand24**
- https://brand24.com/pricing.md — **bản chính thức máy đọc được**, `last_verified: 2026-06-10`; đủ 5 gói, add-on, cost/1.000 mention, worked examples, mục "không phù hợp với ai", so sánh Mention/Brandwatch/Talkwalker/Awario
- https://brand24.com/prices/ — trang giá hiển thị (đối chiếu khớp)

**Awario**
- https://awario.com/pricing/ — 3 gói, giá monthly/annual, topic/mention/seat, hành vi khi vượt hạn mức lưu trữ

**Mention**
- https://mention.com/en/pricing/ — còn một "Company Plan", giá render JS, CTA demo
- https://mention.com/en/publish/ (menu "Engage") — ngữ cảnh publishing bị khai tử (FAQ trong trang pricing giải thích deprecate)

**Determ**
- https://determ.com/ và https://determ.com/pricing/ — truy cập được HTTP 200 nhưng **nội dung rỗng** (client-side render) → không dùng số

**Talkwalker (Lumen by Talkwalker)**
- https://www.talkwalker.com/ — xác nhận rebrand "Talkwalker is now Lumen by Talkwalker", sáp nhập với Hootsuite, CTA "Request a custom demo"
- https://www.talkwalker.com/pricing — trang tồn tại, nội dung không đọc được

**Brandwatch**
- https://www.brandwatch.com/plans/ — "standard to enterprise plans", "Request your Brandwatch demo", không có giá

**Nguồn thứ cấp đã tham khảo nhưng KHÔNG dùng làm bằng chứng giá** (ghi lại để minh bạch): các trang listing/so sánh như positioniseverything, toolradar, slateindex, authoritytech, pricingsaas — một số trang ghi giá Syften $19,95/$39,95/$99,95 (đã cũ so với trang chính thức) và giá Determ €99/€299 (không đọc được từ nguồn chính). Quy tắc của báo cáo: **giá chỉ lấy từ trang chính thức**.
