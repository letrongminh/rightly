# StartupRadar

**Trạng thái:** sản phẩm có thật, đang sống, "private beta" · **Ngày khảo sát:** 30/11/2026
**Domain thật:** `https://startupradar.co` · **Pháp nhân:** Apistemic GmbH (Berlin, Đức) · **Người sáng lập:** Karl Lorey
**Góc nhìn:** **buyer-side** (bán cho quỹ đầu tư), KHÔNG phải seller-side như RIGHTLY. Đây là điểm khác biệt gốc, mọi so sánh bên dưới phải đọc qua lăng kính đó.

---

## 1. Truy tìm & xác nhận

`web_search` hỏng (402), toàn bộ dữ liệu lấy bằng `curl`/`web_fetch` trực tiếp lên domain + Wayback + OpenAPI công khai. Sáu domain được kiểm bằng `curl` ngày 30/11/2026:

| Domain | HTTP | Nội dung thực tế đọc được | Kết luận |
|---|---|---|---|
| **startupradar.co** | **200** (65.949 B) | `<title>`: *"StartupRadar: Autonomous Deal-Sourcing for Venture Capital"*. Next.js. Footer: *"© 2026 Apistemic GmbH"*, *"Autonomous deal-sourcing agents for venture capital."* CTA *"In private beta with leading VC & PE firms"*. Trang con thật: `/pricing`, `/data`, `/use-cases`, `/lists`, `/changelog`, `api.startupradar.co/docs` | ✅ **ĐÚNG — đây là sản phẩm** |
| startupradar.ai | 000 | curl timeout 20 s (không phân giải/không phản hồi) | ❌ không dùng được |
| startupradar.com | 000 | timeout | ❌ không dùng được |
| startupradar.io | 000 | timeout | ❌ không dùng được |
| startupradar.org | 200 (41.344 B) | `<title>` = *"Home"*. Nội dung: **phòng khảo sát timber frame trước 1900 ở Bristol/Bath**, *"two RICS-registered surveyors"*, *"Reports delivered within 10 working days"* | ❌ **Công ty khác** — không liên quan. Thêm nữa đây là trang chất lượng thấp: còn nguyên boilerplate CMS (*"Explain what the practice surveys and get the owner to make contact"*, *"so the tenant's links REPLACE the platform ones"*), và câu *"Thousands of teams rely on us daily"* mâu thuẫn với "hai surveyor". Không phải parked, không phải sản phẩm — là site do agency/spam dựng từ template |
| startupradar.net | 200 (92.004 B) | Tiếng Thái: *"Startupradar ข่าวสตาร์ทอัพ เงินทุน VC ดีลร่วมทุนล่าสุด"* — *"Starupradar · Detecting the Next Unicorn"*, tin gọi vốn, case study Reddit IPO / WeWork IPO / OpenAI IPO | ❌ **Media khác** — trang tin startup Thái Lan |

**Kết luận xác nhận:** StartupRadar **có tồn tại như sản phẩm**, domain thật là **`startupradar.co`**. Ba domain 200 còn lại: `.org` = công ty khảo sát nhà (khác hoàn toàn), `.net` = trang tin tiếng Thái (khác hoàn toàn), `.co` = sản phẩm. Sản phẩm **không** dùng các đuôi "đẹp" (.ai/.com/.io) — dấu hiệu một sản phẩm nhỏ, tiết kiệm, không gọi vốn.

**Kiểm chứng chéo nó là thật, không phải trang dựng để lùa:** có OpenAPI spec công khai (`/openapi.json`, 50 KB, 58 endpoint, 48 path, 43 schema), có 10 release note ghi ngày tháng cụ thể từ 01/01/2026 → 12/10/2026, có 10 danh sách startup công khai chứa **công ty thật** (Artus, Chisel, Digbi, Rhythmic, Doings… với domain, thành phố, năm thành lập, quy mô nhân sự), có 4 repo GitHub công khai, và có lịch sử Wayback liên tục **từ 24/09/2022**.

---

## 2. Sản phẩm là gì

### 2.1. Định vị một câu

> **"Autonomous deal-sourcing agents for venture capital": bạn khai báo luận điểm đầu tư (thesis) một lần, agent tự quét 850+ nguồn 24/7 và đẩy startup phù hợp vào inbox/CRM/Slack — không phải đi tìm."**

Nguyên văn homepage: *"We're not building a better database. We're building autonomous agents that source deals while you sleep."* và *"Everyone else builds databases you have to search. We build agents that find."*

Định vị này được dựng **đối lập trực diện** với Crunchbase/Harmonic/Dealroom, không phải đối lập với công cụ outreach:

> *"When a startup surfaces on Harmonic, Crunchbase, or LinkedIn, the best investors have already reached out. You're competing for attention, not discovering."*

### 2.2. Bán cho ai

| Thuộc tính | Giá trị |
|---|---|
| Người mua | **Quỹ VC / PE**, đặc biệt quỹ nhỏ–vừa **không có team data in-house** |
| Người dùng | Partner/Principal/Associate làm sourcing; có phân quyền theo tổ chức, leaderboard theo team (v2.0.0 "Team ranking page") |
| Địa bàn | Gốc **châu Âu/DACH** (Karl Lorey ở Berlin, ex-CTO First Momentum — quỹ VC Đức). Vẫn bán "850+ nguồn toàn cầu", có data feed cho DACH, Nordics, UK, Đông Nam Á, LATAM |
| Quy mô khách | *"In private beta with leading VC & PE firms"*, *"Trusted by select European VCs"* — **không nêu tên một khách nào** |
| Đối thủ họ tự nhận | Harmonic, Crunchbase, Dealroom, PitchBook, Tracxn, LinkedIn (5 trong số này vừa là "đối thủ" vừa nằm trong danh sách **integration**) |

Câu định vị bán hàng đáng chú ý: *"Enterprise-grade intelligence, startup-friendly pricing. The technology that powers top-tier funds, now accessible to everyone."* → bán **dân chủ hoá công cụ của quỹ lớn cho quỹ nhỏ**. Đây là wedge hợp lý: quỹ 20–200 triệu USD không đủ tiền nuôi data team như EQT Motherbrain.

### 2.3. Sản phẩm gồm hai nửa rõ rệt (rất quan trọng)

Đây là điều dễ đọc sai nhất. StartupRadar **không phải một sản phẩm**, mà là **hai sản phẩm bán cho cùng một người mua**:

| Nửa | URL | Bán gì | Đơn vị giá trị |
|---|---|---|---|
| **Agent app** (front-end) | `/` , `/app` | Radar theo thesis, chấm điểm 1–5★, feed ứng viên, CRM sync, team ranking, digest | "deals/tháng" |
| **Data layer** (back-end, bán riêng) | `/data` | REST API + data feed (JSON/Parquet/CSV qua S3) + custom pipeline | "requests/ngày", "bảng/dataset" |

Nửa thứ hai là **nghề gốc** của họ (xem §4.1), và nó vẫn đang bán song song: *"Data Products: Real-time API · Data Feeds · Custom Solutions"*, kèm 11 data feed đóng gói sẵn theo thesis với bộ lọc kiểu `ml:fundability > 0.7`. Nói cách khác: **agent app là lớp trình diễn (demo) của một công ty bán dữ liệu**. Đây là chiến lược "hedge" rất đáng học: nếu app không bán được cho VC, vẫn bán API/feed cho quỹ hoặc cho bên thứ ba.

---

## 3. Giá

### 3.1. Giá thật: **KHÔNG CÔNG KHAI** (đã kiểm 4 năm lịch sử)

Trang `/pricing` hiện tại (30/11/2026) có **đúng 4 bậc, không một con số tiền nào**, mọi CTA là *"Request Access"*:

| Bậc | Quyền truy cập | Hạn mức | Hỗ trợ | Giá |
|---|---|---|---|---|
| **Basic** | API access | **60 requests/ngày** | Email | *"Request Access"* — không nêu giá |
| **Standard** | Full API access | **3.600 requests/ngày** | Email | *"Request Access"* |
| **Unlimited** | Full API access | Không giới hạn | Direct support | *"Request Access"* |
| **Custom** | Full API access + **custom ML models** + workflow integration | Không giới hạn | Direct support | *"Request Access"* |

Đã grep toàn bộ HTML trang pricing: **không có** `$`, `€`, `EUR`, `USD`, `/mo`, `per month`, `monthly`. Không có bảng so sánh giá, không có toggle tháng/năm.

**Kiểm chứng bằng Wayback (9 bản lưu `/pricing`, 21/03/2023 → 05/05/2026):**

| Bản lưu | Nội dung | Giá |
|---|---|---|
| 21/03/2023, 04/06/2023, 23/09/2023 | Basic 60 req/ngày · Standard 3600 req/ngày · Unlimited · Custom (custom ML model + workflow integration) — CTA *"Get Quote"* | **Get Quote** |
| 06/02/2025, 27/04/2025, 15/08/2025, 05/09/2025, 23/10/2025 | **Y hệt 4 bậc, y hệt hạn mức**, CTA *"Get Quote"* | **Get Quote** |
| 05/05/2026 | (bản nén zstd, không giải được — **chưa kiểm chứng**) | — |
| 30/11/2026 (live) | **Y hệt 4 bậc, y hệt hạn mức**, CTA đổi thành *"Request Access"* | **Request Access** |

→ **Bậc giá và hạn mức API không đổi trong 3,5 năm; chỉ đổi chữ CTA.** Không có giá niêm yết, kể cả trước khi có "agent". Đây là **giá theo báo giá (sales-led / quote-based)**, không phải self-serve.

### 3.2. Freemium: **CÓ**, nhưng không phải freemium của app

Hai bằng chứng độc lập:

1. Trang `/lists/<slug>` có CTA: **"Get free access"** + dòng phụ **"Free forever · No credit card"** — dẫn tới `/auth/login?returnTo=/lists/...`.
2. Bậc **Basic = 60 requests/ngày** — mức này trên thực tế là bậc dev/miễn phí: đủ để tích hợp thử, không đủ để vận hành. Nó tồn tại từ 2023 và không có giá.

Nhưng freemium **bị chặn sau đăng nhập**: nội dung công khai chỉ là *tên + tagline + thành phố + năm + quy mô nhân sự*; phần có giá trị (*"detailed profiles, growth metrics, and agent insights"*) nằm sau cổng *"Get free access"*. Đăng nhập bằng **Auth0** (tenant `startupradar-prod.eu.auth0.com` — enterprise SSO sẵn sàng cho khách quỹ).

**Đường vào vẫn rất thủ công:** nút "Request Access"/"Request Demo" trỏ về một form **Kit/ConvertKit** (`startupradar.kit.com/449fbefe08`, tiêu đề *"Get 10x more dealflow with data-driven scouting"*, © 2020, ký tên *"Karl Lorey — Founder, Startup Radar"*). Không có CRM bán hàng, không có đội sales. Đây là dấu hiệu **công ty 1–3 người**.

### 3.3. VC trả bao nhiêu/tháng? — **chưa kiểm chứng**

Không có một con số công khai nào. Không được bịa. Những gì **suy ra được** (ghi rõ là suy luận):

- Đơn vị bán là **hạn mức request API**, không phải "seat" → họ định giá theo **lượng dữ liệu tiêu thụ**, không theo số người dùng. Phù hợp với một công ty bán data layer.
- Có bậc "Custom" với *custom ML models* → deal lớn nhất là **hợp đồng dự án**, không phải subscription.
- Không có bảng giá sau 3,5 năm + vẫn "private beta" + form Kit = **giá đang được định riêng cho từng khách**, và rất có thể chưa có khách trả tiền đều.

Nếu cần benchmark cho RIGHTLY: dùng số **giả thuyết** của chính RIGHTLY (`PRD.md` §11: Solo $79 · Growth $199 · Team $399) làm mốc so sánh, không dùng số của StartupRadar vì không có.

---

## 4. Agent & dữ liệu

### 4.1. Bằng chứng lịch sử: "agent" là **lớp định vị mới khoác lên pipeline cũ**

Đây là phát hiện quan trọng nhất của báo cáo này. Dựng lại timeline từ Wayback + changelog:

| Thời điểm | Sản phẩm tự mô tả | Định vị | Bằng chứng |
|---|---|---|---|
| **24/09/2022** | *"Europe's startup ecosystem in one API"* — *"An API to find startups earlier than everyone else"*. *"Monitoring of **850+** websites and startup platforms"*. Footer: **"© 2022, Lorey Ventures"**, *"Built with ❤ in Berlin"*, *"Powered by apistemic"* | **Bán API dữ liệu**. Không có agent, không có rating, không có feed cá nhân hoá | Wayback `20220924164002` |
| **29/11/2023** | *"Monitoring of **1553+** websites"*. Nav có *Pricing / Request Demo*. Footer: **"© 2023, Apistemic GmbH"** | Vẫn API. **Cam kết cốt lõi lúc này: *"Since no data is fed back into our systems, your insights, algorithms, and expertise stay in-house."*** | Wayback `20231129141406` |
| **23/10/2025** | Vẫn *"An API to find startups earlier than everyone else"*, *"1553+ websites"*. Footer liệt kê **đúng tên các feed sẽ thành "agent" sau này**: `New Dealflow · Anti-Dealflow · Top · Trending · Just Launched · First Look · Second Chance` | API + feed tĩnh | Wayback `20251023031121` |
| **01/01/2026** | **v2.0.0 — "StartupRadar v2 Launch"**. Changelog ghi nguyên văn: *"A complete homepage overhaul with **'Autonomous Agents' positioning across 11 sections**"* | **Đổi định vị sang agent**, thêm rating 1–5★, radar, leaderboard, dark mode | `/changelog` |
| 09/02 → 12/10/2026 | 8 release nữa: public lists (2.1.0) · recommendation modes + explanation (2.2.0) · search rebuild (2.3.0/2.3.1) · **CRM sync** (2.4.0) · top candidates (2.5.0) · release notices (2.5.1) · **seeding + team/API keys** (2.6.0) · candidate mix (2.6.1) | Hoàn thiện dần app | `/changelog` |

**Hai kết luận cứng:**

1. **Tên feed và endpoint "agent" đã tồn tại trước khi có chữ "agent".** Bảy cái tên trong footer 23/10/2025 khớp **từng chữ** với 7 endpoint trong OpenAPI hiện tại (`/discovery/platforms/startupradar/{new-dealflow, anti-dealflow, top, trending, just-launched, first-look, second-chance}`). Định vị đổi, máy không đổi.
2. **Sản phẩm đảo ngược chính cam kết cũ của mình.** 2023: *"no data is fed back into our systems"* (một chiều, vì lợi cho khách). 2026: homepage vẫn quảng cáo *"One-way data flow: we send data to you, never the other way"* — **nhưng** v2.4.0 thêm CRM sync chế độ **pull** (*"Pull companies from your CRM into a radar… so recommendations learn from your dealflow"*) và toàn bộ mô hình học dựa trên **rating + lịch sử deal của khách**. Tức là dữ liệu **có** chảy ngược vào hệ thống. Đây là mâu thuẫn giữa marketing và sản phẩm, không phải mâu thuẫn trong code.

### 4.2. Agent làm gì **thật** — đọc từ OpenAPI, không đọc từ marketing

OpenAPI công khai (`api.startupradar.co/openapi.json`, title *"StartupRadar API alpha"*) là bằng chứng mạnh nhất vì nó là **hợp đồng máy–máy**, không phải copy quảng cáo. Cấu trúc thật:

**(a) Tầng thu thập (crawler) — tự trị thật, không cần người:**

```
GET /sources                      → danh sách nguồn (domain, name, category, subcategory)
GET /web/domains/{domain}/homepage|text|pages|socials|whois
GET /web/domains/{domain}/links/domain-links | domain-backlinks   ← đồ thị liên kết
GET /web/domains/{domain}/similar                                  ← similarity score
POST /web/domains/{domain}        → "request a domain to get indexed"
```
Đây là **hạ tầng crawl + index + entity resolution** thật: có whois (ngày đăng ký domain → phát hiện công ty mới), có đồ thị backlink (ai link tới ai), có trang/raw text, có socials. `POST /web/domains/{domain}` nghĩa là bất kỳ domain lạ nào cũng được đưa vào hàng đợi index — đúng kiểu "agent tự đi tìm".

**(b) Tầng phát hiện (discovery feeds) — tự trị một phần:**

| Endpoint | Nghĩa | Mức tự trị |
|---|---|---|
| `/discovery/platforms/startupradar/new-dealflow` | công ty khớp sở thích của bạn | tự động, dựa trên lịch sử |
| `/…/anti-dealflow` | **công ty phổ biến NGOÀI sở thích của bạn** | tự động, **cố ý phá bong bóng lọc** |
| `/…/first-look` | **công ty chưa ai từng tìm ra qua startupradar** | tự động, khám phá thuần |
| `/…/second-chance` | **công ty bạn đã chấm điểm, nay tăng độ liên quan** | tự động, chấm lại |
| `/…/just-launched` | vừa ra mắt | tự động |
| `/mentions/{academia,accelerators,news,investors}` | công ty được trường/accelerator/báo/nhà đầu tư nhắc | tự động |
| `/organizations/{id}/competitors` | đối thủ cạnh tranh | tự động |

**(c) Tầng phán đoán (recommendation) — đây là "agent" thật sự, và nó là recommender, không phải LLM agent:**

```json
RecommendationModel (required: TẤT CẢ)
  domain: string
  priority: number        ← điểm ưu tiên
  mode: RecommendationMode
  mode_label: string      ← nhãn hiển thị ("Best fit")
  explanation: string     ← lý do được đề xuất

RecommendationMode (enum 10 giá trị):
  auto · best · popular · contrarian · contrarian-org · early
  · organization-relevance · global-relevance · active-learning · revisit
```
`active-learning` và `contrarian`/`early` trong enum là **dấu vân tay của một hệ recommender/learning-to-rank có exploration policy (bandit)**, không phải của một LLM agent biết lập kế hoạch. `EntrySort` có `rating-decayed` — *"ratings decay with a half-life of half a year"*: hàm suy giảm theo thời gian, cũng là recsys kinh điển.

`ListModel` có `recommendation_count` và `top_recommendation_count`, mô tả nguyên văn: *"recommendation_count: recommendations whose domain has no entry in the list; **top_recommendation_count: the subset predicted to be rated highly**"* → họ **dự đoán rating của người dùng** (ngưỡng 4★, theo v2.5.0: *"companies your agents expect you to rate four stars or better"*).

**(d) Tầng học — bằng chứng tính năng, không chỉ marketing:**

- Marketing: *"Real ML models trained on your evaluations. Not keyword matching, but semantic understanding that improves with every rating you make."*, *"Continuous retraining"*.
- Tính năng đối chiếu được: `POST /lists/{slug}/entries` nhận `{domain, rating}`; `PUT /lists/{slug}/entries/{entry_id}` nhận `{rating}`; `PUT /lists/{slug}` sửa list; `EntrySort` có decay; `active-learning` là mode phục vụ; v2.6.0 thêm **"Seed a radar with companies you know"** (giải cold-start bằng cách bắt người dùng chấm vài công ty quen trước); v2.6.0 thêm **tìm lại evaluation cũ** (*"check whether a company was already rated"*); v2.6.1 sửa *"Radars again mix best matches with early-stage and less obvious companies"* → **exploration/exploitation thật, có bug và có fix**.
- Kết luận: vòng học **có thật ở mức sản phẩm** (rating → model → candidate mix → rating), nhưng **tuyệt đối không phải "agent tự trị"**. Đó là **supervised learning trên nhãn do người dùng tạo**, cộng thêm vài heuristic exploration.

**(e) Agent **KHÔNG** làm gì — quan trọng cho RIGHTLY:**

| Việc | Có? | Bằng chứng |
|---|---|---|
| Tự gửi email cho founder | **KHÔNG** | Không có endpoint nào về email/sequence/outreach trong 58 endpoint. `/use-cases` viết: *"Automatically approach startups — **Integrate with your CRM to reach out** to startups as soon as they appear."* Tức automation **dừng ở CRM**; người bấm gửi. Delivery là *"inbox, CRM, or Slack"* — không phải "gửi thay bạn" |
| Tự viết báo cáo phân tích | **Một phần, rất nhẹ** | Chỉ có `explanation` (1 câu/lý do mỗi ứng viên), `mode_label`, và "agent insights" trên thẻ công ty trong `/lists` (bị chặn sau đăng nhập). **Không có** endpoint report/hypothesis/memo. Đối chiếu: RIGHTLY có `hypothesis_run` + báo cáo một trang — RIGHTLY **làm nhiều hơn** ở khoản này |
| Tự quyết định "đi tìm chủ đề X" | **KHÔNG** | Không có planner/agent-run log. "Thesis" do người khai báo; agent chỉ lặp crawl + xếp hạng. Cái "tự" duy nhất là **crawl không cần truy vấn** — đây là điểm khác biệt UX thật, không phải tự trị nhận thức |
| Tự liên hệ, tự đàm phán, tự đầu tư | **KHÔNG** | Không có gì |

### 4.3. Dữ liệu & moat

**Nguồn: tự thu (self-crawled), gần như chắc chắn không mua license.** Bằng chứng:

- `/data` liệt kê **6 nhóm nguồn với sản lượng/tuần** — đây là số vận hành, không phải số marketing: *Launch platforms 2.500/tuần · Developer platforms 15.000/tuần · Funding data 800/tuần · Accelerators & Incubators 500/tuần · News outlets 3.000/tuần · Company data 50.000/tuần*.
- Quy mô: **20M+ organizations · 150M+ domains · 100M+ embeddings · 1B+ similarity pairs · 850+ sources · 500k+ pages/day**.
- Kiến trúc tự mô tả: *Continuous Sync · Semantic Embeddings (transformer) · Entity Resolution (dedupe, cross-source linking) · Historical Snapshots · Privacy-First*.
- Repo GitHub công khai của họ **chính là hạ tầng đó**: `startupradar/transformers` (*"pipelines and transformers to turn startup domains into huge dataframes filled with training data"*, push 29/03/2026), `startupradar/ingestion` (*"framework to integrate StartupRadar's data into your systems (CRM, Spreadsheets, Task Managers)"*), `demo-find-similar-startups` (*"Find similar startups with our API and OpenAI's embeddings"*, 26★).
- Người sáng lập có **thư viện scraping riêng nổi tiếng**: `lorey/mlscraper` (*"Scrape data from HTML websites automatically by just providing examples"*) — **1.384★**. Đây là người **tự viết crawler**, không phải người đi mua data.
- Không có chỗ nào trên site nói "dữ liệu từ Crunchbase/PitchBook". Dealroom/Crunchbase/PitchBook/Tracxn xuất hiện ở mục **Integrations** (cùng chỗ với Affinity, Slack, Zapier) → nhiều khả năng là **connector đẩy dữ liệu sang**, không phải nguồn mua vào. **Chưa kiểm chứng 100%** (xem §8).

**Moat thật nằm ở đâu:**

| Lớp | Có phải moat? | Đánh giá |
|---|---|---|
| Crawler 850+ nguồn, 500k trang/ngày | **Có, nhưng moat yếu dần** | Tốn 3–4 năm để dựng (từ 2022), nhưng là *public web* — ai có tiền cũng crawl được. Không độc quyền |
| Entity resolution + đồ thị 1B similarity pairs | **Moat trung bình** | Khó copy, nhưng Harmonic/Dealroom có bản tốt hơn với đội 50 người |
| **Nhãn rating của từng quỹ (per-tenant preference data)** | **Moat mạnh nhất** | Không copy được; chỉ tích luỹ theo thời gian; tạo switching cost thật. Đây là lý do họ **buộc** phải bỏ cam kết "một chiều" |
| Định vị "agent" | **Không phải moat** | Là ngôn ngữ; Harmonic/Dealroom copy trong 1 quý |
| Quan hệ với quỹ châu Âu (First Momentum alumni) | Moat phân phối | Thật nhưng nhỏ, phụ thuộc 1 người |

**Điểm yếu cấu trúc của moat:** toàn bộ giá trị nằm ở **dữ liệu public + nhãn riêng của khách**. Nhãn chỉ có sau khi khách dùng nhiều tháng → **cold-start nặng** (nên mới phải thêm "Seed a radar with companies you know" ở v2.6.0). Và nhãn của khách A không dùng được cho khách B (mỗi quỹ một thesis) → **không có network effect**, chỉ có switching cost.

### 4.4. Vài chi tiết vận hành đáng chú ý (vì chúng lộ ra sự thật về "tự trị")

- 10 danh sách công khai: **1 hoàn thành** (Cursor for PMs — 33 công ty, 10 hiển thị, *"avg growth YoY -18%"*, *"top city San Francisco"*, *"3 of 10 growing fast"*, cập nhật **04/02/2026**), **9 danh sách ghi "Scouting in progress"** — tức agent đang chạy dở. Đây là bằng chứng agent **có** sản xuất ra thứ kiểm chứng được.
- Nhưng danh sách đã "hoàn thành" vẫn ghi cập nhật 04/02/2026 và **không thấy dấu hiệu quét lại** 9 tháng sau → tuyên bố *"continuously monitored"* trên trang `/lists` **chưa được chứng minh**.
- Homepage nói *"We crawl **100k+ pages daily"*; `/data` nói **500k+/day**. Hai con số lệch 5 lần trên cùng một site — hoặc là một trong hai sai, hoặc là "pages crawled" vs "pages processed".
- 2022: **850+** nguồn → 2023: **1553+** nguồn → 2026: **850+** nguồn "curated". Số nguồn **giảm** giữa đường. Cách đọc có lợi cho họ: "curated" (chọn lọc) thay vì "tracked" (đếm hết). Cách đọc bất lợi: họ thu hẹp phạm vi.
- Auth0 + team settings + API keys tự quản (v2.6.0) + RBAC theo tổ chức → hạ tầng **sẵn sàng cho enterprise**, dù bán hàng vẫn bằng form Kit.

---

## 5. Bốn câu then chốt

| # | Câu hỏi | Trả lời | Bằng chứng (không suy diễn) |
|---|---|---|---|
| **1** | **Có phán đoán không?** (score + lý do + gắn với ngữ cảnh) | **CÓ** | `RecommendationModel` bắt buộc đủ 3 trường: `priority` (số) + `mode_label` (nhãn, vd "Best fit") + `explanation` (lý do). v2.2.0: *"Each candidate shows its serving mode and a short explanation, so you know why it was surfaced before you rate it."* Phán đoán gắn ngữ cảnh: `top_recommendation_count` = *"subset **predicted to be rated highly**"* → dự đoán **rating của đúng người dùng đó**, không phải "chất lượng công ty" tuyệt đối. Thêm `ml:fundability` (0–1) làm điểm tuyệt đối trong data feed |
| **2** | **Có confidence không?** | **KHÔNG** | Không có trường `confidence`/`probability`/`interval` trong 43 schema. `priority` là số không kèm độ tin cậy, không kèm N, không kèm precision. Không có model card, không công bố precision trên holdout, không có trang "độ chính xác". Tuyên bố *"91% startup được theo dõi trước vòng gọi vốn đầu tiên"* là **con số duy nhất kiểu độ chính xác** và nó **không có phương pháp kèm theo** |
| **3** | **Có hành động không?** | **MỘT PHẦN** | Agent **hành động ở phía cung** (tự crawl, tự index, tự dựng list, tự xếp hạng, tự đẩy vào Slack/CRM — không cần người kích hoạt). Agent **không hành động ở phía cầu**: không gửi email, không nhắn founder, không tạo sequence. `/use-cases`: *"Integrate with your CRM to reach out"*. Tức: **agent tự trị trong việc tìm, con người độc quyền việc liên hệ** |
| **4** | **Có vòng học từ outcome không?** | **MỘT PHẦN — học từ *đánh giá*, chưa học từ *kết quả*** | Có: rating 1–5★ → model (*"improves with every rating you make"*, *"continuous retraining"*); `active-learning` mode; `revisit`/`second-chance` (chấm lại khi độ liên quan đổi); `rating-decayed` half-life 6 tháng; v2.4.0 map **deal stage CRM → rating**. **Không có**: trường `outcome`/`won`/`lost` trong bất kỳ schema nào; không có endpoint ghi nhận "đã đầu tư/đã từ chối"; không có vòng học từ **kết quả đầu tư thật** (fund return). Vòng học đóng ở mức **sở thích người dùng**, không đóng ở mức **thành công của quỹ** |

**Đọc gộp 4 câu:** StartupRadar có **phán đoán + lý do** (tốt hơn phần lớn đối thủ), **thiếu confidence** (điểm yếu về niềm tin), **hành động nửa vời** (đúng chủ ý, không phải thiếu năng lực), và **vòng học nửa vời** (học sở thích, không học kết quả). Đây là hồ sơ của một **hệ gợi ý rất tốt**, không phải một **agent tự trị**.

---

## 6. Điểm mạnh/điểm yếu

### 6.1. Điểm mạnh (thật, không phải marketing)

1. **Định vị sắc và có lý.** "Database bạn phải search" vs "agent tìm cho bạn" là trục đối lập đúng, dễ hiểu trong 5 giây, và **đánh trúng nỗi đau thật của quỹ nhỏ**: không có team data, không đủ tiền mua Harmonic/PitchBook, luôn đến sau.
2. **Hai sản phẩm, hai cửa tiền.** Bán agent app cho quỹ + bán API/data feed cho bất kỳ ai. Nếu app không bán được, data layer vẫn sống. Cực kỳ hợp lý cho công ty nhỏ.
3. **Hạ tầng dữ liệu là thật và đã 4 năm.** 20M org / 150M domain / 1B similarity pair / 500k trang/ngày, có OpenAPI, có repo, có whois, có đồ thị backlink. Đây không phải landing page dựng trong 1 tuần.
4. **Chi tiết sản phẩm chất lượng cao, rõ người làm thật:** phím tắt 1–5 để chấm, xác nhận 2 bước, xem trước 3 ứng viên tiếp theo, thống kê phiên, leaderboard nhóm, "seed bằng công ty bạn biết" (giải cold-start), "tìm lại evaluation cũ để biết ai đã chấm", chống double-rating, `as_of` cursor ổn định. Đây là **chi tiết của người đã dùng sản phẩm**, không phải spec copy.
5. **Các mode phục vụ thông minh hiếm gặp:** `contrarian` / `contrarian-org` (cố ý đưa thứ ngoài sở thích), `first-look` (thứ chưa ai tìm ra), `second-chance`/`revisit` (chấm lại), `early` (sớm), `active-learning`. Đa số đối thủ chỉ có "best fit" và "trending".
6. **Minh bạch về giới hạn dữ liệu:** thẻ ghi `coverage`, feed tách theo nguồn, `explanation` cho từng ứng viên.
7. **Không tự gửi outreach.** Đây là lựa chọn thiết kế, và nó **đúng** (xem §7).

### 6.2. Điểm yếu

1. **"Autonomous agents" là ngôn ngữ, không phải kiến trúc.** Không có planner, không có tool-use loop, không có agent-run log, không có báo cáo tự viết. Cái đang chạy là **crawler + embeddings + learning-to-rank + exploration policy** — rất tốt, nhưng gọi nó là "agent" là **đóng gói lại pipeline RAG/recsys**. Rủi ro: Harmonic/Dealroom thêm một nút "AI agent" là xoá sạch khác biệt định vị.
2. **Không có confidence, không có model card.** Với người mua là **quỹ đầu tư** — nghề của họ là **định giá rủi ro** — việc đưa ra `priority` mà không kèm độ tin cậy/precision/N là một lỗ hổng niềm tin nghiêm trọng. Đối chiếu: RIGHTLY đã có `coverage` (provisional/partial/complete) — RIGHTLY **tốt hơn** ở khoản này.
3. **Không công khai giá sau 3,5 năm + vẫn "private beta" + không nêu tên một khách nào + form Kit.** Ba dấu hiệu cộng lại = **chưa chứng minh được willingness-to-pay**. 10 release trong 10 tháng nhưng 0 case study.
4. **Mâu thuẫn marketing vs sản phẩm:** *"One-way data flow: we send data to you, never the other way"* trong khi v2.4.0 **pull** dữ liệu CRM vào và mô hình học từ rating + deal history. Với người mua nhạy cảm về bảo mật dealflow, đây là rủi ro mất niềm tin. Với RIGHTLY, đây là bài học về **tính bền vững của lời hứa định vị**.
5. **Moat dễ bị đè:** dữ liệu là public web; không có network effect; cold-start nặng (nên phải thêm seeding); nhãn của quỹ A không dùng cho quỹ B.
6. **TAM nhỏ và CAC cao:** số quỹ VC châu Âu đủ chuyên nghiệp để trả tiền là vài nghìn, mỗi deal phải gặp partner, và **Harmonic có bậc miễn phí**. Đây có thể là lý do họ phải mở nhánh bán data/API.
7. **Dấu hiệu "agent không thật sự chạy liên tục":** 1/10 list hoàn thành, cập nhật 04/02/2026 rồi đứng; 9/10 list "Scouting in progress" — có thể là đang chạy, cũng có thể là **nhãn trang trí**. Hai con số "100k+ pages daily" vs "500k+/day" lệch nhau trên cùng site.
8. **Số nguồn đi ngược:** 850 (2022) → 1553 (2023) → 850 (2026).

---

## 7. Bài học cho RIGHTLY

Bối cảnh: StartupRadar là **buyer-side** (quỹ tìm công ty để đầu tư), RIGHTLY là **seller-side** (người bán tìm người đang cần). Nhưng **cơ chế** dưới đây chuyển được gần như nguyên vẹn, vì cả hai đều là "radar": *quét nguồn công khai → phán đoán → đưa ứng viên cho một người có thesis riêng*. Khác biệt duy nhất: bên kia là **thesis đầu tư**, bên ta là **ngách + nỗi đau**.

### 7.1. Trả lời thẳng: "agent tự trị" có thực sự là lợi thế?

**Không. Ít nhất ở StartupRadar, "agent tự trị" không phải lợi thế cạnh tranh — nó là (a) lớp định vị và (b) một đặc tính UX thật nhưng nhỏ.**

Ba lý do, có bằng chứng:

1. **Máy không đổi khi nhãn đổi.** Tên feed + endpoint "agent" tồn tại từ trước 01/01/2026 (footer Wayback 23/10/2025 khớp từng chữ với OpenAPI hiện tại). Ngày 01/01/2026 họ chỉ **đổi 11 section của homepage**. Toàn bộ release sau đó là **tính năng recommender** (mode, explanation, seeding, CRM sync), không phải năng lực agent.
2. **Không có vòng tự trị nhận thức nào.** Enum `active-learning` cộng với `rating-decayed` và `top_recommendation_count` = **learning-to-rank có exploration**. Một learner như vậy không "quyết định đi tìm gì", nó chỉ **xếp hạng một tập ứng viên có sẵn**. Muốn có agent thật thì phải có: mục tiêu do agent tự đặt → kế hoạch → gọi công cụ → tự đánh giá → lặp. Không có bất kỳ mảnh nào trong 58 endpoint.
3. **Phần "tự trị" duy nhất có giá trị là: KHÔNG CẦN TRUY VẤN.** Đây mới là thứ đáng học, và nó **không cần LLM agent**. Nó là một thay đổi **kiến trúc sản phẩm**: từ *"người dùng nhập từ khoá → trả kết quả"* sang *"người dùng khai thesis một lần → hệ thống liên tục đẩy ứng viên"*. Đó là **inversion of control**, và nó tạo ra thói quen (habit) + retention, không phải tạo ra trí tuệ.

→ **Kết luận cho RIGHTLY:** đừng xây "agent tự trị" để có nhãn "agent". Xây **zero-query feed** (đẩy thay vì bắt tìm) + **rating làm tín hiệu huấn luyện** + **mode phục vụ đa dạng** + **lý do trên từng ứng viên**. Bốn thứ đó mới là lợi thế, và cả bốn đều **không cần autonomous agent**.

### 7.2. Bài học cụ thể, kèm thay đổi

**[RAD] 1. Zero-query feed: "radar" phải là một thesis đã lưu, không phải một bộ lọc.**
Hiện `PRD.md` §6 bước 4 là "Đọc feed" với bộ lọc làn/ngách/nguồn; `PRD.md` §4 nguyên tắc 4 nói *"Watchlist là trung tâm"* nhưng watchlist là **theo dõi thứ đã biết**, không phải **nhận thứ chưa biết**. StartupRadar đảo ngược: người dùng khai thesis (stage + sector + geography + signals) → hệ thống sinh **radar** có `recommendation_count` và `top_recommendation_count`.
**Thay đổi cụ thể:** thêm bảng `radar` (profile_id, tên, ngách[], làn[], từ khoá nỗi đau[], created_at) + endpoint `GET /radars/:id/candidates`; mỗi radar hiển thị **"N ứng viên đang chờ"** và **"lần cuối có người chấm"** (đúng mẫu v2.5.0). Không cần LLM, chỉ cần truy vấn trên `occurrence` + `score_inputs` đã có. Gắn vào `RAD-023` (mở rộng watchlist thành radar có thesis) và cổng GĐ2 hiện đo "≥ 40% người đăng ký có watchlist" → đổi thành "≥ 40% có **radar**".

**[RAD] 2. Rating 1–5★ là tín hiệu học, không phải "reaction".**
Hiện `PRD.md` §8.2 chỉ có 3 hệ số cứng: `× (1 + 0,3 nếu watchlist)` và `× (0,5 nếu đã đọc)`. Đây là **heuristic cố định**, không học gì, và **không phân biệt** "đọc vì tò mò" với "thấy đúng ngách". StartupRadar dùng rating tường minh (phím 1–5, xác nhận 2 bước) làm **nhãn huấn luyện** và **dự đoán rating** cho ứng viên tiếp theo.
**Thay đổi cụ thể:** thêm `rating` (1–5) trên `occurrence`/`entity` gắn `profile_id`, UI chấm bằng phím 1–5 + Enter, xem trước 3 ứng viên kế, thống kê phiên ("đã chấm N, top deal, điểm trung bình"). Giữ `read_1500` làm **tín hiệu âm yếu** (như hiện tại), không trộn với rating. Hệ quả kiến trúc: `scoring_version` phải tách **điểm tuyệt đối** (như hiện tại, code tính) khỏi **điểm hợp gu** (học từ rating) — xem bài học [LEN] 6.

**[RAD] 3. Mỗi ứng viên phải có một dòng "vì sao được gợi ý".**
StartupRadar: `mode_label` + `explanation`, và v2.2.0 ghi rõ *"so you know why it was surfaced before you rate it"*. RIGHTLY hiện có `coverage` + huy hiệu bằng chứng (`RAD-010`) nhưng **không có lý do xếp hạng**.
**Thay đổi cụ thể:** lưu `rank_reason` (string ngắn) mỗi dòng được phục vụ, sinh từ chính công thức §8.2 — vd *"trong watchlist + xuất hiện 2 giờ trước"*, *"giống 3 thẻ bạn đã chấm 5★"*, *"nỗi đau tăng 3,1× nhưng ít người thấy"*. Hiển thị 1 dòng dưới thẻ. Rẻ: chỉ là template + dữ liệu đã có trong `score_inputs`. Đây là bản mở rộng tự nhiên của `RAD-010` (huy hiệu bằng chứng) sang **huy hiệu lý do**.

**[RAD] 4. Thêm mode "contrarian", "first-look", "second-chance" — chống bong bóng lọc.**
`PRD.md` §8.2 sắp xếp **đơn điệu** theo `điểm × suy_giảm`: người dùng càng đọc một ngách, feed càng chỉ có ngách đó → **bong bóng lọc**, và "Nỗi đau đang lên" sẽ chỉ cho thấy thứ đã nổi. StartupRadar có `contrarian` (phổ biến **ngoài** sở thích), `first-look` (**chưa ai tìm ra**), `second-chance` (**đã chấm, nay tăng liên quan**).
**Thay đổi cụ thể, làm được ngay trên dữ liệu hiện có, không cần nguồn mới:**
- *"Nỗi đau ít người thấy"*: `distinct_authors` thấp–trung bình nhưng `growth` cao và `communities` ≥ 3 → lọc tăng dần, không dựa trên lịch sử đọc.
- *"Xem lại"*: entity người dùng đã ẩn hoặc chấm thấp, nhưng có `occurrence` mới với `score` cao hơn **≥ 1,5×** → đưa lại kèm nhãn "đã đổi". (StartupRadar gọi là `revisit`/`second-chance`; RIGHTLY đã có `change_event` ở §8 cho watchlist — chỉ cần mở cho **thứ người dùng đã bỏ qua**.)
- *"Ngoài ngách"*: 10% slot mỗi feed lấy từ làn/ngách khác có `need_ratio` cao → nhãn "ngoài ngách của bạn".

**[RAD] 5. Cold-start bằng "seed" — chấm vài thứ đã biết trước khi học.**
v2.6.0: *"A new radar first asks you to rate companies you already know"*. RIGHTLY onboarding (`PRD.md` §6) hỏi 2 câu về **bản thân người bán**, không hỏi về **thứ họ quan tâm**.
**Thay đổi cụ thể:** bước onboarding 60 giây: chọn 5 thực thể (sản phẩm/đối thủ/ngách) bạn đã biết → embed → centroid khởi tạo → feed đầu tiên có cá nhân hoá **trước** khi có rating. Dùng `signal_embedding` + `topic_centroid` đã có trong kiến trúc §6.2.

**[RAD] 6. Xem lại danh sách đã chấm — chống chấm trùng, tạo cảm giác "hệ thống nhớ".**
v2.6.0: *"Search a radar's evaluations to check whether a company was already rated. Each evaluation shows who rated it and when, so you know whom to ask."* → với sản phẩm nhiều người, đây là tính năng **phối hợp nhóm**, không chỉ là UX.
**Thay đổi cụ thể:** trang `/evaluations` cho phép tìm theo entity/topic + hiện "ai chấm, khi nào, mấy sao". Chỉ cần thêm index trên bảng đã có.

**[LEN] 7. Tách "chất lượng tín hiệu" khỏi "hợp với thesis của bạn".**
StartupRadar có **hai** thứ riêng: `ml:fundability` (điểm tuyệt đối của công ty, dùng trong data feed) và `priority` (dự đoán **rating của đúng người dùng đó**). RIGHTLY hiện gộp: `score` ở §8.1 là **một** con số vừa là chất lượng tín hiệu vừa là "nổi bật".
**Thay đổi cụ thể cho Lens:** hiển thị **hai** số tách bạch — *"độ mạnh tín hiệu"* (tuyệt đối, không phụ thuộc workspace) và *"hợp với bạn"* (tương đối, học từ outcome của workspace). Điều này cũng sửa được vấn đề `LEN-008` (lý do đọc được) và `LEN-014` (kết quả kỳ vọng): hai số khác nhau thì lý do mới giải thích được. Không đổi thang điểm, chỉ đổi cách trình bày + thêm một thành phần học.

**[LEN] 8. Đừng hứa một tính chất dữ liệu mà sản phẩm sẽ phải vi phạm.**
Đây là bài học **đắt** nhất. StartupRadar 2023 hứa *"no data is fed back into our systems, your insights stay in-house"*; 2026 homepage vẫn hứa *"One-way data flow: we send data to you, never the other way"* — trong khi v2.4.0 pull dữ liệu CRM vào và mô hình học từ rating + dealflow. Họ phải chọn: bỏ lời hứa (mất niềm tin với khách cũ) hoặc bỏ vòng học (mất sản phẩm).
Với RIGHTLY, `BRAND-FOUNDATION.md` dòng 205 đặt *"sản phẩm cố ý không tự gửi"* làm **tài sản định vị**. Đây là lời hứa **bền**, vì nó là **quyết định kiến trúc** (`KIEN-TRUC-NEN-TANG.md` §14: không tự đăng, không tự gửi, không tìm email/SĐT, không để agent ghi outcome) chứ không phải chính sách dữ liệu. Nhưng phải **viết chính xác điều mình giữ được**: *"chúng tôi không gửi email thay bạn, không tìm email/SĐT của người lạ, không tự ghi outcome"* — **không** mở rộng thành *"dữ liệu của bạn không bao giờ được dùng để cải thiện mô hình"*, vì RIGHTLY **sẽ** cần học từ outcome của chính workspace để làm `PIP-021`. Hai câu đó khác nhau, và câu thứ hai sẽ vỡ. **Yêu cầu cụ thể:** trong `BRAND-FOUNDATION.md` phần "không hứa", thêm một dòng cấm mọi câu dạng "dữ liệu một chiều / không dùng dữ liệu của bạn để huấn luyện" trừ khi có cơ chế opt-out thật; thay bằng câu chính xác về hành vi (không gửi, không tìm liên hệ, không ghi outcome).

**[PIP] 9. "Không tự gửi" là lợi thế — có bằng chứng từ một sản phẩm bán cho người có tiền.**
Một sản phẩm **buyer-side** bán cho **quỹ đầu tư** (người sẵn sàng trả tiền cho tự động hoá) vẫn **dừng ở CRM/Slack** và để người bấm gửi: `/use-cases` nói *"Integrate with your CRM to reach out"*, không có endpoint email nào trong 58 endpoint. Đây là **bằng chứng ngoài** rằng ranh giới "agent tìm — người liên hệ" không phải là sự nhút nhát về kỹ thuật, mà là **ranh giới nghiệp vụ đúng**: người nhận phải biết ai đang nói.
**Thay đổi cụ thể:** thêm ví dụ này vào `KIEN-TRUC-NEN-TANG.md` §14 (danh sách điều không được làm) làm **tiền lệ tham chiếu**: *"StartupRadar (VC, $ không công khai, agent tự quét 850+ nguồn) cũng không tự gửi email — họ đẩy sang CRM. RIGHTLY giữ nguyên ranh giới này."* Và trong `PRD-PIPELINE.md` §9, dùng nó để biện minh mô hình bán "hàng đợi + soạn lời" chứ không bán "tự gửi hàng loạt".

**[PIP] 10. Học từ *đánh giá*, đừng tuyên bố học từ *kết quả* khi chưa có.**
StartupRadar nói *"Real ML models trained on your evaluations"* — **đúng và khiêm tốn**: họ chỉ học từ rating + deal stage, **không** có trường `outcome`. RIGHTLY có `outcome` trong `PRD-PIPELINE.md` (tốt hơn họ) nhưng `PIP-021` mới "một phần" và prior chưa có.
**Thay đổi cụ thể:** thêm **model card nội bộ** cho mỗi vòng học (đã đề xuất ở file 06, nay có thêm đối chiếu): `scoring_version`, N nhãn, ngày huấn luyện, precision trên holdout, tỷ lệ nhãn dương. Và **cấm** mọi câu marketing kiểu "AI học từ kết quả của bạn" cho tới khi `PIP-021` chạy thật với N ≥ 200 outcome. Đây chính là chỗ `PIP-025` (hiển thị bằng chứng học) cần: hiển thị **N** và **tỷ lệ**, không hiển thị "AI thông minh".

**[PLT] 11. Xuất bản "danh sách do agent dựng" như tài sản SEO + phễu miễn phí.**
`/lists` của StartupRadar: 10 trang công khai, mỗi trang là **một thesis**, chứa công ty thật + số liệu thật (*avg growth YoY -18%, top city SF, 3/10 growing fast*), phần sâu bị chặn sau *"Get free access · Free forever · No credit card"*. Đây là **content marketing sinh ra từ chính output của pipeline** — chi phí biên gần bằng 0, và mỗi trang là một landing page đúng intent.
`PRD.md` §10 (SEO) đã có route SSR/ISR + ảnh chia sẻ nhưng **chưa có** ý "trang danh sách theo thesis".
**Thay đổi cụ thể:** sinh trang công khai `/danh-sach/<thesis>` từ `topic_week` + `occurrence`, tự cập nhật, vd *"22 công ty logistics đang tuyển AI engineer"*, *"Nỗi đau 'tự động hoá chứng từ' — 47 người đang hỏi"*; phần "ai đang hỏi" (danh tính) **chặn sau đăng ký** — đúng ranh giới `PRD.md` §4 nguyên tắc 7 (miễn phí = tổng hợp, trả phí = từng người). Lợi ích kép: SEO + bằng chứng "hệ thống chạy thật" cho người mới.

**[PLT] 12. Giá: bán theo *lượng dữ liệu*, không theo *ghế*, và đừng công khai giá khi chưa có 10 design partner.**
StartupRadar sau 3,5 năm vẫn **không niêm yết giá**, chỉ có 4 bậc **hạn mức request** (60/ngày → 3.600/ngày → không giới hạn → custom). Hai điều đáng học: (a) đơn vị giá trị là **lượng tiêu thụ**, không phải seat — phù hợp với sản phẩm mà giá trị tăng theo mức độ dùng; (b) **không công khai giá** là chấp nhận được **khi** mỗi deal cần tư vấn, nhưng nó cũng là dấu hiệu **chưa tìm ra giá**.
**Thay đổi cụ thể cho RIGHTLY §11:** giữ giả thuyết $79/$199/$399 nhưng **gắn đơn vị giá trị rõ**: số **giả thuyết/tháng** (đã có) + số **nguồn theo dõi** + số **outcome ghi được**; công khai giá ở dạng "bắt đầu từ" ngay từ design partner thứ 3, vì RIGHTLY bán self-serve (khác StartupRadar bán enterprise). Đừng bắt chước giá kín của họ — họ kín vì bán cho quỹ, ta mở vì bán cho SME/agency.

**[PLT] 13. Ngân sách hạ tầng: 500k trang/ngày là con số *không* cần cho RIGHTLY — và đây là lợi thế.**
StartupRadar phải crawl 850+ nguồn toàn cầu, 20M công ty, vì khách của họ là **quỹ quét toàn thị trường**. RIGHTLY chỉ cần **ngách Việt Nam**: `PRD.md` §10 liệt kê ~10 nhóm nguồn. Đừng lấy con số của họ làm chuẩn (sẽ đốt tiền vô ích). Nhưng **học cách họ đo**: mỗi nguồn có **sản lượng/tuần** và **chi phí/nguồn** (`cost_event` đã có trong kiến trúc). **Thay đổi cụ thể:** thêm vào `RAD-046/047` (chỉ số sản phẩm) một bảng "sản lượng/tuần theo nguồn + chi phí/nguồn" — đúng định dạng `/data` của họ, để biết nguồn nào nuôi feed thật.

### 7.3. Ba điều **không** nên học

1. **Đừng đổi tên pipeline thành "agent" rồi tưởng đã có agent.** StartupRadar làm vậy và nó đang có giá: không có confidence, không có hành động, không có học từ outcome. Nếu RIGHTLY gọi "agent" thì phải chỉ được **chỗ agent tự quyết** — nếu không, gọi đúng tên: *"hệ gợi ý theo dõi thị trường"*.
2. **Đừng bỏ "không tự gửi" để đuổi theo tính năng "agent tự động".** StartupRadar — bán cho người có tiền — cũng không làm. Đây là ranh giới đúng, không phải điểm yếu.
3. **Đừng xây 4 bậc giá API khi chưa có người dùng trả tiền.** Bậc 60/3.600/unlimited/custom là **cấu trúc của một công ty data đã có khách**; RIGHTLY ở GĐ1–2 còn miễn phí hoàn toàn (§11) và cổng GĐ3 là "10–15 design partner chạy thủ công". Sao chép thang giá của họ lúc này là **tối ưu sai thứ tự**.

---

## 8. Chưa kiểm chứng

Ghi rõ để không ai dùng số của báo cáo này như số của StartupRadar:

| # | Điều | Vì sao chưa kiểm chứng |
|---|---|---|
| 1 | **Giá thực tế** của 4 bậc, doanh thu, ARR | Không công khai ở bất kỳ đâu; 9 bản lưu `/pricing` 2023→2026 đều "Get Quote"/"Request Access" |
| 2 | **Số khách trả tiền**, tên khách, quỹ nào | *"In private beta with leading VC & PE firms"*, *"Trusted by select European VCs"* — không nêu tên, không logo, không case study |
| 3 | **Có trả tiền cho nguồn dữ liệu nào không** | Không có bằng chứng mua license (không nhắc Crunchbase/PitchBook như nguồn), nhưng cũng không có bằng chứng **không** mua. Toàn bộ bằng chứng (repo `transformers`/`ingestion`, `mlscraper` của founder, whois, backlink graph) nghiêng mạnh về **tự crawl** — nhưng đây là suy luận |
| 4 | **"91% startup được theo dõi trước vòng gọi vốn đầu tiên"** | Con số marketing, không có phương pháp, mẫu, ngày đo. Không kiểm được nếu không có quyền vào app |
| 5 | **"1.000+ deal/tháng/người dùng"** | Như trên. "Deal" ở đây là *ứng viên được đưa ra*, không phải *deal đã đầu tư* |
| 6 | **Agent có chạy liên tục thật không** (cron? theo yêu cầu?) | Không có log/agent-run công khai. 1/10 list công khai hoàn thành, cập nhật 04/02/2026 rồi đứng; 9/10 ghi "Scouting in progress" — không phân biệt được "đang chạy" với "nhãn trang trí" |
| 7 | **`explanation` là LLM viết hay template theo mode** | Schema chỉ nói là string. Không có mẫu công khai để so |
| 8 | **Có phải agent tự sinh "agent insights" hay do người viết** | Nội dung nằm sau đăng nhập |
| 9 | **Pháp nhân Apistemic GmbH**: mã số đăng ký, địa chỉ, số nhân sự | `apistemic.com` và `/legal` đều trả **HTTP 403 Cloudflare** ("Just a moment…"), kể cả khi giả UA trình duyệt. Chỉ đọc được bản lưu Wayback 2026 (không có thông tin pháp lý chi tiết) |
| 10 | **Quan hệ với First Momentum** (có phải khách hàng đầu tiên không) | Homepage chỉ nói *"Co-founder and former CTO at First Momentum"*. Không có xác nhận First Momentum dùng sản phẩm |
| 11 | **Bản pricing 05/05/2026** (sau khi đổi định vị) | Wayback trả `Content-Encoding: zstd`, môi trường không có module giải nén. Bản 2025-10 và bản live đã đủ để kết luận "không có giá", nhưng bản 2026-05 là **lỗ hổng** trong chuỗi bằng chứng |
| 12 | **`startupradar.ai/.com/.io` có chủ sở hữu khác không** | Chỉ biết là timeout (000) từ môi trường này; không tra được whois (không có công cụ) |
| 13 | **Số "500k pages/day" vs "100k+ pages daily"** | Hai con số mâu thuẫn trên cùng site; không xác định được đâu là số vận hành thật |

---

## 9. Nguồn

Tất cả truy cập **30/11/2026** bằng `curl`/`web_fetch` (web_search hỏng 402). Số trong ngoặc là bằng chứng cụ thể đã đọc.

**Sản phẩm (live):**
1. https://startupradar.co/ — title *"StartupRadar: Autonomous Deal-Sourcing for Venture Capital"*; 91% pre-funding; 1.000+ deal/tháng; 20M+ công ty; 850+ nguồn; *"100k+ pages daily"*; how-it-works 4 bước; 8 use case; 19 integration; *"Built by a Fund CTO — Karl Lorey"*; footer © 2026 Apistemic GmbH
2. https://startupradar.co/pricing — 4 bậc (Basic 60 req/ngày · Standard 3.600 · Unlimited · Custom), **0 con số giá**
3. https://startupradar.co/data — 20M+ org · 150M+ domain · 100M+ embedding · 1B+ similarity pair · 500k+ trang/ngày; 6 nhóm nguồn kèm sản lượng/tuần; 11 data feed với `ml:fundability`; kiến trúc (entity resolution, historical snapshots)
4. https://startupradar.co/use-cases — *"Integrate with your CRM to reach out"*; danh sách integration (Affinity, Salesforce, HubSpot, Pipedrive, Attio, Dealroom, Crunchbase, PitchBook, Tracxn, …)
5. https://startupradar.co/changelog — 10 release: v2.0.0 (01/01/2026, *"'Autonomous Agents' positioning across 11 sections"*) → v2.6.1 (12/10/2026). Chi tiết: rating phím 1–5, queue preview, seeding, CRM sync pull/push, *"predicted to be rated four stars or better"*, *"explanation… why it was surfaced"*, `rating-decayed`
6. https://startupradar.co/lists — 10 list công khai; 1 hoàn thành (33 công ty), 9 *"Scouting in progress"*; *"autonomously sourced and continuously monitored by our agents"*
7. https://startupradar.co/lists/yc-rfs-2026-spring-product-ai — 33 công ty, 10 hiển thị; *"-18% avg growth YoY"*, *"top city San Francisco"*, *"3 of 10 growing fast"*, cập nhật 04/02/2026; CTA **"Get free access · Free forever · No credit card"**; *"agent insights"* bị chặn
8. https://api.startupradar.co/docs + https://api.startupradar.co/openapi.json — *"StartupRadar API alpha"*, 58 endpoint, 48 path, 43 schema; `RecommendationModel{domain, priority, mode, mode_label, explanation}`; `RecommendationMode` enum 10 giá trị (gồm `active-learning`, `contrarian`, `contrarian-org`, `early`, `revisit`); `EntrySort{recent, rating, rating-decayed}` half-life 6 tháng; `ListModel.top_recommendation_count` = *"subset predicted to be rated highly"*; không có endpoint email/outreach/report/outcome
9. https://startupradar.kit.com/449fbefe08 — form ConvertKit (© 2020) *"Get 10x more dealflow with data-driven scouting"*, ký *"Karl Lorey — Founder, Startup Radar"*
10. Client-side auth: redirect tới `startupradar-prod.eu.auth0.com` (Auth0, tenant EU)

**Lịch sử (Wayback):**
11. https://web.archive.org/web/20220924164002/https://startupradar.co/ — *"Europe's startup ecosystem in one API"*, 850+ website, © 2022 **Lorey Ventures**
12. https://web.archive.org/web/20231129141406/https://startupradar.co/ — *"Monitoring of 1553+ websites"*, © 2023 **Apistemic GmbH**, **"no data is fed back into our systems"**
13. https://web.archive.org/web/20251023031121/https://startupradar.co/pricing — 4 bậc y hệt bản live, CTA *"Get Quote"*; footer liệt kê feed `New Dealflow · Anti-Dealflow · Top · Trending · Just Launched · First Look · Second Chance`
14. https://web.archive.org/web/20230923143000/https://startupradar.co/pricing — cùng 4 bậc, *"Get Quote"*
15. CDX index `startupradar.co` — 41 bản lưu liên tục 24/09/2022 → 19/07/2026; `/pricing` có 9 bản lưu 2023→2026
16. https://web.archive.org/web/2026/https://apistemic.com — Apistemic: *"Intelligence powered by data"*, sản phẩm: logos API, Similar Websites, Competitor Search (coming soon), dịch vụ Market Intelligence / Quantitative VC / Model Development
17. https://web.archive.org/web/20251023031121/https://startupradar.co/pricing (footer 2023) — *"© 2023 Apistemic GmbH"*, *"Built with ❤ in Berlin"*

**Người sáng lập & công ty:**
18. https://karllorey.com — *"Karl Lorey: Founder, Builder, Investor"*; dự án: `slembed`, `Evalry`, `stimme`, **apistemic logos**
19. https://github.com/startupradar — 4 repo công khai: `transformers` (pipeline domain → dataframe huấn luyện, push 29/03/2026), `ingestion` (đưa data vào CRM/sheets/task manager), `demo-find-similar-startups` (embedding + similar, 26★), `data-challenge`
20. https://api.github.com/users/lorey — Berlin; 37 repo; `mlscraper` 1.384★ (*"Scrape data from HTML websites automatically by just providing examples"*); `socials` 56★; `social-media-profiles-regexs` 656★; bio *"Data and VC. ML, Crawling, Scraping."*
21. https://apistemic.com + /legal — **HTTP 403 Cloudflare**, không đọc được (ghi ở §8 #9)

**Domain đối chứng:**
22. https://startupradar.org — phòng khảo sát timber frame Bristol/Bath, *"two RICS-registered surveyors"* (không liên quan)
23. https://startupradar.net — *"Startupradar ข่าวสตาร์ทอัพ เงินทุน VC"*, *"Starupradar · Detecting the Next Unicorn"* (media Thái Lan)
24. `startupradar.ai` / `.com` / `.io` — HTTP 000, curl timeout 20 s

**Đối chiếu RIGHTLY (đọc, không sửa):** `PRD.md` §4, §6, §8.1–8.2, §10, §11, §12 · `PRD-LENS.md` LEN-008, LEN-014 · `PRD-PIPELINE.md` PIP-021, PIP-025 · `KIEN-TRUC-RADAR.md` §1, §5.3, §6, §7.1 · `KIEN-TRUC-NEN-TANG.md` §14 · `KIEN-TRUC-PIPELINE.md` (dòng 399) · `BRAND-FOUNDATION.md` (dòng 205)

---

*Báo cáo này chỉ ghi một file. Không sửa PRD/BRAND/KIẾN-TRÚC/YEU-CAU/scripts, không chạy git.*
