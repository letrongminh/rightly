# R06 — Disrupt Radar: benchmark của tầng 01

**Ngày:** 29/11/2026 · **Trạng thái:** bằng chứng, không quy chuẩn
**Nguồn gốc:** cô đọng từ ba tài liệu trước — phân tích sản phẩm (482 dòng), bằng chứng kỹ thuật (287), phân tích đối thủ (122). Bản đầy đủ ở git commit trước thời điểm tái cấu trúc.
**Cách đọc:** Disrupt Radar là sản phẩm gần RIGHTLY nhất về triết lý *signal → evidence → decision*. Nó là **benchmark của tầng 01 (Radar)**, không phải đối thủ của tầng 03.

---

## 1. Sản phẩm là gì

| | |
|---|---|
| Tên | Disrupt Radar — *Радар рынка ИИ* (Radar thị trường AI) |
| Thị trường | 100% tiếng Nga, `og:locale=ru_RU`, ngày sự kiện theo MSK; mỗi thẻ có trường **"khán giả tại Nga"** |
| Ra mắt | ~11–12/09/2026 (Wayback); dữ liệu backfill từ 21/08/2026 |
| Quy mô | **1.699 occurrence / 1.361 signal** trên ~100 ngày dữ liệu → **19,9% là xuất hiện lại** |
| Hosting | Cloud.ru Moscow, Next.js self-host; bundle ~735 KB; FCP ~3,4 s khi đo từ Việt Nam |
| Tài khoản | Không email/mật khẩu — **cụm 12 từ**; hồ sơ khách sống 30 ngày |
| Doanh thu | **Không có** — không trang giá, không thanh toán, không dấu hiệu trả tiền |
| SEO | **Không có** robots.txt, sitemap.xml; một route duy nhất `/`; canonical về root |

**Bốn làn:** Signals (feed thẻ) · Events (tin thị trường theo ngày, có nút "Hỏi") · Hypotheses (báo cáo một trang) · Profile.

---

## 2. Mô hình dữ liệu — bài học lớn nhất

**`signal` ≠ `occurrence`.** `signalId` là thực thể (một startup/repo/công ty); `occurrenceId` là một lần xuất hiện gắn ngày. Hệ quả: một dự án trending 3 tuần không bị coi là 3 startup mới; xếp hạng theo occurrence nhưng vẫn gộp lịch sử theo thực thể.

**Schema thẻ (rút gọn, 55 trường):** định danh (`slug`, `monogram`, `websiteUrl`) · nội dung AI (`description` = "Суть", `pain` = "Боль") · phân loại (`stream`, `audience`, `layer1/2/3`, `topicTags`) · bằng chứng (`sourceUrls`, `sourceLabels`, `badges`, `mentions`, `coverage`) · đo lường (`score`, `starsGrowth7d`, `swMonthlyVisits`, `funding*`, `jobOpenings`, `russiaAudience`) · phán đoán (`assistantPotential{verdict, confidence, reason}`) · vòng đời (`firstSeenAt`, `viewedAt`, `reaction`).

**Nguồn (7, lệch mạnh):** Product Hunt 637 (37%) · Trendshift 383 (23%) · Wellfound 271 (16%) · Watcha 158 (9%) · GitHub trending 108 (6%) · gọi vốn 139 (8%).

> **Điểm chí mạng:** "radar Nga" nhưng **nguyên liệu gần như toàn cầu**. Chất Nga nằm ở lớp diễn giải, không nằm ở nguồn. Đó là kẽ hở RIGHTLY lấp được bằng nguồn bản địa thật.

---

## 3. Chất lượng phán đoán — mỏng hơn vẻ ngoài

| Chỉ số | Giá trị thật |
|---|---|
| Hồ sơ `coverage: provisional` | **1.409 / 1.699 (83%)** |
| Thẻ không có điểm | 432 |
| Điểm trung vị | **8/100** (trung bình 16, cao nhất 81) |
| Thẻ ≥ 60 điểm | **45 / 1.699** |
| `assistantPotential` để trống | **1.696 / 1.699** (verdict "no", reason "Не оценивается") |

Họ **trung thực** (dám cho điểm thấp, dám để trống, hiển thị nhãn `provisional`) nhưng **không có lớp phán đoán thật**: không next-best-action, không người liên hệ, không vòng học. Sai lầm thiết kế: mặc định sort `newest` → phần lớn thẻ điểm 0–10, người dùng phải bật filter "50+" mới thấy giá trị.

---

## 4. Những mẫu UX đáng copy

| Mẫu | Nội dung | Áp vào đâu |
|---|---|---|
| **Guest-first** | Không tài khoản vẫn đọc toàn bộ feed, lưu, lọc; khách sống 30 ngày; nâng cấp đúng lúc **sắp mất** ("Đừng để mất mục yêu thích") | `RAD-038`, `RAD-040` |
| **Thẻ 2 dòng vàng** | "Суть" (năng lực) + "Боль" (nỗi đau, khuôn *"X phải … thay vì …"*) + badge traction ngay dưới tên | `RAD-009`, `RAD-010` |
| **`coverage` hiển thị** | `provisional / partial / complete` — nhãn trung thực thay vì giả vờ đầy đủ | `RAD-012` |
| **View semantics** | Chỉ tính "đã đọc" khi thẻ trong viewport ≥ **1,5 giây**; pill "N mới" không tự chèn | `RAD-020` |
| **One-pager có phản biện** | 8 bước có tên + "tiến trình ước lệ"; báo cáo có *Kết luận chính · Ủng hộ/Phản bác · Verdict 3 mức · Nguồn · Giới hạn* | `RAD-029`, `RAD-031` |
| **Microcopy** | "Уже загруженные карточки остаются в ленте", "Условный прогресс, не процент готовности" | văn phong lỗi/trạng thái |
| **Minh bạch tầng miễn phí** | "Chỉ tín hiệu mạnh, 50 trở lên" — nói rõ ngưỡng | bộ lọc |

---

## 5. Nửa sau của sản phẩm: trống

| | Disrupt Radar | RIGHTLY (đích) |
|---|---|---|
| Đơn vị trung tâm | signal | **decision** |
| Đầu ra | đọc + báo cáo nghiên cứu | hàng đợi + NBA + lời mở + outcome |
| Vòng học | không | có (prior × delta tenant) |
| Tài khoản | cá nhân, cụm 12 từ | tenant/đội nhóm |
| Doanh thu | không | gói trả phí |
| Nguồn | toàn cầu, diễn giải bản địa | **bản địa thật** (FB group, Zalo, Voz, thầu) |

---

## 6. Phát hiện phụ: nhóm đối thủ "theo dõi nhóm Facebook"

Khi chạy thử tính năng giả thuyết của họ, báo cáo lộ ra một nhóm sản phẩm giá rẻ mà PRD chưa có:

| Sản phẩm | Làm gì | Giá công khai |
|---|---|---|
| Groups Watcher | Theo dõi từ khoá trong nhóm FB công khai **và kín**, báo lead < 60 giây | Không công bố |
| One Stop Social | Theo dõi 25 nhóm công khai/kín, từ khoá không giới hạn | $29/tháng |
| Groupboss / Group Leads | Công cụ cho **admin nhóm** | $19–49 / từ $27/tháng |

**Hệ quả:** "báo khi có từ khoá trong nhóm FB" đã là hàng phổ thông ở $19–49; theo dõi được nhóm kín gần như chắc chắn dùng phiên đăng nhập — **vùng đỏ**. Không thắng bằng độ phủ, phải thắng bằng quyết định + chống spam + đo kết quả + tiếng Việt.

---

## 7. Vì sao nó là benchmark chứ không phải đối thủ

- Họ bán "market discovery/research" cho founder/marketer Nga; RIGHTLY bán "lớp quyết định bán hàng" cho người bán B2B Việt Nam.
- Nhưng **sau khi tách tầng**, Disrupt Radar là **đối thủ trực tiếp của tầng 01** — không phải của tầng 03. Đây là lý do tầng 01 phải có làn cầu (hội thoại Việt Nam) và nguồn bản địa; nếu không, Radar chỉ là bản dịch.

---

## 8. Chưa kiểm chứng

Không xác định được đội ngũ, doanh thu, số người dùng thật. Ảnh chụp là snapshot 29/11/2026 12:30–12:35 ICT. Không chạy hypothesis thật (tránh tiêu tốn tài nguyên của họ). Phân tích bundle là đọc code minify, không source map.

## 9. Nguồn

`https://disrupt-radar.app` (đọc trực tiếp 29/11/2026) · Wayback CDX · ipinfo · API công khai mà app tự gọi · [AlternativeTo — Groups Watcher](https://alternativeto.net/software/groups-watcher/about/) · [Capterra — One Stop Social](https://www.capterra.com/p/10038992/One-Stop-Social/) · [G2 — Groupboss](https://www.g2.com/products/groupboss/pricing)
