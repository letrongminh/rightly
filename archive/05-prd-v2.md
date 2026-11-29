# PRD — Demand Signal Agent

**Phiên bản:** 2.0 · **Ngày:** 28/11/2026 · **Trạng thái:** Draft để duyệt
**Thay thế:** PRD 1.0 (PDF 16 trang). Xem §14 để biết những gì đã bị loại bỏ.

---

## 1. Tóm tắt sản phẩm

Demand Signal Agent tìm những người đang **công khai nói ra nhu cầu** trong các luồng thảo luận công khai, rồi trả lời một câu hỏi duy nhất:

> **"Trong 10 phút tới, tôi nên làm gì, với ai, và vì sao?"**

Sản phẩm trả về một **hàng đợi quyết định ngắn** — không phải một dashboard mention. Mỗi dòng là một người, kèm bằng chứng (câu trích, link), lý do xếp hạng, và một **next-best-action (NBA)**. Người dùng chấp nhận, sửa, hoặc bỏ qua. Kết quả được ghi lại trong **pipeline** và quay về huấn luyện lớp phán đoán.

Ba lớp giá trị chồng lên nhau:

| Lớp | Câu hỏi nó trả lời | Đối tượng trung tâm |
|---|---|---|
| **Hàng đợi + NBA** | Hôm nay tôi làm gì? | Quyết định |
| **Validator** | Sản phẩm/dịch vụ này có nhu cầu thật không, mạnh cỡ nào, ai đang hỏi? | Giả thuyết |
| **GTM knowledge** | Người mua dùng từ gì, phản đối gì, chấp nhận mức giá nào, kênh nào ra khách? | Phân khúc |

Cộng thêm lớp dữ liệu **CRM / pipeline** để giữ khách và deal — và đây cũng chính là cơ chế nuôi vòng học.

---

## 2. Vấn đề và người dùng

### 2.1. Vấn đề

Người bán B2B nhỏ có nhu cầu thật đang nằm rải rác trong hội thoại công khai, nhưng có ba nút thắt nối tiếp:

1. **Không biết ai đang cần, ở đâu, lúc nào.** Nhu cầu thật nằm sâu trong bình luận và các nhánh trả lời, không nằm ở tiêu đề bài. Tìm theo từ khoá chỉ vớt được bài của vendor, tin tức và bot.
2. **Tìm được rồi vẫn không quyết được.** Người dùng mở hồ sơ khách tiềm năng rồi thoát ra — không phải vì thiếu thông tin, mà vì **thiếu một quyết định tự tin**: nên nói hay không, nói gì, có bị coi là spam không.
3. **Không biết cái gì hiệu quả.** Gần như không ai đo được kiểu người nào, kiểu mở lời nào thật sự ra khách.

### 2.2. Người dùng mục tiêu

**ICP chính:** người bán **đứng tên thật**, bán sản phẩm/dịch vụ B2B có **giá trị hợp đồng ≥ $2.000** — tư vấn, triển khai AI/automation, agency retainer, phần mềm on-prem, dịch vụ chuyên môn.

Chọn ICP theo **ACV, không theo loại sản phẩm**. Lý do: kênh này cho ~1–2 deal/tháng/người dùng (xem §5.3). Con số đó chỉ biện minh được chi phí khi mỗi deal đủ lớn. Với sản phẩm $29/tháng, kênh này không đóng được về mặt toán.

**Không phải ICP ở v1:** SaaS tiêu dùng giá thấp; người bán ẩn danh; đội sales doanh nghiệp lớn (đã có CRM + data provider).

### 2.3. Thị trường

Ưu tiên **local trước, toàn cầu sau** — vì cả lý do thị trường lẫn lý do dữ liệu:

| Thị trường | Vì sao ưu tiên |
|---|---|
| **Việt Nam** | Chưa có tool SMB nào làm intent-engagement; cộng đồng local (Voz, Tinhte, Viblo) dễ truy cập, chưa bị cào; team có sẵn domain + model tiếng Việt |
| **Nhật** | Cộng đồng Zenn, Qiita truy cập mở; ít tool nước ngoài phục vụ tiếng Nhật tử tế; ACV cao |
| **Philippines** | Tiếng Anh nhưng ít bị chào hàng hơn thị trường US |
| **Toàn cầu (EN)** | Làm sau. Thị trường đã bão hoà và người nhận đã nhận diện rõ khuôn "thấy bình luận của bạn + khen + hỏi" |

### 2.4. Việc người dùng cần làm

| Việc | Tần suất | Hiện họ làm thế nào |
|---|---|---|
| Biết hôm nay nên nói chuyện với ai | Hằng ngày | Lướt tay Reddit/X/nhóm; công cụ cảnh báo từ khoá (nhiễu, trễ) |
| Mở lời đúng ngữ cảnh, không bị mod xoá | Mỗi người | Viết tay hoặc ChatGPT; câu dễ lặp khuôn |
| Biết kênh/kiểu người nào thật sự ra khách | Hằng tuần | Gần như không đo |
| Giữ được pipeline và theo dõi deal | Liên tục | Bảng tính, hoặc CRM nặng không ai cập nhật |

---

## 3. Định vị và khác biệt

### 3.1. Định vị

> **Lớp quyết định cho việc bán hàng qua hội thoại công khai.**
> Không phải công cụ theo dõi mention. Không phải máy gửi tin tự động.

### 3.2. Đối tượng trung tâm là **quyết định**, không phải bài đăng

Đây là khác biệt cốt lõi, và là lý do UX có thể thắng mà không cần tạo category mới:

| | Công cụ monitoring / alert | Sản phẩm này |
|---|---|---|
| Đơn vị trung tâm của UI | Một mention / một bài | Một **quyết định**: nên làm gì, với ai, lúc này |
| Câu hỏi người dùng trả lời | "Có ai nhắc đến tôi không?" | "Trong 10 phút tới tôi nên làm gì?" |
| Kết thúc một phiên | Đã **đọc** xong | Đã **quyết** xong |
| Thước đo thành công | Coverage, số mention | **Thời gian tới quyết định**, tỷ lệ chấp nhận NBA |

### 3.3. Bối cảnh cạnh tranh (đã kiểm chứng 28/11/2026)

Thị trường đã có sản phẩm tốt. Không được viết PRD dựa trên mô tả sai về họ.

| Sản phẩm | Giá | Làm được gì | Khe của chúng ta |
|---|---|---|---|
| **Kite** | Free / $100 | Đọc cả luồng, đọc luật subreddit, soạn nháp, đăng bài đã duyệt, theo dõi phản hồi | Đối tượng trung tâm là **bài**, không phải quyết định. Không có validator, không có CRM, không có local market |
| **Octolens** | $159–1.599 | Phủ X/Reddit/LinkedIn/Bluesky/DEV/TikTok, AI relevance, refresh theo giờ, API/MCP | Là monitoring + alert. Không có NBA, không có vòng học từ outcome, không phục vụ local |
| **GummySearch** | Đã chết | — | Chết vì không có giấy phép API Reddit. **Đây là bài học về kiến trúc dữ liệu** |
| Nhóm $14–59 | — | Chấm intent, lọc vendor, soạn nháp | Commodity hoá phần discovery |

**Kết luận chiến lược:** discovery là **mặc định phải có**, không phải lợi thế. Lợi thế nằm ở **chất lượng quyết định + vòng học từ kết quả thật + độ sâu dữ liệu local**. Ba thứ đó không copy được bằng cách thêm một prompt.

---

## 4. Nguyên tắc sản phẩm

1. **Đọc cả cây hội thoại, không chỉ bài đăng.** Điểm vào có thể là một bình luận sâu trong luồng có tiêu đề không liên quan.
2. **Người thật trước tín hiệu.** Loại bot, spam, vendor, chủ kênh, và đối thủ đội lốt người hỏi **trước khi** xếp hạng.
3. **Xếp theo cơ hội bắt chuyện, không theo độ mạnh tín hiệu.** Ưu tiên câu hỏi chưa ai trả lời, nhánh còn nóng, cộng đồng cho phép tham gia.
4. **Giúp trước, công khai trước, nhắn riêng sau.** Chỉ mở gợi ý nhắn riêng khi người đó đã phản hồi. Mọi câu có nhắc sản phẩm phải nói rõ mình là người làm ra nó.
5. **LLM gán nhãn, code đếm và xếp hạng.** Kết quả kiểm tra được; đổi model không đổi chuẩn.
6. **Học từ kết quả thật.** Mỗi lần chấp nhận, bỏ qua, được phản hồi, có cuộc gọi, có deal, hay "sai người" đều quay lại điều chỉnh trọng số.
7. **Chỉ dữ liệu công khai, người dùng luôn là người bấm gửi.** Không có API đăng bài hay gửi tin.
8. **Quyết định thay vì thông tin.** Một tính năng không rút ngắn được thời gian tới quyết định thì là nhiễu.

---

## 5. Mục tiêu và chỉ số

### 5.1. North Star

> **Số next-best-action được chấp nhận VÀ có phản hồi thật, mỗi tuần, trên mỗi người dùng.**

Một con số, gộp đúng cả hai vế "chọn nhanh" và "hiệu quả".

### 5.2. Chỉ số theo dõi

| Chỉ số | Định nghĩa | Mục tiêu beta |
|---|---|---|
| **TTD** (time-to-decision) | Trung vị thời gian từ lúc tín hiệu vào hàng đợi → lúc người dùng chấp nhận/bỏ qua | < 5 phút |
| **NBA acceptance** | Số NBA được chấp nhận / số NBA được gợi ý | ≥ 40% |
| **NBA hit rate** | Số NBA có phản hồi / số NBA được chấp nhận | ≥ 15% |
| **Top-10 precision** | Trong 10 dòng đầu, số người được người dùng đánh giá "đáng trả lời" | ≥ 6/10 |
| **Reply survival 24h** | Câu trả lời công khai không bị mod xoá sau 24 giờ | ≥ 90% |
| **Week-4 retention** | Người dùng còn xử lý hàng đợi ở tuần thứ 4 | ≥ 40% |
| **Cost/tenant/day** | Chi phí LLM + API phân bổ cho một tenant | ≤ $0,50 |
| **Overlap rate** | % tín hiệu được gợi ý cho ≥2 tenant cùng phân khúc | Theo dõi, **không đặt trần** |

### 5.3. Vì sao ICP phải có ACV ≥ $2.000 — phép tính

```
~150 lượt tiếp cận/tháng (đã bị giới hạn theo nền tảng)
→ ×15% có phản hồi        ≈ 22 cuộc
→ ×50% thành hội thoại    ≈ 11
→ ×10–20% thành deal      ≈ 1–2 deal/tháng
```

1–2 deal/tháng biện minh cho phí sản phẩm chỉ khi mỗi deal ≥ $2.000. Đây là ràng buộc **toán học**, không phải sở thích.

---

## 6. Luồng người dùng chính

**1. Thiết lập (5 phút).** Nhập: bán gì, cho ai, đối thủ/cách làm thay thế, thị trường, nền tảng. Hệ thống sinh bộ truy vấn tìm luồng theo từng nền tảng và ngôn ngữ; người dùng duyệt hoặc sửa.

**2. Thu thập nền (tự động, liên tục).** Hệ thống tìm điểm vào, lọc nhanh bằng LLM, bung sâu các luồng đáng giá, quét lại luồng sau 6/24/72 giờ, chấm, và xếp hàng đợi. *Người dùng không thấy bước này.*

**3. Hàng đợi hằng ngày — điểm chạm chính.** Mỗi ngày một danh sách ngắn (mặc định 10, tối đa theo gói). Mỗi dòng: người, vai trò/tổ chức tự nêu, nỗi đau, câu trích, độ nóng, **lý do xếp hạng**, **NBA**, cảnh báo luật cộng đồng.

**4. Xem ngữ cảnh.** Mở một dòng: thấy nhánh hội thoại (bài gốc + chuỗi cha), lý do xếp hạng đầy đủ, những người "me too" cùng nhánh, và lịch sử đã tương tác với người này (nếu có).

**5. Quyết định.** Ba lựa chọn: **Chấp nhận NBA** / **Sửa rồi chấp nhận** / **Bỏ qua (kèm lý do 1 cú bấm)**. Bỏ qua có lý do là dữ liệu học, không phải thao tác vứt đi.

**6. Thực thi.** Mở câu trả lời đã soạn (2–3 phương án, bám đúng một chi tiết riêng của người đó, cùng ngôn ngữ với bình luận gốc). Kiểm tra lặp khuôn chạy **trước khi** cho copy. Người dùng tự đăng.

**7. Ghi kết quả — 1 cú bấm.** Sau khi gửi: `Đã gửi`. Về sau: `Họ phản hồi` / `Có cuộc gọi` / `Có deal` / `Sai người` / `Không phản hồi`. Đây là thao tác quan trọng nhất trong toàn bộ sản phẩm.

**8. Pipeline.** Người và deal nằm trong pipeline nhẹ: `Mới → Đã tiếp cận → Đang trao đổi → Cuộc gọi → Deal / Mất`. Không cần nhập lại gì — trạng thái chảy từ bước 7.

**9. Tổng kết tuần.** Kênh/kiểu người/loại tín hiệu nào ra kết quả; tổ chức nào đang nói nhiều; từ ngữ người mua dùng; phản đối hay gặp; mốc giá thấy được.

**10. Validator (khi cần).** Gom tín hiệu theo giả thuyết: "có bao nhiêu người thật đang mô tả đúng vấn đề này, ở đâu, mạnh cỡ nào" — kèm truy vấn phản chứng.

---

## 7. Yêu cầu chức năng

**Trạng thái:** `Chưa có` · `Prototype (worker)` · `Prototype (v3)` · `Đã có`
**Ưu tiên:** P0 = bắt buộc cho beta · P1 = sau beta · P2 = cân nhắc

### A. Signal — thu thập và cấu trúc

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| A1 | Tìm điểm vào ở **cả bài đăng lẫn bình luận** | P0 | Prototype (worker): HN, X. Reddit/YouTube mới ở mức bài/video |
| A2 | Lọc nhanh bằng LLM; chỉ bung sâu các luồng đáng giá (mục tiêu ~20%, tối thiểu 5) | P0 | Prototype (worker) |
| A3 | Bung đủ cây: Reddit cả nhánh ẩn + "continue this thread"; X cả conversation + quote; YouTube đủ trả lời | P0 | Prototype (worker), chưa chạy API thật |
| A4 | Quét lại sau 6/24/72 giờ, chỉ chấm bình luận mới | P0 | Prototype (worker) |
| A5 | Đọc luật cộng đồng và gắn mức rủi ro | P0 | Prototype (worker), Reddit only |
| A6 | Dán luồng thủ công từ LinkedIn/Facebook/Threads/TikTok; LLM tách thành bình luận | P0 | Prototype (v3) |
| A7 | Gắn nhãn `market` (global/vn/jp/ph) và `lang` cho mọi tín hiệu | P0 | Chưa có |
| A8 | Nguồn local: Voz, Tinhte, Viblo, Zenn, Qiita, Pantip | P1 | Chưa có |
| A9 | Giữ liên kết nguồn + nội dung gốc để kiểm tra được | P0 | Đã có (worker) |

### B. Person

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| B1 | Gộp bình luận theo người trong cùng nền tảng | P0 | Prototype (worker) |
| B2 | Vai trò và tổ chức **chỉ khi người đó tự nêu**; không suy đoán | P0 | Prototype (worker) |
| B3 | Ghép người giữa các nền tảng **chỉ khi họ tự liên kết công khai** | P2 | Chưa có |
| B4 | Lịch sử tương tác với người này (đã trả lời chưa, kết quả gì) | P0 | Chưa có |

### C. Decision — lớp phán đoán

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| C1 | Chấm điểm theo công thức §8, **kèm lý do đọc được** | P0 | Prototype (worker): có điểm, thiếu lý do |
| C2 | Phân biệt đối thủ đội lốt người hỏi với founder sản phẩm khác nhưng là khách | P0 | Prototype (worker): prompt + regex |
| C3 | Tín hiệu tính bằng code: câu hỏi chưa ai trả lời, cụm me-too, độ nóng theo nhánh, luật cộng đồng | P0 | Đã có (worker) |
| C4 | Sinh **NBA** từ quyết định (taxonomy §9) | P0 | Chưa có (chỉ có câu `action` tĩnh) |
| C5 | Độ tin cậy của quyết định, và hành vi khi tin cậy thấp (đưa vào "cần xem xét") | P1 | Chưa có |
| C6 | Hạn dùng của quyết định (tín hiệu cũ thì tự xuống hạng) | P0 | Một phần (§8 heat) |

### D. Action — NBA và soạn lời

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| D1 | 2–3 phương án trả lời công khai, bám đúng **một chi tiết riêng** của người đó | P0 | Prototype (v3): chỉ 1 phương án |
| D2 | Cùng ngôn ngữ với bình luận gốc | P0 | Prototype (v3) |
| D3 | Kiểm tra lặp khuôn **trước khi copy**: độ giống với câu đã gửi, tỷ lệ kết thúc bằng câu hỏi, tỷ lệ giúp/chào | P0 | Prototype (worker CLI); v3 chưa có |
| D4 | Bắt buộc nói rõ là người làm sản phẩm khi có nhắc sản phẩm | P0 | Prototype (v3, trong prompt — cần kiểm chứng) |
| D5 | Gợi ý nhắn riêng **chỉ mở** sau khi người đó phản hồi | P0 | Chưa có |
| D6 | Slot, thời gian nghỉ, giới hạn mỗi ngày theo nền tảng | **P0** | **Chưa có — 0 dòng code** |
| D7 | Theo dõi câu trả lời còn sống/bị xoá sau 24 giờ | P1 | Prototype (worker, Reddit, chạy tay) |

### E. Outcome và CRM

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| E1 | Ghi kết quả **1 cú bấm** trong hàng đợi (không CLI) | **P0** | **Chưa có** — hiện chỉ có lệnh CLI |
| E2 | Pipeline nhẹ: Mới → Đã tiếp cận → Đang trao đổi → Cuộc gọi → Deal/Mất | P0 | Chưa có |
| E3 | Trạng thái pipeline tự chảy từ kết quả, không nhập lại | P0 | Chưa có |
| E4 | Giá trị deal (tuỳ chọn) và lý do thắng/thua (danh sách chọn, không free-text) | P1 | Chưa có |
| E5 | Person 360: mọi tương tác với một người trên một màn hình | P1 | Chưa có |
| E6 | **Ranh giới CRM:** mọi trường phải hoặc engine tự điền, hoặc NBA cần đến | P0 | Nguyên tắc thiết kế |

### F. Learning

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| F1 | Điều chỉnh trọng số theo phân khúc `persona × tín hiệu × kênh × market` | P0 | Prototype (worker), cần ≥3 outcome/segment |
| F2 | Hiển thị bằng chứng học: "kiểu người X phản hồi gấp N lần kiểu Y" | P1 | Chưa có |
| F3 | Học từ **bỏ qua có lý do**, không chỉ từ outcome dương | P1 | Chưa có |
| F4 | Chống overfit: trọng số kẹp trong khoảng 0,3–1,6 | P0 | Prototype (worker) |

### G. Validator

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| G1 | Sổ cái theo giả thuyết: số tín hiệu thật, số người, số tổ chức, theo thời gian | P1 | Prototype (v3) |
| G2 | Truy vấn phản chứng bắt buộc (tìm bằng chứng nhu cầu **không** tồn tại) | P1 | Prototype (v3, mới ở mức prompt) |
| G3 | Khoảng trống hai phía: nhu cầu chưa được đáp vs nguồn cung chưa ai cần | P1 | Prototype (v3) |
| G4 | Lịch sử qua các vòng (round history) | P1 | Prototype (v3) |

### H. GTM knowledge

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| H1 | Từ ngữ người mua dùng (trích nguyên văn, gom theo tần suất) | P1 | Prototype (v3) |
| H2 | Phản đối hay gặp | P1 | Prototype (v3) |
| H3 | Mốc giá thấy được trong hội thoại | P1 | Prototype (v3) |
| H4 | Kênh ưu tiên theo kết quả thật (không theo cảm tính) | P1 | Chưa có |
| H5 | Tổ chức đang nói nhiều nhất, theo dòng thời gian | P2 | Prototype (v3, một phần) |

### I. Nền tảng (phi chức năng)

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| I1 | **Ứng dụng web host, có đăng nhập và lưu trữ bền vững** | **P0** | **Chưa có — đây là khoảng cách lớn nhất** |
| I2 | Đồng bộ đa thiết bị | P1 | Chưa có |
| I3 | Chi phí LLM/API trên mỗi tenant trong trần cho phép | P0 | Chưa có |
| I4 | Trạng thái ghi nguyên tử, chạy lại không tạo bản trùng | P0 | Đã có (worker) |
| I5 | Mọi mục trong hàng đợi có link tới đúng bình luận + câu trích nguyên văn + lý do | P0 | Một phần |

---

## 8. Công thức chấm điểm (bản chuẩn duy nhất)

> PRD 1.0 có **hai phiên bản khác nhau** của công thức (tr.6 và tr.12), cho kết quả khác nhau. Đây là bản duy nhất có hiệu lực, khớp với code hiện tại.

```
score = intent × (1 + authority/3) × w_heat × w_open × w_cluster × w_rules × w_persona
```

**Điểm = 0** nếu là bot, spam, vendor, đối thủ, chủ kênh, hoặc không liên quan.

| Thành phần | Cách tính |
|---|---|
| **intent** (0–3) | 1 = quan tâm chung; 2 = mô tả vấn đề cụ thể / đang so sánh; 3 = đang tìm mua, có ngân sách/deadline, đang đổi vendor. Người viết "me too" nhận intent của bình luận cha **trừ 1** |
| **authority** (0–3) | Chỉ từ vai trò người đó tự nêu: 1 = người dùng cuối; 2 = trưởng nhóm; 3 = người quyết định / chủ doanh nghiệp |
| **w_heat** | Theo **lần trả lời mới nhất của nhánh**: ≤2 ngày ×1,25 · ≤7 ×1,10 · ≤30 ×0,85 · ≤90 ×0,60 · cũ hơn ×0,35 · không rõ ×0,80 |
| **w_open** | Câu hỏi chưa ai trả lời ×1,30 · có <3 trả lời ×1,10 |
| **w_cluster** | Mỗi bình luận "me too" bên dưới +10%, tối đa 5 → ×1,50 |
| **w_rules** | Cộng đồng cấm tự quảng cáo ×0,85, và NBA tự chuyển thành "chỉ trả lời giúp" |
| **w_persona** | Học từ outcome, áp dụng khi ≥3 outcome cho phân khúc; kẹp 0,30–1,60 |

**Điểm của một người** = điểm bình luận cao nhất của họ × (1 + 0,15 × số bình luận liên quan khác, tối đa 3).

**Nguyên tắc:** LLM chỉ gán nhãn (`intent`, `authority`, `persona`, `human`, `relation`). Mọi phép nhân do code làm. Đổi model không được đổi ngưỡng.

---

## 9. NBA — taxonomy

Mỗi quyết định ánh xạ tới **một** NBA. Đây là danh sách đóng; thêm loại mới phải sửa PRD.

| NBA | Khi nào | Người dùng làm gì |
|---|---|---|
| `reply_now` | Câu hỏi chưa ai trả lời, nhánh còn nóng | Đăng ngay |
| `reply_help_only` | Cộng đồng cấm quảng cáo | Trả lời giúp, **không** nhắc sản phẩm |
| `reply_to_parent` | Nhiều người "me too" dưới một bình luận | Trả lời bình luận gốc |
| `reply_switch` | Đang than phiền về công cụ họ dùng | Trả lời về đúng vấn đề đó |
| `wait` | Nhánh nguội / đã có câu trả lời tốt / chưa đủ tín hiệu | Để lại, hệ thống quét lại |
| `dm_after_reply` | Người đó **đã** phản hồi | Mở nhắn riêng |
| `skip` | Vendor, đối thủ, sai người, sai thị trường | Bỏ qua (kèm lý do) |

---

## 10. Nguồn dữ liệu

**Thứ tự ưu tiên:** API chính thức → nhà cung cấp có giấy phép → người dùng dán. **Không cào, không tài khoản giả, không đăng nhập hộ.**

| Nền tảng | Truy cập | Trạng thái pháp lý (28/11/2026) | Beta |
|---|---|---|---|
| **HN** | Algolia + official API, miễn phí, có cả bình luận | Sạch | **v1** |
| **YouTube** | Data API v3, 10.000 quota/ngày; `search.list` giới hạn 100 call/ngày | Sạch, nhưng **buộc xoá/refresh dữ liệu trong 30 ngày** | **v1** |
| **Local (Voz, Tinhte, Viblo, Zenn, Qiita, Pantip)** | Trang/API công khai | Cần kiểm từng trang | **v1** |
| **Reddit** | Data API OAuth | RSS tắt 13/11/2026; public API chết 3/2027; thương mại = hợp đồng doanh nghiệp | **v2 — workstream giấy phép** |
| **X** | API v2 | ~$0,005/lượt đọc; tìm gần chỉ 7 ngày | **v2 — sau khi có trần chi phí** |
| **LinkedIn, Facebook, Threads, TikTok** | **Dán tay** | Cấm cào; LinkedIn vừa có phán quyết 9/2026 | v1 (dán tay) |

**Nguyên tắc dữ liệu:** mỗi nền tảng là một adapter có 4 hàm (`enabled`, `seeds`, `expand`, `refresh`). Thêm nền tảng = thêm adapter, không sửa lõi.

### 10.1. Cơ chế thu thập: tự chủ hay thuê — **quyết định D1**

Xây lớp crawl từ đầu tốn nhiều tuần, mà rủi ro lớn nhất của sản phẩm **không phải** là crawl — mà là **UX của lớp quyết định** chưa từng được kiểm chứng với người dùng thật.

**Bản đầu của D1 tách "tự chủ nguồn miễn phí" và "thuê nguồn khó". Sửa lại:** ở giai đoạn MVP, chi phí kỹ thuật lớn hơn chi phí dữ liệu rất nhiều, và **mỗi nguồn tự viết là một bộ auth + rate limit + output schema phải bảo trì riêng**. Renting cả những nguồn miễn phí là đánh đổi đúng, vì cái mua được không phải dữ liệu mà là **số bề mặt tích hợp phải quản**.

> **MVP: dùng MỘT nhà cung cấp (Apify) cho mọi nguồn cần auth hoặc nhiều bước.** Giữ nguyên đường không cần auth và đã có code.

#### Hai nhóm nguồn

| Nhóm | Nguồn | Cơ chế ở MVP | Vì sao |
|---|---|---|---|
| **Không cần provider** | **HN** | Giữ code hiện tại (Algolia / API chính thức) | Là **một GET**, không key, không hoá đơn. Chuyển sang provider là **thêm** cấu hình chứ không bớt |
| **Qua một provider** | **Reddit, X, YouTube, VOZ/Tinhte, web nói chung** | **Apify** | Một token, một SDK, một hoá đơn, một mô hình lỗi/retry/hạn mức, một cách chuẩn hoá output |
| **Không có đường** | LinkedIn, Facebook | Dán tay | Không có cách hợp pháp |
| **Để sau** | Bluesky, Mastodon | Tự chủ (WebSocket/stream) | Miễn phí nhưng khác mô hình request–response; làm sau khi UX đã chạy |

#### Vì sao thuê cả YouTube dù đang miễn phí

Đây là chỗ dễ tranh luận nhất, nên tính rõ:

| | Dùng API chính thức | Dùng actor qua Apify |
|---|---|---|
| Công dựng adapter | Tạo project Google Cloud + key + đọc quota + xử lý trần `search.list` (100 call/ngày) | ~1 giờ, vì adapter Apify đã có cho Reddit/X |
| Chi phí | $0 tới hạn mức | $0,20–0,50 / 1.000 bình luận |
| Corpus v1 (~2.000 bình luận) | $0 | **≈ $0,70** |
| Sản xuất (2.000/ngày) | $0 | **≈ $21/tháng** |
| Khám phá | Kém (trần `search.list`) | Tốt hơn |

Ở mức $0,70 cho corpus v1 và ~$21/tháng khi vận hành, khoản tiết kiệm **không đáng đổi lấy một bộ tích hợp thứ hai**. Chuyển sang chính thức khi volume tăng — xem điều kiện bên dưới.

#### Hệ quả: tập trung rủi ro vào một nhà cung cấp

Dùng một provider cho mọi nguồn có ba lợi ích (ít bề mặt, một hoá đơn, đổi actor nhanh) và **một rủi ro mới phải quản**:

| Rủi ro | Cách giảm |
|---|---|
| Tài khoản provider bị tạm ngưng → **sản phẩm dừng** | Giữ **đường không cần provider** (HN) chạy độc lập. Đây không phải nguồn tốt nhất nhưng là đường sống |
| Một actor hỏng → mất một nguồn | Mỗi nguồn có **2 actor dự phòng** đã kiểm; đổi bằng cấu hình |
| Hoá đơn gộp → mất khả năng thấy nguồn nào đắt | Bắt buộc ghi `origin` + `costPerResult` **mỗi lần chạy actor** vào `cost_event` |
| Chính sách provider đổi | Adapter interface cho phép thay bằng provider khác hoặc tự xây |

#### Chọn actor — danh sách kiểm

Không phải actor nào cũng dùng được. Kiểm trước khi cam kết:

- [ ] **Không yêu cầu đăng nhập / cookie phiên** → loại ngay (PRD cấm)
- [ ] Giá theo kết quả hay theo compute? Suy ra **$/1.000 kết quả thực tế**
- [ ] Ai bảo trì: Apify duy trì hay cộng đồng? Ngày sửa lần cuối? Số người dùng?
- [ ] Output có **cả cây bình luận** (parent–child) hay chỉ danh sách phẳng?
- [ ] Có trả được **delta** (chỉ mới từ T) không?
- [ ] Có cần proxy riêng (phát sinh chi phí)?
- [ ] README có ghi chú pháp lý / ToS không?

#### Điều kiện hạ cấp chi phí (quay về tự chủ)

Thuê là tạm. Chuyển khi **một trong** các điều sau đúng:

| Kích hoạt | Chuyển sang |
|---|---|
| **YouTube > 100.000 bình luận/tháng** | API chính thức (miễn phí tới hạn mức) |
| Chi phí provider > 15% doanh thu | Tự xây cho nguồn đắt nhất |
| Provider tăng giá > 2× hoặc đổi điều khoản | Nhà cung cấp khác (đổi adapter) |
| Đàm phán giấy phép Reddit thành công | Adapter chính thức |
| Cần delta mà actor không có | Tự xây cho nguồn đó |

**Ngưỡng YouTube 100k/tháng** là điểm mà $0,35/1.000 bắt đầu đáng để làm một adapter thứ hai (~$35/tháng tiết kiệm). Dưới ngưỡng đó, công bảo trì lớn hơn khoản tiết kiệm.

#### Ba tầng nhà cung cấp — không được lẫn

Đây là chỗ dễ hiểu sai nhất: **"cào được" và "được phép dùng" là hai chuyện khác nhau.**

| Tầng | Ví dụ | Bạn nhận được | Bạn **không** nhận được |
|---|---|---|---|
| **Nền tảng cào / marketplace** | **Apify**, Bright Data scraper API | Dữ liệu nhanh, nhiều nền tảng, giá theo kết quả | Không có giấy phép nội dung. **Bạn** là bên chịu trách nhiệm tuân thủ điều khoản nền tảng |
| **Nhà cung cấp có hợp đồng** | Cision, Muck Rack, Datastreamer | Hợp đồng, SLA, bồi thường ở mức nhất định | Vẫn **không** được bán lại nội dung — hợp đồng của họ cũng cấm redistribute |
| **Nguồn mở chính thức** | HN, YouTube API, Bluesky Jetstream, Mastodon | Quyền truy cập rõ ràng | Không có gì — nhưng không cần |

**Không nhà cung cấp nào bán được quyền đối với nội dung của người dùng.** Quyền đó thuộc về tác giả, và bị điều khoản nền tảng chi phối. Kể cả nhà cung cấp doanh nghiệp cũng ghi rõ trong hợp đồng là họ **không chịu trách nhiệm** với dữ liệu bên thứ ba và nền tảng có thể rút nội dung bất cứ lúc nào.

#### Vì thế, ba quy tắc sử dụng dữ liệu bên thứ ba

1. **Chỉ hiển thị trích dẫn ngắn + link tới nguồn gốc + kết quả phán đoán.** Không xuất bản hàng loạt nội dung thô, không cho export toàn văn. Đây là khác biệt giữa "công cụ phân tích" và "kho phát tán nội dung".
2. **Mỗi tín hiệu phải mang `origin` + `license_note`.** Có nguồn gốc thì mới (a) xoá được theo nguồn khi điều khoản thay đổi, (b) biết dữ liệu nào phụ thuộc hợp đồng nào.
3. **Không đăng nhập, không cookie phiên, không tài khoản giả** — kể cả khi nhà cung cấp bên thứ ba làm được. Nếu một actor yêu cầu cookie phiên, đó là rủi ro bạn đang mua, không phải tính năng.

#### Chi phí — không phải nút thắt

Giá thị trường 28/11/2026: Apify tính theo kết quả, ví dụ **$0,25 / 1.000 bình luận Reddit** (actor lấy cả cây bình luận), $3 / 1.000 trang cho tìm kiếm. Gói Apify từ Free ($5/tháng) tới Business $999/tháng, compute $0,13–0,20/CU. Bright Data bán theo endpoint.

Hệ quả: một corpus 100.000 bình luận ≈ **$25**. Chi phí thuê dữ liệu **cùng bậc** với chi phí LLM ($0,10–0,25/tenant/ngày), không phải bội số. Vì vậy thuê dữ liệu không phá kinh tế đơn vị — **miễn là dùng chung** (một lần thuê phục vụ nhiều tenant).

#### Rủi ro đặc thù của provider — **quét lại tăng dần**

Kiến trúc cần "quét lại sau 6/24/72 giờ, chỉ lấy bình luận mới". Phần lớn actor trả **snapshot toàn bộ**, không cho "cái gì mới từ thời điểm T". Hệ quả: chi phí quét lại bằng chi phí lần đầu.

Cách xử lý ở v1: chấp nhận nhịp quét lại thưa hơn cho nguồn qua provider (24h/72h thay vì 6h), và dedupe bằng `content_hash`. Không giả vờ có độ mới mà mình không trả tiền cho.

**Ràng buộc cần xử lý trong kiến trúc:**
- YouTube: chính sách 30 ngày xung đột với cửa sổ "độ nóng" 90 ngày → phải có cơ chế làm mới hoặc chỉ giữ aggregate.
- Reddit/X: là **workstream pháp lý**, không phải việc code. Bắt đầu ngay, đừng để chặn v1.

---

## 11. Gói giá (giả thuyết — kiểm chứng ở cổng 2)

Đơn vị tính giá: **số quyết định/ngày** + **số dự án** — vì đó là thứ người dùng thấy giá trị và cũng là thứ tạo chi phí.

| Gói | Giá/tháng | Gồm |
|---|---|---|
| Free | $0 | 1 dự án, 10 quyết định/ngày, HN + YouTube + dán tay, NBA 1 phương án |
| **Solo** | **$99** | 1 dự án, 40/ngày, NBA 2–3 phương án, kiểm tra lặp khuôn, **CRM + pipeline**, validator cơ bản |
| **Growth** | **$199** | 3 dự án, 100/ngày, vòng học, GTM knowledge, local market, export |
| **Team** | **$399** | 5 người dùng, pipeline chia sẻ, API/MCP |

**Không có bậc $19.** Ở mức đó không có chỗ cho hạ tầng + hỗ trợ + chi phí API, và nó tự nói rằng sản phẩm là commodity.

---

## 12. Cổng phát hành

Chỉ mở nấc sau khi qua cổng trước.

| Nấc | Thời lượng | Nội dung | Cổng ra |
|---|---|---|---|
| **1. Proof** | 3–4 tuần | Chạy tay trên 3 dự án thật, **không viết code mới**. Gán nhãn 300 bình luận. Gửi tay 30 câu trả lời | Top-10 ≥6/10 · phản hồi ≥15% · ≥1 cuộc gọi |
| **2. Product** | 6–8 tuần | v1 hosted: hàng đợi + NBA + outcome + lưu trữ + CRM hẹp. HN + YouTube + local + dán tay | NBA acceptance ≥40% · TTD <5 phút · 5 người trả tiền |
| **3. Moat** | 8–12 tuần | Vòng học + pipeline đầy đủ + validator + GTM knowledge + shared crawl | NBA hit rate cải thiện theo tuần · cost/tenant/day ≤$0,50 · local market có kết quả |

**Cổng 1 trượt → sửa bộ chấm và cách soạn lời. Không mở nền tảng mới, không thêm tính năng.**

---

## 13. Rủi ro và câu hỏi mở

| Rủi ro | Mức | Cách giảm |
|---|---|---|
| **Giấy phép Reddit/X** | Cao | Không phụ thuộc một nguồn; v1 chạy được trên HN + YouTube + local + dán tay; workstream đàm phán song song, bắt đầu ngay |
| **Chi phí vượt giá bán** | Cao | Shared crawl (thu thập một lần, chấm điểm riêng từng tenant); trần chi phí theo nền tảng phải được code; giá $99+ |
| **Người dùng vẫn "mở rồi thoát"** | Cao | Đây là rủi ro chính của toàn sản phẩm. Giảm bằng: NBA là điểm chạm trung tâm, lý do xếp hạng hiện rõ, kiểm tra lặp khuôn, và đo TTD |
| **Co-opetition: nhiều khách cùng ngách** | Trung bình | Không đặt trần; **đo overlap rate** làm đồng hồ báo cháy; giảm trùng bằng cách chấm điểm theo offer riêng; mở nguồn mới (local) thay vì chặn khách |
| **Chấm sai** | Trung bình | Bộ mẫu 300 bình luận gán nhãn tay (**chưa có — phải làm ở cổng 1**); đo lại mỗi lần đổi prompt/model |
| **Rò rỉ dữ liệu cá nhân** | Trung bình | Chỉ dữ liệu công khai; không tìm thêm thông tin liên hệ; xoá theo yêu cầu; tự xoá 180 ngày (**phải code**) |
| **Scope creep** | Cao | Kiểm tra mọi tính năng bằng 3 câu ở §15 |

### 13.1. Quyết định chờ — Q1: "Người mua" là gì? **CHẶN**

Đây là quyết định duy nhất đang chặn kỹ thuật. Schema `Person` và `Action` phụ thuộc vào câu trả lời.

| | **(a) Người mua là phân khúc khách hàng** | **(b) Người mua là người hưởng lợi miễn phí** |
|---|---|---|
| **Nội dung** | Bán sản phẩm cho cả người đi mua: "nên chọn vendor nào, hỏi gì, giá bao nhiêu" | Giúp người đang hỏi có câu trả lời tốt (miễn phí), nhờ đó tạo thiện chí hai phía |
| **Mô hình** | Marketplace hai phía | Một phía trả tiền, một phía hưởng lợi |
| **Ưu điểm** | Doanh thu hai phía; hào mạng lưới mạnh nếu đạt density | Nhất quán với nguyên tắc "giúp trước"; **giải bài toán kênh bị cháy** |
| **Nhược điểm** | Bài toán khó nhất trong product: cần density **cả hai phía** cùng lúc | Khó định giá; người hưởng lợi có thể không quay lại |
| **Ảnh hưởng schema** | Cần `buyer_intent`, `vendor_match`, `rfq` | Cần `answer_quality`, `asker_satisfaction` — nhẹ hơn |

**Đề nghị:** chọn **(b)**. Lý do: nó biến "giúp trước" từ đạo đức thành **cơ chế sản phẩm**, và nó là lời giải duy nhất cho mâu thuẫn "sản phẩm thành công thì kênh cháy". Nhưng **v1 vẫn xây một phía** — hai phía cần density mà v1 chưa có.

**Dù chọn gì, yêu cầu kỹ thuật không đổi:** thiết kế `Person` và `Action` sao cho sau này phía người mua đọc được cùng dữ liệu. Đừng xây hai phía bây giờ; đừng đóng cửa hai phía.

### 13.2. Quyết định chờ — khác

| # | Câu hỏi | Ảnh hưởng | Khi nào phải chốt |
|---|---|---|---|
| Q2 | Giá $99/$199/$399 có đúng với ICP local (VN) không? Có cần gói theo sức mua? | Doanh thu, định vị | Trước cổng 2 |
| Q3 | Bán software hay bán dịch vụ (done-for-you) ở giai đoạn đầu? | Nguồn lực, cách học | Trước cổng 2 |
| Q4 | Reddit và X có đáng đàm phán ngay, hay để v2? | Chi phí, độ phủ | Trong 4 tuần tới |
| Q5 | Đa dự án trong một tenant (cho agency)? | Schema `tenant` | Trước khi làm Team plan |
| Q6 | Chọn nhà cung cấp nào cho tầng T2 (Apify / Bright Data / khác)? | Chi phí, độ ổn định | Trước khi dựng corpus v1 |
| Q7 | Nền tảng local nào vào T1 sớm nhất (Voz / Tinhte / Viblo / Zenn / Qiita)? | Độ phủ thị trường | Trước cổng 2 |

> **D1 đã chốt** (§10.1): MVP dùng **một provider (Apify)** cho mọi nguồn cần auth, **kể cả YouTube đang miễn phí**; chỉ giữ HN ở đường không provider. Điều kiện hạ cấp chi phí ghi cùng chỗ.

---

## 14. Những gì đã bị loại bỏ khỏi PRD 1.0

Ghi lại để team biết cái gì **không còn hiệu lực**, tránh làm theo tài liệu cũ.

| Bị loại | Lý do |
|---|---|
| Toàn bộ đặc tả **extension trình duyệt** (Manifest V3, bộ đọc DOM, tiêu chí nghiệm thu extension) | Đã quyết định **không làm**. Rủi ro pháp lý cao nhất (LinkedIn/FB), giá trị thấp nhất. Dán tay đủ dùng |
| Bảng "bộ đọc theo nền tảng" (LinkedIn/FB/Threads/TikTok DOM) | Thuộc về extension, đã bỏ |
| Mô tả **Octolens "từ $19", "chỉ báo theo bài", "dừng ở thông báo"** | **Sai** — đã kiểm chứng: $159–1.599, đọc cả bình luận, có agent soạn nháp. Xem §3.3 |
| **Công thức chấm điểm thứ hai** (tr.12–13, ngưỡng heat khác) | Mâu thuẫn với tr.6 và với code. Đã hợp nhất ở §8 |
| Cột trạng thái ghi **"App"** cho C2, C3 | **Không có app nào.** Đã sửa thành trạng thái thật |
| Tuyên bố "5 bài kiểm thử đều đạt" như bằng chứng chất lượng | Test chạy trên mock do chính tác giả viết. Không đo chất lượng mô hình |
| Câu "Worker chưa được chạy với API thật" như ghi chú nhỏ | Nâng thành **rủi ro cấp cao** ở §13, và là lý do cổng 1 phải làm trước |
| Giá **$19 Solo** | Bỏ. Không có chỗ cho chi phí. Xem §11 |
| **"CRM" trong danh sách ngoài phạm vi** | **Đảo ngược.** CRM hẹp giờ là P0 — vì nó là cơ chế nuôi vòng học (E6) |
| Thị trường local xếp **"Giai đoạn 2"** | **Đảo lên v1** — lý do thị trường và lý do dữ liệu (§2.3) |
| North Star cũ "số cuộc hội thoại có phản hồi" | Thay bằng North Star gắn với NBA (§5.1) — đo được "chọn nhanh" |
| Bộ mẫu 300 bình luận gán nhãn tay | Giữ nguyên yêu cầu, nhưng ghi rõ **chưa có** thay vì trình bày như đã có (§13, cổng 1) |

---

## 15. Ba câu kiểm tra mỗi khi thêm tính năng

1. Nó là **view** trên một trong 6 đối tượng dữ liệu, hay nó đòi thêm một đối tượng mới? *(đối tượng mới → không làm)*
2. Nó làm giảm **TTD** (thời gian tới quyết định), hay chỉ làm tăng thông tin? *(chỉ tăng thông tin → không làm)*
3. Nó tạo ra **outcome** mà vòng học dùng được, hay không? *(không → hoãn)*

---

## Phụ lục A — Bối cảnh thị trường & nguồn kiểm chứng

> **Kiểm chứng lần cuối: 28/11/2026.** Giá và trạng thái pháp lý thay đổi nhanh — **phải kiểm lại mỗi quý** trước khi dùng cho quyết định. Mục nào ghi *chưa kiểm chứng* thì không được dùng làm căn cứ.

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

### A.2. Truy cập nền tảng (ràng buộc thật, phải thiết kế theo)

| Nền tảng | Trạng thái 28/11/2026 | Hệ quả |
|---|---|---|
| **Reddit** | RSS tắt 13/11/2026 · yêu cầu API mới đóng 31/10/2026 · app chưa đăng ký bị cắt 12/1/2027 · public API chết 3/2027 · thương mại = hợp đồng doanh nghiệp (~$0,24/1.000 call), không có bậc tự phục vụ · Data API Terms (rev 20/7/2026) cấm kiếm doanh thu từ API mà không có văn bản cho phép · `.json` ẩn danh bị chặn từ 5/2026 · cấm nhắn riêng hàng loạt | **Đàm phán giấy phép, không phải việc code.** Đừng để chặn v1 |
| **X** | Không có bậc miễn phí · ~$0,005/post trả về · tìm gần chỉ 7 ngày · trần 3M post/tháng · 1M post ≈ $5.000 · rule automation 4/2026 cấm trả lời tự động chỉ dựa trên từ khoá | Người gửi tay là hợp lệ; **chi phí đọc** là ràng buộc |
| **LinkedIn** | Chỉ Partner Program · comments API trả 403 cho app thường · User Agreement cấm cào/bot · **phán quyết consent 9/2026** chống ProAPIs/Netswift · hiQ kết thúc 2022 | **Chỉ dán tay** |
| **Facebook / Threads** | Groups API bị xoá từ v19 (2024) · điều khoản cấm thu thập tự động · *Meta v. Bright Data*: cào công khai khi chưa đăng nhập **không** vi phạm, nhưng automation khi đã đăng nhập **vẫn** vi phạm | **Chỉ dán tay** |
| **YouTube** | 10.000 quota/ngày · bình luận 1 đơn vị · `search.list` trần **100 call/ngày** · chính sách buộc **xoá/refresh dữ liệu trong 30 ngày** | Khám phá yếu, đọc sâu tốt; **30 ngày xung đột với heat 90 ngày** |
| **Hacker News** | API chính thức + Algolia toàn văn, miễn phí, không cần key | Nguồn rẻ và sạch nhất |

### A.3. Bằng chứng nhu cầu — và một nghịch lý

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

### A.4. Nguồn

**Đối thủ:** [octolens.com/pricing](https://octolens.com/pricing) · [octolens.com/skills](https://octolens.com/skills) · [kite.ai/use-cases/find-buyer-conversations](https://kite.ai/use-cases/find-buyer-conversations) · [gummysearch.com/final-chapter](https://gummysearch.com/final-chapter/) · [Zoom mua Common Room](https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai) · [trigify.io](https://www.trigify.io/) · [getkoala.com/pricing](https://www.getkoala.com/pricing) · [redship.io roundup 9/2026](https://redship.io/best-reddit-lead-generation-tools)

**Nền tảng:** [Reddit RSS/API timeline](https://www.medianama.com/2026/10/223-reddit-rss-feeds-public-api-bots/) · [Reddit Data API Terms](https://redditinc.com/policies/data-api-terms) · [Reddit spam policy](https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam) · [X API pricing](https://weirapp.io/blog/twitter-search-api) · [X automation rules](https://help.x.com/en/rules-and-policies/x-automation) · [LinkedIn User Agreement](https://www.linkedin.com/help/linkedin/answer/a1341387) · [LinkedIn thắng ProAPIs 9/2026](https://therecord.media/linkedin-wins-court-order-blocking-mass-scraping) · [Facebook Graph v19](https://developers.facebook.com/blog/post/2024/01/23/introducing-facebook-graph-and-marketing-api-v19/) · [Meta v. Bright Data](https://brightdata.jp/blog/general/meta-dismisses-claim-against-bright-data) · [YouTube quota](https://developers.google.com/youtube/v3/determine_quota_cost) · [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies) · [Hacker News API](https://github.com/HackerNews/API)

**Thị trường:** [phép đo 20%→88%](https://joshstrange.com/2026/11/09/i-saw-your-hn-comment/) · [IndieHackers: 9 founder cùng một nỗi đau](https://www.indiehackers.com/post/i-talked-to-9-founders-this-week-they-were-all-stuck-on-the-same-thing-ece01d4fb8) · [Marketing in the age of slop](https://marketinque.com/questions/marketing-in-the-age-of-slop) · [Octolens thu hẹp định vị sang developers](https://www.linkedin.com/posts/activity-7452259935532429312-QdI1)

---

## Phụ lục B — Ánh xạ ID cũ → mới

| PRD 1.0 | PRD 2.0 |
|---|---|
| A1–A5 | A1–A5 |
| A6, A7 (dán luồng, extension) | A6 = dán luồng · **A7 cũ (extension) bỏ hoàn toàn** — ID `A7` được dùng lại cho yêu cầu khác (gắn nhãn market/lang) |
| B1–B5 | B1, B2, B4 → B1–B4 · B3 → C3 · B5 → H5 |
| C1–C3 | C1–C4, D1–D4 |
| C4, C5 | D3, D7 |
| C6 | E1–E4 + F1 |
| D1, D2 | §6.9 + G1–G4 |
| E1 | §10 + I1 + privacy |
| *(mới)* | A7, A8, B4, C4, C5, D5, D6, E2–E6, F2–F4, H1–H5, I1–I3 |
