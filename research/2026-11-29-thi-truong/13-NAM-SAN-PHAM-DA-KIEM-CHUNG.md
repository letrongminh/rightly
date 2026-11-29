# Năm sản phẩm đã kiểm chứng — FalcoScan, AIIStack, OpenPitch, MRRScout, StartupRadar

**Ngày:** 29–30/11/2026 · **Trạng thái:** bằng chứng, không quy chuẩn · **Không sửa tài liệu chuẩn tắc**
**Bối cảnh:** trước đó 5 tên này chỉ là "theo mô tả", web search không dùng được. Lần này đọc trực tiếp trang chính thức bằng `web_fetch`/`curl` (search vẫn lỗi 402).
**Nguồn chi tiết:** [`08-falcoscan`](08-falcoscan.md) · [`09-aiistack`](09-aiistack.md) · [`10-openpitch`](10-openpitch.md) · [`11-mrrscout`](11-mrrscout.md) · [`12-startupradar`](12-startupradar.md)

> **Đính chính quan trọng:** hai trong năm tiền đề ban đầu **sai**. `MRRScout` không đo MRR của ai; `OpenPitch` đã chết từ 2024 và domain nay là site cờ bạc Thái. Đây là lý do phải research lại chứ không được phân tích theo tên.

---

## 1. Năm sản phẩm trong một bảng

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

---

## 2. Ba đính chính

1. **StartupRadar không phải "agent tự trị", mà là recommender rất tốt khoác nhãn agent.** Footer Wayback 23/10/2025 đã có đúng 7 mục `New Dealflow · Anti-Dealflow · Top · Trending · Just Launched · First Look · Second Chance` — khớp từng chữ với 7 endpoint live. Changelog v2.0.0 tự ghi: *"homepage overhaul with 'Autonomous Agents' positioning across 11 sections"*. OpenAPI công khai cho thấy máy thật là **learning-to-rank + bandit**: `RecommendationMode` có `active-learning`, `contrarian`, `early`, `revisit`; `EntrySort` có `rating-decayed` với half-life 6 tháng. **Giá không công khai suốt 3,5 năm và không nêu tên một khách nào.**
2. **MRRScout không đo MRR.** Không có trường MRR/ARR nào. Cái họ có là **proxy phát hiện hạ tầng thanh toán** (Stripe/Paddle/LemonSqueezy/Gumroad + trang giá). Họ **từ chối** self-reported MRR — kỷ luật tốt. Nhưng nhãn không tái lập được: gọi 18 site gắn `Monetized` → **18/18 không có cổng thanh toán trong HTML**, ca sai rõ ràng `securitysense.tech` (blog an ninh mạng, `/pricing` 404).
3. **OpenPitch đã chết** — bản thật cuối 21/05/2024, đến 19/08/2024 domain đã là site cờ bạc Thái, không thông báo, không redirect. Và nó **không phải** startup database như giả thuyết ban đầu: đó là công cụ cộng tác trong **quan hệ đã có** (bank qua Plaid), investor trả theo số công ty được kết nối, founder miễn phí.

---

## 3. Bốn kết luận thay đổi cách đánh giá

### 3.1. Trần giá của "biết" đã được đo: **$49**
FalcoScan có score, rank, verdict, lịch sử thị trường, AI Graveyard — định vị cao nhất trong nhóm — và bán Pro ở **$49/tháng**, Team $249 (5 ghế). AIIStack đặt **$129/$499** nhưng **chưa bật thanh toán**, nên đó là neo định vị, không phải neo doanh thu. MRRScout **$9/$29**.

⇒ "Biết" có trần khoảng **$49–129**, và mức cao hơn chỉ tồn tại trong đầu người bán. Định giá RIGHTLY phải theo **việc làm được + đo được**, không theo độ phủ dữ liệu.

### 3.2. `confidence` + hạn dùng: vẫn 0/5, kể cả sản phẩm tốt nhất
StartupRadar có recommendation rất tinh (mode, explanation, rating decay) nhưng **0 trường confidence, không model card, không precision**; tuyên bố "91% pre-funding" không có phương pháp. FalcoScan có "Limitations, honestly" nhưng định tính, và `confidence` chỉ xuất hiện như **ngưỡng nội bộ** cho enrichment địa lý.

⇒ Đây vẫn là khoảng trống rẻ nhất, và **ai định nghĩa công khai trước sẽ thành chuẩn được trích dẫn**.

### 3.3. Điểm số giả đang là chuẩn ngành — và nó kiểm được bằng máy
AIIStack: 15 hạng, **14 khoảng cách bằng nhau tuyệt đối** (5,71/5,72), khớp `15+(15−hạng)×40/7`. FalcoScan: cột `DECISION` lặp y hệt "BUILD AROUND" 16 lần.

Ba phép kiểm đưa được vào tài liệu, không cần review bằng mắt:
- **A.** Phải tồn tại cặp cùng điểm và cặp khác khoảng cách — nếu mọi khoảng cách bằng nhau → là thứ hạng khoác áo điểm.
- **B.** Thêm/bớt 1 đối tượng khỏi cohort không được làm điểm đối tượng khác đổi quá ±X.
- **C.** Mỗi điểm phải trả lời được "tăng 10 điểm nghĩa là gì ngoài đời".

### 3.4. Có một thứ RIGHTLY đang bỏ trống mà cả 5 đều có ít nhất một phần: **nhãn huấn luyện từ người dùng**
StartupRadar học từ **rating 1–5★** của chính người dùng, không cần CRM, không cần khách trả tiền. Đây là câu trả lời trực tiếp cho bài toán cold-start: **nhãn ưu tiên (preference) lấy được từ người dùng miễn phí; nhãn kết quả (outcome) chỉ lấy được từ người dùng trả tiền.** RIGHTLY hiện chỉ có 3 hệ số cứng trong `PRD.md` §8.2 (`×1,3 watchlist`, `×0,5 đã đọc`) — tức **không học gì**, dù Radar có người dùng hằng ngày.

---

## 4. Mười hai bài học, gắn tầng và gắn việc

### Radar

**R1 — Zero-query feed + rating làm nhãn.** Đảo ngược quyền điều khiển: người dùng khai *thesis* một lần, hệ thống liên tục đẩy ứng viên, người dùng chấm 1–5★, model học. Không cần "agent".
→ Thêm bảng `radar` (thesis lưu, `recommendation_count`, "lần cuối có người chấm"), `rating` 1–5 gắn `profile_id`, `rank_reason` mỗi dòng phục vụ. Ba mode chống bong bóng lọc làm được ngay trên dữ liệu hiện có: `contrarian` (10% slot ngoài ngách), `first-look` (`distinct_authors` thấp nhưng `growth` cao), `second-chance` (entity đã ẩn có occurrence mới ≥1,5×).

**R2 — Điểm phải là phép đo.** Ba phép kiểm A/B/C ở §3.3 thành nghiệm thu `[LEN]` + `[RAD]`.

**R3 — Đơn vị độ phủ: `facts/entity` + độ tươi, không phải "số mục".** AIIStack có 27 công ty nhưng nhiều hồ sơ 0 fact; MRRScout 40k site nhưng 19/19 mẫu "Found 8–9mo ago". Kèm **cảnh báo nguồn chết tự động** — AIIStack để Hacker News chết 8 tuần mà trang vẫn như sống.

**R4 — Xuất bản `/danh-sach/<thesis>` như tài sản SEO.** StartupRadar có 10 trang list công khai, mỗi trang một thesis + số liệu thật, phần sâu chặn sau đăng ký. Chi phí biên ≈ 0, mỗi trang là landing đúng intent. RIGHTLY làm được từ `topic_week` + `occurrence` — khớp `RAD-035`.

**R5 — "Không bán vị trí xếp hạng" phải là hiến chương bằng văn bản.** FalcoScan tách affiliate khỏi score; AIIStack **bỏ hẳn** mô hình listing khi chuyển sang intelligence. Nhận tiền listing là mất quyền nói "methodology".

### Lens

**L1 — `confidence` + `expires_at` in cạnh `score`, không giấu.** Kèm trang `/phuong-phap` định nghĩa confidence bằng công thức.

**L2 — `last_verified_at` bắt buộc, và phần "vì sao" phải mở miễn phí.** MRRScout có định nghĩa "monetized" đúng nhưng **không có ngày kiểm lại** → một nhãn sai sống 8 tháng. Và họ khoá breakdown sau $9 — đúng lỗi niềm tin.

**L3 — Ngưỡng `n ≥ 20` trước khi công bố điểm.** Công thức heat của FalcoScan (`100 × exp(-days/14)`) sẽ cho điểm rác trên mẫu Việt Nam nhỏ.

**L4 — Proxy phải là bậc + bằng chứng + confidence, không phải con số.** `budget_signal` tuyệt đối không in "$X/tháng" cạnh tên công ty. Và đừng đặt tên sản phẩm bằng chỉ số mình không đo — MRRScout hứa MRR, giao proxy.

### Pipeline

**P1 — Trần giá của "biết" là $49.** Bán *việc làm được*: xem → biết nói với ai/nói gì → đo được kết quả.

**P2 — Không hứa vòng học trước khi có.** FalcoScan hứa báo cáo "which predictions held" từ 06/10, đến 30/11 vẫn "Coming soon". OpenPitch có vòng học nhưng **sai tầng**: học nhãn giao dịch, không học phán đoán, vì không có nơi ghi "lời khuyên này có giúp được không".

**P3 — "Không tự gửi" đã được xác nhận từ bên ngoài.** StartupRadar bán cho **quỹ đầu tư** — người sẵn sàng trả cho tự động hoá — vẫn dừng ở CRM/Slack, không có endpoint email/sequence nào trong 58 endpoint. Dùng làm tiền lệ.
→ Và hệ quả ngược: **đừng hứa "dữ liệu một chiều / không dùng dữ liệu của bạn để huấn luyện"**. StartupRadar hứa (2023) rồi phải phá (v2.4.0 pull CRM + học từ rating). Ta chưa hứa — ghi thành luật để không ai hứa sau này. Lời hứa chỉ nên là **hành vi**: không gửi, không tìm email/SĐT, không tự ghi outcome.

### Nền tảng

**N1 — First-party 🟢 đủ nuôi sản phẩm nhiều năm.** OpenPitch sống bằng dữ liệu opt-in, không crawl, không mua, với $100K seed. ⇒ `PLT-025` chỉ được chặn 🟠, **không được chặn GĐ1**. Củng cố "Xám là cầu nối, không phải nền móng".

**N2 — Moat là kiểm chứng + ngày tháng + snapshot đóng băng.** FalcoScan in `last_updated` từng tool và đưa nó vào công thức; snapshot đóng băng để trích dẫn không trôi.

---

## 5. Điều này đổi gì trong chiến lược toàn sản phẩm

| Kết luận cũ | Sửa thành |
|---|---|
| "Phía buyer là khoảng trống" | **Phía buyer có người trả tiền thật, nhưng là bán enterprise/quote ẩn giá** (StartupRadar cho VC, giá không công khai 3,5 năm, 0 khách nêu tên) → **không** phải cơ hội self-serve bây giờ; xác nhận thứ tự seller-pays trước |
| "Hai chiều cần buyer công bố nhu cầu" | **OpenPitch chứng minh làm ngược lại mới chạy:** bên yếu thế công bố (founder đăng *asks*), bên mạnh thế tiêu thụ trong im lặng, quyền tiết lộ **theo từng quan hệ và thu hồi được** |
| "Cold-start: chưa có outcome thì không học được" | **Có nhãn khác để học trước: rating.** Nhãn ưu tiên lấy từ người dùng miễn phí; nhãn outcome lấy từ người trả tiền. (StartupRadar) |
| "Lớp tín hiệu không có moat" | Vẫn đúng — nhưng StartupRadar tự dựng **20M org / 150M domain / 1B similarity pair** trong ~3 năm bằng repo riêng, nên **tự dựng dữ liệu là khả thi**, chỉ cần chọn đúng độ rộng |
| Đe doạ "platform hút lớp tín hiệu" | Thêm đe doạ mới: **lạm phát định vị** — đổi nhãn "agent tự trị" gần như miễn phí và hiệu quả. Đối phó bằng bằng chứng, không bằng nhãn |

---

## 6. Chưa kiểm chứng

1. Không có số người dùng/doanh thu của cả 5. Tất cả là giá niêm yết hoặc tuyên bố.
2. StartupRadar: "91% pre-funding" không phương pháp; không rõ có khách trả tiền; giao diện sau login chưa xem.
3. OpenPitch: kết luận dựa trên marketing + FAQ + Wayback, **không** dựa trên app thật (SPA không lưu được); lý do chết chỉ suy luận.
4. FalcoScan: giá năm của Pro (~$490) là suy luận; cơ chế ingest 8.995 bản ghi chưa rõ; cột `DECISION` bản trả phí có thể khác bản đọc được.
5. AIIStack: quy mô thật nhỏ, nhưng chưa rõ có nguồn nào khác ngoài GitHub release; ToS ghi "billing disabled" có thể đã cũ.
6. MRRScout: chưa rõ còn hoạt động không (`/stats` "Added this week 0+").
