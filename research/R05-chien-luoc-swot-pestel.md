# R05 — Chiến lược: SWOT, PESTEL, lựa chọn, tiêu chí dừng

**Ngày:** 30/11/2026 · **Trạng thái:** bằng chứng + phân tích, không quy chuẩn
**Nguồn gốc:** cô đọng từ ba tài liệu trước (SWOT/PESTEL nhóm radar, đánh giá toàn sản phẩm, tổng hợp thị trường). Bản đầy đủ ở git commit trước thời điểm tái cấu trúc.
**Liên quan:** [`R01`](R01-thi-truong-doi-thu-toan-cau.md) · [`R02`](R02-viet-nam-va-sea.md) · [`R03`](R03-san-pham-da-kiem-chung.md) · [`R04`](R04-nguon-du-lieu-va-phap-ly.md)

---

## 0. Nguyên tắc ra quyết định

Đối thủ có một tính năng **không** phải lý do bỏ hướng chiến lược. Chỉ đổi hướng khi:

| Tình huống | Hành động | Ví dụ |
|---|---|---|
| Đối thủ có, ta **không có lợi thế bất đối xứng** | hạ xuống **parity** — làm đủ tốt | alert, search, MCP/API, export, dashboard |
| Đối thủ có, ta **có lợi thế bất đối xứng** | **không rút**; làm khác đi hoặc sâu hơn | Pipeline (đối thủ VN dùng phiên FB khách), vòng học (Gong cần CRM) |
| Đối thủ có **lợi thế cấu trúc** ta không thể có | đổi đơn vị cạnh tranh | danh bạ email/SĐT |
| Đối thủ có, nhưng nó **phá định vị** | bỏ | tự động gửi hàng loạt |

---

## 1. SWOT nhóm radar thị trường hiện tại

### 1.1. Mạnh — và vì sao không cứu được họ

| Điểm mạnh | Bản chất | Hệ quả |
|---|---|---|
| Dữ liệu lịch sử sâu (PitchBook, Crunchbase, Dealroom, CB Insights) | tài sản **thời gian** | không đấu ở phổ; dùng làm lớp phụ |
| Coverage funding/valuation | dữ liệu **công bố**, crawl được | hàng hoá dần |
| AI features (Crunchbase AI, Harmonic, StartupRadar agents) | từ 2026 là **table stakes** | coi là parity |
| Free/freemium (FalcoScan, Crunchbase free) | tốt cho thu hút, không chứng minh WTP | học cơ chế, không lấy làm mô hình |
| Trust với VC/corporate | đắt để xây | phải mua bằng bằng chứng |

### 1.2. Yếu — bốn điểm cấu trúc

1. **Không có vòng học outcome** ở tầng tín hiệu công khai (0/13 nhóm buyer-intent; revenue intelligence có nhưng bắt buộc có CRM).
2. **Không có `confidence` + hạn dùng** (0/10 monitoring, 0/13 buyer-intent, 0/5 sản phẩm kiểm chứng trực tiếp).
3. **Độ trễ cấu trúc**: funding là sự kiện **đã xảy ra**, không phải nhu cầu.
4. **Nghiêng supply-side**: không mô hình hoá người mua thật (ngân sách, hạn, tiêu chí).

### 1.3. Cơ hội — cửa lớn nhất bị bỏ sót

| Loại nhu cầu | Ẩn/danh | Truy cập | Độ chắc |
|---|---|---|---|
| **Công bố** — gói thầu, RFP/RFI, mua sắm công | công khai, có ngân sách | hợp pháp, thường miễn phí | **cao nhất** |
| Suy ra — tuyển dụng, tech stack, mở rộng | công khai | hợp pháp | trung bình |
| Hội thoại — than phiền, hỏi "ai bán" | công khai | xám, phụ thuộc provider | thấp–trung bình |
| Hành vi — truy cập web | cần tag/đối tác | khó, đắt | cao nhưng hẹp |

**Đây là "order book" của một thị trường hai chiều — và nó không cần thuyết phục ai công bố.** Việt Nam có `muasamcong` bắt buộc công bố, miễn phí, chỉ thiếu API.

Hai cửa nữa: (a) **vị thế pháp lý là tính năng bán** (Garante €2.000.000; VN cấm mua bán dữ liệu cá nhân từ 1/1/2026); (b) **xác minh lời tuyên bố** — cả nhóm để người bán tự mô tả sản phẩm.

### 1.4. Đe doạ — xếp theo mức

| Đe doạ | Bằng chứng | Mức |
|---|---|---|
| **Bị kẹp giữa** tool điểm ($14–99) và platform bundle | SMB Reddit tool $14–99; 5 thương vụ M&A/15 tháng | **cao nhất** |
| Bị hút vào platform | Zoom mua Common Room $266,8M ($198,8M goodwill) | cao |
| **Nguồn bị cắt** | GummySearch chết với 135.000 người dùng, $35k MRR, vì một điều khoản | cao |
| Trích xuất thành hàng hoá | Apify bán lead $5–10/1.000 | trung bình |
| Trần giá Việt Nam | 100k–2,69M₫/tháng | cao |
| Đối thủ VN đi nhanh (TDS, D2, Base) | TDS đã có điểm khớp + Messenger + CRM | cao |
| Category đã có chủ | Gartner MQ *Revenue Action Orchestration* (13/10/2026) | trung bình |

---

## 2. Kiểm tra mô hình hai chiều

| Giả định | Thực tế | Nếu sai |
|---|---|---|
| Bên mua sẽ công bố nhu cầu | Phần lớn không, trừ khi **bắt buộc** (tender/RFP) | xây quanh nhu cầu công bố + suy ra |
| Bên bán đủ nhiều và đủ trả tiền | Đông nhưng WTP thấp nếu chỉ được visibility | bán quyết định + lead có bằng chứng |
| Hai chiều tự nuôi nhau | Chỉ đúng khi một bên dùng được **một mình** | thiết kế mỗi bên dùng độc lập trước |
| Matching tạo giá trị hơn search | Chỉ đúng khi matching có **dữ liệu riêng** | nếu không, thành directory, giá về $0 |

**Bằng chứng từ OpenPitch:** làm ngược lại mới chạy — bên yếu thế (founder) công bố *asks*, bên mạnh thế (investor) **tiêu thụ trong im lặng**, quyền tiết lộ theo từng quan hệ và thu hồi được.

---

## 3. PESTEL — chỉ lực đổi được quyết định

| Lực | Sự kiện có ngày | Hệ quả |
|---|---|---|
| **Political** | VN: Luật 91/2025/QH15 + NĐ 356 hiệu lực **1/1/2026** — đồng thuận từng mục đích, im lặng ≠ đồng ý, cấm mua bán dữ liệu cá nhân | chi phí tuân thủ dồn vào nền tảng; "không bán data" thành điểm bán |
| | Garante phạt **€2.000.000** (14/7/2026), bác legitimate interest cho enriched contact | xuất khẩu chỉ khả thi nếu kiến trúc dữ liệu sạch từ đầu |
| **Economic** | VC 2026 chọn lọc; trần giá VN 100k–2,69M₫; bình luận FB **$2,00/1.000** | bán trong dải VND hoặc theo kết quả; tầng miễn phí là trung tâm chi phí |
| **Social** | phản hồi cold outreach 8,5% (2019) → ~5% (2026); "AI" −36%, xin họp −44%, offer thật +28%; VN nói chuyện ở FB group/Zalo | bán bằng chứng cụ thể; local-first là điều kiện cấu trúc |
| **Technological** | MCP thành parity; trích xuất thành hàng hoá; hàng rào dịch từ kỹ thuật sang **pháp lý + niềm tin** | moat là kiểm chứng + quyền + outcome, không phải crawler |
| **Environmental** | gần bằng không với SaaS đọc dữ liệu công khai | một dòng trong hồ sơ thầu; không xây "green AI radar" |
| **Legal** | ToS từng nguồn là ràng buộc cứng: PH cấm thương mại, Trendshift cấm phân phối lại, Voz `ai-train=no`, LinkedIn cấm cào, Reddit public API chết 3/2027 | `ai_training_allowed` là thuộc tính của nguồn |

---

## 4. Đánh giá ở cấp **toàn sản phẩm** (không phải từng tầng)

Toàn sản phẩm = 4 thành phần, 129 yêu cầu, một câu:

> **RIGHTLY là hệ thống ghi nhận chuỗi "nhu cầu → quyết định → hành động → kết quả thật" cho người bán chưa có CRM.**

### 4.1. Ba điều kiện sống còn của một integration play

| Điều kiện | Hiện trạng |
|---|---|
| Lớp ghép tạo ra thứ không lớp nào có | ✅ vòng học + bằng chứng truy ngược |
| Mỗi lớp đủ tốt để không bị thay bằng tool rẻ hơn | ❌ 0 `đã kiểm`; lớp yếu nhất là Lens |
| Không lớp nào bị platform tặng miễn phí | ❌ Radar và Lens đều có thể bị bundle |

Đạt 1/3 → rơi vào **"kẹp giữa"**. Đây là rủi ro số một, không phải đối thủ nào cụ thể.

### 4.2. Bốn điểm yếu chí tử

| # | Điểm yếu | Vì sao chí tử |
|---|---|---|
| W1 | **Người dùng miễn phí không phải người trả tiền** (Radar phục vụ người đọc, Pipeline bán cho người bán) | phễu chưa đo được; 200 người chờ có thể không ai hợp ICP |
| W2 | **Lens vô hình với người mua** | không ai trả tiền cho "hiểu"; nếu Pipeline chưa chạy, Lens là trung tâm chi phí |
| W3 | **Chơi ghép đòi giỏi 6 bộ môn cùng lúc** | đối thủ điểm chỉ cần giỏi 1–2 |
| W4 | **Chi phí biến đổi nằm ở tầng miễn phí** | $0,71/ngày ↔ ~350 bình luận; Radar tiêu tiền, Pipeline trả tiền |

Cách xoá W1 bằng thiết kế: chọn phân khúc mà người đọc **và** người bán là cùng một người — agency/tư vấn AI–automation.

### 4.3. Câu trả lời cho cold-start

**Hai loại nhãn:** *nhãn ưu tiên* (rating 1–5) lấy được từ **người dùng miễn phí**; *nhãn kết quả* (outcome) chỉ lấy được từ người trả tiền.
⇒ Học từ rating trước khi có khách trả tiền. StartupRadar là bằng chứng: học từ rating, không cần CRM.

---

## 5. Năm lựa chọn chiến lược

| # | Lựa chọn | Vai trò | Vì sao |
|---|---|---|---|
| **O-A** | **Vertical system-of-record** — cả ba tầng cho một phân khúc hẹp (agency/tư vấn AI–automation VN) | **chủ đạo** | cách duy nhất để integration play không bị kẹp giữa |
| **O-B** | Pipeline dẫn, Radar là mồi | **thứ tự thi công** | Lens chỉ có nghĩa qua Pipeline |
| **O-D** | Two-sided platform (buyer + seller) | **đích** | đích tự nhiên của "một corpus, nhiều người đọc" |
| O-C | Intelligence-first (Radar→Lens) | loại | không có bằng chứng người đọc trả tiền |
| O-E | Bán động cơ (API/MCP) | loại | bán đi thứ duy nhất tạo switching cost |

---

## 6. Kinh tế đơn vị

| Hạng mục | Số thật |
|---|---|
| Bình luận Facebook / 1.000 | **$2,00** (Starter); $1,40 (Business); +proxy → $2,00–3,60 |
| TikTok / 1.000 | $0,30–1,00 |
| YouTube | gần $0 (1 unit/lượt, 10.000 unit/ngày) |
| Đọc lại dataset | $0,0004/1.000 reads → poll hằng ngày ~$12/tháng/1M bản ghi |
| Ngân sách grey beta | $0,71/ngày ↔ **~350 bình luận/ngày** (không đạt "5.000 node/ngày") |
| Giá trị một quyết định (bán) | $0,088/quyết định — **chưa gồm dữ liệu**; chi phí thật ước $0,50–0,70 |
| Dải giá Việt Nam | 100k–2,69M₫/tháng; TDS "phổ biến nhất" 2,69M |
| Neo quốc tế để tham chiếu | FalcoScan $49 · AIIStack $129 (chưa bật thanh toán) · StartupRadar không công khai |

**Kết luận:** không thể định giá theo "quyết định/ngày" nếu chưa chặn **số bản ghi**.

---

## 7. Tiêu chí dừng

| # | Tiêu chí | Ngưỡng | Hệ quả |
|---|---|---|---|
| K1 | % quyết định có outcome sau 90 ngày beta | < 30% | dừng bán "vòng học" |
| K2 | Chi phí dữ liệu / quyết định | > $0,50 | cắt grey hoặc đổi đơn vị bán |
| K3 | Tắt Facebook → hàng đợi trống? | trống | chưa được ra mắt |
| K4 | % tài khoản dùng ≥ 2 tầng sau 6 tháng | < 40% | cắt một tầng |
| K5 | WTP của 10 design partner | < 990.000₫/tháng | đổi phân khúc |
| K6 | Chất lượng tiếng Việt so với đối thủ VN | không hơn | đổi moat sang "pháp lý + outcome" |

---

## 8. 90 ngày tới

1. Chốt phân khúc hẹp + 10–15 design partner (agency/tư vấn AI–automation VN).
2. Spike chi phí dữ liệu 1 tuần → USD/quyết định gồm mọi phí.
3. Ship vòng kín tối thiểu (quyết định → gửi → phản hồi → outcome), dù thủ công.
4. Sửa tài liệu cho đúng sự thật: đối thủ VN, định vị "trước CRM", `ai_training_allowed`, trần số bản ghi.
5. Test "sống sót khi mất nguồn": tắt Facebook, thêm nguồn công bố (thầu/RFP) trước beta.

---

## 9. Chưa kiểm chứng

1. Không có bằng chứng ai đã trả tiền cho **cả hệ thống** ở VN — TDS bán một tầng, D2 bán dịch vụ, Base bán CRM + lead inbound.
2. Không có số liệu người mua thật của bất kỳ player nào (giá là giá người bán đặt).
3. Không đo được năng lực thực thi: 0 `đã kiểm` nghĩa là SWOT đánh giá **thiết kế**, không đánh giá khả năng giao hàng.
