# Phân tích sản phẩm tham chiếu — Disrupt Radar

**Ngày:** 29/11/2026 · **Nguồn:** đọc trực tiếp [disrupt-radar.app](https://disrupt-radar.app/) (giao diện + API công khai mà trang tự gọi), cộng 1 lần chạy thử tính năng "Giả thuyết" (đã được duyệt). Ảnh chụp ở `.gstack/browse-reports/2026-11-29-1219/screenshots/`.
**Liên quan:** [`PRD.md`](PRD.md) 3.2 · [`KIEN-TRUC-SAN-PHAM.md`](KIEN-TRUC-SAN-PHAM.md) 2.2

> **Tóm tắt một câu:** Disrupt Radar **không phải đối thủ trực tiếp** (nó là feed tình báo thị trường cho người làm sản phẩm/đầu tư, tiếng Nga), nhưng là **mẫu UX và mô hình dữ liệu rất đáng học** cho hàng đợi, lý do xếp hạng, và lớp Validator. Lần chạy thử còn lộ ra một nhóm **đối thủ trực tiếp** ở mảng nhóm Facebook mà PRD chưa có.

---

## 1. Sản phẩm là gì

| | |
|---|---|
| **Ngôn ngữ / thị trường** | Tiếng Nga (`lang=ru`), số liệu "khán giả ở Nga" trên từng thẻ |
| **Tagline (meta)** | Xem startup nào đang tăng tốc, ông lớn đang ra mắt gì, và kiểm chứng giả thuyết bằng nghiên cứu có bằng chứng thay vì ý kiến |
| **Người dùng** | Người làm sản phẩm, chiến lược, đầu tư — người cần biết "cái gì đang lên" |
| **Tài khoản** | Không cần email. Hồ sơ khách lưu 30 ngày; muốn dùng nhiều thiết bị thì tạo **cụm 12 từ** để khôi phục (kiểu ví crypto) |
| **Dấu hiệu chủ sở hữu** | Mục Sự kiện theo dõi sát Yandex/Alice; mỗi thẻ có trường `assistantPotential` (tiềm năng thành kỹ năng trợ lý) và `russiaAudience`. *Suy đoán, chưa kiểm chứng:* công cụ nội bộ hoặc bán nội bộ cho một đội chiến lược sản phẩm AI ở Nga |

### Bốn bề mặt

| Tab | Làm gì | Ghi chú |
|---|---|---|
| **Сигналы (Tín hiệu)** | Feed thẻ sản phẩm/dự án đang có lực kéo | ~1.700 tín hiệu; sắp xếp "Mới" hoặc "Disrupt Score" |
| **События (Sự kiện thị trường)** | Tin ra mắt của các ông lớn (Perplexity, Meta, ElevenLabs, Yandex, GitHub…), mỗi tin có nút **"Hỏi"** | Tóm tắt 2–3 câu, nhóm theo ngày |
| **Гипотезы (Giả thuyết)** | Nhập một câu ý tưởng/rủi ro → báo cáo một trang có nguồn | Bất đồng bộ, ~1,5 phút |
| **Профиль** | Giao diện, tài khoản bằng cụm 12 từ | |

---

## 2. Tab Tín hiệu — cơ chế chi tiết

### 2.1. Nguồn (từ `sourceLabels` trong API)

| Luồng (`stream`) | Nguồn | Tín hiệu lực kéo |
|---|---|---|
| `early_projects` | Product Hunt, Watcha (PH Trung Quốc) | upvote |
| `opensource` | Trendshift (GitHub trending) | sao hiện tại, +sao/7 ngày, hạng Trendshift |
| `jobs` | Wellfound: tin tuyển AI engineer, ML engineer, data scientist | số vị trí, vị trí mới, lương, địa điểm, quy mô công ty |
| (bổ sung) | SimilarWeb | lượt truy cập tháng, tăng trưởng 3 tháng, cờ "đang tăng tốc" |

### 2.2. Thẻ — chuẩn hoá về hai câu

Mỗi thẻ, dù đến từ nguồn nào, đều được viết lại thành:
- **Суть (Bản chất):** sản phẩm làm gì, cho ai — 1–2 câu.
- **Боль (Nỗi đau):** người dùng đang khổ vì gì — 1 câu, luôn theo khuôn "*X phải làm Y thay vì Z*".

Kèm theo: logo, tên + link ngoài, luồng, ngày, **điểm Disrupt (0–100)** và **huy hiệu bằng chứng** ngắn: `+520★ / 7d`, `Trendshift #8`, `SW ускоряется` (traffic tăng tốc), `+4 вакансий` (thêm 4 vị trí tuyển).

### 2.3. Phản hồi của người dùng

Ba nút trên mỗi thẻ: **Lưu** · **Thú vị** · **Không thú vị**, cộng **Chia sẻ**. Có bộ lọc "Ẩn đã xem", biểu tượng "đã cập nhật sau khi bạn xem" (`updatedAfterView`), và đếm "N mới".

### 2.4. Bộ lọc — phân loại nhiều lớp

`Disrupt Score 50+` · Ẩn đã xem · **Nguồn** (dự án sớm / vòng gọi vốn mới / opensource / tuyển dụng) · **Loại người dùng** (Business / Consumer / Developer) · **Môi trường** (mobile / desktop / thiết bị khác) · **Giao diện** (văn bản / giọng nói / UI-genUI) · **Kịch bản** (giải trí, giao tiếp, công việc, học, wellness, video).

### 2.5. Mô hình dữ liệu (từ `/api/feed`)

- **`signal` ≠ `occurrence`.** Một tín hiệu (sản phẩm) có thể "xuất hiện lại" nhiều lần khi có lực kéo mới (lên trending lần nữa, thêm vị trí tuyển). Feed là danh sách *occurrence*.
- Feed theo **phiên** (`sessionId`, `revision`, con trỏ `before/after`, `newCount`) — biết chính xác người dùng đã thấy gì.
- Thẻ có `coverage` (độ đầy đủ dữ liệu), `noDataTraction`, `previousLinks`, `userAction`, `reaction`, `viewedAt`.
- Ghi nhận lượt xem qua `POST /api/audience/visit` và `PATCH /api/feed/session`.

**Điểm yếu thấy được:** cùng một sản phẩm hiện 2–3 lần liền nhau khi sắp theo điểm (ví dụ `minimind` ở 3 ngày khác nhau với nội dung y hệt) — occurrence chưa được gộp khi hiển thị.

---

## 3. Tab Giả thuyết — báo cáo một trang

Mình gửi thử: *"Người bán B2B ở Việt Nam sẵn sàng trả tiền cho công cụ tìm khách đang hỏi mua trong nhóm Facebook"* (tiếng Nga). Kết quả sau ~1,5 phút:

| Phần | Nội dung |
|---|---|
| **Verdict** | `watch` — "Cần theo dõi" (3 mức: tiềm năng cao / theo dõi / thấp) |
| **KPI** (3 ô) | Mỗi số có **chú thích giới hạn**: "không phải số người bán trong nhóm", "chưa có kiểm chứng độc lập"… |
| **Tóm tắt** | Kết luận chính · sản phẩm là gì · nỗi đau · **bằng chứng ủng hộ** · **bằng chứng phản bác** |
| **Thị trường** | Mốc toàn cầu + TAM/SAM/SOM (cho Nga) — **ghi rõ "ước tính của LLM"**, nêu giả định |
| **Đối thủ** | Bảng: vai trò (trực tiếp / hạ tầng / doanh nghiệp), metric, gọi vốn, "tương đương ở Nga" |
| **Kịch bản** | 3 kịch bản, mỗi cái một mức tiềm năng và điều kiện |
| **Tần suất tương tác** | Ước lượng số lần dùng/ngày (`<10`) + lý do + cách kiểm chứng |
| **Nguồn + Disclaimer** | 5 link; đoạn cuối nói rõ cái gì *không* được chứng minh |

Hậu trường (trường `run`): 19 "research legs" (truy vấn tìm kiếm song song), `promptVersion: disrupt_radar_hypothesis_one_pager_v6`, model GPT, reasoning `medium`.

**Kết luận của họ cho ý tưởng của mình:** *"Cần theo dõi: bài toán rõ, nhưng chưa chứng minh được người bán B2B Việt Nam sẵn sàng trả tiền và dữ liệu nhóm có lấy được không. Cần pilot đo số lead đạt chuẩn và thu tiền sau khi thử."* Trùng gần như hoàn toàn với Cổng 0–1 trong PRD 3.2.

---

## 4. Phát hiện quan trọng nhất: đối thủ trực tiếp ở mảng nhóm Facebook

Báo cáo nêu **Groups Watcher**; kiểm tra thêm thấy cả một nhóm sản phẩm giá rẻ:

| Sản phẩm | Làm gì | Giá công khai |
|---|---|---|
| **Groups Watcher** | Theo dõi từ khoá trong nhóm FB **công khai và kín**, báo lead trong < 60 giây, không cần quyền admin | Không công bố |
| **One Stop Social** | Theo dõi tối đa 25 nhóm công khai/kín, từ khoá không giới hạn | $29/tháng |
| **Groupboss** | Công cụ cho **admin** nhóm: duyệt thành viên, thu lead | $19–49/tháng |
| **Group Leads** | Cho admin nhóm | từ $27/tháng |

*Nguồn: AlternativeTo, Slashdot, Capterra, G2, GetApp (xem cuối tài liệu). Giá lấy từ trang listing, chưa kiểm chứng trên site chính.*

**Hệ quả cho PRD:**
1. **"Báo khi có từ khoá trong nhóm FB" đã là hàng phổ thông ở mức $19–49.** Theo dõi được nhóm kín thì gần như chắc chắn dùng phiên đăng nhập — **vùng đỏ** của mình. Mình không thắng được ở độ phủ, và không nên cố.
2. Gói Solo $79 phải bán thứ họ không có: **quyết định + lời soạn có chuyên môn + chống spam + đo kết quả + tiếng Việt**, không phải "thông báo nhanh".
3. Cần thêm nhóm này vào bảng đối thủ (PRD §3.3, Phụ lục A.1) và nêu rõ khác biệt.

---

## 5. Học được gì — áp vào PRD 3.2

| # | Họ làm | Áp vào sản phẩm của mình | Yêu cầu liên quan | Mức |
|---|---|---|---|---|
| 1 | Mọi thẻ chuẩn hoá về **"Bản chất / Nỗi đau"**, khuôn câu cố định | Mỗi dòng hàng đợi: **"Họ cần gì"** + **"Đang vướng gì"**, khuôn cố định, cùng ngôn ngữ UI. Đọc 1 dòng là hiểu, giảm TTD | §6 bước 5, C1 | **Nên làm** |
| 2 | **Huy hiệu bằng chứng** ngắn thay cho đoạn giải thích | `reason` hiển thị thành chip: `Chưa ai trả lời` · `Nóng 2 giờ` · `3 người "me too"` · `Chủ DN tự nêu` · `Tuyển 2 vị trí AI / 10 ngày`. Câu đầy đủ chỉ hiện khi mở dòng | C1, Kiến trúc §7.2 | **Nên làm** |
| 3 | `signal` ≠ `occurrence`; thẻ **xuất hiện lại khi có lực kéo mới**, có dấu "cập nhật sau khi bạn xem" | Khớp với decision versioning của mình. Thêm dấu **"Có diễn biến mới"** khi thread có trả lời mới sau lần xem trước. **Tránh lỗi của họ:** gộp occurrence khi hiển thị, không lặp cùng một đối tượng | C8, Kiến trúc §7.6 | **Nên làm** |
| 4 | Ba nút **Lưu / Thú vị / Không thú vị** — phản hồi 1 chạm | Thêm **"Để sau"** (lưu) và **"Không phù hợp"** 1 chạm; lý do bỏ qua thành *tuỳ chọn* thay vì bắt buộc. Tín hiệu học rẻ hơn, nhiều hơn | §6 bước 7, F4 | **Nên làm** |
| 5 | Feed theo **phiên**, ẩn đã xem, đếm "N mới" | Đã có `decision_event` (K8). Thêm "N mới từ lần trước" và "Ẩn đã xem" — rẻ, tăng cảm giác "xử lý xong" | K8, H2 | Nên làm |
| 6 | **Báo cáo giả thuyết một trang**, verdict 3 mức, bằng chứng ủng hộ/phản bác, **mọi số ước tính đều gắn nhãn "ước tính LLM"**, có disclaimer | Đây là khuôn mẫu tốt cho **Validator (J4)**. Ngoài ra có thể dùng như **mồi kéo khách miễn phí**: "Kiểm chứng ý tưởng của bạn" → báo cáo → gợi ý "đây là 12 người đang hỏi đúng vấn đề này" → đăng ký | J4, §11 Free | **Cân nhắc** (đưa lên P1 như công cụ marketing) |
| 7 | **Tin tuyển dụng làm tín hiệu** (Wellfound), hiện chi tiết vị trí, lương, quy mô | Xác nhận hướng A10. Hiển thị chip "tuyển N vị trí liên quan trong X ngày" + quy mô công ty; nguồn VN: TopCV, ITviec, VietnamWorks | A10, §8.2 | Đã có, bổ sung cách hiển thị |
| 8 | **Nhãn trung thực trên từng con số** ("không phải số người bán", "chưa kiểm chứng") | Áp cho báo cáo hiệu quả chi phí (E7) và kết quả kỳ vọng (C7): mỗi số có chú thích nguồn và giới hạn | E7, C7 | Nên làm |
| 9 | **Vào dùng không cần email** (hồ sơ khách 30 ngày) | Cho xem **hàng đợi mẫu** của ngách trước khi đăng ký (dữ liệu demo, không lộ dữ liệu thật). Hỗ trợ khoảnh khắc "aha" của G3 | G1, G3 | Cân nhắc |
| 10 | Tab **Sự kiện thị trường** + nút "Hỏi" | Ưu tiên thấp. Có thể dùng sau: tin đối thủ tăng giá/ngừng dịch vụ → tăng điểm `reply_switch` cho người đang dùng đối thủ đó | §9.1 | Để sau |
| 11 | Phân loại nhiều lớp (đối tượng, giao diện, kịch bản) để lọc | Lọc hàng đợi theo **ngành, quy mô DN tự nêu, nguồn, làn**. Không cần nhiều lớp như họ | §6 bước 5 | Để sau |

### Không nên học

- **Kết thúc phiên = "đã đọc".** Disrupt Radar là feed thông tin: không có hành động, không có outcome, không có vòng học từ kết quả. Đúng thứ PRD §3.2 định nghĩa là *không* làm.
- **Lặp thẻ** khi sắp theo điểm (mục 2.5).
- **Tài khoản bằng cụm 12 từ** hợp với công cụ ẩn danh, không hợp với B2B cần hoá đơn, nhiều người dùng, pipeline chung.

---

## 6. Đề xuất cập nhật PRD (chưa áp dụng)

1. **§3.3 + Phụ lục A.1:** thêm nhóm "Theo dõi nhóm Facebook" (Groups Watcher, One Stop Social, Groupboss, Group Leads), giá $19–49, ghi rõ họ dùng truy cập nhóm kín (vùng đỏ với mình) và mình khác ở đâu.
2. **§13 Rủi ro:** thêm "Bị so giá với công cụ theo dõi nhóm FB $19–49" — mức Trung bình; giảm bằng định vị quyết định + kết quả, không cạnh tranh về độ phủ.
3. **§6 bước 5 + C1:** dòng hàng đợi = "Họ cần gì / Đang vướng gì" + chip bằng chứng (học #1, #2).
4. **§6 bước 7 + F4:** thêm "Để sau" / "Không phù hợp" 1 chạm; lý do bỏ qua thành tuỳ chọn (học #4).
5. **C8:** dấu "Có diễn biến mới" + gộp lần xuất hiện khi hiển thị (học #3).
6. **J4:** dùng khuôn báo cáo một trang (verdict 3 mức, bằng chứng hai phía, nhãn ước tính LLM); cân nhắc đưa lên P1 như công cụ kéo khách miễn phí (học #6).

---

## Nguồn

- [disrupt-radar.app](https://disrupt-radar.app/) — đọc trực tiếp 29/11/2026
- [AlternativeTo — Groups Watcher](https://alternativeto.net/software/groups-watcher/about/)
- [Slashdot — Groups Watcher alternatives](https://slashdot.org/software/p/Groups-Watcher/alternatives)
- [Capterra — One Stop Social](https://www.capterra.com/p/10038992/One-Stop-Social/)
- [G2 — Groupboss pricing](https://www.g2.com/products/groupboss/pricing)
- [GetApp — Group Leads](https://www.getapp.com/marketing-software/a/group-leads/)
- [Trustpilot — groupswatcher.com](https://uk.trustpilot.com/review/groupswatcher.com)
