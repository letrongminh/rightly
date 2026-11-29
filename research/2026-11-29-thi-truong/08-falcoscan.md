# FalcoScan

> Nghiên cứu sản phẩm tham chiếu cho RIGHTLY · dữ liệu đọc trực tiếp ngày **30/11/2026**, mốc dữ liệu trên site là **29/11/2026**.
> Mọi con số dưới đây lấy từ trang công khai của FalcoScan. Chỗ nào không đọc được hoặc không có bằng chứng đều ghi rõ **chưa kiểm chứng**.

---

## 1. Xác nhận & nguồn

### 1.1 Trạng thái truy cập

| Kênh | Kết quả | Ghi chú |
|---|---|---|
| `https://falcoscan.com` | ✅ 200, đọc đầy đủ | Next.js, có SSR — `web_fetch` đọc được text |
| `/pricing` | ✅ 200 | Bảng giá đầy đủ, cả gói maker |
| `/browse/legal`, `/browse/writing` | ✅ 200 | Trang thị trường, có phán đoán bằng câu |
| `/tools/harvey-law` | ✅ 200 | Trang sản phẩm, có "band" + brief |
| `/methodology` | ✅ 200 | Công thức công khai, changelog, limitations |
| `/about`, `/our-data`, `/press`, `/careers` | ✅ 200 | Định vị, nguồn dữ liệu, đội |
| `/ai-graveyard`, `/moats`, `/atlas`, `/market-terminal`, `/reports`, `/partners`, `/data-access`, `/sponsorship-policy`, `/terms`, `/backers` | ✅ 200 | |
| `/llms.txt`, `/llms-full.txt` | ✅ 200 | 62 KB; tự khai dataset + citation format |
| `robots.txt`, `sitemap.xml` + 33 sitemap con | ✅ 200 | Tổng **~8.122 URL** trong sitemap |
| `producthunt.com/products/falcoscan` | ❌ **403** (Cloudflare) | Không đọc được upvote/ngày launch |
| `trustpilot.com/review/falcoscan.com` | ❌ 403 | |
| `saashub.com/falcoscan` | ❌ 403 | |
| `alternativeto.net/software/falcoscan/about/` | ❌ 403 | |
| `/changelog`, `/updates`, `/whats-new`, `/release-notes`, `/roadmap` | ❌ 404 | **Không có changelog sản phẩm công khai**; chỉ có changelog *phương pháp* trong `/methodology` |
| `web_search` | ❌ hỏng (402) | Theo đúng cảnh báo đầu bài — không dùng |

Không cần Wayback: bản sống đọc được toàn bộ.

### 1.2 Phát hiện định danh (từ JSON-LD, không phải suy đoán)

Trang `/articles/pulse` nhúng `schema.org/Organization`:

- `"foundingDate": "2025"`
- `"founder": {"@type": "Person", "name": "Shem Nyachieo", "jobTitle": "Founder & Product Manager"}`
- `"slogan": "The intelligence layer for AI builders"`
- `"areaServed": "Worldwide"`, `"availableLanguage": ["English"]`, `<html lang="en">`
- `sameAs`: Wikidata `Q141726214`, HuggingFace, Crunchbase, LinkedIn, X, Smithery, AlternativeTo, SaaSHub, Product Hunt, IndieHackers, Peerlist, F6S, Trustpilot, dev.to, Medium.
- Wikidata `Q141726214`: tồn tại, `modified: 2026-10-13`.

→ Đây là **sản phẩm một người sáng lập**, thành lập 2025, chỉ tiếng Anh. (Số người trong team: chưa kiểm chứng — `/careers` nói "keep the team small on purpose", "No open roles yet".)

---

## 2. Sản phẩm là gì

### 2.1 Định vị tự khai

- Tagline: **"AI Market Intelligence for 8,000+ AI Tools"** · **"Know where your AI product stands."**
- Footer: **"Real-time AI market intelligence"** · **"Track AI markets and find where to build next."**
- `/about`: *"Data on the AI companies being built, and the markets they compete in."*
- Tự định nghĩa: **"an AI market intelligence dataset"** — không phải directory, không phải crawler.

### 2.2 Đối tượng — bán cho ai (câu hỏi 1)

`/about` chia **7 nhóm người dùng**, đây là câu trả lời rõ ràng nhất:

| # | Nhóm | Việc họ làm trên FalcoScan |
|---|---|---|
| 1 | **Early-stage investors** | "Rank every AI company by heat… watch the companies around each deal" — workspace **built for this** |
| 2 | **Growth investors / corporate development** | Diligence nhanh một thị trường trước khi dồn thời gian vào deal |
| 3 | **Founders & product teams** | Chọn thị trường trước khi build, rồi theo dõi đối thủ |
| 4 | Strategy / research / consulting | "Cite numbers you can defend" — export CSV, cite reports |
| 5 | Sales / partnerships / GTM | "Filter by market, city, stage and momentum to build account lists" |
| 6 | Ecosystem builders & governments | Đo hoạt động AI địa phương qua `/atlas` |
| 7 | Data platforms & AI agents | API + MCP |

**Kết luận:** bán **chủ yếu cho maker/founder + investor nhỏ + consultant**, KHÔNG phải enterprise scouting. Bằng chứng cấu trúc:

- Gói cao nhất chỉ **5 ghế** (`/pricing` — Team), không có enterprise/SSO/seat tùy biến.
- Toàn bộ sản phẩm maker (claim, Position Report, same-day review) nằm cùng một trang giá với gói investor → **một trục giá duy nhất**, không tách phân khúc.
- `/reports` + `/articles` là **content marketing cho SEO/ngoại tuyến**, không phải sản phẩm enterprise.
- Không có: CRM integration, deal pipeline, export danh sách công ty ra Salesforce, cảnh báo M&A theo deal. Tức là **không đi vào quy trình scouting của quỹ**.

→ Định vị *nói* "investors" nhưng *cấu trúc sản phẩm* phục vụ **người tự làm quyết định một mình** (indie hacker, founder, consultant nhỏ). Đây là điểm RIGHTLY cần đọc kỹ: **định vị nói một đằng, giá và tính năng nói một nẻo**.

### 2.3 Quy mô catalog (số tự khai, mốc 29/11/2026)

| Chỉ số | Giá trị |
|---|---|
| Sản phẩm AI theo dõi | **8.995** |
| Đang hoạt động | **8.574** |
| Danh mục (markets) | **30** |
| Sản phẩm "hot" hiện tại | **1.880** |
| Có momentum hot/rising | **5.033** |
| Thị trường còn chỗ ("open") | **11** |
| Mới thêm trong 30 ngày | **714** (trang chủ ghi "700+ this month") |
| Hub địa lý | **19–20** hub (3.730 tool có toạ độ) |
| Đã chết / bị mua (catalog flag) | **315** / **105** |
| AI Graveyard (đã kiểm chứng) | **138** (32 shutdown + 106 acquired), 88 người mua, 14 mua nhiều lần, trải 28/30 thị trường |

Phân bố lớn nhất: Image 556, Video 529, Coding 505, Agents 436, Directories 427, Data 396, Productivity 395, Finance 393.

---

## 3. Giá

Đọc trực tiếp `/pricing` (mốc 30/11/2026). Có **5 nhóm sản phẩm**, không chỉ subscription.

### 3.1 Subscription (đơn vị: USD/tháng, có toggle tháng/năm)

| Gói | Giá tháng | Giá năm | Đối tượng tự khai | Nội dung chính |
|---|---|---|---|---|
| **Explore** | **$0** vĩnh viễn | — | "Search visitors, students and curious founders" | Mọi trang market/tool công khai; band Opportunity/Saturation/Wrapper-risk; methodology + nguồn + ngày; **1 thị trường theo dõi**; weekly Pulse |
| **Pro** | **$49/tháng** | (chưa đọc được số năm — xem §8) | "Consultants, founders and PMs" | **Điểm số chính xác + rank + verdict** trên mọi tool; Market Terminal; không giới hạn thị trường theo dõi; **lịch sử điểm theo ngày**; email alert; CSV export + market brief template |
| **Studio** | **$149/tháng** | **$1.490/năm** | "Boutique agencies and advisors" | Tất cả Pro + **MCP server** + **REST API 2.500 request/ngày** + **3 ghế** |
| **Team** | **$249/tháng** | **$2.490/năm** | "Product, strategy and GTM teams" | Tất cả Studio + **API 10.000 request/ngày** (4× rate limit) + **5 ghế**, có admin mời |

- Trial: **7 ngày full access, không cần thẻ**. Hết trial không tự trừ tiền.
- Thanh toán qua **Stripe**. Gói năm = **"2 months free"** (tức ~16,7% giảm, đúng bằng 10× giá tháng/năm — khớp với $1.490 và $2.490).
- Huỷ bất kỳ lúc nào; **không hoàn tiền** cho phần chưa dùng (trừ khi luật bắt buộc).

### 3.2 Gói dữ liệu / API (bán riêng)

| Sản phẩm | Giá | Ghi chú |
|---|---|---|
| **FalcoScan Data** | **$39/tháng** | MCP + REST, 500 request/ngày, điểm số chính xác |
| **Data pilot** | **$2.500 một lần / 90 ngày** | Tối đa 25.000 request, có **1 buổi setup**, hợp đồng dữ liệu riêng |

→ Có **bán dữ liệu/API**, nhưng **không bán raw dataset**: `/terms` §13 cấm resell, cấm dùng để train model, cấm build sản phẩm tái tạo dataset; `/data-access` nói rõ "putting the data in front of your own customers needs separate terms".

### 3.3 Sản phẩm một lần cho maker

| Sản phẩm | Giá | Ghi chú |
|---|---|---|
| Listing + claim sản phẩm | **Miễn phí** | Hàng đợi duyệt tay ~1 tuần |
| **Same-day review** | **$59 một lần** | Hoàn 100% nếu không được duyệt. "Paying never buys approval, a score, a rank" |
| **Position Report** | **$49 một lần** | Báo cáo riêng: điểm chính xác, rank, lịch sử rank, 10 đối thủ gần nhất, biến động thị trường |
| **AI directory list** | **$2.99 một lần** | File .xlsx 400 nơi đăng, 175 chỗ miễn phí |
| **Featured partner listing** | **$400 một lần** | Card có nhãn trên `/partners` + 1 Partner Article. Hoàn nếu không publish |
| **Partner monitoring** | **$70/tháng** | Báo cáo riêng qua email, thứ Hai đầu tháng |
| **Backing (tip)** | **$5 / $25 / $100** | Từ $100 được ghi tên ở `/backers` |

### 3.4 Có gói nào cho investor/VC không?

**KHÔNG có gói riêng cho VC/investor.** Bằng chứng:

- Không có tier "Investor", "Fund", "Deal team", "LP".
- Không có pricing theo số deal / số công ty theo dõi.
- Gói cao nhất là Team **5 ghế** — quá nhỏ cho một quỹ.
- Cách duy nhất để một quỹ mua nhiều là **Data pilot $2.500/90 ngày** hoặc thoả thuận riêng qua `friends@falcoscan.com`.
- Trang `/about` **hướng tới investor về mặt lời** ("The workspace is built for this") nhưng **không có sản phẩm/giá tương ứng**.

→ Định vị investor là **định vị marketing**, chưa phải **định vị giá**. Đây là khoảng trống RIGHTLY có thể khai thác (xem §7).

### 3.5 Cấu trúc giá — nhận xét

- **Không có bậc trung giữa $249/tháng và $2.500/pilot** → nhảy 10×. Team nhỏ muốn API nhiều hơn 10k req/ngày không có đường mua.
- **Hai trục giá tách biệt**: "đọc" (subscription) vs "nhúng vào hệ thống" (data). Đây là điểm khôn: người dùng cá nhân không bao giờ chạm $2.500.
- **Sản phẩm một lần giá rất thấp ($2.99–$59)** đóng vai trò *dẫn dụ* (lead magnet) và *kiểm chứng willingness-to-pay* — không phải nguồn thu chính.
- Nguyên tắc nhất quán và đáng học: **tiền không bao giờ mua điểm, rank, hay inclusion** — lặp lại ở `/pricing`, `/sponsorship-policy`, `/terms` §9, `/methodology`.

---

## 4. Dữ liệu & moat

### 4.1 Lấy từ đâu (câu hỏi 3)

`/our-data` và `/about` khai **3 nguồn, một chuẩn** ("nothing is published until it has been checked"):

1. **Nguồn công khai** — website & product page của công ty, thông báo công khai, **registry chính thức**. Ví dụ nêu đích danh: ở Singapore, HQ được đối chiếu với **Startup SG** của chính phủ.
2. **Đối tác địa phương** — maker tự submit/sửa; "data partnerships with accelerators, universities and ecosystem organisations" (đang mở).
3. **Research & verification (nội bộ)** — mỗi công ty được check HQ và trạng thái hoạt động, hợp nhất trùng lặp/rebrand, chấm điểm lại mỗi đêm.

**Điểm rất quan trọng — họ phủ định scraping:**

> *"Does FalcoScan scrape the web in real time? **No.** FalcoScan is a maintained dataset, not a live scraper."* — `/about`

Và `/terms` §14 cấm người khác scrape chính họ.

Cơ chế enrichment được nói rõ ở `/atlas` (JSON-LD): *"HQ enrichment via web research + **Claude classification**, aggregated through the hub_stats materialized view"*. Tức **LLM dùng cho phân loại/enrichment**, không dùng cho phán đoán cuối (phán đoán do "editorial desk" người).

**KHÔNG có bằng chứng** rằng catalog lấy từ **Product Hunt, GitHub, app store** như nguồn dữ liệu:

- Product Hunt và GitHub chỉ xuất hiện ở bài `/articles/what-happens-when-you-submit-to-ai-directories` — tức **FalcoScan tự đi đăng ký** ở đó, không phải lấy dữ liệu từ đó.
- Không có chỗ nào nói "ingest từ PH API / GitHub stars / App Store ranking".

→ **Chưa kiểm chứng** cơ chế thu thập hàng loạt ban đầu cho 8.995 tool. Điều *được* nói rõ chỉ là quy trình *kiểm chứng* sau khi có bản ghi.

### 4.2 Cách 8.995 tool được tạo ra — bằng chứng gián tiếp

Có 4 dấu vết cho thấy đây là **quy trình bán tự động, người kiểm**:

1. **Sitemap phân mảnh theo thị trường**: 33 sitemap con, trong đó 30 file `tools-<market>.xml` (~8.122 URL) → mỗi tool là một trang tĩnh riêng, sinh hàng loạt.
2. **"700+ this month"** + "added 23 Nov / 19 Nov / 3 Nov" trên từng card → có pipeline ingest đều đặn, mỗi bản ghi có `created_at` trong catalog.
3. **Duyệt tay**: listing mới vào **hàng đợi người duyệt ~1 tuần**; trả $59 để nhảy hàng. Nếu ingest hoàn toàn tự động thì không có hàng đợi này.
4. **Hợp nhất trùng/rebrand** được khai là một bước riêng → dấu hiệu dữ liệu về từ nhiều nguồn chồng lấn.

Ước lượng: 8.995 bản ghi trong ~19 tháng (thành lập 2025 → 11/2026) ≈ **~470 bản ghi/tháng**, khớp với "700+ this month". Đây là **quy mô một người + LLM enrichment + kiểm tay theo mẫu**, không phải crawler toàn web.

### 4.3 Có "last updated" cho từng tool không? — **CÓ**

Đây là điểm mạnh kỹ thuật rõ nhất:

- Trang chủ: *"Every one of 8,995 tracked tools shows when its data was last updated"*.
- Trang tool: hộp **"Data updated 29 November 2026"** ngay trên Intel Panel.
- Trang market: *"Data updated 29 November 2026 · How markets are scored"*.
- **Có công thức dùng chính độ mới đó**: `recency_boost = 100 × exp(-days_since_observed / 14)` — tool quan sát hôm nay = 100, 14 ngày trước = 37, 30 ngày trước = 12, **tool chết = 0**. Tức "last updated" không phải nhãn trang trí mà **là một biến trong điểm số**.
- Snapshot đóng băng theo ngày: "Scores are recomputed every night and written to a daily snapshot"; mỗi bài viết ghi "Figures frozen 16 September 2026" → **số để trích dẫn không trôi**.

### 4.4 Moat thật là gì

| Lớp moat | Bằng chứng | Độ bền |
|---|---|---|
| **Dữ liệu đã kiểm chứng (liveness)** | 138 record graveyard, mỗi record có **nguồn công bố**; quy tắc: chỉ ghi nhận khi có nguồn, hoặc domain chết + **Internet Archive** có bản chụp còn chạy; **mỗi verdict được 1 người đọc lại, nguồn mở lại lần 2** | **Cao** — đây là thứ khó copy vì cần thời gian + quy trình, không phải code |
| **Định nghĩa công khai + có phiên bản** | `/methodology` v1.1, 15 mục, công thức viết ra từng số hạng, changelog có ngày | Trung bình — công khai thì copy được, nhưng tạo *chuẩn trích dẫn* |
| **Snapshot bất biến** | "a number you quote today still reads the same next year" | Trung bình |
| **SEO/programmatic surface** | ~8.122 URL; mỗi 30 thị trường có trang riêng + FAQ + JSON-LD Dataset | Trung bình — dễ copy về kỹ thuật, khó copy về độ phủ |
| **Phân phối cho AI** | `/llms.txt` + `/llms-full.txt` + MCP server công khai **không cần key**; robots.txt mở cho `ChatGPT-User`, `OAI-SearchBot`, `Claude-SearchBot`, `Claude-User` | **Cao và đang bị đánh giá thấp** — đây là cách vào câu trả lời của AI |
| **Thương hiệu "số có nguồn"** | Trang `/press` mời báo chí lấy số; `/methodology` mời "Report a flaw"; email `friends@` trả lời thật | Thấp–trung bình (mới 2025) |

**Moat KHÔNG có:** không có network effect, không có dữ liệu độc quyền (tất cả từ nguồn công khai), không có switching cost thật (export CSV được), không có hợp đồng độc quyền.

### 4.5 Điểm yếu dữ liệu (tự khai + tự phát hiện)

Tự khai (`/methodology` §Limitations — rất đáng khen về mặt trung thực):

- *"Every score here is an opinionated signal, not an oracle. **Momentum depends on editorial judgment**… reflects the FalcoScan team's read of the market."*
- Opportunity/Saturation "tuned against our own definition of buildable… will not be identical to a VC's TAM model".
- Wrapper Risk "blunt".
- `/llms.txt` khai rõ **cái KHÔNG có**: no revenue figures, no launch dates, no measured growth rates ("Momentum is an editorial label, not a growth rate").
- `/reports/what-our-columns-can-and-cannot-tell-you`: *"User rating is close to useless. Wrapper risk works but only as two buckets. **And coverage, not measurement, is the real limit**."*

Tự phát hiện (đối chiếu chéo trong cùng ngày 29/11/2026):

- `/llms.txt` ghi **Legal: 126 operating products**; `/browse/legal` ghi **137 tracked, 129 operating**. Lệch 3 sản phẩm giữa hai kênh công bố cùng ngày.
- Atlas: chỉ **1.957/3.730** tool có "full audit-trail enrichment (**confidence ≥ 50**)"; 19/20 hub có dữ liệu.
- Title trang `/browse/writing` ghi "328 compared" trong khi text ghi "348 tracked, 328 operating" — nhất quán, nhưng cho thấy **nhiều con số sống cùng một trang**, người đọc dễ nhầm.

---

## 5. Bốn câu then chốt

### 5.1 Có **phán đoán** (score + lý do + confidence)? → **CÓ, nhưng chỉ ở tầng thị trường/sản phẩm; KHÔNG có ở tầng "nên làm gì với ai"**

**Có score:** 5 điểm/phán đoán cho mỗi tool — Opportunity, Saturation, Wrapper Risk, Heat, Moat (0–100); band công khai, số chính xác phải trả tiền.

**Có lý do (quan trọng):** phán đoán được viết thành **câu**, không chỉ là số. Ví dụ đọc được:

- Legal: *"The market is **open, with low saturation and room for new entrants**… Opportunity 81 / saturation 11. **Gap of 70 points** tells you how much room a new entrant has."*
- Writing: *"The market is **crowded, with high saturation and established players**… saturation 65/100."*
- Harvey Legal AI: *"has high opportunity and sits in the **top third of 129 live Legal tools**… FalcoScan rates Harvey Legal AI's own market position as **open**."*
- Moat per market: *"Legal AI has a **narrow moat**; its main moat is **regulatory barrier**."*

**Có "verdict" nhưng mờ:** `/pricing` bán "exact scores, rank and **verdict** on every tool page". Trên `/market-terminal` (HTML công khai) có cột **`DECISION`** với giá trị **`BUILD AROUND`** — nhưng xuất hiện **16 lần giống hệt nhau** cho toàn bộ top-10, không thấy giá trị nào khác (`AVOID`, `WATCH`… không xuất hiện trên bất kỳ trang nào tôi đọc). → Nhiều khả năng đây là **nhãn tĩnh**, không phải phán đoán phân biệt từng sản phẩm. **Chưa kiểm chứng** liệu bản trả phí có verdict khác nhau không.

**KHÔNG có "confidence" cho phán đoán** → xem 5.2.

### 5.2 Có **confidence / độ tin cậy** không? → **KHÔNG, ở nghĩa người dùng cần**

- `/methodology` **không định nghĩa** bất kỳ trường confidence nào. Không có "score ± x", không có "confidence 0–100" cho Opportunity/Saturation/Momentum.
- `/llms.txt` và `/llms-full.txt` **không có** từ "confidence".
- Chỗ duy nhất có confidence là:
  1. `/sponsorship-policy`: *"Payment never changes Heat, Opportunity, Saturation, score-based rankings, **confidence**, or whether a tool is included."* → nhắc đến như **thứ tồn tại**, nhưng **không định nghĩa ở đâu công khai**.
  2. `/atlas`: *"1.957 carry full audit-trail enrichment (**confidence ≥ 50**)"* → đây là **confidence của dữ liệu nền** (định vị HQ), **không phải** confidence của phán đoán thị trường.

Thay vào confidence, họ dùng 3 cơ chế khác — đáng học nhưng **không tương đương**:

| Cơ chế thay thế | Cách làm | Giới hạn |
|---|---|---|
| **Band thay vì số** | Free hiện "High/Open/Low"; số chính xác phải trả tiền | Band che bất định, không lượng hoá nó |
| **Ngày + snapshot** | Mọi số có "Data updated …"; bài có "Figures frozen …" | Cho biết *mới hay cũ*, không cho biết *đúng hay sai* |
| **Limitations công khai** | Nguyên mục "Limitations, honestly" | Trung thực nhưng định tính; người dùng không dùng được để quyết |

→ Đây là **khoảng trống lớn nhất của FalcoScan** và là **lợi thế sẵn có của RIGHTLY** (Lens đã có "chấm điểm + lý do + độ tin cậy + hạn dùng").

### 5.3 Có **hành động** (gợi ý làm gì) không? → **MỘT PHẦN**

**Có, ở mức chiến lược:**

- Mỗi market có mục **"Top opportunities — Where could a new entrant still win?"**, xếp theo *opportunity × low saturation*, có nhãn "Open market / High opportunity / Hot".
- Có **guide hành động**: `/articles/what-to-research-before-entering-an-ai-market` ("a practical checklist… combine them into a first screen"), `/articles/how-do-you-analyze-an-ai-competitive-landscape` ("Six steps for mapping an AI market, shown on Voice").
- Có **alert**: "Email alerts when a market moves" (Pro).

**KHÔNG có:**

- Không có "làm X trong 7 ngày", không có owner/deadline, không có kịch bản theo vai.
- Không có **hành động ở tầng người**: không có "ai để nói", không có contact, không có thư mẫu, không có next-best-action.
- Cột `DECISION = BUILD AROUND` (nếu đúng là nhãn tĩnh) là hành động **giả** — nó không phân biệt được sản phẩm nào nên né.
- Không có "nếu bạn đã build rồi thì làm gì" (pivot? định vị lại? bán?) — chỉ có "trước khi build".

→ FalcoScan trả lời **"có nên vào thị trường này không"**, không trả lời **"tuần này làm gì"**. Đó chính xác là ranh giới giữa **Radar (biết)** và **Pipeline (làm)** của RIGHTLY.

### 5.4 Có **vòng học từ outcome** không? → **MỘT PHẦN — có thiết kế, chưa ship**

**Có dữ liệu outcome của *sản phẩm trên thị trường*** (không phải của *người dùng*):

- AI Graveyard: 138 record chết/bị mua, mỗi record có **nguồn, năm, người mua**.
- Outcome này **quay lại chấm điểm**: `recency_boost` của tool chết = 0; Category Heat trừ điểm theo wrapper share; `/reports/what-died-and-where-it-went` tính **tỷ lệ chết theo thị trường** (8,4% chết, 2,3% bị mua, **chênh 12× giữa thị trường an toàn nhất và chết nhất**).
- Tức: **outcome (chết/bị mua) → sửa score của thị trường**. Đây là một vòng học thật, chỉ là *vòng học về thị trường*, không phải *về người dùng*.

**Có cam kết tự chấm điểm dự đoán — nhưng CHƯA GIAO:**

- `/reports/ai-market-saturation-q2-2026` đưa **dự đoán kiểm chứng được**: *"The healthcare market is most likely to cross from OPEN to RISING **before the Q3 report lands**"*, và: *"Predictions are signed opinions… **We grade ourselves publicly every quarter** — the Q4 report will open with which of these calls held."*
- `/reports` có một báo cáo **"AI markets 2026: which predictions held — Year-end retrospective. Grades our prior predictions against what actually happened, and sets the 2027 watchlist"**, gắn ngày **6 Oct 2026**, trạng thái **"Coming soon"** — vẫn "Coming soon" khi tôi đọc ngày 30/11/2026.
- Quan sát của tôi (suy luận, không phải khẳng định của họ): Healthcare vẫn hiện band **"Open"** trên `/market-terminal` ngày 29/11/2026 → dự đoán "OPEN → RISING trước Q3" **có vẻ không trúng**, và **không có báo cáo chấm điểm nào được công bố**.

**KHÔNG có vòng học về người dùng:**

- Không có nơi nào hỏi "bạn đã dùng số này để làm gì, kết quả ra sao".
- `/terms` §8 có nói: *"we may use aggregated, de-identified learnings to improve the Service"* — nhưng đó là điều khoản pháp lý, **không phải tính năng**; không có UI, không có log outcome.
- Không có hit-rate, không có "decision → result" nào công khai.

→ Bốn câu then chốt, tổng kết:

| Câu | FalcoScan | Mức |
|---|---|---|
| Phán đoán (score + lý do) | Score 5 trục + câu phán đoán theo thị trường/sản phẩm | **Có** |
| Confidence / độ tin cậy | Không có confidence của phán đoán; chỉ band + ngày + limitations | **Không** |
| Hành động | "Top opportunities", guide, alert; không có NBA theo người/việc | **Một phần** |
| Vòng học từ outcome | Outcome thị trường → sửa score; tự chấm dự đoán đã hứa, **chưa ship**; không có outcome người dùng | **Một phần** |

---

## 6. Điểm mạnh đáng học / điểm yếu

### 6.1 Điểm mạnh (đáng copy)

1. **"Số có nguồn + có ngày + đóng băng"** — mọi trang in ngày dữ liệu; bài viết in "Figures frozen"; methodology có phiên bản + changelog. Đây là **hạ tầng niềm tin**, không phải marketing.
2. **Methodology công khai đến từng hệ số** — viết cả công thức Category Heat (50 base, ±8 momentum, 0,18 opportunity, −0,20 saturation, −15 wrapper share, +0,12 launches/90 ngày). Công khai để **bị phản biện**, và biến số của mình thành **chuẩn trích dẫn**.
3. **Nguyên mục "Limitations, honestly"** — tự nói rating "close to useless", wrapper risk "blunt", momentum là "editorial judgment". Hiếm và tạo niềm tin.
4. **Biến "độ mới" thành một biến số** (`recency_boost`, time constant 14 ngày) chứ không chỉ là nhãn → dữ liệu cũ **tự mất điểm**, không cần ai dọn.
5. **AI Graveyard như một tài sản riêng** — 138 record có nguồn, quy tắc chết rõ (domain chết + Internet Archive), review 2 lớp. Đây là **thứ không ai làm** và tạo ra nội dung độc bản (12 báo cáo đều khai thác nó).
6. **Phân phối cho AI là công dân hạng nhất** — `/llms.txt`, `/llms-full.txt`, MCP server công khai không cần key, robots.txt mở cho `OAI-SearchBot`/`Claude-SearchBot`, JSON-LD `Dataset` + `FAQPage` + `Organization`. Trang `/press` còn viết sẵn "story angles" cho nhà báo.
7. **Programmatic SEO có kỷ luật** — 8.122 URL nhưng mỗi trang có nội dung riêng (số, bảng, FAQ, phán đoán), không phải trang rỗng nhân bản.
8. **Tách "đọc" khỏi "nhúng"** trong giá ($0–249 vs $39–2.500) → không làm hỏng giá người dùng cá nhân.
9. **Kỷ luật "tiền không mua điểm"** — lặp ở 4 nơi, kèm `/sponsorship-policy` liệt kê từng chương trình và "Partner can never change" từng dòng.
10. **Tự chạy thí nghiệm và viết ra** — bài "We Submitted to 119 Directories" là **nhật ký thí nghiệm có số**, kết luận phản bác chính giả thuyết của họ ("180/210 GitHub list không trả lời"; "form không cần account tồi hơn form cần account"). Đây là **content marketing bằng dữ liệu tự sinh**, chi phí gần 0.

### 6.2 Điểm yếu (RIGHTLY đánh vào)

1. **Không có demand-side.** Toàn bộ dataset là **ai đang bán gì**. Không có: ai đang *cần* mua, ngân sách, RFP, phàn nàn, "đang tìm giải pháp cho X". Hệ quả: họ suy ra nhu cầu **từ số lượng nhà cung cấp** — một proxy rất yếu (nhiều tool ≠ nhiều nhu cầu; có thể chỉ là nhiều người cùng đoán sai).
2. **Không có confidence cho phán đoán** — đã phân tích §5.2. Người dùng không biết nên tin "Opportunity 81" bao nhiêu.
3. **Không có hành động ở tầng người/việc** — không NBA, không contact, không owner, không deadline.
4. **Vòng học người dùng bằng 0** — không biết quyết định của khách có đúng không, nên **không cải thiện được phán đoán theo outcome thật**. Họ chỉ học từ outcome của *người khác* (startup chết), không từ outcome của *khách hàng*.
5. **Editorial judgment là hộp đen.** Momentum ("hot/rising/stable/declining") là 30% trọng số Heat Score nhưng do "editorial desk" gán — không có tiêu chí đo được, không audit được. Chính họ thừa nhận.
6. **Nhịp ship nội dung đứt.** `/articles/pulse` cam kết *"Every Monday at 6am CT"*, nhưng archive có **đúng 1 issue, xuất bản 21/04/2026** — 7 tháng không có issue thứ hai. Báo cáo "which predictions held" hứa 6/10/2026, đến 30/11 vẫn "Coming soon". → **Hứa nhịp mà không có máy chạy nhịp.**
7. **Traction không có bằng chứng công khai.** Không con số người dùng/doanh thu/tăng trưởng ở bất kỳ đâu. `/backers` **trống** ("Be the first name here"). Không có logo khách hàng, không testimonial, không case study.
8. **Affiliate làm lệch thứ tự mặc định.** `/sponsorship-policy` tự khai: *"In the Browse directory's **default order**, products FalcoScan earns an affiliate commission from are **listed first**"*. Có disclosure, nhưng đây là **vết nứt niềm tin** ở đúng chỗ người dùng yếu nhất (danh sách mặc định).
9. **Chỉ tiếng Anh, không có Đông Nam Á.** `availableLanguage: ["English"]`, `lang="en"`. 30 "markets" là **ngành sản phẩm**, không phải quốc gia. Địa lý chỉ có 19–20 hub, **Singapore 393 tool** là đại diện SEA duy nhất; **không có Việt Nam**, không có Hà Nội/TP.HCM, không có dữ liệu tiếng Việt.
10. **Nhảy giá 10×** giữa Team ($249/tháng, 5 ghế) và pilot ($2.500) — không có đường cho team 10–20 người.

---

## 7. Bài học cho RIGHTLY

Bốn tag theo kiến trúc: `[RAD]` Radar · `[LEN]` Lens · `[PIP]` Pipeline · `[PLT]` Nền tảng.
Mỗi bài gồm: **bằng chứng từ FalcoScan** → **thay đổi cụ thể cho RIGHTLY**.

### 7.1 `[RAD]` — Tầng "biết": score thị trường, sổ tử vong, nhịp feed

**`[RAD]` 1. Có nên làm "market saturation/heat score" cho thị trường VN? — CÓ, nhưng phải là bản *hai làn*, không phải bản copy.**

- Bằng chứng: FalcoScan chứng minh **một con số ghép 3 trục là sản phẩm bán được** (Heat/Opportunity/Saturation), và quan trọng hơn: **công thức công khai** (Category Heat = 50 + 8×momentum − 0,20×saturation…) làm nó **trích dẫn được**. Nhưng "saturation" của họ = **đếm supply**; họ không có demand.
- Thay đổi: thêm vào Radar một `market_score` với **3 trục + 1 trục thứ tư chỉ RIGHTLY có**:
  - `supply_density` (số entity đang bán trong ngành/thị trường VN — lấy từ corpus của ta),
  - `demand_pressure` (**số tín hiệu cầu / 30 ngày** — từ làn cầu Radar, đây là thứ FalcoScan không có),
  - `gap = demand_pressure − supply_density` (thay cho "opportunity − saturation" của họ),
  - `heat` = tốc độ thay đổi của `demand_pressure`.
  - **Xuất bản công thức** ở một trang `/phuong-phap` công khai như họ — vì công thức công khai chính là cách biến số của mình thành chuẩn được trích.
- Cảnh báo: **đừng** copy "opportunity score" kiểu họ. Opportunity của họ là mô hình tự định nghĩa ("tuned against our own definition of buildable", tự thừa nhận không khớp TAM của VC). Với RIGHTLY, `demand_pressure` **đo được từ dữ liệu thật** → mạnh hơn và giải thích được.

**`[RAD]` 2. Copy "AI Graveyard" thành "Sổ nguồn đã chết" — hạ tầng chất lượng dữ liệu, không chỉ nội dung.**

- Bằng chứng: 138 record, quy tắc rõ: chỉ ghi nhận khi **có nguồn công bố**, hoặc **domain chết + Internet Archive có bản chụp còn chạy**; review 2 lớp (người thứ hai mở lại nguồn); có mục "Corrections" qua email. Và outcome này **quay lại sửa điểm** (`recency_boost` = 0 cho tool chết).
- Thay đổi: bảng `entity_status` (`live`/`dead`/`acquired`/`unknown`) + `evidence_url` + `verified_at` + `verified_by`. Luật cứng: **không đánh dấu chết nếu không có nguồn hoặc không có bằng chứng domain chết**. Dùng nó cho 2 việc: (a) **loại nguồn chết khỏi feed** (đỡ nhiễu cho người dùng), (b) **trừ điểm "độ tươi" của entity** đúng như công thức `exp(-days/14)` của họ.

**`[RAD]` 3. Đừng hứa nhịp weekly khi chưa có máy — bài học từ chỗ FalcoScan gãy.**

- Bằng chứng: Pulse cam kết "Every Monday at 6am CT", archive có **1 issue (21/04/2026)** trong khi site vẫn quảng cáo weekly; báo cáo tự chấm dự đoán hứa 06/10/2026 vẫn "Coming soon" ngày 30/11/2026.
- Thay đổi: digest của Radar chỉ được hứa nhịp khi **pipeline tự sinh + tự kiểm** đã chạy 4 tuần liên tiếp không can thiệp tay. Trước đó, ghi rõ "phát hành khi có tín hiệu đủ mạnh" thay vì "mỗi tuần". Và: **mọi cam kết có ngày phải có một dòng trong `YEU-CAU.md`** — hứa công khai mà không có owner là nợ thương hiệu.

**`[RAD]` 4. Xuất bản `llms.txt` + JSON-LD `Dataset` ngay từ GĐ1 — kênh phân phối rẻ nhất.**

- Bằng chứng: `/llms.txt` + `/llms-full.txt` (62 KB, tự khai số liệu + format trích dẫn), robots.txt **mở riêng** cho `ChatGPT-User`, `OAI-SearchBot`, `Claude-SearchBot`, `Claude-User`; 15 hồ sơ ngoài (Wikidata, HuggingFace, Crunchbase, Smithery…) để AI tìm thấy. Trang `/press` viết sẵn 4 "story angles".
- Thay đổi: `kiến trúc Radar` §SEO đã có — bổ sung **bắt buộc**: `/llms.txt` (danh mục + citation format), `/llms-full.txt` (số liệu công khai), JSON-LD `Dataset` + `FAQPage` cho mỗi trang thị trường, `robots.txt` khai báo rõ AI crawler nào được đọc gì. Chi phí gần 0, tác động trực tiếp lên việc RIGHTLY xuất hiện khi người ta hỏi AI "thị trường X ở VN thế nào".

### 7.2 `[LEN]` — Tầng "hiểu ai": confidence là lợi thế, phải phơi ra

**`[LEN]` 5. Confidence không được ẩn — nó phải là *trường hạng nhất* trên mỗi thẻ.**

- Bằng chứng: FalcoScan **không có** confidence cho phán đoán (không định nghĩa ở `/methodology`, không có trong `/llms.txt`); chỉ có band + ngày + mục "Limitations" định tính. Đây là điểm yếu số 1 của họ. Ngược lại, `PRD-LENS` của RIGHTLY **đã có** "chấm điểm + lý do + độ tin cậy + hạn dùng".
- Thay đổi: đừng để confidence thành metadata nội bộ. Mỗi thẻ Lens in **3 thứ cạnh nhau**: `score` / `confidence 0–100` / `hạn dùng (expires_at)`. Và làm đúng thứ FalcoScan thiếu: **một trang `/phuong-phap` định nghĩa confidence bằng công thức** (ví dụ: số nguồn độc lập × độ tươi × mức khớp entity), kèm changelog có phiên bản. Ai định nghĩa confidence công khai trước sẽ thành chuẩn của thị trường.

**`[LEN]` 6. Học cơ chế "claim/verified listing" — cho chủ thể tự sửa hồ sơ.**

- Bằng chứng: FalcoScan cho **claim miễn phí** + dashboard riêng + "Verified" khi site của họ link ngược lại (được sort đầu danh mục). Đây là cách **vừa tăng độ chính xác dữ liệu, vừa tạo kênh phân phối** (mỗi badge là một backlink), vừa tạo lý do liên hệ với chủ doanh nghiệp.
- Thay đổi: thêm vào Lens trạng thái `claimed` + `verified` cho entity (doanh nghiệp/người), với luật: claim **miễn phí, không đổi điểm**; verified khi có liên kết ngược. Với RIGHTLY đây còn là **cơ chế thu thập dữ liệu**: người được claim sẽ tự điền thông tin mà ta không crawl được.

**`[LEN]` 7. Đừng dùng một nhãn tĩnh giả làm phán đoán.**

- Bằng chứng: `/market-terminal` có cột `DECISION` nhưng toàn bộ 16 dòng đều là `BUILD AROUND` — nhãn không phân biệt gì. Nó *trông* như phán đoán nhưng không mang thông tin.
- Thay đổi: trong Lens, nếu một trường là hằng số theo cách tính, **đừng đặt tên nó là "quyết định"**. Mỗi nhãn phải có ít nhất 3 giá trị phân biệt được và **lý do sinh ra nhãn đó**. Thêm kiểm tra vào review: "trường này có phân biệt được 2 entity khác nhau không?" Nếu không → bỏ.

### 7.3 `[PIP]` — Tầng "làm": giá của hành động, vòng học, định giá report

**`[PIP]` 8. FalcoScan là bằng chứng rằng "biết mà không làm" chỉ bán được $49 — RIGHTLY phải bán "làm".**

- Bằng chứng: gói "biết" (Pro, có điểm chính xác + rank + verdict + lịch sử) = **$49/tháng**. Toàn bộ doanh thu maker one-time ($49 Position Report, $59 same-day review, $2.99 list) đều rẻ. Trong khi đó họ **không có** NBA, không có soạn lời, không có outcome.
- Thay đổi: trong `PRD-PIPELINE §9` (giá), định vị rõ **3 bậc giá theo *việc làm được***, không theo *dữ liệu xem được*:
  1. **Xem** (Radar): biết thị trường/đối thủ → giá thấp, gần như miễn phí để lấy dữ liệu.
  2. **Biết nói với ai và nói gì** (Lens + NBA): đây là bậc trả tiền chính.
  3. **Đo được kết quả** (outcome + vòng học): bậc cao nhất, bán bằng "hit-rate của bạn tăng", không bán bằng "số tín hiệu".
  Đừng để RIGHTLY rơi vào bẫy $49: nếu người dùng chỉ *đọc* mà không *làm*, giá trần là $49 và sẽ bị so với FalcoScan.

**`[PIP]` 9. Vòng học outcome: ship **trước** khi hứa, và làm ở tầng *người dùng*, không chỉ tầng *thị trường*.**

- Bằng chứng: FalcoScan có vòng học *thị trường* thật (outcome chết/bị mua → trừ điểm) nhưng vòng học *dự đoán của chính họ* chỉ là **lời hứa**: "We grade ourselves publicly every quarter", báo cáo chấm điểm vẫn "Coming soon" sau ~2 tháng; và **không có** vòng học nào về việc khách hàng dùng số của họ ra sao.
- Thay đổi: bảng `prediction` với `predicted_at`, `due_at`, `claim`, `outcome`, `graded_at`, `hit` — và **một màn hình công khai hiển thị hit-rate của RIGHTLY**. Nguyên tắc: **mỗi phán đoán phải có ngày đến hạn và phải được chấm**. Đây là thứ FalcoScan hứa mà chưa làm; ai làm được trước sẽ chiếm vị trí "số của họ đáng tin".
- Bổ sung: `PRD-PIPELINE` đã có outcome — nối outcome người dùng **quay lại sửa trọng số phán đoán** (ví dụ: loại tín hiệu nào dẫn tới phản hồi thật thì tăng trọng số). Đó chính là `recency_boost` của họ nhưng ở tầng *tín hiệu*, không phải tầng *sản phẩm*.

**`[PIP]` 10. Định giá report: học cấu trúc 3 tầng của họ, đừng học mức giá.**

- Bằng chứng (giá thật): **Position Report $49 một lần** (riêng, tức thời) · **Partner monitoring $70/tháng** (định kỳ, qua email) · **Featured partner $400 một lần** (vị trí + bài) · **Data pilot $2.500/90 ngày** (nhúng vào workflow, có setup). Bốn hình thức: *một lần / định kỳ / vị trí / nhúng*.
- Thay đổi cho RIGHTLY (thị trường VN, sức mua thấp hơn):
  - **Report một lần**: $19–39 (≈490k–990k VND) làm **sản phẩm dẫn dắt** — nội dung: "thị trường X ở VN: mật độ cung, áp lực cầu, 10 đối thủ, chỗ còn trống". Đừng bán $49 vì VN khó; bán rẻ để lấy dữ liệu hành vi.
  - **Monitoring theo tháng**: $29–49/tháng — đây là **doanh thu định kỳ thật**, giống $70/tháng của họ.
  - **Nhúng (API/MCP)**: giá theo "workflow" chứ không theo request — học $2.500/90 ngày của họ nhưng cho VN: **pilot 90 ngày $500–1.500** kèm setup, thay vì $2.500.
  - **Tuyệt đối không bán vị trí trong bảng xếp hạng** — xem bài 11.
- Bài học phụ: họ **rút** sản phẩm report đặt làm tay ("Competitive Entry Briefs bought before October 2026" — `/terms` §7) và chuyển sang **sản phẩm tự phục vụ, tức thời** (Position Report "ready as soon as you pay"). Với RIGHTLY: **report tự sinh được thì bán được ở giá thấp và biên cao; report làm tay thì phải giá cao và không scale**. Chọn tự sinh.

**`[PIP]` 11. Nguyên tắc "tiền không mua điểm" phải viết thành luật, và cấm affiliate chen vào thứ tự mặc định.**

- Bằng chứng: FalcoScan lặp nguyên tắc ở 4 nơi và rất kỷ luật — **nhưng** tự khai một ngoại lệ: trong **thứ tự mặc định của Browse**, sản phẩm có affiliate được **xếp trước**. Có disclosure, nhưng đó là chỗ niềm tin yếu nhất.
- Thay đổi: RIGHTLY bán cho **người bán** (outreach) → affiliate/lead-gen sẽ xuất hiện tự nhiên và **xung đột lợi ích cao hơn** FalcoScan. Viết vào `BRAND-FOUNDATION` / `PRD-PIPELINE`: (a) trả tiền **không** đổi score/rank/việc xuất hiện; (b) **nếu** có affiliate, nó **không được** ảnh hưởng thứ tự mặc định — chỉ được xuất hiện ở vị trí có nhãn, tách khỏi bảng xếp hạng; (c) mỗi chỗ có affiliate phải ghi ngay tại chỗ đó.

### 7.4 `[PLT]` — Nền tảng: moat dữ liệu, chi phí, tuân thủ

**`[PLT]` 12. Moat của RIGHTLY là *kiểm chứng*, không phải *crawl* — nói ra được thì mới bán được.**

- Bằng chứng: FalcoScan nói thẳng *"a maintained dataset, **not a live scraper**"*; mọi bản ghi qua bước "check"; 138 record graveyard có review 2 lớp; mỗi số có ngày + snapshot đóng băng. Họ **không** cạnh tranh bằng số lượng crawl, mà bằng **chi phí kiểm chứng**.
- Thay đổi: `PRD-NEN-TANG` đã có 3 tầng 🟢/🟠/🔴 — bổ sung 3 thứ bắt buộc, học từ họ:
  1. **`captured_at` + `verified_at` là cột bắt buộc** trên mọi bản ghi; UI in ra.
  2. **Snapshot đóng băng** cho mọi con số xuất bản (để trích dẫn không trôi) — đây là thứ làm nên khả năng "cite".
  3. **Trang công khai "giới hạn của chúng tôi"** — FalcoScan có `/reports/what-our-columns-can-and-cannot-tell-you` nói thẳng "rating vô dụng, wrapper risk chỉ 2 nhóm, **coverage là giới hạn thật**". Với RIGHTLY, một trang như vậy **tăng** niềm tin chứ không giảm.
- Hệ quả về chi phí: họ dùng **LLM cho enrichment** ("Claude classification" ở `/atlas`), **người cho phán đoán**. RIGHTLY nên theo đúng phân công đó: LLM phân loại/trích xuất (**rẻ, có audit trail, có confidence**), người/luật cho phán đoán cuối. Đừng để LLM chấm điểm phán đoán — vì khi đó confidence trở thành giả.

**`[PLT]` 13. Mở cho AI đọc, đóng cho người scrape — và nói rõ ranh giới.**

- Bằng chứng: `/terms` §14 rất chi tiết: search engine và AI assistant "identify themselves honestly and follow robots.txt" **được** crawl; mọi automated access khác **cần** văn bản đồng ý; cấm giả UA, xoay IP, vượt rate limit; hậu quả ghi rõ (chặn, báo nhà cung cấp mạng, yêu cầu gỡ nội dung). robots.txt khai riêng từng bot AI.
- Thay đổi: RIGHTLY nên **có chính sách tương tự trước khi có dữ liệu**, không phải sau. Cụ thể: `robots.txt` cho phép `OAI-SearchBot`, `Claude-SearchBot`, `GPTBot` ở mức "index công khai"; **chặn** mọi đường `/api/`; điều khoản cấm resell/train model; và **bán quyền truy cập** qua API key thay vì để bị scrape miễn phí.

**`[PLT]` 14. Khoảng trống Việt Nam / Đông Nam Á là thật — nhưng đừng mua dữ liệu, phải tự dựng.**

- Bằng chứng: FalcoScan **chỉ tiếng Anh**, `areaServed: Worldwide`; 30 "markets" là **ngành sản phẩm**, không phải quốc gia; địa lý = 19–20 hub, **Singapore 393 tool** là đại diện SEA duy nhất; **không có Việt Nam**, không có Hà Nội/TP.HCM trong Atlas; không có nội dung tiếng Việt. Ngay cả Singapore — thị trường họ có quan tâm — cũng chỉ có **1 bài viết**.
- Thay đổi: đây là **cửa sổ cho RIGHTLY**, nhưng có 3 điều kiện:
  1. **Không mua dữ liệu VN từ họ** — họ không có. Phải tự dựng corpus tiếng Việt (website, hội nhóm, sàn, báo) — đúng hướng `PRD-NEN-TANG`.
  2. **Định nghĩa "thị trường" theo ngành × địa bàn**, không theo ngành thuần như họ: "SaaS kế toán cho SME ở TP.HCM" là một market có nghĩa; "Finance" là một category vô nghĩa với người bán VN.
  3. **Cảnh báo về độ thưa dữ liệu**: họ có 8.995 tool toàn cầu; một category VN có thể chỉ 15–40 entity. Đừng copy công thức Heat Score (dựa trên `launches_90d`, `active_products`) vì **mẫu quá nhỏ sẽ cho điểm rác**. Cần ngưỡng tối thiểu `n ≥ 20` mới công bố score, dưới ngưỡng thì hiện "chưa đủ dữ liệu để chấm" — và nói rõ, giống tinh thần "Limitations, honestly" của họ.

### 7.5 Ba bài quan trọng nhất (nếu chỉ nhớ 3)

1. **`[LEN]` Confidence là chỗ FalcoScan trống và RIGHTLY đã có — phải phơi ra thành trường hạng nhất + định nghĩa công khai.** Đây là lợi thế cạnh tranh rõ nhất, và là thứ biến "score" thành "score đáng tin".
2. **`[PIP]` Đừng bán "biết" — FalcoScan đã chứng minh trần giá của "biết" là $49/tháng.** RIGHTLY phải bán "biết nói với ai, nói gì, và kết quả ra sao", với vòng học outcome **ship trước khi hứa** (FalcoScan hứa tự chấm điểm từ 06/10/2026 và đến 30/11 vẫn "Coming soon").
3. **`[PLT]` Moat là kiểm chứng + ngày tháng + snapshot đóng băng, không phải crawl.** Và Việt Nam/SEA là khoảng trống thật (họ không có VN, chỉ tiếng Anh) — nhưng phải tự dựng corpus, và phải có ngưỡng `n` tối thiểu trước khi công bố score.

---

## 8. Chưa kiểm chứng

Ghi rõ những gì **không** đọc được hoặc **không** có bằng chứng. Không suy đoán thay cho bằng chứng.

| # | Điều chưa kiểm chứng | Vì sao |
|---|---|---|
| 1 | **Số người dùng, doanh thu, tăng trưởng** | Không có ở bất kỳ trang nào. Không có trang pricing/enterprise nào nêu "khách hàng", không logo, không case study. `/press` chỉ có "key facts" về dữ liệu, không về kinh doanh |
| 2 | **Số người trong team** | `/careers`: "We keep the team small on purpose", "No open roles yet". Chỉ biết founder qua JSON-LD. Không có trang team |
| 3 | **Product Hunt: ngày launch, số upvote, có lên top không** | 403 Cloudflare. Chỉ biết PH **có** listing (nằm trong danh sách "Live" của bài 119 directories) |
| 4 | **Review/rating bên thứ ba** (Trustpilot, G2, SaaSHub, AlternativeTo) | Tất cả 403. Có link tồn tại nhưng **không đọc được nội dung**. `/backers` trống là dấu hiệu **không** có cộng đồng trả tiền, nhưng không đủ để kết luận |
| 5 | **Doanh thu affiliate thực tế** | `/partners` liệt kê ~24+ đối tác (ElevenLabs, Synthesia, ClickUp, Granola, Miro, Pipedrive…), nhưng **không có** số click/chuyển đổi/công bố nào |
| 6 | **Bao nhiêu khách trả tiền cho Pro/Studio/Team** | Không công khai |
| 7 | **Giá năm của gói Pro** | Trang pricing mặc định chế độ Monthly; chỉ đọc được số năm của Studio ($1.490) và Team ($2.490). Pro theo quy luật 10× sẽ là ~$490/năm — **suy luận, chưa kiểm chứng** |
| 8 | **Cơ chế thu thập 8.995 bản ghi ban đầu** | Chỉ biết quy trình *kiểm chứng* sau đó (3 bước: collect/check/score). Không nói rõ ingest từ đâu, tần suất, có dùng PH/GitHub/App Store API hay không. **Không có bằng chứng** họ dùng các nguồn đó làm dữ liệu |
| 9 | **Cột `DECISION` có phân biệt theo sản phẩm ở bản trả phí không** | Chỉ đọc được HTML công khai: 16 dòng đều `BUILD AROUND`. Không có tài khoản trả phí để kiểm |
| 10 | **"Confidence" mà `/sponsorship-policy` nhắc tới là gì** | Không định nghĩa ở `/methodology`, không có trong `/llms.txt`. Chỉ có "confidence ≥ 50" ở `/atlas` (enrichment dữ liệu nền) — **không** phải confidence của phán đoán |
| 11 | **Dự đoán "Healthcare OPEN → RISING trước Q3" có trúng không** | Báo cáo chấm điểm "which predictions held" vẫn "Coming soon". Quan sát: Healthcare vẫn band "Open" ngày 29/11/2026 → có vẻ **không trúng**, nhưng đây là **suy luận của tôi**, không phải kết luận của họ |
| 12 | **Có hợp đồng/khách enterprise nào không** | `friends@falcoscan.com` cho "Talk to us", không có số |
| 13 | **Hiệu lực của `/go/` (affiliate) và doanh thu từ nó** | robots.txt `Disallow: /go/`; không có số công khai |

---

## 9. Nguồn

Tất cả đọc trực tiếp ngày **30/11/2026**; mốc dữ liệu trên site: **29/11/2026**.

### 9.1 Trang sản phẩm & giá

- https://falcoscan.com — trang chủ, tagline, 30 market + heat, "AI Graveyard" 138, tuyên bố "free to read / exact score on paid"
- https://falcoscan.com/pricing — **toàn bộ bảng giá** (Explore/Pro/Studio/Team; same-day review; Position Report; directory list; featured partner; partner monitoring; Data $39; pilot $2.500)
- https://falcoscan.com/data-access — MCP + REST, $39/tháng, pilot $2.500/90 ngày, hợp đồng dữ liệu, 4 tool MCP (`search_tools`, `get_tool`, `list_markets`, `market_mortality`)
- https://falcoscan.com/browse/legal — trang thị trường có phán đoán "open, with room for new entrants", Opportunity 81 / Saturation 11 / Heat 84
- https://falcoscan.com/browse/writing — đối chứng "crowded, with high saturation and established players", Saturation 65
- https://falcoscan.com/tools/harvey-law — trang sản phẩm: band, "top third of 129", moat, brief, "Data updated 29 November 2026"
- https://falcoscan.com/market-terminal — dashboard; cột `DECISION` = `BUILD AROUND` (16 dòng)
- https://falcoscan.com/ai-graveyard — 138 record (32 + 106), 88 người mua, 14 mua nhiều lần, 28/30 thị trường
- https://falcoscan.com/moats — moat rating từng thị trường (Security 78 … Writing 37)
- https://falcoscan.com/atlas — 19–20 hub, 3.730 tool, 1.957 có "confidence ≥ 50", ghi rõ "Claude classification"
- https://falcoscan.com/reports — 13 báo cáo; báo cáo "which predictions held" trạng thái **Coming soon** (6 Oct 2026)
- https://falcoscan.com/reports/ai-market-saturation-q2-2026 — dự đoán Healthcare OPEN→RISING + cam kết "We grade ourselves publicly every quarter"
- https://falcoscan.com/reports/what-our-columns-can-and-cannot-tell-you — tự phê: rating vô dụng, coverage là giới hạn thật
- https://falcoscan.com/articles/pulse — **archive chỉ có 1 issue (21/04/2026)** dù hứa "Every Monday"
- https://falcoscan.com/articles/what-happens-when-you-submit-to-ai-directories — nhật ký thí nghiệm 119 directory, có bảng kết quả

### 9.2 Phương pháp, dữ liệu, chính sách

- https://falcoscan.com/methodology — v1.1; công thức Heat Score (0,30/0,25/0,20/0,15/0,10), `recency_boost = 100 × exp(-days/14)`, Category Heat, Moat; changelog (25/09, 07/10, 09/10/2026); mục **Limitations**
- https://falcoscan.com/our-data — 3 bước collect/check/score; 315 shutdown + 105 acquired; phân bố funding stage; 19 hub; bảng field của một record API
- https://falcoscan.com/about — 7 nhóm người dùng; **"not a live scraper"**; so sánh với Crayon/Klue/AlphaSense/Similarweb
- https://falcoscan.com/sponsorship-policy — bảng "what partners can buy / can never change"; **affiliate xếp trước trong thứ tự mặc định của Browse**; "Sponsored placement: Not offered yet"
- https://falcoscan.com/terms — §9 editorial independence (nhắc "confidence"), §13 cấm scrape/train/resell, §14 automated access, §7 nhắc **"Competitive Entry Briefs bought before October 2026"** (sản phẩm report đã rút)
- https://falcoscan.com/backers — **trống**: "Be the first name here"; tip $5/$25/$100
- https://falcoscan.com/careers — "keep the team small"; "No open roles yet"
- https://falcoscan.com/press — key facts; 4 "story angles"
- https://falcoscan.com/partners — ~24+ đối tác affiliate + Featured Partner $400
- https://falcoscan.com/llms.txt — tự khai dataset, markets, cái **không** cover (revenue, launch dates, growth rates), citation format
- https://falcoscan.com/llms-full.txt — 62 KB, số liệu từng thị trường + toàn bộ graveyard
- https://falcoscan.com/robots.txt — cho phép `ChatGPT-User`, `OAI-SearchBot`, `Claude-SearchBot`, `Claude-User`; `Disallow: /api/`, `/go/`, `/auth/`
- https://falcoscan.com/sitemap.xml + 33 sitemap con (~8.122 URL, 30 file `tools-<market>.xml`)

### 9.3 Định danh & nguồn ngoài (đọc được)

- JSON-LD `Organization` trên https://falcoscan.com/articles/pulse — founder **Shem Nyachieo**, `foundingDate: 2025`, `availableLanguage: ["English"]`, 15 `sameAs`
- https://www.wikidata.org/wiki/Special:EntityData/Q141726214.json — entity tồn tại, `modified: 2026-10-13`

### 9.4 Nguồn **không** đọc được (đã thử, ghi để minh bạch)

- `https://www.producthunt.com/products/falcoscan` → **403** (Cloudflare challenge)
- `https://www.trustpilot.com/review/falcoscan.com` → **403**
- `https://www.saashub.com/falcoscan` → **403**
- `https://alternativeto.net/software/falcoscan/about/` → **403**
- `/changelog`, `/updates`, `/whats-new`, `/release-notes`, `/roadmap` → **404**
- `web_search` → **402** (hết số dư, theo đúng cảnh báo đầu bài; không dùng)
