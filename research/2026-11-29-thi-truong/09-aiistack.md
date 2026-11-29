# AIIStack

**Ngày:** 30/11/2026 (giờ Việt Nam) · **Người làm:** aiistack (subagent) · **Trạng thái:** bằng chứng sơ cấp — đọc trực tiếp trang sản phẩm, `/pricing`, `/faq`, `/terms-of-service`, `/privacy-policy`, `robots.txt`, `sitemap.xml`, HTML gốc, và Wayback trong phiên này
**Câu hỏi chiến lược:** AIIStack là sản phẩm gì, bán bằng cách nào, và nó dạy RIGHTLY điều gì về **tổ chức danh mục + kiếm tiền từ tri thức thị trường**?
**Quy ước:** mọi khẳng định có URL ở §9. Số liệu không đọc được ghi **"chưa kiểm chứng"**. Suy luận có tính toán ghi rõ **"suy luận"** kèm phép tính. Không suy ra "không tồn tại" từ "không tìm thấy".

> **Sửa lỗi trạng thái của tài liệu trước:** `SWOT-PESTEL-RADAR-HAI-CHIEU.md` §223 và `DANH-GIA-TOAN-SAN-PHAM-RIGHTLY.md` §222 xếp AIIStack vào nhóm *"chưa xác minh được giá/tính năng (web search không khả dụng)"*. **Nay đã xác minh đầy đủ bằng nguồn sơ cấp.** Hai tài liệu đó **không sửa** (theo yêu cầu nhiệm vụ) — nhưng mọi nhận định về AIIStack trong chúng nên được thay bằng file này.

---

## 1. Xác nhận & nguồn

### 1.1. Kết luận xác nhận: **đúng sản phẩm**, không phải domain trùng tên

`aiistack.com` **là** sản phẩm AI-startup thật: **"AIIStack Intelligence — Source-backed company intelligence for teams building in AI"**. Trang trả HTTP 200, có nội dung thật (không phải trang đỗ, không phải JS rỗng).

**Chi tiết kỹ thuật đáng ghi:** `https://aiistack.com` → **308 redirect** sang `https://www.aiistack.com`. `web_fetch` báo lỗi *"cross-origin redirect … is not followed automatically"* — nên nếu ai đó fetch `aiistack.com` không có `www` và thấy lỗi, **đó là lỗi công cụ, không phải site chết**. Phải fetch `www.`.

### 1.2. Các biến thể đã kiểm (theo yêu cầu)

| Host | HTTP | Kết luận |
|---|---|---|
| `https://aiistack.com` | 308 → `www` | ✅ **là sản phẩm** |
| `https://www.aiistack.com` | 200 | ✅ **là sản phẩm** — dùng làm nguồn chính |
| `aiistack.ai` · `aiistack.io` · `aiistack.co` | **000** (không phân giải DNS) | Không tồn tại |
| `ai-stack.com` | 200 nhưng **thân trang rỗng** (0 ký tự text) | Không xác định được nội dung — **không liên quan**, không dùng |
| `theaistack.com` | 000 | Không tồn tại |

⇒ Không cần tìm `ai-istack` / "the ai stack" nữa: `.com` đã là sản phẩm. **Tên đúng viết là "AIIStack"** (hai chữ I), thương hiệu hiển thị "aiistack" chữ thường.

### 1.3. Phát hiện quan trọng nhất về nguồn gốc: **đây là một cú pivot từ directory**

Wayback CDX cho thấy domain hoạt động từ **12/2024**, và nội dung **đã đổi hẳn bản chất**:

| Mốc lưu trữ | Tiêu đề | Bản chất |
|---|---|---|
| **2024-12-11** | *"Get your best AI Tools \| AI STACK Tools Directory"* | **Directory liệt kê AI tool**. Có nút `Submit`, `Startup`, phân loại `text-writing / image / video / code-it / voice / business / marketing / ai-detector / chatbot / design-art / life-assistant / 3d / education / prompt / productivity / other`. Nguyên văn: *"AI tools list are updated daily. **It's free to submit here to enhance your SEO now**"* |
| **2026-02-11** | *"Discover the best trending AI Tools — Your Gateway to AI Innovation"* | Vẫn là directory (`Discover / Submit / Spotlight / Featured`). Ví dụ mục: UPSCGEEKS, TutorPilotAI, Interviews Vector, Sora |
| **2026-09 → 11** | *"AIIStack Intelligence — Know what your AI market will do next"* | **Company intelligence**: 27 hồ sơ công ty, score, leaderboard, AI visibility, launch tracker, workspace, alert. **"No paid ranking"** |

**Đây là cùng một domain, cùng thương hiệu, gần như chắc chắn cùng người vận hành** (tên file logo `ai-stack-high-resolution-logo.png` giữ nguyên từ thời directory) — *suy luận, độ tin cậy cao, danh tính người vận hành chưa kiểm chứng*.

**Ý nghĩa:** AIIStack không phải "một công ty intelligence từ đầu". Nó là **một directory SEO đã được đập đi xây lại thành sản phẩm intelligence trong khoảng 7–9 tháng (02/2026 → 09/2026)**. Đây chính là câu chuyện RIGHTLY cần học: xem §7.3.

### 1.4. Những gì đã đọc trực tiếp

| URL | HTTP | Cho biết gì |
|---|---|---|
| `/` | 200 | Định vị, 3 score mẫu, market map, FAQ rút gọn, footer |
| `/pricing` | 200 | **4 gói + giá thật** (mục §3) |
| `/faq` | 200 | Methodology: source/capture date/confidence, "không bán rank" |
| `/companies` | 200 | **"27 companies matching this view"**, 9 filter market |
| `/companies/elevenlabs` | 200 | Hồ sơ đầy đủ nhất: scorecard, timeline, coverage, pricing posture, HN |
| `/companies/aider` | 200 | Hồ sơ **rỗng**: 0 facts, 0 activity, không score, không market |
| `/markets` | 200 | **"9 live market maps"** + số công ty từng map |
| `/leaderboards` | 200 | **"Tracking 27 companies across 7 governed markets"**, **"15 companies with sufficient evidence"**, bảng 15 hạng |
| `/visibility` | 200 | Panel 5 prompt, **"No provider answer has been captured yet"** |
| `/launches` | 200 | **"Funding: 0 sourced"**, **"Product moves: 0 sourced"**, timeline toàn GitHub release |
| `/discussions` | 200 | **3.684** bản ghi HN, **14** công ty, **"Latest new record seen 8w ago"**, 185 trang |
| `/terms-of-service` | 200 | **Billing bị chính họ khoá** (§3.2) |
| `/privacy-policy` | 200 | **Stack + nguồn dữ liệu** (§4.1) |
| `/robots.txt` | 200 | Chặn `/app /alerts /api /claim`; **cho phép GPTBot/ClaudeBot** đọc |
| `/sitemap.xml` | 200 | **27** URL công ty, **24** URL compare, `lastmod` hàng loạt |
| `/register` | 200 | Free tier mở |
| `/app` | 307 → `/login` | Workspace cần đăng nhập |
| `/about` · `/blog` | **404** | Không có trang giới thiệu, không có blog |
| `x.com/aiistack` | **404** *"User Profile Not Found"* | **Link X ở footer là link chết** |
| `youtube.com/@aiistack` | 200 | Kênh tồn tại (tiêu đề "aiistack"); **số video/người theo dõi chưa kiểm chứng** |

---

## 2. Sản phẩm là gì

### 2.1. Định vị một câu

> **AIIStack là "bảng điều khiển tình báo công ty AI": biến tín hiệu công khai rời rạc (release GitHub, thảo luận Hacker News, giá niêm yết) thành hồ sơ công ty có nguồn, có điểm, có độ tin cậy, để team AI biết đối thủ vừa làm gì và mình nên làm gì tiếp.**
>
> Nguyên văn homepage: *"AIIStack turns fragmented public signals into source-backed company intelligence: competitor moves, AI visibility, market momentum, and the next action worth taking."*

**Bán cho ai** (theo chính `/pricing`):
- **Pro $129/tháng** → *"founders, PMMs, and growth leads tracking a market"* — người làm sản phẩm/marketing ở startup AI.
- **Team $499/tháng** → *"AI teams operating on shared intelligence"* — team 5 người.
- **Enterprise** → *"VCs, strategy, and larger organizations"* — quỹ đầu tư, chiến lược.
- **Explorer $0** → *"individual researchers exploring the public graph"*.

⇒ **Không bán cho SMB thường, không bán cho sales/lead-gen, không có tiếng Việt.** Đây là **sản phẩm cho người *quyết định chiến lược*, không phải người *đi chốt khách***. Đối tượng hẹp và cao cấp hơn RIGHTLY rất nhiều.

### 2.2. Sáu bề mặt sản phẩm

| Bề mặt | Làm gì | Trạng thái thật (đọc được) |
|---|---|---|
| **Companies** | Hồ sơ công ty: mô tả, score, timeline sự kiện, coverage, giá niêm yết, HN mention | 27 hồ sơ, **chất lượng rất không đều** (xem §4.4) |
| **Markets** | 9 market map theo "buyer problem", đa nhãn, có version | 9 map, **2 map rỗng (0 công ty)** |
| **Leaderboards** | Xếp hạng theo Momentum / Innovation / Popularity / AI visibility | 15 công ty đủ bằng chứng; **AI visibility: không có dữ liệu** |
| **AI Visibility** | Đo "công ty có được AI nhắc/đề xuất không" qua **panel 5 prompt buyer-intent**, refresh 7 ngày | **0 câu trả lời đã thu** — *"No provider answer has been captured yet"* |
| **Launches (Activity)** | Timeline hợp nhất: release, launch, pricing, funding, visibility shift | **Chỉ có GitHub release**; funding **0**, product move **0** |
| **Discussions** | Monitor Hacker News theo tên công ty | 3.684 bản ghi / 14 công ty / **dừng từ ~8 tuần trước** |
| **Workspace + Alerts** | Watchlist, alert rule, weekly briefing, Slack/webhook | Sau đăng nhập — **nội dung chưa kiểm chứng** |

### 2.3. Ai làm? — **chưa xác định được danh tính**

| Hạng mục | Tình trạng |
|---|---|
| Trang team / about | **Không có** (`/about` 404, không có mục "Team" ở footer) |
| Pháp nhân | **Không nêu ở đâu cả.** `/terms-of-service` và `/privacy-policy` chỉ có email `contact@` / `support@aiistack.com`, không có tên công ty, không có địa chỉ, không có quốc gia |
| Tài khoản X | **404 — không tồn tại**, dù footer link tới |
| YouTube / Instagram | Link tồn tại (YT 200); nội dung **chưa kiểm chứng** |
| Hạ tầng | Vercel (`server: Vercel`, `x-vercel-id`), Next.js; Supabase, Stripe, Resend, Upstash, OpenAI (theo `/privacy-policy` §3) |

⇒ **Không có bằng chứng về đội ngũ, pháp nhân, hay nhà đầu tư.** Mọi dấu hiệu (Vercel + Supabase + Stripe + không pháp nhân + không trang about + X 404) đều nhất quán với **một cá nhân hoặc nhóm rất nhỏ đang build trước khi lập công ty** — *suy luận, độ tin cậy trung bình, không kiểm chứng được*.

---

## 3. Giá

### 3.1. Giá niêm yết thật (đọc trực tiếp `/pricing`, 30/11/2026)

| Gói | Giá | Đơn vị | Nội dung | Nút CTA thật |
|---|---|---|---|---|
| **Explorer** | **$0** — *"free forever"* | — | Public company & market graph; **track tối đa 3 công ty**; briefing trong app | `Get started` → `/register` |
| **Pro** *(nhãn "Popular")* | **$129** | /tháng | Track **15** công ty; alert rule theo material change; workspace briefing; external delivery connections | **`Contact for pilot`** |
| **Team** | **$499** | /tháng | Track **50** công ty; **5 seats** + watchlist chia sẻ; alert rule + briefing chia sẻ; Slack & webhook | **`Contact for pilot`** |
| **Enterprise** | **Custom** | /năm | Track không giới hạn; seat không giới hạn; "coverage planning"; security & procurement review | `Contact sales` |

- **Freemium: CÓ.** Explorer miễn phí vĩnh viễn, chặn bằng **số công ty được theo dõi (3)**, không chặn bằng tính năng. Đây là freemium "đúng kiểu" — cho dùng thật, bán **độ rộng watchlist + cộng tác**.
- **Đơn vị tính giá:** theo **ghế + số công ty theo dõi**, không theo khối lượng dữ liệu, không theo số lần tra cứu. Rất khác mọi tool VN (TDS tính theo token, SocialHeat tính theo lượng thảo luận).
- **Không có affiliate, không có listing fee, không có sponsored.** Ngược lại, cấm tuyệt đối: *"A subscription cannot change a public ranking, score, comparison result, confidence value, or market placement."*

### 3.2. Nhưng **không mua được** — đây là phát hiện quan trọng nhất về giá

Giá **có thật trên trang**, nhưng **không có đường tự mua**:

1. Nút của Pro và Team là **`Contact for pilot`**, không phải "Subscribe/Buy". Không có checkout, không có form thanh toán.
2. `/terms-of-service` §4 **tự khoá billing**, nguyên văn: *"**Self-serve billing must remain disabled** until the final subscription, cancellation, refund, tax, trial, invoice, renewal, and failure-recovery terms have been reviewed and match the configured checkout and billing portal."*
3. `/terms-of-service` mở đầu: *"Draft revised 1 October 2026. **These terms require qualified legal review before paid subscriptions are enabled**"*.
4. `/terms-of-service` §6: *"**Final account deletion, data retention, notice, and dispute language remains a launch blocker**"*.
5. `/privacy-policy` §6: *"A reviewed retention/deletion schedule … **remain required before monetization**"*.

⇒ **Kết luận giá:** **giá niêm yết là thật, nhưng doanh thu từ gói trả tiền hiện là $0 và bản thân sản phẩm tự nhận chưa được phép bật thanh toán.** Đây là **sản phẩm tiền doanh thu (pre-revenue), tiền-ra-mắt (pre-launch)**, đang chạy pilot liên hệ tay. Không có bằng chứng bất kỳ khách nào đã trả $129 hay $499.

**Mức tin cậy:** *"giá niêm yết $0/$129/$499/custom"* — **rất cao** (đọc trực tiếp). *"chưa bán được, chưa có doanh thu"* — **cao** (chính văn bản pháp lý của họ nói billing bị khoá; CTA không có checkout).

### 3.3. So với giả thuyết giá của RIGHTLY

`PRD.md` §355 đang giả thuyết **Solo $79 · Growth $199 · Team $399**. AIIStack cho một mốc neo thực tế:

| | AIIStack | RIGHTLY (giả thuyết) |
|---|---|---|
| Bậc vào | **$129/tháng** (Pro, 15 công ty) | $79 (Solo) |
| Bậc giữa | $499/tháng (Team, 5 ghế) | $199 (Growth) |
| Bậc cao | Custom/năm | $399 (Team) |

**Đọc đúng:** AIIStack bán **cùng loại hàng** (watchlist + alert + briefing cho người ra quyết định) ở **$129** — tức **cao hơn bậc vào của RIGHTLY 63%**. Nhưng: (a) thị trường của họ là **tiếng Anh, toàn cầu, khách là startup AI có vốn**; (b) **họ chưa bán được đồng nào**. Vì vậy mốc $129 là **bằng chứng về giá *định vị* mà người ta *dám niêm yết***, **không phải bằng chứng về giá *thu được***. Kết hợp với `04-viet-nam-va-sea.md` §1.7 (trần giá tool SMB Việt 100k–2,69M ₫/tháng), kết luận không đổi: **$399 không bán được ở VN; $129 là mốc chỉ dùng được cho bản tiếng Anh/SEA**.

---

## 4. Dữ liệu & moat

### 4.1. Thu thập bằng cách nào

`/privacy-policy` §3 tự khai báo danh sách tích hợp: *"Supabase, Stripe, Resend, Upstash, **OpenAI, GitHub, and Hacker News/Algolia**"*. Đối chiếu với nội dung hiển thị, cơ chế thu thập là:

| Nguồn | Cách lấy | Bằng chứng trên sản phẩm |
|---|---|---|
| **GitHub** | API: release, star, fork, issue, last push | Mọi sự kiện đều dạng *"anthropics/anthropic-sdk-python released v2.14.0"*; hồ sơ có dòng *"3.196 stars · 487 forks · 63 open issues · Last push 4 days ago"* |
| **Hacker News** | Search API (Algolia) theo **tên công ty khớp chính xác** | *"Exact-name monitor matches only"*; 3.684 bản ghi; lưu "excerpt ngắn + link gốc" |
| **Trang giá chính thức** | Scrape thô nội dung trang pricing | Trường "Pricing posture" của ElevenLabs là **text scrape chưa xử lý** (xem §4.4) |
| **Hồ sơ công ty** | Biên tập tay/curate (27 công ty, mô tả 1 câu, market) | Mô tả rõ ràng, văn phong người viết; nhưng field HQ/Founded để "Not disclosed" |
| **AI visibility** | Gọi model qua OpenAI với 5 prompt cố định | *"Connect the server-only provider key and the bounded worker will collect one answer every two hours"* → **chưa nối key** |
| **Tổng hợp/điểm** | Mô hình chấm điểm "versioned", chuẩn hoá theo cohort | `/faq`: *"Scores normalize documented signals within a relevant cohort and use a versioned model"* — **không công bố công thức** |

**Nhận xét:** toàn bộ nguyên liệu là **dữ liệu công khai, miễn phí, ai cũng lấy được** (GitHub API, HN Algolia, trang giá). Không có nguồn độc quyền, không có dữ liệu mua, không có mạng lưới người đóng góp, không có telemetry khách hàng.

### 4.2. Có bao nhiêu mục (đếm được, không phải tuyên bố)

| Hạng mục | Số thật | Nguồn đếm |
|---|---|---|
| **Công ty** | **27** | `/companies`: *"27 companies matching this view"*; `sitemap.xml` có đúng 27 URL `/companies/*` |
| **Market map** | **9 khai báo**, **7 có công ty** | `/markets`: *"9 live market maps"*; `/leaderboards`: *"across **7** governed markets"* |
| Công ty **được gán market** | **15** | Tổng số công ty trong 9 map = 2+0+3+1+0+4+1+3+1 = **15** ⇒ **12/27 công ty không thuộc market nào** |
| Công ty **có score** | **15** | `/leaderboards`: *"15 companies with sufficient evidence"* ⇒ **12/27 không có điểm** |
| Sự kiện GitHub | hàng trăm (không đếm hết) | Timeline nhiều tuần, dày 4–5 sự kiện/ngày |
| Sự kiện **funding** | **0** | `/launches`: *"0 sourced"* |
| Sự kiện **product launch** | **0** | `/launches`: *"0 sourced"* |
| Bản ghi **Hacker News** | **3.684** / **14 công ty** / **185 trang** | `/discussions` |
| **Prompt** AI visibility | **5** (v1) | `/visibility` |
| **Câu trả lời** AI visibility | **0** | `/visibility`: *"No panel data yet"* |
| Trang **compare** | **24** | `sitemap.xml` |
| "Observed facts" mỗi hồ sơ | trần **40** | ElevenLabs: 40; Aider: 0 — trường "Sources" luôn = 40 (xem §4.4) |

### 4.3. Cập nhật bao lâu một lần — **tuyên bố ≠ thực tế**

| Bề mặt | Tuyên bố | Thực tế đo được |
|---|---|---|
| GitHub release | (không nêu) | **Tươi: 4–5 ngày** ✅ |
| AI visibility | *"refreshes every 7 days"* | **Chưa từng chạy** ❌ |
| Discussions (HN) | (không nêu) | **Chết: bản ghi mới nhất ~8 tuần trước** (mục mới nhất ~28–29/09/2026) ❌ |
| Hồ sơ ElevenLabs | `sitemap` changefreq `weekly` | **"Updated 18w ago"** ❌ |
| Hồ sơ Aider | `sitemap` changefreq `weekly` | **"Updated 11w ago"**, *"No verified activity has been recorded yet"* ❌ |
| `sitemap.xml` | changefreq `daily` cho `/companies`, `/launches` | `lastmod` **hàng loạt trùng nhau**: 12 URL cùng `2026-09-12T03:09:25.679Z`, phần còn lại cùng `2026-07-26T02:48:0x` ⇒ **build một lần, không phải cập nhật thật** ⚠️ |

⇒ **Kết luận: chỉ có MỘT nguồn là tươi (GitHub). Mọi nguồn khác đã dừng hoặc chưa từng chạy.** Sản phẩm đang sống bằng một đường ống duy nhất.

### 4.4. Năm lỗi dữ liệu đọc được trực tiếp (bằng chứng mạnh nhất của file này)

**(a) "Timeline sự kiện" thực chất là log release GitHub, không có lọc materiality.**
`/launches` tự hào *"Material activity, not noisy updates"*, nhưng 100% sự kiện là GitHub release, và gắn nhãn **"Notable"** cho cả **bump patch**: `elevenlabs-python v2.78.0`, `langchain==1.5.2`, `weaviate v1.40.7`, thậm chí **release candidate** `weaviate v1.41.0-rc.0`. Cùng lúc, **funding = 0** và **product launch = 0** — tức 5 loại sự kiện hứa hẹn trên homepage **đã thu về 1 loại**. Hồ sơ ElevenLabs: **12/13 sự kiện là release SDK Python**, không phải "công ty làm gì".

**(b) Khớp tên chính xác sinh ra nhiễu vô nghĩa — không có cổng ngữ nghĩa.**
Trang `/discussions` gán cho **Cohere** (công ty AI) những thảo luận: *"U.S. Strategic Petroleum Reserve Falls to Lowest Level Since 1982"*, *"US sanctions force The Netherlands off Microsoft and toward alternative NixOS"*, *"Claude partial outage"*. Nguyên nhân: **"cohere" là từ tiếng Anh thông thường**. Họ tự nhận *"Exact-name monitor matches only"* — tức **biết** và **không sửa**.

**(c) Hồ sơ rỗng tồn tại công khai — 27 công ty nhưng không phải 27 hồ sơ thật.**
`/companies/aider`: **0 observed facts**, **0 activity**, **không score**, **không market**, Coverage & trust **17.4/100**. Aider là dự án open-source nổi tiếng, release hàng tuần, ~40k star — lẽ ra phải là hồ sơ dày nhất. Nhưng hệ thống **không ghi nhận gì**, trong khi vẫn hiển thị nó trong "company graph".

**(d) Trường "Pricing posture" là scrape thô chưa xử lý.**
Hồ sơ ElevenLabs hiển thị nguyên văn: *"Skip to content Products Solutions Customers Resources Enterprise Pricing Log in Sign up Contact sales Log in Sign up Flexible pricing for your needs ElevenCreative Creative ElevenAgents…"*. Đây là **text trang pricing đổ nguyên vào field**, chưa bóc thành cấu trúc. **Đồng thời** ngay dưới đó có bản tóm tắt đúng (*"Free $0 (10,000 credits); Starter $6; Creator $22…"*) ⇒ có **hai đường xử lý song song, một đường chưa xong vẫn hiển thị ra ngoài**.

**(e) "Sources: 40" là hằng số, không phải số nguồn.**
ElevenLabs (40 facts) và Aider (0 facts) **cùng hiển thị "Sources 40"**. ⇒ 40 là **trần/denominator**, không phải số nguồn thật, nhưng **nhãn ghi là "Sources"** ⇒ người đọc hiểu sai. Chỉ số "Coverage & trust" (45.2 vs 17.4) mới thật sự thay đổi.

**(f) Taxonomy sai: 6 công ty rõ ràng thuộc "AI coding assistants" nhưng market đó hiển thị 0.**
`/markets` ghi **"AI coding assistants — 0 tracked companies"**, trong khi danh sách công ty có **Cursor, Zed, Tabnine, Aider, Continue, Sourcegraph Cody** — tất cả đều là AI coding assistant, và **tên market tự mô tả đúng chúng** (*"IDE assistants, agents, and code-review copilots"*). ⇒ **lỗi gán nhãn ở tầng taxonomy**, không phải thiếu dữ liệu.

### 4.5. Moat thật là gì?

| Thứ AIIStack có | Có phải moat? |
|---|---|
| Nguồn dữ liệu GitHub/HN/trang giá | ❌ **Không.** Công khai, miễn phí, ai cũng dựng lại trong vài tuần |
| 27 hồ sơ biên tập tay | ❌ Không — quá nhỏ, dễ copy |
| Mô hình chấm điểm "versioned" | ⚠️ **Một phần** — nhưng không công bố công thức nên không kiểm chứng được chất lượng (§5.2) |
| **Kiến trúc niềm tin**: source + capture date + confidence + provenance + "no paid ranking" + "claim/correct" | ✅ **Đây là thứ đáng giá nhất** — là *ngôn ngữ* và *quy ước*, không phải dữ liệu. Rẻ để viết, đắt để copy vì đòi hỏi kỷ luật |
| **Quan hệ với chủ thể dữ liệu** (mỗi hồ sơ có link `Claim or correct` + trang provenance) | ✅ Có tiềm năng — tạo đường để công ty tự sửa, tức tạo network effect nhẹ |
| Vòng học từ kết quả người dùng | ❌ **Không tồn tại** (§5.4) |

⇒ **Moat hiện tại gần như bằng 0 về dữ liệu, và mới chỉ là *tuyên bố* về phương pháp.** Đây là sản phẩm **định vị tốt hơn sản phẩm**.

---

## 5. Bốn câu then chốt

| # | Câu hỏi | Trả lời | Bằng chứng |
|---|---|---|---|
| 1 | **Có phán đoán** (score + lý do + confidence)? | **MỘT PHẦN** — có score, **thiếu "lý do"** | Xem §5.1 |
| 2 | **Có confidence?** | **CÓ, nhưng hình thức** | Xem §5.2 |
| 3 | **Có hành động?** | **MỘT PHẦN** | Xem §5.3 |
| 4 | **Có vòng học từ outcome?** | **KHÔNG** | Xem §5.4 |

### 5.1. Có phán đoán? — **Một phần: có điểm, không có lý do, và điểm là thứ hạng trá hình**

**Có:** 3 loại điểm (Popularity / Momentum / Innovation), mỗi điểm có "Change", có nhãn "cohort-normalized", có "coverage context".

**Thiếu "lý do":** hồ sơ **không có một câu nào giải thích vì sao điểm như vậy**. Trường "Interpretation" của cả 3 điểm đều là **cùng một câu boilerplate**: *"Current cohort score"*. Không có "điểm này tăng vì X", không có "công ty này đáng chú ý vì Y". Đối chiếu yêu cầu `LEN-008` của RIGHTLY (score + reason ≤1 câu + confidence + risk + hạn dùng): AIIStack **có 1/5 trường**.

**Và điểm không đo lường — đó là thứ hạng được nhân lại (suy luận, độ tin cậy cao):**

Bảng Momentum trên `/leaderboards` (15 công ty đủ bằng chứng):

| Hạng | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Điểm | 95 | 89.29 | 83.57 | 77.86 | 72.14 | 66.43 | 60.71 | 55 | 49.29 | 43.57 | 37.86 | 32.14 | 26.43 | 20.71 | 15 |

**Khoảng cách giữa 14 cặp liên tiếp: 5,71 / 5,72 / 5,71 / 5,72 / 5,71 / 5,72 / 5,71 / 5,71 / 5,72 / 5,71 / 5,72 / 5,71 / 5,72 / 5,71.** Bằng nhau tới 2 chữ số thập phân.

Công thức khớp chính xác: **`điểm = 15 + (15 − hạng) × 40/7`** → hạng 1 = 95,0; hạng 15 = 15,0.

Một đại lượng **đo liên tục** (tốc độ release, độ mới) **không thể** tạo ra 14 khoảng cách giống nhau tuyệt đối. ⇒ **"Momentum score" chỉ là vị trí xếp hạng được kéo giãn về thang 100.** Hệ quả:
- Nó **không mang thêm thông tin** so với "hạng #7" — chỉ khoác áo số.
- **Công ty hạng 15 luôn nhận 15/100** dù tốc độ release tuyệt đối của nó có thể cao; điểm phụ thuộc **cohort**, không phụ thuộc **bản thân**.
- Cùng lưới 5,71 áp cho Popularity (49.29, 60.71, 72.14, 43.57, 32.14…) và Innovation ⇒ **cả 3 điểm đều là hạng trá hình**.
- "Change" luôn là bội số của **2,857** (= nửa bước) ⇒ **change = số bậc dịch chuyển trong bảng xếp hạng**, không phải biến thiên của một phép đo.

⇒ **Phán đoán: CÓ HÌNH THỨC, CHƯA CÓ NỘI DUNG.** Đây là *ordinal dressing as cardinal* — dạng lỗi nguy hiểm nhất vì nó **trông** định lượng.

### 5.2. Có confidence? — **Có hiển thị, nhưng không phải ước lượng thật**

**Có:** mỗi sự kiện có % confidence (98% cho release GitHub, 78% cho "mention spike"), mỗi hồ sơ có "Coverage & trust" (45.2, 17.4 /100), mỗi điểm có "coverage context".

**Nhưng:** (a) **98% là hằng số** cho mọi sự kiện GitHub — tôi đọc ~40 sự kiện, **tất cả đều 98%**, bất kể đó là bump patch hay release lớn. ⇒ Đây **không phải** ước lượng per-item, mà là **confidence của *loại nguồn*** (GitHub API = đáng tin cơ học) — hợp lý về kỹ thuật nhưng **vô dụng làm tín hiệu**: nó không phân biệt được "SDK bump v2.78.0" với "ra mắt sản phẩm mới". (b) Confidence **gắn với sự kiện, không gắn với điểm** — không có "điểm 89,29 với confidence bao nhiêu". (c) **Không có hạn dùng (expires_at)** — hồ sơ "Updated 18w ago" vẫn hiển thị điểm như mới.

⇒ **Confidence: CÓ, nhưng là *nhãn tin cậy của nguồn*, không phải *độ tin cậy của phán đoán*.** Thiếu đúng thứ RIGHTLY đã xác định là khoảng trống (`TONG-HOP` #2): confidence **kèm lý do** và **kèm hạn dùng**.

### 5.3. Có hành động? — **Một phần: có "watch/alert", không có "nên làm gì"**

**Có:** `Track company`, watchlist, alert rule theo material change, "workspace intelligence briefing", "External delivery connections", Slack & webhook. Homepage hứa: *"Act before the next meeting — Get only material changes, with a source, confidence score, and **a weekly report your team can use**"* và *"the **next action worth taking**"*.

**Nhưng:** (a) **"next action worth taking" không xuất hiện ở bất kỳ đâu trên bề mặt công khai** — tôi đọc hết 6 trang công khai, **không có một câu NBA nào**. Đó là **lời hứa marketing, chưa phải tính năng**. (b) "Hành động" ở đây là **hành động của *người đọc*** (đi xem, đi họp), không phải **hành động được *sản phẩm* đề xuất và soạn sẵn**. Không có playbook, không có mẫu lời, không có đối tượng để liên hệ. (c) Không có gì chứng minh alert từng được gửi (workspace sau login — **chưa kiểm chứng**).

⇒ **Hành động: MỘT PHẦN — có *kênh* (alert/briefing), thiếu *nội dung hành động* (NBA + soạn lời).** Đây đúng là khoảng cách giữa **AIIStack (Radar)** và **RIGHTLY (Radar → Lens → Pipeline)**.

### 5.4. Có vòng học từ outcome? — **KHÔNG, không có dấu vết nào**

Tìm khắp 6 bề mặt công khai + `/faq` + `/terms-of-service` + `/privacy-policy`:

- **Không** có trường outcome / kết quả / "bạn đã hành động chưa".
- **Không** có win/loss, không có "alert này có dẫn tới quyết định nào".
- **Không** có phản hồi kiểu accept/reject để chỉnh mô hình.
- **Không** có version history của việc *điểm đã đổi vì outcome*.
- Thứ duy nhất "quay vòng" là **AI visibility refresh 7 ngày** — nhưng đó là **đo lại cùng một thứ**, không phải **học từ kết quả người dùng**.

⇒ **Vòng học: KHÔNG.** AIIStack là sản phẩm **một chiều**: thu tín hiệu → chấm → cảnh báo. Kết thúc ở đó. **Đây chính là khoảng trống RIGHTLY nhắm vào** (`PIP-021`), và AIIStack **xác nhận khoảng trống đó vẫn còn** — ngay cả một sản phẩm được thiết kế rất "methodology-first" cũng chưa làm.

---

## 6. Điểm mạnh/điểm yếu

### 6.1. Điểm mạnh (những thứ RIGHTLY nên học, không phải copy)

| # | Điểm mạnh | Bằng chứng |
|---|---|---|
| 1 | **Kiến trúc niềm tin rất rõ ràng, viết thành lời**: source → capture date → confidence → coverage → provenance; tách "company-verified" vs "observed facts" vs "estimated" vs "AI interpretation" | `/` mục *"Trust is a feature"*; `/faq` *"Evidence before interpretation"*; mỗi hồ sơ có `Claim or correct` + `View profile provenance` |
| 2 | **Từ chối tiền để đổi uy tín — và nói ra thành lợi thế bán**: "No paid ranking" xuất hiện 5 lần ở 5 trang khác nhau, kèm câu chặn cụ thể (*"cannot change a public ranking, score, confidence value"*) | `/pricing` §"What payment can never buy"; `/faq` |
| 3 | **Hiển thị cái chưa biết thay vì bịa**: *"Missing means missing"*, *"AIIStack withholds unsupported values instead of manufacturing completeness"* | `/faq`; Aider hiển thị thẳng "0 observed facts" thay vì bịa số |
| 4 | **Đường sửa sai cho chủ thể dữ liệu** (`Claim or correct` + trang provenance theo UUID) — RIGHTLY sẽ hồ sơ hoá **người và tổ chức thật ở VN**, nên đây gần như bắt buộc | `/companies/elevenlabs` → `/claim/78f80535-…` |
| 5 | **Taxonomy theo "buyer problem", đa nhãn, có version** thay vì tag directory | `/markets`: *"Markets are multi-label, versioned, and reviewed when category definitions change"* |
| 6 | **Freemium chặn bằng độ rộng watchlist (3 → 15 → 50)** chứ không chặn tính năng — cho người ta *cảm* được giá trị rồi bán độ sâu | `/pricing` |
| 7 | **Cho phép AI crawler đọc** (GPTBot/ClaudeBot `Allow: /`) — chủ động chọn làm nguồn được AI trích dẫn, đúng thời điểm "AI visibility" thành mối lo | `/robots.txt` |
| 8 | **Kỷ luật pháp lý tự giác**: ToS/Privacy tự ghi "draft", tự liệt kê launch blocker, tự khoá billing | `/terms-of-service`, `/privacy-policy` |

### 6.2. Điểm yếu (những thứ RIGHTLY phải tránh)

| # | Điểm yếu | Bằng chứng | Mức nghiêm trọng |
|---|---|---|---|
| 1 | **Điểm số là thứ hạng trá hình thang 100** | 14 khoảng cách bằng nhau tuyệt đối; công thức `15+(15−hạng)×40/7` (§5.1) | 🔴 Rất nặng — phá hỏng toàn bộ định vị "methodology" |
| 2 | **Chỉ một nguồn tươi (GitHub); mọi nguồn khác chết hoặc chưa chạy** | HN dừng ~8 tuần; AI visibility 0 dữ liệu; funding 0; launch 0; hồ sơ "Updated 18w ago" (§4.3) | 🔴 Rất nặng |
| 3 | **Không có lọc materiality**: bump patch = "Notable" | `elevenlabs-python v2.78.0`, `langchain==1.5.2`, `v1.41.0-rc.0` (§4.4a) | 🔴 Nặng — mâu thuẫn trực tiếp lời hứa "not noisy updates" |
| 4 | **Khớp tên chính xác, không có cổng ngữ nghĩa** | Cohere ↔ "Strategic Petroleum Reserve", "NixOS", "Claude outage" (§4.4b) | 🟠 Nặng |
| 5 | **Tính năng đầu bảng hiển thị trạng thái rỗng công khai** | `/visibility`: *"No provider answer has been captured yet"*, Mention rate 0%, "connect the server-only provider key" | 🟠 Nặng — nói với khách "sản phẩm chưa chạy" |
| 6 | **Tự công bố điểm tự chấm thấp** — `Coverage & trust 17.4/100` đặt ngay trên hồ sơ công khai | `/companies/aider` | 🟠 Trung bình — đọc như "sản phẩm hỏng", không như "minh bạch" |
| 7 | **Taxonomy sai**: 6 AI coding assistant nằm ngoài market "AI coding assistants" (0 công ty) | Cursor, Zed, Tabnine, Aider, Continue, Sourcegraph Cody (§4.4f) | 🟠 Trung bình |
| 8 | **Rác scrape hiển thị ra ngoài** (Pricing posture = text thô) | §4.4d | 🟡 Nhẹ nhưng lộ |
| 9 | **Nhãn gây hiểu sai** ("Sources 40" là hằng số) | §4.4e | 🟡 Nhẹ |
| 10 | **Giá niêm yết nhưng không mua được; billing tự khoá** | $129/$499 + `Contact for pilot` + ToS §4 (§3.2) | 🟠 Nặng về mặt *kinh doanh* |
| 11 | **Không có pháp nhân, không about, không blog, X 404** | §2.3, §1.4 | 🟠 Nặng về *niềm tin* — với sản phẩm bán "trust", đây là tự mâu thuẫn |
| 12 | **Không có vòng học outcome** | §5.4 | 🔴 Nặng — mất moat bền |

### 6.3. Supply-side hay demand-side?

**AIIStack là sản phẩm THUẦN CUNG (supply-side), gần như không có phía cầu.**

| | AIIStack |
|---|---|
| Đơn vị được mô hình hoá | **Công ty bán** (vendor). 27 hồ sơ đều là nhà cung cấp: Anthropic, OpenAI, Pinecone, Weaviate, ElevenLabs… |
| "Phía cầu" có không? | **Chỉ là proxy gián tiếp**: panel 5 prompt hỏi "nên chọn nền tảng nào" rồi xem công ty nào **được AI nhắc**. Đó là **visibility của nhà cung cấp trong câu trả lời AI**, **không phải nhu cầu của người mua** |
| Có mô hình hoá người mua không? | **Không có.** Không có buyer profile, không có "ai đang tìm gì", không có tín hiệu mua, không có liên hệ |
| Có hiểu nhu cầu người mua thật không? | **Không.** 5 prompt là **giả định của người làm sản phẩm** về câu người mua sẽ hỏi, cố định, không dẫn xuất từ dữ liệu người mua thật |
| Ai là "khách" và ai là "đối tượng dữ liệu"? | **Trùng nhau**: khách trả tiền (founder/PM/VC) và đối tượng được hồ sơ hoá (công ty AI) nằm **cùng một thị trường** — đây là *category intelligence* kiểu "theo dõi đối thủ", không phải "tìm người mua" |

**Hệ quả chiến lược cho RIGHTLY:** AIIStack chứng minh **chỉ làm phía cung thì dựng được sản phẩm *trông* chuyên nghiệp nhưng không có vòng học nào** — vì không có kết quả kinh doanh nào để đo. RIGHTLY có **hai làn (cung + cầu)** trong Radar: đó là **khác biệt cấu trúc**, và chính là điều kiện để vòng học outcome tồn tại. **Đừng bỏ làn cầu để "cho giống AIIStack"** — bỏ làn cầu là bỏ luôn khả năng có moat.

### 6.4. Có Việt Nam / Đông Nam Á không?

**KHÔNG — hoàn toàn vắng.**

| Kiểm tra | Kết quả |
|---|---|
| Ngôn ngữ | **Chỉ tiếng Anh** (`<html lang>` / `inLanguage: "en"` trong JSON-LD) |
| Công ty VN/SEA trong 27 hồ sơ | **0.** Toàn bộ là vendor Mỹ/EU: Anthropic, OpenAI, Mistral AI, Cohere, Hugging Face, Cursor, Zed, Tabnine, Aider, Continue, Sourcegraph, LangChain, LlamaIndex, Pinecone, Qdrant, Weaviate, Groq, Together AI, Replicate, ElevenLabs, W&B, Langfuse, Braintrust, Helicone, Arize, Traceloop, Opik |
| Nguồn thảo luận | **Chỉ Hacker News** — nguyên văn: *"HN v1 · Reddit and X require approved API adapters"* ⇒ **Reddit và X chưa có** |
| Market map VN/SEA | **Không có.** 9 map đều là category công nghệ toàn cầu |
| Prompt panel | 5 prompt tiếng Anh, đều về hạ tầng AI (RAG, vector DB, inference) — **không có bối cảnh địa phương** |

⇒ **Xác nhận lại kết luận của `04-viet-nam-va-sea.md`:** phân khúc "tình báo thị trường có nguồn, có điểm, cho người ra quyết định" ở **VN/SEA vẫn trống**, và nay có thêm bằng chứng **sản phẩm quốc tế gần nhất cũng không chạm tới**. Nhưng lưu ý ngược lại: **AIIStack không chọn VN vì khách của họ (startup AI có vốn, VC) không nằm ở VN** — sự vắng mặt này **không** chứng minh có cầu ở VN; nó chỉ chứng minh **không có cạnh tranh**.

### 6.5. Traction (nếu có tuyên bố)

**Không có một tuyên bố traction nào.** Kiểm tra có hệ thống:

| Loại tuyên bố | Có? |
|---|---|
| Số người dùng / khách hàng | ❌ Không có ở bất kỳ trang nào |
| Logo khách hàng / testimonial / case study | ❌ Không có |
| Funding / nhà đầu tư | ❌ Không có |
| "#1 Product Hunt" / giải thưởng | ❌ Không có |
| Doanh thu / ARR | ❌ Không có |
| Số liệu duy nhất họ nêu | **27 công ty**, **3.684 mention HN**, **15 công ty có điểm**, **5 prompt** — đều là **số liệu *bên trong* sản phẩm**, không phải số liệu **kinh doanh** |
| Social proof | X **404**; YT/IG có link, nội dung **chưa kiểm chứng** |

⇒ **Traction = chưa có bằng chứng nào, và sản phẩm tự nhận chưa bật thanh toán.** Đọc đúng: đây là **dự án pre-launch của một cá nhân/nhóm nhỏ**, không phải đối thủ có traction. **Giá trị của nó với RIGHTLY là giá trị *bài học kiến trúc*, không phải giá trị *đối thủ cạnh tranh*.**

---

## 7. Bài học cho RIGHTLY

Xếp theo **giá trị × độ bền moat**. Mỗi bài: **Học → Bằng chứng → Tầng → Việc (thay đổi cụ thể)**.

### 7.1. `[LEN]` `[RAD]` Điểm số phải là *phép đo*, không được là *thứ hạng khoác áo 100 điểm*

**Học:** AIIStack có đúng thứ RIGHTLY đang xây — score + cohort normalization + confidence — và **làm hỏng nó theo cách rất khó phát hiện**: lấy thứ hạng kéo giãn về thang 100. Người đọc thấy "89,29/100" và tin đó là đo lường; thực chất nó chỉ là "hạng #2". Nguy hiểm hơn cả không có điểm, vì nó **giả vờ định lượng**.

**Bằng chứng:** 14 khoảng cách liên tiếp bằng nhau tuyệt đối (5,71/5,72); công thức `15+(15−hạng)×40/7`; cùng lưới cho cả 3 điểm; "Change" là bội số của 2,857 = nửa bước hạng (§5.1).

**Việc — thay đổi cụ thể:**
1. Trong `PRD-LENS.md` §8 (chấm điểm), thêm **luật cứng**: *"Score MUST be a function of measured inputs. Rescaling rank position to 0–100 is forbidden."* Kèm **3 nghiệm thu kiểm được bằng máy**:
   - **Nghiệm thu A (không đơn điệu tuyệt đối):** với ≥20 đối tượng, **phải tồn tại ít nhất một cặp có cùng điểm** và **ít nhất một cặp có khoảng cách khác khoảng cách phổ biến**. Nếu mọi khoảng cách bằng nhau → **fail**.
   - **Nghiệm thu B (bất biến với cohort):** thêm/bớt 1 đối tượng khỏi cohort **không được** làm điểm của các đối tượng còn lại thay đổi quá ±X (X khai báo trước). Nếu đổi → **đang xếp hạng, không đo**.
   - **Nghiệm thu C (đơn vị đọc được):** mỗi score phải trả lời được "tăng 10 điểm nghĩa là gì trong thế giới thật" (vd "+10 điểm = gấp đôi số tín hiệu mua trong 14 ngày").
2. **Công bố công thức ở mức đọc hiểu được** (không cần mã nguồn): 3–5 input, trọng số, cách chuẩn hoá. AIIStack **không** công bố — và đó là lý do không ai kiểm chứng được họ. RIGHTLY công bố ⇒ biến "methodology" từ lời nói thành **hàng rào kiểm chứng được**.
3. Nếu RIGHTLY cần xếp hạng (leaderboard, "top N"), **gọi đúng tên là "hạng"** và hiển thị **kèm giá trị đo thô** — không bọc thành điểm 100.

---

### 7.2. `[PLT]` `[RAD]` Một nguồn tín hiệu = một sản phẩm giả; phải có **cổng materiality** và **đa dạng nguồn**

**Học:** AIIStack hứa 5 loại sự kiện (release, launch, pricing, funding, visibility shift) và **thu về 1** (GitHub release). Vì không có cổng materiality, sản phẩm phải gắn nhãn "Notable" cho cả `v2.78.0` bump patch. Đồng thời, vì chỉ khớp tên chính xác, feed thảo luận gán "Strategic Petroleum Reserve" cho Cohere. **Kết quả: sản phẩm trông như có pipeline 6 nguồn, thực chất là một script GitHub API + một script Algolia, cả hai đều không có tầng phán đoán.**

**Bằng chứng:** §4.4a (patch release = "Notable", funding 0, launch 0); §4.4b (Cohere false positive); §4.3 (HN chết 8 tuần mà không ai phát hiện).

**Việc — thay đổi cụ thể:**
1. `PRD-NEN-TANG.md` (thu thập): thêm **luật đa dạng nguồn** — *"Một thẻ chỉ được publish khi có ≥2 loại nguồn độc lập, HOẶC 1 nguồn nhưng khai báo `single_source: true` và hiển thị nhãn đó cho người đọc."* AIIStack vi phạm cả hai vế và không khai báo.
2. `PRD.md` `RAD-027` (cảnh báo sự kiện mạnh): định nghĩa **materiality gate có ngưỡng số**, không để LLM "cảm" — vd một sự kiện chỉ thành thẻ khi (a) là **major/minor release** không phải patch, **hoặc** (b) có thay đổi giá/tính năng lõi, **hoặc** (c) vượt ngưỡng thảo luận so với baseline của chính chủ thể đó. **Patch bump mặc định KHÔNG thành thẻ.**
3. **Thêm chỉ số precision cho khớp tên** — bài học từ Cohere: với mỗi nguồn khớp theo tên, phải có bước **xác nhận chủ thể** (LLM phân biệt "cohere" là động từ vs công ty; "MISA" là công ty vs tên người). Ghi thành `PLT`: *"Exact-match is a recall device, never a precision device."* Đo precision trên holdout 200 mục, **công bố con số**.
4. **Cảnh báo "nguồn chết" phải tự động**: AIIStack để HN chết 8 tuần mà trang vẫn hiển thị như đang sống. RIGHTLY: mỗi nguồn có **SLA tươi**, quá hạn → **tự hạ nhãn "nguồn này đã ngừng cập nhật N ngày"** trên mọi thẻ dùng nó (liên quan `TONG-HOP` #11 "sống sót khi mất nguồn" — bài này là **bản đo được** của #11).

---

### 7.3. `[RAD]` Con đường **directory → intelligence** là có thật, nhưng cái giá là **xoá doanh thu listing**; và **27 hồ sơ sâu thắng 5.000 dòng liệt kê**

**Học:** Đây là bài học *độc nhất* mà chỉ AIIStack cung cấp được, vì ta có **lịch sử domain**: 12/2024 và 02/2026 cùng domain là **directory AI tool miễn phí submit để "enhance your SEO"**; 09/2026 thành **intelligence "no paid ranking"** với đúng **27 công ty**. Họ **đã đi đúng con đường RIGHTLY đang cân nhắc** (Radar có lớp SEO + danh mục) — và **đã chọn bỏ mô hình listing**.

**Bằng chứng:** Wayback 2024-12-11 (*"It's free to submit here to enhance your SEO now"*, 16 category directory) và 2026-02-11 (Discover/Submit/Spotlight/Featured) vs hiện tại (27 hồ sơ, "No paid ranking" ×5). Logo `ai-stack-high-resolution-logo.png` giữ nguyên (§1.3).

**Việc — thay đổi cụ thể:**
1. **Chốt bằng văn bản (không để mở)**: Radar **không bán vị trí listing**. AIIStack cho thấy nếu một ngày bạn nhận tiền để được xếp trên, bạn **mất luôn** quyền nói "methodology" — thứ duy nhất làm nên sản phẩm. Ghi vào `PRD.md` thành **charter**, y như họ viết *"What payment can never buy"*.
2. **Đổi đơn vị đo độ phủ**: từ "**bao nhiêu mục**" sang "**bao nhiêu facts/entity**". AIIStack có trần 40 facts/hồ sơ và **nhiều hồ sơ chỉ đạt 0** — tức 27 hồ sơ nhưng chỉ ~15 là thật. RIGHTLY nên đặt **ngưỡng publish**: một entity chỉ lên feed khi có ≥N facts có nguồn + ≥1 tín hiệu tươi. **Thà 40 entity sống còn hơn 400 entity rỗng.**
3. **SEO là *đầu ra* của dữ liệu, không phải *sản phẩm***: AIIStack cho GPTBot/ClaudeBot đọc toàn bộ (`robots.txt`), và đây là chiến lược đúng thời "AI visibility". RIGHTLY nên **giữ trang công khai cho entity/thẻ** (như `KIEN-TRUC-RADAR` §SEO đã có) nhưng **tuyệt đối không** dùng trang đó làm nơi bán listing.

---

### 7.4. `[RAD]` `[PLT]` Không được để **tính năng đầu bảng** hiển thị trạng thái rỗng ra công khai

**Học:** Trụ cột thứ 4 trong định vị của AIIStack là **"AI Visibility"** — họ đặt nó **trên menu chính**, **trong mọi hồ sơ công ty**, và trong **meta description**. Trạng thái thật: **0 câu trả lời đã thu**, Mention rate **0%**, Top-three rate **0%**, và câu tự thú *"Connect the server-only provider key and the bounded worker will collect one answer every two hours"*. Tức: **họ chưa nối API key**. Một khách tiềm năng đọc trang này sẽ kết luận: *sản phẩm chưa chạy*.

**Bằng chứng:** `/visibility`; `/companies/elevenlabs` mục "AI visibility panel" (`No panel data yet`, 0% / 0%); `/companies/aider` y hệt.

**Việc — thay đổi cụ thể:**
1. **Luật cổng ra mắt**: một trụ cột chỉ được xuất hiện trên **bề mặt công khai** (homepage, menu, meta, pricing bullets) khi có **≥1 vòng dữ liệu thật đã hoàn tất**. Trước đó: **sau đăng nhập**, gắn nhãn *"beta — đang thu thập"*, không 0%.
2. Áp vào RIGHTLY cụ thể: **GĐ1 Radar** chỉ được nói "*N người đang hỏi*" (`RAD-042`) khi **N được tính từ dữ liệu thật, không phải từ mock**. Nếu chưa có, **ẩn hẳn** (đúng như `RAD-011` đã làm với dòng "Hợp với thị trường VN?": *"ẩn nếu chưa đánh giá"*). **AIIStack là ví dụ về việc không ẩn.**
3. Nếu buộc phải hiển thị trạng thái rỗng, **hiển thị dưới dạng kế hoạch có ngày** ("panel 5 prompt × 1 vòng, dự kiến đủ dữ liệu 07/12"), không phải **số 0** — số 0 đọc là "hỏng", ngày tháng đọc là "đang chạy".

---

### 7.5. `[PIP]` `[PLT]` Không có vòng học outcome thì **alert là ngõ cụt** — và AIIStack chứng minh điều đó vẫn là khoảng trống

**Học:** AIIStack có **mọi thứ trừ** vòng học: nguồn, confidence, coverage, watchlist, alert, briefing, Slack/webhook. **Không có** một trường nào ghi *"bạn đã hành động chưa / kết quả thế nào"*. Đây là sản phẩm *methodology-first* nhất trong nhóm khảo sát, và **vẫn** bỏ vòng học. ⇒ Khẳng định của `TONG-HOP` #1 ("moat là vòng học outcome") được **xác nhận độc lập** bằng một sản phẩm mới đọc trực tiếp, không phải suy từ bài phỏng vấn.

**Bằng chứng:** §5.4 — không có outcome/feedback/accept-reject/win-loss ở bất kỳ bề mặt nào; vòng "refresh 7 ngày" là đo lại, không phải học.

**Việc — thay đổi cụ thể:**
1. `PIP-021` phải có **đường thu outcome rẻ nhất có thể, nằm ngay trên thẻ**, không nằm trong trang analytics: **2 nút + 1 dropdown** ngay trên card — *"Đã liên hệ / Bỏ qua"* → nếu "Đã liên hệ": *"Kết quả? Chưa trả lời / Đang trao đổi / Chốt / Không phù hợp"*. **Mục tiêu: thu được outcome trong ≤2 cú bấm, ≤10 giây.**
2. **Đo tỷ lệ outcome/alert** như chỉ số hạng nhất, và **hiển thị cho khách** ("tháng này 43 alert, bạn đánh dấu 12, chốt 3"). Nếu tỷ lệ <10%, đó là **tín hiệu alert vô dụng**, phải sửa materiality gate (bài 7.2) — AIIStack không có cơ chế này nên không bao giờ biết feed của mình có tác dụng hay không **8 tuần liền**.
3. Định vị bán hàng: **"AIIStack cho bạn biết chuyện gì xảy ra. RIGHTLY cho bạn biết chuyện gì xảy ra *và cái gì đã hiệu quả*."** Đây là câu trả lời trực tiếp cho điểm yếu số 12 của họ.

---

### 7.6. `[PLT]` Đừng niêm yết giá khi chưa có đường thu tiền — và $129 là **neo định vị**, không phải **neo doanh thu**

**Học:** AIIStack niêm yết $129/$499 rất rõ ràng, đẹp, có "Popular", có bảng so sánh — rồi **tự khoá billing trong ToS** và để CTA là "Contact for pilot". Kết quả: **giá tồn tại để định vị, không tồn tại để bán**. Với một sản phẩm bán "trust", **niêm yết giá không mua được** là một dạng mâu thuẫn thương hiệu.

**Bằng chứng:** §3.1–3.2 (CTA `Contact for pilot`; ToS §4 *"Self-serve billing must remain disabled"*; Privacy §6 *"required before monetization"*).

**Việc — thay đổi cụ thể:**
1. `PRD-PIPELINE.md` §9 (giá): tách **hai cột** — *"giá công bố"* và *"giá thu được"* — và **chỉ công bố giá khi**: checkout chạy được **+** huỷ/hoàn tiền chạy được **+** hoá đơn/thuế chạy được. Trước đó dùng **"Giá beta: liên hệ"** (trung thực) thay vì bảng giá giả lập.
2. **Đọc lại neo giá**: $129 Pro / $499 Team là mức **thị trường tiếng Anh** cho "watchlist + alert + briefing". **Không** dùng nó để biện minh cho $399 ở VN — vì (a) họ chưa bán được đồng nào, (b) khách của họ là startup AI có vốn, khách RIGHTLY là SMB VN (trần 100k–2,69M ₫ theo `04-viet-nam-va-sea.md`). Giữ nguyên kết luận: **cần bậc VND**, và **$79/$199/$399 chỉ dùng được cho bản tiếng Anh/SEA**.
3. Dùng **cấu trúc giá của họ** làm tham chiếu (đây là thứ đáng copy): **freemium chặn bằng độ rộng watchlist (3 → 15 → 50)**, bán **độ sâu + cộng tác + kênh giao hàng (Slack/webhook)**, không bán "số lần tra cứu".

---

### 7.7. `[LEN]` `[PLT]` Đường **"Claim or correct" + provenance** là tính năng niềm tin rẻ nhất — và RIGHTLY *bắt buộc* phải có vì hồ sơ hoá **người thật ở VN**

**Học:** Mỗi hồ sơ AIIStack có **link `Claim or correct`** (URL riêng theo UUID) + **trang provenance** *"distinguishes observed facts from company-verified claims and preserves source history"*, và `/faq` xác nhận *"A company can claim or correct a profile by supplying evidence"*. Đây là cách rẻ nhất để (a) sửa sai ở nguồn, (b) tạo quan hệ với chủ thể dữ liệu, (c) biến "minh bạch" thành thứ **kiểm chứng được** thay vì khẩu hiệu.

**Bằng chứng:** `/companies/elevenlabs` → `/claim/78f80535-95b1-47e5-bece-20dffcdc0e539`; `/companies/aider` → `/claim/14767487-…`; `/faq`.

**Việc — thay đổi cụ thể:**
1. `PRD-LENS.md`: thêm yêu cầu **`LEN`-mới — "Khiếu nại & sửa hồ sơ"**: mỗi hồ sơ người/tổ chức ở Lens có **đường khiếu nại công khai** (không cần đăng nhập), SLA phản hồi khai báo, và **lịch sử thay đổi có nguồn** (không ghi đè im lặng). Đây là **bắt buộc pháp lý + đạo đức** ở VN khi hồ sơ hoá cá nhân (nối với Luật BV dữ liệu cá nhân từ 1/1/2026 trong `04-viet-nam-va-sea.md` §1.9).
2. **Không ghi đè im lặng** (AIIStack: *"Historical snapshots, never silent overwrites"*): RIGHTLY lưu **snapshot theo thời điểm** cho score + reason, để khi bị hỏi *"vì sao tháng trước các anh chấm người này 80?"* thì trả lời được.
3. Đây là **lợi thế bán hàng** với chủ thể VN: *"Bạn được quyền biết và sửa những gì RIGHTLY nói về bạn"* — AIIStack có, các tool VN trong `04` **không có**.

---

### 7.8. `[RAD]` Đừng tự chấm điểm mình thấp ngay trên mặt tiền

**Học:** AIIStack đặt **"Coverage & trust 17,4/100"** và **"0/2 active sources fresh"** ngay trên hồ sơ công khai. Ý định là minh bạch (tốt), nhưng **cách thể hiện đọc thành "sản phẩm hỏng"** — nhất là khi hồ sơ đó lại đang **hiển thị công khai** trên một sản phẩm đi bán "trust". Minh bạch **không** có nghĩa là phơi con số tổng hợp tự chấm.

**Bằng chứng:** `/companies/aider` (17,4/100, "0 observed facts", "0/2 active sources fresh", "No verified activity") vs `/companies/elevenlabs` (45,2/100) — hai hồ sơ cùng hiển thị "Sources 40" (§4.4e).

**Việc — thay đổi cụ thể:**
1. RIGHTLY hiển thị **"còn thiếu gì" dạng danh sách việc** thay vì **một điểm tổng hợp 0–100**: *"Chưa có: giá niêm yết · tín hiệu tuyển dụng · 1 nguồn thứ hai"* — vừa minh bạch vừa **hành động được**.
2. Dùng **`expires_at` + nhãn tuổi dữ liệu** (đã có trong `LEN-008`) thay cho điểm coverage: *"Nguồn này 18 tuần chưa cập nhật"* là câu nói được; "Coverage 45/100" là câu gây sợ mà không chỉ đường.
3. **Nếu hiển thị độ phủ, chỉ hiển thị trên bề mặt *bên trong* sản phẩm** (workspace), không trên trang công khai mà khách lạ đọc.

---

### 7.9. `[PIP]` `[PLT]` "Hỏi AI xem nó có nhắc mình không" là một **sản phẩm khác**, đừng trộn vào Pipeline

**Học:** AIIStack gộp hai thứ vào một sản phẩm: (a) tình báo **đối thủ/thị trường** (GitHub, HN), và (b) **AI visibility** (công ty mình có được model nhắc không). Đây là hai **người mua** khác nhau, hai **vòng đo** khác nhau, và (b) hiện **không có dữ liệu**. Việc gộp khiến (b) **kéo uy tín của (a) xuống**.

**Bằng chứng:** `/visibility` (0 dữ liệu) nằm **trên menu chính** cùng cấp Companies/Leaderboards; mọi hồ sơ đều có khối "AI visibility panel" 0%.

**Việc — thay đổi cụ thể:**
1. RIGHTLY **không** đưa "AI visibility / brand mention trong câu trả lời LLM" vào GĐ1–2. Đó là **sản phẩm riêng** (bán cho brand/marketing, không cho sales), và đòi hỏi **hạ tầng panel + chi phí gọi model định kỳ** — đúng loại chi phí `PLT` đang cố tránh.
2. Nếu vẫn muốn: tách thành **module bán riêng**, với **chi phí/lần đo** tính được, và **chỉ bán khi đã có panel hoàn chỉnh**. Bài học từ AIIStack: *panel 5 prompt × 1 câu/2 giờ* vẫn **chưa xong sau nhiều tháng** → đây là năng lực vận hành, không phải tính năng.
3. Giữ vững khác biệt cốt lõi: RIGHTLY bán **"nên làm gì với ai, và đã hiệu quả chưa"** — không bán **"AI có nhắc tên tôi không"**.

---

## 8. Chưa kiểm chứng

| # | Điều | Vì sao không kiểm được |
|---|---|---|
| 1 | **Danh tính người/nhóm làm AIIStack** (tên, quốc gia, số người) | `/about` 404, không pháp nhân trong ToS/Privacy, `x.com/aiistack` 404. **Không suy đoán** |
| 2 | **Nội dung workspace sau đăng nhập** (`/app`, `/alerts`, briefing, alert rule) | Cần tài khoản; `/app` → `/login`. **Nội dung "weekly briefing" và "next action worth taking" hoàn toàn chưa kiểm chứng** |
| 3 | **Công thức chấm điểm thật** | `/faq` chỉ nói "versioned model", "normalize within cohort" — **không công bố**. Kết luận "score = hạng" là **suy luận từ dữ liệu**, không phải tài liệu của họ |
| 4 | **Input thô của Momentum** (có phải release velocity? có trọng số star?) | Không công bố. Bảng xếp hạng **không** khớp star count (Weaviate 16.970 star hạng 1; Hugging Face 169.396 star hạng 6) ⇒ không phải star, nhưng **không xác định được là gì** |
| 5 | **Có khách trả tiền thật hay chưa** (pilot) | Không có số liệu; ToS nói billing bị khoá. **Không loại trừ** việc có pilot trả tiền qua đường thủ công ngoài hệ thống |
| 6 | **3.684 bản ghi HN có đúng là 3.684 chủ thể khác nhau** | Chỉ đọc trang 1/185; con số 3.684 là **tuyên bố của họ** |
| 7 | **Chất lượng 12 hồ sơ còn lại** (ngoài ElevenLabs, Aider, Cursor, Opik, Traceloop) | Chỉ đọc 2 hồ sơ đầy đủ + danh sách. Kết luận "chất lượng không đều" dựa trên 2 mẫu + chỉ số tổng hợp (15/27 có score) |
| 8 | **YouTube/Instagram @aiistack có nội dung gì** | YT trả 200 nhưng **không đọc được số video/người theo dõi** trong phiên này |
| 9 | **Wayback snapshot 2025-07-12** | Trả **429 Too Many Requests** từ Wayback — không đọc được. Chỉ có 12/2024, 02/2026, 07/2026, 11/2026 |
| 10 | **Ngày ra mắt chính thức bản intelligence** | Chỉ biết: 02/2026 còn là directory, 09/2026 (`sitemap` lastmod 12/09) đã là intelligence, và ToS ghi "Draft revised 1 October 2026" ⇒ **khoảng 7–9 tháng 2026** |
| 11 | **`ai-stack.com`** (200 nhưng rỗng) là gì | Trang JS-render hoặc parked; không đọc được nội dung. **Không kết luận** |

---

## 9. Nguồn

Tất cả truy cập **30/11/2026** (giờ Việt Nam) trừ khi ghi khác. Mọi URL dưới đây **đọc trực tiếp trong phiên này**.

**Sản phẩm — bề mặt công khai**
- Trang chủ (định vị, 3 score, market map, FAQ rút gọn, "Trust is a feature"): https://www.aiistack.com/
- **Bảng giá 4 gói** ($0 / $129 / $499 / custom; CTA "Contact for pilot"): https://www.aiistack.com/pricing
- Methodology & FAQ ("no paid rank", "scores versioned, cohort-normalized", "claim or correct"): https://www.aiistack.com/faq
- Company graph — **"27 companies matching this view"**: https://www.aiistack.com/companies
- Market maps — **"9 live market maps"**, số công ty từng map, 2 map = 0: https://www.aiistack.com/markets
- Leaderboards — **"27 companies across 7 governed markets"**, **"15 companies with sufficient evidence"**, bảng 15 hạng + GitHub stars: https://www.aiistack.com/leaderboards
- **AI Visibility** — 5 prompt, "No provider answer has been captured yet", "Connect the server-only provider key": https://www.aiistack.com/visibility
- **Launch tracker** — "Funding: 0 sourced", "Product moves: 0 sourced", timeline toàn GitHub release: https://www.aiistack.com/launches
- **Discussions** — 3.684 bản ghi / 14 công ty / 185 trang, "Latest new record seen 8w ago", "HN v1 · Reddit and X require approved API adapters": https://www.aiistack.com/discussions
- Hồ sơ đầy đủ (scorecard, timeline, coverage 45.2/100, pricing posture scrape thô, HN): https://www.aiistack.com/companies/elevenlabs
- Hồ sơ **rỗng** (0 facts, 0 activity, không score, Coverage 17.4/100): https://www.aiistack.com/companies/aider
- Trang provenance / claim: https://www.aiistack.com/claim/78f80535-95b1-47e5-bece-20dffcdc0e539

**Pháp lý — nguồn của kết luận "giá chưa thu được"**
- **Điều khoản dịch vụ** — "Draft revised 1 October 2026", *"Self-serve billing must remain disabled"*, "launch blocker": https://www.aiistack.com/terms-of-service
- **Chính sách riêng tư** — stack Supabase/Stripe/Resend/Upstash/OpenAI/GitHub/HN-Algolia; "required before monetization"; GA/ads bị tắt vì chưa có consent manager: https://www.aiistack.com/privacy-policy
- Liên hệ (chỉ email, không pháp nhân): https://www.aiistack.com/contact

**Kỹ thuật**
- `robots.txt` — chặn `/app /alerts /api /claim`; **cho phép GPTBot/ClaudeBot** đọc trang công khai: https://www.aiistack.com/robots.txt
- `sitemap.xml` — **27** URL `/companies/*`, **24** URL `/compare/*`, `lastmod` hàng loạt (12 URL cùng `2026-09-12T03:09:25.679Z`): https://www.aiistack.com/sitemap.xml
- HTML gốc trang chủ (JSON-LD `Organization` + `WebSite`, `inLanguage: "en"`, `sameAs` X/IG/YT, meta description, `server: Vercel`, `x-powered-by: Next.js`): `curl https://www.aiistack.com/`
- Route probe: `/about` **404**, `/blog` **404**, `/register` **200**, `/app` **307 → `/login`**

**Lịch sử domain (bằng chứng pivot directory → intelligence)**
- Wayback CDX (12 mốc lưu trữ 2024-12 → 2026-07): `http://web.archive.org/cdx/search/cdx?url=aiistack.com&matchType=domain&output=json`
- **Snapshot 2024-12-11** — *"AI STACK Tools Directory"*, 16 category, *"It's free to submit here to enhance your SEO now"*: https://web.archive.org/web/20241211123522/https://www.aiistack.com/
- **Snapshot 2026-02-11** — vẫn là directory (Discover/Submit/Spotlight/Featured): https://web.archive.org/web/20260211122152/https://www.aiistack.com/
- Snapshot 2025-07-12 — **429 Too Many Requests** (không đọc được)

**Biến thể tên miền đã kiểm**
- `aiistack.ai` · `aiistack.io` · `aiistack.co` · `theaistack.com` — **000, không phân giải DNS**
- `ai-stack.com` — **200 nhưng thân trang rỗng**, không xác định được nội dung
- `x.com/aiistack` — **404 "User Profile Not Found"**; `youtube.com/@aiistack` — 200

**Tài liệu RIGHTLY dùng để đối chiếu (không sửa)**
- `BRAND-FOUNDATION.md` §1 (định vị, 3 tầng Radar · Lens · Pipeline)
- `PRD.md` §355 (giả thuyết giá Solo $79 · Growth $199 · Team $399), `RAD-011`, `RAD-027`, `RAD-042`
- `PRD-LENS.md` (score + reason + confidence + hạn dùng — `LEN-008`)
- `PRD-PIPELINE.md` §9 (giá), `PIP-004`, `PIP-021`
- `research/2026-11-29-thi-truong/04-viet-nam-va-sea.md` §1.7 (trần giá SMB Việt), §1.9 (Luật BV dữ liệu cá nhân 1/1/2026)
- `research/2026-11-29-thi-truong/TONG-HOP-THI-TRUONG.md` #1 (moat = vòng học), #2 (confidence + hạn dùng), #11 (sống sót khi mất nguồn)
