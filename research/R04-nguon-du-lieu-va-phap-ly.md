# Nguồn dữ liệu và nhà cung cấp — khảo sát cho lớp nền tảng RIGHTLY

**Ngày khảo sát:** 29/11/2026 · **Người thực hiện:** data-supply · **Trạng thái:** bằng chứng sơ cấp, có đánh dấu chỗ chưa kiểm chứng

Mục tiêu: trả lời *"lấy tín hiệu ở đâu, giá thật bao nhiêu, được phép làm gì, và mất nguồn thì sao"* — để lớp nền tảng (`../prd/04-nen-tang.md`, `../kien-truc/01-nen-tang.md`) không phải sửa lại lần hai khi gặp hoá đơn thật hoặc thư luật sư.

**Quy ước bằng chứng.** Giá và điều khoản dưới đây **chỉ lấy từ trang chính thức** của nhà cung cấp, đọc ngày 29/11/2026. Chỗ nào trang giá chặn truy cập (Cloudflare/JS-only) hoặc không công bố giá, ghi rõ **"chưa kiểm chứng"** và **không suy đoán con số**. Với điều khoản pháp lý, trích nguyên văn.

**Phát hiện quan trọng nhất của cả báo cáo:** giá thật để lấy 1.000 bình luận Facebook qua Apify ở gói Starter là **$2,00** — gấp **2–8 lần** giả định `$0,25–1,00/1.000` đang dùng trong `../kien-truc/01-nen-tang.md` §7.2. Con số này làm thay đổi kết luận kinh tế của gói $79. Chi tiết ở §3.

---

## 1. Bảng tổng quan

### 1.1. Nguồn phát hiện sản phẩm / market

| Nguồn | Dữ liệu gì | Giá (chính thức) | Điều khoản — điểm chốt | Rủi ro |
|---|---|---|---|---|
| **Product Hunt API** | Launch, upvote, bình luận, thứ hạng ngày | **Miễn phí** (OAuth2, GraphQL) | ⚠️ Nguyên văn: *"The Product Hunt API must not be used for commercial purposes."* | **Cao** — RIGHTLY là SaaS thương mại ⇒ **đang vi phạm nếu dùng nguyên trạng** |
| Product Hunt (đường Apify) | Nội dung PH qua actor dùng token của bạn | Từ **$1,16/1.000 bài**; bình luận **$0,35–0,50/1.000** | Không thay đổi điều khoản của PH. Actor chỉ là ống dẫn | **Cao** — vá được kỹ thuật, **không vá được pháp lý** |
| **Trendshift** | Repo GitHub đang lên, xếp hạng theo momentum, topics | **$9/tháng** (API + MCP) | ⚠️ Nguyên văn khi đăng ký: *"no re-distribution of the data"* | **Thấp–TB** — rẻ, nhưng cấm phân phối lại; nhà cung cấp nhỏ |
| **GitHub API** | Sao, fork, issue, repo, thảo luận | **Miễn phí**: 60 req/giờ (không token), 5.000 req/giờ (có PAT) | Điều khoản API công khai; không cấm thương mại | **Thấp** — nguồn xanh bền nhất trong nhóm này |
| **Wellfound** | Tin tuyển dụng startup, thông tin công ty | Không có API dữ liệu. Sản phẩm tuyển dụng: đăng tin **$0**; Job Ads **từ $200/quảng cáo**; Reach **$135–199/ghế/tháng** | Không bán dữ liệu; không có API đọc hàng loạt | **Cao cho mục đích dữ liệu** — *không phải nguồn dữ liệu*, chỉ là đối thủ tham khảo |

### 1.2. Dữ liệu công ty / tín hiệu B2B

| Nguồn | Dữ liệu gì | Giá (chính thức) | Điều khoản — điểm chốt | Phủ VN |
|---|---|---|---|---|
| **TheirStack** | 278M tin tuyển dụng (+472k/ngày), 54M bản ghi technographic, buying intent | 1.500 credit = **$19/tháng**; **$12,67/1.000 credit**; 1 credit = 1 công ty tìm thấy/enrich | Credit cuộn 12 tháng; xuất qua S3/GCS/Snowflake; không phí theo bản ghi | **Chưa kiểm chứng** — cần thử truy vấn VN |
| **Coresignal** | Job posting, social post, employee/company record | Từ **$49/tháng**; Growth **$1.000/tháng** = 150.000 credit ⇒ **$0,007/credit**; 1 job posting = 1 credit | Gói tháng credit hết hạn theo chu kỳ; Search API/DSL | **Chưa kiểm chứng** |
| **PredictLeads** | Tin tuyển dụng, tin tức, đổi công nghệ, hồ sơ công ty | Credit **$0,04** → **$0,0025** (bậc $10.000+); **1 credit = tới 1.000 kết quả** | Top-up từ $10, credit sống 12 tháng | **Chưa kiểm chứng** — rẻ bất thường, phải kiểm chất lượng |
| **Dealroom** | Startup, vòng gọi vốn, nhà đầu tư | Premium **€250/ghế/tháng** (10 ghế = €30.000/năm); Premium Plus **€325/ghế/tháng**; Enterprise thoả thuận | 10.000 export credit/ghế; có MCP | **Chưa kiểm chứng** — giá quá cao cho SME VN |
| **Apollo** | Liên hệ, email, điện thoại, công ty | Free · Basic **$49** · Professional **$99** · Custom | Credit theo chu kỳ, **không cuộn** | **Cao nhưng vô dụng cho RIGHTLY** — xem §2.2 |
| **ZoomInfo** | Liên hệ, intent, công ty | **Chưa kiểm chứng** (trang giá chặn) | — | — |
| **Crunchbase** | Công ty, vòng gọi vốn, nhà đầu tư | **Chưa kiểm chứng** (Cloudflare 403) | — | — |
| **Harmonic** | 70M công ty, 250k nhà đầu tư, funding | **Chưa kiểm chứng** ("Get pricing", không công bố) | — | — |
| **Specter** | Tín hiệu tuyển dụng/funding | **Chưa kiểm chứng** (trang 404) | — | — |
| **Ocean.io** | Lookalike company | **Chưa kiểm chứng** (Cloudflare 403) | — | — |

### 1.3. Provider thu thập

| Provider | Mô hình | Giá (chính thức) | Điểm chốt | Rủi ro |
|---|---|---|---|---|
| **Apify** | Chợ actor + nền tảng chạy | Free $0 · Starter **$19/tháng** · Scale **$199** · Business **$999**; CU **$0,20/0,20/0,16/0,13**; residential proxy **$8/GB** (→$7); unblocker **$1,5/1.000 req**; **dataset 1.000 reads = $0,0004** | Actor Output là *Customer Data* của bạn (§5.8), **nhưng** bạn *"solely responsible for the legality… and use"*, và **bồi thường** nếu lấy từ nguồn không được phép (§11.1) | **Cao** — provider duy nhất, và **không** che chắn pháp lý |
| **Bright Data** | Proxy + Unblocker + Scraper API + Datasets | Unblocker **từ $1/1.000 req**; SERP **$1/1.000**; Browser API **từ $5/GB**; Scraper API **từ $0,75/1.000 rec**; Datasets **từ $250/100k rec**; Residential **$2,5/GB** (giảm 50%, gốc $5) | Thắng *Meta v. Bright Data* (toà bác yêu cầu của Meta với dữ liệu công khai không đăng nhập) | **TB** — mạnh về pháp lý nhưng đắt hơn Apify |
| **Oxylabs** | Proxy + Web Scraper API | Starter **$15** · Basic **$100** · Flexible **$500**/tháng; Enterprise từ **$2.500**; `/Scrape` **từ $0,50/1.000 kết quả**; `/Search` **$1/1.000**; Residential **$5/GB** (→$1); Web Unblocker **$7,2/GB** (→$3) | Tương tự Bright Data | **TB** |
| **ScrapingBee** | API render HTML | $19/75k credit · $49/250k · **$99/1M** · $249/3M; 1 credit/req, JS render = **5 credit**, proxy premium = **10–25 credit** | Trả tiền theo *request*, không theo kết quả ⇒ **tự viết parser** | **TB** — rẻ ($0,49/1.000 trang JS) nhưng công việc dồn về RIGHTLY |
| **Firecrawl** | Crawl → markdown cho LLM | Free 1.000 credit · Hobby **$16**/5k · Standard **$83**/100k; **$5/1.000 trang** thêm | ⚠️ §5.d.1: *"Use the Services for any commercial purposes except as expressly authorized by Firecrawl"* | **TB** — cần đọc lại ToS trước khi dùng thương mại |
| **Crawlee** | Thư viện mã nguồn mở | **$0** (Apache-2.0) | Bạn tự chịu proxy, chống chặn, và **toàn bộ** rủi ro pháp lý | **Thấp về giá, cao về công** |

### 1.4. Nền tảng nội dung & pháp lý

| Nguồn | Dữ liệu | Giá (chính thức) | Điều khoản — nguyên văn | Tầng |
|---|---|---|---|---|
| **Facebook — bình luận** (Apify `apify/facebook-comments-scraper`) | Bình luận, trả lời, like, tác giả | **$2,50/1.000** (Free) · **$2,00** (Starter) · $1,70 (Scale) · **$1,40** (Business) · $0,90/$0,40 (PLATINUM/DIAMOND) | Actor trang: *"Yes, as long as the data is public"*; **bắt buộc residential proxy** | 🟠 |
| **Facebook — bài viết** (Apify `apify/facebook-posts-scraper`) | Bài, reaction, bình luận | **$5,00/1.000** (Free) · **$4,00** (Starter) · $2,50 · $2,00; **cộng $2/1.000 bài nếu lọc ngày** | Như trên | 🟠 |
| **TikTok — bình luận** (Apify `clockworks/tiktok-comments-scraper`) | Bình luận, like, trả lời | **$1,25/1.000** (Free) · **$1,00** (Starter) · $0,75 · **$0,50** (Business) · $0,30 | Trang có FAQ ghi $5/1.000 — **mâu thuẫn nội bộ**, xem §6 | 🟠 |
| **TikTok — bình luận** (Apify `apidojo/tiktok-comments-scraper`) | Bình luận | **$0,30/1.000** | Rẻ hơn 3–6 lần actor trên | 🟠 |
| **YouTube** | Video, bình luận, kênh | **Miễn phí** trong hạn mức: 10.000 unit/ngày; `commentThreads.list` = **1 unit**; `search.list` = **100 unit** | Nguyên văn: *"API Clients may store all other types of Authorized Data … for no longer than **30 calendar days**. After 30 calendar days, the API Client must either delete or refresh the stored data."* | 🟢 |
| **X (Twitter)** | Bài, user, trend, webhook | Pay-per-use: **Post: Read $0,005/resource** ⇒ **$5,00/1.000 bài**; User Read $0,010; Owned reads $0,001; **trần 3M post reads/tháng** | Giá "subject to change" | 🟢/🟠 |
| **Reddit** | Bài, bình luận, subreddit | **Không công bố giá** cho thương mại | Nguyên văn §2.1: license *"non-exclusive, non-transferable, non-sublicensable, and **revocable**"*; §3.2 cấm *"use User Content to train a machine learning or AI model without the express permission of rightsholders"* | 🔴/đóng |
| **LinkedIn** | Hồ sơ, bài, việc làm | Không có API nội dung công khai; chỉ chương trình đối tác | — | 🔴 |
| **Voz** | Bài, bình luận | — (không có API) | `robots.txt`: **`Content-Signal: search=yes,ai-train=no,use=reference`**; chặn GPTBot/ClaudeBot/CCBot/meta-externalagent…; `Disallow: /search/`, `/t/*/latest`, `/u/` | 🟠 (giới hạn) |
| **Tinhte** | Bài, bình luận | — | `robots.txt` cho phép crawl thường, chặn `/account/`, `/members/`, `/media/`; **chặn ClaudeBot và Bytespider** | 🟠 |
| **muasamcong** | Gói thầu, kế hoạch lựa chọn nhà thầu | **Miễn phí** (dữ liệu công bố) | Không có `robots.txt`; **không có API công bố**; nhiều chức năng cần đăng nhập, nhưng thông báo mời thầu là công khai | 🟢 |
| **TopCV** | Tin tuyển dụng | **Miễn phí** (công khai) | `robots.txt` cho phép toàn bộ trừ `/xem-cv/`, `/private/`, `/cv-ung-vien/` ⇒ **cấm rõ ràng việc lấy CV** | 🟠 (tin đăng) |
| **ITviec** | Tin tuyển dụng | **Miễn phí** | `robots.txt`: *"Allow all bots to crawl the entire site except one page"* — chỉ chặn `/subscriptions/new` | 🟠 (rất mở) |
| **VietnamWorks** | Tin tuyển dụng | **Miễn phí** | `robots.txt` chặn `/my-profile`, `/ho-so/`, luồng ứng tuyển; **cho phép** trang việc làm | 🟠 |
| **Zalo OA** | Kênh thông báo 1-1 | Miễn phí trong hạn mức OA | Không phải nguồn nội dung công khai | 🟢 (chỉ notifier/capture) |

---

## 2. Phân tích từng nhóm

### 2.1. Phát hiện sản phẩm / market — nhóm "xanh" nhưng có một cái bẫy

#### Product Hunt API — **cái bẫy lớn nhất trong nhóm này**

`../kien-truc/01-nen-tang.md` xếp PH là nguồn 🟢. **Điều đó đúng về kỹ thuật và sai về giấy phép.**

Trang tài liệu API chính thức ghi nguyên văn:

> "The Product Hunt API must not be used for commercial purposes. If you would like to use it for your business, please contact us at hello@producthunt.com."

Nghĩa là: API miễn phí, nhưng **nghiêm cấm dùng cho mục đích thương mại**. RIGHTLY bán gói $79/tháng và dùng PH làm đầu vào cho một sản phẩm trả tiền ⇒ **rơi thẳng vào điều cấm**. Không phải "vùng xám" — đây là câu phủ định rõ ràng.

Đi kèm: *"We reserve the right to rate-limit any application if we feel you are not following fair-use."* — không có hạn mức công bố, chỉ có quyền cắt tuỳ ý.

**Đường vòng qua Apify không giải quyết được gì.** Có actor (`wbeaman86/product-hunt-api-scraper`) lấy dữ liệu PH qua chính GraphQL API với giá từ $1,16/1.000 bài và bình luận $0,35–0,50/1.000. Nhưng actor đó vẫn gọi API của PH bằng token của bạn, dưới điều khoản của PH. Đổi ống dẫn không đổi chủ thể bị ràng buộc. Đây là bài học chung: **một provider không thể cấp cho bạn quyền mà nền tảng nguồn không cấp.**

**Việc phải làm:** xin thoả thuận thương mại bằng email (miễn phí để hỏi, đắt để bỏ qua), **hoặc** thay bằng Trendshift + GitHub + chính blog/changelog của sản phẩm (nguồn 🟢 thực sự), **hoặc** chỉ dùng PH cho mục đích nội bộ không bán.

#### Trendshift — rẻ, đúng nhu cầu, nhưng một câu điều khoản

$9/tháng cho API + MCP, theo dõi 300K+ repo, xếp hạng theo momentum ngày/tuần/tháng/năm, có topic và "live mentions". Đây là thứ gần nhất với "phát hiện sản phẩm đang lên" mà giá gần bằng 0.

Nhưng điều khoản đăng ký ghi nguyên văn: **"no re-distribution of the data"**. Với RIGHTLY, "phân phối lại" phải được định nghĩa hẹp: **hiển thị thẻ tín hiệu có trích dẫn + liên kết về Trendshift là hợp lý; xuất bảng xếp hạng thô hoặc bán lại feed là không.** Cần luật sư chốt ranh giới này (`PLT-025`).

Rủi ro còn lại: đây là dự án của **một người** ("created by Julian Li"). $9/tháng thì mất cũng không sao về tiền, nhưng **phải có đường dự phòng**, vì một repo cá nhân có thể ngừng cập nhật bất cứ lúc nào.

#### GitHub — nguồn xanh bền nhất, nhưng thiếu đúng thứ RIGHTLY cần

Miễn phí, ổn định, điều khoản rộng rãi. Hạn mức đọc được: **60 req/giờ không token, 5.000 req/giờ có PAT**. Với 5.000 req/giờ, RIGHTLY theo dõi được vài nghìn repo mỗi ngày mà chi phí $0.

Vấn đề: **"trending" không phải một API**. Trong tài liệu REST đã đọc, không có endpoint trả về danh sách trending (xem §6 #11 — cần kiểm tài liệu GraphQL để chắc chắn); thực tế phải tự tính từ sao/commit (đắt về công) hoặc đọc HTML trang trending (giòn). Đây chính là lý do Trendshift tồn tại và bán được $9/tháng — nó bán *phép tính*, không bán *dữ liệu*. RIGHTLY nên học đúng điều đó: **phần giá trị nằm ở phép tính, không ở dữ liệu thô**, nên đừng trả tiền cho dữ liệu thô.

#### Wellfound — không phải nguồn dữ liệu

Trang giá cho thấy đây là **sản phẩm tuyển dụng**: đăng tin miễn phí, Job Ads từ $200/quảng cáo, Reach (sourcing bằng AI) $135–199/ghế/tháng, Autopilot $500/tháng/vị trí + 10% khi tuyển được. Không có API đọc dữ liệu, không bán dataset.

⇒ Trong sơ đồ nguồn của RIGHTLY, Wellfound **không nên là adapter**. Nếu cần tín hiệu "startup đang tuyển", lấy từ **TheirStack/Coresignal** (có API thật) chứ không từ Wellfound.

### 2.2. Dữ liệu công ty / B2B — phần lớn là sai công cụ cho RIGHTLY

Đây là nhóm dễ tiêu tiền nhất và mang lại ít giá trị nhất, vì ba lý do.

**(a) Chúng bán "liên hệ", RIGHTLY cấm "liên hệ".** Apollo (Basic $49, Professional $99) và ZoomInfo bán email/điện thoại để outbound. Nhưng `LEN-007` của RIGHTLY ghi rõ: *"Không tìm thêm email, số điện thoại cá nhân."* Mua Apollo rồi không được dùng đúng thứ nó bán là lỗ kép: mất tiền **và** tạo ra dữ liệu PII không được phép lưu. Apollo còn có điều khoản credit **không cuộn** theo chu kỳ — trả tiền cho tháng không dùng là mất trắng.

**(b) Độ phủ Việt Nam là câu hỏi chưa ai trả lời.** Không nhà cung cấp nào trong nhóm này công bố số liệu độ phủ theo quốc gia trên trang giá. Với một thị trường mà RIGHTLY nhắm tới là SME Việt, khả năng cao các dataset này dày ở Mỹ/EU và **mỏng ở VN**. Đây là **"không kiểm chứng"**, và là lý do phải chạy thử trước khi ký.

**(c) Cái thực sự khớp thì lại rẻ.** Hai cái khớp nhất với nhu cầu `PLT-010` (sự kiện kích hoạt: tin tuyển dụng, gọi vốn) là **TheirStack** và **Coresignal**:

- **TheirStack**: 1.500 credit = $19/tháng, $12,67/1.000 credit, 1 credit = 1 công ty tìm thấy. Dataset job 278M bản ghi, +472k/ngày. Credit cuộn 12 tháng. Đây là mức giá **rẻ hơn một bữa trưa** cho toàn bộ nhu cầu tín hiệu tuyển dụng của giai đoạn beta — nếu độ phủ VN đủ.
- **Coresignal**: từ $49/tháng, và ở bậc Growth ($1.000/tháng) thì $0,007/credit; 1 job posting = 1 credit. Ở bậc thấp, đơn giá cao hơn nhiều lần — nhớ điều này khi ước tính (`PLT-026`).
- **PredictLeads**: $0,04/credit giảm còn $0,0025, và **1 credit = tới 1.000 kết quả**. Rẻ đến mức đáng ngờ; phải kiểm chất lượng và độ phủ trước khi tin.
- **Dealroom** (€250/ghế/tháng) đắt gấp ~15 lần TheirStack cho cùng loại tín hiệu. Với biên lợi nhuận gói $79, **không thể** biện minh.

**Khuyến nghị:** dùng **TheirStack** làm nguồn tuyển dụng/B2B chính (rẻ, có API, credit cuộn), **không** mua Apollo/ZoomInfo/Dealroom. Crunchbase/Harmonic/Specter/Ocean.io: để ngoài phạm vi cho tới khi có nhu cầu cụ thể và có giá kiểm chứng.

### 2.3. Provider thu thập — Apify rẻ, nhưng hợp đồng đẩy rủi ro về phía bạn

#### Giá Apify: đọc đúng bảng, đừng đọc con số marketing

Trang giá chính thức cho thấy cấu trúc hai lớp mà rất dễ đọc sai:

| Gói | Phí/tháng | CU | Proxy residential | Unblocker | **Tier chợ** |
|---|---|---|---|---|---|
| Free | $0 | $0,20 | $8/GB | $1,5/1.000 req | — (không giảm giá) |
| Starter | **$19** | $0,20 | $8/GB | $1,5/1.000 req | **Bronze** |
| Scale | **$199** | $0,16 | $7,5/GB | $1,25/1.000 | **Silver** |
| Business | **$999** | $0,13 | $7/GB | $1,00/1.000 | **Gold** |

Điểm then chốt: **giá actor thay đổi theo tier của gói bạn mua.** Cùng một actor, cùng 1.000 bình luận: gói Free trả $2,50, gói Starter trả $2,00, gói Business trả $1,40. Chênh **1,8 lần**. Nếu `cost_event` không ghi lại *tier tại thời điểm chạy*, mọi báo cáo biên lợi nhuận sau này sẽ sai (`PLT-026`).

Con số trên trang actor ("Pricing from $1,40/1.000 comments") là **giá tốt nhất (tier Gold)**, không phải giá bạn trả. Đây là cái bẫy đọc hiểu phổ biến nhất — và cũng là cái bẫy đã tạo ra giả định $0,25–1,00 trong `../kien-truc/01-nen-tang.md` §7.2.

#### Apify tính phí **đọc lại** dữ liệu — nhưng rất rẻ, và đó không phải chi phí ẩn thật

Bảng giá ghi rõ (gói Starter):

| Loại | Đơn giá |
|---|---|
| Dataset — lưu trữ theo giờ | $1,00 / 1.000 GB-giờ |
| Dataset — **1.000 lượt đọc** | **$0,0004** |
| Dataset — 1.000 lượt ghi | $0,005 |
| Key-value store — 1.000 đọc | $0,005 |
| Request queue — 1.000 đọc | $0,004 |
| Truyền dữ liệu ra ngoài | $0,20/GB |

Đúng là Apify **có** tính tiền đọc lại — điểm này khác Bright Data/Oxylabs/ScrapingBee (tính theo request, không theo lần đọc) và khác TheirStack/Coresignal (tính theo credit). Nhưng đơn giá nhỏ đến mức chỉ thành vấn đề **nếu kiến trúc đọc lại nhiều lần**. Ví dụ cụ thể: giữ 1 triệu bản ghi (~1,5 GB) trong 30 ngày rồi đọc lại toàn bộ **mỗi ngày** = 30 triệu lượt đọc ≈ **$12/tháng** — đắt hơn tiền lưu trữ (~$1,08/tháng) hơn 10 lần. Kết luận thiết kế: **Apify là trạm trung chuyển, không phải kho**. Ghi một lần, xuất một lần, đọc từ Postgres của mình (`PLT-032`).

#### Điều khoản Apify: bạn giữ dữ liệu, Apify giữ… quyền im lặng

Trích nguyên văn từ Điều khoản chung chính thức:

> §5.8 — "To the extent permitted under applicable laws, you retain all right, title, and interest in and to your Customer Data. … **You are solely responsible for the legality, accuracy, quality, appropriateness, and use of all Customer Data.**"

> §11.1 — "**Should you use the Services or Actors to extract Customer Data from unauthorized sources, you shall be responsible for compensating any damages incurred by and/or any claims of the affected third parties.**"

> §6.2 — "You must use the Services to process only the Customer Data that you are authorized to access and that is in compliance with all applicable laws and regulations."

Dịch sang tiếng người: **Apify không bán cho bạn sự che chắn pháp lý.** Bạn giữ bản quyền trên output, nhưng bạn gánh toàn bộ trách nhiệm về tính hợp pháp của nguồn, và bạn **bồi thường** cho Apify nếu có bên thứ ba kiện. Điều này nói thẳng ra một điều mà đội sản phẩm cần nghe: **cổng pháp lý (`PLT-025`) không thể thoái thác bằng câu "provider cho phép".**

Về AI training, Apify tách bạch rất rõ: §5.10 nói về **AI Services của Apify** ("Your inputs and the resulting outputs are not used to train any foundation model"), và Actor Terms §4.3 nói *"Any Actor Outputs retrieved by you and processed through the Platform are considered Customer Data."* Nghĩa là: **Apify không cấm bạn dùng output để train, và không dùng output của bạn để train model của họ** — nhưng Apify cũng **không** cấp cho bạn quyền vượt qua điều khoản của nền tảng nguồn. Quyền dùng để train tiếp tục do **Facebook/Voz/Reddit** quyết định, không do Apify.

#### Một chi tiết vận hành dễ bỏ qua: quyền của actor

Actor Terms §4.4 cho biết actor chạy ở hai mức: `limited permissions` (chỉ kho riêng) hoặc **`full permissions`** (truy cập **toàn bộ** dữ liệu và tài nguyên trong account của bạn). Với Community Actor, §4.2 và §9.4 nói rõ: **người viết actor có thể truy cập input/output của bạn**.

Hệ quả trực tiếp cho `../kien-truc/01-nen-tang.md` §5.7, chỗ yêu cầu "actor dự phòng ≥ 2 với nguồn xám": hai actor dự phòng **phải** là actor `limited permissions` hoặc do Apify maintain. Một actor full-permission của người lạ đặt cạnh dữ liệu tenant là lỗ hổng, không phải phương án dự phòng (`PLT-029`).

#### Bright Data / Oxylabs / ScrapingBee / Firecrawl — khi nào đáng trả nhiều hơn

- **Bright Data**: mạnh nhất về *tiền lệ pháp lý* (toà bác yêu cầu của Meta; Meta sau đó rút đơn — xem §2.4). Giá: Unblocker từ $1/1.000 request, Scraper API từ $0,75/1.000 record, Datasets từ $250/100k record, residential $2,5/GB. Đắt hơn Apify nhưng **cùng một bài học**: họ bán *năng lực kỹ thuật*, không bán *quyền pháp lý*. Bright Data cũng tự nói họ tuân thủ GDPR và gửi thông báo cho chủ thể dữ liệu — một mức kỷ luật mà RIGHTLY nên học, không nên mua.
- **Oxylabs**: `/Scrape` từ $0,50/1.000 kết quả — rẻ nhất trong nhóm nếu mua theo kết quả. Residential $5/GB (giảm còn $1/GB ở 2,5K+ GB). Đáng cân nhắc làm **provider dự phòng** cho Apify, vì cùng mô hình "trả theo kết quả" nên adapter ít phải sửa.
- **ScrapingBee**: $99/1 triệu credit; một request JS render = 5 credit ⇒ **~$0,49/1.000 trang render**. Rất rẻ, nhưng trả tiền theo *request*, không theo *kết quả*: **bạn phải tự viết parser và tự chịu khi Facebook đổi DOM**. Với RIGHTLY giai đoạn beta, công đó đắt hơn tiền.
- **Firecrawl**: $5/1.000 trang, tốt cho crawl tài liệu/blog, **không** cho mạng xã hội. Có điều khoản đáng chú ý §5.d.1 (*"Use the Services for any commercial purposes except as expressly authorized by Firecrawl"*) và danh sách cấm dùng cho mục đích điều tra con người / chấm điểm tín dụng / kiểm tra lý lịch (5.d.12–5.d.17). RIGHTLY không làm những việc đó, nhưng **phải đọc lại ToS này trước khi dùng thương mại**.
- **Crawlee**: miễn phí, Apache-2.0, là thư viện — không phải dịch vụ. Dùng Crawlee nghĩa là RIGHTLY tự xây toàn bộ lớp chống chặn và tự gánh toàn bộ rủi ro. Đúng với triết lý "nhàm chán, ít thành phần", **sai** với quyết định D1 (một provider cho mọi nguồn nhiều bước). Giữ Crawlee cho nguồn 🟢 tự viết adapter (muasamcong, RSS), không cho Facebook.

### 2.4. Giấy phép & tranh chấp — phần quyết định tuổi thọ sản phẩm

#### Reddit: đã đóng cửa, và đây là bài học đắt nhất trong toàn bộ báo cáo

Sự kiện đã xảy ra, không phải giả thuyết:

- **13/11/2026**: Reddit tắt RSS feeds.
- **31/10/2026**: ngừng nhận đơn xin truy cập API mới.
- **12/01/2027**: bắt đầu chặn ứng dụng/bot chưa đăng ký.
- **3/2027**: đóng hoàn toàn truy cập API công khai.

Lý do Reddit công bố: RSS đã trở thành *"common surface for large-scale scraping and automated abuse"*.

**GummySearch — trường hợp chuẩn mực về cái chết vì phụ thuộc nền tảng.** Trang chính thức của họ ghi:

> "GummySearch relies on Reddit's API to generate its real-time audience insights. While GummySearch has been working with Reddit to obtain a commercial license for compliant access to Reddit's Data API, we were not able to reach an agreement that aligns with Reddit's Data API Usage policies. As a result, GummySearch must become a non-commercial product by the end of November or shut down."

Quy mô: **~135.000 người dùng** (bài phân tích độc lập nêu "135,000+ users", doanh thu **$35k MRR**). Sản phẩm tốt, tăng trưởng thật, minh bạch — vẫn chết. Nguyên nhân duy nhất: **một** phụ thuộc, **một** thay đổi chính sách. Lộ trình đóng: 30/11/2025 ngừng bán mới → 01/12/2025–30/11/2026 chỉ phục vụ khách đã trả tiền → đóng.

Với RIGHTLY, đây không phải câu chuyện để kể trong pitch. Đây là **thông số thiết kế**: nếu một nguồn chiếm >60% tín hiệu, sản phẩm đang sống nhờ phép lịch sự của người khác.

#### Voz: tín hiệu `ai-train=no` là ràng buộc kỹ thuật, không phải lời khuyên

`robots.txt` của Voz (do Cloudflare quản lý) đặt:

```
Content-Signal: search=yes,ai-train=no,use=reference
```

kèm tuyên bố:

> "ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF RIGHTS UNDER ARTICLE 4 OF THE EUROPEAN UNION DIRECTIVE 2019/790 ON COPYRIGHT AND RELATED RIGHTS IN THE DIGITAL SINGLE MARKET."

Dịch nghĩa ba tín hiệu: **`search=yes`** (được lập chỉ mục, trả link + trích ngắn), **`ai-train=no`** (cấm đưa vào để train/fine-tune), **`use=reference`** (chỉ tham chiếu, không nuốt toàn văn).

Voz còn chặn thẳng một danh sách dài crawler AI: `GPTBot`, `ClaudeBot`, `anthropic-ai`, `CCBot`, `Bytespider`, `Google-Extended`, `meta-externalagent`, `cohere-ai`, `MistralAI-Training`… Và chặn `/search/`, `/t/*/latest`, `/u/`, `/p/` — tức **không được crawl trang tìm kiếm, trang mới nhất, trang người dùng**.

Hệ quả cho RIGHTLY: dữ liệu Voz chỉ được dùng ở tầng **🟠 "trích dẫn để tham chiếu"**, không được đưa vào vòng học. Điều này khớp với thiết kế `PLT-020` (xoá thô 30 ngày, `quote` ≤ 300 ký tự) — nhưng bổ sung một ràng buộc mà kiến trúc chưa có: **cờ `ai_training_allowed` theo từng nguồn** (`PLT-030`).

#### Meta v. Bright Data: tiền lệ có thật, nhưng đừng đọc quá xa

Toà án đã **bác** yêu cầu của Meta với Bright Data, với lập luận rằng Bright Data chỉ thu thập dữ liệu từ **tài khoản công khai, khi không đăng nhập**, nên điều khoản của Meta không áp dụng. Meta sau đó **rút đơn** và từ bỏ quyền kháng cáo.

Đây là tiền lệ tốt cho tầng 🟠 — và nó **xác nhận đúng ranh giới mà RIGHTLY đã vạch**: chỉ nội dung công khai nhìn được khi **không đăng nhập**. Nhưng phải đọc cho đúng:

- Tiền lệ này nói về **CFAA/điều khoản dịch vụ**, không nói về **luật bảo vệ dữ liệu cá nhân**. Ảnh hưởng ở Mỹ không tự động chuyển sang VN.
- Nó **không** cho phép dùng nội dung để train — đó là chuyện bản quyền, khác chuyện truy cập.
- Nó là phán quyết sơ thẩm ở một toà, và Meta rút đơn chứ không thua chung thẩm về nguyên tắc.

Giá trị thực tế: đây là **căn cứ để tự tin triển khai tầng 🟠**, không phải **giấy phép**. Vẫn phải qua `PLT-025`.

#### YouTube: chính sách 30 ngày là ràng buộc kiến trúc, không phải thủ tục

Trích nguyên văn Chính sách Nhà phát triển:

> "API Clients may store all other types of Authorized Data not identified in section (III.E.4.b) for as long as is necessary for the purposes of the specific consent granted by an active user and for **no longer than 30 calendar days**. After 30 calendar days, the API Client must either **delete or refresh** the stored data."

> "API Clients may temporarily store limited amounts of Non-Authorized Data for as long as is necessary for the purposes of the API Client but **not longer than 30 calendar days**."

> "…all such deletions should happen as soon as possible and **must take place within 30 calendar days** of that revocation."

Đây **trùng khớp** với quyết định `PLT-020` (thô từ nguồn Xám tự xoá sau 30 ngày). Nhưng có một điều chỉnh quan trọng: `PLT-020` đang gắn mốc 30 ngày cho **nguồn Xám**, trong khi YouTube — nguồn **Xanh** — lại là nơi **bắt buộc** phải xoá *hoặc refresh* sau 30 ngày. Nghĩa là **chính sách lưu trữ không thể suy ra từ màu của nguồn**; phải là thuộc tính riêng của từng nguồn (`PLT-030`).

#### X API: giá đã rõ, và nó đắt hơn tưởng tượng

Pay-per-use, đọc chính thức:

- **Post: Read — $0,005/resource** ⇒ **$5,00 cho 1.000 bài**
- User: Read — $0,010; Following/Followers — $0,010
- Owned Reads (dữ liệu của chính bạn) — $0,001 ⇒ $1/1.000
- **Trần 3 triệu post reads mỗi chu kỳ tháng** trên gói pay-per-usage, vượt thì phải lên Enterprise
- Ghi bài: $0,015/request ($0,200 nếu có URL)

$5/1.000 bài là **cùng bậc giá với Facebook** ($2,00) và **gấp 5 lần TikTok** ($1,00). Với RIGHTLY, X chỉ nên dùng cho **theo dõi hẹp** (watchlist đối thủ, `RAD-027`), không dùng để quét chủ đề rộng.

#### LinkedIn: không có đường

Không có API nội dung công khai; chỉ các chương trình đối tác (Marketing API, Job Posting API…). Thu thập hồ sơ LinkedIn là vùng 🔴 điển hình: nội dung sau đăng nhập, điều khoản cấm, và đã có tranh chấp pháp lý kéo dài (*hiQ v. LinkedIn*). Chi tiết phán quyết **chưa kiểm chứng trong lần khảo sát này** — nhưng không cần kiểm, vì kết luận vận hành đã rõ: **không đưa vào sơ đồ nguồn.**

#### Việt Nam: Luật Bảo vệ dữ liệu cá nhân 2025 đã có hiệu lực

- **Luật số 91/2025/QH15**, thông qua 26/6/2025, **hiệu lực 01/01/2026**.
- **Nghị định 356/2025/NĐ-CP** ngày 31/12/2025, thay thế **Nghị định 13/2023/NĐ-CP**.
- Chế tài được báo chí nhà nước nêu: hành vi **mua bán dữ liệu cá nhân** có thể bị phạt **tới 10 lần khoản thu lợi bất chính và 5% tổng doanh thu**.
- Nguyên tắc đáng chú ý: **im lặng không được coi là đồng ý** — phải tách bạch từng mục đích xử lý, không dùng một điều khoản đồng ý chung.

Với RIGHTLY, ba hệ quả trực tiếp:

1. **PII mask trước khi ghi** (`../kien-truc/01-nen-tang.md` §6.0) không còn là "tốt nên làm" — là điều kiện để không vi phạm.
2. **Chuyển dữ liệu ra nước ngoài** (Apify ở Séc/EU, LLM ở nước ngoài) cần được đánh giá thành một mục riêng của cổng pháp lý, không gộp vào "dùng provider nước ngoài".
3. **Cơ sở pháp lý cho tầng 🟠** phải viết ra được bằng tiếng Việt, cho cơ quan quản lý VN đọc — tiền lệ *Meta v. Bright Data* không thay thế được tài liệu này.

---

## 3. Chi phí đơn vị ước tính

### 3.1. Giả định (ghi rõ, để đo lại ở Cổng 0)

| Giả định | Giá trị | Cơ sở |
|---|---|---|
| Gói Apify dùng cho beta | **Starter $19/tháng** (tier **Bronze**) | Gói rẻ nhất có residential proxy + discount chợ |
| 1 "bình luận" | = 1 record trong dataset của actor | Định nghĩa của Apify: event `comment` |
| Giá FB comment | **$2,00/1.000** (Bronze) | Bảng giá nhúng trong trang actor, đọc 29/11/2026 |
| Giá TikTok comment | **$0,75–1,00/1.000** | `clockworks` Bronze $1,00; `apidojo` $0,30 |
| Proxy residential | **Chưa xác định có tính thêm hay không** | Trang actor: *"Residential proxies are included with the Starter plan or higher."* Câu này **không** nói rõ là miễn phí hay chỉ là "được dùng" |
| Chi phí LLM labeling | $0,15–0,30/ngày (pass 1) | Kế thừa `../kien-truc/01-nen-tang.md` §7.2, chưa đo lại |
| Doanh thu gói Solo $79 | ≈ **$2,63/ngày** | $79 ÷ 30 |

> **Cảnh báo về dòng proxy.** Đây là biến chưa kiểm chứng duy nhất có thể làm con số dưới đây tăng. Nếu proxy tính thêm ở $8/GB, và một lượt lấy 1.000 bình luận FB tiêu tốn 50–200 MB (giả định, **chưa đo**), thì cộng thêm **$0,40–1,60**. Vì vậy mọi con số dưới đây trình bày dạng **khoảng**, với sàn là giá actor đã kiểm chứng.

### 3.2. Chi phí lấy 1.000 bình luận — bảng quyết định

| Nền tảng | Đường lấy | Đơn giá đã kiểm chứng | + Phụ phí | **Khoảng thực tế/1.000** | Ghi chú |
|---|---|---|---|---|---|
| **Facebook** | Apify `apify/facebook-comments-scraper`, Starter | **$2,00** | actor-start $0,001/run; date-filter $0,001/post (nếu lọc ngày); dataset read $0,0004 | **$2,00 – $3,60** | Sàn = giá actor; trần = nếu proxy tính thêm |
| **Facebook** | Cùng actor, gói Business $999 | **$1,40** | như trên | **$1,40 – $3,00** | Cần ~700k bình luận/tháng mới hoàn phí $999 |
| **Facebook — bài viết** | Apify `facebook-posts-scraper`, Starter | **$4,00/1.000 bài** | +$2/1.000 nếu lọc ngày | **$4,00 – $6,00** | Đắt gấp đôi bình luận |
| **TikTok** | Apify `clockworks/tiktok-comments-scraper`, Starter | **$1,00** | — | **$1,00 – $2,00** | |
| **TikTok** | Apify `apidojo/tiktok-comments-scraper` | **$0,30** | — | **$0,30 – $1,00** | Rẻ nhất; cần kiểm độ ổn định |
| **TikTok** | Cùng actor, gói Business | **$0,50** | — | $0,50 | Sàn lý thuyết |
| **YouTube** | API chính thức | **$0** trong hạn mức | 10 lượt `commentThreads.list` = **10 unit** trên 10.000 unit/ngày | **≈ $0** | Chi phí thật nằm ở *khám phá*, không ở bình luận |
| **YouTube — khám phá** | `search.list` | 100 unit/lượt ⇒ **tối đa 100 lượt/ngày** | — | **$0 nhưng chặn cứng** | Đây là nút cổ chai thật |
| **X** | API chính thức pay-per-use | **$5,00** | — | **$5,00** | Trần 3M post reads/tháng |
| **Reddit** | — | **Không công bố** | — | **Không xác định** | Đang đóng dần; không dùng |

### 3.3. Ý nghĩa với gói $79 — con số quyết định biên lợi nhuận

Gói Solo $79/tháng ≈ **$2,63 doanh thu/ngày**.

- Một lượt lấy **1.000 bình luận Facebook** ở gói Starter = **$2,00** = **76% doanh thu một ngày** của một khách.
- Nếu khách đó chạy **mỗi ngày** ⇒ $60/tháng tiền dữ liệu = **76% doanh thu** ⇒ sản phẩm lỗ.
- Ngân sách dữ liệu hợp lý cho gói $79 (giữ ~30% doanh thu cho dữ liệu) = **$23,70/tháng** ⇒ **≈ 11.850 bình luận Facebook/tháng**, tức **~395/ngày**, cho **mỗi** khách.

Đối chiếu với trần trong kiến trúc (`../kien-truc/01-nen-tang.md` §7.4): ở N=1 workspace, ngân sách grey/ngày = $0,67–0,71, và ở đơn giá **$0,002/bình luận** thì mua được **~340–355 bình luận/ngày**. Kiến trúc đang giả định con số này là 2.700 (ở $0,25/1.000) hoặc 670 (ở $1,00/1.000). **Thực tế là ~350.** Nghĩa là:

> **Ở giai đoạn N=1–2, giả định "5.000 node grey/ngày" trong §7.2 không thể đạt được với ngân sách $1,00/workspace/ngày.** Con số khả thi là **~350 node/ngày/workspace**. Đây không phải tinh chỉnh tham số — là thay đổi kỳ vọng độ phủ của bản beta, và phải nói trước với người dùng bằng banner/"tiến trình ước lệ" (`RAD-031`) chứ không để họ phát hiện.

### 3.4. Chi phí ẩn — bảng đầy đủ

| Khoản | Ai tính phí | Đơn giá đã kiểm chứng | Ước tính cho RIGHTLY | Có phải chi phí ẩn thật? |
|---|---|---|---|---|
| **Đọc lại dữ liệu** | Apify | dataset **$0,0004/1.000 reads** | 1M bản ghi đọc lại hằng ngày = **~$12/tháng** | **Có** — nếu poll dataset thay vì xuất một lần |
| **Lưu trữ** (Apify dataset) | Apify | $1,00/1.000 GB-giờ | 1,5 GB giữ 30 ngày ≈ **$1,08** | Không đáng kể ở Apify; đáng kể nếu giữ lâu |
| **Lưu trữ** (của mình) | Tự chịu | ~$150/tháng hạ tầng cố định | Đã nằm trong §7.2 | Không |
| **Truyền dữ liệu ra** | Apify | $0,20/GB | 1,5 GB ≈ **$0,30** | Không |
| **Refresh / quét lại** | Apify | = **giá đầy đủ mỗi lần chạy lại** | `PLT-004` quét lại 24/72 giờ ⇒ chi phí **×2–3** trên cùng thread | **Có, và lớn nhất** — đã gộp hệ số 1,2 trong §7.4, **có thể quá thấp** |
| **Embedding** | LLM provider | Chưa đo | "nhỏ" theo §7.2 | Không |
| **LLM labeling** | LLM provider | $0,15–0,30/ngày | pass 1 + pass 2 | Không mới, nhưng **là khoản lớn nhất sau dữ liệu** |
| **Proxy** | Apify | $8/GB (Starter) | **Chưa rõ có tính thêm** | **Có thể** — biến chưa kiểm chứng |
| **Concurrent runs** | Apify | $5/run (add-on) | Chỉ khi cần chạy song song | Không, nếu xếp hàng |
| **Actor RAM** | Apify | $1/GB | 0,5–1 GB/run | Không |

**Trả lời trực tiếp câu hỏi "nhà cung cấp nào tính phí đọc lại dữ liệu":** trong các provider đã kiểm chứng, **Apify là cái duy nhất** tính phí theo *lượt đọc* (dataset, key-value store, request queue). Bright Data, Oxylabs, ScrapingBee tính theo *request*; Firecrawl theo *trang*; TheirStack/Coresignal/PredictLeads theo *credit*. Về mặt kế toán, Apify là **kho có đồng hồ chạy**, số khác là **máy bán lẻ theo lần bấm**. RIGHTLY phải đối xử với Apify như kho tạm.

---

## 4. Bảng rủi ro phụ thuộc nền tảng

Xác suất = đánh giá của người khảo sát dựa trên bằng chứng đã đọc, **không phải số liệu đo**. Thang: **Đã xảy ra** / **Rất cao** / **Cao** / **TB** / **Thấp**.

| # | Nguồn | Xác suất bị cắt / hỏng | Bằng chứng | Tác động nếu mất | Phương án dự phòng |
|---|---|---|---|---|---|
| 1 | **Reddit** | **Đã xảy ra** | RSS tắt 13/11/2026; API đóng 3/2027; GummySearch (~135k user) đã chết | Thấp cho RIGHTLY (beachhead không phải Reddit) | **Tắt adapter Reddit trong worker**; không xây mới. Ghi vào `license_note` |
| 2 | **Facebook** | **Rất cao** | Phụ thuộc actor bên thứ ba; Meta chặn liên tục; ToS cấm scrape dù thắng kiện ở Mỹ | **Sống còn** — nguồn cầu chính | 2 actor `limited permissions` khác nhà phát triển; tầng 🟢 own-channel (`PLT-007`) + capture (`PLT-011`) |
| 3 | **Product Hunt** | **Đã xảy ra (về pháp lý)** | *"must not be used for commercial purposes"* | TB — mất một nguồn phát hiện | Xin thoả thuận thương mại; thay bằng Trendshift + GitHub + blog sản phẩm |
| 4 | **LinkedIn** | **Rất cao** | Không có API công khai; tiền lệ hiQ thua | Thấp nếu không dùng | **Không dùng** |
| 5 | **TikTok** | **Cao** | ByteDance chặn mạnh; actor phụ thuộc reverse-engineer | TB — nguồn 🟠 phụ | 2 actor ($1,00 và $0,30); ưu tiên YouTube |
| 6 | **X** | **Cao** | Giá "subject to change"; trần 3M post/tháng; lịch sử tăng giá nhiều lần | TB | Chỉ watchlist hẹp; không quét chủ đề rộng |
| 7 | **Voz** | **Cao** | `ai-train=no`, `use=reference`; Cloudflare chặn crawler AI; chặn `/search/` | TB — nguồn nỗi đau tiếng Việt | Chỉ trích dẫn ngắn + link; không dùng cho vòng học; chuyển sang Tinhte + group FB |
| 8 | **Trendshift** | **TB** | Dự án một người; cấm phân phối lại | Thấp — thay được | Tự tính momentum từ GitHub API (đắt công nhưng $0) |
| 9 | **Tinhte** | **TB** | Chặn ClaudeBot/Bytespider nhưng cho bot thường | Thấp | RSS + HTML công khai |
| 10 | **YouTube** | **Thấp** (cắt) / **TB** (hạn mức) | API chính thức ổn định; nhưng `search.list` = 100 unit ⇒ 100 lượt/ngày; chính sách xoá 30 ngày | TB | Không dùng `search.list` để khám phá; dùng kênh/playlist + nguồn ngoài |
| 11 | **muasamcong** | **Thấp** | Hệ thống nhà nước, dữ liệu công bố | Thấp về pháp lý, TB về kỹ thuật (đổi format) | Crawler đơn giản; kiểm tra hàng ngày |
| 12 | **TopCV / ITviec / VietnamWorks** | **TB** | `robots.txt` cho phép, nhưng không có API; có thể đổi | TB | 3 nguồn thay nhau; hoặc mua TheirStack (có API) |
| 13 | **Apify (provider)** | **TB** | Một provider duy nhất; có thể tăng giá, khoá account, bỏ actor | **Cao** — mọi nguồn 🟠 đi qua đây | Adapter sau interface (`RAD-007`) đã đúng; thêm **Oxylabs** làm provider 2 (cùng mô hình "trả theo kết quả", ít phải sửa adapter) |

**Đọc bảng này thế nào.** Hai dòng đáng lo nhất không phải dòng đỏ nhất mà là dòng **#2 (Facebook)** và **#13 (Apify)**: chúng là hai điểm mà một sự cố đơn lẻ làm sập phần lớn giá trị sản phẩm. Dòng #1 (Reddit) đã xảy ra nhưng RIGHTLY **không** phụ thuộc — đó là bằng chứng quyết định beachhead không dựa vào Reddit là đúng.

**Đường sống độc lập** (kiến trúc §5.7 đã sửa đúng): **own-channel + capture + YouTube API + muasamcong**. Khảo sát này xác nhận bốn nguồn đó đều **không** thuộc nhóm rủi ro "rất cao" — và bổ sung một cảnh báo: **muasamcong không có API công bố**, nên "đường sống độc lập" vẫn cần một crawler tự viết (Crawlee) chứ không thể chỉ dùng provider.

---

## 5. Bài học cho RIGHTLY

Mỗi bài học gắn thẻ và nêu yêu cầu kiểm chứng được. ID đề xuất theo quy ước `../ROADMAP.md` (ID mới ở **cuối dải**): `PLT-026`+, `RAD-050`+, `LEN-020`+.

### 5.1. Lớp nền tảng — `[PLT]`

**[PLT-026] — `cost_event` phải ghi *tier* tại thời điểm chạy, không chỉ đơn giá.**
Cùng một actor, giá chênh 1,8 lần giữa gói Free ($2,50/1.000) và Business ($1,40/1.000). Nếu chỉ lưu `unit_price` mà không lưu `plan_tier`, mọi báo cáo biên lợi nhuận sau khi nâng gói sẽ sai mà không ai biết vì sao.
*Kiểm chứng được:* bảng `cost_event` có cột `plan_tier` + test: chạy cùng query ở 2 tier giả lập, `unit_price` phải khác nhau.

**[PLT-027] — Ước tính trước khi chạy phải dùng đơn giá thật, không dùng hằng số trong tài liệu.**
`../kien-truc/01-nen-tang.md` §5.6 yêu cầu `ước tính = số seed × costPerResult × hệ số bung cây`. Yêu cầu thêm: `costPerResult` **đọc từ bảng giá đã đăng ký theo nguồn + tier**, có test đối chiếu với hoá đơn thật tháng trước. Không hard-code $0,25/1.000 — đó là con số **thấp hơn thực tế 8 lần** với Facebook.

**[PLT-028] — Trần theo *số bản ghi*, không chỉ theo USD.**
Vì giá FB là *per-record*, trần USD không bảo vệ được khỏi một truy vấn duy nhất đốt hết ngân sách. Cần hai trần song song: `max_records_per_query` (ví dụ 300 với FB ở N nhỏ) **và** trần USD. Truy vấn vượt trần record bị **hạ seed**, không bị chặn (theo đúng tinh thần §5.6).

**[PLT-029] — Từ chối actor `full permissions`; actor dự phòng phải `limited permissions`.**
Apify Actor Terms §4.4: actor full-permission đọc được **toàn bộ** account. §4.2/§9.4: người viết Community Actor truy cập được input/output. "Actor dự phòng ≥ 2" (§5.7) chỉ an toàn nếu cả hai là actor do Apify maintain hoặc `limited permissions`. Thêm test CI đọc metadata actor và **fail** nếu gặp full-permission trong danh sách nguồn xám.

**[PLT-030] — `ai_training_allowed` là cột bắt buộc theo từng nguồn.**
Voz: `ai-train=no`. Reddit: cấm train nếu không có phép của chủ quyền. YouTube: chỉ 30 ngày. Đây là **thuộc tính của nguồn**, không suy ra được từ `source_tier` — một nguồn 🟢 vẫn có thể cấm train, một nguồn 🟠 có thể cho. Yêu cầu: `signal.ai_training_allowed boolean NOT NULL`, mặc định **false** khi chưa xác định; vòng học **lọc** theo cột này trước khi đưa vào tập huấn luyện. Vi phạm cột này là lỗi CI, không phải lỗi vận hành.

**[PLT-031] — Kiểm tra tín hiệu quyền của nguồn lúc onboarding.**
Thêm bước tự động khi đăng ký nguồn mới: đọc `robots.txt`, parse `Content-Signal` nếu có, ghi lại `license_note`. Voz và Tinhte đều đã dùng cơ chế này; bỏ qua là tự tạo rủi ro. Đây là **cùng một chỗ** với `PLT-025` (cổng pháp lý) nhưng là phần **tự động hoá được**.

**[PLT-032] — Apify là trạm trung chuyển, không phải kho.**
Đọc lại dataset tốn $0,0004/1.000 lượt đọc — nhỏ, nhưng poll hằng ngày biến nó thành $12/tháng cho 1M bản ghi (gấp >10 lần phí lưu trữ). Yêu cầu: một luồng duy nhất `run → stream → Postgres`, **không** có đường đọc lại dataset trong code sản phẩm; dataset bị xoá sau khi đồng bộ.

**[PLT-033] — Hạn mức theo nguồn là tài nguyên hạng nhất.**
Ba loại hạn mức khác nhau, phải mô hình hoá riêng: **quota** (YouTube 10.000 unit/ngày), **trần cứng** (X 3M post reads/tháng), **rate** (GitHub 5.000 req/giờ). Đừng gộp chung thành "rate limit": YouTube hết quota là **dừng hẳn trong ngày**, X vượt trần là **phải lên Enterprise**, GitHub hết rate là **chờ một giờ**. Ba cách xử lý khác nhau.

**[PLT-034] — Đo biến "proxy" ngay ở Cổng 0, trước khi hứa giá.**
Trang actor nói proxy residential "included with the Starter plan or higher" nhưng bảng giá bán residential $8/GB. Hai cách đọc, chênh nhau tới **80%** chi phí đơn vị. Yêu cầu: một lần chạy đo 1.000 bình luận FB, đọc hoá đơn chi tiết, chốt con số. **Đừng** đặt giá gói dựa trên giả định này.

### 5.2. Radar — `[RAD]`

**[RAD-050] — Đơn giá bình luận là tham số của *sản phẩm*, không phải của hạ tầng.**
$2,00/1.000 bình luận FB ở gói $79 nghĩa là **76% doanh thu một ngày cho một lượt lấy 1.000 bình luận**. Hệ quả: gói Solo phải có **hạn mức bình luận hiển thị rõ** (ví dụ 10.000/tháng), đúng như cách các công cụ SEO giới hạn "credit". Không được bán "không giới hạn".

**[RAD-051] — Product Hunt phải được xử lý như nguồn *chưa có phép*, không phải nguồn xanh.**
Cho tới khi có thoả thuận thương mại bằng văn bản, PH **không** được nằm trong pipeline thương mại. Thay bằng: Trendshift ($9) + GitHub API ($0) + blog/changelog sản phẩm (nguồn 🟢 thật). Ghi rõ trong `license_note`.

**[RAD-052] — Không dùng `search.list` của YouTube để khám phá chủ đề.**
100 unit/lượt ⇒ 100 lượt/ngày là hết sạch quota. Bình luận thì gần như miễn phí (1 unit/lượt). Thiết kế đúng: **khám phá ở nơi khác** (Trendshift, group FB, watchlist), **chỉ dùng YouTube để lấy bình luận của video đã biết**.

**[RAD-053] — Nguồn tuyển dụng VN là 🟠 *được phép*, không phải 🟢 *có API*.**
ITviec ("Allow all bots to crawl the entire site except one page"), TopCV, VietnamWorks đều cho crawl trang tin. Nhưng **không có API** ⇒ vẫn là nguồn Xám qua provider, và vẫn phải qua `PLT-025`. Đừng đánh dấu 🟢 chỉ vì `robots.txt` mở.

**[RAD-054] — muasamcong là nguồn Việt đáng đầu tư nhất, và là nguồn duy nhất cần crawler tự viết.**
Dữ liệu công bố, nhà nước, không phí, không có rào cản thương mại. Nhưng **không có API công bố** ⇒ phải tự viết adapter (Crawlee), không thể chỉ mua provider. Đây là nơi nên dồn công kỹ thuật, vì nó là "đường sống độc lập" thật.

### 5.3. Lens — `[LEN]`

**[LEN-020] — Vòng học bị chặn bởi *quyền*, không chỉ bởi *dữ liệu*.**
Ba tầng ràng buộc khác nhau, không được gộp: (i) **cấm train** — Voz `ai-train=no`, Reddit cấm nếu không có phép chủ quyền; (ii) **cấm dùng thương mại** — Product Hunt; (iii) **cấm phân phối lại** — Trendshift "no re-distribution". RIGHTLY có thể vẫn dùng cả ba để **hiển thị tín hiệu** trong khi **không** dùng để **cải thiện model**. Thiết kế phải tách hai đường: `inference_only` và `training_allowed`. Không tách ⇒ hoặc vi phạm, hoặc mất vòng học một cách không cần thiết.

**[LEN-021] — "Sống sót khi mất nguồn" phải là *cổng ra mắt*, không phải mục tiêu.**
GummySearch chết với 135.000 người dùng và $35k MRR — không phải vì sản phẩm dở, mà vì **một** phụ thuộc. Kiến trúc đã có test "tắt mọi nguồn grey, hàng đợi vẫn trả kết quả" (§5.7). Yêu cầu bổ sung: test đó phải chạy ở **cổng beta**, và phải chạy với **nguồn bị mất nhiều nhất** (Facebook), không chỉ tắt chung chung. Nếu hàng đợi trống sau khi tắt FB ⇒ chưa được ra mắt.

**[LEN-022] — Không mua dữ liệu liên hệ. Nó vừa sai luật, vừa vô dụng.**
Apollo ($49–99) và ZoomInfo bán email/điện thoại — đúng thứ `LEN-007` cấm tìm. Mua rồi thì phải xoá. Ghi thành quy tắc: **không có ngân sách cho dữ liệu liên hệ**; ngân sách B2B chỉ dành cho **tín hiệu** (tuyển dụng, gọi vốn, thầu — TheirStack, Coresignal, muasamcong).

---

## 6. Điều chưa kiểm chứng

Ghi rõ để không ai trích dẫn nhầm thành sự thật.

| # | Điều | Vì sao chưa kiểm chứng | Cách kiểm |
|---|---|---|---|
| 1 | **Chi phí proxy residential có tính thêm vào giá actor FB hay không** | Trang actor nói "included", bảng giá bán $8/GB — hai cách đọc | Chạy 1.000 bình luận, đọc hoá đơn chi tiết ở Cổng 0 |
| 2 | **Giá Crunchbase** | `crunchbase.com/pricing` trả Cloudflare 403 cả hai đường đã thử | Đăng ký dùng thử; hoặc bỏ nguồn này |
| 3 | **Giá ZoomInfo** | Trang giá không tải được | Liên hệ sales; hoặc bỏ |
| 4 | **Giá Harmonic** | Chỉ có "Get pricing", không công bố | Liên hệ sales |
| 5 | **Giá Specter** | Trang trả 404 — có thể đã đổi tên/ngừng | Kiểm lại; khả năng cao bỏ khỏi danh sách |
| 6 | **Giá Ocean.io** | Cloudflare 403 | Đăng ký dùng thử |
| 7 | **Độ phủ Việt Nam của mọi nhà cung cấp B2B** | Không nhà cung cấp nào công bố độ phủ theo quốc gia trên trang giá | Chạy truy vấn thử 20 công ty VN đã biết, đo tỉ lệ tìm thấy |
| 8 | **Giá Reddit cho mục đích thương mại** | Reddit **không công bố** bảng giá; chỉ có thoả thuận riêng | Không cần — RIGHTLY không dùng Reddit |
| 9 | **Điều khoản API của LinkedIn** | Chỉ có danh mục sản phẩm, không có điều khoản dữ liệu công khai | Không cần — không dùng |
| 10 | **muasamcong: có API chính thức / điều khoản sử dụng không** | Không có `robots.txt`, không có tài liệu API công bố; một số endpoint trả 404 | Đọc kỹ trang "Giới thiệu"/"Điều khoản"; hỏi trực tiếp đơn vị vận hành |
| 11 | **GitHub có endpoint chính thức cho `/trending` hay không** | Không tìm thấy endpoint trong tài liệu REST đã đọc | Kiểm tài liệu GraphQL; nếu không có thì tự tính từ API |
| 12 | **FAQ giá của actor TikTok mâu thuẫn bảng tier** | Trang `clockworks/tiktok-comments-scraper`: FAQ ghi "$5/1.000", bảng tier ghi $1,25 (Free)/$1,00 (Bronze) | Chạy 1.000 bình luận, đối chiếu hoá đơn |
| 13 | **Bảng giá hiển thị là giá tier nào** | Nhãn "Pricing from $X" trên trang actor khớp mức **Gold** (Business $999), không phải giá người dùng Starter trả | Xác nhận bằng hoá đơn thật |
| 14 | **Wellfound có API dữ liệu ẩn cho đối tác hay không** | Chỉ thấy trang giá sản phẩm tuyển dụng | Hỏi sales nếu thật sự cần |
| 15 | **RSS của các báo công nghệ VN (Genk, ICTNews, VnExpress…)** | Chưa kiểm từng nguồn trong lần khảo sát này | Kiểm `robots.txt` + tồn tại feed của từng báo |
| 16 | **Zalo OA có giữ nội dung/tác giả khi người dùng forward tin từ nhóm sang OA hay không** | Chưa thử; đây cũng là câu hỏi mở đã ghi trong kiến trúc §5.10 | Spike Cổng 0 với một OA thử |
| 17 | **Tỷ giá USD/VND dùng để quy đổi** | Không dùng tỷ giá trong báo cáo; mọi con số giữ nguyên USD | Chốt khi lập bảng giá bán |

**Nguyên tắc đã giữ:** không có con số giá nào trong báo cáo này là suy đoán. Chỗ không đọc được trang chính thức thì ghi "chưa kiểm chứng" — kể cả khi con số đó quan trọng (Crunchbase, ZoomInfo, Reddit).

---

## 7. Nguồn

Tất cả truy cập **29/11/2026**. Giá và điều khoản có thể đổi mà không báo trước — đây là lý do `cost_event` phải ghi giá tại thời điểm chạy (`PLT-026`).

### 7.1. Giá và điều khoản chính thức — Apify

- Apify — bảng giá nền tảng: <https://apify.com/pricing>
- Apify — `apify/facebook-comments-scraper` (giá tier nhúng trong trang): <https://apify.com/apify/facebook-comments-scraper>
- Apify — `apify/facebook-posts-scraper`: <https://apify.com/apify/facebook-posts-scraper>
- Apify — `clockworks/tiktok-comments-scraper`: <https://apify.com/clockworks/tiktok-comments-scraper>
- Apify — `wbeaman86/product-hunt-api-scraper`: <https://apify.com/wbeaman86/product-hunt-api-scraper>
- Apify — Điều khoản chung (nguyên văn §5.8, §5.10, §6.2, §11.1): <https://docs.apify.com/legal/general-terms-and-conditions>
- Apify — Điều khoản Actor (nguyên văn §3.2, §4.3, §4.4, §9.4): <https://docs.apify.com/legal/actor-terms-and-conditions>

### 7.2. Nguồn phát hiện sản phẩm

- Product Hunt — tài liệu API 2.0 (nguyên văn điều cấm thương mại): <https://api.producthunt.com/v2/docs>
- Trendshift — trang chủ + giá $9/tháng: <https://trendshift.io/pricing>
- GitHub — hạn mức REST API (60/giờ, 5.000/giờ): <https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api>
- Wellfound — giá sản phẩm tuyển dụng: <https://wellfound.com/recruit/pricing>

### 7.3. Dữ liệu công ty / B2B

- TheirStack — giá credit: <https://theirstack.com/en/pricing>
- Coresignal — bảng gói và $0,007/credit: <https://www.coresignal.com/pricing>
- PredictLeads — bậc credit $0,04→$0,0025: <https://predictleads.com/pricing>
- Dealroom — €250/€325 mỗi ghế: <https://dealroom.co/pricing/>
- Harmonic — chỉ "Get pricing": <https://harmonic.ai/pricing>
- Apollo — gói Free/Basic $49/Professional $99: <https://www.apollo.io/pricing>
- Crunchbase — **chặn truy cập (403)**: <https://www.crunchbase.com/pricing>
- Ocean.io — **chặn truy cập (403)**: <https://ocean.io/pricing>
- Specter — **404**: <https://specter.co/pricing>

### 7.4. Provider thu thập

- Bright Data — bảng giá: <https://brightdata.com/pricing>
- Oxylabs — bảng giá: <https://oxylabs.io/pricing>
- ScrapingBee — bảng giá credit: <https://www.scrapingbee.com/pricing/>
- Firecrawl — bảng giá + ToS §5.d: <https://www.firecrawl.dev/pricing>
- Crawlee — thư viện mã nguồn mở: <https://crawlee.dev/>

### 7.5. Giấy phép, tranh chấp, pháp lý

- Reddit — Data API Terms (nguyên văn §2.1, §3.2): <https://www.redditinc.com/policies/data-api-terms>
- Reddit tắt RSS 13/11/2026 và API 3/2027 — heise: <https://www.heise.de/en/news/Reddit-to-shut-down-RSS-feeds-and-public-API-11473400.html>
- Reddit — lộ trình đóng API (chặn bot từ 12/01/2027) — Medianama: <https://www.medianama.com/2026/10/223-reddit-rss-feeds-public-api-bots/>
- **GummySearch — thông báo đóng cửa chính thức**: <https://gummysearch.com/final-chapter/>
- GummySearch — trang "đã đóng" + lộ trình: <https://gummysearch.com/docs/gummysearch-is-now-closed-6533h>
- GummySearch — quy mô ~135.000 người dùng (phân tích độc lập): <https://www.linkedin.com/posts/malithmcr_the-35k-mrr-mistake-that-shut-down-gummysearch-activity-7393230207601750016-Ju4_>
- X API — giá pay-per-use ($0,005/post read): <https://docs.x.com/x-api/getting-started/pricing>
- YouTube — Chính sách Nhà phát triển (nguyên văn 30 ngày): <https://developers.google.com/youtube/terms/developer-policies>
- YouTube — bảng chi phí quota (`commentThreads.list` = 1, `search.list` = 100): <https://developers.google.com/youtube/v3/determine_quota_cost>
- LinkedIn — danh mục sản phẩm API: <https://developer.linkedin.com/product-catalog>
- *Meta v. Bright Data* — toà bác yêu cầu của Meta, Meta rút đơn — Bright Data: <https://brightdata.jp/blog/general/meta-dismisses-claim-against-bright-data>
- *Meta v. Bright Data* — phân tích độc lập: <https://venturebeat.com/ai/bright-data-beat-elon-musk-and-meta-in-court-now-its-100m-ai-platform-is-taking-on-big-tech>
- Luật Bảo vệ dữ liệu cá nhân 2025 + Nghị định 356/2025/NĐ-CP — hiệu lực 01/01/2026, thay Nghị định 13/2023: <https://khodulieu.sohoa.tuyenquang.gov.vn/congthongtin/media/47e15d7180b84ffd050f2b015576f543.pdf>
- Chế tài mua bán dữ liệu cá nhân (tới 10 lần thu lợi, 5% doanh thu) — Báo Đại biểu Nhân dân: <https://daibieunhandan.vn/print/10428260.html>

### 7.6. Nguồn Việt Nam — kiểm tra trực tiếp

- muasamcong (Hệ thống mạng đấu thầu quốc gia, Bộ Tài chính): <https://muasamcong.mpi.gov.vn/>
- Voz — `robots.txt` chứa `Content-Signal: search=yes,ai-train=no,use=reference`: <https://voz.vn/robots.txt>
- Tinhte — `robots.txt`: <https://tinhte.vn/robots.txt>
- TopCV — `robots.txt`: <https://www.topcv.vn/robots.txt>
- ITviec — `robots.txt`: <https://itviec.com/robots.txt>
- VietnamWorks — `robots.txt`: <https://www.vietnamworks.com/robots.txt>

### 7.7. Tài liệu nội bộ đã đối chiếu

- `../kien-truc/01-nen-tang.md` §5.6 (provider), §5.7 (rào chắn tầng Xám), §7.2–7.5 (mô hình chi phí)
- `../prd/04-nen-tang.md` — quyết định D1 (một provider)
- `../ROADMAP.md` — PLT-001…025, RAD-001…049, LEN-001…019 (dải ID để cấp tiếp)
