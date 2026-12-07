# PRD — RIGHTLY

**Phiên bản:** 5.3 · **Ngày:** 08/12/2026 · **Trạng thái:** ✅ Có hiệu lực
**Đây là gì:** tài liệu gốc của sản phẩm. Nó **không** chứa toàn bộ chi tiết — nó chứa **định nghĩa, hợp đồng giữa các tầng, và chỉ số**, rồi dẫn tới các phần chi tiết trong [`prd/`](prd/).
**Đi cùng:** [`planning/`](planning/README.md) (đang làm gì, quyết định CPO mới nhất) · [`ROADMAP.md`](ROADMAP.md) (giai đoạn, sổ yêu cầu) · [`KIEN-TRUC.md`](KIEN-TRUC.md) (xây thế nào).
**Bằng chứng:** mọi khẳng định về thị trường/đối thủ đều dẫn tới [`research/INDEX.md`](research/INDEX.md), không tự định nghĩa lại.

## Cách đọc

1. Đọc tài liệu này để hiểu **sản phẩm là gì và vì sao nó là một sản phẩm** (không phải ba tool ghép).
2. Vào phần chi tiết theo tầng bạn cần: [`prd/01-radar.md`](prd/01-radar.md) · [`prd/02-lens.md`](prd/02-lens.md) · [`prd/03-pipeline.md`](prd/03-pipeline.md) · [`prd/04-nen-tang.md`](prd/04-nen-tang.md). Hợp đồng đi kèm: [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md) (trang quản trị, sổ nguồn) · [`prd/07-feed-va-goi-su-dung.md`](prd/07-feed-va-goi-su-dung.md) (feed, kiểu sự kiện, gói trường hợp dùng) · [`prd/09-san-pham-va-ma-nguon-mo.md`](prd/09-san-pham-va-ma-nguon-mo.md) (tin sản phẩm mới, mã nguồn mở).
3. Muốn biết **đang ở đâu**: [`ROADMAP.md`](ROADMAP.md) §4 — sổ trạng thái 137 yêu cầu.
4. Muốn biết **cài thế nào**: [`KIEN-TRUC.md`](KIEN-TRUC.md).

---

## 1. RIGHTLY là gì

**RIGHTLY** — AI-Powered Revenue Intelligence & Activation Platform. Không phải công cụ tìm lead; là **hệ thống ghi nhận của chuỗi "nhu cầu → quyết định → hành động → kết quả thật"** cho người bán chưa có CRM.

| | |
|---|---|
| **Primary tagline** | Find the right people. Sell the right things. |
| **Vision** | Make every business capable of finding, understanding, and winning the right customers. |
| **Mission** | Turn market intelligence into revenue opportunities — faster, deeper, and more effectively. |
| **Triết lý** | Right Product · Right Market · Right Customer · Right Timing · Right Approach |
| **Định vị** | Not another tool to find leads. An intelligence system that helps businesses discover where revenue opportunities exist and how to win them. |

Tên, tagline, vision, mission, philosophy và kiến trúc 3 tầng **đã khoá**. Nguồn duy nhất để sửa: [`prd/00-brand.md`](prd/00-brand.md). Không định nghĩa lại brand ở bất kỳ đâu.

---

## 2. Ba tầng sản phẩm + một lớp nền tảng

Ba tầng nối nhau bằng ba động từ: **Radar quét rộng → Lens lấy nét → Pipeline di chuyển.**

| Tầng | Câu hỏi nó trả lời | Đầu vào | Đầu ra | Người dùng | Giá | Tài liệu |
|---|---|---|---|---|---|---|
| **Radar** (01) | Thị trường đang cần gì? | tín hiệu thô từ nền tảng | feed, digest, báo cáo tổng hợp | người đọc, ẩn danh | miễn phí | [`prd/01-radar.md`](prd/01-radar.md) |
| **Lens** (02) | Ai đang cần, vì sao, tin được bao nhiêu? | tín hiệu thô từ nền tảng | đối tượng + điểm + lý do + `confidence` + hạn dùng | nội bộ sản phẩm | không bán riêng | [`prd/02-lens.md`](prd/02-lens.md) |
| **Pipeline** (03) | Nói gì, khi nào, hiệu quả ra sao? | hàng đợi đã chấm của Lens | hành động, outcome, vòng học | người bán, đứng tên thật | trả phí | [`prd/03-pipeline.md`](prd/03-pipeline.md) |
| **Nền tảng** | — | — | corpus, quyền, chi phí, tuân thủ | ba tầng nội bộ | — | [`prd/04-nen-tang.md`](prd/04-nen-tang.md) |

**Lens không bán riêng.** Người dùng không mua "sự hiểu biết"; họ mua câu trả lời của Pipeline, và Lens là lý do câu trả lời đó đúng.

**Hợp đồng của lớp nền tảng:** [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md) khoá trang quản trị và cách khai một nguồn dữ liệu.

---

## 3. Vì sao đây là **một** sản phẩm

Bán lẻ từng tầng thì mỗi tầng đều có đối thủ mạnh hơn: Radar thua về lịch sử dữ liệu, Lens thua về độ phủ, Pipeline thua về giá. Giá trị chỉ xuất hiện ở chỗ nối — ba thứ chỉ có khi cả ba tầng cùng chạy:

1. **Vòng học thật** — Radar (tín hiệu) + Lens (nhãn người/lý do) + Pipeline (outcome). Thiếu một tầng là hết.
2. **Bằng chứng truy ngược** — từ "có cuộc hẹn" về "câu trích nào, vì sao chọn, lời nào" trong một đường.
3. **Tài sản dữ liệu độc quyền** — cặp (tín hiệu → kết quả) không mua được trên thị trường.

### Một ứng dụng (D11) và hướng hiện tại

Người dùng chỉ dùng **một** ứng dụng RIGHTLY. Ba tầng là kiến trúc bên trong, không phải ba sản phẩm trên màn hình.

**Hướng hiện tại** (CPO 07/12/2026; chi tiết và lý do ở [`planning/README.md`](planning/README.md)):
- **Radar công khai là sản phẩm chính.** Mỗi sáng có Số hôm nay; lưới tin; trang tin có Ý chính và đủ nguồn; trang Công ty và Chủ đề; Theo dõi; tìm ⌘K.
- **RIGHTLY đưa tin hữu ích; người đọc tự đánh giá** ai là đối thủ hay khách. Không gắn nhãn quan hệ, không chọn công ty làm "cơ hội" thay người dùng.
- **Cá nhân hoá:** người đăng nhập khai sản phẩm và ngành bán cho; tin liên quan có một câu nối riêng theo mảng.
- **Cổng 25/12/2026 đo trên Radar công khai:** người tự quay lại và người đăng ký nhận tin.
- **Sau 25/12:**
  - gửi tin cá nhân hoá qua bot và email, nếu cổng ra CONTINUE;
  - nhu cầu thị trường (thay tab Cơ hội cũ);
  - thiết kế lại RIGHTLY Agent (thay Hỏi RIGHTLY cũ).
- Pipeline (tầng 03, trả phí) giữ nguyên trong PRD, nhưng chưa có việc nào trong planning.

Bằng chứng và các mô hình đã cân nhắc: [`research/R08`](research/R08-kien-truc-ung-dung-doi-thu.md). Quyết định: `ROADMAP.md` §6.1 D11.

### Hợp đồng bàn giao giữa các tầng

| Từ → Đến | Bàn giao gì | Nếu thiếu |
|---|---|---|
| Nền tảng → cả ba | tín hiệu thô đã dedupe, đã phân tầng dữ liệu, có `captured_at`/`verified_at` | không có gì để đọc |
| Radar → Lens | tín hiệu đã gộp theo thực thể, có occurrence + nguồn | Lens chấm trên dữ liệu rác |
| Lens → Pipeline | hàng đợi đã chấm: `score` · `reason` · `confidence` · `risk` · `expires_at` | Pipeline không được phép hiện |
| Pipeline → Lens | outcome (đã gửi → phản hồi → cuộc hẹn → deal) dùng làm prior | không có vòng học |
| Pipeline → Radar | nhãn ưu tiên (rating 1–5) làm tín hiệu xếp hạng | feed không học được từ người dùng |

Chi tiết đầy đủ của hợp đồng Lens → Pipeline: [`prd/02-lens.md`](prd/02-lens.md) §8.

---

## 4. Chỉ số

### 4.1. North Star theo giai đoạn

> **Quyết định CPO (30/11/2026): bỏ North Star khỏi hệ thống.** North Star là thứ CPO tự kiểm chứng, không phải chỉ số sản phẩm hiển thị hay tối ưu theo. Các bảng dưới chỉ giữ làm định nghĩa đo khi CPO cần tra cứu; sản phẩm không hiện số North Star cho người dùng.

| Giai đoạn | North Star |
|---|---|
| **GĐ1** | Số người đọc quay lại hằng tuần (WAU có ≥ 1 phiên đọc ≥ 3 thẻ hoặc mở digest) |
| **GĐ2** | WAU **có watchlist** (quay lại hằng tuần **và** theo dõi ≥ 3 mục) |
| **GĐ3** | Số cuộc hội thoại thật mở từ NBA đã chấp nhận, mỗi tuần, mỗi workspace |

### 4.2. Ba chỉ số của **toàn sản phẩm** (không phải của riêng tầng nào)

| Chỉ số | Vì sao nó quan trọng | Ngưỡng cảnh báo |
|---|---|---|
| **% quyết định có outcome được ghi** | Chỉ số của moat: không có nhãn kết quả thì vòng học không tồn tại | < 30% sau 90 ngày beta → dừng bán "vòng học" |
| **Chi phí dữ liệu / quyết định** | Quyết định cả giá bán và mô hình kinh doanh | > $0,50 → cắt nguồn grey hoặc đổi đơn vị bán |
| **% tài khoản dùng ≥ 2 tầng** | Đo xem đây có thật là **một** sản phẩm hay ba tool bán kèm | < 40% sau 6 tháng → phải cắt một tầng |

Chỉ số chi tiết theo tầng: [`prd/01-radar.md`](prd/01-radar.md) §5 · [`prd/02-lens.md`](prd/02-lens.md) §7 · [`prd/03-pipeline.md`](prd/03-pipeline.md) §5.

---

## 5. Yêu cầu — 137 mục, bốn bộ ID

| Tầng / lớp | Prefix | Số yêu cầu | Tài liệu sở hữu | Mục yêu cầu |
|---|---|---|---|---|
| Radar | `RAD` | 57 | [`prd/01-radar.md`](prd/01-radar.md) | §7 |
| Lens | `LEN` | 19 | [`prd/02-lens.md`](prd/02-lens.md) | §6 |
| Pipeline | `PIP` | 36 | [`prd/03-pipeline.md`](prd/03-pipeline.md) | §7 |
| Nền tảng | `PLT` | 25 | [`prd/04-nen-tang.md`](prd/04-nen-tang.md) | §7 |

**Luật:** ID bất biến, cấp tuần tự trong từng prefix, **không tái sử dụng** kể cả khi yêu cầu bị bỏ. Một yêu cầu thuộc đúng **một** tài liệu; tài liệu tầng sở hữu quyết định nội dung, nơi khác chỉ trích ID.

**Trạng thái** của mọi yêu cầu nằm duy nhất ở [`ROADMAP.md`](ROADMAP.md) §4. Không sửa tay cột trạng thái trong PRD — chạy `node scripts/docs-sync.mjs`.

---

## 6. Định vị và khác biệt (tóm tắt, có dẫn chứng)

| Câu hỏi | Trả lời ngắn | Bằng chứng |
|---|---|---|
| Khác công cụ tìm lead ở đâu? | Bán **quyết định + kết quả đo được**, không bán danh bạ hay số lượng tiếp cận | [`research/R01`](research/R01-thi-truong-doi-thu-toan-cau.md) §8 |
| Khác revenue intelligence ở đâu? | Họ đóng vòng **từ CRM**; RIGHTLY đóng vòng **ở nơi chưa có CRM** | [`research/R01`](research/R01-thi-truong-doi-thu-toan-cau.md) §6 |
| Khác công cụ quét nhóm địa phương ở đâu (ví dụ ở Việt Nam, thị trường đầu tiên)? | Họ dùng phiên Facebook của khách (vùng đỏ) và không có vòng học; ta không cần quyền ghi, có vòng học | [`research/R02`](research/R02-viet-nam-va-sea.md) §2 |
| Phục vụ thị trường nào? | **Mọi thị trường** (CPO, 03/12/2026). Việt Nam là nơi dữ liệu dày nhất để bắt đầu, không phải giới hạn; luật dữ liệu, định dạng và câu chữ phải dùng được ngoài Việt Nam | `ROADMAP.md` §7 (03/12/2026) |
| Vì sao không bị platform nuốt? | Vì tầng không thể bundle là **outcome ngoài CRM** | [`research/R03`](research/R03-san-pham-da-kiem-chung.md) §9 |

---

## 7. Câu hỏi mở và quyết định chờ

Nằm ở [`ROADMAP.md`](ROADMAP.md) §6 — nơi duy nhất, để không có hai danh sách quyết định.

---

## 8. Dẫn nguồn nghiên cứu

| Câu hỏi | Tài liệu |
|---|---|
| Đối thủ toàn cầu (5 nhóm, ~70 sản phẩm) | [`research/R01`](research/R01-thi-truong-doi-thu-toan-cau.md) |
| Việt Nam và SEA | [`research/R02`](research/R02-viet-nam-va-sea.md) |
| 5 sản phẩm đã kiểm chứng trực tiếp | [`research/R03`](research/R03-san-pham-da-kiem-chung.md) |
| Nguồn dữ liệu, giá, điều khoản, rủi ro phụ thuộc | [`research/R04`](research/R04-nguon-du-lieu-va-phap-ly.md) |
| Chiến lược: SWOT, PESTEL, lựa chọn, kill criteria | [`research/R05`](research/R05-chien-luoc-swot-pestel.md) |
| Disrupt Radar (benchmark tier 01) | [`research/R06`](research/R06-disrupt-radar.md) |
| Mã nguồn mở và nhà cung cấp dữ liệu | [`research/R07`](research/R07-oss-va-du-lieu.md) |
| AlphaSignal: hình mẫu giao diện và cách viết | [`research/R10`](research/R10-alphasignal.md) |

**Quy ước:** research là **bằng chứng**, không phải căn cứ quyết định. Khi PRD và research xung đột, PRD thắng — và research phải được sửa hoặc ghi rõ là bằng chứng cũ.
