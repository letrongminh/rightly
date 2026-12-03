# PRD 01 — Radar (tầng 01, GĐ1–2)

**Phiên bản:** 4.6 · **Ngày:** 03/12/2026 · **Trạng thái:** ✅ Có hiệu lực
**Vị trí:** phần chi tiết của [`../PRD.md`](../PRD.md) — định nghĩa sản phẩm, hợp đồng giữa các tầng, brand.
**Sổ trạng thái:** [`../ROADMAP.md`](../ROADMAP.md) §4 · **Giai đoạn và cổng:** [`../ROADMAP.md`](../ROADMAP.md) §2 · **Kiến trúc:** [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md).
**Lịch sử:** 4.1 → 4.2 (30/11/2026) chỉ đổi bố cục — tách brand, giai đoạn, sổ trạng thái ra khỏi PRD. 4.2 → 4.3 (30/11/2026) theo review CPO: RAD-025 thêm mục "Nỗi đau tuần này", chỉ số digest đo tỷ lệ bấm (§5.2), sửa §13. 4.3 → 4.4 (30/11/2026): thêm nhóm J (RAD-050–RAD-056: khuôn thẻ có bằng chứng, vòng đời tín hiệu, độ tin cậy bằng chứng, Hugging Face, Google Trends kiểm chứng, doanh nghiệp nhận trang, bộ mẫu chấm chất lượng), §8.3, ba dòng nguồn ở §10. Không đổi ID và mục cũ. 4.4 → 4.5 (01/12/2026): mô tả điều hướng 4 tab, chế độ dữ liệu thật, sheet 4 khối, Nỗi đau dựng từ một lần chụp Reddit (RAD-057), sáu nguồn chạy thử một lần ở §10. Không đổi ID cũ. 4.5 → 4.6 (03/12/2026): thị trường toàn cầu — §2.2, §2.4, §3.2 (cả bảng so sánh), §8.1, §14, RAD-011, RAD-056 bỏ chỗ chỉ Việt Nam; dòng thẻ thành "Hợp với thị trường của bạn?"; Q6a, Q6b đã chốt. Không đổi ID.

> **Đọc nhanh — 5 điều đổi so với 3.2**
> 1. **Thứ tự mới:** xây **Radar miễn phí** (feed tình báo thị trường) làm phễu trước; **Pipeline trả phí** (hàng đợi + NBA của 3.2) làm sau, bán cho tệp người đọc trung thành.
> 2. **Người dùng giai đoạn đầu** mở rộng thành người làm sản phẩm/dịch vụ B2B ở Việt Nam: founder, PM, agency, công ty tư vấn AI, SaaS.
> 3. **Khác biệt:** Radar có cả **tín hiệu cầu** (nỗi đau doanh nghiệp Việt đang nhắc nhiều lên) lẫn **tín hiệu cung** (sản phẩm, đối thủ, ai đang đầu tư), cộng **"Thị trường của tôi"** (watchlist + digest).
> 4. **North Star giai đoạn 1–2:** số người đọc quay lại mỗi tuần có watchlist. North Star cũ (hội thoại thật từ NBA) dành cho giai đoạn 3.
> 5. **Ưu tiên tốc độ:** các cổng pháp lý và rào chắn tầng Xám của 3.2 **không chặn** giai đoạn 1–2; chuyển thành danh sách "xem lại trước khi bán" (§13.1).

---

## 0. Vị trí trong dòng sản phẩm

Radar là **tầng 01 — Market Intelligence** của RIGHTLY: miễn phí, chạy ở GĐ1–2, làm phễu cho tầng trả phí.

Định nghĩa sản phẩm, hợp đồng bàn giao giữa các tầng và brand: [`../PRD.md`](../PRD.md) §1–§3. Brand gốc (khoá): [`00-brand.md`](00-brand.md).

Radar **không** định nghĩa lại thương hiệu, **không** giữ bản sao giai đoạn hay sổ trạng thái — hai thứ đó ở [`../ROADMAP.md`](../ROADMAP.md).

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
| **3. Lens + Pipeline** | Lens: hiểu **ai** và **vì sao** (`02-lens.md`) · Pipeline: hàng đợi + NBA + soạn lời + outcome (`03-pipeline.md`) | Biết ai đang cần, vì sao đáng nói chuyện, nói gì, và đo hiệu quả | Có |

---

## 2. Vấn đề và người dùng

### 2.1. Vấn đề

Người bán B2B và B2C có nhu cầu thật cần bán tới người đang cần, nhưng gặp ba nút thắt:

1. **Không biết ai đang cần, ở đâu, lúc nào.** Nhu cầu thật nằm sâu trong bình luận và các nhánh trả lời, không nằm ở tiêu đề bài. Tìm theo từ khoá chỉ vớt được bài của vendor, tin tức và bot.
2. **Tìm được rồi vẫn không quyết được.** Người dùng mở hồ sơ khách tiềm năng rồi thoát ra, vì thiếu một quyết định tự tin: nên nói hay không, nói gì, có bị coi là spam không.
3. **Không biết cái gì hiệu quả.** Gần như không ai đo được kiểu người nào, kiểu mở lời nào thật sự ra khách.

**Radar giải trước một tầng sâu hơn của vấn đề 1:** trước cả câu "ai đang cần", người làm sản phẩm còn chưa biết **thị trường đang cần gì, nỗi đau nào đang tăng, đối thủ đang làm gì**. Pipeline (giai đoạn 3) giải tiếp vấn đề 1 ở mức từng người, và vấn đề 2, 3.

### 2.2. Người đọc (giai đoạn 1–2)

**Người làm sản phẩm/dịch vụ B2B, bắt đầu từ Việt Nam** (thị trường toàn cầu, §2.4):

| Persona | Họ cần gì từ Radar | Lý do quay lại |
|---|---|---|
| **Founder / chủ công ty nhỏ** | Thị trường đang cần gì; ý tưởng có đáng làm không | Digest sáng; kiểm chứng giả thuyết |
| **PM / người làm sản phẩm** | Đối thủ ra gì; khách than gì; tính năng nào đang hot | Watchlist đối thủ; nỗi đau trong ngách |
| **Agency / công ty tư vấn AI** | Doanh nghiệp nào đang đầu tư AI; nỗi đau nào để làm nội dung, bán dịch vụ | Làn "Ai đang đầu tư"; nỗi đau đang lên |
| **Growth ở SaaS B2B** | Khách đang than gì về mình và đối thủ; kênh nào đang nóng | Watchlist đối thủ; cảnh báo |

### 2.3. Khách trả tiền (giai đoạn 3)

Giữ ICP của `03-pipeline.md`: **người bán hàng mua-cân-nhắc**, beachhead là **công ty tư vấn/triển khai AI–automation** và **SaaS B2B muốn tăng trưởng đa kênh**. Tệp người đọc Radar là nơi tìm ra họ: người bấm "Xem N người đang hỏi" (RAD-042) là khách tiềm năng của Pipeline.

### 2.4. Thị trường và góc nhìn

- **Người dùng ở mọi thị trường** (CPO, 03/12/2026; [`05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md) §1). **Việt Nam là thị trường đầu tiên**: nơi RIGHTLY có nguồn riêng dày nhất, không phải giới hạn. Giao diện tiếng Việt; **ngôn ngữ giao diện thứ hai là tiếng Anh** (CPO, 03/12/2026, D12), chưa xếp lịch. Ngày, tiền, số và câu chữ không gắn cứng Việt Nam.
- Nguồn **toàn cầu + nguồn riêng từng thị trường**; mọi thẻ được **diễn giải theo thị trường của người đọc**: thẻ nào cũng có dòng "Hợp với thị trường của bạn?", thị trường lấy từ hồ sơ. Chưa khai thị trường thì **không hiện dòng này** và hỏi một lần; không mặc định Việt Nam (persona RIGHTLY ở chế độ dữ liệu thật khai Việt Nam). Ý tưởng lấy từ cách Disrupt Radar làm với thị trường Nga.
- **Phạm vi chủ đề:** làn cung và sự kiện bao quát **"AI & công nghệ cho doanh nghiệp"**; làn cầu bắt đầu **sâu một ngách** (AI/automation cho doanh nghiệp), mỗi tháng thêm một ngách.

---

## 3. Định vị và khác biệt

### 3.1. Định vị

> **"Thị trường Việt đang cần gì — và ai đang cần, ngay hôm nay."**
> Radar đọc **cầu** chứ không chỉ **cung**, và luôn nối được sang hành động.

### 3.2. So với các lựa chọn hiện có

| | Disrupt Radar (Nga) | Newsletter công nghệ / Product Hunt | Công cụ theo dõi nhóm FB ($19–49) | **RIGHTLY Radar** |
|---|---|---|---|---|
| Tín hiệu cung (sản phẩm, gọi vốn, tuyển dụng) | ✅ | ✅ | ❌ | ✅ |
| **Tín hiệu cầu** (nỗi đau đang lên) | ❌ | ❌ | ⚠️ từ khoá thô, không tổng hợp | ✅ |
| Góc nhìn theo thị trường người đọc, bắt đầu từ Việt Nam (tiếng Việt) | ❌ | ❌ | ❌ | ✅ |
| Watchlist + digest | ❌ | ⚠️ email chung | ⚠️ cảnh báo từ khoá | ✅ |
| SEO, chia sẻ từng thẻ | ❌ | ✅ | ❌ | ✅ |
| Giả thuyết có nguồn | ✅ | ❌ | ❌ | ✅ + dữ liệu cầu nội bộ |
| Nối sang "ai đang cần" + hành động | ❌ | ❌ | ⚠️ thông báo, không quyết định | ✅ (giai đoạn 3) |

Chi tiết về Disrupt Radar: [`../research/R06-disrupt-radar.md`](../research/R06-disrupt-radar.md).

**Chiến lược với Disrupt Radar:** chấp nhận **copy phần họ làm tốt** (mô hình dữ liệu, thẻ, guest-first, báo cáo giả thuyết) và **thắng ở chỗ họ yếu**: tín hiệu cầu, góc nhìn theo thị trường của người đọc (bắt đầu từ Việt Nam), watchlist/digest, SEO/chia sẻ, và cầu nối sang hành động.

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

### 4.1. Chế độ dữ liệu thật (01/12/2026)

Prototype mặc định chạy **dữ liệu thật**; chế độ dữ liệu minh hoạ đổi được ở nút **Prototype › Dữ liệu** (lưu trong localStorage `rightly-data-mode=real`).

- Persona là chính RIGHTLY: bán cho công ty tư vấn AI/automation và đội bán, growth của SaaS B2B ở Việt Nam.
- Mỗi tin có **link tới nguồn** (thông báo mời thầu dẫn trang tra cứu kèm mã IB) và **ngày**; không bịa dữ kiện. Tính năng cần nguồn chưa có thì ẩn kèm ghi chú thật, không giả lập.
- Băng đầu trang ghi **"Dữ liệu thật chụp ngày 30/11/2026"**, rồi phần tự sinh gộp theo ngày chạy: số mục và tên các nguồn chạy thử (hiện là "30 tin, chủ đề từ 5 nguồn chạy thử ngày 1/12/2026 (X, Báo Đấu thầu, VietnamWorks, Reddit, Thư viện quảng cáo Meta)", tức 27 tin và 3 chủ đề; nguồn không lên feed như G2 không được đếm), rồi **"không tự cập nhật. 'Hôm nay', 'còn N ngày' tính theo ngày chụp"**. Feed có tổng 47 tin. Mỗi tin mang theo `origin`, `source_tier`, `license_note` của bản ghi gốc. Câu trích gốc tối đa 300 ký tự.

---

## 5. Mục tiêu và chỉ số

### 5.1. North Star

> **Quyết định CPO (30/11/2026): bỏ North Star khỏi hệ thống.** North Star là thứ CPO tự kiểm chứng, không phải chỉ số sản phẩm hiển thị hay tối ưu theo. Các bảng dưới chỉ giữ làm định nghĩa đo khi CPO cần tra cứu; sản phẩm không hiện số North Star cho người dùng. Xem [`prd/05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md).

| Giai đoạn | North Star |
|---|---|
| **1** | **Số người đọc quay lại hằng tuần** (WAU: có ≥ 1 phiên đọc ≥ 3 thẻ hoặc mở digest trong tuần) |
| **2** | **WAU có watchlist** (người đọc quay lại hằng tuần **và** đang theo dõi ≥ 3 mục) |
| **3** | Số cuộc hội thoại thật được mở từ NBA đã chấp nhận, mỗi tuần, mỗi workspace (`03-pipeline.md` §5.1) |

### 5.2. Chỉ số theo dõi

| Nhóm | Chỉ số | Định nghĩa | Mục tiêu GĐ1 | Mục tiêu GĐ2 |
|---|---|---|---|---|
| **Kéo** | Người đăng ký digest | Email/Zalo đã xác nhận | 500 | 2.000 |
| | Lượt vào từ tìm kiếm | Phiên đến từ Google vào trang thẻ/chủ đề | Tăng theo tuần | ≥ 30% tổng phiên |
| | Hệ số chia sẻ | Người mới có lượt vào đầu tiên từ link chia sẻ trong tuần / WAU | ≥ 0,1 | ≥ 0,2 |
| **Giữ** | Giữ chân tuần 4 | % người của cohort (tuần đọc đầu tiên) còn là WAU ở tuần thứ 4 | ≥ 25% | ≥ 35% |
| | Tỷ lệ bấm digest | Digest có ≥ 1 lượt bấm link / digest đã gửi (**dùng cho cổng**) | ≥ 10% | ≥ 15% |
| | Tỷ lệ mở digest | Digest được mở / digest đã gửi — chỉ theo dõi, vì Apple Mail Privacy Protection đếm khống lượt mở | Theo dõi | Theo dõi |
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

**Đơn vị đo:** "đã hiển thị" = thẻ lần đầu có ≥ 50% diện tích trong màn hình trong phiên; "đã đọc" = thẻ giữ ≥ 50% trong màn hình liên tục ≥ 1,5 giây (học từ Disrupt Radar). Tỷ lệ tính theo **người khác nhau**, theo tuần (thứ Hai–Chủ nhật, giờ VN). Mọi chỉ số lấy từ nhật ký sự kiện (RAD-046); tử số, mẫu số và cửa sổ của từng chỉ số ở [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md) §13.

---

## 6. Luồng người dùng

### 6.0. Điều hướng và thẻ hiện tại (01/12/2026)

- Bốn tab: **Hôm nay · Hỏi RIGHTLY (`#search`) · Cơ hội (`#viec`) · Theo dõi (`#watch`)**. Công cụ mô phỏng gom sau một nút **Prototype**; trang quản trị là `#qt`.
- Tab "Khám phá" cũ và tab "Việc / Việc của tôi" không còn trong giao diện (01/12/2026).
- **Hôm nay** có 4 làn (Sản phẩm mới · Ai đang đầu tư · Sự kiện thị trường · Nỗi đau đang lên), khối **"Liên quan tới bạn"** với nhãn *Đối thủ · Khách tiềm năng · Chi phí của bạn · Bạn theo dõi · Than phiền · Thị trường · Nền tảng bạn dùng*, và dải **"N cơ hội mới cho bạn"** dẫn sang Cơ hội.
- **Sheet tin** có 4 khối: **Chuyện gì · Liên quan tới bạn · Nên làm gì · Bằng chứng**; điểm số gập trong "Cách RIGHTLY chọn tin này". Khối "Chuyện gì" hiện **câu trích gốc** (tweet gốc, thông báo gốc, mô tả công việc gốc, đánh giá gốc, quảng cáo gốc) kèm link tới nguồn. Thông báo mời thầu không có link riêng từng tin nên link ghi "Mở trang tra cứu, gõ mã IB…" và thẻ dẫn mã IB.

**1. Lần đầu (không cần tài khoản).** Vào thẳng feed "Nổi bật", đọc ngay. Sau 3 thẻ, gợi ý nhẹ: *"Chọn ngách bạn quan tâm để Radar ưu tiên"* (chọn 1–3 ngách và vài đối thủ). Hồ sơ khách lưu 30 ngày.

**2. Đăng ký đúng lúc sắp mất.** Khi người dùng lưu thẻ, tạo watchlist hoặc bật digest: *"Đăng nhập bằng Zalo/Google để giữ watchlist và nhận tin mỗi sáng. Hồ sơ khách sẽ mất sau 30 ngày."* Lịch sử khách được chuyển sang tài khoản.

**3. Mỗi sáng: digest.** Zalo hoặc email, tối đa 5 dòng, **chỉ gửi khi có biến động thật** trong thị trường của tôi:
*"Đối thủ X vừa giảm giá · Nỗi đau 'tự động hoá chứng từ' tăng 3,1× · 2 công ty logistics tuyển AI engineer"*. Bấm vào thì mở đúng thẻ. Mỗi tuần một lần, digest có thêm mục **"Nỗi đau tuần này"** do người biên tập (RAD-025).

**4. Đọc feed.** Các làn ở §7.C, mặc định "Nổi bật". Có "N mới từ lần trước", "Ẩn đã đọc", bộ lọc theo làn, ngách, nguồn.

**5. Đào sâu.** Từ bất kỳ thẻ nào:
- **Hỏi** (với tin/sự kiện): 5 câu gợi ý: *Vì sao quan trọng · Ai hưởng lợi · Tiếp theo là gì · Rủi ro · Phân tích từng ý*.
- **Đào sâu** (với sản phẩm/nỗi đau): tạo báo cáo giả thuyết một trang (§7.E).

**6. Thị trường của tôi.** Tab riêng tổng hợp mọi thứ về watchlist: đối thủ, ngách, từ khoá; dòng thời gian thay đổi.

**7. Chia sẻ.** Mỗi thẻ có trang riêng và ảnh chia sẻ riêng; nút "Chia sẻ" lên Zalo, Facebook, LinkedIn, hoặc sao chép link.

**8. Cầu nối sang Pipeline (từ GĐ2).** Cầu nối chính nay là tab **Cơ hội** và **Hỏi RIGHTLY** ([`05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md), 01/12/2026). Nút "Xem N người đang hỏi" chỉ còn ở chủ đề **minh hoạ**; chủ đề dựng từ dữ liệu thật không có nút này vì chưa đo được số người đang hỏi (RAD-057).

---

## 7. Yêu cầu chức năng

**Ưu tiên theo giai đoạn:** `GĐ1` · `GĐ2` · `GĐ3` · `Sau`

> **Trạng thái do máy sinh — không sửa tay trong PRD.** Cột "Trạng thái" và danh sách ID lấy từ sổ [`../ROADMAP.md`](../ROADMAP.md). Sửa sổ, rồi chạy `node scripts/docs-sync.mjs`.
> Từ vựng trạng thái: `chưa có` · `một phần` · `đã có` · `đã kiểm` · `hoãn` · `bỏ`.
> **ID bất biến, không tái sử dụng.** Cấp mới: nối vào **cuối dải** `RAD-001`…, kể cả khi yêu cầu cũ đã `bỏ`.

### A. Nguồn và thu thập

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-001 | **Sản phẩm mới:** Product Hunt, GitHub trending/Trendshift, Hacker News (Show HN); tin startup Việt Nam (RSS các trang công nghệ/startup VN) | GĐ1 | một phần |
| RAD-002 | **Ai đang đầu tư:** tin tuyển dụng (TopCV, ITviec, VietnamWorks — vị trí AI/data/chuyển đổi số), gói thầu (muasamcong), tin gọi vốn (RSS/tin tức) | GĐ1 (tuyển dụng, gọi vốn) · GĐ2 (thầu) | một phần |
| RAD-003 | **Sự kiện thị trường:** blog/changelog/trang tin của OpenAI, Anthropic, Google, Microsoft, Meta + FPT, Viettel, VNG, MoMo, Zalo… (RSS/crawl trang công khai) | GĐ1 | chưa có |
| RAD-004 | **Tín hiệu cầu:** bình luận và bài trong nhóm Facebook công khai (provider), bình luận YouTube, Voz/Tinhte — theo ngách | GĐ2 | một phần |
| RAD-005 | **Đo lực kéo bổ sung:** sao GitHub 7/30 ngày, upvote, thứ hạng trending; lượt truy cập web chỉ dùng khi đã chọn được nguồn đo | GĐ1 | một phần |
| RAD-006 | Mỗi tín hiệu giữ `source_id`, `origin`, link gốc, ngày sự kiện | GĐ1 | một phần |
| RAD-007 | Thêm nguồn = thêm một adapter, không sửa lõi; dùng một provider (Apify) cho nguồn nhiều bước | GĐ1 | một phần |

### B. Mô hình dữ liệu và thẻ

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-008 | **Thực thể ≠ lần xuất hiện:** một sản phẩm/công ty/chủ đề là một *thực thể*; mỗi lần nó có tín hiệu mới là một *occurrence* gắn ngày. Feed hiển thị occurrence, **gộp khi hiển thị** (không lặp cùng thực thể liền nhau); có dấu "Có diễn biến mới" khi thực thể cập nhật sau lần người dùng xem | GĐ1 | một phần |
| RAD-009 | **Thẻ 2 dòng:** "Là gì" (1–2 câu) + dòng thứ hai theo làn: **"Nỗi đau"** (1 câu, khuôn "X phải … thay vì …") cho sản phẩm và chủ đề; **"Hệ quả"** (1 câu) cho sự kiện và tin đầu tư. Nguồn không cho thấy nỗi đau rõ thì bỏ dòng, không viết cho có. Tiếng Việt, kèm tên, logo, làn, ngày | GĐ1 | một phần |
| RAD-010 | **Huy hiệu bằng chứng** ngay dưới tên: `+520★/7 ngày`, `#8 trending hôm nay`, `Tuyển 3 vị trí AI`, `Gọi vốn Series A`, `↑3,1× tuần này · 47 người`; chỉ hiện huy hiệu tính được từ dữ liệu đã lưu | GĐ1 | một phần |
| RAD-011 | **Dòng "Hợp với thị trường của bạn?"** (thị trường trong hồ sơ, §2.4): Có / Có thể / Chưa rõ + 1 câu lý do; chưa chấm cho thị trường đó thì nói rõ; ẩn nếu chưa đánh giá hoặc chưa khai thị trường | GĐ1 | một phần |
| RAD-012 | **`coverage`:** `provisional` / `partial` / `complete`, hiển thị nhãn; thiếu dữ liệu thì "chưa đủ dữ liệu" | GĐ1 | một phần |
| RAD-013 | **Chi tiết thẻ:** panel bên (desktop) / sheet (mobile): mô tả, thị trường & gọi vốn, tuyển dụng, nhắc đến trên mạng, nguồn | GĐ1 | một phần |
| RAD-014 | **Không hiển thị trường AI nào chưa chạy được** cho đa số thẻ (bài học `assistantPotential` của Disrupt Radar) | GĐ1 | một phần |

### C. Feed và các làn

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-015 | **Làn Sản phẩm mới** | GĐ1 | một phần |
| RAD-016 | **Làn Ai đang đầu tư** (tuyển dụng, gọi vốn, thầu) | GĐ1 | một phần |
| RAD-017 | **Làn Sự kiện thị trường**, nhóm theo ngày, tóm tắt 2 đoạn (*điều gì xảy ra* + *hệ quả cụ thể*); mỗi tin có trang riêng | GĐ1 | một phần |
| RAD-018 | **Làn Nỗi đau đang lên** (§9) | GĐ2 | một phần |
| RAD-019 | **Sắp xếp:** "Nổi bật" (mặc định) · "Mới nhất"; **bộ lọc:** làn, ngách, nguồn, đối tượng (doanh nghiệp/người tiêu dùng/developer), "chỉ tín hiệu mạnh" | GĐ1 | một phần |
| RAD-020 | "N mới từ lần trước" (pill, không tự chèn làm nhảy trang); "Ẩn đã đọc"; tính "đã đọc" khi thẻ trong màn hình ≥ 1,5 giây | GĐ1 | một phần |
| RAD-021 | Phản hồi 1 chạm trên thẻ: **Lưu** · **Thú vị** · **Không thú vị** | GĐ1 | một phần |
| RAD-022 | Mobile-first: bottom nav, mở thẻ bằng sheet; tải lần đầu < 2 giây trên 4G Việt Nam | GĐ1 | một phần |

### D. Thị trường của tôi và digest

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-023 | **Watchlist:** theo dõi thực thể (đối thủ, sản phẩm, công ty), ngách, từ khoá; gợi ý từ lịch sử đọc | GĐ1 (thực thể, ngách) · GĐ2 (từ khoá, chủ đề cầu) | một phần |
| RAD-024 | **Tab "Thị trường của tôi":** dòng thời gian thay đổi của mọi mục đang theo dõi | GĐ2 | một phần |
| RAD-025 | **Digest email** hằng ngày/hằng tuần, tối đa 5 dòng, chỉ gửi tới email đã xác nhận và chỉ khi có thay đổi thật (không độn tin chung cho đủ dòng); tần suất do người dùng chọn. **Mỗi tuần một lần có mục "Nỗi đau tuần này"**: 1–3 nỗi đau do người biên tập chọn từ nguồn Xanh (YouTube, Voz, HN, Reddit), mỗi mục một câu trích ẩn danh + link; đây là bản thủ công của làn Nỗi đau (RAD-018) để kiểm chứng sớm điểm khác biệt, và lượt bấm của từng mục được ghi vào nhật ký sự kiện | GĐ1 | một phần |
| RAD-026 | **Digest Zalo** (Zalo OA) | GĐ2 | hoãn |
| RAD-027 | **Cảnh báo tức thì** cho sự kiện mạnh của đối thủ trong watchlist (đổi giá, ra tính năng lớn, bị than phiền tăng đột biến) | GĐ2 | một phần |

### E. Giả thuyết và Hỏi

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-028 | **Hỏi về tin/sự kiện:** drawer với 5 câu gợi ý + ô hỏi tự do; trả lời có dẫn nguồn | GĐ1 | một phần |
| RAD-029 | **Báo cáo giả thuyết một trang:** nhập một câu → báo cáo gồm *Kết luận chính · Là gì · Nỗi đau · Lập luận ủng hộ / phản bác · Thị trường (TAM/SAM/SOM Việt Nam, gắn nhãn "ước tính") · Đối thủ (kèm "đối thủ/đối tác trong nước") · Verdict 3 mức (Tiềm năng cao / Cần theo dõi / Thấp) + yếu tố + kịch bản · Nguồn · Giới hạn* | GĐ2 | một phần |
| RAD-030 | Báo cáo dùng **dữ liệu cầu nội bộ** (số người nhắc, câu trích ẩn danh, xu hướng) bên cạnh tìm kiếm web — thứ Disrupt Radar không có | GĐ2 | một phần |
| RAD-031 | Hiển thị tiến trình theo bước có tên, ghi rõ "tiến trình ước lệ"; báo cáo có nút **Đồng ý / Không đồng ý** + lý do, chia sẻ, xuất file | GĐ2 | một phần |
| RAD-032 | **Giới hạn miễn phí:** ví dụ 3 báo cáo/tháng cho tài khoản, 1 cho khách | GĐ2 | một phần |

### F. Tăng trưởng

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-033 | **Mỗi thẻ, mỗi chủ đề cầu, mỗi thực thể có trang riêng** (URL đọc được, SSR), có trong sitemap | GĐ1 | một phần |
| RAD-034 | **Ảnh chia sẻ (OG) riêng** cho từng thẻ/chủ đề, sinh tự động | GĐ1 | một phần |
| RAD-035 | **Trang tổng hợp có thể chia sẻ:** "Top 5 nỗi đau SME Việt về AI tuần này", "10 sản phẩm AI đang lên tháng 11" | GĐ2 | một phần |
| RAD-036 | Nút chia sẻ Zalo/Facebook/LinkedIn; link chia sẻ gắn mã người giới thiệu để đo hệ số chia sẻ | GĐ1 | một phần |
| RAD-037 | Báo cáo giả thuyết mẫu và chế độ chụp màn hình cho marketing | GĐ2 | một phần |

### G. Tài khoản và onboarding

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-038 | **Dùng ngay không cần tài khoản**; hồ sơ khách 30 ngày | GĐ1 | một phần |
| RAD-039 | **Đăng nhập Google** (GĐ1), **Zalo** (GĐ2), magic link email; chuyển lịch sử khách sang tài khoản | GĐ1 / GĐ2 | một phần |
| RAD-040 | Mời đăng nhập **đúng lúc sắp mất**: khi lưu, theo dõi, bật digest, hoặc hồ sơ khách sắp hết hạn | GĐ1 | một phần |
| RAD-041 | Chọn ngách + đối thủ trong ≤ 30 giây sau 3 thẻ đầu (bỏ qua được) | GĐ1 | một phần |

### H. Cầu nối sang Pipeline

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-042 | Nút **"Xem N người đang hỏi"** trên thẻ nỗi đau → danh sách chờ. N = số tài khoản khác nhau (đếm theo từng nền tảng) đang tìm giải pháp, hỏi giá hoặc so sánh trong 14 ngày; người chỉ than phiền không tính | GĐ2 | một phần |
| RAD-043 | Danh sách chờ hỏi bắt buộc 2 câu (bán gì, cho ai) và tuỳ chọn: công ty, vai trò, đang tìm khách bằng cách nào, khó nhất là gì, mức gấp; lưu ngách và chủ đề đang xem làm ngữ cảnh | GĐ2 | một phần |
| RAD-044 | **Chấm đủ chuẩn** mỗi người trong danh sách chờ theo *hợp ICP × nỗi đau × mức gấp*, cộng hành vi (bấm RAD-042, watchlist, giả thuyết). Người đủ chuẩn điểm cao nhất được mời làm **10–15 design partner** chạy Pipeline bán thủ công trước khi xây GĐ3; đo phễu danh sách chờ → đủ chuẩn → design partner → trả phí | GĐ2 | một phần |
| RAD-045 | **Pipeline:** hàng đợi quyết định, NBA, soạn lời, outcome, pipeline nhẹ — **theo spec `03-pipeline.md` §6–§8** | GĐ3 | một phần |

### I. Đo lường và vận hành

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-046 | **Nhật ký sự kiện:** hiển thị, đã đọc (≥ 1,5 giây), mở chi tiết, phản hồi, theo dõi, chia sẻ, mở digest, hỏi, giả thuyết, bấm RAD-042 | GĐ1 | một phần |
| RAD-047 | Dashboard nội bộ: các chỉ số §5.2, tín hiệu mới/ngày theo nguồn, chi phí theo nguồn | GĐ1 | một phần |
| RAD-048 | Đo độ trễ giao diện cho hành động > 250 ms | GĐ1 | chưa có |
| RAD-049 | Bật/tắt từng nguồn bằng cấu hình | GĐ1 | một phần |

### J. Bằng chứng, vòng đời và nguồn bổ sung (thêm 30/11/2026)

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-050 | **Khuôn thẻ có "Vì sao đáng chú ý" và bằng chứng** (bổ sung RAD-009, RAD-013): dòng thứ hai của thẻ mang nhãn chung **"Vì sao đáng chú ý"** (nội dung vẫn là nỗi đau với sản phẩm/chủ đề, hệ quả với sự kiện/đầu tư); thẻ có thêm **dòng bằng chứng**: số nhóm nguồn độc lập + mức tin cậy (RAD-052) + nấc vòng đời (RAD-051). Chi tiết thẻ có mục **"Tiếp theo là gì"** hiện sẵn (không chỉ nằm trong Hỏi); không có căn cứ thì bỏ mục | GĐ1 | một phần |
| RAD-051 | **Vòng đời tín hiệu 4 nấc**, tính bằng code từ số nhóm nguồn độc lập và đà tăng (§8.3): *Mới phát hiện · Đang nổi · Đã xác nhận chéo · Đã thành thị trường*; hiện trên thẻ, trang thực thể, trang chủ đề; lọc được theo nấc | GĐ1 (thực thể) · GĐ2 (chủ đề nỗi đau) | một phần |
| RAD-052 | **Độ tin cậy bằng chứng** tách khỏi điểm làn: *Thấp / Vừa / Cao* theo số nhóm nguồn độc lập, độ tin của nguồn và coverage (§8.3). Thẻ điểm cao nhưng tin cậy thấp không vào top 5 "Nổi bật hôm nay" | GĐ1 | một phần |
| RAD-053 | **Nguồn Hugging Face** cho làn Sản phẩm mới: mô hình, dataset, Space đang lên (`trendingScore`, downloads, likes) qua API công khai | GĐ1 | chưa có |
| RAD-054 | **Google Trends Việt Nam làm nguồn kiểm chứng, không làm đầu vào**: tra tên chủ đề nỗi đau và thực thể đã phát hiện; kết quả là một nhóm nguồn trong RAD-051. Dùng API chính thức (đang alpha, phải xin quyền); lượng tìm quá thấp thì ghi "chưa đủ dữ liệu tìm kiếm", không suy diễn | GĐ2 | chưa có |
| RAD-055 | **Doanh nghiệp nhận trang** sản phẩm/công ty: nút "Đây là sản phẩm của tôi" trên trang thực thể → xác minh bằng email theo tên miền công ty → huy hiệu "Đã xác minh". Chủ trang thêm mô tả và link chính thức (**không** sửa được điểm, nhãn, câu trích), thấy các chủ đề nỗi đau nhắc tới sản phẩm mình và đối thủ, kèm lời mời vào danh sách chờ Pipeline — cầu nối thứ hai sang GĐ3, dùng cùng cách chấm đủ chuẩn ở RAD-044 | GĐ2 | một phần |
| RAD-056 | **Bộ mẫu chấm chất lượng thẻ**: ~100 thẻ chấm tay theo 3 tiêu chí (đúng sự thật · "Vì sao đáng chú ý" hợp lý · "Hợp với thị trường của bạn?" hợp lý); chạy lại mỗi lần đổi prompt hoặc model; **≥ 80% đạt mới được mở feed công khai** | GĐ1 | một phần |

### K. Chế độ dữ liệu thật (thêm 01/12/2026)

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| RAD-057 | **Chủ đề nỗi đau dựng từ một lần chụp:** mỗi câu trích dịch sang tiếng Việt, không tên tác giả, có link bài gốc và câu gốc gập lại; chỉ hiện số đếm thật (bài, bình luận, upvote, subreddit); **không** hiện chuỗi 8 tuần hay "N người đang hỏi" vì một lần chụp không đo được, trang phải nói rõ; tách khỏi chủ đề minh hoạ để Hỏi RIGHTLY, báo cáo giả thuyết và Cơ hội không suy ra tăng trưởng; tắt nguồn trong quản trị thì ẩn cả tin lẫn chủ đề | GĐ2 | một phần |

---

## 8. Chấm điểm

**Nguyên tắc:** LLM gán nhãn (độ liên quan, hợp VN, loại sự kiện), code tính điểm. Đầu vào của điểm được lưu cùng thẻ; **thiếu đầu vào bắt buộc của làn thì không có điểm** ("chưa đủ dữ liệu"). Hiển thị **điểm + coverage + huy hiệu**, không chỉ một con số. Đầu vào bắt buộc từng làn: [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md) §5.3.

### 8.1. Điểm theo làn (0–100)

| Làn | Thành phần | Trọng số khởi đầu |
|---|---|---|
| **Sản phẩm mới** | Lực kéo (trung bình phân vị trong làn, 30 ngày gần nhất, của các chỉ số có được: tăng sao 7 ngày, upvote, thứ hạng trending) | 50% |
| | Độ liên quan "AI & công nghệ cho doanh nghiệp" (nhãn LLM 0–3) | 25% |
| | Hợp với thị trường của người đọc (Có = 1 · Có thể = 0,5; hiện mới chấm cho Việt Nam; **Chưa rõ thì bỏ thành phần này và chia lại trọng số**, không quy đổi thành số) | 25% |
| **Ai đang đầu tư** | Độ mạnh sự kiện: tuyển nhiều vị trí liên quan / thầu đúng ngách / gọi vốn lớn (0–3) | 60% |
| | Độ liên quan ngách (0–3) | 40% |
| **Sự kiện thị trường** | Tầm ảnh hưởng: ông lớn + thay đổi giá/tính năng lõi (0–3) | 60% |
| | Liên quan đến doanh nghiệp ở thị trường của người đọc, hiện là Việt Nam (0–3) | 40% |
| **Nỗi đau đang lên** | Xem §9.2 | — |

### 8.2. "Nổi bật" (sắp xếp mặc định)

```
nổi_bật = điểm × suy_giảm_theo_tuổi(ngày sự kiện) × (1 + 0,3 nếu thuộc watchlist) × (0,5 nếu đã đọc)
suy_giảm: ≤ 1 ngày ×1,0 · ≤ 3 ngày ×0,85 · ≤ 7 ngày ×0,6 · cũ hơn ×0,3
```

Thẻ không có điểm vẫn hiện ở "Mới nhất", nhưng không lên "Nổi bật" trừ khi thuộc watchlist.

### 8.3. Nhóm nguồn, vòng đời và độ tin cậy bằng chứng (RAD-051, RAD-052)

Điểm làn (§8.1) đo **mức đáng chú ý**. Hai nhãn dưới đây đo **mức được xác nhận**, để một sản phẩm đang viral không bị đọc nhầm thành cơ hội thị trường. Cả hai do code tính, LLM không chấm (nguyên tắc 9).

**Nhóm nguồn.** Mỗi nguồn thuộc đúng một nhóm. Các nguồn cùng nhóm đo cùng một loại hành vi, nên không tính là xác nhận độc lập.

| Nhóm | Trả lời câu hỏi | Nguồn |
|---|---|---|
| `event` | Chuyện gì vừa xảy ra? | blog/changelog các hãng, RSS tin, GDELT (thử) |
| `launch` | Sản phẩm gì mới ra? | Product Hunt (theo D4), RSS startup VN, Show HN |
| `conversation` | Người ta đang bàn gì? | nhóm Facebook, YouTube, Voz/Tinhte, HN |
| `search` | Người ta đang tìm gì? | Google Trends Việt Nam (RAD-054) |
| `adoption` | Người ta đang dùng gì? | GitHub, Hugging Face |
| `commercial` | Ai đang bỏ tiền? | tuyển dụng, gọi vốn, gói thầu |

**Vòng đời** (tính lại mỗi đêm, cửa sổ 30 ngày):

| Nấc | Điều kiện |
|---|---|
| Mới phát hiện | 1 nhóm nguồn |
| Đang nổi | ≥ 2 nhóm nguồn, hoặc 1 nhóm với đà tăng ≥ 1,5× so với trung bình 4 tuần trước |
| Đã xác nhận chéo | ≥ 3 nhóm nguồn, trong đó có `conversation` hoặc `search` |
| Đã thành thị trường | ≥ 3 nhóm nguồn và có `commercial` (gọi vốn, gói thầu, hoặc ≥ 3 công ty tuyển vị trí liên quan) |

**Độ tin cậy bằng chứng:**

```
families = số nhóm nguồn độc lập trong 30 ngày
evidence = 0,5 × min(1, families / 3)
         + 0,3 × độ tin trung bình của các nguồn (source_config.credibility, 0–1)
         + 0,2 × (coverage: complete 1 · partial 0,5 · provisional 0)
Cao ≥ 0,7 · Vừa ≥ 0,4 · Thấp: còn lại
```

Trọng số là giá trị khởi đầu, chỉnh lại bằng bộ mẫu RAD-056.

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

### 9.4. Nỗi đau ở chế độ dữ liệu thật (01/12/2026)

Ba chủ đề dựng từ **8 bài Reddit công khai** do người chọn tay, mỗi chủ đề có trang riêng `#rt-<slug>`:

- Mỗi câu trích **dịch sang tiếng Việt**, không nêu tên tác giả, có link bài gốc; bản gốc gập dưới "Câu gốc".
- Chỉ hiện **số đếm thật**: bài, bình luận, upvote, subreddit.
- **Không có chuỗi 8 tuần và không có "N người đang hỏi"**: một lần chụp không đo được, trang ghi rõ điều đó.
- Chủ đề thật **tách khỏi chủ đề minh hoạ** để Hỏi RIGHTLY, báo cáo giả thuyết và Cơ hội không suy ra tăng trưởng từ chúng.
- Tắt nguồn trong quản trị thì ẩn cả tin lẫn chủ đề.

---

## 10. Nguồn dữ liệu (giai đoạn 1–2)

| Làn | Nguồn | Cách lấy | GĐ |
|---|---|---|---|
| Sản phẩm mới | Product Hunt, GitHub trending/Trendshift, Hacker News, tin startup VN | API/RSS/crawl trang công khai | 1 |
| Ai đang đầu tư | TopCV, ITviec, VietnamWorks, tin gọi vốn | Provider/crawl trang công khai, RSS | 1 |
| | ~~muasamcong~~ — thay bằng (01/12/2026): ô tìm kiếm bắt buộc reCAPTCHA, không tự động được; dùng trang tìm kiếm công khai của Báo Đấu thầu (§10.1) | ~~Dữ liệu công bố~~ | 2 (đọc tay) |
| Sự kiện | Blog/changelog/trang tin của ông lớn quốc tế và Việt Nam | RSS/crawl | 1 |
| Nỗi đau | Nhóm Facebook công khai, YouTube, Voz/Tinhte | Provider (Apify), YouTube API, crawl | 2 |
| Sản phẩm mới | Hugging Face (RAD-053) | API công khai | 1 |
| Kiểm chứng, mọi làn | Google Trends Việt Nam (RAD-054) | API chính thức, đang alpha — nộp đơn xin quyền ngay | 2 |
| Sự kiện | GDELT | API công khai — thử khi chốt danh sách RSS (`kien-truc/02-radar.md` §17 #1) | 1 (thử) |

### 10.1. Sáu nguồn đã chạy thử một lần (01/12/2026)

Mỗi nguồn chạy **một lần**, có người bấm và chọn kết quả; **chưa nguồn nào chạy theo lịch** (chờ duyệt pháp lý, [`04-nen-tang.md`](04-nen-tang.md) §5). Tổng chi phí Apify ≈ $0,87 (X $0,035 qua 3 lần chạy thử actor, Reddit $0,348, G2 $0,05, Meta Ad Library $0,435); dataset trên Apify xoá sau mỗi lần chạy; bản thô nằm trong `data/<nguồn>/` (đã gitignore).

| Nguồn | Tầng | Cách lấy | Lấy về → lên prototype | Chi phí | Ghi chú |
|---|---|---|---|---|---|
| X | 🟠 Xám | Apify `kaitoeasyapi/twitter-x-data-tweet-scraper-pay-per-result-cheapest` build 1.1.178, 6 truy vấn | 100 tweet → 9 tin | $0,035 (3 lần chạy: thử actor 0, 0,021, lần dùng 0,014) | Phần lớn là nhiễu (chưa đo bằng nhãn); câu trích tiếng Trung ghi đúng ngôn ngữ; `apidojo/tweet-scraper` chỉ trả 10 tweet ở gói Free |
| Báo Đấu thầu | 🟢 Xanh (dữ liệu công bố như muasamcong; căn cứ chờ người duyệt pháp lý ký) | Trang tìm kiếm công khai `thongtindauthau.com.vn`, tìm theo tên gói thầu, 8 từ khoá | 120 (116 không trùng) → 5 tin | $0 | `muasamcong.mof.gov.vn` bắt buộc reCAPTCHA → không tự động |
| VietnamWorks | 🟠 Xám (trang tuyển dụng, theo `04-nen-tang.md` §3) | API tìm việc công khai, ngành IT Software/SaaS, nhóm Sales/Marketing, ≤ 30 ngày | 253 → giữ 48 → 7 tin, 4 cơ hội | $0 | ITviec 403; TopCV, Glints chặn trình duyệt tự động |
| Reddit | 🟠 Xám | Apify `apify/reddit-scraper` build 0.0.27, 6 truy vấn | 84 bài → 3 chủ đề (8 bài) | $0,348 | JSON công khai trả 403; nhiều nhiễu |
| G2 | 🟠 Xám | Apify `azzouzana/g2-scraper` build 0.0.41, 4 sản phẩm, ≤ 3 sao, 180 ngày | 30 đánh giá → 3 tin, **không lên feed** | $0,05 | Link dựng theo mẫu URL G2, chưa mở kiểm được (điều #2) → chỉ dùng nghiên cứu định vị nội bộ, không chạy theo lịch; Clay 0 đánh giá |
| Meta Ad Library | 🟠 Xám (qua provider) | Apify `apify/facebook-ads-scraper` build 0.0.416, 5 từ khoá, VN, đang chạy | 73 quảng cáo → 6 tin, 1 cơ hội | $0,435 | Không lấy trang "Giới thiệu"; nhiều nhiễu |

**Bài học:** nguồn hội thoại (X, Reddit, tìm quảng cáo theo từ khoá) nhiễu nhiều, cần bước lọc bằng AI trước khi chạy theo lịch; nguồn có cấu trúc (đấu thầu, tin tuyển dụng) ít lạc chủ đề hơn nhưng vẫn phải lọc: trang đấu thầu trả cả thông báo nhiều năm trước, thông báo chưa hợp lệ và thông báo không có ngày (script đã lọc từ lần chạy sau). Ngày của tin quảng cáo là ngày mẫu mới nhất bắt đầu chạy, không phải ngày chụp. Các con số trong phần tóm tắt (ví dụ quy mô nhân sự của khách Cogover) do người biên tập chép từ câu gốc, đã đối chiếu. Có một tín hiệu chéo: Sunteco vừa chạy quảng cáo Cloud GPU, vừa đăng 2 tin tuyển sales Cloud ngày 13/11.

Kiến trúc thu thập (adapter, provider sau adapter, dedupe, chi phí theo nguồn) dùng lại [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) §5. Phần riêng của Radar (occurrence, chủ đề, watchlist, digest, trang SEO) nằm ở [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md).

---

## 11. Kiếm tiền (sau)

| Giai đoạn | Mô hình |
|---|---|
| 1–2 | **Miễn phí hoàn toàn.** Chỉ giới hạn số báo cáo giả thuyết (RAD-032) để kiểm soát chi phí |
| 3 | **Pipeline** theo gói của `03-pipeline.md` §9 (giả thuyết: Solo $79 · Growth $199 · Team $399, kèm giá VND) |
| Sau | Có thể thêm **Radar Pro**: không giới hạn giả thuyết, watchlist lớn, xuất dữ liệu, báo cáo theo ngành |

Người đầu tiên được mời vào Pipeline là người có điểm ý định trả tiền cao nhất (RAD-044).

---

## 12. Giai đoạn phát hành

Xem [`../ROADMAP.md`](../ROADMAP.md) §2 — nội dung từng giai đoạn và cổng ra. Tài liệu này **không giữ bản sao**.

---

## 13. Câu hỏi mở và ghi chú

### 13.1. Xem lại trước khi bán gói trả phí (không chặn GĐ1–2)

Theo quyết định ưu tiên tốc độ, các mục sau **tạm không áp dụng** cho Radar, nhưng phải xem lại trước Giai đoạn 3:

| Mục (tài liệu sở hữu) | Nội dung | Vì sao phải xem lại |
|---|---|---|
| PLT-025 (`04-nen-tang.md`), `03-pipeline.md` §10.3 | Go/no-go pháp lý, sổ đăng ký pháp lý từng nguồn | Pipeline hiển thị từng người cụ thể |
| `03-pipeline.md` §10.1 | Ba tầng dữ liệu Xanh/Xám/Đỏ, kill switch, phụ thuộc nguồn xám | Bán gói trả phí phụ thuộc nguồn dễ bị cắt |
| PLT-020, PLT-021 (`04-nen-tang.md`), LEN-007 (`02-lens.md`) | Thời hạn lưu, xoá theo yêu cầu, che PII | Luật bảo vệ dữ liệu cá nhân |
| [`../ROADMAP.md`](../ROADMAP.md) §5.2 | Thu phạm vi 57 P0 | Pipeline vẫn là phạm vi lớn |

### 13.2. Câu hỏi mở

| # | Câu hỏi | Khi nào chốt |
|---|---|---|
| Q1 | ~~Tên sản phẩm~~ — **đã chốt:** RIGHTLY (`00-brand.md`). Tên miền: **pending**, theo dõi ở [`../ROADMAP.md`](../ROADMAP.md) §6.1 D7 | Trước khi lên production |
| Q2 | Ngách cầu thứ hai sau AI/automation | Trong GĐ2 |
| Q3 | Digest mặc định hằng ngày hay hằng tuần | Khi A/B trong GĐ1 đủ mẫu |
| Q4 | ~~Kiến trúc phần Radar~~ — **đã có:** [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md) 1.1 (29/11/2026); còn 8 quyết định mở ở §17 của tài liệu đó | Xong |
| Q5 | Pipeline có cần ICP rộng hơn (theo tệp người đọc và danh sách chờ đủ chuẩn thực tế) không | Trước GĐ3 |
| Q6a | ~~Ngôn ngữ giao diện thứ hai~~ — **đã chốt 03/12/2026: tiếng Anh** ([`../ROADMAP.md`](../ROADMAP.md) §6.1 D12) | Xong |
| Q6b | ~~Thị trường nguồn riêng thứ hai~~ — **đã duyệt 03/12/2026: Nhật, Philippines** (D13); lịch, nguồn cụ thể và việc đo cổng ở đó chưa chốt | Xong |

---

## 14. Ngoài phạm vi giai đoạn 1–2

- Hiển thị danh tính từng người có nhu cầu (chỉ có ở Pipeline).
- Soạn lời, gửi tin, CRM, outcome (Pipeline).
- Gói trả phí.
- Đội nhóm, phân quyền.
- Ứng dụng di động gốc (dùng PWA).
- Nguồn riêng cho thị trường ngoài Việt Nam: Nhật, Philippines đã được duyệt là thị trường tiếp theo (D13) nhưng chưa xếp lịch (người dùng ở đó vẫn dùng được nguồn toàn cầu và `web_research`, [`05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md) §3.3).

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

### 16.1. Sửa ở 4.1 (29/11/2026) — theo review opencode (bản review (đã xoá, xem git history))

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

Các sửa về dữ liệu, feed, chống trùng, gộp tài khoản, chủ đề nằm ở [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md) §18.

---

## Phụ lục — Tài liệu tham chiếu

| Tài liệu | Dùng cho |
|---|---|
| [`00-brand.md`](00-brand.md) | Thương hiệu RIGHTLY — nguồn duy nhất |
| [`03-pipeline.md`](03-pipeline.md) | **Spec Pipeline (GĐ3)**: §5 chỉ số, §6 luồng, §7 yêu cầu, §8 chấm điểm, §9 NBA, §10 nguồn & tầng dữ liệu, §11 giá, Phụ lục A đối thủ & truy cập nền tảng |
| [`../kien-truc/02-radar.md`](../kien-truc/02-radar.md) | Kiến trúc Radar (1.1), Giai đoạn 1–2 |
| [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) | Kiến trúc nền tảng: xương sống, thu thập dùng chung, enrichment, chi phí, triển khai |
| [`../kien-truc/03-phan-doan-va-hanh-dong.md`](../kien-truc/03-phan-doan-va-hanh-dong.md) | Kiến trúc Pipeline (GĐ3): phán đoán, NBA, vòng học |
| [`../research/R06-disrupt-radar.md`](../research/R06-disrupt-radar.md) | Nghiên cứu sâu Disrupt Radar: mô hình dữ liệu, UX, one-pager, điểm yếu, kết quả chạy thử báo cáo giả thuyết, nhóm đối thủ theo dõi nhóm FB |
| [`../research/R07-oss-va-du-lieu.md`](../research/R07-oss-va-du-lieu.md) | Nguồn dữ liệu, OSS (viết trước 3.0) |
