# Thiết kế lại: Hỏi RIGHTLY, Cơ hội, Theo dõi

**Phiên bản:** 0.1 · **Ngày:** 01/12/2026 · **Trạng thái:** đề xuất, chờ CPO chốt các quyết định ở §6. Chưa làm vào prototype.
**Bằng chứng:** [`../research/R09-ux-ba-tab.md`](../research/R09-ux-ba-tab.md) (đối thủ, hành vi người dùng, hiện trạng).
**Liên quan:** [`05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md) (hợp đồng Cơ hội và Hỏi RIGHTLY; tài liệu này **không đổi** các luật trong đó, trừ các điểm ghi ở §6) · [`07-feed-va-goi-su-dung.md`](07-feed-va-goi-su-dung.md) §9 (Hỏi RIGHTLY, Đào sâu, Theo dõi dùng chung dữ liệu) · [`00-brand.md`](00-brand.md) (giọng, không đổi).

Đây là đề xuất thiết kế, không phải PRD. Nó nói mỗi tab trả lời việc gì, màn đầu tiên trông thế nào, và cái gì phải đúng. Câu chữ trong khung vẽ là chữ minh hoạ, không phải dữ liệu thật.

## 1. Vì sao làm lại

Hôm nay đã có feed dựng từ sự kiện có kiểu, câu chuyện gộp và tìm kiếm theo nội dung. Ba tab còn lại thì chưa ([R09](../research/R09-ux-ba-tab.md) §4):

- **Hỏi RIGHTLY** là một màn trống. Người dùng không biết RIGHTLY biết gì, chưa thấy một bản phân tích nào, và không tìm lại được câu đã hỏi.
- **Cơ hội** phải qua 3 màn mới tới thẻ đầu tiên. Danh sách không xếp theo độ gấp, và không có điểm kết thúc.
- **Theo dõi** thực chất là trang cài đặt. Nó không trả lời câu "từ lần trước tới giờ, cái tôi theo dõi có gì đổi".

## 2. Nguyên tắc chung cho cả ba tab

1. **Một tab, một việc, một câu hỏi ở đầu màn.**
   - Cơ hội: "Hôm nay nên liên hệ ai?"
   - Hỏi RIGHTLY: "Điều tôi đang nghĩ có đúng không?"
   - Theo dõi: "Có gì đổi ở thứ tôi quan tâm?"
2. **Màn đầu tiên là nội dung, không phải giải thích.** Gộp băng "dữ liệu chụp ngày…" thành một chip một dòng, bấm vào thì mở chi tiết; nội dung băng giữ nguyên. Gợi ý cài app chỉ hiện sau lần Mang đi đầu tiên (lúc đó mới có lý do), và không hiện trong màn đầu.
3. **Kiểm chứng hiện ngay, không chờ bấm.** Mỗi ý có đoạn trích gốc, nguồn và ngày ngay dưới. Lý do: người dùng tin link kể cả khi link sai và hiếm khi mở nguồn ([R09](../research/R09-ux-ba-tab.md) §3.2).
4. **Ít mà đúng, có điểm kết thúc.**
   - Mỗi hàng việc có trạng thái "xong" ("Hết Cơ hội hôm nay", "Không có gì đổi từ thứ Hai").
   - Ít là bình thường: chỉ khoảng 19–31% công ty có tín hiệu trong một quý ([R09](../research/R09-ux-ba-tab.md) §3.1).
5. **Một quyết định mỗi thẻ, trong tầm ngón cái.** Ở 390px, nút chính nằm ở nửa dưới thẻ, cao tối thiểu 44px.
6. **Cùng một đối tượng, cùng một bộ hành động ở mọi nơi.** Công ty hay sản phẩm luôn có **Theo dõi · Đào sâu**. Có Cơ hội thì thêm **Mang đi**. Trang thực thể (`#e-…`) là nơi gom tất cả.
7. **Huy hiệu số chỉ dành cho việc phải làm.**
   - Cơ hội: số thẻ chưa quyết.
   - Theo dõi: số thay đổi chưa xem.
   - Hỏi RIGHTLY: chỉ một chấm khi có bản phân tích chạy xong, không có số.

## 3. Cơ hội — "Hôm nay nên liên hệ ai?"

### 3.1. Việc của người dùng

Đọc lý do, chọn lời, mang đi gửi ở nơi của mình, **trong khoảng 30 giây mỗi thẻ** ([R09](../research/R09-ux-ba-tab.md) §3.4). Hợp đồng [`05`](05-co-hoi-va-hoi-rightly.md) §2 giữ nguyên: thẻ 5 câu, Mang đi, trạng thái tự suy ra, không có bảng pipeline.

### 3.2. Màn đầu (390px)

```
┌──────────────────────────────────┐
│ Cơ hội              [Bán RIGHTLY▾]│
│ Hôm nay 3 · Tuần này 4  ⓘ 1/12   │  ← chip dữ liệu chụp, một dòng
├──────────────────────────────────┤
│ SẮP HẾT HẠN                      │
│ ┌──────────────────────────────┐ │
│ │ GT  Global Technology Sol.   │ │
│ │ Tuyển Sales B2B – ERP        │ │  ← vì sao bây giờ (1 dòng)
│ │ “…tự tìm doanh nghiệp cần…”  │ │  ← trích gốc + nguồn, ngày
│ │ CareerViet · 24/11 · còn 2 ngày│ │
│ │ ── Lời mở đầu (1/3) ──────── │ │
│ │ Chào anh/chị phụ trách…      │ │
│ │ [ Mang đi ]  Để sau  Bỏ qua  │ │  ← một quyết định
│ └──────────────────────────────┘ │
│ TUẦN NÀY                         │
│ …                                │
│ ─ RIGHTLY đã học được (0 lần) ─  │
└──────────────────────────────────┘
```

### 3.3. Thay đổi so với bản đang có

| # | Đổi | Vì sao |
|---|---|---|
| C1 | **Chia nhóm theo độ gấp:** Sắp hết hạn (≤ 3 ngày) · Tuần này · Còn thời gian. Trong nhóm xếp theo điểm prototype đang dùng | Hiện nay thẻ còn 2 ngày đứng sau thẻ còn 28 ngày |
| C2 | **Lời soạn nằm ngay trên thẻ** (lời đầu tiên, có nút chuyển 1/3). Mang đi được ngay từ danh sách, không cần mở chi tiết | Bỏ một lần bấm cho việc chính. Chi tiết 5 câu vẫn mở được |
| C3 | **Thêm "Để sau"** (ẩn thẻ tới sáng mai, hoặc chọn ngày trước hạn). "Để sau" không phải một cột hay trạng thái hiển thị | Superhuman: hôm nay, ngày khác, hay xong. **Cần CPO chốt (Q2)**, vì `prd/05` §2.3 chỉ có Mang đi và Bỏ qua |
| C4 | **Trạng thái kết thúc:** quyết hết thì hiện "Hết Cơ hội hôm nay. Mai RIGHTLY tìm tiếp", kèm tóm tắt (đã mang đi 3, để sau 1). Không có thẻ nào thì giải thích vì sao (nguồn nào đã đọc, bao nhiêu tin, vì sao không khớp) | Có điểm kết thúc; "ít" là bình thường |
| C5 | **Rút ngắn đường vào:** sau màn 3 câu, đi thẳng tới danh sách. Hoạt cảnh "Đang tìm" thu thành một dòng trạng thái trên đầu danh sách, thẻ hiện dần | Hiện phải qua 3 màn |
| C6 | **Hỏi kết quả 3 ngày sau khi Mang đi:** một dòng trên thẻ đã mang đi, ví dụ "Họ trả lời chưa? Có · Chưa". Kết quả này nuôi khối "RIGHTLY đã học được" | `prd/05` §2.4: ưu tiên tự phát hiện, tự khai là dự phòng. Không có câu trả lời thì không học được |
| C7 | **"RIGHTLY đã học được" lên đầu** khi đã có ≥ 5 lần thử, dạng một dòng có mẫu số. Dưới 5 lần thì giữ ở cuối | `prd/05` §2.5 |
| C8 | **Gom theo loại tín hiệu** dạng chip lọc (Đang tuyển đội bán · Đang chạy quảng cáo · Vừa gọi vốn), lấy từ `event_type` | Học từ "plays" của Unify/UserGems, nhưng chỉ lọc, không tự gửi |

### 3.4. Không làm

Không gửi hộ, không chuỗi gửi tự động, không bảng Kanban, không đếm "việc phải làm" ngoài huy hiệu số thẻ chưa quyết.

## 4. Hỏi RIGHTLY — "Điều tôi đang nghĩ có đúng không?"

### 4.1. Việc của người dùng

Kiểm một ý định bán (đối thủ, phân khúc, xu hướng, giả thuyết) bằng bằng chứng thật, rồi quyết có làm hay không. Luật của [`05`](05-co-hoi-va-hoi-rightly.md) §3 giữ nguyên:
- dữ liệu riêng trước, web sau;
- kết luận chỉ là Ủng hộ, Bác bỏ hoặc Chưa đủ dữ liệu;
- không trả lời câu "nên bán gì".

### 4.2. Màn đầu (390px)

```
┌──────────────────────────────────┐
│ Hỏi RIGHTLY                      │
│ ┌──────────────────────────────┐ │
│ │ Hỏi về đối thủ, phân khúc…   │ │
│ └──────────────────────────────┘ │
│ BẮT ĐẦU TỪ ĐIỀU BẠN ĐÃ KHAI      │
│ • ChatGPT for Sales mạnh, yếu ở  │  ← mẫu điền sẵn từ hồ sơ
│   đâu với khách của tôi?         │
│ • Công ty AI đang tuyển đội bán  │
│   có đáng tập trung không?       │
│ RIGHTLY ĐANG CÓ                  │
│ 44 tin · 3 chủ đề · 6 nguồn · 1/12│  ← cho biết có gì để hỏi
│ BẢN PHÂN TÍCH CỦA BẠN            │
│ (trống) → Xem một bản mẫu        │  ← bản mẫu dựng từ dữ liệu thật
└──────────────────────────────────┘
```

### 4.3. Thay đổi so với bản đang có

| # | Đổi | Vì sao |
|---|---|---|
| H1 | **Mẫu điền sẵn từ hồ sơ** (đối thủ đã khai, nhóm khách đã khai) thay cho 4 chip chung chung. Bốn loại mẫu giữ nguyên | Bắt đầu từ chính câu hỏi của người dùng |
| H2 | **"RIGHTLY đang có":** một dòng đếm tin, chủ đề, nguồn, ngày chụp; bấm thì ra danh sách nguồn | Người dùng phải biết RIGHTLY biết gì trước khi hỏi |
| H3 | **Bản phân tích mẫu** dựng từ dữ liệu thật hiện có, ghi nhãn "Bản mẫu". Phải tuân đủ luật `prd/05` §3.2–3.3; thiếu dữ liệu riêng thì bản mẫu ghi "Chưa đủ dữ liệu" | Cho thấy kết quả trông thế nào trước khi tiêu một lượt |
| H4 | **Hỏi lại tối đa 2 câu** khi câu hỏi mơ hồ (ví dụ: thị trường nào, khách cỡ nào), rồi mới tới kế hoạch | ChatGPT deep research hỏi lại trước khi chạy |
| H5 | **Báo cáo theo khuôn cố định:** kết luận + **đếm nguồn mỗi phía** ("4 nguồn ủng hộ · 1 ngược · 2 chưa rõ"), không hiện phần trăm. Mỗi ý kèm đoạn trích gốc, ngày, cờ "chỉ có web". Thêm mục "điều gì làm kết luận này sai" và mục lục | Consensus bị chê vì phần trăm che sắc thái và thiên lệch mẫu. Đếm nguồn trung thực hơn |
| H6 | **Hỏi tiếp trong cùng luồng** (giữ ngữ cảnh, mỗi lần hỏi tiếp tính một lượt) | Perplexity, ChatGPT |
| H7 | **Thư viện "Bản phân tích của bạn":** danh sách các lần đã chạy, mỗi bản có trạng thái Đang chạy, Xong hoặc Đang theo dõi | Hiện không tìm lại được |
| H8 | **Phân tích đối thủ ra thẻ đối thủ cố định** (đang làm gì, mạnh, yếu với khách của bạn, bằng chứng), lưu được và cập nhật hằng tuần qua Theo dõi | Battlecard của Klue/Crayon |
| H9 | **Hạn mức hiện ở bước kế hoạch, không ở màn đầu** ("Lượt này dùng 1/3 lượt tháng này") | Giá trị trước, giới hạn sau |
| H10 | **Ra hành động:** kết luận chỉ ra nhóm khách thì có nút "Xem N Cơ hội khớp". Giả thuyết đáng theo dõi thì có "Theo dõi giả thuyết này" | `prd/05` §3.2 bước 5 |

## 5. Theo dõi — "Có gì đổi ở thứ tôi quan tâm?"

### 5.1. Việc của người dùng

Biết ngay khi đối thủ, công ty hay giả thuyết mình quan tâm có thay đổi đáng kể, và không bị làm phiền khi không có gì.

### 5.2. Màn đầu (390px)

```
┌──────────────────────────────────┐
│ Theo dõi                         │
│ 3 thay đổi từ thứ Hai     [Đã xem]│
├──────────────────────────────────┤
│ ChatGPT for Sales · đối thủ      │
│ +3 tweet nhắc tới · 2 ngày trước │
│ “OpenAI just put Apollo, Clay…”  │
│ Vì sao báo: đối thủ bạn đã khai  │
│                       [Tắt tiếng]│
├──────────────────────────────────┤
│ Giả thuyết: “Công ty AI tuyển    │
│ đội bán cần tìm khách”           │
│ Ủng hộ · +2 nguồn mới (VNW)      │
├──────────────────────────────────┤
│ ĐANG THEO DÕI (6)                │
│ Đối thủ 3 · Công ty 2 · Giả thuyết 1│
│ BÁO CHO TÔI: Bản tin sáng 7:00 · │
│ Zalo khi: đối thủ ra mắt, gọi vốn│
│ Sản phẩm của bạn ›               │  ← hồ sơ thu thành một dòng
└──────────────────────────────────┘
```

### 5.3. Thay đổi so với bản đang có

| # | Đổi | Vì sao |
|---|---|---|
| T1 | **Đầu trang là "Thay đổi từ lần trước"**, gộp theo thực thể (dùng câu chuyện gộp đã có). Mỗi dòng có "Vì sao báo" | Owler Daily Snapshot. Hiện Theo dõi không trả lời câu này |
| T2 | **Không có gì đổi là một trạng thái hợp lệ:** "Không có gì đổi từ thứ Hai. RIGHTLY đã đọc N tin mới" | `prd/05` §3.4: "Không đổi" là kết quả hợp lệ |
| T3 | **Đối thủ đã khai tự vào danh sách theo dõi**, ghi nhãn "từ hồ sơ của bạn", bỏ được | Hiện đối thủ đã khai không được theo dõi |
| T4 | **Hai nhịp báo:** bản tin sáng (tóm tắt) và báo Zalo ngay **chỉ cho các loại sự kiện người dùng tích chọn** (danh sách lấy từ `config/event_types.json`) | Owler: Daily Snapshot + Instant Insight cho 15–17 loại sự kiện |
| T5 | **Mỗi mục có Tắt tiếng (7 ngày hoặc hẳn) và "Chỉ báo khi…"** (chọn loại sự kiện) | Feedly AI. Báo nhiều thì người dùng tắt ([R09](../research/R09-ux-ba-tab.md) §3.3) |
| T6 | **Hồ sơ "Sản phẩm của bạn" thu thành một dòng** ở cuối, mở ra để sửa. Hồ sơ vẫn là nguồn cho "Liên quan tới bạn" | Hiện hồ sơ chiếm màn đầu |
| T7 | **Trần báo là mặc định cấu hình được** (`prd/06`): bản tin 1 lần/ngày; Zalo tối đa 3 lần/ngày; giả thuyết 1 lần/tuần | Không tự đặt giới hạn cứng ngoài 10 điều không thể thương lượng |

## 6. Quyết định cần CPO chốt

| # | Câu hỏi | Đề xuất | Đụng tới |
|---|---|---|---|
| Q1 | Giữ đủ 4 tab và tên tab hiện tại? | **Giữ.** Chỉ đổi nội dung bên trong | Quyết định UX ngày 30/11 (4 tab) |
| Q2 | Thêm "Để sau" vào Cơ hội (C3)? | **Thêm**, dạng hẹn lại, không thành cột hay trạng thái hiển thị | `prd/05` §2.3 |
| Q3 | Hỏi kết quả 3 ngày sau khi Mang đi (C6)? | **Có**, một dòng, bỏ qua được | `prd/05` §2.4 (tự khai là dự phòng) |
| Q4 | Báo cáo Hỏi RIGHTLY hiện đếm nguồn mỗi phía, không hiện phần trăm (H5)? | **Đếm nguồn** | `prd/05` §3.2 |
| Q5 | Báo Zalo ngay theo loại sự kiện (T4) có nằm trong bản đầu không? | **Có trong prototype** (mô phỏng); bản thật cần Zalo OA và phụ thuộc D7 | `ROADMAP.md` §6 D7 |

## 7. Đo thế nào

Không có North Star trong hệ thống ([`05`](05-co-hoi-va-hoi-rightly.md) §4). Các chỉ số dưới đây chỉ hiện ở console nội bộ:

| Tab | Chỉ số | Dấu hiệu xấu |
|---|---|---|
| Cơ hội | % thẻ được quyết (Mang đi, Để sau, Bỏ qua) trong ngày; thời gian từ mở tab tới lần Mang đi đầu | Dưới 50% thẻ được quyết: thẻ chưa đủ rõ |
| Cơ hội | % lần Mang đi có câu trả lời "Có/Chưa" sau 3 ngày | Dưới 30%: không học được |
| Hỏi RIGHTLY | % bản phân tích được mở lại hoặc chuyển thành Theo dõi / Cơ hội trong 7 ngày | Trùng với cổng "Nghiên cứu → hành động" của `prd/05` §4 |
| Theo dõi | % thay đổi được xem; số lần Tắt tiếng trên 100 lần báo | Tắt tiếng nhiều: báo sai thứ |

## 8. Làm vào prototype theo thứ tự

1. **Cơ hội:** C1, C2, C4, C5, rồi C3 và C6 nếu CPO chốt Q2 và Q3.
2. **Theo dõi:** T1, T2, T3, T6, rồi T4, T5 và T7.
3. **Hỏi RIGHTLY:** H1, H2, H9, H7, H3, rồi H5, H4, H6, H8 và H10.

Mỗi bước kiểm như mọi thay đổi prototype (`AGENTS.md` §3): ảnh 390px, 1440px và tối; console sạch; feed-check.

Dữ liệu thật vẫn theo luật `AGENTS.md` §7. Bản phân tích mẫu, "Thay đổi từ lần trước" và các thẻ đều dựng từ tin có link và ngày; thiếu nguồn thì ẩn kèm ghi chú.
