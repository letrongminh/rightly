# MRRScout

**Ngày khảo sát:** 30/11/2026 · **Người thực hiện:** phân tích sản phẩm (nhánh `mrrscout`) · **Phạm vi:** mrrscout.com + các trang con, blog, feed, sitemap, dữ liệu công khai của tài khoản X/dev.to · **URL truy cập ngày 30/11/2026.**

**Quy ước bằng chứng** (giữ như `06-revenue-intelligence-va-vong-hoc.md`):

| Nhãn | Nghĩa |
|---|---|
| **[CHÍNH THỨC]** | Đọc trực tiếp trang của MRRScout (marketing, pricing, blog, terms, sitemap), có ngày |
| **[TT-3]** | Nguồn thứ ba độc lập: dev.to API, X profile metadata, Wayback CDX, HTTP status của site được nhắc tên |
| **[MARKETING]** | Câu chữ của MRRScout nhưng không có tài liệu cơ chế/kiểm chứng kèm theo |
| **[CHƯA KIỂM CHỨNG]** | Không mở được, không có nguồn, hoặc chỉ suy luận |
| **[TỰ KIỂM]** | Tôi tự gọi HTTP tới site được MRRScout nhắc tên để đối chiếu (ngày 30/11/2026) |

> **Sửa tiền đề trước khi trả lời.** Manh mối đưa vào giả định MRRScout là "MRR/revenue tracker cho startup". **Sai.** MRRScout **không đo, không ước lượng, không công bố MRR của bất kỳ ai** — kể cả của chính họ. Chữ "MRR" chỉ nằm ở tên thương hiệu; sản phẩm là **công cụ khám phá ý tưởng micro-SaaS** (discovery/idea-radar), và "doanh thu" của bên thứ ba được thay bằng **proxy "phát hiện hạ tầng thanh toán"**. Đây là phát hiện quan trọng nhất của file này và làm thay đổi cách trả lời câu 3 và câu 6.

---

## 1. Xác nhận & nguồn

| Hạng mục | Kết quả | Nhãn |
|---|---|---|
| `https://mrrscout.com` | HTTP 200, render server-side đầy đủ (Next.js), đọc được toàn bộ nội dung | [CHÍNH THỨC] |
| `robots.txt` | Cho phép tất cả; chặn `/internal/`, `/api/`; mở riêng cho GPTBot/ClaudeBot/PerplexityBot | [CHÍNH THỨC] |
| `sitemap.xml` | 51 URL: 9 trang tĩnh + 11 category + 29 bài blog + `feed.xml`. **Không có URL `/site/...`** dù trang chi tiết tồn tại | [CHÍNH THỨC] |
| Trang chi tiết | Tồn tại ở dạng `/site/<domain>`, HTTP 200, render server-side (ví dụ `/site/worldmonitor.app`) | [CHÍNH THỨC] |
| Số bài blog | 29 bài, bài mới nhất **24/4/2026**; `sitemap` lastmod **29/11/2026** (lastmod do build sinh ra, không phải bài mới) | [CHÍNH THỨC] |
| Tuổi site | Wayback CDX chỉ có **1 snapshot**: `20260311090005` (redirect 308) → dấu chân web bắt đầu ~3/2026 | [TT-3] |
| Tài khoản dev.to | Tạo **20/1/2026**, 3 bài, reactions 1/0/0, 0 comment | [TT-3] |
| Tài khoản X `@mrrscout` | Metadata công khai: **followers: 2**, following: 177 | [TT-3] |

**Kết luận mục 1:** site thật, sống, đọc được đầy đủ; nhưng **dấu chân phân phối gần như bằng 0** và **bề mặt công khai bị đóng băng từ ~4/2026** (xem §6).

---

## 2. Sản phẩm là gì

### 2.1 Định vị một câu

> **MRRScout là lớp "intelligence" quét 20+ nguồn launch/community/domain mỗi ngày để tìm các micro-SaaS mới nổi, chấm một điểm tổng hợp gọi là NicheScore, và bán quyền truy cập cơ sở dữ liệu đó cho indie developer đang đi tìm ý tưởng sản phẩm.**

Bán cho ai — theo đúng chữ của họ: *"indie developers, solo founders, bootstrappers, and anyone who makes their living finding under-the-radar opportunities"* [CHÍNH THỨC, /about]. **Không bán cho VC.** Nhóm thứ cấp là người làm nghiên cứu thị trường và **acquirer** (bài "5 acquisition signals", 13/3/2026, nhắm người mua micro-SaaS) [CHÍNH THỨC, /blog]. Không có API, không có seat/enterprise: chỉ self-serve $9/$29.

### 2.2 Cơ chế

1. **Thu thập:** Product Hunt, Hacker News (Show HN), Reddit, GitHub Trending, BetaList, Indie Hackers, DevHunt, MicroLaunch, AppSumo, YC launches, Toolify, TAAFT, Traffic.cv, SaaSHub, SideProjectors, **certificate transparency logs**, **domain registration feeds**, và **urlscan** (thấy trên badge nguồn của từng site: `📡 github`, `📡 urlscan`) [CHÍNH THỨC].
2. **Lọc nhiễu:** bỏ parked domain, trang GoDaddy, "coming soon", sản phẩm của công ty đã gọi vốn lớn, sub-product của big brand [CHÍNH THỨC, /blog/how-mrrscout-works].
3. **Chấm điểm:** NicheScore = Social Heat 35% + Growth Signal 25% + Monetization 20% + Freshness 10% + Replicability 10% [CHÍNH THỨC, /about và /discover FAQ].
4. **Phân phối:** digest email thứ Hai + trang `/discover` + trang `/site/<domain>` + CSV export.

### 2.3 Nhãn dữ liệu hiển thị trên mỗi site (đây là "sản phẩm" thật)

`/site/worldmonitor.app` hiển thị công khai: tên, mô tả, **NicheScore 68**, category, và 4 badge: `💰 Monetized` · `💲 Pricing page` · `Found 8mo ago` · `📡 github`; các khối **NicheScore Breakdown / Tech Stack / Monetization Signals / Domain Info bị khoá sau "Scout+"** (đăng nhập + trả tiền), Social Signals / Trend khoá sau "Pro" [CHÍNH THỨC].

---

## 3. Giá

Đọc trực tiếp `/pricing` (HTTP 200) — **có bảng giá thật, không phải "Contact sales"**:

| Gói | Giá | Nội dung chính | Nhãn |
|---|---|---|---|
| **Free** | **$0** vĩnh viễn | 2 tuần khám phá gần nhất, xếp hạng NicheScore, lọc category, trang chi tiết "basic info", digest email | [CHÍNH THỨC] |
| **Scout** | **$9/tháng** | Toàn bộ archive (không giới hạn thời gian), tech stack + payment gateway, nguồn phát hiện, tín hiệu monetization/pricing, ngày đăng ký domain + lọc thời gian, **score breakdown**, milestone, digest cá nhân hoá, CSV 500 dòng/tháng | [CHÍNH THỨC] |
| **Pro** | **$29/tháng** | Tất cả Scout + **score history 90 ngày**, social signals, traffic analytics, domain change tracking, CSV không giới hạn, priority support | [CHÍNH THỨC] |

- **Freemium: có**, thật, không cần thẻ. Nhưng giá trị free bị bào mòn: `/discover` khi chưa đăng nhập hiển thị **"No sites with domains registered in this period."** + nút `🔒 Sign in to filter`; trang `/site/...` khoá ngay cả phần breakdown. Tức **"xem 2 tuần gần nhất"** không kiểm chứng được từ ngoài [CHÍNH THỨC + TỰ KIỂM].
- **Thanh toán:** Paddle là Merchant of Record (thẻ, PayPal, thuế tự động); hoàn tiền 7 ngày cho lần mua đầu [CHÍNH THỨC, /pricing + /terms §3, §6].
- **Lệch spec giữa hai trang:** `/terms` §4 ghi Scout = "unlimited results", Pro thêm **"Smart Alerts (tối đa 5 rule email/tuần)"**; `/pricing` lại ghi Scout = "full discovery archive", và **không hề nhắc Smart Alerts** ở Pro. Hai trang mô tả hai sản phẩm khác nhau → dấu hiệu giá/trang được viết trước, sản phẩm theo sau [CHÍNH THỨC].
- **Checkout chưa xác minh:** nút "Get Scout"/"Get Pro" là client component (`planId:"scout"`), không có `href` tới Paddle; không thể xác nhận giao dịch thật khi không có JS + đăng nhập → **[CHƯA KIỂM CHỨNG]**.

---

## 4. Dữ liệu MRR: nguồn & độ tin cậy

### 4.1 Trả lời thẳng: **họ không có dữ liệu MRR nào cả**

Không có trường MRR/ARR/revenue ở bất kỳ đâu: không trên `/site/...`, không trên `/discover`, không trong CSV mô tả, không trong blog. Câu duy nhất nhắc MRR là **để phủ nhận**: *"Sites are classified as monetized only when active payment infrastructure is detected — **not based on self-reported MRR or founder claims**"* [CHÍNH THỨC, FAQ lặp ở nhiều bài blog].

Vậy "MRR" trong tên là **branding theo keyword**, không phải năng lực đo. Đây là điểm cần ghi vào hồ sơ cạnh tranh: **MRRScout không cạnh tranh ở tầng "biết doanh thu người khác"** — họ cạnh tranh ở tầng "biết ai mới xuất hiện và có dấu hiệu thu tiền".

### 4.2 Cái họ dùng thay MRR: proxy "monetization detected"

| Thành phần proxy | Cách làm (theo lời họ) | Nhãn |
|---|---|---|
| Payment gateway | Dò Stripe / Paddle / LemonSqueezy / Gumroad trên **landing page công khai** | [CHÍNH THỨC] |
| Pricing page | Dò sự tồn tại của trang/khối pricing có cấu trúc | [CHÍNH THỨC] |
| "Buy Now" pattern | Dò mẫu chữ mua hàng | [CHÍNH THỨC] |
| Traffic | **Ước lượng tương đối**, không phải số khách truy cập | [CHÍNH THỨC, /stats FAQ: "relative ranking signals, not exact visitor counts"] |
| Độ tin cậy tự khai | *"Monetization detection ... is **highly reliable**"* | **[MARKETING]** — không có số precision/recall, không mẫu kiểm định |
| Miễn trừ pháp lý | /terms §8: *"Traffic estimates, monetization signals, and NicheScore rankings are **analytical indicators, not verified facts**"* | [CHÍNH THỨC] |

**Không có:** tự khai của founder, Stripe crawl/API (bất khả thi & trái ToS), Chrome extension, mô hình ML ước lượng doanh thu, hay bất kỳ con số USD nào gắn với một sản phẩm cụ thể.

### 4.3 Kiểm chứng độc lập: nhãn "Monetized" có đúng không? — **Không tái lập được, và có ca sai rõ ràng**

Tôi lấy **toàn bộ domain hiển thị công khai** trên 4 category (Security, Health & Fitness, Education, Finance — mỗi trang chỉ hiển thị đúng **10 site**, tổng 40) rồi gọi HTTP trực tiếp từng site [TỰ KIỂM, 30/11/2026]:

**(a) Nhãn vs thực tế — mẫu 18 site**

- **18/18 site mang nhãn `💰 Monetized`** trên MRRScout. Trong đó **14/18** còn mang nhãn `💲 Pricing page`.
- **0/18 site** có dấu vết gateway thanh toán trong HTML tĩnh: không `js.stripe.com`, `buy.stripe.com`, `checkout.stripe`, `paddle.js`, `lemonsqueezy`, `gumroad`, `whop`, `polar.sh`, `paypal`.
- Nhiều site có `/pricing` trả **0 byte hoặc không phản hồi** (`cloud-security.online/pricing`, `almsar.online`) dù mang nhãn "Pricing page".

**(b) Hai ca sai kiểm chứng được, có tên, có ngày**

| Site | MRRScout nói (30/11/2026) | Thực tế tôi đo (30/11/2026) |
|---|---|---|
| `securitysense.tech` | `💰 Monetized` + `💲 Pricing page`; bài blog 23/3/2026 còn khẳng định *"with a live pricing page and confirmed payment signals"* | Tiêu đề site: **"Security Sense \| A Cybersecurity Blog"**. `/pricing` → **HTTP 404**; toàn bộ HTML **không có chữ "pricing"/"plans"/"subscribe"**; không có login/signup; không có gateway. → **nhãn "Pricing page" sai xác định; nhãn "Monetized" không có bất kỳ dấu hiệu nào chống lưng** |
| `dreamscribe.ai` | `💰 Monetized`; blog 25/3/2026 khẳng định *"payment system detected the same day the domain was registered"* | Không có trang pricing, không có gateway, chỉ có `/login` + `/signup` |

**Giới hạn của phép kiểm tra (phải nói rõ, không được giấu):** tôi chỉ đọc **HTML tĩnh**, không chạy JS; một số site render pricing/checkout bằng JS sau hydration, hoặc dùng backend riêng không lộ gateway. Vì vậy **"0/18" nghĩa là "0/18 tái lập được bằng phương pháp đọc tĩnh", không phải bằng chứng cả 18 đều sai** — tỉ lệ đúng thật có thể cao hơn nhưng **không thể kiểm chứng bằng cách này**, và bản thân MRRScout cũng không đưa ra mẫu kiểm định nào để đối chiếu. Ca `securitysense.tech` thì mạnh hơn: nhãn "Pricing page" **sai xác định** (404, không có chữ pricing), và vẫn hiển thị nguyên trạng 8 tháng sau.

**(c) Bất nhất nội bộ — nghiêm trọng hơn cả sai từng ca**

Cùng một câu hỏi "bao nhiêu % site có tín hiệu thanh toán", các trang của chính họ trả lời khác nhau:

| Nguồn (ngày) | Tổng site | "Monetized" | Ghi chú |
|---|---|---|---|
| Blog 8/3/2026 | 22.381 | **3,5%** | Education 18,9%; AI 6,8% (3.938 site); cửa sổ 31–90 ngày 8,4% vs domain mới 2,1% |
| Blog 13/3/2026 | "24.000+" | Education **38,4%**, Productivity 24,1%, AI **15,8%** | Nhưng ghi AI Tools = **31.475 site** — *nhiều hơn tổng 24.000*; "2,6% site có cả pricing + payment"; domain 3+ năm 10,3% vs <6 tháng 8,2% |
| Blog 23/3/2026 | 22.849 | Health **81,4%** (43 site), Security 70% (40), Education 29%, AI **12,5%** | E-commerce 8,1% |
| Blog 25/3/2026 | 20.847 | **20,0%** cho domain 0–90 ngày (11.231 site) | 1–2 năm 14,0% → **mâu thuẫn** với "8,4% / 8,2% / 2,1%" ở trên |
| `/stats` 29/11/2026 | **32.331+** | — | "Added this week **0+**"; Health & Fitness 111+ |
| dev.to profile | **"40.000+"** | — | [TT-3] |
| Meta description cũ (DDG cache) | **"3.700+"** | — | [TT-3] |

Ba mức 3,5% → 12,5% → 20% cho cùng một định nghĩa "monetized", trong 3 tuần; tổng site 22k → 24k → 32k → 40k; và **một category lớn hơn tổng thể**. Không có trang methodology nào giải thích các lần đổi định nghĩa (chỉ một bài có nhắc "relevance_tier 1–2"). Với người mua $9–29/tháng, đây là **rủi ro niềm tin trực tiếp**: không có cách nào tái lập con số.

### 4.4 Rủi ro pháp lý/độ chính xác khi nói về bên thứ ba

Vì họ **không ước lượng doanh thu**, rủi ro "bịa doanh thu người khác" (loại rủi ro nặng nhất) **không xảy ra**. Rủi ro còn lại là loại nhẹ hơn nhưng thật:

1. **Phát biểu sai về một chủ thể có tên** ("site X đã monetize", "có pricing page") khi thực tế không có → nguy cơ bị coi là thông tin sai gây thiệt hại uy tín/competition, và chắc chắn mất uy tín với người đọc nếu bị bắt lỗi. Ca `securitysense.tech` là ví dụ sống.
2. **Dùng tên riêng + mô tả + phân loại của site người khác** trong sản phẩm thương mại: về nguyên tắc dựa trên dữ liệu công khai nên nhẹ hơn, nhưng họ **không có cơ chế opt-out rõ ràng ngay trên trang site** (chỉ có FAQ "contact us to update or remove" ở `/stats` và mục "Missing or incorrect data" ở `/contact`).
3. **Bán dữ liệu cũ mà quảng cáo là cập nhật hằng ngày**: rủi ro người tiêu dùng/hoàn tiền cao hơn rủi ro pháp lý (xem §6).

Cách họ **tránh sai** (đáng chép, xem §7): (a) định nghĩa "monetized" công khai và lặp lại ở mọi bài; (b) từ chối tự khai/founder claim; (c) disclaimer ở /terms §8; (d) nói rõ "NicheScore là so sánh tương đối trong cùng cohort"; (e) có đường sửa/xoá. **Nhưng thiếu:** ngày kiểm chứng lại từng nhãn, confidence per item, errata/changelog, và trang methodology — tức thiếu đúng những thứ khiến lỗi thành *sửa được*.

---

## 5. Bốn câu then chốt

| Câu hỏi | Trả lời | Bằng chứng |
|---|---|---|
| **1. Có phán đoán (score + lý do + confidence)?** | **MỘT PHẦN** — có score, **thiếu lý do đọc được**, thiếu confidence | Có: NicheScore 0–100 + 5 trọng số công khai + badge. Nhưng trên `/site/...`, phần **"NicheScore Breakdown" bị khoá sau Scout+** → người dùng thấy *số* mà không thấy *vì sao*. Bài blog nói rõ NicheScore "is a comparison signal, not an absolute quality score" [CHÍNH THỨC] |
| **2. Có confidence?** | **KHÔNG** | Không có trường confidence/độ bất định/khoảng tin cậy cho từng site hay từng nhãn "Monetized"; câu gần nhất là "highly reliable" [MARKETING] và disclaimer chung ở /terms §8. Không có "last verified at" |
| **3. Có hành động?** | **MỘT PHẦN** | Có: CSV export, lọc theo ngày đăng ký domain, "Smart Alerts" (chỉ ở /terms, không thấy ở /pricing), digest email. Không có: gợi ý *nên làm gì* với một site, soạn outreach, theo dõi site vào watchlist có mục tiêu, hay "next best action". Sản phẩm dừng ở "đây là danh sách đã xếp hạng" |
| **4. Có vòng học từ outcome?** | **KHÔNG** | Không có nơi người dùng ghi nhận "tôi đã liên hệ/đã build/đã mua và kết quả là…". "Score history 90 ngày" là **lịch sử dữ liệu**, không phải học từ outcome người dùng. Không có tài liệu nào nói model được cập nhật từ hành động/kết quả của khách. Vòng duy nhất là vòng crawl → chấm lại (vòng dữ liệu, không phải vòng học) |

**Diễn giải:** MRRScout đứng đúng chỗ mà `PRD-LENS.md` gọi là "dừng ở tín hiệu/nháp": phát hiện + chấm điểm + phân phối. Đây là **bằng chứng củng cố khoảng trống của RIGHTLY**, không phải đối thủ trực diện ở tầng hành động.

---

## 6. Điểm mạnh/điểm yếu + rủi ro

### 6.1 Điểm mạnh (thật, đáng học)

1. **Định nghĩa sản phẩm sắc và hẹp:** một câu, một người dùng, một việc. Không ôm "all-in-one".
2. **Từ chối con số không kiểm chứng được:** không nhận MRR tự khai — đây là quyết định kỷ luật dữ liệu hiếm thấy ở sản phẩm indie.
3. **Minh bạch trọng số:** công bố 35/25/20/10/10 và nói rõ điểm chỉ để so sánh trong cohort.
4. **Bề mặt SEO tốt so với quy mô:** 29 bài blog có dữ liệu, ảnh, FAQ schema, sitemap, feed, robots mở cho AI crawler. Chi phí gần 0, đúng bài của solo founder.
5. **Trang pháp lý đầy đủ** (ToS, Privacy, refund, MoR) — hơn nhiều sản phẩm cùng tuổi.

### 6.2 Điểm yếu (đã đo, không suy đoán)

1. **Sản phẩm lõi (digest) chưa từng chạy:** `/weekly` hiển thị nguyên văn **"No editions yet."** trong khi cam kết "every Monday" từ 3/2026 và vẫn bán gói $9/$29 [CHÍNH THỨC]. Đây là lỗ hổng sinh tử: không có digest → không có retention → không có lý do trả tiền định kỳ.
2. **Đường ống dữ liệu có dấu hiệu dừng từ ~4/2026:**
   - **19/19** site được lấy mẫu từ danh sách công khai (40 URL) đều "Found **8mo**/**9mo** ago" (≈3/2026) — **không một site nào trong mẫu được phát hiện trong 8 tháng gần nhất**.
   - `/stats`: "Added this week **0+**" trong khi vẫn ghi "updated daily".
   - Blog dừng 24/4/2026.
3. **Mâu thuẫn số liệu nội bộ** (§4.3c): 3,5% vs 12,5% vs 20%; 22k vs 24k vs 32k vs 40k; AI category 31.475 > tổng 24.000.
4. **Nhãn "Monetized" không tái lập được:** 18/18 nhãn, 0/18 có gateway trong HTML; 1 ca sai xác định (`Pricing page` của `securitysense.tech`) + 1 ca không có dấu hiệu nào chống lưng. Nhãn không có ngày kiểm chứng lại.
5. **Bề mặt công khai quá hẹp:** chỉ **10 site/category** lộ ra; `/discover` trống với khách vô danh; `/site` khoá breakdown sau đăng nhập + trả tiền, dù NicheScore công khai — **người dùng bị yêu cầu tin một con số mà không được xem cách tính**.
6. **Không có phân phối:** X 2 follower; dev.to 3 bài / 1 reaction; Wayback 1 snapshot. Không thấy bằng chứng launch nào (Product Hunt 403 — [CHƯA KIỂM CHỨNG]).
7. **Spec lệch giữa /pricing và /terms** (Smart Alerts, "unlimited results").
8. **Một người vận hành, email gmail cá nhân**, tự nhận *"currently a solo-operated project"* [CHÍNH THỨC, /contact] — rủi ro continuity với người trả tiền.

### 6.3 Rủi ro (cho chính MRRScout, và bài học cho người copy)

| Rủi ro | Mức | Vì sao |
|---|---|---|
| Bán thuê bao cho dữ liệu đã ngừng cập nhật | **Cao** | $9–29/tháng, cam kết "updated daily", thực tế 0 site mới trong 8 tháng; hoàn tiền 7 ngày là van duy nhất |
| Nhãn sai về bên thứ ba | **Trung bình** | Có ca sai xác định; disclaimer /terms §8 che được phần lớn trách nhiệm pháp lý nhưng không che được mất uy tín |
| Không tái lập được số liệu → mất niềm tin | **Cao** | 3 mức "monetized" trong 3 tuần, không errata, không methodology page |
| Tên thương hiệu hứa "MRR" nhưng không đo MRR | **Trung bình** | Khách tìm "MRR tracker" sẽ thất vọng; ngược lại hút đúng traffic SEO |
| NicheScore bị khoá chi tiết | **Trung bình** | Điểm công khai + cách tính bí mật = mời gọi nghi ngờ gian lận thứ hạng |

---

## 7. Bài học cho RIGHTLY

Bối cảnh đối chiếu: `PRD-LENS.md` cam kết đầu ra là *"đối tượng + điểm + lý do + độ tin cậy + hạn dùng"*, `PRD-PIPELINE.md` cam kết *"hành động, outcome, vòng học"*. MRRScout là **mẫu đối chứng âm**: có điểm, thiếu lý do/độ tin cậy/hạn dùng; có dữ liệu, thiếu outcome; có giá, thiếu vòng quay.

### 7.1 Ba bài học lớn

**Bài học 1 — Đừng đặt tên sản phẩm bằng một chỉ số mình không đo.** "MRRScout" hứa MRR, giao "proxy hạ tầng thanh toán". Họ trung thực trong FAQ nhưng cái tên vẫn là một lời hứa sai. RIGHTLY không được để "doanh thu/ngân sách của người mua" trở thành chữ trên masthead nếu tầng dữ liệu chỉ suy ra được *ý định mua*.

**Bài học 2 — Proxy phải được gọi là proxy, và phải có hạn dùng.** Họ làm đúng một nửa: định nghĩa "monetized" rõ, từ chối tự khai. Nhưng nhãn **không có ngày kiểm chứng lại**, không có confidence, và tồn tại 8 tháng sau khi sai → biến một proxy tốt thành một khẳng định sai. RIGHTLY có sẵn khái niệm `hạn dùng` trong PRD-LENS: hãy biến nó thành **trường bắt buộc trên mọi phát biểu về ngân sách/doanh thu**, có job hết hạn và hạ cấp hiển thị.

**Bài học 3 — Vòng học là thứ duy nhất không copy được từ một crawler.** MRRScout có 20+ nguồn, 29 bài blog, NicheScore 5 trọng số — và vẫn là một danh sách tĩnh vì không có outcome. Điều này xác nhận: **giá trị không nằm ở crawl, nằm ở chỗ ghi được kết quả sau hành động**. RIGHTLY phải bảo vệ điểm này như tài sản, và nói về nó bằng ngôn ngữ kiểm chứng được (tham chiếu kết luận #10 của `06-revenue-intelligence-va-vong-hoc.md`).

### 7.2 Thay đổi cụ thể

| # | Tag | Thay đổi | Vì sao (bằng chứng từ MRRScout) | Nơi sửa |
|---|---|---|---|---|
| 1 | **[PIP]** | **Cấm mọi trường "doanh thu/ngân sách" dạng số tuyệt đối.** Thay bằng `budget_signal` dạng **bậc** (`không thấy` / `có dấu hiệu ngân sách` / `đang chi cho hạng mục này`) + `evidence_span` (câu/trang nguồn) + `confidence` + `expires_at`. Không bao giờ hiển thị "$X/tháng" cho một công ty có tên. | MRRScout không ước lượng MRR → không vướng rủi ro nặng nhất; nhưng nhãn nhị phân "Monetized" lại sinh lỗi cứng, không có bậc, không có confidence | `PRD-LENS.md` §schema intent/confidence; `KIEN-TRUC-PIPELINE.md` §4 |
| 2 | **[LEN]** | **Mở miễn phí phần "vì sao"**: score + breakdown + 3 tín hiệu mạnh nhất phải hiển thị **kể cả khi chưa trả tiền**; chỉ khoá *lịch sử, export, alert*. | MRRScout công khai NicheScore nhưng khoá breakdown sau Scout+ → người dùng phải tin một con số không kiểm chứng được. Đây là lỗi niềm tin, không phải lỗi tính năng | `PRD-LENS.md` §63 (rule "phán đoán phải kèm lý do") |
| 3 | **[LEN]** | **Thêm `last_verified_at` + `expires_at` vào UI từng dòng**, hiển thị cạnh nhãn ("kiểm 12/11/2026 · hết hạn 12/2/2027"); dòng quá hạn tự chuyển vào mục "cần xem xét" thay vì ẩn. | Nhãn "Monetized" của MRRScout không có ngày; sai vẫn hiển thị 8 tháng; người dùng không có cách biết dữ liệu cũ | `PRD-PIPELINE.md` §246 ("dòng cần xem xét") |
| 4 | **[PIP]** | **Ghi outcome ở cấp dòng, tối thiểu 3 nút:** `đã liên hệ` / `không phù hợp` / `đã chốt`. Mọi nút ghi `outcome_at` + lý do 1 dòng; dùng làm prior cho lần chấm sau. | MRRScout có "score history" nhưng **0 cơ chế ghi outcome** → sau 8 tháng vẫn là danh sách tĩnh, và không thể chứng minh điểm của mình đúng | `PRD-PIPELINE.md` §21, §75 |
| 5 | **[RAD]** | **Cổng độ tươi bắt buộc:** nếu `new_items_last_7d = 0` hoặc `last_ingest_at` > 72h thì (a) banner "dữ liệu đang chậm" trên mọi trang, (b) **tạm dừng bán/gia hạn** gói trả tiền, (c) alert cho operator. | MRRScout: "Added this week 0+", 19/19 site cũ 8–9 tháng, vẫn ghi "updated daily" và vẫn bán $9/$29 | `KIEN-TRUC-RADAR.md`; `PRD.md` §health |
| 6 | **[PLT]** | **Trang `/phuong-phap` công khai** (1 trang, không phải blog): định nghĩa từng nhãn bằng 1 câu, nguồn, cỡ mẫu, precision đo được lần cuối, ngày đo, và **errata/changelog** khi đổi định nghĩa. Link từ mọi badge. | MRRScout đổi định nghĩa "monetized" 3 lần trong 3 tuần mà không có chỗ nào ghi lại; 3,5% → 12,5% → 20% không giải thích | `BRAND-FOUNDATION.md` (trust artifacts); `PRD-NEN-TANG.md` |
| 7 | **[PLT]** | **Quy trình sửa/xoá 48h có SLA công bố** + form "site của tôi" ngay trên trang đối tượng; log correction công khai. | MRRScout chỉ có "contact us to update or remove" trong FAQ + email gmail; không SLA, không log; ca sai vẫn sống 8 tháng | `PRD-NEN-TANG.md` §compliance |
| 8 | **[RAD]** | **Khi trích ví dụ trong nội dung marketing: mặc định ẩn danh** ("một SaaS ngành security, domain đăng ký 3/2026"), chỉ nêu tên khi có **bằng chứng first-party đọc được + ngày**. | Blog MRRScout nêu tên `securitysense.tech`, `dreamscribe.ai`, `neevhealth.co`… kèm khẳng định "confirmed payment signals"; 2 ca tôi kiểm được đều không tái lập | `BRAND-FOUNDATION.md` §nội dung |
| 9 | **[PLT]** | **Không bán "uy tín" như một tính năng.** Free phải đủ để người dùng tự kiểm chứng một phán đoán; gói trả tiền bán **khối lượng + lịch sử + tự động hoá**, không bán "lý do". | Mô hình $9/$29 của MRRScout khoá đúng phần tạo niềm tin (breakdown), giữ phần dễ copy (danh sách) → giá trị cảm nhận thấp, dễ huỷ | `PRD.md` §pricing |
| 10 | **[PIP]** | **Đo "precision của tín hiệu" như một chỉ số sản phẩm**: mỗi tháng lấy ngẫu nhiên N phán đoán đã dùng, kiểm tay, công bố tỉ lệ đúng. Ghi vào dashboard nội bộ + 1 dòng trong digest. | MRRScout tuyên bố "highly reliable" mà không có mẫu kiểm định nào; đây là khoảng trống niềm tin rẻ nhất để RIGHTLY chiếm | `KIEN-TRUC-PIPELINE.md` §metrics; `YEU-CAU.md` |

### 7.3 Trả lời trực tiếp câu 6: RIGHTLY có nên công bố/ước lượng "doanh thu/ngân sách của người mua"?

**Không — không công bố, không ước lượng công khai, không gắn với tên công ty.** Ba lý do, theo thứ tự quan trọng:

1. **Không kiểm chứng được thì không được nói như sự thật.** MRRScout chọn proxy thay vì số — đúng hướng. Nhưng họ vẫn bị lỗi vì biến proxy thành **nhãn nhị phân không hạn dùng**. Nếu RIGHTLY ước lượng ngân sách bằng model rồi in "$50k/năm" cạnh tên một công ty, RIGHTLY ở thế xấu hơn MRRScout: con số cụ thể tạo kỳ vọng cụ thể, sai một lần là mất khách hàng và có thể bị khiếu nại.
2. **Giá trị nằm ở quyết định, không ở con số.** Người bán không cần biết ngân sách chính xác; họ cần biết **có nên nói, nói gì, rủi ro gì**. Rightly đã có `intent 0–3` với mốc "có ngân sách/deadline" (`PRD-LENS.md` §98) — đó là cách đúng: **bậc + bằng chứng + độ tin cậy**, không phải USD.
3. **Rủi ro pháp lý tập trung ở chỗ dễ tránh nhất.** Phát biểu sai về năng lực tài chính của một pháp nhân có tên là loại rủi ro không đổi lấy được gì (không tăng giá trị cho người dùng) nhưng có thể mất tiền. Disclaimer trong ToS — như MRRScout làm — **giảm nhẹ chứ không xoá**; và nó không cứu được uy tín khi bị bắt lỗi công khai. *(Các kết luận pháp lý cụ thể theo từng thị trường cần luật sư xác nhận — [CHƯA KIỂM CHỨNG].)*

**Nên làm thay thế:** suy luận ngân sách **chỉ dùng nội bộ để xếp hạng**, hiển thị cho người dùng dưới dạng *"có dấu hiệu ngân sách: đang tuyển 2 vị trí growth + có trang pricing doanh nghiệp"* kèm `confidence` và `expires_at`. Đúng, kiểm chứng được, và vẫn hữu ích hơn một con số bịa.

---

## 8. Chưa kiểm chứng

1. **Checkout Paddle có hoạt động** và có khách trả tiền thật hay không (nút là client component, cần JS + đăng nhập).
2. **Doanh thu/số thuê bao của MRRScout** — không công bố ở bất kỳ đâu; không có bằng chứng nào cho thấy có khách trả tiền. Mọi con số "traction" trong file này là dấu chân phân phối, không phải doanh thu.
3. **Cơ sở dữ liệu 32k có thật hay không** — phần lớn nằm sau đăng nhập; chỉ 40 URL `/site/...` lộ ra qua 4 category, `/discover` trống với khách vô danh.
4. **Đường ống có thực sự dừng** hay chỉ là danh sách công khai bị đóng băng/lọc (19/19 site cũ + "0+ tuần này" là bằng chứng mạnh nhưng chưa phải bằng chứng trực tiếp từ DB).
5. **Precision thật của nhãn "Monetized"** — phép đo của tôi là HTML tĩnh, không JS; "0/18" chỉ là tỉ lệ tái lập được bằng phương pháp đọc tĩnh, không phải kết luận tuyệt đối.
6. **Các site được nêu tên trong blog có thể đã đổi** giữa 3/2026 và 11/2026 (ví dụ `securitysense.tech` có thể từng có trang pricing). Điều này **không cứu** MRRScout: nhãn của họ đang được hiển thị như hiện trạng hôm nay, không kèm ngày.
7. **Product Hunt listing** (producthunt.com trả 403) và mọi hoạt động launch khác.
8. **Tuổi tài khoản X** và việc 2 follower là do mới lập hay do không hoạt động.
9. **Số liệu trong blog có phải do một pipeline thật sinh ra** hay được soạn thủ công — không có mẫu, không có phương pháp, chỉ có timestamp.
10. **Chủ sở hữu danh tính** — chỉ biết email `monkeydcarp007@gmail.com` và "solo-operated"; không có tên pháp nhân, không có địa chỉ, không có hoá đơn mẫu.

---

## 9. Nguồn

Tất cả truy cập **30/11/2026**.

**Trang chính thức của MRRScout**

1. https://mrrscout.com — định vị, NicheScore, "20+ sources", "32k+ products"
2. https://mrrscout.com/pricing — Free / $9 Scout / $29 Pro, Paddle là MoR
3. https://mrrscout.com/about — đối tượng (indie dev, solo founder, bootstrapper), trọng số NicheScore, "solo-built project"
4. https://mrrscout.com/discover — "No sites with domains registered in this period", `🔒 Sign in to filter`, 10 site/category
5. https://mrrscout.com/stats — 32.331+, "Added this week 0+", FAQ "traffic estimates are relative ranking signals", "monetization detection … highly reliable", "contact us to update or remove"
6. https://mrrscout.com/weekly — **"No editions yet."**
7. https://mrrscout.com/site/worldmonitor.app — mẫu trang chi tiết: NicheScore 68, badge `Monetized`/`Pricing page`/`Found 8mo ago`/`📡 github`, breakdown khoá sau Scout+
8. https://mrrscout.com/site/securitysense.tech — **ca sai**: nhãn `Monetized` + `Pricing page` cho một blog không có trang pricing
9. https://mrrscout.com/terms — §3 Paddle MoR, §4 giá + "Smart Alerts", §6 hoàn tiền 7 ngày, **§8 "analytical indicators, not verified facts"**
10. https://mrrscout.com/privacy — dữ liệu công khai, Buttondown, email liên hệ `monkeydcarp007@gmail.com`
11. https://mrrscout.com/contact — "currently a solo-operated project", mục "Missing or incorrect data"
12. https://mrrscout.com/blog/how-mrrscout-works (8/3/2026) — 3,5% có tín hiệu thanh toán; Education 18,9%; AI 6,8%; 22.381 site
13. https://mrrscout.com/blog/saas-niche-monetization-rates-2026 (23/3/2026) — Health 81,4%/43 site, Security 70%/40, Education 29%/252, AI 12,5%/7.676, E-commerce 8,1%; 22.849 site
14. https://mrrscout.com/blog/new-domain-monetization-rate-2026 (25/3/2026) — 20,0% cho domain 0–90 ngày; nêu tên `dreamscribe.ai`, `rimsafe.co`, `codearchaeology.ai`, `postq.co` là "monetized"
15. https://mrrscout.com/blog/micro-saas-acquisition-signals-2026 (13/3/2026) — AI Tools **31.475 site** (mâu thuẫn với tổng 24.000), Education 38,4%, 2,6% có cả pricing + payment; nêu tên `attentionworth.com`, `buyvsrent.org`, `apipick.com`
16. https://mrrscout.com/sitemap.xml · https://mrrscout.com/robots.txt · https://mrrscout.com/feed.xml — 51 URL, 29 bài blog, bài mới nhất 24/4/2026

**Nguồn thứ ba / kiểm chứng**

17. https://dev.to/api/users/by_username?url=mrrscout — tạo 20/1/2026, summary "40.000+ products"
18. https://dev.to/api/articles?username=mrrscout — 3 bài (15–26/3/2026), reactions 1/0/0, 0 comment
19. https://x.com/mrrscout — metadata công khai: followers **2**, following 177
20. http://web.archive.org/cdx/search/cdx?url=mrrscout.com — 1 snapshot `20260311090005`
21. HTTP status tự đo (30/11/2026) cho 18 domain trong category Security/Health/Education/Finance + `worldmonitor.app`, `securitysense.tech`, `dreamscribe.ai`, `postq.co`, `attentionworth.com`, `apipick.com`, `neevhealth.co`, `gymapp.cloud`, `rimsafe.co`, `codearchaeology.ai` — kiểm tra `/`, `/pricing`, `/plans`: tồn tại domain, gateway, link pricing, "Found N mo ago" của MRRScout

**Nội bộ RIGHTLY (đối chiếu, không sửa)**

22. `PRD-LENS.md` §19, §40, §63, §98, §204 — đầu ra "điểm + lý do + độ tin cậy + hạn dùng", `intent 0–3`
23. `PRD-PIPELINE.md` §20–21, §52, §75, §239–246, §446, §509 — hành động/outcome/vòng học, dòng "cần xem xét"
24. `research/2026-11-29-thi-truong/06-revenue-intelligence-va-vong-hoc.md` — kết luận #10 về câu định vị kiểm chứng được
