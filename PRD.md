# PRD — Radar nhu cầu (Demand Radar → Pipeline)

**Phiên bản:** 4.1 · **Ngày:** 29/11/2026 · **Trạng thái:** Draft để duyệt
**Thay thế:** PRD 3.2. Spec Giai đoạn 3 nay là hai tài liệu có hiệu lực: [`PRD-LENS.md`](PRD-LENS.md) (tầng 02, hiểu ai) và [`PRD-PIPELINE.md`](PRD-PIPELINE.md) (tầng 03, hành động). §16 liệt kê thay đổi so với 3.2.
**Tên sản phẩm:** **Radar** — tầng **01 — Market Intelligence** của RIGHTLY. Thương hiệu và kiến trúc tầng: [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md).

> **Đọc nhanh — 5 điều đổi so với 3.2**
> 1. **Thứ tự mới:** xây **Radar miễn phí** (feed tình báo thị trường) làm phễu trước; **Pipeline trả phí** (hàng đợi + NBA của 3.2) làm sau, bán cho tệp người đọc trung thành.
> 2. **Người dùng giai đoạn đầu** mở rộng thành người làm sản phẩm/dịch vụ B2B ở Việt Nam: founder, PM, agency, công ty tư vấn AI, SaaS.
> 3. **Khác biệt:** Radar có cả **tín hiệu cầu** (nỗi đau doanh nghiệp Việt đang nhắc nhiều lên) lẫn **tín hiệu cung** (sản phẩm, đối thủ, ai đang đầu tư), cộng **"Thị trường của tôi"** (watchlist + digest).
> 4. **North Star giai đoạn 1–2:** số người đọc quay lại mỗi tuần có watchlist. North Star cũ (hội thoại thật từ NBA) dành cho giai đoạn 3.
> 5. **Ưu tiên tốc độ:** các cổng pháp lý và rào chắn tầng Xám của 3.2 **không chặn** giai đoạn 1–2; chuyển thành danh sách "xem lại trước khi bán" (§13.1).

---

## 0. RIGHTLY — khung thương hiệu

PRD này mô tả **Radar**, sản phẩm thuộc tầng **01 — Market Intelligence** của **RIGHTLY** (AI-Powered Revenue Intelligence & Activation Platform).

Tên, tagline, vision, mission, triết lý 5 pillar và kiến trúc 3 tầng là [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md) — **đã chốt**. PRD **không** định nghĩa lại thương hiệu. Khi cần ngôn ngữ thương hiệu cho app, website hay deck: trích từ brand foundation, không viết mới.

---

## 1. Tóm tắt sản phẩm

> **Radar (miễn phí, đọc mỗi ngày):** thị trường của bạn đang cần gì, ai đang làm gì.
> **→ Pipeline (trả phí, sau):** ai đang có nhu cầu đó ngay lúc này, nên nói gì với họ.

Hai vế dùng **chung một kho dữ liệu**: hội thoại trong nhóm Facebook, YouTube, diễn đàn; sản phẩm mới; tin tuyển dụng, gói thầu, gọi vốn; tin ra mắt của các ông lớn.
- Radar cho thấy **xu hướng** ở dạng tổng hợp và câu trích ẩn danh.
- Pipeline cho thấy **từng người cụ thể** và hành động tiếp theo.

| Giai đoạn | Sản phẩm | Người dùng nhận gì | Doanh thu |
|---|---|---|---|
| **1. Radar cung** | Feed: Sản phẩm mới · Ai đang đầu tư · Sự kiện thị trường | Biết thị trường đang có gì, mỗi ngày 5 phút | Không |
| **2. Radar cầu** | + Nỗi đau đang lên · Thị trường của tôi · Giả thuyết · danh sách chờ Pipeline | Biết thị trường của **mình** đang cần gì; kiểm chứng ý tưởng | Không — đo ý định trả tiền |
| **3. Lens + Pipeline** | Lens: hiểu **ai** và **vì sao** (`PRD-LENS.md`) · Pipeline: hàng đợi + NBA + soạn lời + outcome (`PRD-PIPELINE.md`) | Biết ai đang cần, vì sao đáng nói chuyện, nói gì, và đo hiệu quả | Có |

---

## 2. Vấn đề và người dùng

### 2.1. Vấn đề

Người bán B2B và B2C có nhu cầu thật cần bán tới người đang cần, nhưng gặp ba nút thắt:

1. **Không biết ai đang cần, ở đâu, lúc nào.** Nhu cầu thật nằm sâu trong bình luận và các nhánh trả lời, không nằm ở tiêu đề bài. Tìm theo từ khoá chỉ vớt được bài của vendor, tin tức và bot.
2. **Tìm được rồi vẫn không quyết được.** Người dùng mở hồ sơ khách tiềm năng rồi thoát ra, vì thiếu một quyết định tự tin: nên nói hay không, nói gì, có bị coi là spam không.
3. **Không biết cái gì hiệu quả.** Gần như không ai đo được kiểu người nào, kiểu mở lời nào thật sự ra khách.

**Radar giải trước một tầng sâu hơn của vấn đề 1:** trước cả câu "ai đang cần", người làm sản phẩm còn chưa biết **thị trường đang cần gì, nỗi đau nào đang tăng, đối thủ đang làm gì**. Pipeline (giai đoạn 3) giải tiếp vấn đề 1 ở mức từng người, và vấn đề 2, 3.

### 2.2. Người đọc (giai đoạn 1–2)

**Người làm sản phẩm/dịch vụ B2B ở Việt Nam:**

| Persona | Họ cần gì từ Radar | Lý do quay lại |
|---|---|---|
| **Founder / chủ công ty nhỏ** | Thị trường đang cần gì; ý tưởng có đáng làm không | Digest sáng; kiểm chứng giả thuyết |
| **PM / người làm sản phẩm** | Đối thủ ra gì; khách than gì; tính năng nào đang hot | Watchlist đối thủ; nỗi đau trong ngách |
| **Agency / công ty tư vấn AI** | Doanh nghiệp nào đang đầu tư AI; nỗi đau nào để làm nội dung, bán dịch vụ | Làn "Ai đang đầu tư"; nỗi đau đang lên |
| **Growth ở SaaS B2B** | Khách đang than gì về mình và đối thủ; kênh nào đang nóng | Watchlist đối thủ; cảnh báo |

### 2.3. Khách trả tiền (giai đoạn 3)

Giữ ICP của `PRD-PIPELINE.md`: **người bán hàng mua-cân-nhắc**, beachhead là **công ty tư vấn/triển khai AI–automation** và **SaaS B2B muốn tăng trưởng đa kênh**. Tệp người đọc Radar là nơi tìm ra họ: người bấm "Xem N người đang hỏi" (RAD-042) là khách tiềm năng của Pipeline.

### 2.4. Thị trường và góc nhìn

- **Việt Nam, tiếng Việt.**
- Nguồn **toàn cầu + Việt Nam**, nhưng mọi thẻ được **diễn giải theo góc Việt Nam**: thẻ nào cũng có dòng "Hợp với thị trường Việt Nam?" (cách Disrupt Radar làm với thị trường Nga).
- **Phạm vi chủ đề:** làn cung và sự kiện bao quát **"AI & công nghệ cho doanh nghiệp"**; làn cầu bắt đầu **sâu một ngách** (AI/automation cho doanh nghiệp), mỗi tháng thêm một ngách.

---

## 3. Định vị và khác biệt

### 3.1. Định vị

> **"Thị trường Việt đang cần gì — và ai đang cần, ngay hôm nay."**
> Radar đọc **cầu** chứ không chỉ **cung**, và luôn nối được sang hành động.

### 3.2. So với các lựa chọn hiện có

| | Disrupt Radar (Nga) | Newsletter công nghệ / Product Hunt | Công cụ theo dõi nhóm FB ($19–49) | **Radar nhu cầu** |
|---|---|---|---|---|
| Tín hiệu cung (sản phẩm, gọi vốn, tuyển dụng) | ✅ | ✅ | ❌ | ✅ |
| **Tín hiệu cầu** (nỗi đau đang lên) | ❌ | ❌ | ⚠️ từ khoá thô, không tổng hợp | ✅ |
| Góc nhìn Việt Nam, tiếng Việt | ❌ | ❌ | ❌ | ✅ |
| Watchlist + digest | ❌ | ⚠️ email chung | ⚠️ cảnh báo từ khoá | ✅ |
| SEO, chia sẻ từng thẻ | ❌ | ✅ | ❌ | ✅ |
| Giả thuyết có nguồn | ✅ | ❌ | ❌ | ✅ + dữ liệu cầu nội bộ |
| Nối sang "ai đang cần" + hành động | ❌ | ❌ | ⚠️ thông báo, không quyết định | ✅ (giai đoạn 3) |

Chi tiết về Disrupt Radar: [`research/2026-11-29-disrupt-radar.md`](research/2026-11-29-disrupt-radar.md), [`research/2026-11-29-disrupt-radar-evidence.md`](research/2026-11-29-disrupt-radar-evidence.md), [`PHAN-TICH-DOI-THU-DISRUPT-RADAR.md`](PHAN-TICH-DOI-THU-DISRUPT-RADAR.md).

**Chiến lược với Disrupt Radar:** chấp nhận **copy phần họ làm tốt** (mô hình dữ liệu, thẻ, guest-first, báo cáo giả thuyết) và **thắng ở chỗ họ yếu**: tín hiệu cầu, góc Việt Nam, watchlist/digest, SEO/chia sẻ, và cầu nối sang hành động.

---

## 4. Nguyên tắc sản phẩm (Radar)

1. **Hiểu trong 5 giây.** Mỗi thẻ đúng 2 dòng: **"Là gì"** + **"Nỗi đau"** (khuôn "*X phải … thay vì …*"), kèm huy hiệu bằng chứng nhìn thấy ngay.
2. **Mạnh trước, mới sau.** Mặc định sắp xếp "Nổi bật" (điểm × độ mới), không phải "Mới nhất".
3. **Trung thực về dữ liệu.** Thiếu dữ liệu thì ghi "chưa đủ dữ liệu", không bịa điểm. Mọi con số ước tính đều gắn nhãn "ước tính".
4. **Thị trường của tôi, không phải thị trường chung.** Watchlist là trung tâm của thói quen.
5. **Mỗi thẻ có một hành động:** theo dõi · đào sâu · chia sẻ · *xem ai đang hỏi*. Thẻ chỉ để đọc là chưa xong.
6. **Đến với người dùng, không bắt họ đến.** Digest qua Zalo/email; chỉ gửi khi có biến động thật.
7. **Tầng miễn phí = tổng hợp; tầng trả phí = từng người.** Radar hiện xu hướng và câu trích ẩn danh; danh tính người cụ thể chỉ có ở Pipeline.
8. **Ra mắt sớm, lặp nhanh.** Phát hành từng phần khi chạy được; chuyển giai đoạn theo cổng chỉ số (§12), không theo thời hạn.
9. **LLM gán nhãn và viết tóm tắt, code tính điểm.** Đổi model không đổi thang điểm.

---

## 5. Mục tiêu và chỉ số

### 5.1. North Star

| Giai đoạn | North Star |
|---|---|
| **1** | **Số người đọc quay lại hằng tuần** (WAU: có ≥ 1 phiên đọc ≥ 3 thẻ hoặc mở digest trong tuần) |
| **2** | **WAU có watchlist** (người đọc quay lại hằng tuần **và** đang theo dõi ≥ 3 mục) |
| **3** | Số cuộc hội thoại thật được mở từ NBA đã chấp nhận, mỗi tuần, mỗi workspace (`PRD-PIPELINE.md` §5.1) |

### 5.2. Chỉ số theo dõi

| Nhóm | Chỉ số | Định nghĩa | Mục tiêu GĐ1 | Mục tiêu GĐ2 |
|---|---|---|---|---|
| **Kéo** | Người đăng ký digest | Email/Zalo đã xác nhận | 500 | 2.000 |
| | Lượt vào từ tìm kiếm | Phiên đến từ Google vào trang thẻ/chủ đề | Tăng theo tuần | ≥ 30% tổng phiên |
| | Hệ số chia sẻ | Người mới có lượt vào đầu tiên từ link chia sẻ trong tuần / WAU | ≥ 0,1 | ≥ 0,2 |
| **Giữ** | Giữ chân tuần 4 | % người của cohort (tuần đọc đầu tiên) còn là WAU ở tuần thứ 4 | ≥ 25% | ≥ 35% |
| | Tỷ lệ mở digest | Digest được mở / digest đã gửi | ≥ 40% | ≥ 45% |
| | Độ sâu phiên | Trung vị số thẻ "đã đọc" (≥ 1,5 giây trên màn hình) mỗi phiên | ≥ 5 | ≥ 7 |
| **Kích hoạt** | Tạo watchlist | % người đã đăng ký có ≥ 3 mục theo dõi | — | ≥ 40% |
| | Đào sâu | % người đọc hoạt động bấm "Đào sâu" / "Hỏi" / tạo giả thuyết trong tuần | ≥ 10% | ≥ 20% |
| **Ý định trả tiền** | Bấm "Xem N người đang hỏi" | Số người khác nhau bấm / số người khác nhau đã thấy thẻ cầu, trong tuần | — | ≥ 10% |
| | Danh sách chờ Pipeline | Người để lại thông tin để dùng Pipeline | — | ≥ 200 |
| | Danh sách chờ đủ chuẩn | Người trong danh sách chờ đạt chuẩn ICP + nỗi đau + mức gấp (RAD-044) | — | ≥ 30 |
| | Design partner | Người đủ chuẩn đồng ý dùng thử Pipeline bán thủ công | — | 10–15 |
| **Chất lượng** | Thẻ có điểm | % thẻ hiển thị có điểm (không "chưa đủ dữ liệu") | ≥ 60% | ≥ 75% |
| | Phản hồi thẻ | % thẻ được bấm "Không thú vị" | Theo dõi | < 15% |
| **Vận hành** | Tín hiệu mới mỗi ngày | Occurrence mới sau lọc | ≥ 20 | ≥ 40 (gồm ≥ 5 chủ đề cầu/tuần) |

**Đơn vị đo:** "đã hiển thị" = thẻ lần đầu có ≥ 50% diện tích trong màn hình trong phiên; "đã đọc" = thẻ giữ ≥ 50% trong màn hình liên tục ≥ 1,5 giây (học từ Disrupt Radar). Tỷ lệ tính theo **người khác nhau**, theo tuần (thứ Hai–Chủ nhật, giờ VN). Mọi chỉ số lấy từ nhật ký sự kiện (RAD-046); tử số, mẫu số và cửa sổ của từng chỉ số ở [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) §13.

---

## 6. Luồng người dùng

**1. Lần đầu (không cần tài khoản).** Vào thẳng feed "Nổi bật", đọc ngay. Sau 3 thẻ, gợi ý nhẹ: *"Chọn ngách bạn quan tâm để Radar ưu tiên"* (chọn 1–3 ngách và vài đối thủ). Hồ sơ khách lưu 30 ngày.

**2. Đăng ký đúng lúc sắp mất.** Khi người dùng lưu thẻ, tạo watchlist hoặc bật digest: *"Đăng nhập bằng Zalo/Google để giữ watchlist và nhận tin mỗi sáng. Hồ sơ khách sẽ mất sau 30 ngày."* Lịch sử khách được chuyển sang tài khoản.

**3. Mỗi sáng: digest.** Zalo hoặc email, tối đa 5 dòng, **chỉ gửi khi có biến động thật** trong thị trường của tôi:
*"Đối thủ X vừa giảm giá · Nỗi đau 'tự động hoá chứng từ' tăng 3,1× · 2 công ty logistics tuyển AI engineer"*. Bấm vào thì mở đúng thẻ.

**4. Đọc feed.** Các làn ở §7.C, mặc định "Nổi bật". Có "N mới từ lần trước", "Ẩn đã đọc", bộ lọc theo làn, ngách, nguồn.

**5. Đào sâu.** Từ bất kỳ thẻ nào:
- **Hỏi** (với tin/sự kiện): 5 câu gợi ý: *Vì sao quan trọng · Ai hưởng lợi · Tiếp theo là gì · Rủi ro · Phân tích từng ý*.
- **Đào sâu** (với sản phẩm/nỗi đau): tạo báo cáo giả thuyết một trang (§7.E).

**6. Thị trường của tôi.** Tab riêng tổng hợp mọi thứ về watchlist: đối thủ, ngách, từ khoá; dòng thời gian thay đổi.

**7. Chia sẻ.** Mỗi thẻ có trang riêng và ảnh chia sẻ riêng; nút "Chia sẻ" lên Zalo, Facebook, LinkedIn, hoặc sao chép link.

**8. Cầu nối sang Pipeline (từ GĐ2).** Trên thẻ nỗi đau: **"Xem N người đang hỏi"** → *"Tính năng đang mở dần. Để lại thông tin, bạn sẽ là người dùng đầu tiên."* → danh sách chờ: bắt buộc 2 câu (bạn bán gì, cho ai), thêm một màn tuỳ chọn ≤ 30 giây (công ty, vai trò, đang tìm khách bằng cách nào, khó nhất là gì, mức gấp).

---

## 7. Yêu cầu chức năng

**Ưu tiên theo giai đoạn:** `GĐ1` · `GĐ2` · `GĐ3` · `Sau`

> **Trạng thái do máy sinh — không sửa tay trong PRD.** Cột "Trạng thái" và danh sách ID lấy từ sổ [`YEU-CAU.md`](YEU-CAU.md). Sửa sổ, rồi chạy `node scripts/docs-sync.mjs`.
> Từ vựng trạng thái: `chưa có` · `một phần` · `đã có` · `đã kiểm` · `hoãn` · `bỏ`.
> **ID bất biến, không tái sử dụng.** Cấp mới: nối vào **cuối dải** `RAD-001`…, kể cả khi yêu cầu cũ đã `bỏ`.

### A. Nguồn và thu thập

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-001 | **Sản phẩm mới:** Product Hunt, GitHub trending/Trendshift, Hacker News (Show HN); tin startup Việt Nam (RSS các trang công nghệ/startup VN) | GĐ1 | đã có |
| RAD-002 | **Ai đang đầu tư:** tin tuyển dụng (TopCV, ITviec, VietnamWorks — vị trí AI/data/chuyển đổi số), gói thầu (muasamcong), tin gọi vốn (RSS/tin tức) | GĐ1 (tuyển dụng, gọi vốn) · GĐ2 (thầu) | chưa có |
| RAD-003 | **Sự kiện thị trường:** blog/changelog/trang tin của OpenAI, Anthropic, Google, Microsoft, Meta + FPT, Viettel, VNG, MoMo, Zalo… (RSS/crawl trang công khai) | GĐ1 | chưa có |
| RAD-004 | **Tín hiệu cầu:** bình luận và bài trong nhóm Facebook công khai (provider), bình luận YouTube, Voz/Tinhte — theo ngách | GĐ2 | một phần |
| RAD-005 | **Đo lực kéo bổ sung:** sao GitHub 7/30 ngày, upvote, thứ hạng trending; lượt truy cập web chỉ dùng khi đã chọn được nguồn đo | GĐ1 | chưa có |
| RAD-006 | Mỗi tín hiệu giữ `source_id`, `origin`, link gốc, ngày sự kiện | GĐ1 | một phần |
| RAD-007 | Thêm nguồn = thêm một adapter, không sửa lõi; dùng một provider (Apify) cho nguồn nhiều bước | GĐ1 | một phần |

### B. Mô hình dữ liệu và thẻ

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-008 | **Thực thể ≠ lần xuất hiện:** một sản phẩm/công ty/chủ đề là một *thực thể*; mỗi lần nó có tín hiệu mới là một *occurrence* gắn ngày. Feed hiển thị occurrence, **gộp khi hiển thị** (không lặp cùng thực thể liền nhau); có dấu "Có diễn biến mới" khi thực thể cập nhật sau lần người dùng xem | GĐ1 | chưa có |
| RAD-009 | **Thẻ 2 dòng:** "Là gì" (1–2 câu) + dòng thứ hai theo làn: **"Nỗi đau"** (1 câu, khuôn "X phải … thay vì …") cho sản phẩm và chủ đề; **"Hệ quả"** (1 câu) cho sự kiện và tin đầu tư. Nguồn không cho thấy nỗi đau rõ thì bỏ dòng, không viết cho có. Tiếng Việt, kèm tên, logo, làn, ngày | GĐ1 | chưa có |
| RAD-010 | **Huy hiệu bằng chứng** ngay dưới tên: `+520★/7 ngày`, `#8 trending hôm nay`, `Tuyển 3 vị trí AI`, `Gọi vốn Series A`, `↑3,1× tuần này · 47 người`; chỉ hiện huy hiệu tính được từ dữ liệu đã lưu | GĐ1 | chưa có |
| RAD-011 | **Dòng "Hợp với thị trường VN?"**: Có / Có thể / Chưa rõ + 1 câu lý do; ẩn nếu chưa đánh giá | GĐ1 | chưa có |
| RAD-012 | **`coverage`:** `provisional` / `partial` / `complete`, hiển thị nhãn; thiếu dữ liệu thì "chưa đủ dữ liệu" | GĐ1 | chưa có |
| RAD-013 | **Chi tiết thẻ:** panel bên (desktop) / sheet (mobile): mô tả, thị trường & gọi vốn, tuyển dụng, nhắc đến trên mạng, nguồn | GĐ1 | chưa có |
| RAD-014 | **Không hiển thị trường AI nào chưa chạy được** cho đa số thẻ (bài học `assistantPotential` của Disrupt Radar) | GĐ1 | chưa có |

### C. Feed và các làn

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-015 | **Làn Sản phẩm mới** | GĐ1 | chưa có |
| RAD-016 | **Làn Ai đang đầu tư** (tuyển dụng, gọi vốn, thầu) | GĐ1 | chưa có |
| RAD-017 | **Làn Sự kiện thị trường**, nhóm theo ngày, tóm tắt 2 đoạn (*điều gì xảy ra* + *hệ quả cụ thể*); mỗi tin có trang riêng | GĐ1 | chưa có |
| RAD-018 | **Làn Nỗi đau đang lên** (§9) | GĐ2 | chưa có |
| RAD-019 | **Sắp xếp:** "Nổi bật" (mặc định) · "Mới nhất"; **bộ lọc:** làn, ngách, nguồn, đối tượng (doanh nghiệp/người tiêu dùng/developer), "chỉ tín hiệu mạnh" | GĐ1 | chưa có |
| RAD-020 | "N mới từ lần trước" (pill, không tự chèn làm nhảy trang); "Ẩn đã đọc"; tính "đã đọc" khi thẻ trong màn hình ≥ 1,5 giây | GĐ1 | chưa có |
| RAD-021 | Phản hồi 1 chạm trên thẻ: **Lưu** · **Thú vị** · **Không thú vị** | GĐ1 | chưa có |
| RAD-022 | Mobile-first: bottom nav, mở thẻ bằng sheet; tải lần đầu < 2 giây trên 4G Việt Nam | GĐ1 | chưa có |

### D. Thị trường của tôi và digest

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-023 | **Watchlist:** theo dõi thực thể (đối thủ, sản phẩm, công ty), ngách, từ khoá; gợi ý từ lịch sử đọc | GĐ1 (thực thể, ngách) · GĐ2 (từ khoá, chủ đề cầu) | chưa có |
| RAD-024 | **Tab "Thị trường của tôi":** dòng thời gian thay đổi của mọi mục đang theo dõi | GĐ2 | chưa có |
| RAD-025 | **Digest email** hằng ngày/hằng tuần, tối đa 5 dòng, chỉ gửi tới email đã xác nhận và chỉ khi có thay đổi thật (không độn tin chung cho đủ dòng); tần suất do người dùng chọn | GĐ1 | chưa có |
| RAD-026 | **Digest Zalo** (Zalo OA) | GĐ2 | chưa có |
| RAD-027 | **Cảnh báo tức thì** cho sự kiện mạnh của đối thủ trong watchlist (đổi giá, ra tính năng lớn, bị than phiền tăng đột biến) | GĐ2 | chưa có |

### E. Giả thuyết và Hỏi

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-028 | **Hỏi về tin/sự kiện:** drawer với 5 câu gợi ý + ô hỏi tự do; trả lời có dẫn nguồn | GĐ1 | chưa có |
| RAD-029 | **Báo cáo giả thuyết một trang:** nhập một câu → báo cáo gồm *Kết luận chính · Là gì · Nỗi đau · Lập luận ủng hộ / phản bác · Thị trường (TAM/SAM/SOM Việt Nam, gắn nhãn "ước tính") · Đối thủ (kèm "đối thủ/đối tác trong nước") · Verdict 3 mức (Tiềm năng cao / Cần theo dõi / Thấp) + yếu tố + kịch bản · Nguồn · Giới hạn* | GĐ2 | chưa có |
| RAD-030 | Báo cáo dùng **dữ liệu cầu nội bộ** (số người nhắc, câu trích ẩn danh, xu hướng) bên cạnh tìm kiếm web — thứ Disrupt Radar không có | GĐ2 | chưa có |
| RAD-031 | Hiển thị tiến trình theo bước có tên, ghi rõ "tiến trình ước lệ"; báo cáo có nút **Đồng ý / Không đồng ý** + lý do, chia sẻ, xuất file | GĐ2 | chưa có |
| RAD-032 | **Giới hạn miễn phí:** ví dụ 3 báo cáo/tháng cho tài khoản, 1 cho khách | GĐ2 | chưa có |

### F. Tăng trưởng

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-033 | **Mỗi thẻ, mỗi chủ đề cầu, mỗi thực thể có trang riêng** (URL đọc được, SSR), có trong sitemap | GĐ1 | chưa có |
| RAD-034 | **Ảnh chia sẻ (OG) riêng** cho từng thẻ/chủ đề, sinh tự động | GĐ1 | chưa có |
| RAD-035 | **Trang tổng hợp có thể chia sẻ:** "Top 5 nỗi đau SME Việt về AI tuần này", "10 sản phẩm AI đang lên tháng 11" | GĐ2 | chưa có |
| RAD-036 | Nút chia sẻ Zalo/Facebook/LinkedIn; link chia sẻ gắn mã người giới thiệu để đo hệ số chia sẻ | GĐ1 | chưa có |
| RAD-037 | Báo cáo giả thuyết mẫu và chế độ chụp màn hình cho marketing | GĐ2 | chưa có |

### G. Tài khoản và onboarding

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-038 | **Dùng ngay không cần tài khoản**; hồ sơ khách 30 ngày | GĐ1 | chưa có |
| RAD-039 | **Đăng nhập Google** (GĐ1), **Zalo** (GĐ2), magic link email; chuyển lịch sử khách sang tài khoản | GĐ1 / GĐ2 | chưa có |
| RAD-040 | Mời đăng nhập **đúng lúc sắp mất**: khi lưu, theo dõi, bật digest, hoặc hồ sơ khách sắp hết hạn | GĐ1 | chưa có |
| RAD-041 | Chọn ngách + đối thủ trong ≤ 30 giây sau 3 thẻ đầu (bỏ qua được) | GĐ1 | chưa có |

### H. Cầu nối sang Pipeline

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-042 | Nút **"Xem N người đang hỏi"** trên thẻ nỗi đau → danh sách chờ. N = số tài khoản khác nhau (đếm theo từng nền tảng) đang tìm giải pháp, hỏi giá hoặc so sánh trong 14 ngày; người chỉ than phiền không tính | GĐ2 | chưa có |
| RAD-043 | Danh sách chờ hỏi bắt buộc 2 câu (bán gì, cho ai) và tuỳ chọn: công ty, vai trò, đang tìm khách bằng cách nào, khó nhất là gì, mức gấp; lưu ngách và chủ đề đang xem làm ngữ cảnh | GĐ2 | chưa có |
| RAD-044 | **Chấm đủ chuẩn** mỗi người trong danh sách chờ theo *hợp ICP × nỗi đau × mức gấp*, cộng hành vi (bấm RAD-042, watchlist, giả thuyết). Người đủ chuẩn điểm cao nhất được mời làm **10–15 design partner** chạy Pipeline bán thủ công trước khi xây GĐ3; đo phễu danh sách chờ → đủ chuẩn → design partner → trả phí | GĐ2 | chưa có |
| RAD-045 | **Pipeline:** hàng đợi quyết định, NBA, soạn lời, outcome, pipeline nhẹ — **theo spec `PRD-PIPELINE.md` §6–§8** | GĐ3 | chưa có |

### I. Đo lường và vận hành

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-046 | **Nhật ký sự kiện:** hiển thị, đã đọc (≥ 1,5 giây), mở chi tiết, phản hồi, theo dõi, chia sẻ, mở digest, hỏi, giả thuyết, bấm RAD-042 | GĐ1 | chưa có |
| RAD-047 | Dashboard nội bộ: các chỉ số §5.2, tín hiệu mới/ngày theo nguồn, chi phí theo nguồn | GĐ1 | chưa có |
| RAD-048 | Đo độ trễ giao diện cho hành động > 250 ms | GĐ1 | chưa có |
| RAD-049 | Bật/tắt từng nguồn bằng cấu hình | GĐ1 | chưa có |

---

## 8. Chấm điểm

**Nguyên tắc:** LLM gán nhãn (độ liên quan, hợp VN, loại sự kiện), code tính điểm. Đầu vào của điểm được lưu cùng thẻ; **thiếu đầu vào bắt buộc của làn thì không có điểm** ("chưa đủ dữ liệu"). Hiển thị **điểm + coverage + huy hiệu**, không chỉ một con số. Đầu vào bắt buộc từng làn: [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) §5.3.

### 8.1. Điểm theo làn (0–100)

| Làn | Thành phần | Trọng số khởi đầu |
|---|---|---|
| **Sản phẩm mới** | Lực kéo (trung bình phân vị trong làn, 30 ngày gần nhất, của các chỉ số có được: tăng sao 7 ngày, upvote, thứ hạng trending) | 50% |
| | Độ liên quan "AI & công nghệ cho doanh nghiệp" (nhãn LLM 0–3) | 25% |
| | Hợp với Việt Nam (Có = 1 · Có thể = 0,5; **Chưa rõ thì bỏ thành phần này và chia lại trọng số**, không quy đổi thành số) | 25% |
| **Ai đang đầu tư** | Độ mạnh sự kiện: tuyển nhiều vị trí liên quan / thầu đúng ngách / gọi vốn lớn (0–3) | 60% |
| | Độ liên quan ngách (0–3) | 40% |
| **Sự kiện thị trường** | Tầm ảnh hưởng: ông lớn + thay đổi giá/tính năng lõi (0–3) | 60% |
| | Liên quan đến doanh nghiệp Việt (0–3) | 40% |
| **Nỗi đau đang lên** | Xem §9.2 | — |

### 8.2. "Nổi bật" (sắp xếp mặc định)

```
nổi_bật = điểm × suy_giảm_theo_tuổi(ngày sự kiện) × (1 + 0,3 nếu thuộc watchlist) × (0,5 nếu đã đọc)
suy_giảm: ≤ 1 ngày ×1,0 · ≤ 3 ngày ×0,85 · ≤ 7 ngày ×0,6 · cũ hơn ×0,3
```

Thẻ không có điểm vẫn hiện ở "Mới nhất", nhưng không lên "Nổi bật" trừ khi thuộc watchlist.

---

## 9. Làn "Nỗi đau đang lên" — cơ chế

Đây là **khác biệt chính** của sản phẩm.

### 9.1. Từ bình luận đến chủ đề

1. Thu bình luận/bài theo ngách (RAD-004).
2. LLM gán nhãn từng bình luận: *người thật?* · *đang nói về vấn đề/nhu cầu?* · *loại nhu cầu* (đang tìm giải pháp / than phiền công cụ hiện tại / hỏi giá / so sánh).
3. Gom thành **chủ đề nỗi đau** bằng embedding + LLM đặt tên ngắn theo khuôn "*[ai] cần [gì]*", ví dụ "SME logistics cần tự động hoá chứng từ".
4. Mỗi chủ đề là một **thực thể**; mỗi tuần có số liệu mới là một **occurrence** (RAD-008).

### 9.2. Điểm chủ đề

| Thành phần | Cách tính |
|---|---|
| **Tăng trưởng** | Số người khác nhau nhắc tuần này / trung bình 4 tuần trước (tối thiểu mẫu số 1); khi chủ đề bị tách/gộp, số liệu 8 tuần được tính lại |
| **Quy mô** | Số người khác nhau nhắc trong 7 ngày (ngưỡng hiển thị ≥ 5) |
| **Độ cụ thể** | % bình luận ở mức "đang tìm giải pháp / hỏi giá" |
| **Độ lan** | Số cộng đồng/nhóm khác nhau có nhắc |

Huy hiệu ví dụ: `↑3,1× tuần này · 47 người · 6 nhóm · 40% đang tìm giải pháp`.

### 9.3. Thẻ chủ đề hiển thị gì

- Tên chủ đề + "Nỗi đau" theo khuôn chuẩn.
- 3–5 **câu trích ẩn danh** (không tên, không link tới người viết).
- Biểu đồ nhỏ 8 tuần.
- Đối thủ/sản phẩm hay được nhắc trong chủ đề.
- Nút: **Theo dõi** · **Đào sâu** (giả thuyết) · **Xem N người đang hỏi** (RAD-042).

---

## 10. Nguồn dữ liệu (giai đoạn 1–2)

| Làn | Nguồn | Cách lấy | GĐ |
|---|---|---|---|
| Sản phẩm mới | Product Hunt, GitHub trending/Trendshift, Hacker News, tin startup VN | API/RSS/crawl trang công khai | 1 |
| Ai đang đầu tư | TopCV, ITviec, VietnamWorks, tin gọi vốn | Provider/crawl trang công khai, RSS | 1 |
| | muasamcong | Dữ liệu công bố | 2 |
| Sự kiện | Blog/changelog/trang tin của ông lớn quốc tế và Việt Nam | RSS/crawl | 1 |
| Nỗi đau | Nhóm Facebook công khai, YouTube, Voz/Tinhte | Provider (Apify), YouTube API, crawl | 2 |

Kiến trúc thu thập (adapter, provider sau adapter, dedupe, chi phí theo nguồn) dùng lại [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md) §5. Phần riêng của Radar (occurrence, chủ đề, watchlist, digest, trang SEO) nằm ở [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md).

---

## 11. Kiếm tiền (sau)

| Giai đoạn | Mô hình |
|---|---|
| 1–2 | **Miễn phí hoàn toàn.** Chỉ giới hạn số báo cáo giả thuyết (RAD-032) để kiểm soát chi phí |
| 3 | **Pipeline** theo gói của `PRD-PIPELINE.md` §9 (giả thuyết: Solo $79 · Growth $199 · Team $399, kèm giá VND) |
| Sau | Có thể thêm **Radar Pro**: không giới hạn giả thuyết, watchlist lớn, xuất dữ liệu, báo cáo theo ngành |

Người đầu tiên được mời vào Pipeline là người có điểm ý định trả tiền cao nhất (RAD-044).

---

## 12. Giai đoạn phát hành

Chuyển giai đoạn khi qua cổng; **không đặt thời hạn** cho giai đoạn. Thứ tự xây theo phụ thuộc kỹ thuật ở [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) §16.

| Giai đoạn | Nội dung | Cổng ra |
|---|---|---|
| **1. Radar cung** | RAD-001–RAD-003, RAD-005–RAD-007 · RAD-008–RAD-014 · RAD-015–RAD-017, RAD-019–RAD-022 · RAD-023 (thực thể, ngách), RAD-025 · RAD-028 · RAD-033, RAD-034, RAD-036 · RAD-038–RAD-041 (Google) · RAD-046–RAD-049 | **Mở GĐ2:** 500 người đăng ký digest đã xác nhận · mở digest ≥ 40% · thẻ có điểm ≥ 60% · ≥ 20 occurrence mới/ngày · độ sâu phiên ≥ 5 |
| **2. Radar cầu** | RAD-002 (thầu), RAD-004 · RAD-018 · RAD-023 (từ khoá, chủ đề), RAD-024, RAD-026, RAD-027 · RAD-029–RAD-032 · RAD-035, RAD-037 · RAD-039 (Zalo) · RAD-042–RAD-044 | **Mở GĐ3:** giữ chân tuần 4 ≥ 25% (cohort đầu tiên đủ 4 tuần) · ≥ 40% người đăng ký có watchlist · ≥ 10% bấm "Xem người đang hỏi" · danh sách chờ ≥ 200, trong đó ≥ 30 đủ chuẩn · 10–15 design partner đã chạy Pipeline bán thủ công |
| **3. Lens + Pipeline** | RAD-045 = spec `PRD-LENS.md` (hiểu ai) + `PRD-PIPELINE.md` (hàng đợi, NBA, soạn lời, outcome, pipeline), bán cho design partner và danh sách chờ đủ chuẩn | Người trả tiền đầu tiên từ danh sách chờ; sau đó dùng cổng của `PRD-PIPELINE.md` §10 |

Giữ chân tuần 4 được đo liên tục từ GĐ1, nhưng chỉ là cổng trước GĐ3: cổng mở GĐ2 đo chất lượng feed, kích hoạt và digest, những thứ có số ngay.

---

## 13. Câu hỏi mở và ghi chú

### 13.1. Xem lại trước khi bán gói trả phí (không chặn GĐ1–2)

Theo quyết định ưu tiên tốc độ, các mục sau của `PRD-PIPELINE.md` **tạm không áp dụng** cho Radar, nhưng phải xem lại trước Giai đoạn 3:

| Mục `PRD-PIPELINE.md` | Nội dung | Vì sao phải xem lại |
|---|---|---|
| PLT-025, §10.3 | Go/no-go pháp lý, sổ đăng ký pháp lý từng nguồn | Pipeline hiển thị từng người cụ thể |
| §10.1 | Ba tầng dữ liệu Xanh/Xám/Đỏ, kill switch, phụ thuộc nguồn xám | Bán gói trả phí phụ thuộc nguồn dễ bị cắt |
| PLT-020, PLT-021, LEN-007 | Thời hạn lưu, xoá theo yêu cầu, che PII | Luật bảo vệ dữ liệu cá nhân |
| §7.L | Thu phạm vi 57 P0 | Pipeline vẫn là phạm vi lớn |

### 13.2. Câu hỏi mở

| # | Câu hỏi | Khi nào chốt |
|---|---|---|
| Q1 | Tên sản phẩm và tên miền | Trước GĐ1 |
| Q2 | Ngách cầu thứ hai sau AI/automation | Trong GĐ2 |
| Q3 | Digest mặc định hằng ngày hay hằng tuần | Khi A/B trong GĐ1 đủ mẫu |
| Q4 | ~~Kiến trúc phần Radar~~ — **đã có:** [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) 1.1 (29/11/2026); còn 8 quyết định mở ở §17 của tài liệu đó | Xong |
| Q5 | Pipeline có cần ICP rộng hơn (theo tệp người đọc và danh sách chờ đủ chuẩn thực tế) không | Trước GĐ3 |

---

## 14. Ngoài phạm vi giai đoạn 1–2

- Hiển thị danh tính từng người có nhu cầu (chỉ có ở Pipeline).
- Soạn lời, gửi tin, CRM, outcome (Pipeline).
- Gói trả phí.
- Đội nhóm, phân quyền.
- Ứng dụng di động gốc (dùng PWA).
- Thị trường ngoài Việt Nam.

---

## 15. Ba câu kiểm tra mỗi khi thêm tính năng (giai đoạn 1–2)

1. Nó có làm người đọc **quay lại tuần sau** không? *(không → hoãn)*
2. Nó có tạo **tín hiệu ý định** dùng được cho Pipeline (watchlist, đào sâu, bấm "Xem người đang hỏi") không? *(không → ưu tiên thấp)*
3. Nó có giúp **qua cổng của giai đoạn hiện tại** (§12) không? *(không → dời sang giai đoạn sau)*

---

## 16. Thay đổi so với PRD 3.2

| Mục | 3.2 | 4.0 | Lý do |
|---|---|---|---|
| Sản phẩm ra mắt đầu | Pipeline (hàng đợi + NBA) | **Radar miễn phí**; Pipeline là GĐ3 | Cần tệp người đọc trung thành trước khi bán |
| Người dùng đầu | Người bán, công ty tư vấn AI, SaaS | Người làm sản phẩm/dịch vụ B2B ở VN (rộng hơn) | Phễu lớn hơn; ICP trả phí giữ nguyên |
| North Star | Hội thoại thật từ NBA | WAU (GĐ1) → WAU có watchlist (GĐ2) → giữ North Star cũ (GĐ3) | Đo thói quen trước, đo hiệu quả bán hàng sau |
| Tín hiệu | Cầu (hội thoại) + sự kiện kích hoạt | **Cung + cầu + sự kiện thị trường** | Feed cần đủ nội dung mỗi ngày |
| Đơn vị trung tâm | Quyết định | Thẻ tín hiệu (GĐ1–2) → quyết định (GĐ3) | Radar là nơi đọc, nhưng mỗi thẻ có một hành động |
| Validator | P2 | **Giả thuyết là tính năng GĐ2**, kèm dữ liệu cầu nội bộ | Động cơ "đào sâu" và mồi kéo người dùng |
| Tăng trưởng | Không có | SEO, OG, chia sẻ, digest Zalo/email | Kênh kéo người dùng chính |
| Pháp lý, tầng Xám, 57 P0 | Chặn từ Cổng 0 | Ghi chú "xem lại trước khi bán" (§13.1) | Ưu tiên tốc độ |
| Mô hình dữ liệu | Signal → Party → Decision… | Thêm **occurrence** và **chủ đề nỗi đau** (học từ Disrupt Radar) | Chống lặp, đo xu hướng |
| Doanh thu | Từ beta | Từ GĐ3 | Phễu trước |
| Thời hạn giai đoạn | Mỗi cổng có thời lượng | **Không đặt thời hạn**, chuyển giai đoạn theo cổng | Chỉ đạo 29/11/2026 |

### 16.1. Sửa ở 4.1 (29/11/2026) — theo review opencode ([`reviews/2026-11-29-opencode-review-prd4-kientruc-radar.md`](reviews/2026-11-29-opencode-review-prd4-kientruc-radar.md))

| Phát hiện | Sửa |
|---|---|
| Cổng GĐ1 cần giữ chân tuần 4, không đo kịp | Cổng mở GĐ2 đo chất lượng feed, kích hoạt, digest; giữ chân tuần 4 chuyển sang cổng mở GĐ3 (§12) |
| "Hợp VN: chưa rõ" bị quy thành số | Bỏ thành phần, chia lại trọng số; thiếu đầu vào bắt buộc thì không có điểm (§8) |
| Khuôn "Nỗi đau" ép cho mọi thẻ | Dòng thứ hai theo làn: Nỗi đau (sản phẩm, chủ đề) / Hệ quả (sự kiện, đầu tư); không có thì bỏ (RAD-009) |
| N người đang hỏi đếm sai nghĩa | Đếm theo tài khoản từng nền tảng, chỉ người tìm giải pháp/hỏi giá/so sánh (RAD-042) |
| Đơn vị chỉ số không thống nhất | Tỷ lệ theo người khác nhau, theo tuần; định nghĩa "đã hiển thị"; độ sâu phiên dùng trung vị (§5.2) |
| Digest có thể độn tin, gửi email chưa xác nhận | Chỉ gửi email đã xác nhận, không độn tin chung (RAD-025) |
| Phễu đo tò mò, không đo ý định mua | Danh sách chờ hỏi thêm công ty/vai trò/nỗi đau/mức gấp; chấm đủ chuẩn; 10–15 design partner trước GĐ3 (RAD-043, RAD-044, §5.2, §12) |
| Lượt truy cập web chưa có nguồn | Chỉ dùng khi đã chọn được nguồn đo (RAD-005) |
| Phạm vi GĐ1 so với 2–3 tuần | **Bỏ** cùng toàn bộ thời hạn giai đoạn (nguyên tắc 8, §12, §15) |

Các sửa về dữ liệu, feed, chống trùng, gộp tài khoản, chủ đề nằm ở [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) §18.

---

## Phụ lục — Tài liệu tham chiếu

| Tài liệu | Dùng cho |
|---|---|
| [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md) | Thương hiệu RIGHTLY — nguồn duy nhất |
| [`PRD-PIPELINE.md`](PRD-PIPELINE.md) | **Spec Pipeline (GĐ3)**: §5 chỉ số, §6 luồng, §7 yêu cầu, §8 chấm điểm, §9 NBA, §10 nguồn & tầng dữ liệu, §11 giá, Phụ lục A đối thủ & truy cập nền tảng |
| [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) | Kiến trúc Radar (1.1), Giai đoạn 1–2 |
| [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md) | Kiến trúc nền tảng: xương sống, thu thập dùng chung, enrichment, chi phí, triển khai |
| [`KIEN-TRUC-PIPELINE.md`](KIEN-TRUC-PIPELINE.md) | Kiến trúc Pipeline (GĐ3): phán đoán, NBA, vòng học |
| [`research/2026-11-29-disrupt-radar.md`](research/2026-11-29-disrupt-radar.md) · [`evidence`](research/2026-11-29-disrupt-radar-evidence.md) | Nghiên cứu sâu Disrupt Radar: mô hình dữ liệu, UX, one-pager, điểm yếu |
| [`PHAN-TICH-DOI-THU-DISRUPT-RADAR.md`](PHAN-TICH-DOI-THU-DISRUPT-RADAR.md) | Kết quả chạy thử báo cáo giả thuyết; nhóm đối thủ theo dõi nhóm FB |
| [`NGHIEN-CUU-OSS-VA-DU-LIEU.md`](NGHIEN-CUU-OSS-VA-DU-LIEU.md) | Nguồn dữ liệu, OSS (viết trước 3.0) |
