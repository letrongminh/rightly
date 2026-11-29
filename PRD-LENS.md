# PRD — Lens (tầng 02 — Customer Intelligence)

**Phiên bản:** 1.0 · **Ngày:** 29/11/2026 · **Trạng thái:** ✅ Có hiệu lực cho **tầng 02** (mở ở Giai đoạn 3)
**Tách ra từ:** [`PRD-PIPELINE.md`](PRD-PIPELINE.md) 3.2 (29/11/2026) — mục *Công thức chấm điểm* (§8 của 3.2) và ba nhóm yêu cầu B, C, J. Nội dung **giữ nguyên**; chỉ đổi nhà và đánh số ID sang `LEN-nnn`.
**Sản phẩm:** **Lens** — tầng **02 — Customer Intelligence** của RIGHTLY.
**Liên quan:** [`PRD.md`](PRD.md) (Radar, tầng 01) · [`PRD-PIPELINE.md`](PRD-PIPELINE.md) (tầng 03) · [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) (nền tảng) · [`KIEN-TRUC-PIPELINE.md`](KIEN-TRUC-PIPELINE.md) §2–§3 (kiến trúc phán đoán) · [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md)

---

## 0. Vị trí trong dòng sản phẩm

Ba tầng nối nhau bằng ba động từ: **Radar quét rộng → Lens lấy nét → Pipeline di chuyển.**

| | **Radar** (tầng 01) | **Lens** (tầng 02) | **Pipeline** (tầng 03) |
|---|---|---|---|
| Tài liệu | [`PRD.md`](PRD.md) | tài liệu này | [`PRD-PIPELINE.md`](PRD-PIPELINE.md) |
| Câu hỏi | Thị trường đang cần gì? | **Ai** đang cần, và **vì sao** đáng nói chuyện? | Nói **gì**, **khi nào**, hiệu quả ra sao? |
| Đầu vào | tín hiệu thô từ nền tảng | tín hiệu thô từ nền tảng | hàng đợi đã chấm của Lens |
| Đầu ra | feed, digest, báo cáo tổng hợp | đối tượng + điểm + lý do + độ tin cậy + hạn dùng | hành động, outcome, vòng học |
| Người dùng | người đọc tín hiệu, ẩn danh | nội bộ sản phẩm, không bán riêng | người bán, đứng tên thật |

**Lens không phải sản phẩm bán riêng.** Nó là tầng hiểu biết nằm giữa: bán được vì nó làm Pipeline đáng tiền. Người dùng không mua "Lens" — họ mua câu trả lời của Pipeline, và Lens là lý do câu trả lời đó đúng.

> **Ranh giới tài liệu:** thương hiệu ở [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md). Thu thập và tầng dữ liệu ở [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md). Soạn lời, NBA và đo hiệu quả ở [`PRD-PIPELINE.md`](PRD-PIPELINE.md).
> **Quy ước trích dẫn:** mọi `§x` trong tài liệu này là **tự tham chiếu**. Trích dẫn chéo phải ghi rõ tên file.

---

## 1. Tóm tắt sản phẩm

Lens biến **tín hiệu thô** thành **đối tượng đã hiểu**. Với mỗi người hoặc tổ chức có dấu hiệu nhu cầu, Lens trả lời bốn câu:

> **Đây là ai · nhu cầu gì · đáng bao nhiêu điểm · tin được đến đâu.**

| Lens trả lời | Bằng cách nào | Pipeline dùng để làm gì |
|---|---|---|
| Đây là ai | gộp bình luận theo người, tách người khỏi tổ chức, chỉ ghi vai trò khi người đó tự nêu | biết mình đang nói với ai |
| Nhu cầu gì | nhãn nhu cầu, câu trích, loại tín hiệu (hỏi giá, so sánh, tìm giải pháp) | chọn kiểu mở lời |
| Đáng bao nhiêu điểm | công thức §5, kèm **lý do đọc được** | xếp hạng hàng đợi |
| Tin được đến đâu | độ tin cậy, mức rủi ro, hạn dùng của quyết định | quyết định có nên hiện ra hay không |

Nguyên tắc nền: Lens **hiểu** chứ không **thuyết phục**. Mọi thứ Lens nói ra phải truy được về một câu trích có thật và một phép tính bằng code.

---

## 2. Vấn đề

Ba nút thắt của người bán B2B được mô tả đầy đủ ở [`PRD-PIPELINE.md`](PRD-PIPELINE.md) §2. Lens chịu trách nhiệm hai nút thắt đầu:

1. **Không biết ai đang cần, ở đâu, lúc nào.** Nhu cầu thật nằm sâu trong bình luận và các nhánh trả lời, không nằm ở tiêu đề bài. Tìm theo từ khoá chỉ vớt được bài của vendor, tin tức và bot.
2. **Tìm được rồi vẫn không quyết được.** Người dùng mở hồ sơ khách tiềm năng rồi thoát ra, vì thiếu một quyết định tự tin: nên nói hay không, nói gì, có bị coi là spam không.

Nút thắt thứ ba — **không biết cái gì hiệu quả** — là của Pipeline: nó cần outcome thật, và Lens chỉ cung cấp đầu vào cho vòng học đó.

Điều Lens **không** giải: người dùng vẫn phải tự quyết định mở lời. Lens đưa ra bằng chứng và mức tin cậy, không đưa ra lệnh.

---

## 3. Nguyên tắc phán đoán

1. **Người thật trước tín hiệu.** Loại bot, spam, vendor, đối thủ đội lốt người hỏi **trước khi** xếp hạng. Bình luận trên kênh **của chính người bán** không bị coi là vendor, nhưng bình luận của chính người bán thì có.
2. **Xếp theo cơ hội bắt chuyện, không theo độ mạnh tín hiệu.** Một tín hiệu yếu nhưng còn nóng và chưa ai trả lời đáng giá hơn một tín hiệu mạnh đã nguội.
3. **Phán đoán phải kèm ba thứ: lý do, độ tin cậy, hạn dùng.** Không có lý do đọc được thì không phải phán đoán, chỉ là con số. Quá hạn dùng thì không hiện.
4. **Tin cậy thấp thì hỏi lại, không tự quyết.** Quyết định yếu vào mục "cần xem xét" và không được chấp nhận nếu người dùng chưa bấm xác nhận.
5. **Không suy đoán ngoài bằng chứng.** Vai trò và tổ chức chỉ ghi khi người đó **tự nêu**. Không ghép hồ sơ người giữa các nền tảng trừ khi họ tự liên kết công khai. Không tìm thêm email, số điện thoại cá nhân.
6. **Đối thủ là theo offer của từng dự án.** Cùng một người có thể là đối thủ của dự án này và là khách của dự án khác — nhãn "đối thủ" không phải nhãn toàn cục.

Nguyên tắc nền tảng (thu thập, ba tầng dữ liệu): [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §2. Nguyên tắc hành động: [`PRD-PIPELINE.md`](PRD-PIPELINE.md) §4.

---

## 4. Hai loại đối tượng

Lens hiểu đúng **hai** thứ, không hơn:

| Đối tượng | Gồm | Bằng chứng tối thiểu |
|---|---|---|
| **Người** (`kind = person`) | người để lại bình luận hoặc bài trong nguồn đã thu thập | câu trích + link + nền tảng + thời điểm |
| **Tổ chức** (`kind = organization`) | doanh nghiệp có dấu hiệu nhu cầu qua sự kiện kích hoạt (tuyển dụng, gói thầu, gọi vốn, doanh nghiệp mới) | kênh liên hệ **công khai của tổ chức** + chuỗi sự kiện |

Người và tổ chức dùng **cùng một bảng** với `kind` phân biệt. Hợp đồng dữ liệu chi tiết: [`KIEN-TRUC-PIPELINE.md`](KIEN-TRUC-PIPELINE.md) §2. Ranh giới dữ liệu cá nhân: [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §5.

Lens **không** tạo hồ sơ công ty từ suy đoán, **không** nối người với tổ chức nếu người đó không tự nêu nơi làm việc, **không** mở rộng sang dữ liệu liên hệ cá nhân.

---
## 5. Công thức chấm điểm

### 5.1. Tín hiệu hội thoại (giữ nguyên PRD 2.0)

```
score = intent × (1 + authority/3) × w_heat × w_open × w_cluster × w_rules × w_learn
```

**Điểm = 0** nếu là bot, spam, vendor, đối thủ **của offer này**, chính người bán, hoặc không liên quan. **Người tự đăng bài hỏi (chủ bài) là tín hiệu hợp lệ**, không bị loại. Chủ kênh chỉ bị loại khi đang tự quảng bá; trên kênh của chính người bán thì bình luận của khách luôn hợp lệ.

| Thành phần | Cách tính |
|---|---|
| **intent** (0–3) | 1 = quan tâm chung; 2 = mô tả vấn đề cụ thể / đang so sánh; 3 = đang tìm mua, có ngân sách/deadline, đang đổi vendor. "Me too" nhận intent của cha **trừ 1** |
| **authority** (0–3) | Chỉ từ vai trò tự nêu: 1 = người dùng cuối; 2 = trưởng nhóm; 3 = người quyết định / chủ doanh nghiệp |
| **w_heat** | Theo lần trả lời mới nhất của nhánh: ≤ 2 ngày ×1,25 · ≤ 7 ×1,10 · ≤ 30 ×0,85 · ≤ 90 ×0,60 · cũ hơn ×0,35 · không rõ ×0,80 |
| **w_open** | Câu hỏi chưa ai trả lời ×1,30 · có < 3 trả lời ×1,10 |
| **w_cluster** | Mỗi "me too" +10%, tối đa ×1,50 |
| **w_rules** | Cộng đồng **cấm tự quảng cáo** (cờ riêng `ads_prohibited`, không phải mọi cộng đồng có rủi ro cao) ×0,85, NBA chuyển thành `reply_help_only` |
| **w_learn** | PIP-021, tính trên **segment xếp hạng** (không có kiểu mở lời), kẹp 0,30–1,60 (đổi tên từ `w_persona`) |

**Điểm của một người** = điểm bình luận cao nhất × (1 + 0,15 × số bình luận liên quan khác, tối đa 3).

### 5.2. Sự kiện kích hoạt *(mới)*

```
org_score = trigger_strength × fit × w_recency × w_stack × w_learn
```

| Thành phần | Cách tính |
|---|---|
| **trigger_strength** (0–3) | 1 = tín hiệu chung (doanh nghiệp mới, gọi vốn); 2 = tuyển vị trí liên quan; 3 = gói thầu/RFP đúng ngách, hoặc tuyển gấp nhiều vị trí liên quan |
| **fit** (0–3) | Mức khớp với ICP của workspace (ngành, quy mô, khu vực), LLM gán nhãn theo mô tả công khai |
| **w_recency** | ≤ 7 ngày ×1,2 · ≤ 30 ×1,0 · ≤ 60 ×0,6 · cũ hơn: loại |
| **w_stack** | `min(1,45; 1 + 0,15 × E_khác)`, với `E_khác` = số sự kiện **khác** (đã dedupe theo mã tin/mã thầu/URL) trên cùng tổ chức trong 60 ngày |

**Hai hàng đợi không trộn điểm trực tiếp.** Hàng đợi hiển thị theo tỷ lệ mặc định 7 hội thoại : 3 sự kiện, người dùng chỉnh được. Số dòng mỗi làn chia theo phương pháp phần dư lớn nhất; làn thiếu thì nhường cho làn kia. Lý do: hai thang điểm đo hai thứ khác nhau.

### 5.3. Ngưỡng hành động *(giá trị khởi đầu, tinh chỉnh bằng dữ liệu Cổng 1)*

| Làn | `act` | `wait` | `skip` |
|---|---|---|---|
| Hội thoại | `score ≥ 2,0` (≈ intent 2 với trọng số trung tính) | `0 < score < 2,0` | `score = 0` |
| Sự kiện | `org_score ≥ 4,0` (≈ tuyển vị trí liên quan × fit khá) — cũng là **ngưỡng của `warm_outreach`** | `0 < org_score < 4,0` | `org_score = 0` |

Độ tin cậy < 0,5 thì `act` chuyển thành **"cần xem xét"**. Thay ngưỡng phải ghi version và chạy lại bộ mẫu đánh giá.

**Nguyên tắc:** LLM chỉ gán nhãn. Mọi phép nhân do code làm. Đổi model không đổi ngưỡng.

---

## 6. Yêu cầu chức năng

**Ưu tiên:** P0 = bắt buộc cho beta · P1 = sau beta · P2 = cân nhắc

> **Trạng thái do máy sinh — không sửa tay trong PRD.** Cột "Trạng thái" lấy từ sổ [`YEU-CAU.md`](YEU-CAU.md). Sửa sổ, rồi chạy `node scripts/docs-sync.mjs`.
> Từ vựng trạng thái: `chưa có` · `một phần` · `đã có` · `đã kiểm` · `hoãn` · `bỏ`.
> **ID bất biến, không tái sử dụng.** Cấp mới: nối vào **cuối dải** `LEN-001`…, kể cả khi yêu cầu cũ đã `bỏ`.
> Yêu cầu thu thập dùng chung: [`PRD-NEN-TANG.md`](PRD-NEN-TANG.md) §7. Yêu cầu hành động: [`PRD-PIPELINE.md`](PRD-PIPELINE.md) §7.

**Mỗi yêu cầu P0 phải có tiêu chí nghiệm thu** trong ticket triển khai trước khi bắt đầu làm.

### A. Đối tượng: người và tổ chức

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| LEN-001 | Gộp bình luận theo người trong cùng nền tảng | P0 | một phần |
| LEN-002 | Vai trò và tổ chức **chỉ khi người đó tự nêu**; không suy đoán | P0 | một phần |
| LEN-003 | **Tổ chức** là một loại đối tượng (cùng bảng với người, `kind = person \| organization`): tên, website, kênh liên hệ **công khai của tổ chức**, chuỗi sự kiện kích hoạt | **P0** | chưa có |
| LEN-004 | Nối người với tổ chức **chỉ khi người đó tự nêu** nơi làm việc | P1 | chưa có |
| LEN-005 | Lịch sử tương tác với đối tượng (đã tiếp cận chưa, kết quả gì) | P0 | chưa có |
| LEN-006 | Ghép người giữa các nền tảng **chỉ khi họ tự liên kết công khai** | P2 | chưa có |
| LEN-007 | **Không** tìm thêm email, số điện thoại cá nhân; che PII xuất hiện trong nội dung: SĐT, email, số giấy tờ (regex) và **tên/địa chỉ của bên thứ ba** (nhận dạng thực thể), có bộ kiểm 200 mẫu, recall SĐT/email ≥ 95% | P0 | chưa có |

### B. Phán đoán

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| LEN-008 | Chấm điểm theo §5, **kèm lý do đọc được** | P0 | một phần |
| LEN-009 | Phân biệt đối thủ đội lốt người hỏi với founder sản phẩm khác nhưng là khách. **"Đối thủ" được xác định theo offer của từng dự án**, không phải nhãn chung: cùng một người có thể là đối thủ của dự án này và là khách của dự án khác | P0 | một phần |
| LEN-010 | Tín hiệu tính bằng code: câu hỏi chưa ai trả lời, cụm me-too, độ nóng theo nhánh, luật cộng đồng | P0 | đã có |
| LEN-011 | Sinh **NBA** từ quyết định (taxonomy `PRD-PIPELINE.md` §8) | P0 | chưa có |
| LEN-012 | **Độ tin cậy** của quyết định; tin cậy thấp thì vào mục "cần xem xét", **không chấp nhận được nếu chưa bấm xác nhận** (`PRD-PIPELINE.md` §6 bước 7) | **P0** (nâng từ P1) | chưa có |
| LEN-013 | **Mức rủi ro** hiển thị: khả năng bị mod xoá, mức độ nhạy cảm của cộng đồng, overlap | **P0** | một phần |
| LEN-014 | **Kết quả kỳ vọng** ("kiểu tín hiệu này có ~x% phản hồi"), lấy từ prior + dữ liệu tenant | P1 | chưa có |
| LEN-015 | Hạn dùng của quyết định: nhánh **nóng** (trả lời mới nhất ≤ 2 ngày) hết hạn sau 72 giờ, **ấm** (≤ 7 ngày) sau 7 ngày, làn sự kiện sau 30 ngày; có trả lời mới thì tính lại và giữ lịch sử phiên bản | P0 | một phần |

### C. GTM knowledge và Validator

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| LEN-016 | Từ ngữ người mua dùng (trích nguyên văn, gom theo tần suất) | P1 | một phần |
| LEN-017 | Phản đối hay gặp; mốc giá thấy được | P1 | một phần |
| LEN-018 | Tổ chức đang nói nhiều / có nhiều sự kiện kích hoạt | P1 | một phần |
| LEN-019 | Validator: sổ cái giả thuyết, truy vấn phản chứng, khoảng trống hai phía | P2 | một phần |
---

## 7. Đo chất lượng phán đoán

Lens **không** sở hữu North Star (của Pipeline ở [`PRD-PIPELINE.md`](PRD-PIPELINE.md) §5.1). Lens chịu trách nhiệm ba thứ, và cả ba đều phải đo được bằng dữ liệu đã lưu:

| Chỉ số | Định nghĩa | Ngưỡng khởi đầu |
|---|---|---|
| **Độ đúng của việc gộp đối tượng** | Tỷ lệ cặp bình luận bị gộp nhầm người / tách nhầm người trên bộ đã gán nhãn tay | Chưa có ngưỡng — chốt ở Cổng 1 trên bộ 300 nhãn |
| **Độ đầy đủ của bằng chứng** | Tỷ lệ quyết định có đủ câu trích + link + thời điểm, đo trên hàng đợi thật | **100%** — thiếu là lỗi, không phải chỉ số |
| **Độ chính xác che PII** | Recall của SĐT/email/tên bên thứ ba trên bộ kiểm 200 mẫu (LEN-007) | Recall SĐT/email **≥ 95%** |

Chỉ số chất lượng của **hành động** (acceptance, mở-không-quyết, hit rate): [`PRD-PIPELINE.md`](PRD-PIPELINE.md) §5.2. Ngưỡng chấm điểm: §5.3 dưới đây.

---

## 8. Bàn giao sang Pipeline

Lens giao cho Pipeline **một hàng đợi đã chấm**, không giao dữ liệu thô. Hợp đồng bàn giao gồm đúng năm trường:

| Trường | Nghĩa | Nếu thiếu |
|---|---|---|
| `score` | điểm theo §5, tính bằng code | không lọt vào hàng đợi |
| `reason` | lý do đọc được, sinh bằng code | không lọt vào hàng đợi |
| `confidence` | độ tin cậy của quyết định | vào mục "cần xem xét", không được chấp nhận nếu chưa xác nhận |
| `risk` | rủi ro cộng đồng, khả năng bị mod xoá | hiện kèm để người dùng thấy trước |
| `expires_at` | hạn dùng theo độ nóng của nhánh | quá hạn thì không hiện |

**Lens không chọn NBA, không soạn lời, không quyết định kênh.** Đó là của Pipeline. Lens cũng không ghi outcome — outcome quay về Pipeline, và chỉ phần dùng cho prior mới chảy ngược lại Lens.

### Ranh giới với Radar

| | Radar | Lens |
|---|---|---|
| Danh tính | ẩn danh, tổng hợp | từng người, từng tổ chức |
| Hiển thị | xu hướng, câu trích ẩn danh, số người | hàng đợi có thứ hạng và lý do |
| Người dùng | bất kỳ ai, không cần tài khoản | người bán có dự án thật |

Nguyên tắc "tầng miễn phí = tổng hợp; tầng trả phí = từng người" ([`PRD.md`](PRD.md) §4) là ranh giới giữa Radar và Lens.

---

## 9. Câu hỏi mở

| # | Câu hỏi | Trả lời khi nào |
|---|---|---|
| L1 | Ghép người giữa các nền tảng (LEN-006, P2) có cần cho beta không, hay chỉ cần khi đã có dữ liệu đủ dày | Trước Cổng 2 |
| L2 | Model embedding tiếng Việt nào cho gom cụm và gán nhãn nhu cầu | Đo trên 200 câu gán nhãn, trước Cổng 1 |
| L3 | Bộ 300 nhãn vàng để đo độ đúng gộp đối tượng do ai gán, gán bao nhiêu lần | Trước Cổng 1 |
| L4 | Ngưỡng `org_score` cho `warm_outreach` có nên khác ngưỡng chấm người | Tinh chỉnh ở Cổng 1 bằng dữ liệu thật |

Yêu cầu tương ứng: `LEN-nnn` trong sổ [`YEU-CAU.md`](YEU-CAU.md).

---
