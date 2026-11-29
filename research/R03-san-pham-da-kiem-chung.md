# R03 — Năm sản phẩm đã kiểm chứng (cô đọng)

**Nguồn gốc:** cô đọng từ `research/2026-11-29-thi-truong/08–13`.
**Mốc dữ liệu:** 29–30/11/2026. **Trạng thái:** bằng chứng, không quy chuẩn.

Bản dài (08–12, 2.330 dòng) giữ nguyên tại chỗ; đây là bản đọc một lần. Nguyên tắc: chỉ số có trong nguồn, không suy diễn thêm. Đã bỏ phần "cách lấy dữ liệu", "cấu trúc file", "xác nhận domain" và trích dẫn dài — giữ kết luận + bằng chứng.

**Quy ước đọc:**

- Mọi số trong tài liệu này đều đọc được từ trang chính thức, OpenAPI, ToS, hoặc đo trực tiếp ngày 29–30/11/2026, trừ khi ghi rõ "suy luận".
- "Mức tin cậy" ở cuối mỗi mục là **độ tin cậy của bằng chứng**, không phải độ tin cậy của sản phẩm.
- Chỗ nào nguồn tự mâu thuẫn, tài liệu ghi cả hai vế thay vì chọn một.
- Phần `→` trong mục 8 là **thay đổi cụ thể**, không phải định hướng.

---

## 1. Bảng 5 sản phẩm

| | **FalcoScan** | **AIIStack** | **OpenPitch** | **MRRScout** | **StartupRadar** |
|---|---|---|---|---|---|
| Domain | `falcoscan.com` ✅ sống | `aiistack.com` → `www.` ✅ sống | `openpitch.com` ❌ **đã chết** | `mrrscout.com` ✅ sống | `startupradar.co` ✅ sống |
| Là gì | Market intelligence cho AI tool: 8.995 sản phẩm / 30 market, điểm heat/opportunity/saturation, AI Graveyard 138 | Company intelligence cho team làm AI — **pivot từ directory miễn phí (12/2024) sang intelligence (09/2026)**, bỏ mô hình listing | Phần mềm cộng tác founder↔investor **trong quan hệ đã có** (nối bank qua Plaid → runway/burn → investor update) | Công cụ **khám phá ý tưởng micro-SaaS** (NicheScore), 20+ nguồn. **Không phải MRR tracker** | **Autonomous deal-sourcing cho VC**: khai thesis → agent quét 850+ nguồn → đẩy vào inbox/CRM/Slack |
| Bán cho ai | Maker, consultant, investor nhỏ | Team làm AI | **Investor trả, founder miễn phí** | Indie dev, bootstrapper | **Quỹ VC/PE nhỏ–vừa** (buyer-side) |
| Giá | **$0 / $49 / $149 / $249** · Data $39 · pilot $2.500/90d | **$0 / $129 / $499** / custom | Không có trang giá; investor trả **theo số công ty được kết nối** | **$0 / $9 / $29** | **Không công khai** — 4 bậc chỉ có hạn mức API (60 / 3.600 / ∞); 9 bản Wayback 2023–2026 không giá |
| Có thật bán được? | Không rõ — `/backers` trống, Pulse hứa "mỗi thứ Hai" nhưng có 1 số | **Chưa bật thanh toán** — ToS §4 "self-serve billing must remain disabled" | Đã chết | Không rõ — `/stats` "Added this week 0+", blog dừng 24/4/2026 | Không rõ — "private beta", **0 logo, 0 tên khách, 0 case study** |
| Người làm | Founder Shem Nyachieo, từ 2025 | Ẩn | $100K seed gener8tor (2021); nay 0 repo GitHub | **Một người**, gmail | Apistemic GmbH (Berlin), Karl Lorey (ex-CTO First Momentum) |
| Phán đoán | ✅ 5 score + verdict | 🟡 có điểm, **không có lý do** ("Interpretation" là boilerplate) | ❌ | 🟡 có score, **breakdown khoá sau $9** | ✅ priority + mode + explanation |
| `confidence` | ❌ | 🟡 hình thức (98% hằng số) | ❌ | ❌ | ❌ (0 trường trong 43 schema) |
| Hành động | 🟡 cột `DECISION` là **nhãn tĩnh lặp 16 lần y hệt** | 🟡 alert/watchlist, không có next action | 🟡 yếu | 🟡 CSV/alert | 🟡 tự tìm, **người bấm liên hệ** |
| Vòng học outcome | 🟡 sản phẩm chết/bị mua quay lại sửa score — thật; tự chấm dự đoán vẫn "Coming soon" | ❌ | ❌ (chỉ học phân loại giao dịch) | ❌ | 🟡 học từ **rating** + map deal stage, **không có trường outcome** |
| Việt Nam | ❌ | ❌ | ❌ | ❌ | ❌ |

Đọc bảng này theo một trục: **cả 5 đều bán "biết", không ai bán "làm"**. Sản phẩm duy nhất có cấu trúc dữ liệu riêng (OpenPitch) không có phán đoán; sản phẩm có phán đoán tốt nhất (StartupRadar) không có confidence và không có giá.

---

## 2. Ba đính chính

1. **MRRScout không đo MRR.** Không có trường MRR/ARR nào, kể cả của chính họ. Cái có là **proxy phát hiện hạ tầng thanh toán** (Stripe/Paddle/LemonSqueezy/Gumroad + trang giá) và họ **từ chối** self-reported MRR — kỷ luật tốt. Nhưng nhãn không tái lập được: gọi 18 site gắn `Monetized` → **18/18 không có cổng thanh toán trong HTML tĩnh**; ca sai rõ ràng `securitysense.tech` (blog an ninh mạng, `/pricing` 404, không có chữ "pricing" trong HTML) vẫn hiển thị nguyên trạng 8 tháng sau.
2. **OpenPitch đã chết từ 2024.** Bản thật cuối 21/05/2024; đến 19/08/2024 domain đã là site cờ bạc Thái, không thông báo, không redirect. RDAP: đăng ký 2008-07-02, `last changed` 2026-06-30 → domain **bị chuyển nhượng**, không bị thả. Và nó **không phải** startup database: công cụ cộng tác trong **quan hệ đã có**, investor trả theo số công ty được kết nối, founder miễn phí.
3. **StartupRadar = `startupradar.co`, và "autonomous agent" là nhãn mới trên recommender cũ.** Footer Wayback 23/10/2025 đã có đúng 7 mục `New Dealflow · Anti-Dealflow · Top · Trending · Just Launched · First Look · Second Chance` — khớp từng chữ với 7 endpoint live. Changelog v2.0.0 (01/01/2026) tự ghi: *"homepage overhaul with 'Autonomous Agents' positioning across 11 sections"*. Máy thật: learning-to-rank + bandit. **Giá không công khai suốt 3,5 năm và không nêu tên một khách nào.**

---

## 3. FalcoScan

**Định vị:** *"AI Market Intelligence for 8,000+ AI Tools"* — dataset thị trường AI, không phải directory, không phải crawler. Bán chủ yếu cho **maker/founder + investor nhỏ + consultant**: gói cao nhất chỉ 5 ghế, không SSO, không CRM/deal pipeline. Định vị *nói* "investors" nhưng cấu trúc sản phẩm phục vụ người tự quyết một mình.

**Quy mô tự khai (29/11/2026):** 8.995 sản phẩm (8.574 đang hoạt động), 30 market, 714 mới trong 30 ngày, 5.033 có momentum, 3.730 tool có toạ độ, AI Graveyard **138** (32 shutdown + 106 acquired, 88 người mua, trải 28/30 thị trường).

### Giá (đọc trực tiếp `/pricing`, 30/11/2026)

| Gói | Giá | Nội dung chính |
|---|---|---|
| **Explore** | **$0** vĩnh viễn | Band điểm, methodology + nguồn + ngày, **1 thị trường theo dõi**, weekly Pulse |
| **Pro** | **$49/tháng** | Điểm chính xác + rank + verdict mọi tool, Market Terminal, không giới hạn thị trường, **lịch sử điểm theo ngày**, email alert, CSV |
| **Studio** | **$149/tháng** · $1.490/năm | Pro + **MCP server** + REST API 2.500 request/ngày + 3 ghế |
| **Team** | **$249/tháng** · $2.490/năm | Studio + API 10.000 request/ngày + **5 ghế**, admin mời |
| **FalcoScan Data** | **$39/tháng** | MCP + REST, 500 request/ngày |
| **Data pilot** | **$2.500/lần / 90 ngày** | Tối đa 25.000 request, 1 buổi setup, hợp đồng riêng |
| Một lần | $59 same-day review · $49 Position Report · $2.99 directory list · $400 featured partner | Dẫn dụ + kiểm chứng willingness-to-pay, không phải nguồn thu chính |

- Trial 7 ngày full, không cần thẻ; Stripe; gói năm = "2 months free"; **không hoàn tiền** phần chưa dùng.
- **Không có gói VC/investor.** Cách duy nhất để quỹ mua nhiều là pilot $2.500 hoặc thoả thuận riêng. Hai trục giá tách biệt: "đọc" ($0–249) vs "nhúng" ($39–2.500) → nhảy 10×, không có đường cho team 10–20 người.
- Nguyên tắc lặp ở 4 nơi: **tiền không mua điểm, rank, inclusion** — kể cả affiliate cũng phải disclosure.

### Dữ liệu lấy từ đâu

Ba nguồn, một chuẩn ("nothing is published until it has been checked"): (1) nguồn công khai + **registry chính thức** (ví dụ HQ Singapore đối chiếu Startup SG); (2) đối tác địa phương/accelerator/trường; (3) research nội bộ — check HQ + trạng thái, hợp nhất trùng/rebrand, chấm lại mỗi đêm. Họ **phủ định scraping**: *"FalcoScan is a maintained dataset, not a live scraper."* Enrichment địa lý dùng **Claude classification**, phán đoán cuối do người. **Không có bằng chứng** ingest từ Product Hunt/GitHub/app store; cơ chế tạo 8.995 bản ghi ban đầu **chưa kiểm chứng** — chỉ biết ~470 bản ghi/tháng trong ~19 tháng, có hàng đợi duyệt tay ~1 tuần, có sitemap 30 file `tools-<market>.xml` (~8.122 URL).

Điểm mạnh kỹ thuật rõ nhất: **`last_updated` từng tool là một biến trong công thức** — `recency_boost = 100 × exp(-days_since_observed / 14)` (hôm nay = 100, 14 ngày = 37, 30 ngày = 12, tool chết = 0), cộng snapshot đóng băng theo ngày để số trích dẫn không trôi.

### Bốn câu then chốt

| Câu | Trả lời | Bằng chứng |
|---|---|---|
| **Phán đoán** (score + lý do) | **CÓ**, ở tầng thị trường/sản phẩm; **không** ở tầng "nên làm gì với ai" | 5 điểm 0–100 (Opportunity/Saturation/Wrapper Risk/Heat/Moat) + phán đoán viết thành câu: *"Legal: open, low saturation… Opportunity 81 / saturation 11. Gap of 70 points"* |
| **Confidence** | **KHÔNG** | Không định nghĩa ở `/methodology` hay `/llms.txt`; chỉ band, ngày, mục "Limitations" định tính. Chỗ duy nhất có "confidence" là **ngưỡng nội bộ ≥50** cho enrichment địa lý (1.957/3.730 tool) |
| **Hành động** | **MỘT PHẦN** | "Top opportunities — where could a new entrant still win", guide, email alert; **không** có người nhận, không deadline, không next-best-action |
| **Vòng học outcome** | **MỘT PHẦN** | Outcome thị trường (chết/bị mua) **quay lại sửa score** — thật (`recency_boost` = 0; tỷ lệ chết 8,4% vs bị mua 2,3%, chênh 12× giữa thị trường an toàn nhất/chết nhất). Nhưng tự chấm dự đoán hứa 06/10/2026 vẫn **"Coming soon"** ngày 30/11/2026; dự đoán "Healthcare OPEN→RISING trước Q3" có vẻ không trúng |

**Phát hiện kiểm chứng được — `DECISION` lặp 16 lần y hệt:** `/market-terminal` có cột `DECISION` với giá trị `BUILD AROUND`, xuất hiện **16 lần giống hệt nhau** cho toàn bộ top-10; không thấy `AVOID`/`WATCH` ở bất kỳ trang nào đã đọc → nhiều khả năng là **nhãn tĩnh**, không phải phán đoán phân biệt từng sản phẩm. Hành động giả là dạng tệ hơn không có hành động.

**Điểm mạnh:** số có nguồn + có ngày + đóng băng; methodology v1.1 công khai đến từng hệ số (Category Heat = 50 base, ±8 momentum, 0,18 opportunity, −0,20 saturation, −15 wrapper share, +0,12 launches/90 ngày); nguyên mục "Limitations, honestly" (tự nói rating "close to useless"); AI Graveyard là tài sản riêng có quy tắc 2 lớp review; `/llms.txt` + `/llms-full.txt` + MCP công khai không cần key + robots mở cho `OAI-SearchBot`/`Claude-SearchBot`; 8.122 URL programmatic nhưng mỗi trang có nội dung riêng; tự chạy thí nghiệm 119 directory và viết ra cả kết quả phản bác giả thuyết của mình.

**Điểm yếu:** không có demand-side (chỉ biết ai đang bán gì, suy nhu cầu từ số nhà cung cấp — proxy rất yếu); không confidence cho phán đoán; không NBA; vòng học người dùng = 0; editorial judgment là hộp đen nhưng chiếm 30% trọng số Heat; Pulse cam kết "Every Monday" mà archive có **1 issue (21/04/2026)**; `/backers` trống, 0 logo, 0 case study; affiliate làm lệch thứ tự mặc định của Browse; chỉ tiếng Anh, **không có Việt Nam** (SEA duy nhất là Singapore 393 tool).

**Moat thật (và chỗ trống):**

| Lớp | Bằng chứng | Độ bền |
|---|---|---|
| Dữ liệu đã kiểm chứng (liveness) | 138 record graveyard có nguồn công bố; quy tắc: chỉ ghi khi có nguồn, hoặc domain chết + Internet Archive còn bản chạy; **mỗi verdict được 1 người đọc lại, nguồn mở lại lần 2** | **Cao** — cần thời gian + quy trình, không phải code |
| Định nghĩa công khai có phiên bản | `/methodology` v1.1, 15 mục, công thức viết từng số hạng, changelog có ngày | Trung bình — copy được, nhưng tạo *chuẩn trích dẫn* |
| Snapshot bất biến | *"a number you quote today still reads the same next year"* | Trung bình |
| SEO/programmatic | ~8.122 URL; mỗi market có trang riêng + FAQ + JSON-LD `Dataset` | Trung bình — dễ copy kỹ thuật, khó copy độ phủ |
| Phân phối cho AI | `/llms.txt` + `/llms-full.txt` + MCP công khai **không cần key**; robots mở cho `ChatGPT-User`, `OAI-SearchBot`, `Claude-SearchBot` | **Cao và đang bị đánh giá thấp** |

Không có: network effect, dữ liệu độc quyền, switching cost thật, hợp đồng độc quyền. Và dữ liệu tự mâu thuẫn cùng ngày: `/llms.txt` ghi Legal **126 operating** trong khi `/browse/legal` ghi **137 tracked, 129 operating**; Atlas chỉ **1.957/3.730** tool có audit-trail đầy đủ.

**Một dòng cho RIGHTLY:** FalcoScan là mẫu tốt nhất về *hạ tầng niềm tin* (nguồn + ngày + snapshot + methodology có phiên bản) và là mẫu rỗng nhất về *tầng quyết định* — đúng khoảng trống RIGHTLY nhắm vào. Đừng copy "opportunity score" tự định nghĩa; copy cách **công khai công thức** và cách **biến độ tươi thành biến số**.

**Mức tin cậy:** giá + quy mô catalog **cao** (đọc trực tiếp, nhiều trang chéo). "Có bán được không" **thấp** — không có bằng chứng khách trả tiền. Cơ chế ingest 8.995 bản ghi **chưa rõ**; `DECISION` bản trả phí có thể khác bản đọc được.

---

## 4. AIIStack

**Định vị:** *"company intelligence"* cho team AI — biến tín hiệu công khai rời rạc thành hồ sơ có nguồn, có điểm, có độ tin cậy. Bán cho **founder/PM/growth lead** ($129) và **team AI** ($499), enterprise cho VC/strategy. **Không bán cho sales/lead-gen, không có tiếng Việt.**

**Nguồn gốc quan trọng:** đây là **cú pivot từ directory miễn phí (12/2024) sang intelligence (09/2026)** — bỏ hẳn mô hình listing, tức bỏ doanh thu listing để có quyền nói "methodology".

**Quy mô thật (đếm được, không phải tuyên bố):** 27 công ty; 9 market map nhưng **chỉ 7 có công ty**; 15/27 được gán market và có điểm (12 hồ sơ không market, không điểm); **0 sự kiện funding, 0 product launch**; 3.684 bản ghi HN / 14 công ty (dừng ~8 tuần); 5 prompt AI visibility, **0 câu trả lời**; 24 trang compare.

**Sáu bề mặt, trạng thái thật:**

| Bề mặt | Làm gì | Trạng thái đọc được |
|---|---|---|
| Companies | Hồ sơ: mô tả, score, timeline sự kiện, coverage, giá niêm yết, HN mention | 27 hồ sơ, **chất lượng rất không đều** |
| Markets | 9 market map theo "buyer problem", đa nhãn, có version | 9 map, **2 map rỗng (0 công ty)** |
| Leaderboards | Xếp hạng Momentum / Innovation / Popularity / AI visibility | 15 công ty đủ bằng chứng; **AI visibility không có dữ liệu** |
| AI Visibility | Panel 5 prompt buyer-intent, refresh 7 ngày | **0 câu trả lời** — *"No provider answer has been captured yet"* |
| Launches (Activity) | Timeline hợp nhất release/launch/pricing/funding/visibility | **Chỉ GitHub release**; funding 0, product move 0 |
| Discussions | Monitor Hacker News theo tên công ty | 3.684 bản ghi / 14 công ty / 185 trang, **dừng ~8 tuần** |
| Workspace + Alerts | Watchlist, alert rule, weekly briefing, Slack/webhook | Sau đăng nhập — **chưa kiểm chứng** |

### Giá (đọc trực tiếp `/pricing`, 30/11/2026)

| Gói | Giá | Nội dung | CTA thật |
|---|---|---|---|
| **Explorer** | **$0** "free forever" | Public graph, **track 3 công ty** | `Get started` → `/register` |
| **Pro** *(Popular)* | **$129/tháng** | Track **15** công ty, alert rule theo material change, briefing, external delivery | **`Contact for pilot`** |
| **Team** | **$499/tháng** | Track **50** công ty, **5 seats**, watchlist chia sẻ, Slack & webhook | **`Contact for pilot`** |
| **Enterprise** | **Custom/năm** | Không giới hạn, coverage planning, security & procurement review | `Contact sales` |

**Nhưng không mua được — phát hiện quan trọng nhất về giá:** cả Pro và Team là `Contact for pilot`, không checkout. ToS §4 tự khoá: *"**Self-serve billing must remain disabled** until the final subscription, cancellation, refund, tax, trial, invoice, renewal, and failure-recovery terms have been reviewed…"*; mở đầu ToS: *"These terms require qualified legal review before paid subscriptions are enabled"*; §6: *"Final account deletion, data retention, notice, and dispute language remains a launch blocker"*. ⇒ **Giá niêm yết là thật, doanh thu gói trả tiền hiện là $0, sản phẩm tự nhận chưa được phép bật thanh toán.** $129/$499 là **neo định vị**, không phải neo doanh thu.

Điểm khôn về cấu trúc: freemium chặn bằng **độ rộng watchlist (3 → 15 → 50)**, không chặn tính năng; giá theo ghế + số công ty, không theo token/số lần tra cứu.

### Dữ liệu lấy từ đâu

Toàn bộ là **dữ liệu công khai, miễn phí**: GitHub API (release/star/fork/issue/last push), **Hacker News Algolia theo tên khớp chính xác** (*"Exact-name monitor matches only"*), scrape thô trang pricing, 27 hồ sơ **biên tập tay**, AI visibility gọi OpenAI với 5 prompt cố định (*"Connect the server-only provider key"* → **chưa nối key**). Không nguồn độc quyền, không dữ liệu mua, không telemetry khách hàng.

**Chỉ một nguồn tươi:** GitHub release 4–5 ngày. Còn lại: HN chết ~8 tuần (mục mới nhất ~28–29/09/2026); AI visibility chưa từng chạy; ElevenLabs "Updated 18w ago"; Aider "Updated 11w ago"; `sitemap.xml` khai `daily` nhưng `lastmod` **trùng hàng loạt** (12 URL cùng `2026-09-12T03:09:25.679Z`) → build một lần, không phải cập nhật thật.

### Bốn câu then chốt

| Câu | Trả lời | Bằng chứng |
|---|---|---|
| **Phán đoán** | **MỘT PHẦN** — có điểm, **không có lý do** | 3 loại điểm (Popularity/Momentum/Innovation) + "Change" + "cohort-normalized"; nhưng trường "Interpretation" của cả 3 điểm là **cùng một câu boilerplate**: *"Current cohort score"* |
| **Confidence** | **CÓ, nhưng hình thức** | 98% cho **mọi** sự kiện GitHub (~40 sự kiện đọc được, tất cả 98%) → confidence của *loại nguồn*, không phải ước lượng per-item; không gắn với điểm; không có hạn dùng |
| **Hành động** | **MỘT PHẦN** | Track/watchlist/alert/briefing/Slack; homepage hứa *"the next action worth taking"* nhưng **không xuất hiện ở bất kỳ bề mặt công khai nào** |
| **Vòng học outcome** | **KHÔNG** | Không trường outcome, không win/loss, không accept/reject, không version history "điểm đổi vì outcome". Thứ duy nhất quay vòng là refresh AI visibility 7 ngày — đo lại cùng một thứ |

**Phát hiện kiểm chứng được — 14 khoảng cách điểm bằng nhau tuyệt đối:** bảng Momentum 15 công ty: 95 / 89,29 / 83,57 / 77,86 / 72,14 / 66,43 / 60,71 / 55 / 49,29 / 43,57 / 37,86 / 32,14 / 26,43 / 20,71 / 15. **14 cặp liên tiếp lệch 5,71 hoặc 5,72** — bằng nhau tới 2 chữ số thập phân, khớp chính xác công thức **`điểm = 15 + (15 − hạng) × 40/7`**. Một đại lượng đo liên tục không thể tạo ra 14 khoảng cách giống nhau tuyệt đối ⇒ "Momentum score" chỉ là **vị trí xếp hạng kéo giãn về thang 100**; "Change" luôn là bội số của 2,857 (= nửa bước) ⇒ change = số bậc dịch chuyển. Cùng lưới 5,71 áp cho Popularity và Innovation.

**Năm lỗi dữ liệu đọc trực tiếp:** (a) timeline gọi là *"material activity"* nhưng 100% là release GitHub, gắn nhãn "Notable" cho cả patch/RC (`langchain==1.5.2`, `v1.41.0-rc.0`); hồ sơ ElevenLabs 12/13 sự kiện là release SDK Python. (b) khớp tên chính xác sinh nhiễu: Cohere bị gán *"U.S. Strategic Petroleum Reserve…"*, *"US sanctions force The Netherlands… NixOS"*, *"Claude partial outage"*. (c) hồ sơ rỗng công khai: Aider **0 observed facts**, 0 activity, Coverage & trust **17.4/100**. (d) "Pricing posture" là text trang pricing đổ nguyên vào field, chưa bóc cấu trúc. (e) "Sources 40" là **hằng số** cho cả hồ sơ 40 facts và 0 facts. (f) taxonomy sai: market "AI coding assistants" ghi **0 công ty** trong khi có Cursor, Zed, Tabnine, Aider, Continue, Sourcegraph Cody.

**Điểm mạnh:** **kiến trúc niềm tin viết thành lời** (source → capture date → confidence → coverage → provenance; tách company-verified vs observed vs estimated vs AI interpretation); "No paid ranking" xuất hiện 5 lần kèm câu chặn cụ thể (*"cannot change a public ranking, score, confidence value"*); "Missing means missing" — thà để trống còn hơn bịa; **`Claim or correct` + trang provenance theo UUID** (với RIGHTLY hồ sơ hoá người thật ở VN, gần như bắt buộc); taxonomy theo "buyer problem", đa nhãn, có version; robots mở cho GPTBot/ClaudeBot; ToS tự ghi draft + launch blocker.

**Điểm yếu:** điểm số là thứ hạng trá hình (phá hỏng định vị "methodology"); một nguồn tươi; không lọc materiality; nhiễu exact-name; tính năng đầu bảng hiển thị **trạng thái rỗng công khai** (*"No provider answer has been captured yet"*); tự công bố điểm tự chấm thấp (17.4/100) đọc như "sản phẩm hỏng"; giá không mua được; **không pháp nhân, không about, X 404** — tự mâu thuẫn với việc bán "trust"; không vòng học outcome.

**Một dòng cho RIGHTLY:** AIIStack chứng minh **chỉ làm phía cung thì dựng được sản phẩm trông chuyên nghiệp nhưng không có vòng học nào** — vì không có kết quả kinh doanh nào để đo. RIGHTLY có hai làn (cung + cầu) trong Radar: đó là khác biệt cấu trúc, và chính là điều kiện để vòng học outcome tồn tại. **Đừng bỏ làn cầu để "cho giống AIIStack"** — bỏ làn cầu là bỏ luôn khả năng có moat.

**Mức tin cậy:** giá **rất cao**; "chưa bán được/chưa doanh thu" **cao** (chính văn bản pháp lý nói billing bị khoá). Danh tính người làm **chưa xác định** — chỉ suy luận "cá nhân/nhóm rất nhỏ". Quy mô thật nhỏ nhưng chưa rõ có nguồn nào ngoài GitHub release.

---

## 5. OpenPitch

**Định vị:** *"Where founders and their stakeholders collaborate"* — dashboard tài chính cho founder (nối bank qua Plaid → tự tính runway/burn/revenue) + công cụ viết investor update gửi stakeholder đã kết nối + dashboard portfolio cho investor. Meta description giữ nguyên từ 06/2023 → 05/2024: *"automates financial updates… between founders and investors."*

**Hai phía — nhưng không phải marketplace hai chiều:** `/investors` chỉ nói về **portfolio của bạn** (*"Empower your portfolio"*), không có discover/browse/search startup, không deck, không pitch, không directory. Quan hệ phải **có trước** khi dùng sản phẩm.

### Giá

| Bên | Gói | Giá | Đơn vị tính |
|---|---|---|---|
| Founder | Miễn phí (theo tuyên bố, vĩnh viễn) | **$0** | — |
| Founder | "Premium" (dự kiến 2024) | không rõ | **chưa bao giờ ra** (site đóng băng 02/2024, chết 08/2024) |
| Investor/advisor | Subscription | **không công bố số** | **số công ty được kết nối** (quy mô portfolio) |

- **Không có trang giá:** `/pricing` → 404 trên Wayback, không có link trong nav, CTA duy nhất *"Get started for free"*. Toàn bộ thông tin giá nằm trong 2 câu FAQ: *"We charge **subscriptions to investors and advisors based on the number of companies they are connected with**"* và *"we are **free to founders**!… we don't put it behind a paywall."*
- Không có deal/lead/commission/success fee (quét 7 trang: `deal` = 0, `commission` = 0, `success fee` = 0). Neo giá vào **quy mô portfolio** — hợp lý về giá trị nhưng bán rất khó vì "số công ty" là thứ investor không kiểm soát khi tăng.
- Bên trả tiền (investor) không phải bên tạo dữ liệu (founder) ⇒ nghĩa vụ tăng trưởng dồn vào bên **miễn phí**, không có doanh thu để nuôi.

### Dữ liệu lấy từ đâu

**Opt-in tự nguyện 100%, không crawl một dòng nào.** Founder nối **tài khoản ngân hàng doanh nghiệp qua Plaid (read-only)**; dữ liệu kéo **sáng thứ Hai + cuối tháng**; onboarding 5 phút; thuật toán riêng phân loại giao dịch (revenue/funding/loan), founder sửa nhãn. Chia sẻ 3 mức: update viết tay/AI (highlights/challenges/**asks**), metrics mức cao (cash/runway/revenue/burn), hoặc cả hai. **Giao dịch ngân hàng chi tiết chỉ founder thấy**; quyền chia sẻ **theo từng quan hệ và thu hồi được**; khuyến nghị chỉ chia sẻ tài chính với người **đã đầu tư**. Không profile công khai, không index được.

**Mạnh ở "cash", yếu ở "MRR":** họ lấy số từ ngân hàng thay vì bắt founder tự khai — *"Booked revenue is great, but you can't pay vendors or employees with accounts receivable"*, và bán đúng điểm này (*"Self-reporting platforms add work for founders, we lighten the load"*). Nhưng **không xác minh MRR**, không audit, một nguồn duy nhất, không nhãn chất lượng dữ liệu.

**Ba cơ chế làm opt-in này chạy được:** (1) **nhu cầu của buyer được thay bằng dữ liệu khách quan** — investor không cần khai "tôi muốn tìm công ty runway 18 tháng đang gặp khó về GTM", chỉ cần nhìn runway và update của portfolio; nhu cầu trở thành **hành vi đọc**, không phải lời khai. (2) **quyền xem có cơ sở quan hệ, không phải cơ sở công khai** — người xem là người đã đầu tư, đúng khuyến nghị của chính sản phẩm; đây là điều kiện pháp lý và tâm lý để founder dám chia sẻ. (3) **kiểm soát tiết lộ theo từng đối tượng, thu hồi được** — founder chọn mức chia sẻ, giao dịch thô không bao giờ ra ngoài, rủi ro tụt xuống mức "chấp nhận được" ⇒ opt-in thành lựa chọn hợp lý thay vì hành vi tự sát.

### Bốn câu then chốt

| Câu | Trả lời | Bằng chứng |
|---|---|---|
| **Phán đoán** | **KHÔNG** | Không điểm/xếp hạng/xác suất nào trên toàn site. Có *measurement* (runway, burn, revenue) nhưng không *judgment*. "match/score/rank/fit" không xuất hiện trong 6 trang đã đọc; "recommend" xuất hiện 1 lần theo nghĩa khuyên dùng |
| **Confidence** | **KHÔNG** | Không nhãn độ tin cậy cho metric nào; tin cậy truyền đạt gián tiếp qua cơ chế nguồn (Plaid, read-only, 256-bit), không qua chỉ số |
| **Hành động** | **MỘT PHẦN (yếu)** | "Targeted asks" (founder nêu cần intro/tuyển người/lời khuyên) + notification badge; không NBA, không soạn lời, không match ai với ai |
| **Vòng học outcome** | **KHÔNG** | Không khái niệm deal/closed/intro thành công. Vòng duy nhất ở tầng dữ liệu: *"gets smarter every time you help us with categorization"* — học **phân loại giao dịch**, không học chất lượng phán đoán |

**Vì sao chết (dòng thời gian):** bản thật cuối **21/05/2024**; **19/08/2024** đã là site cờ bạc Thái (*"สล็อตเว็บตรง…"*), vẫn vậy đến 2026; không thông báo, không redirect. RDAP: đăng ký **2008-07-02**, `last changed` 2026-06-30 → **chuyển nhượng aftermarket**, không bị thả. Tracxn (05/11/2026): thành lập 2021, **$100K seed gener8tor (25/11/2021)**, 3 founder (Nishant Deshpande, Bryan Stave, Micah Derusha), 400 đối thủ, xếp 207/400. GitHub org tạo 08/2023, **0 repo**.

**Điểm mạnh (7, kể cả từ một sản phẩm đã chết):** first-party 🟢 sạch nhất có thể (khách sở hữu, khách cấp quyền, thu hồi được) — chứng minh **không crawl vẫn đủ nuôi sản phẩm nhiều năm**; cash-basis làm "source of truth" thay vì self-report; kiểm soát tiết lộ theo từng đối tượng; trang `/security` rất sớm (2023) với cam kết *"no company identifiable information is ever sent to any third-party LLM"*; free-for-founders làm vũ khí phân phối; **đảo chiều câu hỏi "ai phải công bố nhu cầu"** — bên yếu thế (founder) nói *asks*, bên mạnh thế tiêu thụ trong im lặng; tránh bẫy "trả theo deal".

**Điểm yếu:** tránh bẫy directory bằng cách **trở thành dashboard** — không phán đoán, không matching, không outcome, nên không có gì tốt lên theo thời gian; cạnh tranh trực diện Visible.vc/Carta/Google Sheets (rẻ hơn hoặc đã có trong hệ sinh thái investor); bên dùng-được-một-mình lại là bên miễn phí (chicken-and-egg + monetization lệch pha); không giá công khai, không self-serve.

**Một dòng cho RIGHTLY:** OpenPitch **không** dạy "buyer hãy công bố nhu cầu" — nó dạy điều ngược lại: **hạ rủi ro tiết lộ của bên trả tiền về 0**, và chỉ yêu cầu lời khai từ bên có động lực nói. Đó là điều kiện để mô hình hai chiều sống. Nhưng điều kiện đó không đủ: thiếu tầng quyết định thì sản phẩm vẫn chết, dù dữ liệu sạch và bảo mật tốt.

**Mức tin cậy:** kết luận "đã chết" **rất cao** (Wayback + RDAP + 8 domain + Tracxn). Mô tả sản phẩm **trung bình–cao** — dựa trên marketing + FAQ + Wayback, **không** dựa trên app thật (SPA không lưu được). Lý do chết chỉ là **suy luận**.

---

## 6. MRRScout

**Định vị:** lớp intelligence quét 20+ nguồn launch/community/domain mỗi ngày để tìm micro-SaaS mới nổi, chấm **NicheScore**, bán quyền truy cập cơ sở dữ liệu cho indie dev đang tìm ý tưởng. Không bán cho VC.

**Cơ chế:** thu thập (Product Hunt, Show HN, Reddit, GitHub Trending, BetaList, Indie Hackers, DevHunt, MicroLaunch, AppSumo, YC launches, Toolify, TAAFT, Traffic.cv, SaaSHub, SideProjectors, **certificate transparency logs**, **domain registration feeds**, **urlscan**) → lọc nhiễu (parked domain, "coming soon", sub-product big brand) → chấm điểm → phân phối (digest thứ Hai, `/discover`, `/site/<domain>`, CSV).

**NicheScore = Social Heat 35% + Growth Signal 25% + Monetization 20% + Freshness 10% + Replicability 10%.**

### Giá (đọc trực tiếp `/pricing`)

| Gói | Giá | Nội dung chính |
|---|---|---|
| **Free** | **$0** vĩnh viễn | 2 tuần gần nhất, xếp hạng NicheScore, lọc category, "basic info", digest email |
| **Scout** | **$9/tháng** | Toàn bộ archive, tech stack + payment gateway, nguồn phát hiện, tín hiệu monetization/pricing, ngày đăng ký domain, **score breakdown**, CSV 500 dòng/tháng |
| **Pro** | **$29/tháng** | Scout + **score history 90 ngày**, social signals, traffic analytics, domain change tracking, CSV không giới hạn |

Paddle là Merchant of Record (thẻ, PayPal, thuế); hoàn tiền 7 ngày lần đầu. **Lệch spec:** `/terms` §4 ghi Scout "unlimited results" + Pro có "Smart Alerts (tối đa 5 rule/tuần)"; `/pricing` không nhắc Smart Alerts → hai trang mô tả hai sản phẩm khác nhau. Nút mua là client component, không `href` tới Paddle → **chưa xác minh được checkout**.

### Dữ liệu lấy từ đâu — và vì sao "MRR" là tên sai

**Không có trường MRR/ARR/revenue ở bất kỳ đâu.** Câu duy nhất nhắc MRR là để **phủ nhận**: *"Sites are classified as monetized only when active payment infrastructure is detected — not based on self-reported MRR or founder claims."* Cái dùng thay MRR là **proxy "monetization detected"**: dò Stripe/Paddle/LemonSqueezy/Gumroad trên landing page, dò trang pricing, dò pattern "Buy Now", traffic **ước lượng tương đối** (không phải số khách). Tự khai *"highly reliable"* nhưng **không có precision/recall, không mẫu kiểm định**; `/terms` §8 tự miễn trừ: *"analytical indicators, not verified facts"*.

**Phát hiện kiểm chứng được — 18/18 nhãn `Monetized` không có cổng thanh toán:** lấy toàn bộ domain hiển thị công khai trên 4 category (mỗi trang đúng 10 site) rồi gọi HTTP trực tiếp 30/11/2026. **18/18** site mang nhãn `💰 Monetized` (14/18 còn mang `💲 Pricing page`); **0/18** có dấu vết gateway trong HTML tĩnh (`js.stripe.com`, `paddle.js`, `lemonsqueezy`, `gumroad`, `polar.sh`…). Ca sai xác định: `securitysense.tech` — tiêu đề *"A Cybersecurity Blog"*, `/pricing` → **404**, HTML không có chữ "pricing"/"plans"/"subscribe", vẫn gắn nhãn "Pricing page" + "Monetized" và blog 23/3/2026 còn khẳng định *"with a live pricing page and confirmed payment signals"*. Ca thứ hai: `dreamscribe.ai` (chỉ có `/login` + `/signup`). **Giới hạn phép kiểm:** chỉ đọc HTML tĩnh, không chạy JS → "0/18" là "0/18 tái lập được bằng đọc tĩnh", không phải bằng chứng cả 18 đều sai.

**Bất nhất nội bộ (nghiêm trọng hơn sai từng ca):** cùng định nghĩa "monetized" mà blog trả lời **3,5%** (8/3) → **12,5%** (23/3) → **20,0%** (25/3); tổng site 22.381 → 24.000+ → 22.849 → 20.847 → `/stats` 32.331+ → dev.to "40.000+"; có lúc ghi AI Tools **31.475 site trong khi tổng là 24.000**. Không có trang methodology nào giải thích các lần đổi định nghĩa.

### Bốn câu then chốt

| Câu | Trả lời | Bằng chứng |
|---|---|---|
| **Phán đoán** | **MỘT PHẦN** | Có NicheScore 0–100 + 5 trọng số công khai + badge; nhưng **"NicheScore Breakdown" khoá sau Scout+** → thấy số, không thấy vì sao. Blog tự nói điểm là *"comparison signal, not an absolute quality score"* |
| **Confidence** | **KHÔNG** | Không trường confidence/độ bất định cho từng site hay từng nhãn; gần nhất là "highly reliable"; **không có `last_verified_at`** |
| **Hành động** | **MỘT PHẦN** | CSV, lọc theo ngày đăng ký domain, Smart Alerts (chỉ ở /terms), digest. Không gợi ý nên làm gì với một site, không soạn outreach, không watchlist có mục tiêu |
| **Vòng học outcome** | **KHÔNG** | Không nơi ghi "đã liên hệ/đã build/kết quả". "Score history 90 ngày" là lịch sử dữ liệu, không phải học từ outcome. Vòng duy nhất: crawl → chấm lại |

**Dấu hiệu đường ống dừng từ ~4/2026:** **19/19** site lấy mẫu từ danh sách công khai đều "Found **8mo**/**9mo** ago" (≈3/2026) — không một site nào được phát hiện trong 8 tháng gần nhất; `/stats` ghi *"Added this week **0+**"* trong khi vẫn quảng cáo "updated daily"; blog dừng **24/4/2026**; `/weekly` hiển thị nguyên văn **"No editions yet."** trong khi cam kết "every Monday" từ 3/2026 và vẫn bán $9/$29.

**Điểm mạnh:** định nghĩa sản phẩm sắc và hẹp (một người dùng, một việc); **từ chối con số không kiểm chứng được** (không nhận MRR tự khai) — kỷ luật hiếm ở sản phẩm indie; minh bạch trọng số + nói rõ điểm chỉ để so sánh trong cohort; bề mặt SEO tốt so với quy mô (29 bài blog có dữ liệu, FAQ schema, feed, robots mở cho AI crawler); trang pháp lý đầy đủ (ToS, Privacy, refund, MoR).

**Điểm yếu:** **sản phẩm lõi (digest) chưa từng chạy** → không retention, không lý do trả tiền định kỳ; đường ống dừng; số liệu mâu thuẫn; nhãn không tái lập + không có ngày kiểm lại; bề mặt công khai quá hẹp (10 site/category, `/discover` trống với khách vô danh); không phân phối (X **2 follower**, dev.to 3 bài / 1 reaction, Wayback **1 snapshot**); spec lệch giữa hai trang; **một người vận hành, email gmail cá nhân**, tự nhận *"currently a solo-operated project"*.

**Rủi ro (cho chính họ, và bài học cho người copy):**

| Rủi ro | Mức | Vì sao |
|---|---|---|
| Bán thuê bao cho dữ liệu đã ngừng cập nhật | **Cao** | $9–29/tháng, cam kết "updated daily", 0 site mới trong 8 tháng; hoàn tiền 7 ngày là van duy nhất |
| Nhãn sai về bên thứ ba | Trung bình | Có ca sai xác định; disclaimer `/terms` §8 che được phần lớn trách nhiệm pháp lý nhưng không che được mất uy tín |
| Không tái lập được số liệu | **Cao** | 3 mức "monetized" trong 3 tuần, không errata, không trang methodology |
| Tên thương hiệu hứa "MRR" nhưng không đo MRR | Trung bình | Khách tìm "MRR tracker" sẽ thất vọng; ngược lại hút đúng traffic SEO |
| NicheScore bị khoá chi tiết | Trung bình | Điểm công khai + cách tính bí mật = mời gọi nghi ngờ gian lận thứ hạng |

**Một dòng cho RIGHTLY:** đừng công bố/ước lượng doanh thu của người mua, và đừng đặt tên sản phẩm bằng chỉ số mình không đo. Thay bằng **bậc + bằng chứng + confidence + `expires_at`**; suy luận ngân sách chỉ dùng nội bộ để xếp hạng, hiển thị dưới dạng "có dấu hiệu ngân sách: đang tuyển 2 vị trí growth + có trang pricing doanh nghiệp". Đúng, kiểm chứng được, và vẫn hữu ích hơn một con số bịa.

**Mức tin cậy:** bảng giá **cao**; "nhãn không tái lập" **trung bình–cao** (giới hạn HTML tĩnh); "còn hoạt động không" **thấp** — `/stats` "0+" + 19/19 site cũ là bằng chứng mạnh nhưng chưa phải bằng chứng trực tiếp từ DB; doanh thu/số thuê bao **không có bằng chứng nào**.

---

## 7. StartupRadar

**Định vị:** *"Autonomous deal-sourcing agents for venture capital"* — khai thesis một lần, agent quét 850+ nguồn 24/7, đẩy startup phù hợp vào inbox/CRM/Slack. Dựng đối lập trực diện với Crunchbase/Harmonic/Dealroom, không đối lập với công cụ outreach.

**Bán cho ai:** **quỹ VC/PE nhỏ–vừa không có team data in-house**; người dùng là Partner/Principal/Associate; gốc châu Âu/DACH (Karl Lorey, Berlin, ex-CTO First Momentum); *"In private beta with leading VC & PE firms"* — **không nêu tên một khách nào**.

**Lịch sử định vị (Wayback + changelog) — máy không đổi, nhãn đổi:**

| Mốc | Tự mô tả | Định vị |
|---|---|---|
| 24/09/2022 | *"Europe's startup ecosystem in one API"*, monitoring **850+** websites, © Lorey Ventures, *"Powered by apistemic"* | **Bán API dữ liệu**; không agent, không rating, không feed cá nhân hoá |
| 29/11/2023 | *"Monitoring of **1553+** websites"*, © Apistemic GmbH | Vẫn API; cam kết cốt lõi: *"no data is fed back into our systems"* |
| 23/10/2025 | Vẫn *"An API to find startups earlier…"*, 1553+ | Footer liệt kê **đúng 7 tên** sẽ thành "agent" sau này |
| **01/01/2026** | **v2.0.0** — changelog: *"homepage overhaul with 'Autonomous Agents' positioning across 11 sections"* | **Đổi định vị sang agent**, thêm rating 1–5★, radar, leaderboard |
| 09/02 → 12/10/2026 | 8 release: public lists · **recommendation modes + explanation** · search rebuild · **CRM sync** · top candidates · **seeding + team/API keys** · candidate mix | Hoàn thiện **recommender**, không thêm năng lực agent |

**Hai nửa sản phẩm (dễ đọc sai nhất):** (1) **Agent app** (`/`, `/app`) — radar theo thesis, chấm 1–5★, feed, CRM sync, team ranking, digest; đơn vị giá trị "deals/tháng". (2) **Data layer** (`/data`) — REST API + feed JSON/Parquet/CSV qua S3 + custom pipeline; đơn vị "requests/ngày". Nửa thứ hai là **nghề gốc** (bán API từ 2022) ⇒ **agent app là lớp trình diễn của một công ty bán dữ liệu**. Hedge rất đáng học.

### Giá (không công khai — kiểm 4 năm lịch sử)

| Bậc | Quyền truy cập | Hạn mức | Hỗ trợ | Giá |
|---|---|---|---|---|
| **Basic** | API access | **60 requests/ngày** | Email | *"Request Access"* |
| **Standard** | Full API access | **3.600 requests/ngày** | Email | *"Request Access"* |
| **Unlimited** | Full API access | Không giới hạn | Direct support | *"Request Access"* |
| **Custom** | Full + **custom ML models** + workflow integration | Không giới hạn | Direct support | *"Request Access"* |

- Grep toàn bộ HTML: **không có** `$`, `€`, `/mo`, `per month`. **9 bản Wayback `/pricing` (21/03/2023 → 05/05/2026): 4 bậc và hạn mức y hệt suốt 3,5 năm, chỉ đổi CTA "Get Quote" → "Request Access".** ⇒ giá theo báo giá (sales-led), không self-serve.
- Freemium **có** nhưng không phải của app: `/lists/<slug>` có *"Get free access"* + *"Free forever · No credit card"*; Basic 60 req/ngày thực tế là bậc dev. Nội dung có giá trị nằm sau Auth0 login. Đường vào vẫn thủ công: form **Kit/ConvertKit** (© 2020, ký *"Karl Lorey — Founder"*), không CRM bán hàng, không đội sales → dấu hiệu công ty 1–3 người.
- **VC trả bao nhiêu/tháng: chưa kiểm chứng.** Không được bịa. Suy ra được: giá theo **hạn mức request** (không theo seat) + có bậc "Custom ML models" ⇒ deal lớn là **hợp đồng dự án**.

### Dữ liệu lấy từ đâu

**Tự thu (self-crawled), gần như chắc chắn không mua license.** `/data` liệt kê sản lượng/tuần: launch platforms 2.500 · developer platforms 15.000 · funding data 800 · accelerators 500 · news 3.000 · company data 50.000. Quy mô: **20M+ organizations · 150M+ domains · 100M+ embeddings · 1B+ similarity pairs · 850+ sources · 500k+ pages/day**. Kiến trúc: continuous sync · semantic embeddings · entity resolution · historical snapshots. Repo công khai chính là hạ tầng đó (`startupradar/transformers`, `startupradar/ingestion`, `demo-find-similar-startups`); founder có `lorey/mlscraper` (**1.384★**) — người tự viết crawler. Crunchbase/PitchBook/Dealroom xuất hiện ở mục **Integrations**, không phải nguồn mua vào (chưa kiểm chứng 100%).

**Moat nằm ở đâu:** crawler 850+ nguồn / 500k trang/ngày — **có nhưng yếu dần** (3–4 năm để dựng, nhưng là public web, ai có tiền cũng crawl được); entity resolution + **1B similarity pairs** — moat trung bình (khó copy, nhưng Harmonic/Dealroom có bản tốt hơn với đội 50 người); **nhãn rating của từng quỹ (per-tenant preference data) — moat mạnh nhất**: không copy được, chỉ tích luỹ theo thời gian, tạo switching cost thật, và chính là lý do họ **buộc** phải bỏ cam kết "một chiều"; định vị "agent" — **không phải moat**, chỉ là ngôn ngữ, đối thủ copy trong 1 quý. Điểm yếu cấu trúc: nhãn chỉ có sau vài tháng dùng → **cold-start nặng** (nên mới thêm "seed a radar"), và nhãn quỹ A không dùng được cho quỹ B → **không network effect**, chỉ có switching cost.

### Agent làm gì thật — đọc từ OpenAPI, không đọc marketing

OpenAPI công khai (`api.startupradar.co/openapi.json`, *"StartupRadar API alpha"*) là **hợp đồng máy–máy**, bằng chứng mạnh nhất. **58 endpoint, 43 schema.**

- **Thu thập (tự trị thật):** `/sources`; `/web/domains/{domain}/homepage|text|pages|socials|whois`; `/links/domain-links | domain-backlinks` (đồ thị liên kết); `/similar` (similarity score); `POST /web/domains/{domain}` = "request a domain to get indexed".
- **Phát hiện (tự trị một phần):** `new-dealflow`, `anti-dealflow` (**công ty phổ biến NGOÀI sở thích**), `first-look` (**chưa ai từng tìm ra qua startupradar**), `second-chance` (đã chấm, nay tăng liên quan), `just-launched`, `/mentions/{academia,accelerators,news,investors}`, `/organizations/{id}/competitors`.
- **Phán đoán — recommender, không phải LLM agent:** `RecommendationModel` **bắt buộc đủ** `domain`, `priority`, `mode`, `mode_label` ("Best fit"), `explanation`. **`RecommendationMode` có 10 giá trị: `auto · best · popular · contrarian · contrarian-org · early · organization-relevance · global-relevance · active-learning · revisit`** — dấu vân tay của learning-to-rank có exploration policy (bandit). `EntrySort` có **`rating-decayed` — "ratings decay with a half-life of half a year"**. `ListModel` có `recommendation_count` + `top_recommendation_count` (*"the subset predicted to be rated highly"*, ngưỡng 4★).
- **Học (có thật ở mức sản phẩm):** `POST/PUT /lists/{slug}/entries` nhận `{rating}`; v2.6.0 "Seed a radar with companies you know" (giải cold-start); v2.6.0 tìm lại evaluation cũ; v2.6.1 sửa *"Radars again mix best matches with early-stage and less obvious companies"* → exploration/exploitation **thật, có bug và có fix**.
- **KHÔNG làm:** tự gửi email (không endpoint email/sequence nào trong 58); tự viết memo (chỉ `explanation` 1 câu + "agent insights" sau login); tự quyết định đi tìm chủ đề (thesis do người khai); tự liên hệ/đàm phán/đầu tư.

### Bốn câu then chốt

| Câu | Trả lời | Bằng chứng |
|---|---|---|
| **Phán đoán** | **CÓ** | `priority` + `mode_label` + `explanation` (bắt buộc đủ 3); v2.2.0: *"so you know why it was surfaced before you rate it"*; `top_recommendation_count` dự đoán **rating của đúng người dùng đó**, không phải chất lượng tuyệt đối; thêm `ml:fundability` (0–1) trong data feed |
| **Confidence** | **KHÔNG** | **0 trường `confidence`/`probability`/`interval` trong 43 schema**; `priority` không kèm độ tin cậy, không kèm N, không kèm precision; không model card, không precision trên holdout. *"91% startup được theo dõi trước vòng gọi vốn đầu tiên"* là con số duy nhất kiểu độ chính xác và **không có phương pháp** |
| **Hành động** | **MỘT PHẦN** | Agent tự trị **phía cung** (crawl, index, dựng list, xếp hạng, đẩy vào Slack/CRM); **phía cầu do người**: `/use-cases` *"Integrate with your CRM to reach out"*. Tức **agent tự trị trong việc tìm, con người độc quyền việc liên hệ** |
| **Vòng học outcome** | **MỘT PHẦN** | Học từ **rating** 1–5★ → model; `active-learning`; `revisit`/`second-chance`; `rating-decayed` half-life 6 tháng; v2.4.0 map **deal stage CRM → rating**. **Không** có trường `outcome`/`won`/`lost`, không endpoint ghi "đã đầu tư/đã từ chối" → học **sở thích**, không học **thành công của quỹ** |

**Phát hiện kiểm chứng được — nhãn mới trên máy cũ:** footer Wayback 23/10/2025 liệt kê đúng 7 tên feed (`New Dealflow · Anti-Dealflow · Top · Trending · Just Launched · First Look · Second Chance`), khớp **từng chữ** với 7 endpoint live. Changelog 01/01/2026 (v2.0.0): *"complete homepage overhaul with 'Autonomous Agents' positioning across 11 sections"*. **Máy không đổi, nhãn đổi.** Và sản phẩm **đảo ngược cam kết cũ của chính mình**: 2023 hứa *"Since no data is fed back into our systems…"* + 2026 homepage vẫn quảng cáo *"One-way data flow"*, nhưng v2.4.0 thêm CRM **pull** (*"so recommendations learn from your dealflow"*). Dữ liệu **có** chảy ngược.

**Điểm mạnh:** định vị sắc, đánh trúng nỗi đau quỹ nhỏ (không team data, luôn đến sau); **hai sản phẩm, hai cửa tiền**; hạ tầng dữ liệu thật và đã 4 năm (OpenAPI, repo, whois, đồ thị backlink); chi tiết sản phẩm của người đã dùng (phím 1–5, xác nhận 2 bước, xem trước 3 ứng viên, leaderboard nhóm, chống double-rating, `as_of` cursor); mode phục vụ hiếm gặp (`contrarian`, `first-look`, `second-chance`, `active-learning`); minh bạch `coverage` + `explanation`; **không tự gửi outreach** — lựa chọn thiết kế đúng.

**Điểm yếu:** "autonomous agents" là **ngôn ngữ, không phải kiến trúc** — không planner, không tool-use loop, không agent-run log, không báo cáo tự viết; **không confidence cho người mua là quỹ** (nghề của họ là định giá rủi ro); không giá sau 3,5 năm + private beta + 0 khách nêu tên + form Kit = **chưa chứng minh willingness-to-pay** (10 release/10 tháng, 0 case study); mâu thuẫn marketing vs sản phẩm về one-way flow; moat dễ bị đè (public web, không network effect, cold-start nặng, nhãn quỹ A không dùng cho quỹ B); TAM nhỏ/CAC cao; dấu hiệu agent không chạy liên tục (1/10 list hoàn thành, cập nhật 04/02/2026 rồi đứng; 9/10 "Scouting in progress"); "100k+ pages daily" vs "500k+/day" lệch 5 lần trên cùng site; số nguồn đi ngược 850 (2022) → 1553 (2023) → 850 (2026).

**Mức tin cậy:** OpenAPI + changelog + Wayback **rất cao** (hợp đồng máy + lịch sử). "Agent là nhãn" **rất cao**. Giá "không công khai" **cao** (9 bản lưu). Doanh thu/có khách trả tiền **không có bằng chứng**; "91%" **không phương pháp**; giao diện sau login **chưa xem**.

---

## 8. Mười bốn bài học

Gắn tầng: `[RAD]` Radar · `[LEN]` Lens · `[PIP]` Pipeline · `[PLT]` Nền tảng. Mỗi bài: bằng chứng → thay đổi cụ thể.
*(Bản gốc đặt tên "mười hai" nhưng đánh 14 mã — R1–R5, L1–L4, P1–P3, N1–N2; giữ nguyên đủ 14 để không mất bài nào.)*

### Radar

**R1 — Zero-query feed + rating làm nhãn.** Đảo ngược quyền điều khiển: người dùng khai *thesis* một lần, hệ thống liên tục đẩy ứng viên, người dùng chấm 1–5★, model học. Không cần "agent".
→ Thêm bảng `radar` (thesis lưu, `recommendation_count`, "lần cuối có người chấm"), `rating` 1–5 gắn `profile_id`, `rank_reason` mỗi dòng phục vụ. Ba mode chống bong bóng lọc làm được ngay trên dữ liệu hiện có: `contrarian` (10% slot ngoài ngách), `first-look` (`distinct_authors` thấp nhưng `growth` cao), `second-chance` (entity đã ẩn có occurrence mới ≥1,5×). Cổng GĐ2 đổi từ "≥40% có watchlist" thành "≥40% có radar".

**R2 — Điểm phải là phép đo.** Ba phép kiểm ở §9.1 thành nghiệm thu `[LEN]` + `[RAD]`.

**R3 — Đơn vị độ phủ: `facts/entity` + độ tươi, không phải "số mục".** AIIStack có 27 công ty nhưng nhiều hồ sơ 0 fact; MRRScout 40k site nhưng 19/19 mẫu "Found 8–9mo ago". Kèm **cảnh báo nguồn chết tự động** — AIIStack để Hacker News chết 8 tuần mà trang vẫn như sống.

**R4 — Xuất bản `/danh-sach/<thesis>` như tài sản SEO.** StartupRadar có 10 trang list công khai, mỗi trang một thesis + số liệu thật, phần sâu chặn sau đăng ký. Chi phí biên ≈ 0, mỗi trang là landing đúng intent. RIGHTLY làm được từ `topic_week` + `occurrence` — khớp `RAD-035`.

**R5 — "Không bán vị trí xếp hạng" phải là hiến chương bằng văn bản.** FalcoScan tách affiliate khỏi score; AIIStack **bỏ hẳn** mô hình listing khi chuyển sang intelligence. Nhận tiền listing là mất quyền nói "methodology".

### Lens

**L1 — `confidence` + `expires_at` in cạnh `score`, không giấu.** Kèm trang `/phuong-phap` định nghĩa confidence bằng công thức (số nguồn độc lập × độ tươi × mức khớp entity), có changelog + phiên bản.

**L2 — `last_verified_at` bắt buộc, và phần "vì sao" phải mở miễn phí.** MRRScout có định nghĩa "monetized" đúng nhưng **không có ngày kiểm lại** → một nhãn sai sống 8 tháng. Và họ khoá breakdown sau $9 — đúng lỗi niềm tin.

**L3 — Ngưỡng `n ≥ 20` trước khi công bố điểm.** Công thức heat của FalcoScan (`100 × exp(-days/14)`) sẽ cho điểm rác trên mẫu Việt Nam nhỏ.

**L4 — Proxy phải là bậc + bằng chứng + confidence, không phải con số.** `budget_signal` tuyệt đối không in "$X/tháng" cạnh tên công ty. Và đừng đặt tên sản phẩm bằng chỉ số mình không đo — MRRScout hứa MRR, giao proxy.

### Pipeline

**P1 — Trần giá của "biết" là $49.** Bán *việc làm được*: xem → biết nói với ai/nói gì → đo được kết quả.

**P2 — Không hứa vòng học trước khi có.** FalcoScan hứa báo cáo "which predictions held" từ 06/10, đến 30/11 vẫn "Coming soon". OpenPitch có vòng học nhưng **sai tầng**: học nhãn giao dịch, không học phán đoán, vì không có nơi ghi "lời khuyên này có giúp được không".

**P3 — "Không tự gửi" đã được xác nhận từ bên ngoài.** StartupRadar bán cho **quỹ đầu tư** — người sẵn sàng trả cho tự động hoá — vẫn dừng ở CRM/Slack, không có endpoint email/sequence nào trong 58 endpoint. Dùng làm tiền lệ.
→ Hệ quả ngược: **đừng hứa "dữ liệu một chiều / không dùng dữ liệu của bạn để huấn luyện"**. StartupRadar hứa (2023) rồi phải phá (v2.4.0 pull CRM + học từ rating). Ta chưa hứa — ghi thành luật để không ai hứa sau này. Lời hứa chỉ nên là **hành vi**: không gửi, không tìm email/SĐT, không tự ghi outcome.

### Nền tảng

**N1 — First-party 🟢 đủ nuôi sản phẩm nhiều năm.** OpenPitch sống bằng dữ liệu opt-in, không crawl, không mua, với $100K seed. ⇒ `PLT-025` chỉ được chặn 🟠, **không được chặn GĐ1**. Củng cố "Xám là cầu nối, không phải nền móng".

**N2 — Moat là kiểm chứng + ngày tháng + snapshot đóng băng.** FalcoScan in `last_updated` từng tool và đưa nó vào công thức; snapshot đóng băng để trích dẫn không trôi.

---

## 9. Đổi gì trong chiến lược

### 9.1. Bốn kết luận thay đổi cách đánh giá

1. **Trần giá của "biết" đã được đo: $49.** FalcoScan có score, rank, verdict, lịch sử thị trường, AI Graveyard — định vị cao nhất nhóm — bán Pro **$49/tháng**. AIIStack đặt $129/$499 nhưng **chưa bật thanh toán** ⇒ neo định vị, không phải neo doanh thu. MRRScout $9/$29. ⇒ "Biết" có trần **$49–129**, phần cao hơn chỉ tồn tại trong đầu người bán. Định giá RIGHTLY theo **việc làm được + đo được**, không theo độ phủ dữ liệu.
2. **`confidence` + hạn dùng: 0/5, kể cả sản phẩm tốt nhất.** StartupRadar có recommendation tinh (mode, explanation, rating decay) nhưng 0 trường confidence, không model card, không precision. ⇒ Khoảng trống rẻ nhất; **ai định nghĩa công khai trước sẽ thành chuẩn được trích dẫn**.
3. **Điểm số giả đang là chuẩn ngành — và kiểm được bằng máy.** Ba phép kiểm đưa vào nghiệm thu, không cần review bằng mắt: **A.** phải tồn tại cặp cùng điểm và cặp khác khoảng cách (nếu mọi khoảng cách bằng nhau → thứ hạng khoác áo điểm); **B.** thêm/bớt 1 đối tượng khỏi cohort không được làm điểm đối tượng khác đổi quá ±X; **C.** mỗi điểm phải trả lời được "tăng 10 điểm nghĩa là gì ngoài đời".
4. **Nhãn huấn luyện từ người dùng là thứ cả 5 đều có ít nhất một phần, RIGHTLY đang bỏ trống.** StartupRadar học từ **rating 1–5★**, không cần CRM, không cần khách trả tiền ⇒ **nhãn ưu tiên lấy được từ người dùng miễn phí; nhãn kết quả chỉ lấy được từ người trả tiền.** RIGHTLY hiện chỉ có 3 hệ số cứng (`×1,3 watchlist`, `×0,5 đã đọc`) — tức **không học gì**.

### 9.2. Bảng sửa chiến lược

| Kết luận cũ | Sửa thành |
|---|---|
| "Phía buyer là khoảng trống" | **Buyer có người trả tiền thật, nhưng là bán enterprise/quote ẩn giá** (StartupRadar: giá không công khai 3,5 năm, 0 khách nêu tên) → **không** phải cơ hội self-serve bây giờ; xác nhận thứ tự seller-pays trước |
| "Hai chiều cần buyer công bố nhu cầu" | **OpenPitch chứng minh làm ngược lại mới chạy:** bên yếu thế công bố (founder đăng *asks*), bên mạnh thế tiêu thụ trong im lặng, quyền tiết lộ **theo từng quan hệ và thu hồi được** |
| "Cold-start: chưa có outcome thì không học được" | **Có nhãn khác để học trước: rating.** Nhãn ưu tiên từ người dùng miễn phí; nhãn outcome từ người trả tiền |
| "Lớp tín hiệu không có moat" | Vẫn đúng — nhưng StartupRadar tự dựng **20M org / 150M domain / 1B similarity pair** trong ~3 năm bằng repo riêng ⇒ **tự dựng dữ liệu là khả thi**, chỉ cần chọn đúng độ rộng |
| Đe doạ "platform hút lớp tín hiệu" | Thêm đe doạ mới: **lạm phát định vị** — đổi nhãn "agent tự trị" gần như miễn phí và hiệu quả. Đối phó bằng bằng chứng, không bằng nhãn |

---

## 10. Chưa kiểm chứng

1. **Không có số người dùng/doanh thu của cả 5.** Tất cả là giá niêm yết hoặc tuyên bố.
2. **StartupRadar:** "91% pre-funding" không phương pháp; không rõ có khách trả tiền; giao diện sau login chưa xem; "100k+ vs 500k+ pages/ngày" chưa giải thích; nguồn mua hay tự crawl chưa xác nhận 100%.
3. **OpenPitch:** kết luận dựa trên marketing + FAQ + Wayback + Tracxn, **không** dựa trên app thật (SPA không lưu được); lý do chết chỉ suy luận; việc domain bị chuyển nhượng là suy luận từ RDAP.
4. **FalcoScan:** giá năm của Pro (~$490) là suy luận; cơ chế ingest 8.995 bản ghi chưa rõ; cột `DECISION` bản trả phí có thể khác bản đọc được; "confidence ≥50" chỉ là ngưỡng enrichment.
5. **AIIStack:** quy mô thật nhỏ, chưa rõ có nguồn nào ngoài GitHub release; ToS ghi "billing disabled" có thể đã cũ; danh tính người làm chưa xác định.
6. **MRRScout:** còn hoạt động không (`/stats` "Added this week 0+"); checkout Paddle có chạy không; precision thật của nhãn "Monetized" (phép đo là HTML tĩnh, không JS); DB 32k có thật không (phần lớn sau login, chỉ 40 URL lộ ra).
