# OpenPitch

**Trạng thái:** sản phẩm **có thật nhưng đã chết** (sống 2021 → giữa 2024) · **Ngày khảo sát:** 30/11/2026
**Domain gốc:** `https://openpitch.com` · **Pháp nhân:** không rõ tên công ty, Tracxn ghi "United States" · **Sáng lập:** Nishant Deshpande (CEO), Bryan Stave, Micah Derusha (CTO)
**Góc nhìn:** **buyer-side** (bán cho investor/quỹ), ngược với RIGHTLY (**seller-side**). Đây là khác biệt gốc, mọi so sánh bên dưới phải đọc qua lăng kính đó.

> ⚠ **Đính chính giả thuyết ban đầu — quan trọng nhất của tài liệu này.**
> Manh mối trong đề bài đoán `openpitch.com` là *"nền tảng open startup database / pitch data, nơi startup public hoá deck/metrics để investor tìm"*. **Sai.** OpenPitch **không** phải marketplace công khai, **không** có deck, **không** có directory, **không** cho investor duyệt startup lạ. Nó là **phần mềm cộng tác founder ↔ nhà đầu tư đã có sẵn trong cap table**: tự động lấy dữ liệu ngân hàng, tính runway/burn/revenue, và giúp founder viết update gửi cho stakeholder. Dữ liệu **không công khai** — chỉ chảy trong một graph quan hệ đóng, có phân quyền và thu hồi được.
> Vì vậy câu hỏi "mô hình opt-in hai chiều này dạy gì cho giả thuyết buyer công bố nhu cầu" vẫn trả lời được — nhưng câu trả lời **ngược** với kỳ vọng: OpenPitch không làm bên cầu công bố nhu cầu, nó làm bên cầu **khỏi phải công bố** (xem §4.4).

---

## 1. Xác nhận & nguồn

### 1.1. Cách lấy dữ liệu

`web_search` hỏng (402). Toàn bộ dữ liệu lấy bằng `curl` trực tiếp + **Wayback Machine** (bản `id_` để lấy HTML gốc, giải nén gzip) + **RDAP** + **GitHub API** + **Tracxn**. Ô `web_fetch` không cần dùng vì `curl` đã đủ.

Một phát hiện phụ đáng ghi: `search.brave.com` và `search.marginalia.nu` trả HTML đọc được bằng `curl` — dùng thay `web_search` để tìm nguồn phụ (PitchBook, Tracxn). Bing/DDG trả rác hoặc chặn.

### 1.2. Kiểm 8 domain — không domain nào còn là sản phẩm

| Domain | HTTP | Nội dung thực tế đọc được | Kết luận |
|---|---|---|---|
| **openpitch.com** | **301 → 200** (www) | `<title>`: *"สล็อตเว็บตรง ระบบ API แท้ แตกหนัก รองรับสล็อตวอเลท ไม่มีขั้นต่ำ"* — trang **cá cược/slot Thái Lan**; `og:site_name` = `openpitch`; `last-modified: 24/09/2026`; Cloudflare + CloudFront | ❌ **Không còn là sản phẩm.** Domain đã sang tay chủ khác |
| openpitch.ai | 000 | `curl` timeout 12 s | ❌ không có dịch vụ |
| openpitch.io | 000 | timeout 12 s; RDAP `.io` trả *"No RDAP service is available"* | ❌ không có dịch vụ |
| openpitch.co | 200 | Chỉ 1 dòng JS: `window.onload=function(){window.location.href="/lander"}` | ❌ domain bãi/parked |
| openpitch.app | 000 | `TLS alert internal error` | ❌ không có dịch vụ |
| openpitch.dev | 000 | timeout | ❌ không có dịch vụ |
| openpitch.xyz | 200 | *"openpitch.xyz — Find information, resources and relevant links for openpitch.xyz. **This domain may be for sale.**"* | ❌ parked, đang rao bán |
| openpitch.net | 200 | `<title>`: *"OpenPitch: Find Players, Teams & Book Football Matches"* — *"OpenPitch connects football players and teams. Find teammates, organize matches, book stadiums"* | ❌ **sản phẩm khác hoàn toàn** (bóng đá phong trào), chỉ trùng tên. Không liên quan |

**Kết luận xác nhận:** sản phẩm startup/fintech tên OpenPitch **đã biến mất khỏi web sống**. Bằng chứng duy nhất còn đọc được là **bản lưu Wayback** và **hồ sơ bên thứ ba (Tracxn)**.

### 1.3. Dòng thời gian Wayback — sản phẩm chết giữa 21/05/2024 và 19/08/2024

| Timestamp | HTTP | `<title>` / nội dung | Kết luận |
|---|---|---|---|
| 2022-04-07 | 200 | title rỗng, 2.548 B | domain chưa dựng gì |
| 2023-06-01 | 200 | *"OpenPitch"* — meta: *"OpenPitch automates financial updates, saving time and promoting collaboration between founders and investors."* | site marketing đã sống |
| 2023-09-24 | 200 | site đầy đủ (8.130 B), có banner *"We launched our powerful monthly update feature!"* | sản phẩm đang chạy |
| 2024-02-27 | 200 | site đầy đủ | đang chạy |
| 2024-04-21 | 200 | site đầy đủ, 8.618 B — **bản dùng để phân tích dưới đây** | đang chạy |
| 2024-05-21 | 200 | y nguyên bản 27/02 (cùng digest `HA4HGYJ…`) | **bản thật cuối cùng** |
| 2024-08-19 | 200 | *"สล็อตเว็บตรง ไม่ผ่านเอเย่นต์…"* | **đã thành site cờ bạc** |
| 2025-06-01 · 2025-12-09 · 2026-08-09 | 200 | vẫn site cờ bạc Thái (23–24 KB) | không quay lại |

→ Sản phẩm **ngừng tồn tại trong khoảng < 3 tháng** sau bản lưu cuối. Không có thông báo đóng cửa, không có trang "thanks for the ride", không redirect sang sản phẩm kế.

### 1.4. RDAP `openpitch.com` — domain không bị thả, mà bị **chuyển nhượng**

| Trường | Giá trị |
|---|---|
| `registration` | **2008-07-02** |
| `expiration` | 2027-07-02 |
| `last changed` | 2026-06-30 |
| Registrar | GoDaddy.com, LLC |
| Status | `client delete prohibited`, `client renew prohibited`, `client transfer prohibited`, `client update prohibited` |

Ngày tạo **2008** (không reset về 2024) ⇒ domain **không hết hạn rồi bị đăng ký lại**, mà **được bán/chuyển nhượng nguyên trạng** (aftermarket). Đây là *suy luận từ dữ liệu RDAP*, không phải tài liệu xác nhận — xem §8.

### 1.5. Nguồn phụ xác nhận công ty là thật

**Tracxn** (trang công khai, *"Last updated: November 5, 2026"*) — đọc được toàn văn phần "About":

> *"OpenPitch is a seed company based in United States, founded in 2021 by **Nishant Deshpande**, **Bryan Stave** and **Micah Derusha**. It operates as a Platform automating financial updates, saving time & promoting collaboration between founders & investors."*
> *"OpenPitch has raised **$100K** in funding from **Gener8tor**. The company has **400 active competitors**, including 71 funded and 18 that have exited. Its top competitors include companies like Trade Republic, Moneybox and PiggyVest."*
> Key metrics: *Founded Year 2021 · Location United States · Stage Seed · Total Funding $100K in 1 round · **Latest Funding Round: Seed, Nov 25, 2021** · Investors: Gener8tor · **Ranked 207th among 400 active competitors***

**GitHub org** `OpenPitch` (API công khai):

| Trường | Giá trị |
|---|---|
| `created_at` | **2023-08-16T22:53:07Z** |
| `description` | *"Where Founders & Investors Collaborate"* |
| `blog` | `https://openpitch.com` · `email` `hello@openpitch.com` · `twitter_username` `openpitch1` |
| `public_repos` / `followers` | **0 / 0** |

Tổ chức được lập **8/2023** — tức 2 năm sau khi gọi vốn, và **không có một dòng code công khai nào**. Đây là dấu hiệu đội rất nhỏ, không có văn hoá open-source.

**Không tìm thấy** (đã thử, đều thất bại): Product Hunt (`/products/openpitch` → 404 kể cả trên Wayback), Crunchbase (live → **403 Cloudflare**; Wayback → chưa từng lưu), LinkedIn (`/company/openpitch` → timeout/không lưu), Hacker News (Algolia API: **0 hit** cho "openpitch", chỉ ra OpenSnitch/OpenHatch), Twitter `@openpitch1` (Wayback → 404).

---

## 2. Sản phẩm là gì

### 2.1. Định vị một câu

> **"Where founders and their stakeholders collaborate"** — bảng điều khiển tài chính cho founder (nối tài khoản ngân hàng → tự tính runway/burn/revenue) cộng với công cụ viết **investor update** gửi cho nhà đầu tư/cố vấn đã kết nối, và phía bên kia là dashboard tổng hợp portfolio cho investor.

Nguyên văn homepage (bản 21/04/2024):

- Tiêu đề: *"Where founders and their stakeholders collaborate"*
- Phụ: *"Manage cash flow, streamline updates, and maximize partnerships."*
- Giá trị: *"The best founders leverage their stakeholders' expertise, experience, and connections to address challenges and fuel growth. OpenPitch strengthens partnerships through secure and automated data-sharing, making founders more efficient and empowering their advisors to provide targeted support."*
- Ba khối tính năng: *"Simplified Cash Management — Key financial metrics calculated automatically from bank account transactions. Founders get full details, their stakeholders see high-level summaries."* · *"Powerful Investor Updates — Engaging update templates for founders and consolidated portfolio management for investors. Enhance with AI-assistance!"* · *"Secure Data-Sharing — Data architecture designed for security, simplicity, and transparency with unlimited connections between companies and their stakeholders."*

Meta description (dùng nguyên từ 06/2023 → 05/2024, tức định vị không đổi suốt vòng đời):
> *"OpenPitch automates financial updates, saving time and promoting collaboration between founders and investors."*

### 2.2. Hai phía — nhưng **không phải** marketplace hai chiều

| | **Phía startup (seller / supply)** | **Phía investor & advisor (buyer / demand)** |
|---|---|---|
| Vai trò | **Nguồn dữ liệu** và nguồn "ask" | **Người tiêu thụ** dữ liệu + người trả tiền |
| Được gì | Cash-planning, metrics tự động, update template có AI, kênh nói "tôi cần gì" | Portfolio analytics, update đều đặn, nhìn thấy ai đang gặp khó để can thiệp |
| Trả tiền? | **Không — miễn phí** | **Có — subscription theo số công ty được kết nối** |
| Nguyên văn | *"Our mission is to help more companies succeed, because of that, we are **free to founders**! … we don't put it behind a paywall."* | *"**We charge subscriptions to investors and advisors based on the number of companies they are connected with.**"* |

**Trả lời thẳng câu 1:**

- **Định vị một câu:** phần mềm cộng tác tài chính founder ↔ stakeholder, bán cho phía investor.
- **Hai phía: CÓ, nhưng là "hai phía trong quan hệ có sẵn", không phải chợ hai chiều mở.** Không có chỗ nào cho investor *khám phá* startup lạ: `/investors` chỉ nói về **portfolio của bạn** (*"Empower your portfolio"*, *"Portfolio Analytics — Track fund-level performance"*), không có "discover", "browse", "search startups". Không có deck, không có pitch, không có directory.
- **Ai trả tiền:** **bên cầu (investor/advisor) trả; bên cung (founder) miễn phí.** Đây là **buyer-pays, seller-free** — mô hình **ngược** với RIGHTLY (seller-pays).
- Điều kiện tồn tại của mô hình: **quan hệ đã có trước khi dùng sản phẩm** (founder mời đúng những người đã đầu tư). Giá trị không đến từ việc *tìm* đối tác mới mà từ việc *giữ* quan hệ cũ lành mạnh.

### 2.3. Sản phẩm chạy thế nào (luồng dữ liệu)

```
Founder đăng ký (5 phút)
  → khai demographic: sector, founding date
  → nối tài khoản ngân hàng doanh nghiệp qua Plaid (read-only)
  → hệ thống phân loại giao dịch (revenue / funding / loan …), founder sửa nhãn
  → metrics tự tính: cash balance, runway, burn rate, revenue, profitability
  → founder chọn chia sẻ: (a) update viết tay/AI  (b) metrics mức cao  (c) cả hai
  → update đẩy tới stakeholder đã kết nối (badge "chưa đọc")
  → investor xem dashboard portfolio + đọc update theo tháng
```

Nguyên văn các mắt xích:

- Onboarding: *"The entire process can be completed in **5 minutes**. You will be asked to answer a few demographic questions (i.e. sector, founding date), connect your business bank account(s) through Plaid, and categorize any transactions we need your help on."*
- Nhịp cập nhật: *"Data is pulled from Plaid **on Monday mornings and at the end of each month** to automatically update all metrics."*
- Thông báo: *"Your team will see **notification badges** in your dashboard when there are unread updates. Once viewed, the badge will go away."*
- Lưu trữ: *"Written updates can be accessed through the 'Updates' tab… you can **toggle between months** to see all previous postings."*

### 2.4. Phía founder làm được gì cụ thể

`/founders` — *"Your hub for cash-management and stakeholders relations"*:

1. *"Master Cash-Planning — Understand key financial and operations metrics to set strategies and monitor trends."*
2. *"Impactful Investor Updates — Share high-level financials, track custom KPIs, and write updates in minutes with AI-assistance."*
3. *"Maximize Your Partnerships — Tap into your partners' networks and experience to drive growth and crush challenges."* + ba gạch đầu dòng: *"Invite all stakeholders to connect so no one misses an update."* · *"Help your investors help you with **targeted asks**."*

→ **"Targeted asks"** là mắt xích duy nhất gần với "hai chiều": founder nói rõ mình cần gì (giới thiệu, tuyển người, lời khuyên), investor đọc và hành động. Nhưng **không có matching, không có gợi ý, không có đo kết quả** — xem §5.

### 2.5. Phía investor làm được gì cụ thể

`/investors` — *"Empower your portfolio"*, *"Get the data you need to better support your portfolio **without burdening founders**"*:

1. *"Portfolio Analytics — Track fund-level performance and see high-level financial metrics for each company."*
2. *"Hassle-Free Company Updates — Improve the quality, consistency, and organization of your company updates."*
3. *"Add Value for Your Founders"* — ba gạch đầu dòng: *"Provide founders with valuable cash-planning and efficiency tools"* · *"Celebrate progress and avoid pitfalls through shared financial metrics"* · ***"Capture the data to promote your companies to potential partners"***

Đoạn bán hàng mạnh nhất của cả site, và nó nói thẳng lý do tồn tại:
> *"**Don't hound founders for updates. Help them!** Founders are busy, and investor updates are time-consuming. OpenPitch collects financial metrics automatically through bank account integrations, centralizes KPIs, and helps craft high-quality written updates with AI. **Self-reporting platforms add work for founders, we lighten the load.**"*

---

## 3. Giá

### 3.1. Không có trang giá — và đây là sự thật quan trọng nhất của mục này

Đã kiểm: `openpitch.com/pricing` → **404 trên Wayback** ("The Wayback Machine has not archived that URL"), **không có link `/pricing` trong nav** (nav chỉ có: Home · Founders · Investors & Advisors · About · Log in · Get started). Không có `/blog`. CTA duy nhất là **"Get started for free"**.

⇒ **Giá không được công bố ở bất kỳ đâu trên site.** Con số duy nhất đọc được là **đơn vị tính giá**, nằm lẫn trong FAQ của trang founder.

### 3.2. Ba câu FAQ — toàn bộ những gì công khai về giá

| Câu hỏi | Nguyên văn trả lời |
|---|---|
| *"How does OpenPitch make money?"* | *"We charge **subscriptions to investors and advisors based on the number of companies they are connected with**. We're building a **premium version for founders** that we expect to launch in 2024."* |
| *"What does pricing look like?"* | *"Our mission is to help more companies succeed, because of that, we are **free to founders**! We believe understanding your company's cash health and maintaining strong stakeholder relationships are essential to the mission, so **we don't put it behind a paywall**."* |

### 3.3. Bảng giá — cái biết và cái không biết

| Bên | Gói | Giá | Đơn vị tính | Bằng chứng |
|---|---|---|---|---|
| **Startup / founder** | Miễn phí (vĩnh viễn, theo tuyên bố) | **0** | — | FAQ: *"free to founders"*, *"don't put it behind a paywall"* |
| **Startup / founder** | "Premium" (dự kiến 2024) | **không rõ** | không rõ | FAQ: *"We're building a premium version for founders that we expect to launch in 2024"* — **chưa bao giờ ra** (site đóng băng 02/2024, chết 08/2024) |
| **Investor / advisor** | Subscription | **không công bố số** | **số công ty được kết nối** (quy mô portfolio) | FAQ: *"based on the number of companies they are connected with"* |
| Freemium? | **Có, một nửa**: bên cung free thật, bên cầu có "Get started for free" nhưng mô hình thu tiền nằm ở bên cầu | | | CTA toàn site: *"Get started for free"* |
| Trả theo deal/lead? | **Không** — không có khái niệm deal, lead, hay thành công phí | | | Quét 7 trang đã đọc: `deal` = **0**, `commission` = **0**, `success fee` = **0**; `lead` chỉ xuất hiện dạng *"industry leaders / industry-leading / the leader in data aggregation"* (tính từ), không phải lead-gen |

### 3.4. Đọc gì từ cách định giá này

1. **Neo giá vào "số công ty được kết nối" = neo vào quy mô portfolio**, tức một dạng *seat/AUM-adjacent pricing*. Hợp lý về mặt giá trị (quỹ nhiều công ty → nhiều việc hơn) nhưng **bán rất khó**: investor đã trả tiền cho Affinity/Dealroom/Carta để làm đúng việc này, và "số công ty" là thứ họ **không kiểm soát được** khi tăng.
2. **Bên trả tiền không phải bên tạo ra dữ liệu** ⇒ sản phẩm sống nhờ adoption của bên **miễn phí**. Nghĩa vụ tăng trưởng dồn hết vào founder-side, nơi không có doanh thu để nuôi.
3. **Không có /pricing, không có bảng bậc, không có self-serve checkout** ⇒ không có phễu chuyển đổi tự động. Với một sản phẩm B2B nhỏ, đây thường là dấu hiệu **chưa bán được cho ai** hoặc bán hoàn toàn thủ công.
4. **Không có "trả theo deal"** ⇒ họ cố tình tránh mô hình ăn theo thành công, đúng lựa chọn cho sản phẩm *hạ tầng quan hệ* (không phải lead-gen).

---

## 4. Cơ chế & moat

### 4.1. Opt-in tự nguyện 100% — không crawl một dòng nào

Đây là điểm **hoàn toàn đối lập** với nhóm sản phẩm radar/lead-gen (và với RIGHTLY):

| Câu hỏi | OpenPitch | Hệ quả |
|---|---|---|
| Startup tự upload hay bị crawl? | **Tự nguyện, tự kết nối.** Founder chủ động nối bank qua Plaid, chủ động chọn chia sẻ gì | Không có chi phí thu thập, không có rủi ro điều khoản, không có tầng Xám |
| Dữ liệu đến từ đâu? | **Tài khoản ngân hàng của chính khách hàng** (first-party, read-only) | Nguồn 🟢 sạch nhất có thể: khách sở hữu, khách cấp quyền |
| Ai quyết định chia sẻ? | Founder, theo từng quan hệ, **thu hồi được** | *"All data sharing agreements are approved, managed, and **revocable by founders**. Founders are in full control of their data."* |
| Chia sẻ ở mức nào? | Ba lựa chọn: update (highlights/challenges/**asks**) · metrics mức cao (cash, runway, revenue, burn) · hoặc cả hai | *"You can choose to share company updates…, high-level financial metrics…, or both."* |
| Cái gì **không bao giờ** chia sẻ? | **Giao dịch ngân hàng chi tiết** — chỉ founder thấy | *"*Note: Individual bank transactions are only visible to you."* |
| Khuyến nghị của họ? | Chỉ chia sẻ tài chính với người **đã đầu tư** | *"We recommend only sharing financials with those who that have already invested in your company."* |
| Không public? | **Không public.** Không có profile công khai, không index được, không có SEO | Đây là điều kiện để founder dám chia sẻ |

### 4.2. Chất lượng & kiểm chứng — mạnh ở "cash", yếu ở "MRR"

Đây là chỗ tinh tế nhất và cũng là chỗ dễ bị đọc sai nhất.

**Cái họ làm đúng (và là bài học):** thay vì bắt founder **tự khai** (self-report), họ lấy số **trực tiếp từ ngân hàng**. Nguyên văn `/metrics`:

> *"**Cash-Basis Source of Truth** — Cash is oxygen, so we show the numbers that help you stay alive. **Booked revenue is great, but you can't pay vendors or employees with accounts receivable.** Understand your company's true runway, burn rate, profitability and more powered by **cash inflows and outflows**."*

Và họ bán đúng điểm này như lợi thế so với đối thủ self-report:
> *"**Self-reporting platforms add work for founders, we lighten the load.**"*

**Cái họ KHÔNG làm:**

| Kỳ vọng | Thực tế | Bằng chứng |
|---|---|---|
| Xác minh **doanh thu/MRR** | **Không xác minh MRR.** Họ xác minh **dòng tiền vào** (cash-basis). Doanh thu ghi nhận (booked revenue) bị chính họ nói là không đáng tin để đo sức sống | *"Booked revenue is great, but you can't pay vendors… with accounts receivable"* |
| Số liệu kiểm toán (audited) | **Không.** Là số ngân hàng thô + thuật toán phân loại | *"Our **proprietary algorithm labels transactions** (i.e. revenue, funding, loan)"* |
| Kiểm chứng chéo nhiều nguồn | **Không.** Một nguồn duy nhất: sao kê ngân hàng | Toàn bộ mô tả sản phẩm chỉ nhắc Plaid |
| Chỉ số chất lượng dữ liệu | **Không.** Không có nhãn "dữ liệu này chắc/không chắc" | Không xuất hiện ở bất kỳ trang nào |

**Cơ chế học duy nhất của sản phẩm** — và nó nằm ở tầng dữ liệu, không phải tầng phán đoán:
> *"Our proprietary algorithm labels transactions… and **gets smarter every time you help us with categorization**."*

Tức: founder sửa nhãn giao dịch → bộ phân loại tốt lên. Đây là **supervised classification trên dữ liệu dán nhãn**, không phải học từ kết quả kinh doanh.

### 4.3. Moat — thật, nhưng mỏng, và mỏng đúng chỗ chết người

**Bốn thứ có thể gọi là moat:**

| # | Nguồn moat | Mạnh/yếu | Vì sao |
|---|---|---|---|
| 1 | **Dữ liệu tài chính độc quyền** | ❌ **Yếu** | Không độc quyền: founder sở hữu, thu hồi được, có thể đem cùng số đó sang Visible.vc/Carta/Google Sheets. Plaid là hàng hoá ai cũng mua được |
| 2 | **Graph quan hệ founder ↔ investor** | 🟡 **Trung bình, có điều kiện** | Có switching cost thật (lịch sử update nhiều tháng không mang sang được). Nhưng graph này **là của quan hệ có sẵn**, không phải graph do sản phẩm tạo ra ⇒ không có network effect: investor thứ 2 dùng OpenPitch không làm investor thứ 1 thấy tốt hơn |
| 3 | **Tin cậy & bảo mật như một tính năng bán** | 🟡 **Trung bình** | Họ dựng cả trang `/security`, 256-bit, Plaid, read-only, *"no company identifiable information is ever sent to any third-party LLM"* (rất sớm — 2023). Nhưng đây là **table stakes**, không phải moat |
| 4 | **Free-for-founders như vũ khí phân phối** | 🟡 **Trung bình** | Giảm ma sát đúng chỗ. Nhưng free không tạo doanh thu, và **không tạo ra lý do ở lại** nếu không có investor bên kia |

**Điều kiện sống của mô hình hai chiều — và OpenPitch vi phạm đúng một nửa:**

Nguyên tắc RIGHTLY đã ghi trong `SWOT-PESTEL-RADAR-HAI-CHIEU.md` §2: *"Hai chiều tự nuôi nhau — chỉ đúng khi một bên có giá trị **dùng một mình**"*.

- **Founder dùng một mình: ĐƯỢC** — cash-planning/runway là giá trị độc lập, không cần investor. ✅
- **Investor dùng một mình: KHÔNG** — dashboard portfolio rỗng nếu founder chưa nối bank và chưa post update. ❌
- **Nhưng bên dùng-được-một-mình lại là bên MIỄN PHÍ.** ⇒ Không có doanh thu; bên trả tiền lại là bên **phụ thuộc hoàn toàn** vào bên kia. Đây là **chicken-and-egg cổ điển, cộng thêm monetization lệch pha**.

### 4.4. Mô hình opt-in giải bài "bên cầu không muốn lộ nhu cầu" — **bằng cách đảo chiều, không bằng cách thuyết phục**

Đây là phần quan trọng nhất của tài liệu, vì nó trả lời trực tiếp giả thuyết của RIGHTLY.

**Bài toán RIGHTLY đang gặp** (đã ghi trong `SWOT-PESTEL-RADAR-HAI-CHIEU.md` §1.3 và §2): *"hai chiều thường thất bại vì **bên mua không muốn công bố nhu cầu** (mất lợi thế đàm phán, bảo mật procurement, sợ bị bán hàng)"*.

**OpenPitch không giải bài đó. Nó xoá bài đó bằng cách đổi người phải nói.**

| | Mô hình "buyer công bố nhu cầu" | Mô hình OpenPitch |
|---|---|---|
| Ai phải nói ra điều mình muốn? | **Bên mua** (người có tiền, có quyền từ chối) | **Bên cung** — founder nói *"asks"*: tôi cần intro / tuyển người / lời khuyên |
| Bên mua làm gì? | Đăng nhu cầu, chờ được chào | **Chỉ tiêu thụ.** Đọc dashboard, đọc update, chọn giúp hay không |
| Vì sao bên mua chịu ở trong hệ? | Vì được lợi (shortlist) | **Vì họ đã ở trong quan hệ rồi** — đã đầu tư, có nghĩa vụ theo dõi, có lợi ích trực tiếp |
| Rủi ro lộ nhu cầu của bên mua | Cao (lộ ngân sách, lộ ý định) | **Bằng 0** — họ không khai gì cả |
| Động lực của bên cung | Được visibility | **Được giúp đỡ cụ thể** (intro, hire), và được giảm việc (metrics tự động) |

**Ba cơ chế làm opt-in này chạy được — RIGHTLY nên nhớ cả ba:**

1. **Nhu cầu của buyer được *thay thế* bằng dữ liệu khách quan.** Investor không cần nói "tôi muốn tìm công ty có runway 18 tháng đang gặp khó về GTM"; anh ta chỉ cần **nhìn runway và update** của portfolio. Nhu cầu trở thành **hành vi đọc**, không phải lời khai.
2. **Quyền xem có cơ sở quan hệ, không phải cơ sở công khai.** Người xem là người **đã đầu tư** — đúng khuyến nghị của chính sản phẩm. Đây là điều kiện pháp lý và tâm lý để founder dám chia sẻ: *"We recommend only sharing financials with those who that have already invested in your company."*
3. **Kiểm soát tiết lộ theo từng đối tượng, thu hồi được.** Founder chọn mức chia sẻ (update / metrics / cả hai), giao dịch thô không bao giờ ra ngoài. Rủi ro bị chuyển xuống mức "chấp nhận được" ⇒ opt-in trở thành lựa chọn hợp lý thay vì hành vi tự sát.

**Vì vậy, cách mô hình này "giải" bài bên cầu:**
> Nó không làm bên cầu **chịu** công bố. Nó làm bên cầu **khỏi phải** công bố — bằng cách dựng một đường ống mà ở đó *nhu cầu được suy ra từ quyền truy cập đã có*, và *lời khai duy nhất cần thiết là của bên cung, bên có động lực nói*.

### 4.5. Vì sao moat này không cứu được sản phẩm

Đối chiếu với chính tiêu chí RIGHTLY đã đặt (`SWOT…md` §1.4): *"**Bị hiểu là directory** — hai chiều mà không có matching thật = danh bạ, và danh bạ không giữ được giá"*.

OpenPitch **tránh được bẫy directory** (vì quan hệ là thật, không phải danh bạ), nhưng rơi vào bẫy kế tiếp: **tránh directory bằng cách trở thành dashboard**. Và dashboard:
- không có phán đoán ⇒ không có lý do trả tiền cao hơn Google Sheets;
- không có matching ⇒ không có network effect;
- không có outcome ⇒ không có vòng học ⇒ không có gì tốt lên theo thời gian;
- cạnh tranh trực diện với Visible.vc, Foundersuite, Carta, Notion template — tất cả đều rẻ hơn hoặc đã có sẵn trong hệ sinh thái của investor.

Kết cục quan sát được: **$100K funding (2021) → chết (<3 năm) → domain bán cho chủ site cờ bạc.**

---

## 5. Bốn câu then chốt

| # | Câu hỏi | Trả lời | Bằng chứng |
|---|---|---|---|
| 1 | **Có phán đoán** (score + lý do + confidence)? | **KHÔNG** | Không có bất kỳ điểm số, xếp hạng, hay xác suất nào trên toàn bộ site. Có **con số đo** (runway, burn, revenue, profitability) nhưng đó là *measurement*, không phải *judgment*: không có "công ty này phù hợp với bạn vì…", không có "investor này nên gặp founder kia". Các từ "match", "score", "rank", "ranking", "fit" **không xuất hiện** trong toàn văn 6 trang đã đọc; "recommend" chỉ xuất hiện **một lần** và theo nghĩa khuyên dùng, không phải gợi ý tự động: *"We recommend only sharing financials with those who that have already invested in your company."* ⇒ không có bất kỳ cơ chế gợi ý/xếp hạng nào |
| 2 | **Có confidence?** | **KHÔNG** | Không có nhãn độ tin cậy cho bất kỳ metric nào. Độ tin cậy được truyền đạt **gián tiếp qua cơ chế nguồn** (Plaid, read-only, bank-level encryption) chứ không qua chỉ số hiển thị. Người dùng không biết "con số runway này đúng được bao nhiêu %" |
| 3 | **Có hành động** (match/gợi ý)? | **MỘT PHẦN (yếu)** | Có **"targeted asks"**: founder nêu rõ mình cần gì, investor đọc và tự quyết định giúp (*"Help your investors help you with targeted asks"*). Có **notification badge** thúc hành vi đọc. **Nhưng:** không có NBA, không gợi ý "nên làm gì tiếp", không soạn lời, không match ai với ai, không có hạn chót/ưu tiên. Hành động là **do người đọc tự nghĩ ra** |
| 4 | **Có vòng học từ outcome** (deal closed → cải thiện matching)? | **KHÔNG** | Không có khái niệm "deal", "closed", "intro thành công", "kết quả". Không có nơi nào để ghi nhận "lời khuyên này đã giúp được". Vòng học **duy nhất** tồn tại là ở tầng dữ liệu: *"Our proprietary algorithm labels transactions… and **gets smarter every time you help us with categorization**"* — học **phân loại giao dịch**, không học **chất lượng phán đoán** |

### 5.1. Đọc bảng này đúng cách

**Đây không phải bốn lỗi riêng lẻ — đây là một kiến trúc.** OpenPitch chọn làm rất tốt **tầng dữ liệu** (nguồn sạch, tự động, bảo mật) và **bỏ trắng tầng phán đoán**. Kết quả là một sản phẩm *đo lường* chứ không phải sản phẩm *quyết định*.

Đối chiếu với RIGHTLY — nơi bốn câu này là **xương sống kiến trúc**, không phải tính năng:

| Câu | RIGHTLY | Trạng thái |
|---|---|---|
| 1. Phán đoán có score + lý do | `LEN-008` — *"Chấm điểm theo §5, **kèm lý do đọc được**"* (P0, *một phần*) | ✅ có thiết kế |
| 2. Có confidence | `LEN-012` — *"**Độ tin cậy** của quyết định; tin cậy thấp thì vào mục 'cần xem xét'"* (P0, *chưa có*) | ✅ có thiết kế, **chưa xây** |
| 2b. Có kỳ vọng kết quả | `LEN-014` — *"**Kết quả kỳ vọng** ('kiểu tín hiệu này có ~x% phản hồi')"* (P1, *chưa có*) | 🟡 có thiết kế |
| 3. Có hành động | `LEN-011` sinh **NBA**; `PIP-001` 2–3 phương án mở lời; `PIP-009` `warm_outreach` | ✅ có thiết kế |
| 4. Vòng học từ outcome | `PIP-016` ghi `Có deal`/`Mất`/`Sai người`; `PIP-017` pipeline tự chảy; `PIP-019` giá trị deal + lý do thắng/thua; `PIP-021`/`PIP-022` trọng số học theo segment | ✅ có thiết kế, **chưa xây** |

⇒ **Khác biệt cấu trúc giữa RIGHTLY và OpenPitch không phải "nhiều tính năng hơn" — mà là OpenPitch thiếu hẳn tầng quyết định.** Đó là lý do một sản phẩm "dễ thương, đúng nhu cầu, bảo mật tốt" vẫn chết: nó **không trả lời được câu hỏi mà người dùng trả tiền để hỏi** (*"tôi nên làm gì?"*).

---

## 6. Điểm mạnh/điểm yếu

### 6.1. Điểm mạnh — bảy thứ đáng học, kể cả từ một sản phẩm đã chết

| # | Điểm mạnh | Bằng chứng | Vì sao đáng học |
|---|---|---|---|
| 1 | **Chọn đúng bên trả tiền** | Investor/advisor trả, theo số công ty kết nối | Bên trả tiền là bên có **ngân sách** và **lý do thường trực** (nghĩa vụ theo dõi portfolio). Không phải thuyết phục họ mua — họ đã phải làm việc này bằng Excel |
| 2 | **Nguồn dữ liệu 🟢 first-party, không crawl** | Plaid, read-only, khách cấp quyền | Không chi phí thu thập, không rủi ro điều khoản, không cần luật sư, không cần kill switch. **Sống 3 năm với $100K là bằng chứng chi phí cực thấp** |
| 3 | **Bán "giảm việc" thay vì "thêm dữ liệu"** | *"Self-reporting platforms add work for founders, we lighten the load"* / *"Don't hound founders for updates"* | Định vị ngược xu hướng: không bán thêm insight, bán **bớt việc**. Đây là WTP dễ hơn nhiều |
| 4 | **Privacy là kiến trúc, không phải trang chính sách** | Giao dịch thô không bao giờ chia sẻ; phân quyền theo quan hệ; thu hồi được; *"no company identifiable information is ever sent to any third-party LLM"* (từ 2023) | Guardrail LLM được viết **trước** khi AI tràn lan. Rất sớm và rất đúng |
| 5 | **AI dùng đúng chỗ** | *"Use AI… or not!"* — AI chỉ để **viết**, founder luôn có quyền tự viết | Không để AI phán đoán thay người. Tránh được cả rủi ro lẫn ảo giác |
| 6 | **Onboarding 5 phút** | *"The entire process can be completed in 5 minutes"* | Chuẩn để so — RIGHTLY nên lấy làm mốc cho luồng kết nối đầu tiên |
| 7 | **Định vị một câu, không đổi suốt vòng đời** | Meta description giống nguyên văn 06/2023 → 05/2024 | Kỷ luật định vị. Không pivot giữa đường (đây vừa là điểm mạnh vừa là nguyên nhân chết — xem 6.2 #7) |

### 6.2. Điểm yếu — bảy thứ, trong đó ba cái là nguyên nhân chết

| # | Điểm yếu | Bằng chứng | Mức |
|---|---|---|---|
| 1 | **Không có tầng phán đoán** | §5: không score, không confidence, không match, không NBA | 🔴 **Chết người** — biến sản phẩm thành dashboard, không giữ được giá |
| 2 | **Không có vòng học từ outcome** | Chỉ học phân loại giao dịch; không có khái niệm deal closed | 🔴 **Chết người** — sản phẩm không tốt lên theo thời gian, không có moat động |
| 3 | **Monetization lệch pha** | Bên tạo giá trị (founder) free; bên trả tiền (investor) phụ thuộc 100% vào bên kia | 🔴 **Chết người** — chicken-and-egg không có lối ra |
| 4 | **Không có /pricing, không có bậc giá** | `/pricing` → 404; nav không có link; giá nằm lẫn trong FAQ | 🟠 Không có phễu chuyển đổi, không đo được WTP |
| 5 | **Neo giá vào "số công ty kết nối"** | FAQ | 🟠 Bán khó: investor không kiểm soát được số đó, và đã trả cho Affinity/Dealroom |
| 6 | **Không có bằng chứng traction nào** | 0 repo GitHub, 0 follower, không Product Hunt, không Crunchbase, không case study, không logo khách, không blog | 🟠 Không chứng minh được đã có ai dùng |
| 7 | **Cạnh tranh trực diện với hạ tầng đã có** | Visible.vc, Foundersuite, Carta, Google Sheets; Tracxn xếp lẫn với Trade Republic/Moneybox/PiggyVest (bị hiểu sai category) | 🟠 Không có khác biệt cấu trúc |

### 6.3. Điều đáng chú ý nhất: họ chết **dù** làm đúng nhiều thứ

OpenPitch làm đúng: định vị rõ, chọn đúng bên trả tiền, nguồn dữ liệu sạch, privacy nghiêm, onboarding nhanh, AI có guardrail. Vẫn chết.

Điều đó nói rằng **"làm đúng các mảnh vệ tinh" không đủ** — phải có **tầng quyết định** (score + lý do + confidence + hành động + vòng học). Đây chính là toàn bộ lý do RIGHTLY tồn tại, và là bài học trung tâm của tài liệu này.

---

## 7. Bài học cho RIGHTLY

### 7.1. Trả lời thẳng câu hỏi lớn: có nên copy mô hình hai chiều opt-in này?

**Copy *nguyên tắc*, không copy *hình dạng*. Và tuyệt đối không copy phần monetization.**

| Khía cạnh | Có nên copy? | Lý do |
|---|---|---|
| **Opt-in làm nguồn dữ liệu gốc thay vì crawl** | ✅ **Có, ngay** | Nguồn 🟢 first-party là nguồn rẻ nhất, sạch nhất, bền nhất. OpenPitch chứng minh sống 3 năm với $100K là khả thi khi không phải trả tiền cho dữ liệu |
| **Bên cung công bố, bên cầu im lặng** | ✅ **Có, nhưng đảo người** | Xem 7.2 — đây là bài học giá trị nhất, và nó **phủ định** giả thuyết "buyer công bố nhu cầu" |
| **Kiểm soát tiết lộ theo từng quan hệ + thu hồi** | ✅ **Có** | Đúng bản chất "bên cầu không muốn lộ" — cho họ **quyền rút**, không cho họ **nghĩa vụ khai** |
| **Miễn phí cho bên cung, thu tiền bên cầu** | ❌ **Không** | RIGHTLY là seller-pays. Đảo ngược mô hình này = đảo ngược toàn bộ go-to-market và toàn bộ `PIP-018` (báo cáo chi phí theo kênh) |
| **Dashboard không có phán đoán** | ❌ **Không** | Đây là lý do OpenPitch chết. Bất kỳ tính năng nào của RIGHTLY chỉ hiển thị số mà không kèm "nên làm gì / tin được bao nhiêu / vì sao" đều là bước đầu tiên sao chép lỗi của họ |
| **Không công bố giá** | ❌ **Không** | Xem 7.6 |

### 7.2. Bài học trung tâm: opt-in hai chiều **không** dạy RIGHTLY "buyer hãy công bố nhu cầu" — nó dạy điều ngược lại

**Giả thuyết của RIGHTLY** (`SWOT…md` §2): *"Bên mua **sẽ công bố nhu cầu**"* → thực tế cần kiểm: *"Phần lớn không, trừ khi bắt buộc: tender/RFP, hoặc đổi lấy shortlist im lặng."*

**OpenPitch là bằng chứng thực nghiệm cho nhánh thứ hai, và nó đi xa hơn:**
> Không chỉ "buyer không công bố" — mà **thiết kế đúng là làm cho buyer không cần công bố gì cả.** Nhu cầu của buyer được thay bằng **quyền truy cập vào dữ liệu mà quan hệ đã cho phép họ xem**.

**Cụ thể hoá thành ba quy tắc cho RIGHTLY:**

**[RAD] 1. Giữ làn cầu ở dạng *công bố bắt buộc* + *suy ra*, không xin buyer đăng bài.**
`RAD-004` (*"Tín hiệu cầu: bình luận và bài trong nhóm Facebook công khai (provider), bình luận YouTube, Voz/Tinhte"*) hiện dựa vào nội dung **công khai** — đúng hướng, nhưng đó là nhu cầu **hội thoại** (độ chắc thấp–trung bình theo bảng §1.3 của `SWOT…md`). OpenPitch cho thấy một làn cầu **chắc hơn** tồn tại: **nhu cầu được suy ra từ dữ liệu vận hành mà người ta đã phải công bố vì lý do khác** (với họ: sao kê ngân hàng; với VN: gói thầu trên `muasamcong`, tuyển dụng, thay đổi tech stack).
**Thay đổi cụ thể:** thêm vào `RAD-004` một nhánh "cầu suy từ vận hành" — trước hết là **tuyển dụng** (job post = nhu cầu có ngân sách, công khai, hợp pháp) và **gói thầu** (đã có trong SWOT §1.3). Không thêm nguồn mới; thêm **cách đọc** nguồn đã có.

**[RAD] 2. Nếu muốn buyer khai nhu cầu, dùng "shortlist im lặng" — không dùng "đăng bài".**
OpenPitch không có cơ chế này, nhưng cấu trúc của họ chỉ ra nó: buyer chấp nhận ở trong hệ **vì được lợi**, không vì được đăng. Bản Việt hoá:
- Buyer khai **ẩn danh** ba trường: ngách, khoảng ngân sách, hạn chót. Không tên, không công ty, không public.
- Hệ trả về **shortlist 5–10 ứng viên đã kiểm chứng** (`RAD-010` huy hiệu bằng chứng + `LEN-008` lý do).
- Seller chỉ thấy **"có N người mua phù hợp đang xem hồ sơ của bạn"** — tín hiệu cầu, không lộ danh tính.
- Danh tính mở **chỉ khi buyer chủ động bấm "muốn liên hệ"** (double opt-in).
**Vì sao đúng cho RIGHTLY:** nó thoả đồng thời ba ràng buộc — buyer không lộ nhu cầu (§1.3 `SWOT…md`), seller có tín hiệu để hành động, và **không có spam** vì seller không thể chủ động nhắn trước khi buyer mở cửa (khớp `PIP-005` *"Gợi ý nhắn riêng **chỉ mở** sau khi người đó phản hồi"*).
**Gắn vào:** `RAD-023` (watchlist mở rộng thành "chủ đề cầu" ở GĐ2) — thêm loại watchlist "nhu cầu ẩn danh của buyer".

**[PLT] 3. Opt-in phải có *đối ứng*, nếu không sẽ lặp lại lỗi OpenPitch.**
OpenPitch: founder chia sẻ (opt-in) → investor hưởng → **founder không nhận lại gì ngoài "được giúp"**. Đó là opt-in **một chiều**, và nó không tạo network effect.
RIGHTLY đã có mầm đúng: `PIP-021` — *"Prior gộp ẩn danh, **opt-in**"*.
**Thay đổi cụ thể:** biến nó thành **data co-op có đối ứng**: workspace đóng góp outcome (`PIP-016`) → nhận prior ngành đã gộp; không đóng góp → chỉ dùng prior của chính mình. Đóng góp **nhiều** (có `PIP-019` giá trị deal) → prior chi tiết hơn. Đây là "trả bằng dữ liệu để nhận dữ liệu" — đúng bài học OpenPitch nhưng **có vòng quay**.

**Tóm lại câu 7.2:** mô hình opt-in hai chiều của OpenPitch **không** chứng minh "buyer sẽ công bố nhu cầu". Nó chứng minh: **khi quyền xem đã có cơ sở quan hệ, buyer không cần công bố — và đó là cách duy nhất để hai chiều chạy mà không phải thuyết phục bên mạnh thế.**

### 7.3. Bốn câu then chốt → bốn yêu cầu RIGHTLY phải làm **trước** khi mở rộng

OpenPitch chết vì bỏ trắng tầng quyết định. RIGHTLY **đã thiết kế đủ bốn tầng** nhưng **chưa xây** (xem §5.1). Bài học không phải "học thêm" mà là **thứ tự thi công**:

**[LEN] 4. Không hiển thị một con số nào mà thiếu ba thứ: lý do, độ tin cậy, kỳ vọng.**
OpenPitch hiển thị runway/burn/revenue **trần trụi** — và vì thế nó chỉ là dashboard. RIGHTLY có `LEN-008` (điểm + lý do), `LEN-012` (confidence), `LEN-014` (kỳ vọng kết quả) — nhưng cả ba đang *"chưa có"/"một phần"*.
**Quy tắc cứng đề xuất:** trong UI, **không tồn tại** component hiển thị score mà không kèm `reason + confidence + expected_outcome`. Nếu thiếu dữ liệu để tính confidence → hiển thị "chưa đủ dữ liệu", **không** hiển thị số. Đây là khác biệt cấu trúc duy nhất khiến RIGHTLY không bị hiểu là dashboard.

**[LEN] 5. Xác minh bằng *nguồn gốc*, không bằng *lời khai* — và nói rõ đang xác minh cái gì.**
OpenPitch dạy hai điều cùng lúc, một dương một âm:
- **Dương:** thay self-report bằng nguồn gốc (bank) → chính xác hơn, ít việc hơn cho người dùng, bán được bằng câu *"we lighten the load"*.
- **Âm:** họ xác minh **dòng tiền**, không xác minh **MRR** — và họ nói thẳng điều đó (*"Booked revenue is great, but you can't pay vendors with accounts receivable"*). **Đó là sự trung thực đáng copy.**
**Áp cho RIGHTLY:** mở rộng `RAD-010` (huy hiệu bằng chứng) theo **thứ bậc nguồn**, không theo số lượng huy hiệu — hạng 1: nguồn tự chứng minh (gói thầu, hoá đơn, job post, hợp đồng đã ký); hạng 2: nhiều người độc lập nói cùng một điều; hạng 3: người dùng tự khai. Và **ghi rõ trên UI** huy hiệu nào thuộc hạng nào — đừng để "bằng chứng" và "lời khai" trông giống nhau.

### 7.4. Bài học về monetization — ba điều phải tránh

**[PLT] 6. Công bố giá, và công bố *đơn vị* giá, ngay từ GĐ2.**
OpenPitch giấu giá trong FAQ, không có `/pricing`, không có bậc. Kết quả: không có phễu, không đo được WTP, không có doanh thu công khai, và **không ai biết sản phẩm đắt hay rẻ** — kể cả người muốn mua.
RIGHTLY đã có giá neo trong `SWOT…md` §6 (990k / 2.490k / 5.900k VNĐ). **Việc phải làm:** dựng `/pricing` với ba bậc + đơn vị tính rõ (theo workspace/tháng, theo quyết định, hay theo kênh) **trước Cổng 2**. Không có trang giá = không có sản phẩm B2B.

**[PIP] 7. Đơn vị giá phải là thứ *khách kiểm soát được*.**
OpenPitch neo vào "số công ty được kết nối" — investor không kiểm soát, và nó phạt đúng người thành công nhất (quỹ nhiều portfolio). Với RIGHTLY: đơn vị đúng là **thứ khách bật/tắt được** (số workspace, số kênh, số quyết định) — khớp `PIP-018` (báo cáo chi phí theo kênh) vì chỉ khi đơn vị giá khớp đơn vị đo thì khách mới tính được ROI.

**[PIP] 8. Không bán "visibility", bán "quyết định + kết quả đo được".**
OpenPitch bán *"giúp founder được giúp"* — một lợi ích không đo được, nên không neo được giá. `SWOT…md` §2 đã ghi đúng: *"Bán **quyết định + lead có bằng chứng**, không bán listing"*. OpenPitch là bằng chứng cho vế sau: bán listing/visibility → giá về 0.

### 7.5. Bài học về vòng học — điều kiện sống còn

**[PIP] 9. Không có `PIP-016` (ghi outcome) thì toàn bộ `PIP-021`/`PIP-022` (trọng số học) là vô nghĩa.**
Đây là bài học đắt nhất của OpenPitch. Họ **có** một vòng học — nhưng học sai tầng: phân loại giao dịch tốt lên (*"gets smarter every time you help us with categorization"*), còn **phán đoán về con người thì không tốt lên chút nào**, vì họ không có nơi nào ghi "lời khuyên này có giúp được không".
RIGHTLY có `PIP-016` (1 cú bấm: `Có cuộc gọi` / `Có deal` / `Mất` / `Sai người`) — trạng thái *"chưa có"*. **Đây phải là P0 tuyệt đối trước GĐ3**, không phải P0 trên giấy. Nếu không có outcome, RIGHTLY sẽ lặp lại đúng OpenPitch: dữ liệu sạch hơn, phán đoán không tốt hơn, và sau 3 năm vẫn không có moat.

**[PIP] 10. Đo *chất lượng* phán đoán, không chỉ *số lượng* hành động.**
OpenPitch có `notification badge` (thúc đọc) nhưng không đo "đọc xong có giúp được gì". RIGHTLY nên tách hai chỉ số: **acceptance** (chấp nhận gợi ý) và **outcome rate** (chấp nhận → có cuộc gọi → có deal). `PLT-024` (nhật ký `served/opened/accepted/skipped/expired`) đã đủ dữ liệu cho cái đầu; cái sau cần `PIP-016`.

### 7.6. Bài học về chi phí & pháp lý — củng cố chiến lược 🟢 của RIGHTLY

**[PLT] 11. Nguồn 🟢 first-party là con đường sống 3 năm với $100K — bằng chứng định lượng.**
OpenPitch: không crawl, không mua dữ liệu, không cần kill switch, không cần luật sư, **$100K nuôi 3 năm** (2021 → 2024). Đối chiếu: GummySearch chết vì *một* điều khoản với 135.000 người dùng và $35k MRR (`SWOT…md` §1.4).
**Hệ quả cho RIGHTLY:** `PRD-NEN-TANG.md` §4 nguyên tắc 5 (*"Vùng xám là cầu nối, không phải nền móng… phải tắt được trong ≤ 1 giờ"*) **đúng và nên giữ nguyên**. Nhưng OpenPitch cho thấy một mức mạnh hơn: **có những sản phẩm sống hoàn toàn bằng 🟢 và không cần 🟠 nào.** RIGHTLY nên xem 🟠 là **tuỳ chọn tăng tốc**, không phải **điều kiện khởi động** — và `PLT-025` (go/no-go pháp lý) chỉ nên chặn 🟠, không được chặn GĐ1.

**[PLT] 12. Privacy là tính năng bán được, không chỉ là tuân thủ.**
OpenPitch dựng `/security` thành trang bán hàng: *"All data sharing agreements are approved, managed, and revocable by founders"*, *"256-bit encryption"*, *"no company identifiable information is ever sent to any third-party LLM"*. Với một sản phẩm mà người dùng phải **chia sẻ dữ liệu tài chính nhạy cảm**, đây là điều kiện để opt-in xảy ra — không phải trang phụ lục.
**Áp cho RIGHTLY:** cần một trang/khối "quyền của bạn với dữ liệu" nói rõ ba điều bằng tiếng Việt thường: (a) dữ liệu nào rời khỏi máy bạn, (b) ai thấy, (c) xoá/thu hồi bằng cách nào.

### 7.7. Có áp được cho VN không? "Startup/AI product công bố nhu cầu tìm khách"

**Trả lời: áp được — nhưng phải đảo chiều, và phải chọn đúng loại "nhu cầu".**

**Vì sao "startup công bố nhu cầu tìm khách" KHÔNG chạy như marketplace:**
1. Đó là **self-promotion**, gặp đúng rào cản ngược: người mua VN **dị ứng bị bán hàng sau khi lộ nhu cầu** (`SWOT…md` §3.3, dòng 128). Startup đăng "tôi cần khách" = mời mọi người bán vào; người mua không vào.
2. **Không có bằng chứng** đi kèm lời tự công bố ⇒ đúng cái `SWOT…md` §1.3 gọi là *"Xác minh lời tuyên bố"* — chỗ nhóm radar hiện tại đều thua.
3. **Không có lý do thường trực** để hai bên gặp: nhu cầu "tìm khách" của startup là vô hạn, nhu cầu "mua" của khách là hữu hạn và **không công khai**.

**Vì sao bài học OpenPitch vẫn áp được — ở ba nơi có "quan hệ đã có trước":**

| Bối cảnh VN | Quan hệ đã có | Ai công bố (bên có động lực) | Ai im lặng (bên có tiền) | Đánh giá |
|---|---|---|---|---|
| **Quỹ/angel ↔ startup trong portfolio** | Đã đầu tư | Startup công bố **ask** (intro, tuyển, khách hàng đầu) | Quỹ chỉ tiêu thụ, chọn giúp | 🟢 **Sát OpenPitch nhất** — bản Việt hoá khả thi, thị trường nhỏ nhưng trả tiền được |
| **Doanh nghiệp ↔ nhà cung cấp trong chuỗi** | Đã có hợp đồng | Nhà cung cấp công bố năng lực + ca thắng | Doanh nghiệp chỉ xem, không khai nhu cầu | 🟡 Khả thi, nhưng cần hồ sơ năng lực có bằng chứng |
| **Nhà nước ↔ nhà thầu (`muasamcong`)** | **Công bố bắt buộc theo luật** | Nhà nước công bố (bắt buộc) | — | 🟢 **Mạnh nhất** — không cần thuyết phục ai công bố (`SWOT…md` §1.3 đã chỉ ra) |

**Khuyến nghị cụ thể cho VN:**
- ❌ **Đừng** xây "startup đăng nhu cầu tìm khách" như một marketplace. Đó là bán visibility cho bên yếu thế, và `SWOT…md` §2 đã kết luận: *"Bán **quyết định + lead có bằng chứng**, không bán listing"*.
- ✅ **Nên** xây **"hồ sơ năng lực có bằng chứng"** (verified profile: ca thắng, khách đã dùng, chứng chỉ, job post đang tuyển) + **"shortlist im lặng"** (buyer khai ẩn danh ngách/ngân sách/hạn → nhận 5–10 ứng viên; seller chỉ thấy *"có N buyer đang xem"*). Đây là bản Việt hoá trung thực của mô hình OpenPitch: **bên yếu thế công bố, bên mạnh thế tiêu thụ trong im lặng.**
- ✅ **Ưu tiên tuyệt đối làn cầu *công bố bắt buộc*** (`muasamcong` + RFP nội bộ doanh nghiệp lớn) trước làn cầu *hội thoại* (`RAD-004`). OpenPitch cho thấy một sản phẩm có thể sống bằng **một** nguồn 🟢 hẹp nhưng **chắc** — không cần quét 850 nguồn.

### 7.8. Ba câu hỏi kiểm tra — dùng trước mọi quyết định mở rộng hai chiều

1. **Bên nào trong hai bên có *lý do thường trực* để ở trong hệ, không cần thuyết phục?** (OpenPitch: investor — nghĩa vụ theo dõi portfolio. RIGHTLY: seller — doanh số.)
2. **Nếu bên kia không bao giờ khai gì, sản phẩm còn chạy không?** (OpenPitch: có — nhu cầu suy từ quyền xem. RIGHTLY: phải có — nhu cầu suy từ gói thầu/tuyển dụng.)
3. **Bên trả tiền có phải bên tạo ra giá trị không?** (OpenPitch: **không** → chết. RIGHTLY: **có** → giữ nguyên, đừng đảo.)

---

## 8. Chưa kiểm chứng

Ghi rõ để không ai dùng suy luận của báo cáo này như dữ kiện:

| # | Điều | Vì sao chưa kiểm chứng |
|---|---|---|
| 1 | **Giá tiền cụ thể** của gói investor | Không công bố ở bất kỳ đâu; không có `/pricing` (404 trên Wayback); chỉ biết **đơn vị** là "số công ty được kết nối", không biết bậc/giá/chu kỳ |
| 2 | **Có bao nhiêu khách trả tiền, MRR/ARR** | Không có số nào ở bất kỳ nguồn nào. Tracxn chỉ có vòng gọi vốn, không có doanh thu |
| 3 | **Có bao nhiêu founder/investor đã dùng** | Không có logo khách, không case study, không testimonial, không số người dùng |
| 4 | **Lý do chết** | Không có thông báo đóng cửa, không blog, không tweet lưu được (`@openpitch1` → Wayback 404, không có bản lưu). Không phân biệt được: đóng cửa / bán tài sản / founder đi làm việc khác / hết tiền |
| 5 | **Domain sang tay thế nào** | RDAP: `registration 2008-07-02` (không reset) ⇒ **suy luận** là chuyển nhượng aftermarket, không phải hết hạn. Không có tài liệu xác nhận. Không rõ chủ mới là ai |
| 6 | **Giao diện app thật** | `app.openpitch.com` là SPA client-rendered; bản lưu Wayback 13/04/2024 chỉ lưu được **trang CSS/dev panel** (*"Accent color / Appearance / Panel background / Scaling / Theme"*), không lưu UI sản phẩm. Hiện `app.openpitch.com` timeout, DNS trỏ `103.199.79.14` (không phải Cloudflare của domain chính) ⇒ **không kiểm chứng được trong app có "match/score" ẩn hay không**. Kết luận §5 dựa trên **toàn bộ nội dung marketing + FAQ**, không dựa trên app |
| 7 | **Pháp nhân, địa chỉ, số nhân sự** | Tracxn ghi *"United States"*, không có tên công ty/tiểu bang. GitHub org không có địa chỉ. Không tìm được LinkedIn/crunchbase (403/timeout) |
| 8 | **Chương trình gener8tor nào** (gBETA/gStartup) | Tracxn chỉ ghi investor = Gener8tor; sitemap gener8tor.com (621 URL) **không có** "openpitch", portfolio page không liệt kê. Không xác nhận được cohort/năm chính xác ngoài ngày vòng Seed 25/11/2021 |
| 9 | **Ba founder hiện làm gì** | LinkedIn bị chặn/không lưu; ZoomInfo timeout. Không biết họ có làm sản phẩm kế tiếp không |
| 10 | **Có tính năng "premium cho founder" nào được ship không** | FAQ (02/2024) nói *"expected to launch in 2024"*; bản lưu cuối 21/05/2024 **không đổi** so với 27/02/2024 (cùng digest) ⇒ nhiều khả năng **chưa ship**, nhưng không loại trừ được đã ship sau đó (không có bản lưu 06–07/2024) |
| 11 | **`openpitch.net` (bóng đá) có cùng chủ không** | Chỉ biết là sản phẩm khác về nội dung. Không tra được whois/registrant |
| 12 | **"400 active competitors" và "xếp 207/400" của Tracxn** | Đây là **phân loại sai** (so sánh với Trade Republic, Moneybox, PiggyVest — fintech tiêu dùng, không liên quan). Không dùng số này như vị thế cạnh tranh thật |
| 13 | **Có bị hack/rò rỉ dữ liệu tài chính không** | Không có bằng chứng, nhưng cũng không kiểm được. Với sản phẩm giữ dữ liệu ngân hàng, đây là giả thuyết không loại trừ cho cái chết |
| 14 | **`/terms`** (điều khoản) | Wayback bản 2024 trả **000** (lỗi kết nối lúc truy vấn). Chưa đọc được → không xác nhận được pháp nhân/jurisdiction từ điều khoản |
| 15 | **Bản lưu 06–07/2024** | Không tồn tại trong CDX. Khoảng trống giữa 21/05 và 19/08/2024 là **lỗ hổng** — mọi kết luận về "thời điểm chết" chỉ nói được *"trong khoảng này"* |

---

## 9. Nguồn

Tất cả truy cập **30/11/2026** bằng `curl` (web_search hỏng 402). Số trong ngoặc là bằng chứng cụ thể đã đọc.

**Sản phẩm — bản lưu Wayback (nguồn chính, vì site sống đã chết):**
1. `https://web.archive.org/web/20240421154412id_/https://www.openpitch.com/` — homepage đầy đủ (32.919 B sau giải nén). Title *"OpenPitch"*; meta *"OpenPitch automates financial updates, saving time and promoting collaboration between founders and investors."*; H1 *"Where founders and their stakeholders collaborate"*; 3 khối tính năng; nav: Home/Founders/Investors & Advisors/About; banner *"We launched our powerful monthly update feature!"*; footer *"© 2023"*; link `app.openpitch.com`; email `hello@openpitch.com`
2. `https://web.archive.org/web/20240422151025id_/https://www.openpitch.com/founders` — *"Your hub for cash-management and stakeholders relations"*; **FAQ chứa toàn bộ thông tin giá**: *"We charge subscriptions to investors and advisors based on the number of companies they are connected with"*, *"free to founders"*, *"premium version for founders… expected to launch in 2024"*; mức chia sẻ dữ liệu; *"Individual bank transactions are only visible to you"*; onboarding 5 phút; *"targeted asks"*
3. `https://web.archive.org/web/20240227074625id_/https://www.openpitch.com/investors` — *"Empower your portfolio"*; Portfolio Analytics; *"Capture the data to promote your companies to potential partners"*; *"Don't hound founders for updates. Help them!"*; *"Self-reporting platforms add work for founders, we lighten the load"*; Plaid cập nhật *"Monday mornings and at the end of each month"*; notification badges; guardrail LLM
4. `https://web.archive.org/web/20240422154616id_/https://www.openpitch.com/metrics` — *"Cash-Basis Source of Truth"*; *"Booked revenue is great, but you can't pay vendors or employees with accounts receivable"*; *"proprietary algorithm labels transactions… gets smarter every time you help us with categorization"*; *"No CFO Required"*
5. `https://web.archive.org/web/20240227075951id_/https://www.openpitch.com/updates` — *"Investor updates in minutes"*; *"Use AI… or not!"*; *"No company identifiable data is ever sent to third-party large language models"*; *"Centralized Communication"*
6. `https://web.archive.org/web/20240227065900id_/https://www.openpitch.com/security` — *"All data sharing agreements are approved, managed, and revocable by founders"*; 256-bit; Plaid
7. `https://web.archive.org/web/20240227054333id_/https://www.openpitch.com/about` — *"Prior to OpenPitch, we launched a personal finance app…"*; *"lean, tenacious team of engineers, designers, and operators"*; *"Talent is distributed equally, but opportunity isn't"*
8. `https://web.archive.org/web/20230924092839id_/https://www.openpitch.com/request-access` — form có trường *"Organization Type: Company / Investment Group"*
9. `https://web.archive.org/web/20230924093826id_/https://www.openpitch.com/` — bản 2023-09 (xác nhận nội dung ổn định từ 2023)
10. `https://web.archive.org/web/20240521190149id_/https://www.openpitch.com/` — **bản thật cuối cùng**, y nguyên bản 27/02/2024
11. `https://web.archive.org/web/20240819114050id_/https://www.openpitch.com/` — **đã thành site cờ bạc Thái**
12. `https://web.archive.org/web/20240521190149id_/...` + CDX `http://web.archive.org/cdx/search/cdx?url=openpitch.com&output=json` — danh sách 18 timestamp dùng dựng bảng §1.3
13. `https://web.archive.org/web/2024id_/https://www.openpitch.com/pricing` → **404** (*"The Wayback Machine has not archived that URL"*) — bằng chứng **không có trang giá**
14. `https://web.archive.org/web/2024id_/https://www.openpitch.com/blog` → **404**

**Domain hiện tại (đã khảo sát trực tiếp):**
15. `https://openpitch.com` → 301 → `https://www.openpitch.com/` → **200**, title *"สล็อตเว็บตรง ระบบ API แท้ แตกหนัก รองรับสล็อตวอเลท ไม่มีขั้นต่ำ"*, `og:site_name: openpitch`, `last-modified: Thu, 24 Sep 2026 05:15:00 GMT`, Cloudflare + CloudFront
16. `https://rdap.verisign.com/com/v1/domain/openpitch.com` — `registration 2008-07-02T19:03:10Z`, `expiration 2027-07-02`, `last changed 2026-06-30`, registrar GoDaddy, 4 status `client * prohibited`
17. `https://openpitch.net` — 200, *"OpenPitch: Find Players, Teams & Book Football Matches"* (sản phẩm khác)
18. `https://openpitch.xyz` — 200, *"This domain may be for sale"*; `https://openpitch.co` — JS redirect `/lander`; `.ai/.io/.app/.dev` — timeout / TLS error

**Nguồn phụ:**
19. `https://tracxn.com/d/companies/openpitch/__3UH19UJDjIeNs45m8VCznLdWGtWExH3W75SI3QGMqRg` — 200. *"founded in 2021 by Nishant Deshpande, Bryan Stave and Micah Derusha"*; *"raised $100K in funding from Gener8tor"*; *"Seed, Nov 25, 2021"*; *"Nishant Deshpande: Co-Founder & CEO · Bryan Stave: Co-Founder · Micah Derusha: Co-Founder / CTO"*; *"400 active competitors… Trade Republic, Moneybox and PiggyVest"*; *"Ranked 207th"*; *"Last updated: November 5, 2026"*
20. `https://api.github.com/orgs/OpenPitch` — `created_at 2023-08-16T22:53:07Z`, `description "Where Founders & Investors Collaborate"`, `twitter_username openpitch1`, `public_repos 0`, `followers 0`
21. `https://api.github.com/orgs/OpenPitch/public_members` + `/repos` — **rỗng cả hai**
22. `https://hn.algolia.com/api/v1/search?query=openpitch` — **0 hit** liên quan (chỉ OpenSnitch/OpenHatch/OpenPiton)
23. `https://web.archive.org/web/2024id_/https://www.producthunt.com/products/openpitch` → **404**; `.../crunchbase.com/organization/openpitch` → **404** (chưa từng lưu); `.../linkedin.com/company/openpitch` → timeout
24. `https://www.crunchbase.com/organization/openpitch` (live) → **403 Cloudflare**
25. `https://www.gener8tor.com/portfolio` + `/sitemap.xml` (621 URL) — **không** chứa "openpitch"
26. `https://web.archive.org/web/20240413003412id_/https://app.openpitch.com/` — chỉ lưu được trang dev panel (*"Accent color / Appearance / Theme"*), không có UI sản phẩm

**Tài liệu nội bộ RIGHTLY đã dùng để neo bài học:**
27. `SWOT-PESTEL-RADAR-HAI-CHIEU.md` §1.3 (bảng loại nhu cầu), §1.4 (bị hiểu là directory), §2 (bốn giả định hai chiều), §3.3 (người mua VN dị ứng bị bán hàng), §6 (giá neo VNĐ)
28. `PRD.md` — `RAD-004`, `RAD-010`, `RAD-023`, `RAD-030`, `RAD-044`
29. `PRD-LENS.md` — `LEN-008` (điểm + lý do), `LEN-011` (NBA), `LEN-012` (confidence), `LEN-014` (kỳ vọng kết quả)
30. `PRD-PIPELINE.md` — `PIP-005` (nhắn riêng chỉ mở sau phản hồi), `PIP-016`/`PIP-017`/`PIP-019` (outcome), `PIP-018` (chi phí theo kênh), `PIP-021`/`PIP-022` (trọng số học, prior opt-in)
31. `PRD-NEN-TANG.md` §4 (ba tầng 🟢/🟠/🔴, nguyên tắc 5), `PLT-020`/`PLT-024`/`PLT-025`
