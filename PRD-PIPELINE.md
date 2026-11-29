# PRD — Pipeline (tầng 03 — Revenue Activation)

**Phiên bản:** 3.3 · **Ngày:** 29/11/2026 · **Trạng thái:** ✅ Có hiệu lực cho **tầng 03**, sản phẩm trả phí của **Giai đoạn 3**
**Nâng từ:** [`archive/07-prd-v3.2.md`](archive/07-prd-v3.2.md) (Đợt 2, 29/11/2026). Nội dung 3.2 **giữ nguyên**.
**Thay đổi ở 3.3 (29/11/2026):** tách hai phần ra tài liệu riêng — tầng 02 thành [`PRD-LENS.md`](PRD-LENS.md) (`LEN-nnn`), lớp nền tảng dùng chung thành [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) (`PLT-nnn`). ID `PIP-nnn` được đánh lại một lần theo tầng; xem §14.
**Sản phẩm:** **Pipeline** — tầng **03 — Revenue Activation** của RIGHTLY.
**Liên quan:** [`PRD.md`](PRD.md) (Radar, tầng 01) · [`PRD-LENS.md`](PRD-LENS.md) (tầng 02) · [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) (nền tảng) · [`KIEN-TRUC-PIPELINE.md`](KIEN-TRUC-PIPELINE.md) + [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md) (kiến trúc) · [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md) (thương hiệu)

---

## 0. Vị trí trong dòng sản phẩm

PRD này mô tả **Pipeline** — sản phẩm trả phí ở **Giai đoạn 3**, tầng **03 — Revenue Activation** của **RIGHTLY** (AI-Powered Revenue Intelligence & Activation Platform).

Pipeline **không tự làm hai đầu**. Nó nhận tín hiệu đã thu thập từ nền tảng và nhận phán đoán đã chấm từ Lens. Đóng góp riêng của nó là **hành động**: quyết định, NBA, soạn lời, ghi outcome, và vòng học từ kết quả thật.

| | **Nền tảng** | **Lens** (tầng 02) | **Pipeline** (tầng 03) |
|---|---|---|---|
| Tài liệu | [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) | [`PRD-LENS.md`](PRD-LENS.md) | tài liệu này |
| Cho Pipeline cái gì | tín hiệu thô, đã dedupe, đã phân tầng dữ liệu | đối tượng + điểm + lý do + độ tin cậy + hạn dùng | — |
| Pipeline cho lại | — | outcome dùng làm prior học | doanh thu |
| Giá | — | không bán riêng | thu phí (§9) |

**Ranh giới tài liệu:**
- Thương hiệu, tagline, triết lý 5 pillar: [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md). PRD này **không** định nghĩa lại.
- Nguyên tắc riêng của Radar: [`PRD.md`](PRD.md) §4. Nguyên tắc phán đoán: [`PRD-LENS.md`](PRD-LENS.md) §3. Nguyên tắc thu thập: [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §2. Nguyên tắc trong §4 dưới đây là **của Pipeline**.
- Nguồn dữ liệu và ba tầng 🟢/🟠/🔴: [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §3–§6. **Không chép lại ở đây.**
- Công thức chấm điểm: [`PRD-LENS.md`](PRD-LENS.md) §5. Tài liệu này chỉ dùng kết quả của nó.

> **Quy ước trích dẫn:** mọi `§x` trong tài liệu này là **tự tham chiếu**. Khi trích dẫn chéo, ghi rõ tên file — `PRD-LENS.md` §5 (chấm điểm), `KIEN-TRUC-PIPELINE.md` §4 (vòng học).

---

> **Đọc nhanh — 5 điều đổi so với PRD 2.0** *(lịch sử, giữ nguyên)*
> 1. **ICP** chuyển từ "B2B có ACV ≥ $2k" sang **người bán hàng mua-cân-nhắc**. Thị trường đầu tiên (beachhead) là **công ty tư vấn/triển khai AI–automation** và **công ty SaaS B2B muốn tăng trưởng đa kênh** ở Việt Nam.
> 2. **Nguồn tín hiệu** mở rộng ra ngoài hội thoại công khai, thêm **kênh của chính người bán**, **trang công khai của đối thủ** và **sự kiện kích hoạt** (tuyển dụng, gói thầu, doanh nghiệp mới).
> 3. Dữ liệu chia **ba tầng Xanh / Xám / Đỏ**. Chấp nhận vùng xám (thu thập nội dung công khai, không đăng nhập) để tự động hoá nhóm Facebook công khai, kèm rào chắn bắt buộc. Vùng đỏ vẫn cấm tuyệt đối.
> 4. Thêm NBA **`warm_outreach`**: được tiếp cận chủ động khi có sự kiện kích hoạt, kèm rào chắn.
> 5. **SaaS tự phục vụ ngay.** Vì vậy kết quả phải được **ghi tự động** và có **prior dùng chung giữa các tenant**, nếu không vòng học sẽ không có đủ dữ liệu.

---

## 1. Tóm tắt sản phẩm

Lens tìm ra những người và tổ chức **đang có nhu cầu thật**, ở những nơi người mua Việt Nam thực sự nói chuyện. Pipeline nhận hàng đợi đó và trả lời một câu hỏi duy nhất:

> **"Trong 10 phút tới, tôi nên làm gì, với ai, và vì sao?"**

Sản phẩm trả về một **hàng đợi quyết định ngắn**, không phải một dashboard mention. Mỗi dòng là một đối tượng (người hoặc tổ chức), kèm:
- bằng chứng: câu trích và link,
- lý do xếp hạng,
- độ tin cậy và mức rủi ro,
- một **next-best-action (NBA)**.

Người dùng chấp nhận, sửa, hoặc bỏ qua. Kết quả được **ghi tự động khi có thể**, chảy vào pipeline, và quay về huấn luyện lớp phán đoán.

| Lớp | Câu hỏi nó trả lời | Vị trí ở v1 |
|---|---|---|
| **Hàng đợi + NBA** | Hôm nay tôi làm gì, với ai? | Lõi, P0 |
| **Outcome + pipeline + hiệu quả chi phí theo kênh** | Cái gì thật sự ra khách, và kênh này có đáng so với ads/SEO/outbound không? | Lõi, P0 |
| **GTM knowledge** | Người mua dùng từ gì, phản đối gì, chấp nhận mức giá nào? | P1 |
| **Validator** | Giả thuyết sản phẩm này có nhu cầu thật không? | P2 |

---

## 2. Vấn đề và người dùng

### 2.1. Vấn đề

Người bán B2B và B2C có nhu cầu thật cần bán tới người đang cần, nhưng những người đó nằm rải rác. Có ba nút thắt nối tiếp nhau:

| # | Nút thắt | Triệu chứng đo được | Sản phẩm giải bằng |
|---|---|---|---|
| 1 | **Không biết ai đang cần, ở đâu, lúc nào.** Nhu cầu thật nằm sâu trong bình luận và các nhánh trả lời, không nằm ở tiêu đề bài. Tìm theo từ khoá chỉ vớt được bài của vendor, tin tức và bot | Hàng đợi rỗng hoặc toàn nhiễu; phát hiện trễ khi người khác đã trả lời | Đọc cả cây hội thoại; lọc người thật; thêm nguồn ở nơi người mua VN nói chuyện; báo ngay khi có tín hiệu nóng |
| 2 | **Tìm được rồi vẫn không quyết được.** Người dùng mở hồ sơ rồi thoát ra, không phải vì thiếu thông tin mà vì **thiếu một quyết định tự tin**: nên nói hay không, nói gì, có bị coi là spam không | **Tỷ lệ mở mà không quyết**; thời gian quyết định trong phiên | NBA kèm lý do, độ tin cậy, rủi ro; lời soạn sẵn dựa trên **chuyên môn thật của người bán**; kiểm tra lặp khuôn |
| 3 | **Không biết cái gì hiệu quả.** Gần như không ai đo được kiểu người nào, kiểu mở lời nào thật sự ra khách | Không có số liệu outcome; ghi tay bị bỏ | **Tự động ghi kết quả**; gắn nhãn kiểu mở lời; hiệu quả chi phí theo kênh; học có prior dùng chung |

### 2.2. ICP — người bán hàng mua-cân-nhắc

**Định nghĩa:** người bán **đứng tên thật**, bán thứ mà người mua **cân nhắc, so sánh, hỏi ý kiến trước khi mua**. Có thể là B2B hoặc B2C. Tiêu chí là **hành vi mua**, không phải loại khách.

**Beachhead v1 (Việt Nam):**

| Phân khúc | Họ bán gì | Họ cần gì từ sản phẩm |
|---|---|---|
| **A. Công ty tư vấn/triển khai AI–automation** (1–30 người) | Tư vấn, triển khai chatbot/agent, n8n/Make, RPA, đào tạo AI cho doanh nghiệp | Tìm doanh nghiệp đang hỏi "làm sao tự động hoá X", "có nên dùng AI cho Y"; mở lời bằng chuyên môn |
| **B. Công ty SaaS B2B muốn tăng trưởng đa kênh** (team growth 1–10 người) | Phần mềm cho doanh nghiệp: CRM, HRM, kế toán, marketing, AI tool | Thêm một **kênh tăng trưởng đo được**, so sánh được với ads/SEO/outbound; bắt khách đang than phiền về đối thủ |

**Thuộc ICP nhưng chưa phải beachhead (v2):** B2C giá trị cao, như nội thất, du học, đào tạo đắt tiền, thẩm mỹ, ô tô, bảo hiểm.

**Không phải ICP:** B2C giá thấp, chốt nhanh (shop online đại trà); người bán ẩn danh; đội sales doanh nghiệp lớn (đã có CRM và nhà cung cấp dữ liệu).

> **Ràng buộc ACV của PRD 2.0 (§5.3 cũ) đã bỏ.** Thay vào đó, sản phẩm phải **tự chứng minh giá trị** bằng chi phí trên mỗi cuộc hội thoại, đặt cạnh các kênh khác (§5.3).

### 2.3. Persona

| Persona | Mô tả | Việc chính | Nỗi sợ |
|---|---|---|---|
| **Founder-seller** (phân khúc A) | Chủ hoặc đồng sáng lập công ty tư vấn, tự bán hàng, viết nội dung chuyên môn | Mỗi sáng 15 phút xử lý hàng đợi; trả lời bằng chuyên môn | Bị coi là spam dưới tên thật; mất thời gian vào người không mua |
| **Growth lead** (phân khúc B) | Phụ trách tăng trưởng ở SaaS, quản nhiều kênh | Vận hành kênh "hội thoại + sự kiện" như một kênh trong stack; báo cáo hiệu quả | Kênh không đo được nên không xin được ngân sách; team gửi lặp khuôn làm cháy cộng đồng |

### 2.4. Thị trường

| Thứ tự | Thị trường | Ghi chú |
|---|---|---|
| **1** | **Việt Nam** | Beachhead. Không có tool SMB làm intent-engagement *(chưa kiểm chứng đầy đủ)*; các phần mềm "quét group/lọc UID" phổ biến nhưng dựa vào tài khoản đăng nhập và không đưa ra quyết định |
| 2 | Nhật, Philippines | Sau khi qua cổng 2 ở VN |
| 3 | Toàn cầu (EN) | Làm sau. Thị trường bão hoà, khuôn mở lời đã bị nhận diện (Phụ lục A.3) |

### 2.5. Người mua của beachhead nói chuyện ở đâu

*Giả thuyết. Phải đo mật độ ở **Cổng 0** (§10) trước khi cam kết.*

| Nơi | Loại tín hiệu | Tầng dữ liệu (`PRD-NEN-TANG.md` §3) |
|---|---|---|
| Nhóm Facebook công khai: AI/ChatGPT/n8n, chủ doanh nghiệp/SME, ngành dọc (kế toán, HR, marketing, bán lẻ) | Câu hỏi "làm sao tự động hoá", "tool nào cho…", than phiền về phần mềm | 🟠 Xám |
| Fanpage của chính người bán | Bình luận hỏi giá, hỏi demo, hỏi cách làm | 🟢 Xanh |
| Fanpage công khai của đối thủ, KOL, cộng đồng | Than phiền, so sánh, hỏi thay thế | 🟢 nếu được duyệt PPCA · 🟠 nếu không |
| YouTube: bình luận dưới video hướng dẫn AI/automation, review phần mềm | Hỏi cách áp dụng, hỏi thuê làm | 🟢 / 🟠 qua provider |
| TikTok: bình luận dưới video AI/kinh doanh | Như trên | 🟠 Xám |
| Voz, Tinhte, Viblo | Thảo luận kỹ thuật, hỏi giải pháp | 🟠 Xám (trang công khai) |
| Tin tuyển dụng (TopCV, ITviec, VietnamWorks, LinkedIn Jobs) | Doanh nghiệp tuyển vị trí AI/automation/chuyển đổi số | 🟢/🟠 tuỳ nguồn |
| Hệ thống đấu thầu công khai (muasamcong) | Gói thầu phần mềm, chuyển đổi số | 🟢 Dữ liệu công bố |
| Đăng ký doanh nghiệp mới, tin gọi vốn | Doanh nghiệp vừa thành lập hoặc vừa có tiền | 🟢/🟠 tuỳ nguồn |
| Nhóm Facebook kín, nhóm Zalo | Mật độ cao nhất, nhưng không có đường tự động hợp lệ | 🔴 → chỉ **chụp 1 chạm** (§7.A) |

---

## 3. Định vị và khác biệt

### 3.1. Định vị

> **Lớp quyết định cho việc bán hàng dựa trên tín hiệu nhu cầu, ở nơi người mua Việt Nam thật sự nói chuyện.**
> Không phải công cụ theo dõi mention. Không phải máy quét UID. Không phải máy gửi tin tự động.

### 3.2. Đối tượng trung tâm là **quyết định**

| | Monitoring / alert | Phần mềm quét group/UID (VN) | Sản phẩm này |
|---|---|---|---|
| Đơn vị trung tâm | Một mention | Một danh sách UID / số điện thoại | Một **quyết định**: làm gì, với ai, lúc này |
| Cách lấy dữ liệu | API, provider | **Tài khoản FB đã đăng nhập** của khách | Tầng Xanh/Xám, **không bao giờ dùng tài khoản của khách** |
| Đầu ra | Đọc | Spam hàng loạt | Một hành động có lý do, có kiểm tra lặp khuôn |
| Thước đo | Coverage | Số UID | **Thời gian tới quyết định**, tỷ lệ NBA có phản hồi, chi phí mỗi cuộc hội thoại |

### 3.3. Đối thủ

Giữ nguyên bảng đã kiểm chứng ngày 28/11/2026 (Phụ lục A.1). **Kết luận không đổi:** discovery là mặc định phải có, không phải lợi thế. Lợi thế nằm ở 4 thứ:
1. **Chất lượng quyết định.**
2. **Vòng học từ kết quả thật, gộp giữa các tenant.**
3. **Độ phủ nguồn local** (FB, YouTube, TikTok, tuyển dụng, đấu thầu tiếng Việt).
4. **An toàn tài khoản của khách.**

---

## 4. Nguyên tắc sản phẩm

> Nguyên tắc **của Pipeline**. Nguyên tắc phán đoán ở [`PRD-LENS.md`](PRD-LENS.md) §3; nguyên tắc thu thập ở [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §2; triết lý chung ở [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md) §3.

1. **Giúp trước khi có hội thoại; tiếp cận có lý do khi không có hội thoại.** Có hội thoại công khai thì trả lời công khai trước, nhắn riêng sau. Không có hội thoại (sự kiện kích hoạt) thì được `warm_outreach`, nhưng chỉ qua **kênh công khai của tổ chức**, có lý do cụ thể, có trần số lượng. Mọi câu có nhắc sản phẩm phải nói rõ mình là người làm ra nó.
2. **Học từ kết quả thật, ưu tiên ghi tự động.** Thứ gì hệ thống tự phát hiện được thì không bắt người dùng bấm.
3. **Quyết định thay vì thông tin.** Tính năng không rút ngắn được thời gian tới quyết định thì là nhiễu.
4. **Người dùng luôn là người bấm gửi.** Pipeline không tự đăng, không tự nhắn, không chạy chuỗi follow-up tự động.

---
## 5. Mục tiêu và chỉ số

### 5.1. North Star

> **Số cuộc hội thoại thật được mở từ NBA đã chấp nhận, mỗi tuần, trên mỗi workspace.**

"Cuộc hội thoại thật" gồm: người đó trả lời công khai, nhắn lại, đặt lịch, hoặc phản hồi `warm_outreach`. Ưu tiên ghi tự động (§7.E).

#### Đơn vị đo (áp dụng cho mọi chỉ số ở §5.2)

| Thuật ngữ | Định nghĩa chuẩn |
|---|---|
| **NBA / quyết định** | Một `decision_id` duy nhất. Một NBA sinh 2–3 phương án lời nhưng **chỉ tính một lần** |
| **NBA được gợi ý** | Decision đã được **hiển thị** (sự kiện `served`) trong hàng đợi của workspace |
| **Cuộc hội thoại thật** | Cặp `(workspace, đối tượng)` có ít nhất một outcome ∈ {phản hồi, cuộc gọi, deal} trong **cửa sổ 14 ngày** sau khi đăng. **"Phản hồi" phải đến từ chính đối tượng được tiếp cận** (hoặc tin nhắn đến đã xác minh là của họ); trả lời của mod, bot, vendor hay người khác không tính. Mỗi cặp tính tối đa một lần mỗi 30 ngày |
| **Tỷ lệ theo cohort** | Mọi tỷ lệ kết quả (hit rate, phản hồi) chỉ tính trên các action **đã đăng đủ 14 ngày**, để action thành công sớm không làm tỷ lệ bị đẩy cao |
| **Tín hiệu đạt chuẩn** | Decision có `score > 0`, `verdict = act`, chưa hết hạn, thuộc một dự án, đếm theo tuần |
| **Dự án** | Một offer (bán gì, cho ai). Một workspace có 1–5 dự án tuỳ gói. Hàng đợi, truy vấn, chỉ số đều tính theo dự án |

### 5.2. Chỉ số theo dõi

| Nhóm | Chỉ số | Định nghĩa | Mục tiêu beta |
|---|---|---|---|
| **Tìm** (vấn đề 1) | **Mật độ tín hiệu** | Số tín hiệu đạt chuẩn mỗi tuần, mỗi dự án | ≥ 15 |
| | **Recall** | % tín hiệu trong bộ mẫu biết trước đáp án mà hệ thống bắt được | ≥ 60% |
| | **Top-10 precision** | Trong 10 dòng đầu, số dòng người dùng đánh giá "đáng hành động" | ≥ 6/10 |
| | **Độ trễ phát hiện** | Trung vị thời gian từ lúc bình luận được đăng → lúc vào hàng đợi (nguồn tự động) | ≤ 6 giờ (Xanh) · ≤ 24 giờ (Xám) |
| **Quyết** (vấn đề 2) | **TTD trong phiên** | Trung vị thời gian từ lúc mở một dòng → lúc chấp nhận/bỏ qua | < 90 giây |
| | **Tỷ lệ mở mà không quyết** | % dòng đã mở nhưng không có quyết định trong phiên | ≤ 30% |
| | **NBA acceptance** | Số NBA được chấp nhận / số NBA được gợi ý | ≥ 40% |
| | **Tỷ lệ đã đăng** | Số NBA đã xác nhận đăng (tự phát hiện hoặc bấm) / số NBA được chấp nhận | ≥ 70% |
| **Hiệu quả** (vấn đề 3) | **NBA hit rate** | Số NBA có hội thoại thật / số NBA đã đăng | ≥ 15% (trả lời công khai) · ≥ 8% (`warm_outreach`) |
| | **Tỷ lệ ghi tự động** | % outcome được hệ thống tự ghi, không cần bấm | ≥ 70% |
| | **Chi phí mỗi cuộc hội thoại** | (Phí gói phân bổ + giờ làm × đơn giá giờ khách tự khai) / số cuộc hội thoại thật, theo tháng | Hiển thị trong sản phẩm, đặt cạnh **chi phí mỗi cuộc hội thoại/lead** của kênh khác (không so trực tiếp với CAC) |
| **An toàn** | **Reply survival 24h** | Câu trả lời công khai không bị xoá sau 24 giờ | Đo từ Cổng 3 (cần PIP-010). **Không phải KPI beta**; beta dùng tỷ lệ sự cố an toàn bên dưới |
| | **Tỷ lệ sự cố an toàn** (đối trọng) | Số sự cố (bị mod xoá, ban, báo cáo spam — ghi tự động hoặc người dùng khai) / số lượt đã đăng, cửa sổ 30 ngày, tối thiểu 20 lượt | ≤ 2%; vượt 5% thì tạm khoá `warm_outreach` và thông báo nóng của workspace đó |
| | **Phụ thuộc nguồn xám** | % decision **được hiển thị** trong tuần có tín hiệu gốc từ nguồn 🟠 | Cảnh báo khi **> 60%** |
| | **Overlap rate** | % thread được hiển thị cho ≥ 2 workspace trong tuần | Theo dõi; áp trần mỗi thread (PIP-008) |
| **Kinh doanh** | **Week-4 retention** | Workspace còn xử lý hàng đợi ở tuần 4 | ≥ 40% |
| | **Cost/tenant/day** | LLM + dữ liệu, phần dùng chung chia đều theo số workspace cùng truy vấn | ≤ $1,00 trong beta, **bảo đảm bằng ngân sách thu thập theo ngách** (Kiến trúc §9.4) · ≤ $0,50 khi ≥ 10–20 workspace/ngách tuỳ giá thu thập FB (§9.3) |

**Mọi chỉ số "trong phiên", acceptance, mở-không-quyết đều lấy từ nhật ký sự kiện hàng đợi (PLT-024).** Không có PLT-024 thì Cổng 2 không đo được.

### 5.3. Thay cho phép tính ACV: sản phẩm phải tự chứng minh giá trị

PRD 2.0 dùng ACV ≥ $2k để biện minh cho giá. 3.0 bỏ ràng buộc đó, vì khách SaaS B2B có ACV thấp hơn nhưng khối lượng lớn hơn. Bù lại, **mỗi workspace trả phí phải thấy được trong sản phẩm**:

```
Chi phí mỗi cuộc hội thoại (kênh này)  vs  chi phí mỗi cuộc hội thoại/lead của kênh khác (khách tự nhập)
```

Hai con số phải **cùng đơn vị**. Chỉ khi có dữ liệu deal (PIP-019) mới tính **ROI** thật = (lợi nhuận gộp quy cho kênh − tổng chi phí) / tổng chi phí. Trước đó, báo cáo gọi là **"hiệu quả chi phí"**, không gọi là ROI.

Nếu sau 4 tuần không thể hiện được con số này, khách SaaS sẽ cắt kênh. Vì thế PIP-018 là **P0 cho mọi gói trả phí**.

---

## 6. Luồng người dùng chính

**1. Thiết lập (≤ 10 phút)**
- Nhập: bán gì, cho ai, đối thủ, thị trường.
- **Nạp "kho chuyên môn"**: case study, FAQ, khung giá, tài liệu, link nội dung.
- Kết nối fanpage của mình (tuỳ chọn).
- Hệ thống đề xuất **bản đồ cộng đồng** (nhóm, kênh, nguồn sự kiện) và bộ truy vấn. Người dùng duyệt hoặc sửa.

**2. Lấy bù dữ liệu 30 ngày gần nhất ngay khi thiết lập.** Phiên đầu tiên đã có hàng đợi đầy. Đây là khoảnh khắc "aha".

**3. Thu thập nền (tự động, liên tục).** Tìm điểm vào, lọc nhanh, bung cây, quét lại, chấm điểm, xếp hàng đợi. Người dùng không thấy bước này.

**4. Thông báo nóng.** Tín hiệu có NBA `reply_now` được đẩy ngay qua Zalo/Telegram/email, kèm link mở thẳng vào dòng đó.

**5. Hàng đợi hằng ngày (điểm chạm chính).** Mặc định 10 dòng. Mỗi dòng gồm:
- đối tượng (người hoặc tổ chức), nỗi đau, câu trích,
- độ nóng,
- **lý do xếp hạng**, **độ tin cậy**, **mức rủi ro**,
- **NBA**, nhãn tầng nguồn.

**6. Xem ngữ cảnh.** Nhánh hội thoại, các "me too", lịch sử tương tác. Với tổ chức: chuỗi sự kiện kích hoạt. **Khi mở dòng, hệ thống soạn sẵn 2–3 phương án lời** để người dùng xem và sửa *trước* khi quyết định.

**7. Quyết định.** **Chấp nhận** / **Sửa rồi chấp nhận** / **Bỏ qua** (kèm lý do, 1 cú bấm).
- Chỉ dòng có `verdict = act` mới chấp nhận được ngay.
- Dòng "cần xem xét" (độ tin cậy thấp) phải bấm **"Tôi đã kiểm tra"** trước khi chấp nhận; lần bấm này cũng là dữ liệu học.
- `wait` và `skip` không có nút chấp nhận.

**8. Thực thi.**
- 2–3 phương án lời (đã soạn ở bước 6), mỗi phương án **gắn nhãn kiểu mở lời** (§8.2) và **dựa trên kho chuyên môn**. "Sửa rồi chấp nhận" = sửa một phương án rồi chấp nhận đúng phương án đó; bản sửa được lưu lại.
- Kiểm tra lặp khuôn chạy lại trên bản đã sửa trước khi cho copy.
- Mỗi phương án có **link theo dõi riêng** (tuỳ chọn, P1).
- Người dùng tự đăng.

**9. Chụp 1 chạm (cho nguồn không tự động được).** Extension tô sáng khi người dùng lướt; forward cho bot Zalo/Telegram; chia sẻ từ điện thoại.

**10. Kết quả tự ghi.**
- Lần quét lại phát hiện câu trả lời của người dùng → `Đã đăng`.
- Phát hiện có người trả lời câu đó → `Họ phản hồi`.
- Link được click → `Click`.
- Hết 14 ngày sau khi đăng mà không có phản hồi → `Không phản hồi` (tự ghi).
- Lịch hẹn qua link gắn mã → `Có cuộc gọi` (từ P1; trong beta bấm tay).
- Bấm tay: `Có cuộc gọi` (beta), `Có deal`, `Mất`, `Sai người`, và mọi kết quả ở kênh riêng tư.
- Nguồn không hỗ trợ tự phát hiện (xem ma trận phủ ở Kiến trúc §7.7) thì hiện nút `Đã đăng` / `Họ phản hồi` thay thế.

**11. Pipeline.** `Mới → Đã tiếp cận → Đang trao đổi → Cuộc gọi → Deal / Mất`. Trạng thái chảy từ bước 10 theo bảng chuyển trạng thái ở Kiến trúc §7.7 (không lùi; `Click` không đổi trạng thái; `Sai người` và `Không phản hồi` đóng pipeline mà không tính là `Mất`).

**12. Báo cáo tuần.**
- Kênh, kiểu người, loại tín hiệu, **kiểu mở lời** nào ra kết quả.
- **Hiệu quả chi phí so với kênh khác** (ROI khi có dữ liệu deal).
- Mức phụ thuộc nguồn xám.

---

## 7. Yêu cầu chức năng

**Ưu tiên:** P0 = bắt buộc cho beta · P1 = sau beta · P2 = cân nhắc

> **Trạng thái do máy sinh — không sửa tay trong PRD.** Cột "Trạng thái" lấy từ sổ [`YEU-CAU.md`](YEU-CAU.md). Sửa sổ, rồi chạy `node scripts/docs-sync.mjs`.
> Từ vựng trạng thái: `chưa có` · `một phần` · `đã có` · `đã kiểm` · `hoãn` · `bỏ`.
> **ID bất biến, không tái sử dụng.** Cấp mới: nối vào **cuối dải** `PIP-001`…, kể cả khi yêu cầu cũ đã `bỏ`.
> Yêu cầu thu thập dùng chung: [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §7. Yêu cầu hiểu ai: [`PRD-LENS.md`](PRD-LENS.md) §6.

**Mỗi yêu cầu P0 phải có tiêu chí nghiệm thu** trong ticket triển khai trước khi bắt đầu làm.

### A. NBA và soạn lời

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PIP-001 | 2–3 phương án, bám đúng **một chi tiết riêng** của người đó, **mỗi phương án một kiểu mở lời** (§8.2) | P0 | một phần |
| PIP-002 | Cùng ngôn ngữ với bình luận gốc | P0 | một phần |
| PIP-003 | Kiểm tra lặp khuôn **trước khi copy**: độ giống với câu đã gửi (cả workspace), tỷ lệ kết thúc bằng câu hỏi, tỷ lệ giúp/chào | P0 | một phần |
| PIP-004 | Bắt buộc nói rõ là người làm sản phẩm khi có nhắc sản phẩm | P0 | một phần |
| PIP-005 | Gợi ý nhắn riêng **chỉ mở** sau khi người đó phản hồi | P0 | chưa có |
| PIP-006 | Slot, thời gian nghỉ, giới hạn mỗi ngày theo nền tảng **và theo workspace**. Giá trị khởi đầu (có version, chỉnh ở Cổng 1): trả lời công khai FB 10/ngày, YouTube 15/ngày, diễn đàn 5/ngày; tối đa 2/ngày trong cùng một cộng đồng; nghỉ ≥ 10 phút giữa hai lượt cùng nền tảng | P0 | chưa có |
| PIP-007 | **Kho chuyên môn:** các kiểu `case_story`, `resource_share`, `honest_pitch` **bắt buộc** trích ≥ 1 nội dung thật từ kho. Không có nội dung phù hợp thì chỉ được sinh `help_answer` / `clarify_question`, và hệ thống kiểm tra lời đó **không nhắc sản phẩm** | **P0** | chưa có |
| PIP-008 | **Trần mỗi thread:** tối đa N workspace (mặc định 2) được **hiển thị** cùng một thread. Suất được giữ khi hiển thị (hết hạn sau 24 giờ nếu không chấp nhận), nhả khi bỏ qua hoặc hết hạn | **P0** | chưa có |
| PIP-009 | **`warm_outreach`:** chỉ khi `org_score` ≥ ngưỡng (`PRD-LENS.md` §5.3); soạn lời gắn đúng sự kiện kích hoạt; chỉ qua kênh công khai của tổ chức; trần 5/ngày/workspace **tính cả lượt đã chấp nhận chưa đăng**; không có chuỗi follow-up tự động | **P0** | chưa có |
| PIP-010 | Theo dõi câu trả lời còn sống/bị xoá sau 24 giờ | P1 (hạ từ P0; trong beta người dùng khai sự cố) | một phần |
| PIP-011 | Bộ tiêu chí "câu trả lời tốt" và bộ mẫu 100 câu đã chấm tay, dùng để đánh giá mỗi lần đổi prompt/model | **P0** | chưa có |

### B. Outcome, attribution và CRM

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PIP-012 | **Tự phát hiện `Đã đăng`** bằng cách tìm câu trả lời của người dùng trong lần quét lại, **trên các nguồn hỗ trợ** (ma trận phủ ở Kiến trúc §7.7; đo độ chính xác ở Cổng 1). Nguồn không hỗ trợ dùng nút bấm | **P0** | chưa có |
| PIP-013 | **Tự phát hiện `Họ phản hồi`** (có người trả lời dưới câu của người dùng) | **P0** | chưa có |
| PIP-014 | **Link theo dõi** riêng cho mỗi lời (tuỳ chọn, tắt được cho cộng đồng cấm link) → `Click` | P1 (hạ từ P0) | chưa có |
| PIP-015 | **Link đặt lịch gắn mã** (Google Calendar/Calendly) → `Có cuộc gọi` | P1 | chưa có |
| PIP-016 | Ghi tay **1 cú bấm** cho phần còn lại: `Có cuộc gọi` (tới khi có PIP-015), `Có deal`, `Mất`, `Sai người`, sự cố an toàn, kết quả ở kênh riêng tư. Mọi outcome **gắn với một action** (kênh riêng tư thì tạo action `dm` khi ghi) | P0 | chưa có |
| PIP-017 | Pipeline nhẹ, trạng thái tự chảy từ outcome | P0 | chưa có |
| PIP-018 | **Báo cáo hiệu quả chi phí theo kênh** (§5.3): chi phí mỗi cuộc hội thoại = (phí gói phân bổ cho dự án + giờ làm đo từ nhật ký PLT-024 × đơn giá giờ khách khai + chi phí dữ liệu/LLM phân bổ) / số cuộc hội thoại thật; so cùng đơn vị với số liệu khách nhập cho kênh khác. ROI chỉ hiện khi có giá trị deal và biên lợi nhuận (PIP-019). Có ở **mọi gói trả phí** | **P0** | chưa có |
| PIP-019 | Giá trị deal và lý do thắng/thua (danh sách chọn) | P1 | chưa có |
| PIP-020 | **Ranh giới CRM:** mọi trường phải hoặc engine tự điền, hoặc NBA cần đến | P0 | đã có |

### C. Learning

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PIP-021 | Trọng số học = tỷ lệ thành công của segment (đã co về prior chung, **không tính dữ liệu của chính workspace vào prior**) chia cho tỷ lệ nền của workspace (đã làm trơn, có giá trị dự phòng khi chưa có dữ liệu), kẹp 0,3–1,6. Công thức chuẩn duy nhất ở Kiến trúc §8. Prior gộp ẩn danh, **opt-in**; có từ Cổng 2 (seed từ dữ liệu Cổng 1) | **P0** | một phần |
| PIP-022 | Hai loại segment: **segment xếp hạng** = `persona × loại tín hiệu × nguồn × market` (dùng khi chấm điểm, vì lúc đó chưa có lời); **segment học** = segment xếp hạng × `kiểu mở lời` (dùng sau khi có action). Đếm theo **action duy nhất** đã đủ cửa sổ quan sát 14 ngày. Co Bayes, không dùng ngưỡng cứng 3 | P0 | chưa có |
| PIP-023 | **Thử nghiệm kiểu mở lời:** 80% lượt hiển thị đưa kiểu tốt nhất theo trung bình lên đầu, 20% chọn theo Thompson sampling (trần khám phá cứng); ghi nhật ký phân bổ | P1 (tắt bằng cờ ở beta) | chưa có |
| PIP-024 | Học từ **bỏ qua có lý do** | P1 | chưa có |
| PIP-025 | Hiển thị bằng chứng học ("kiểu mở lời X có tỷ lệ phản hồi gấp N lần Y ở nhóm Z") | P1 | chưa có |

### D. Onboarding và kích hoạt

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PIP-026 | Setup ≤ 10 phút, có mẫu cho 2 phân khúc beachhead | P0 | chưa có |
| PIP-027 | **Bản đồ cộng đồng** tự đề xuất: nhóm, fanpage, kênh, nguồn sự kiện | P1 (beta dùng **danh sách soạn sẵn** cho 2 phân khúc beachhead, nằm trong PIP-026) | chưa có |
| PIP-028 | **Lấy bù dữ liệu 30 ngày** khi setup. Mục tiêu phiên đầu ≥ 10 dòng (mật độ đo ở Cổng 0); không đủ thì hiện trạng thái rỗng có hướng dẫn: thêm nguồn, kết nối fanpage, forward tin | P0 | chưa có |
| PIP-029 | Nạp kho chuyên môn: upload file, dán link, crawl website của chính người bán | P0 | chưa có |

### E. Thông báo và mobile

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PIP-030 | Đẩy thông báo tín hiệu `reply_now` qua Zalo/Telegram/email, có giới hạn để không làm phiền | P0 | chưa có |
| PIP-031 | Hàng đợi dùng được trên điện thoại (web responsive / PWA) | P0 | chưa có |
| PIP-032 | Bot Zalo/Telegram vừa nhận forward (PLT-011a) vừa gửi thông báo (PIP-030) | Gộp vào PLT-011a + PIP-030 (không tính là P0 riêng) | chưa có |

### F. Tích hợp

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PIP-033 | Webhook khi có outcome mới | P1 | chưa có |
| PIP-034 | Đồng bộ đối tượng và deal sang HubSpot / Pipedrive | P1 | chưa có |
| PIP-035 | Xuất sự kiện có UTM sang công cụ phân tích của khách | P1 | chưa có |
| PIP-036 | API/MCP | P2 | chưa có |

### G. Phạm vi beta và thứ tự xây

Sau review, PRD có **57 dòng yêu cầu P0** (58 nếu tách PLT-010, PLT-011 theo từng phần) (đã hạ PLT-008, PIP-014, PIP-010, PIP-027, PIP-023 xuống P1, gộp PIP-032, thêm PLT-024, PLT-025). Đây vẫn là phạm vi lớn, nên P0 được **xây theo cổng**, không cùng lúc:

| Đợt | Phải xong trước | Nhóm yêu cầu P0 |
|---|---|---|
| **0** | Cổng 0b (spike) | PLT-025 (go/no-go pháp lý sơ bộ cho nguồn spike) |
| **1** | Cổng 1 (chạy bán thủ công cho tenant 0 + design partner) | PLT-001–PLT-006, PLT-009, PLT-010 (tuyển dụng), PLT-011a/c, PLT-014–PLT-016 · LEN-001–LEN-003, LEN-007 · LEN-008–LEN-011, LEN-015 · PIP-001–PIP-004, PIP-007, PIP-011 · PLT-019, PLT-020, PLT-023, PLT-025 (mở rộng cho design partner) |
| **2** | Cổng 2 (tự phục vụ) | PLT-007 · LEN-005 · LEN-012, LEN-013 · PIP-005, PIP-006, PIP-008, PIP-009 · PIP-012, PIP-013, PIP-016–PIP-018, PIP-020 · PIP-021, PIP-022 · PIP-026, PIP-028, PIP-029 · PIP-030, PIP-031 · PLT-017, PLT-018, PLT-021, PLT-022, PLT-024 |

Mỗi yêu cầu P0 có tiêu chí nghiệm thu trong ticket trước khi bắt đầu đợt của nó. Thêm P0 mới phải bỏ hoặc hạ một P0 khác.

---

## 8. NBA và kiểu mở lời

### 8.1. Taxonomy NBA (danh sách đóng; thêm loại mới phải sửa PRD)

| NBA | Khi nào | Người dùng làm gì |
|---|---|---|
| `reply_now` | **Chỉ khi** câu hỏi chưa ai trả lời **và** nhánh còn nóng (trả lời mới nhất ≤ 48 giờ) | Đăng ngay (có thông báo đẩy) |
| `reply_help_only` | Cộng đồng cấm quảng cáo, hoặc kho chuyên môn không có nội dung phù hợp | Trả lời giúp, **không** nhắc sản phẩm |
| `reply_to_parent` | Nhiều "me too" dưới một bình luận | Trả lời bình luận gốc |
| `reply_switch` | Đang than phiền về công cụ/đối thủ họ dùng | Trả lời đúng vấn đề đó |
| `reply_own_channel` *(mới)* | Bình luận trên fanpage/kênh của chính người bán | Trả lời công khai, mời nhắn riêng nếu họ hỏi giá |
| `warm_outreach` *(mới)* | Tổ chức có sự kiện kích hoạt, `org_score ≥ 4,0` (`PRD-LENS.md` §5.3) | Gửi **1** tin qua kênh công khai của tổ chức, nêu đúng sự kiện, đưa giá trị trước |
| `dm_after_reply` | Người đó **đã** phản hồi | Mở nhắn riêng |
| `wait` | Nhánh nguội / đã có câu trả lời / chưa đủ tín hiệu / dưới ngưỡng `act`. **Là lựa chọn mặc định** khi không NBA nào khác khớp | Để lại, hệ thống quét lại |
| `skip` | Vendor, đối thủ, sai người, sai thị trường, vượt trần thread | Bỏ qua (kèm lý do) |

**Rào chắn `warm_outreach`:**
1. Phải dẫn đúng một sự kiện kiểm chứng được.
2. Chỉ dùng kênh công khai của tổ chức (form website, fanpage công ty, email/hotline đã công bố).
3. Tối đa 5 lượt/ngày/workspace, tính cả lượt đã chấp nhận nhưng chưa đăng.
4. Không follow-up tự động.
5. Phải qua kiểm tra lặp khuôn.
6. Cùng một tổ chức không quá 1 lần/30 ngày/workspace.

### 8.2. Kiểu mở lời *(mới, đơn vị để học)*

| Kiểu | Mô tả |
|---|---|
| `help_answer` | Trả lời thẳng câu hỏi, không nhắc sản phẩm |
| `resource_share` | Chia sẻ tài liệu, template, hướng dẫn (từ kho chuyên môn) |
| `case_story` | Kể một case thật tương tự (từ kho chuyên môn) |
| `clarify_question` | Hỏi lại để hiểu đúng vấn đề, kèm một gợi ý |
| `honest_pitch` | Nói thẳng mình làm sản phẩm/dịch vụ phù hợp, kèm lý do |

Mỗi lời đã gửi mang đúng **một** kiểu. Đây là cách trả lời câu hỏi "kiểu mở lời nào ra khách" của vấn đề 3.

---

## 9. Gói giá (giả thuyết — **cần duyệt**, kiểm chứng ở Cổng 2)

Đơn vị tính giá: **số quyết định/ngày + số dự án + số nguồn**.

| Gói | USD/tháng | VND/tháng (giả thuyết) | Gồm |
|---|---|---|---|
| Free | $0 | 0đ | 1 dự án, 5 quyết định/ngày, fanpage của mình + YouTube + chụp 1 chạm, 1 phương án lời |
| **Solo** | $79 | 1.490.000đ | 1 dự án, 30/ngày, mọi nguồn v1, 3 phương án, kiểm tra lặp khuôn, pipeline, thông báo đẩy, **báo cáo hiệu quả chi phí** |
| **Growth** | $199 | 3.990.000đ | 3 dự án, 100/ngày, sự kiện kích hoạt + `warm_outreach`, GTM knowledge, 3 người dùng |
| **Team** | $399 | 7.990.000đ | 5 dự án, 10 người dùng, pipeline chia sẻ, tích hợp CRM, webhook |

**Thay đổi so với 2.0:** hạ Solo từ $99 xuống $79 vì đã bỏ ràng buộc ACV và vì thị trường VN. Đưa `warm_outreach` vào Growth, vì đó là thứ phân khúc B trả tiền. Báo cáo hiệu quả chi phí có ở mọi gói trả phí (PIP-018).

> **Biên Solo mỏng:** chi phí biến đổi phụ thuộc giá thu thập FB và số workspace cùng ngách (Kiến trúc §9). Nếu Cổng 0 cho giá FB > $1/1.000 bình luận, cân nhắc giữ Solo ở $99 hoặc giới hạn nguồn Xám ở Solo.

---

## 10. Cổng phát hành

> Pipeline là **Giai đoạn 3** của dòng sản phẩm (`PRD.md` §12). Các cổng dưới đây là cổng **nội bộ của Pipeline**, bắt đầu sau khi GĐ3 được mở.

Chỉ mở nấc sau khi qua cổng trước. Không đặt thời hạn cho nấc (chỉ đạo 29/11/2026, PRD 4.1).

| Nấc | Nội dung | Cổng ra |
|---|---|---|
| **0a. Pháp lý sơ bộ** *(mới ở 3.2)* | Làm song song chuẩn bị kỹ thuật. Luật sư cho ý kiến sơ bộ (PLT-025); lập sổ đăng ký pháp lý cho nguồn spike; **nộp App Review PPCA**; dựng adapter nguồn Xanh (YouTube, fanpage của team) | Có **go** cho từng nguồn Xám dùng ở spike. **No-go → spike chỉ chạy nguồn Xanh + capture** |
| **0b. Spike nguồn** *(mới)* | **Chỉ chạy sau 0a. Spike nội bộ, không có khách; dữ liệu xoá khi kết thúc.** Chạy 2 actor không đăng nhập trên ~20 nhóm FB công khai + 10 fanpage thuộc ngách AI/automation & SaaS VN; thử nguồn tuyển dụng; thử bot Zalo OA nhận tin forward; đo mật độ cho phiên đầu (PIP-028) | Lấy được **≥ 50% bình luận** so với số thật · **≥ 15 tín hiệu đạt chuẩn/tuần** cho 1 dự án mẫu · chi phí ≤ $1/1.000 bình luận. **Trượt → bỏ PLT-006, dồn vào chụp 1 chạm + extension, viết lại §2.5** |
| **1. Proof** | **Điều kiện vào: go pháp lý (PLT-025) mở rộng cho việc dùng nguồn Xám với design partner**, nếu không thì chỉ chạy nguồn Xanh + capture. **Tenant 0 = chính team** (bán tư vấn AI) + 3 design partner (2 phân khúc A, 1 phân khúc B). Chạy bán thủ công. Gán nhãn 300 tín hiệu + 100 câu trả lời. Gửi tay 30 câu trả lời + 10 `warm_outreach` | Top-10 ≥ 6/10 · hit rate ≥ 15% (trả lời) / ≥ 8% (outreach) · ≥ 3 cuộc gọi · 0 sự cố ban · đo được độ chính xác tự phát hiện `Đã đăng`/`Họ phản hồi` theo nguồn · ngưỡng `PRD-LENS.md` §5.3 đã tinh chỉnh |
| **2. Product** | v1 hosted tự phục vụ: hàng đợi + NBA + chụp 1 chạm + outcome tự ghi + pipeline + hiệu quả chi phí + thông báo đẩy + nhật ký sự kiện (PLT-024) + **prior dùng chung (seed từ Cổng 1)** | 10 workspace trả tiền · NBA acceptance ≥ 40% · mở-không-quyết ≤ 30% · ghi tự động ≥ 70% (trên nguồn hỗ trợ) · ý kiến pháp lý chính thức |
| **3. Moat** | Bật bandit kiểu mở lời, lịch hẹn tự ghi (PIP-015), theo dõi câu trả lời còn sống (PIP-010), tích hợp CRM, TikTok/Voz, extension (nếu luật sư đồng ý), B2C giá trị cao | Hit rate cải thiện theo tuần · phụ thuộc nguồn xám < 60% · cost/tenant/day ≤ $0,50 |

**Cổng 1 trượt → sửa bộ chấm và kho chuyên môn/cách soạn lời. Không mở nguồn mới, không thêm tính năng.**

---

## 11. Rủi ro và câu hỏi mở

| Rủi ro | Mức | Cách giảm |
|---|---|---|
| **Nền tảng cắt nguồn Xám** (Meta đổi điều khoản, chặn kỹ thuật, kiện) | **Cao** | Kill switch, actor dự phòng, chỉ số phụ thuộc, đường Xanh song song (`PRD-NEN-TANG.md` §5). Một nguồn tin thứ cấp cho biết Meta đã sửa điều khoản năm 2025 để chặn cào khi không đăng nhập *(chưa kiểm chứng; luật sư xác nhận ở Cổng 0–2)* |
| **Luật Bảo vệ dữ liệu cá nhân VN** (lập hồ sơ người để thương mại) | **Cao** | Thu thập tối thiểu, xoá theo yêu cầu, không làm giàu liên hệ cá nhân; **go/no-go pháp lý sơ bộ trước mọi lần thu thập Xám, kể cả spike (Cổng 0a, PLT-025)**, ý kiến chính thức trước Cổng 2 |
| **`warm_outreach` biến thành spam** | **Cao** | Rào chắn §8.1; đo tỷ lệ bị báo cáo; tắt tính năng cho workspace vượt ngưỡng |
| **Người dùng vẫn "mở rồi thoát"** | Cao | Đo trực tiếp tỷ lệ mở-không-quyết; độ tin cậy + rủi ro + kết quả kỳ vọng trên mỗi dòng |
| **Vòng học thiếu dữ liệu** (tự phục vụ, ít outcome mỗi tenant) | Cao | Ghi tự động (PIP-012–PIP-015), prior dùng chung (PIP-021), co trọng số (PIP-022), tập trung một ngách để prior có nghĩa |
| **Kênh bị cháy** (nhiều workspace cùng ngách, cộng đồng VN nhỏ) | Trung bình → Cao | Trần mỗi thread (PIP-008), kiểm tra lặp khuôn toàn workspace, đo overlap |
| **Nguồn VN không đủ mật độ** | Trung bình | Cổng 0 đo trước; phương án B là chụp 1 chạm + extension |
| **Chi phí vượt giá** (nhất là Solo $79) | Trung bình | Thu thập dùng chung; trần chi phí theo nguồn; `cost_event` |
| **Chấm sai** | Trung bình | Bộ mẫu 300 tín hiệu + 100 câu trả lời; đo lại mỗi lần đổi prompt/model |
| **Scope creep** (đã thêm nhiều P0 so với 2.0) | Cao | §13; mọi P0 phải có tiêu chí nghiệm thu |

### 11.1. Quyết định chờ

| # | Câu hỏi | Ảnh hưởng | Khi nào chốt |
|---|---|---|---|
| Q1 | "Người mua" là gì: (a) marketplace hai phía hay (b) người hưởng lợi miễn phí? PRD 2.0 đề nghị (b) | Schema, chiến lược dài hạn | Trước Cổng 3 (không chặn v1) |
| Q2 | Giá USD hay VND, mức nào (§9) | Doanh thu | Trước Cổng 2 |
| Q4 | Reddit/X: đàm phán ngay hay v2? | Thị trường toàn cầu | Trước khi mở EN |
| Q5 | Phân quyền người dùng cho agency (nhiều khách trong một workspace). **Đa dự án đã chốt** cho mọi gói theo §9 | Quyền, chia sẻ pipeline | Trước gói Team |
| Q7 | Extension "đọc khi bạn lướt" có được làm không? | PLT-012 | Sau ý kiến luật sư |
| Q8 | Khi nào mở B2C giá trị cao, ngách nào trước? | ICP v2 | Sau Cổng 2 |
| Q9 | PPCA bị từ chối thì fanpage công khai ở lại tầng Xám mãi hay bỏ? | PLT-008 | Khi có kết quả App Review |

**Đã chốt ở 3.0:**
- Q3 → **SaaS tự phục vụ**.
- Tầng Xám → **chấp nhận, có rào chắn**.
- Sự kiện kích hoạt → **`warm_outreach`**.
- ICP → **mua-cân-nhắc**, beachhead A + B.
- Q10 (prior dùng chung) → **opt-in**, có từ Cổng 2.
- YouTube → **API chính thức** (tầng Xanh), không qua provider.

---

## 12. Ngoài phạm vi v1

- Gửi tự động, đăng tự động, chuỗi follow-up tự động.
- Bất cứ thứ gì thuộc tầng 🔴.
- Làm giàu liên hệ cá nhân (tìm email/SĐT).
- B2C giá thấp; Reddit, X (chờ giấy phép); thị trường ngoài VN.
- Marketplace hai phía.
- CRM đầy đủ (chỉ pipeline hẹp, theo PIP-020).

---

## 13. Ba câu kiểm tra mỗi khi thêm tính năng

1. Nó là **view** trên một trong 6 đối tượng xương sống (`Signal → Party → Decision → Action → Outcome → Learning`), hay nó đòi thêm một đối tượng mới? *(đối tượng mới → không làm)*
   > **Thay đổi ở 3.0:** `Person` đổi thành **`Party`** (`kind = person | organization`) để chứa sự kiện kích hoạt **mà không thêm đối tượng thứ bảy**. Sự kiện kích hoạt là một loại `Signal` có `subject` là tổ chức.
2. Nó làm giảm **TTD** hoặc **tỷ lệ mở-không-quyết**, hay chỉ làm tăng thông tin? *(chỉ tăng thông tin → không làm)*
3. Nó tạo ra **outcome** mà vòng học dùng được, **tốt nhất là tự ghi**? *(không → hoãn)*

---

## 14. Thay đổi so với PRD 2.0

| Mục | 2.0 | 3.0 | Lý do |
|---|---|---|---|
| ICP | B2B, ACV ≥ $2k | Mua-cân-nhắc, B2B + B2C giá trị cao; beachhead A (tư vấn AI) + B (SaaS B2B) | Điều kiện thật là hành vi mua, không phải loại khách |
| Phép tính ACV §5.3 | Ràng buộc cứng | **Bỏ**; thay bằng chi phí mỗi hội thoại so với kênh khác | Khách SaaS ACV thấp hơn, khối lượng lớn hơn |
| Nguồn v1 | HN, YouTube, Voz/Tinhte/Viblo, dán tay | FB công khai, fanpage, YouTube, TikTok, tuyển dụng, thầu, chụp 1 chạm | Người mua VN không ở HN; nguồn cũ thiếu mật độ |
| Nguyên tắc dữ liệu | "Không cào" | Ba tầng Xanh/Xám/Đỏ, Xám có rào chắn | Quyết định chấp nhận vùng xám để tự động hoá FB |
| Nguyên tắc 4 | Chỉ "giúp trước, công khai trước" | Thêm `warm_outreach` có rào chắn | Sự kiện kích hoạt không có hội thoại để trả lời |
| Đối tượng `Person` | Chỉ người | `Party` = người hoặc tổ chức | Chứa tổ chức mà không thêm đối tượng thứ bảy |
| NBA | 7 loại | 9 loại (+ `reply_own_channel`, `warm_outreach`) + 5 kiểu mở lời | Đo được "kiểu mở lời nào ra khách" |
| Ghi outcome | 1 cú bấm, tay | Tự ghi ưu tiên (đã đăng, phản hồi, click, lịch); tay chỉ cho phần còn lại | Ghi tay là mắt xích yếu; tự phục vụ cần dữ liệu |
| Learning | Ngưỡng ≥ 3 outcome/segment | Prior dùng chung × delta tenant, co Bayes, bandit | Đủ mẫu để học ở quy mô tự phục vụ |
| LEN-012 độ tin cậy | P1 | P0, thêm mức rủi ro (LEN-013) | Vấn đề 2 là chuyện "tự tin" |
| Chỉ số | TTD tính từ lúc vào hàng đợi | TTD trong phiên, tỷ lệ mở-không-quyết, mật độ, recall, ghi tự động, phụ thuộc nguồn xám, tỷ lệ bị báo cáo | Đo đúng triệu chứng; có chỉ số đối trọng |
| Nhóm yêu cầu mới | — | G Onboarding, H Thông báo/mobile, I Tích hợp, PIP-007 kho chuyên môn, PIP-008 trần thread, PLT-020, PLT-021 tuân thủ | Lấp các lỗ hổng phát hiện ở buổi phân tích 29/11 |
| GTM | Chưa chốt (Q3) | SaaS tự phục vụ; tenant 0 là chính team | Quyết định của CPO |
| Cổng | 3 nấc | Thêm **Cổng 0a (pháp lý sơ bộ) + 0b (spike nguồn)** | Không viết PRD xoay quanh một nguồn chưa đo, và không thu dữ liệu trước khi có ý kiến pháp lý |
| Giá | $99 / $199 / $399 | $79 / $199 / $399 + giá VND giả thuyết | Bỏ ràng buộc ACV, thị trường VN |
| Validator | P1, có trong gói Solo | P2, ra khỏi gói | Tập trung lõi |

### 14.1. Sửa ở 3.1 theo review độc lập (29/11/2026)

Review bằng opencode (`hungerg-free`), output thô ở [`reviews/2026-11-29-opencode-prd3-kientruc2.md`](reviews/2026-11-29-opencode-prd3-kientruc2.md). Các điểm đã kiểm chứng và sửa:

| Vấn đề | Sửa ở PRD |
|---|---|
| "Đối thủ" là nhãn chung, sai với khách của tenant khác | LEN-009: xác định theo offer từng dự án |
| Segment học chứa kiểu mở lời nhưng điểm tính trước khi có lời | PIP-022: tách segment xếp hạng / segment học |
| Công thức học PRD ≠ kiến trúc, chia cho 0, đếm trùng | PIP-021: một công thức chuẩn ở Kiến trúc §8 (leave-one-out, baseline dự phòng, đếm theo action) |
| Chỉ số Cổng 2 không đo được | §5 "Đơn vị đo"; PLT-024 nhật ký sự kiện hàng đợi |
| FB "Chỉ dán tay" ở Phụ lục A.2 mâu thuẫn PLT-006 | Sửa A.2 |
| Pháp lý chỉ bắt buộc ở Cổng 2 | PLT-025 + `PRD-NEN-TANG.md` §5 #7: go/no-go trước khi bật nguồn Xám cho khách; Cổng 0 là spike nội bộ |
| `reply_now` làm mặc định; `warm_outreach` không có ngưỡng | `PRD-LENS.md` §5.3 ngưỡng; §8.1 `wait` là mặc định |
| Chủ bài hỏi bị chấm 0 điểm | `PRD-LENS.md` §5.1: chủ bài là tín hiệu hợp lệ |
| Dòng "cần xem xét" vẫn chấp nhận được | §6 bước 7, LEN-012 |
| Trần thread tính lúc chấp nhận; quota outreach chỉ đếm đã đăng | PIP-008 giữ suất lúc hiển thị; PIP-009 đếm cả lượt chưa đăng |
| "ROI" so khác đơn vị; PIP-018 P0 nhưng chỉ ở Growth | §5.3, PIP-018: "hiệu quả chi phí", có ở mọi gói trả phí |
| YouTube: PRD dùng provider, kiến trúc dùng API | Chốt API chính thức |
| Prior P0 nhưng xếp ở Cổng 3; Q10 còn mở | Prior ở Cổng 2, Q10 chốt opt-in |
| Grounding PIP-007 yếu | PIP-007: bắt buộc trích kho cho 3 kiểu mở lời |
| `w_stack` lệch một sự kiện; `w_rules` dùng sai cờ | `PRD-LENS.md` §5.1, `PRD-LENS.md` §5.2 |
| Capture và tiêu đề thread không bị xoá 30 ngày; xoá dữ liệu không theo dõi được | PLT-020, PLT-021 |
| Chi phí vượt trần $0,50 | Trần $1,00 ở beta, $0,50 khi ≥ 10–20 workspace/ngách; mô hình lại ở Kiến trúc §9 |
| 62 P0 | Hạ/gộp còn 57, xây theo 2 đợt (§7.L) |

**Một phát hiện của reviewer không đúng:** bảng chi phí có hai cột là phiên bản 1.0 và 2.0, không phải N=1/N=2; các tỷ lệ phần trăm tính đúng.

### 14.2. Sửa ở 3.2 theo review lần hai (29/11/2026)

Review lần hai ([`reviews/2026-11-29-opencode-review-2-prd31-kientruc21.md`](reviews/2026-11-29-opencode-review-2-prd31-kientruc21.md)) chấm 18/32 mục đã sửa đạt, 14 đạt một phần, và nêu 15 vấn đề còn lại. Đã sửa:

| Vấn đề | Sửa ở PRD |
|---|---|
| Spike Cổng 0 thu dữ liệu trước khi có ý kiến pháp lý | Tách **Cổng 0a (pháp lý sơ bộ)** trước **0b (spike)**; PLT-025, `PRD-NEN-TANG.md` §5 #7: go/no-go trước mọi thu thập Xám |
| Capture nhóm kín không có căn cứ; PPCA chưa chắc đúng mục đích | PLT-011: người dùng xác nhận, riêng tư, thô 7 ngày; PLT-025: PPCA chỉ dùng nếu duyệt đúng mục đích |
| "Phản hồi" tính cả người khác; tỷ lệ bị đẩy cao do đếm sớm | §5 "Đơn vị đo": chỉ tính chính đối tượng; tỷ lệ theo cohort đủ 14 ngày |
| Reply survival là KPI beta nhưng PIP-010 ở P1 | Chuyển sang Cổng 3; beta dùng tỷ lệ sự cố an toàn |
| "Sửa rồi chấp nhận" không làm được | §6 bước 6, 8: soạn nháp khi mở dòng, sửa trước khi chấp nhận |
| PIP-006 không có giá trị | PIP-006: giá trị khởi đầu có version |
| Nóng/ấm chưa định nghĩa | LEN-015 |
| Phiên đầu ≥ 10 dòng không bảo đảm | PIP-028: mục tiêu + trạng thái rỗng |
| PIP-018 thiếu đầu vào | PIP-018: công thức đầy đủ (Kiến trúc §9.5) |
| Trần $1 không bảo đảm khi N nhỏ | §5.2: thực thi bằng ngân sách thu thập theo ngách (Kiến trúc §9.4) |
| YouTube giữ câu trích; xoá không lan ra ngoài; PII chỉ regex | PLT-020, `PRD-NEN-TANG.md` §6, LEN-007 |
| Q5 còn ghi đa dự án là câu hỏi mở | Q5 thu hẹp thành phân quyền agency |

Các mục còn lại (schema, idempotency, công thức độ tin cậy, khoá tính năng, kết nối own-channel) nằm ở Kiến trúc §17.2.

> **Tài liệu kiến trúc đi kèm:** [`KIEN-TRUC-PIPELINE.md`](KIEN-TRUC-PIPELINE.md) và [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md) 3.0 (29/11/2026) — tách từ bản gộp 2.2 theo PRD 3.0. Tài liệu [`NGHIEN-CUU-OSS-VA-DU-LIEU.md`](NGHIEN-CUU-OSS-VA-DU-LIEU.md) viết trước 3.0, chưa có nguồn FB/TikTok/tuyển dụng/thầu.

---

## Phụ lục A — Bối cảnh thị trường & nguồn kiểm chứng

> Giữ nguyên từ PRD 2.0 (kiểm chứng 28/11/2026). **Phải kiểm lại mỗi quý.**
> Truy cập nền tảng (A.2 và A.5 của 3.2) đã chuyển sang [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) Phụ lục A — đó là ràng buộc của nền tảng, không của riêng Pipeline.

### A.1. Đối thủ trực tiếp

| Sản phẩm | Giá | Làm được | Không làm |
|---|---|---|---|
| **Octolens** | $159 / $499 / $1.599 (trả năm) | Đọc Reddit **cả bình luận**; chấm relevance bằng AI; phủ X, Reddit, LinkedIn, Bluesky, DEV, TikTok; refresh theo giờ; API/MCP/webhook; agent ship "top 5 bài nên trả lời" + bản nháp | Không có NBA; không có vòng học từ outcome; không local |
| **Kite** | Free / $100 | Đọc **cả luồng**; đọc luật subreddit; soạn nháp; **đăng** câu đã duyệt; theo dõi phản hồi; ghi lại học được; chạy theo lịch | Đối tượng trung tâm là bài, không phải quyết định; không validator; không CRM; không local |
| **Common Room** | $2.500 (thuộc Zoom từ 2/7/2026) | Account intelligence | Không soạn trả lời công khai |
| **Koala / Warmly / Clay** | $200–1.000 / ~$10k/năm / theo bậc | Website-intent, enrichment | Không đọc cây hội thoại, không soạn trả lời công khai |
| **GummySearch** | **Đã chết** | — | Chết vì không có giấy phép thương mại Reddit, ở ~140k người dùng, gói $48/tháng |
| **Trigify** | **Đã đóng** | — | Đội vào HubSpot 9/2026; nền tảng đóng 22/10/2026 |
| **Nhóm SMB $14–59** | Prowlo $19 · AILeads $14 · Redreach $19 · RedShip $29 · Subreddit Signals $29–59 · Pulse $29–99 · Linkeddit $49 · Threvly $50 · repco $69–89 | Chấm intent, lọc vendor, soạn nháp | Phần lớn không tự đăng bài |
| **Local** | — | vnSocial (VN), KEYPO / 見える化エンジン (JP) — đều là brand-risk listening cho doanh nghiệp | **Chưa tìm thấy** player SMB intent-engagement cho VN/PH *(chưa kiểm chứng)* |

**Hai điểm sửa so với PRD 1.0:**
- Bậc **$19 của Octolens là sai** — đó là listing Capterra cũ. Giá thật $159–1.599.
- Mô tả "chỉ báo theo bài, dừng ở thông báo" **đã lỗi thời** — cả Octolens và Kite đều đọc bình luận và có agent soạn nháp.
### A.2. Bằng chứng nhu cầu — và một nghịch lý

**Nhu cầu có thật:**
- GummySearch đạt ~140.000 người dùng trước khi chết; việc nó đóng sinh ra 8+ sản phẩm thay thế trong vài tuần.
- Agency làm done-for-you cho Reddit thu $5.000–10.000/tháng.
- Ngôn ngữ người dùng khớp đúng nửa đầu của PRD: *"I don't know where the people who need this are posting right now"*; Ask HN 7/2026: cold outreach khối lượng đã ngừng hiệu quả, diễn đàn chuyển đổi tốt nhất.
- Sẵn sàng trả tiền đã được chứng minh: $19–99 cho tool, $5.000 cho done-for-you. **Băng $150–300 đã đông.**

**Nghịch lý (quan trọng hơn):** một phép đo cá nhân công khai (11/2026) đếm thư đến về bình luận HN của một người: **20% là chào hàng năm 2022, 88% năm 2026** — với đúng công thức *"thấy bình luận của bạn + khen + câu hỏi mở + chuyển sang bán"*. *(Phép đo cá nhân, không phải nghiên cứu diện rộng — nhưng hướng khớp với mọi quan sát khác.)*

Hệ quả: khuôn mở lời mà sản phẩm định sinh ra **đã bị người nhận nhận diện**. Đây là lý do:
1. Ưu tiên **local** — nơi khuôn này chưa bị cháy.
2. Định vị bằng **"giúp trước"** phải là thật, không phải khẩu hiệu — nếu câu trả lời vẫn là "khen + hỏi + chuyển", sản phẩm chỉ làm khuôn đó tinh vi hơn, và người nhận sẽ tiếp tục phạt.
3. Đo **NBA hit rate**, không đo số lượng tiếp cận.
### A.3. Nguồn

**Đối thủ:** [octolens.com/pricing](https://octolens.com/pricing) · [octolens.com/skills](https://octolens.com/skills) · [kite.ai/use-cases/find-buyer-conversations](https://kite.ai/use-cases/find-buyer-conversations) · [gummysearch.com/final-chapter](https://gummysearch.com/final-chapter/) · [Zoom mua Common Room](https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai) · [trigify.io](https://www.trigify.io/) · [getkoala.com/pricing](https://www.getkoala.com/pricing) · [redship.io roundup 9/2026](https://redship.io/best-reddit-lead-generation-tools)

**Nền tảng:** [Reddit RSS/API timeline](https://www.medianama.com/2026/10/223-reddit-rss-feeds-public-api-bots/) · [Reddit Data API Terms](https://redditinc.com/policies/data-api-terms) · [Reddit spam policy](https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam) · [X API pricing](https://weirapp.io/blog/twitter-search-api) · [X automation rules](https://help.x.com/en/rules-and-policies/x-automation) · [LinkedIn User Agreement](https://www.linkedin.com/help/linkedin/answer/a1341387) · [LinkedIn thắng ProAPIs 9/2026](https://therecord.media/linkedin-wins-court-order-blocking-mass-scraping) · [Facebook Graph v19](https://developers.facebook.com/blog/post/2024/01/23/introducing-facebook-graph-and-marketing-api-v19/) · [Meta v. Bright Data](https://brightdata.jp/blog/general/meta-dismisses-claim-against-bright-data) · [YouTube quota](https://developers.google.com/youtube/v3/determine_quota_cost) · [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies) · [Hacker News API](https://github.com/HackerNews/API)

**Thị trường:** [phép đo 20%→88%](https://joshstrange.com/2026/11/09/i-saw-your-hn-comment/) · [IndieHackers: 9 founder cùng một nỗi đau](https://www.indiehackers.com/post/i-talked-to-9-founders-this-week-they-were-all-stuck-on-the-same-thing-ece01d4fb8) · [Marketing in the age of slop](https://marketinque.com/questions/marketing-in-the-age-of-slop) · [Octolens thu hẹp định vị sang developers](https://www.linkedin.com/posts/activity-7452259935532429312-QdI1)
---

## Phụ lục B — Ánh xạ ID 2.0 → 3.0

> Chuyển về tài liệu lịch sử: [`archive/07-prd-v3.2.md`](archive/07-prd-v3.2.md) Phụ lục B. Từ 3.3, ID sống trong [`YEU-CAU.md`](YEU-CAU.md) và ba PRD tầng — không giữ bảng ánh xạ nhóm cũ ở tài liệu có hiệu lực.
