# Phân tích đối thủ: Disrupt Radar (`disrupt-radar.app`)

**Mục đích:** mổ xẻ sản phẩm gần nhất về triết lý với Demand Signal Agent — *signal → evidence → decision* — để lấy về những gì đáng copy, những gì phải tránh, và đề xuất sửa PRD.

**Ngày phân tích:** 29/11/2026
**Phạm vi:** bản công khai (guest) + API mà app gọi + JS bundle + Wayback. Không chạy hypothesis thật (tránh tiêu tốn tài nguyên của họ), không dùng tài khoản trả tiền (họ không có).
**Bằng chứng kỹ thuật:** [2026-11-29-disrupt-radar-evidence.md](2026-11-29-disrupt-radar-evidence.md) · ảnh chụp trong [`research/assets/disrupt-radar/`](assets/disrupt-radar/)

> **Kết luận một dòng:** Disrupt Radar là bản benchmark đẹp nhất hiện có cho **nửa đầu** của sản phẩm ta (signal → evidence → verdict), và là bằng chứng rằng **nửa sau** (decision → action → outcome) vẫn còn trống. Họ làm rất tốt phần *đọc và tin*; họ gần như không làm phần *làm gì, với ai, lúc này* — đúng phần PRD của ta đặt làm trung tâm.

---

## 0. Tóm tắt cho người quyết định

| Câu hỏi | Trả lời ngắn |
|---|---|
| Đây là sản phẩm gì? | "Radar thị trường AI" tiếng Nga: feed tín hiệu startup/AI + tin thị trường + công cụ kiểm chứng giả thuyết bằng báo cáo có nguồn. Tagline: *"Xem startup nào đang tăng tốc, ông lớn ra mắt gì, và kiểm chứng giả thuyết bằng nghiên cứu có bằng chứng, không phải ý kiến."* |
| Giai đoạn? | Rất sớm: trang đầu tiên được lưu 11–12/09/2026; dữ liệu backfill từ 21/08/2026. Sản phẩm công khai, miễn phí, **không có trang giá, không blog, không SEO, không API cho khách**. |
| Có phải đối thủ trực tiếp của ta? | **Không.** Họ bán "market discovery/research" cho founder/marketer Nga; ta bán "lớp quyết định bán hàng" cho người bán B2B ở VN. Nhưng đây là **đối thủ gián tiếp về thời gian và ngân sách**, và là **benchmark thiết kế** sát nhất với §7-C/D của PRD. |
| Quy mô nội dung? | 1.699 "occurrence" của 1.361 signal (~100 ngày dữ liệu); 4 luồng: dự án sớm 809 · open-source 491 · việc làm 272 · gọi vốn 127. Nhịp mới thực tế ~4–6 signal/ngày (10–11/2026). |
| Chất lượng "phán đoán"? | **Mỏng.** 83% hồ sơ ở trạng thái `provisional`; 25% không có điểm; điểm trung vị **8/100**, chỉ 45/1.699 ≥ 60; trường `assistantPotential` (phán đoán AI) **trống ở 1.696/1.699 hồ sơ**. |
| Điểm mạnh nhất? | Mô hình dữ liệu *signal vs occurrence*, nhãn *coverage* trung thực, định dạng thẻ 2 dòng "Суть/Боль", guest-first không email, báo cáo one-pager có nguồn, minh bạch trạng thái hàng đợi, chất lượng thiết kế/mobile. |
| Điểm yếu chí mạng? | Dừng ở "nghiên cứu". Không NBA, không soạn lời, không CRM, không vòng học từ kết quả, không đội nhóm, không cảnh báo, không mô hình doanh thu. |
| Ta nên làm gì? | **Copy 10 thứ** (5 ưu tiên: occurrence, coverage, card 2 dòng, decision brief, guest-first + loss-aversion), **adapt 6 thứ** (12-word key → Zalo/Google; score → opportunity + confidence + urgency; one-pager → thêm khối hành động; báo cáo → mobile-first; nguồn → local; free → có giá), **tránh 8 bẫy** (research-only, field AI bỏ trống, mặc định sort "mới", không giá, SEO-less, không cảnh báo, single-player, API trả payload quá lớn). |

---

## 1. Nhận diện sản phẩm

### 1.1. Định vị họ tự chọn

- **Tên:** Disrupt Radar — *Радар рынка ИИ* (Radar thị trường AI).
- **Manifest PWA:** "Mobile AI discovery signal desk" — họ tự gọi là **bàn tín hiệu khám phá AI, ưu tiên mobile**.
- **Tagline (meta/OG):** *"Смотрите, какие стартапы набирают обороты, что запускают крупные игроки, и проверяйте гипотезы исследованиями с доказательствами, а не мнениями"* — tức là định vị **evidence > opinion**, đúng ngôn ngữ của PRD ta.
- **Ngôn ngữ/thị trường:** 100% tiếng Nga; `og:locale=ru_RU`; múi giờ ngày sự kiện là **MSK** (`eventDayMsk`); có trường **"Аудитория в РФ"** (ước lượng người dùng tại Nga) trên mọi thẻ. Đây là sản phẩm **bản địa hóa cho Nga**, không phải global.
- **Font:** ba family `SBSansDisplay / SBSansText / SBSansUI` — gần như chắc chắn là **SB Sans** (bộ font của Sber), tức là chọn chất liệu thiết kế Nga thay vì Inter. Màu nhấn `--radar-blue: #0080ff`, dark mode mặc định `#0a0a0a`, góc **superellipse** (`corner-shape:superellipse(1.15)`), panel bo 32px.

### 1.2. Sự thật cơ bản (đã kiểm chứng)

| Hạng mục | Giá trị | Cách kiểm chứng |
|---|---|---|
| Ra mắt công khai | ~11–12/09/2026 | Wayback CDX: bản ghi 301 ngày 11/09, HTML 200 ngày 12/09/2026; tiêu đề/description **giống hệt** bản hiện tại |
| Dữ liệu sớm nhất | `eventDate` 21/08/2026 (một vài bản ghi backfill 2023) | feed `sort=newest&after=2000` |
| Hosting | **Cloud.ru, Moscow** (AS208677), IP `95.174.93.241`; Next.js self-host, không Vercel | ipinfo + header `x-powered-by: Next.js` |
| Quy mô code | Next.js App Router + Turbopack + RSC; bundle client ~300 KB JS; 14 file font ~312 KB | Network + chunk analysis |
| Trang giá | **Không có** (`/pricing` 404); không có Stripe/YooKassa/пакет; không chữ "подписка/тариф/₽" trong bundle | 404 + grep bundle |
| SEO | **Không có** `robots.txt`, `sitemap.xml`; chỉ một route `/`; canonical luôn về root; OG image tĩnh dùng chung | curl + HTML |
| Tài khoản | Không email/mật khẩu/OAuth — **cụm 12 từ** khôi phục; guest tồn tại 30 ngày | UI + `/api/account` |
| Doanh thu | Không thấy bất kỳ dấu hiệu trả tiền nào | Toàn bộ UI + API |

**Đọc vị (suy luận, chưa xác minh):** dấu hiệu cho thấy đây là sản phẩm của **một nhóm rất nhỏ (1–2 người)** — ship nhanh, không có dấu hiệu team, không có trang giá/pháp lý/doanh thu — làm cực kỹ phần trải nghiệm và nội dung, đang tìm product-market fit trong cộng đồng founder/marketer Nga. Họ không cạnh tranh bằng giá — họ cạnh tranh bằng **chất lượng curation và cảm giác "được phân tích"**.

### 1.3. Kiến trúc thông tin: 4 "làn" (lane)

Toàn bộ app là **một route duy nhất** `/`, trạng thái nằm trong query param:

| Lane | URL | Nội dung | Ảnh |
|---|---|---|---|
| **Сигналы** (Signals) | `/?lane=projects` | Feed thẻ tín hiệu: dự án sớm, open-source, việc làm, gọi vốn | [01](assets/disrupt-radar/01-desktop-signals-feed.png) |
| **События** (Events) | `/?lane=market` | Tin thị trường theo ngày, tóm tắt 2 đoạn, nút "Спросить" (hỏi AI về tin) | [02](assets/disrupt-radar/02-desktop-market-events.png) |
| **Гипотезы** (Hypotheses) | `/?lane=hypotheses` | Nhập giả thuyết → báo cáo one-pager có nguồn | [06](assets/disrupt-radar/06-desktop-hypotheses-empty.png) |
| **Профиль** (Profile) | `/?lane=account` | Theme, tài khoản 12 từ, guest 30 ngày | [07](assets/disrupt-radar/07-desktop-account.png) |

Chi tiết thẻ mở bằng **side panel bên phải** (desktop, rộng `clamp(320px,50vw-300px,400px)`) hoặc **bottom sheet** (mobile) — không phải trang riêng, không có URL riêng cho từng thẻ (chỉ `?signal=<id>`). Đây là lựa chọn có chủ đích: **đọc nhanh, không rời ngữ cảnh**, đổi lại mất SEO và chia sẻ sâu kém.

---

## 2. Mô hình dữ liệu — bài học lớn nhất

### 2.1. `signal` ≠ `occurrence` (tín hiệu ≠ lần xuất hiện)

Đây là quyết định kiến trúc hay nhất của họ.

- `signalId` = **thực thể** (một startup, một repo, một công ty đang tuyển).
- `occurrenceId` = **lần xuất hiện trong feed** gắn với một ngày sự kiện (`eventDayMsk`, `eventDate`).
- Thực tế: **1.699 occurrence / 1.361 signal → 19,9% là xuất hiện lại**; cá biệt có signal xuất hiện **6 lần** (ví dụ `minimind`, `orca`, `AI Passport` — trending lại ở các tuần khác nhau).

Tác dụng:

1. Không coi một dự án trending 3 tuần là 3 "startup mới".
2. Cho phép xếp hạng theo *lần xuất hiện* (mới, đang nóng) mà vẫn gộp lịch sử theo *thực thể*.
3. Là nền để chống lặp khi soạn lời/gửi tin — đúng thứ PRD ta gọi là "kiểm tra lặp khuôn" ([PRD.md §4](../PRD.md#L127)) và "hạn dùng" ([archive/08-kien-truc-2.2-gop.md §7.6](../archive/08-kien-truc-2.2-gop.md#L800)).

> **Bài học:** nếu Demand Signal Agent chỉ có một bảng `signal`, ta sẽ spam cùng một người mua nhiều lần khi họ xuất hiện lại. **Phải tách thực thể và lần xuất hiện** ngay từ schema.

### 2.2. Schema một thẻ (rút gọn từ payload thật)

| Nhóm | Trường tiêu biểu | Ý nghĩa |
|---|---|---|
| Định danh | `id`, `slug`, `name`, `monogram`, `websiteUrl`, `githubRepo` | Thực thể + nhận diện thị giác |
| Nội dung AI | `description` ("Суть"), `pain` ("Боль"), `shortDescription` | 1–2 câu: nó là gì / nó giải nỗi đau nào |
| Phân loại | `stream`, `audience[]`, `layer1/2/3[]`, `topicTags` | 4 luồng + người dùng + 3 lớp (môi trường/giao diện/kịch bản) |
| Bằng chứng | `sourceUrls[]`, `sourceLabels[]`, `badges[]`, `mentions[]`, `coverage` | Nguồn, huy hiệu traction, nhắc đến, độ phủ |
| Đo lường | `score` (Disrupt Score), `rankScore`, `upvotes`, `starsNow`, `starsGrowth7d/30d`, `swMonthlyVisits`, `swAccelerating`, `funding*`, `jobOpenings`, `employeeRange`, `russiaAudience` | Tín hiệu định lượng từ nhiều nhà cung cấp |
| Phán đoán | `assistantPotential{verdict,confidence,reason}` | Chỗ dành cho "AI đánh giá tiềm năng trợ lý" — **gần như luôn trống** |
| Vòng đời | `firstSeenAt`, `updatedAt`, `viewedAt`, `viewCount`, `reaction`, `userAction`, `coverage`, `noDataTraction` | Trạng thái đọc/phản hồi của người dùng |

Chi tiết đầy đủ 55 trường: [evidence §2](2026-11-29-disrupt-radar-evidence.md). Payload mẫu: [`sample-signal-payload.json`](assets/disrupt-radar/sample-signal-payload.json).

### 2.3. Nguồn dữ liệu: 7 nguồn, phân bố lệch

| Nguồn (`sourceLabels`) | Số occurrence | Vai trò |
|---|---|---|
| `producthunt` | **637** (37%) | Dự án mới ra mắt |
| `trendshift` | **383** (23%) | Repo/dự án đang trend + huy hiệu `Trendshift #N` |
| `wellfound:*` (3 role) | **271** (16%) | Việc làm AI/ML/Data → suy ra "đang mở rộng đội" |
| `watcha` | **158** (9%) | Bảng launch sản phẩm Trung Quốc |
| `github-trending` | **108** (6%) | Sao/tăng trưởng repo |
| `aifunding` + `techcrunch-*` + `a16z-speedrun` | **139** (8%) | Gọi vốn |
| `mentions`: X / Hacker News / Reddit / Product Hunt | không tổng hợp | Nhắc đến xã hội (chỉ hiện ở panel chi tiết) |

Đo lường bổ trợ: **SimilarWeb** (traffic tháng, tăng tốc), **AppGoblin** (app store), **GitHub** (sao 7/30 ngày), **Wellfound** (lương, equity, địa điểm), cùng ước lượng **audience Nga**.

> **Nhận xét:** đây là "radar Nga" nhưng **nguyên liệu gần như toàn cầu** (Product Hunt, GitHub, Watcha, Wellfound, TechCrunch). Chất Nga nằm ở *lớp diễn giải* (tiếng Nga, audience Nga, hệ quả cho thị trường Nga), không nằm ở nguồn. Đó là kẽ hở ta có thể lấp ở VN: **nguồn bản địa thật** (Facebook group, YouTube, TikTok, tuyển dụng, đấu thầu tiếng Việt) là thứ họ không có và khó copy.

### 2.4. Phân loại 3 lớp (taxonomy)

| Lớp | Giá trị | Phân bố |
|---|---|---|
| `layer1` — **Среда** (môi trường) | `desktop` 1.480 · `mobile` 133 · `other_device` 86 | 87% desktop |
| `layer2` — **Интерфейс** (giao diện) | `ui_genui` 994 · `keyboard_text` 275 · `voice` 228 · `other` 202 | 58% UI/genUI |
| `layer3` — **Сценарии** (kịch bản) | `productivity` 1.413 · `other` 1.074 · `education` 224 · `social` 219 · `video` 185 · `fun` 171 · `wellness` 114 | đa nhãn |
| `audience` | `business` 755 · `consumer` 501 · `developer` 443 | đa nhãn |
| `stream` | `early_projects` · `opensource` · `jobs` · `funding` | 4 luồng |

Bộ lọc trong UI tương ứng: *Источник сигнала* (4 luồng), *Тип пользователя* (Business/Consumer/Developer), *Слои* (3 lớp), *Disrupt Score 50+*, *Скрыть просмотренные* ([03](assets/disrupt-radar/03-desktop-filters.png)). Đây là cách họ biến enrichment thành **bộ lọc bán được** — không chỉ để đẹp.

### 2.5. "Disrupt Score": thang điểm và cách họ trung thực

Thang **0–100**, mô tả trong tooltip: *"Disrupt Score: đánh giá triển vọng của dự án"*. Nhãn theo điểm:

| Điểm | Nhãn hiển thị |
|---|---|
| không có dữ liệu | "Нет Данных" (không có dữ liệu) |
| 0 | "Нулевой потенциал" (tiềm năng bằng không) |
| 1–19 | "Низкий потенциал идеи" (tiềm năng thấp) |
| 20–59 | "Средний потенциал идеи" (trung bình) |
| 60–99 | "Идея проекта стоит внимания" (đáng để ý) |
| 100 | "Высокая вероятность успеха!" (khả năng thành công cao) |

Phân bố thật (n = 1.267 thẻ có điểm): **trung vị 8**, trung bình 16, cao nhất 81; **240 thẻ = 0**; chỉ **45 thẻ ≥ 60**. 432 thẻ không có điểm (216/272 `jobs` và 115/127 `funding`). Nói cách khác: **họ dám cho điểm thấp và dám để trống**, không thổi phồng.

Nhưng cái giá: feed mặc định `sort=newest` hiển thị phần lớn thẻ điểm 0–10 → **mật độ giá trị thấp**, người dùng phải bật filter "50+" mới thấy thứ đáng đọc. Đây là lỗi thiết kế mặc định (nên mặc định sort theo điểm hoặc trộn "mới + mạnh").

### 2.6. `coverage` — nhãn trung thực nhất của họ

Mỗi thẻ có `coverage`:

| Giá trị | Số lượng | Nghĩa |
|---|---|---|
| `provisional` | **1.409 (83%)** | Dữ liệu tạm, chưa xác minh đủ |
| `complete` | 182 (11%) | Đủ trường, đã xác minh |
| `partial` | 108 (6%) | Một phần |

Họ **hiển thị** trạng thái này (badge "provisional", "частично") thay vì giả vờ mọi thẻ đều đầy đủ. Đây là bài học trực tiếp cho §7.3 "độ tin cậy" của ta: **hiển thị độ phủ và độ tin cậy, thay vì chỉ một điểm số**.

### 2.7. "Phán đoán" của họ mỏng hơn vẻ ngoài

- 1.696/1.699 thẻ có `assistantPotential = {verdict:"no", confidence:"low", reason:"Не оценивается"}` — tức là **trường dành cho AI judgment gần như chưa chạy**.
- Chỉ 3 thẻ có verdict `yes` (reason rất chung).
- Không có "next best action", không có "nên làm gì", không có đối tượng cụ thể để liên hệ.

**Đây chính là khoảng trống chiến lược.** Họ có *evidence layer* tốt, *judgment layer* mới ở dạng khung, *action layer* hoàn toàn trống. PRD ta đặt Decision + Action + Outcome làm trung tâm — nghĩa là ta không cần thắng họ ở discovery, chỉ cần thắng ở **quyết định và kết quả**.

---

## 3. Luồng người dùng & những mẫu UX đáng copy

### 3.1. Guest-first: không đăng ký vẫn dùng được toàn bộ feed

- Mở app → `POST /api/guest` tạo profile ẩn danh (cookie `dr_profile`, httpOnly).
- Guest đọc **toàn bộ 1.699 tín hiệu**, lọc, tìm, lưu, đánh giá, xem chi tiết.
- Guest tồn tại **30 ngày** ("Гостевой профиль хранит данные 30 дней и виден только вам").
- "Nâng cấp" = **tạo tài khoản bằng cụm 12 từ** (client hiển thị, người dùng tự lưu); không email, không mật khẩu, không OAuth.
- Khôi phục trên thiết bị khác = nhập 12 từ; dữ liệu (đánh giá, đọc, con trỏ feed, giả thuyết) đi theo.
- Có cơ chế **di trú lịch sử guest** khi tạo tài khoản ("Перенести историю гостевого профиля?").

**Điểm cực hay:** họ đặt lời mời nâng cấp đúng **khoảnh khắc mất mát** — trong tab Избранное trống:

> *"Не потеряйте избранное. Гостевой профиль живёт 30 дней в этом браузере. Аккаунт вернёт избранное и оценки на другом устройстве."*
> (Đừng để mất mục yêu thích. Hồ sơ khách chỉ sống 30 ngày trong trình duyệt này. Tài khoản sẽ mang mục yêu thích và đánh giá sang thiết bị khác.)

Đây là mẫu conversion đáng copy: **không chặn, không bán, chỉ nhắc cái họ sắp mất**.

**Nhưng:** 12 từ là rào cản quá cao với SMB Việt Nam. Ta nên **học nguyên tắc** (zero-friction, dữ liệu thuộc về người dùng, chuyển đổi bằng mất mát) chứ không copy cơ chế.

### 3.2. Cơ chế feed: "revision" + "view semantics"

- Client giữ `sessionId` + `revision`; mỗi lần đổi thẻ đang đọc, gọi `PATCH /api/feed/session` với `expectedRevision`; server trả revision mới, **409 nếu lệch** → client refetch. Đây là optimistic concurrency cho vị trí đọc.
- `POST /api/views` với `reason: "open"` rồi `reason: "active_1500ms"` — **chỉ tính là "đã đọc" khi thẻ nằm trong viewport ≥ 1,5 giây**. Từ đó có filter *Скрыть просмотренные* (ẩn đã đọc) và số "mới".
- Poll `count=1` mỗi 30 giây → hiện pill *"Перейти к N новым сигналам"* (đi tới N tín hiệu mới), không tự động chèn bài gây nhảy scroll.
- `POST /api/actions` với `kind: like|dismiss|top` (thích / không thích / lưu), `cleared` để bỏ; cập nhật optimistic, rollback + toast nếu lỗi.
- Chia sẻ = copy deep link `?signal=<id>`; không có tracking share, không có ảnh OG riêng.

**Bài học:** định nghĩa "đã đọc" bằng hành vi, không bằng click; tách "mới" khỏi "đã xem"; không tự động đẩy nội dung mới vào mặt người đang đọc. Ba thứ này rất hợp với feed quyết định của ta (§7-H).

### 3.3. Thẻ tín hiệu: 2 dòng vàng

Mọi thẻ đều có cùng cấu trúc:

```
[Tên dự án]  [Luồng: Ранние проекты / Opensource / Вакансии]
•  [ngày]

Суть: <1–2 câu: nó là gì, làm được gì>
Боль: <1 câu: người dùng đau ở đâu, dạng "X phải ... thay vì ...">

[Поделиться]  [Score]
```

- "Суть" mô tả **năng lực**; "Боль" mô tả **nỗi đau của người dùng cuối** — không phải lợi ích của người bán.
- Dòng "Боль" gần như luôn theo khuôn *"<người dùng> phải <làm thủ công> thay vì <kết quả mong muốn>"*. Đây là khuôn ta có thể dùng cho `reason` của Decision: **nỗi đau bằng ngôn ngữ người dùng, không phải bằng tính năng**.
- Badge traction nằm ngay dưới tên: `Trendshift #8`, `+520★ / 7d`, `+4 вакансий`, `SW ускоряется`, `Series A`… Bằng chứng phải **nhìn thấy trong 1 giây**, không giấu trong panel.

### 3.4. Chi tiết: panel phải, 5 khối

[04-desktop-signal-detail-panel.png](assets/disrupt-radar/04-desktop-signal-detail-panel.png)

| Khối | Nội dung |
|---|---|
| Header | Monogram, tên, "Источник · Wellfound", nút mở nguồn |
| **Подробности** | Mô tả, pain, thông tin dự án |
| **Рынок и финансирование** | *Основная аудитория* (Business/Consumer/Developer), *Аудитория в РФ* (khoảng), *Финансирование* ("Нет подтверждения" nếu không có) |
| **Слои** | Среда / Интерфейс / Сценарии |
| **Медиа / Упоминания в сети** | Traffic tháng (SimilarWeb), nhắc đến theo nền tảng (X, Hacker News, Reddit, Product Hunt) kèm tiêu đề/tác giả/ngày |
| **Вакансии** | Quy mô nhân sự + danh sách role, lương, equity, địa điểm, "cách đây N ngày" |

Không có nút "mua", "liên hệ", "chia sẻ cho đội". Panel là **nơi đọc, không phải nơi hành động**.

### 3.5. Events + "Спросить": biến tin thành hội thoại

- Feed tin thị trường theo ngày (Сегодня/Вчера), tóm tắt **2 đoạn**: *cái gì đã xảy ra* + *hệ quả/vận hành cụ thể*.
- Mỗi tin có nút **Спросить** mở drawer: tiêu đề "Разберите новость", phụ đề *"Hỏi về hệ quả, rủi ro hoặc cách áp dụng bản cập nhật"*, chip câu hỏi nhanh: **"Почему это важно" / "Кому это выгодно" / "Что дальше" / "Какие риски" / "Разбери по пунктам"**, ô nhập "Вопрос о новости".
- State của tin (`view`/`resume`) được lưu để lần sau đọc tiếp.

**Bài học:** hạ chi phí đặt câu hỏi bằng **câu hỏi gợi ý đúng 5 khung tư duy** (vì sao quan trọng / ai hưởng lợi / tiếp theo là gì / rủi ro / chi tiết). Ta có thể dùng đúng 5 khung này cho "hỏi về một quyết định".

### 3.6. Hypotheses: đầu vào một câu, đầu ra một trang

- Empty state: *"Опишите идею или риск — подготовим короткий отчёт с проверяемыми источниками"* (Mô tả ý tưởng hoặc rủi ro — chúng tôi chuẩn bị báo cáo ngắn với nguồn kiểm chứng được).
- Khi chạy: hiện **8 bước có tên** và trạng thái hàng đợi; ghi rõ *"Условный прогресс, не процент готовности"* (tiến trình ước lệ, không phải % hoàn thành) — trung thực hiếm thấy.
- Kết quả: one-pager (mục 4). Có **Excel export**, **share**, và **feedback đồng ý / không đồng ý** trên báo cáo ("согласен" / "считаю иначе").
- Có **demo report** (id bắt đầu `demo`) và **screenshot mode** `?screenshot=1` để chụp ảnh marketing.

### 3.7. Ngôn ngữ microcopy: đáng học

| Tình huống | Copy của họ | Vì sao hay |
|---|---|---|
| Hết feed | *"Всё в нашем мире конечно, как и эта лента"* | Hài, không corporate; giảm cảm giác "hết hàng" |
| Lỗi tải | *"Уже загруженные карточки остаются в ленте"* | Nói rõ cái gì còn, cái gì mất |
| Hàng đợi | *"Запрос принят, ждём свободный слот"* | Giải thích vì sao chờ |
| Tiến trình | *"Условный прогресс, не процент готовности"* | Không giả vờ chính xác |
| Không có dữ liệu | *"Нет Данных"* + lý do | Trung thực |
| Yêu thích trống | *"Не потеряйте избранное…"* | Chuyển đổi bằng mất mát |
| Bộ lọc | *"Только сильные сигналы, 50 и выше"* | Nói rõ ngưỡng, không mơ hồ |

### 3.8. Thiết kế & mobile

- Desktop: cột giữa **600px**, nav trái, panel phải mở bằng `:has()` + animation "seam" 1px; breakpoint 1024px.
- Mobile: **bottom nav** 4 tab (`.radar-bottom-nav`), safe-area inset, sheet filter/detail; mọi thứ một tay.
- Dark mặc định, không có "light flash"; tôn trọng `prefers-reduced-motion`; font size 15/16px, letter-spacing âm nhẹ; radius lớn; superellipse.
- **Nhưng** 14 file font (~312 KB) + 300 KB JS → cold start nặng; FCP ~3,4 s khi đo từ VN (server Moscow), có preloader 3 s và "safety timeout" 12 s.

---

## 4. Hypothesis one-pager — "decision artifact" của họ

Đây là phần đáng nghiên cứu nhất, vì nó là **sản phẩm trí tuệ** thật của họ.

### 4.1. Pipeline 8 bước (lấy từ bundle)

1. Понимание запроса о гипотезе — hiểu yêu cầu
2. Сбор информации из источников — thu thập nguồn
3. Поиск проектов — tìm dự án liên quan
4. Поиск ключевой информации — tìm thông tin then chốt
5. Валидация и генерация контраргументов — kiểm chứng + tạo phản biện
6. Генерация отчёта — sinh báo cáo
7. Уточнение формулировок — tinh chỉnh câu chữ
8. Финализация отчёта — hoàn thiện

Trạng thái: `submitting → queued → researching → complete | failed`; lỗi có thông điệp riêng ("Исследование завершилось без валидного отчёта…").

### 4.2. Cấu trúc one-pager (đầy đủ)

| Khối | Nội dung | Giá trị cho ta |
|---|---|---|
| Header | Tiêu đề + câu giả thuyết gốc | Tái sử dụng nguyên văn câu hỏi của người dùng |
| **Ключевые метрики** | 2–4 KPI (label/value/caption) | "Số liệu nào chứng minh?" |
| **Главное** | Kết luận chính (mainConclusion) | Trả lời trước, giải thích sau |
| **Что это такое** | Định nghĩa ngắn | Chuẩn hóa khái niệm |
| **Какие боли решает** | Danh sách pain (lead + detail) | Nỗi đau cụ thể, không chung chung |
| **Аргументы «за» / «против»** | 2 cột có icon, mỗi ý lead + detail | **Cấu trúc phản biện** — thứ hầu hết tool thiếu |
| **Аудитория и размер рынка** | Bảng segment + value, highlight **RU SOM** | Quy mô thị trường địa phương |
| **Подходит ли гипотеза для РФ** | Bullet + kết luận | Bản địa hóa phán đoán |
| **Конкурентный ландшафт · N công ty** | Mỗi công ty: website, vai trò, pain, metrics, funding, **аналог в РФ** | Cạnh tranh + đối chiếu bản địa |
| **Вердикт discovery** | Điểm tiềm năng (probability), nhãn, **Взаимодействий в день** (tần suất tương tác, có thể "Нет данных"), **Факторы оценки** (Аудитория / Рост / Конкуренция + nhận xét), **Сценарии** (bảng tên + tiềm năng) | **Decision layer** thực sự |
| **Источники** | Danh sách link + disclaimer | Truy vết |

### 4.3. Điều đáng copy nguyên xi

1. **Kết luận trước, bằng chứng sau** ("Главное" ở đầu).
2. **Cặp "Аргументы за / против"** — buộc mô hình phải phản biện chính mình; ta có thể dùng cho `reason` + `risk` của Decision.
3. **Verdict có 3 lớp**: điểm (probability) + nhãn (High/Watch/Low) + **yếu tố cấu thành** (audience/growth/competition) — người đọc thấy *vì sao* điểm như vậy.
4. **Bản địa hóa thị trường**: SOM nội địa + "có phù hợp Nga không" + "đối thủ tương đương trong nước". Với ta: **SOM Việt Nam + "có phù hợp VN không" + "đối thủ/đối tác nội địa"**.
5. **"Tần suất tương tác/ngày"** — một trường định lượng nhu cầu rất thực dụng (và họ dám để "Нет данных").
6. **Scenario table** — các kịch bản với tiềm năng khác nhau.
7. **Source list + disclaimer** ở cuối; **Excel export** để mang đi họp.
8. **Feedback agree/disagree** ngay trên báo cáo — nhãn chất lượng quý hơn like.

### 4.4. Điều họ thiếu (và ta phải có)

- Không có **"vậy làm gì bây giờ?"** — không NBA, không người liên hệ, không mẫu lời mở, không thời điểm.
- Không có **kết quả** — báo cáo không được nối với "đã gửi cho ai, phản hồi gì, có meeting không".
- Không có **vòng học** — agree/disagree không quay lại cải thiện mô hình (không thấy cơ chế).
- Không có **hợp tác** — một người, một cụm 12 từ; không chia sẻ cho đội, không phân quyền.

Nếu ta lấy one-pager của họ và thêm 4 khối **Hành động / Người / Lời mở / Cách đo**, ta có một artifact mạnh hơn hẳn — và nó nằm đúng §7-C/D/E của PRD.

---

## 5. Kỹ thuật & vận hành

| Hạng mục | Quan sát |
|---|---|
| Frontend | Next.js App Router + Turbopack + RSC (React 19), Tailwind v4, shadcn/Radix, `vaul` drawer, `sonner` toast, `react-aria` |
| Trạng thái | Query param `lane`, `signal`, `view`, `run`, `screenshot`; client cache + optimistic update |
| API | REST, JSON; guest cookie; `PATCH /api/feed/session` revision; cursor `before/after/anchorOccurrenceId`; `count=1` để lấy `totalMatching` |
| Telemetry | Tự dựng: `POST /api/audience/visit`, `POST /api/telemetry/ui-latency`, `trackUiRequest` đo độ trễ cho hành động > 250 ms; không có GA/PostHog/Sentry trong client |
| Privacy | Không email; dữ liệu gắn profile ẩn danh; import/export thủ công 5 nhóm dữ liệu (đánh giá, đọc, phiên feed, giả thuyết, feedback) |
| Export | Excel one-pager qua `POST /api/hypotheses/:id/export`; lỗi `export_backend_unavailable` ("chỉ hỗ trợ PostgreSQL") → lộ việc dev dùng SQLite |
| Hosting | Cloud.ru Moscow, self-host; không CDN rõ ràng; TTFB ~0,8–1,2 s từ VN |
| Hiệu năng | 735 KB tổng cold; JS ~300 KB; font ~312 KB; FCP ~3,4 s; DOM lớn (feed 20 thẻ + panel) |
| PWA | Manifest standalone, icon, theme-color; không thấy service worker/push |
| Điểm yếu kỹ thuật | Một route + canonical root → **SEO = 0**; API cho phép `after=2000` trả **4,9 MB** một request; 83% provisional; field AI bỏ trống; không rate-limit thấy được |

Chi tiết API map + schema đầy đủ: [evidence](2026-11-29-disrupt-radar-evidence.md).

---

## 6. So sánh với Demand Signal Agent

### 6.1. Định vị: không cùng sân, nhưng cùng "nửa đầu"

| | Disrupt Radar | Demand Signal Agent (ta) |
|---|---|---|
| Người dùng | Founder/marketer Nga theo dõi thị trường AI | Người bán B2B VN cần quyết định "làm gì, với ai, lúc này" |
| Đơn vị trung tâm | **Signal** (dự án/tin) | **Decision** ([PRD §3.2](../PRD.md#L108)) |
| Nguồn | Global: PH, GitHub, Watcha, Wellfound, TC | Local + xám có kiểm soát: FB, YouTube, TikTok, tuyển dụng, đấu thầu ([PRD §10](../PRD.md#L502)) |
| Đầu ra | Đọc + báo cáo nghiên cứu | NBA + lời mở + CRM + outcome ([PRD §7-C/D/E](../PRD.md#L296)) |
| Vòng học | Không | Prior × delta tenant ([KIEN-TRUC §8](../archive/08-kien-truc-2.2-gop.md#L847)) |
| Tài khoản | Cá nhân, 12 từ | Tenant/đội nhóm ([PRD §11](../PRD.md#L555)) |
| Doanh thu | Không có | Gói giá giả thuyết ([PRD §11](../PRD.md#L555)) |

### 6.2. Họ hơn ta ở đâu (phải học)

1. **Mô hình dữ liệu có nhịp thời gian** (signal/occurrence, event day, re-entry).
2. **Nhãn trung thực** (coverage, "Нет данных", "условный прогресс") — tạo niềm tin.
3. **Định dạng thẻ 2 dòng** + badge bằng chứng trong 1 giây.
4. **One-pager có phản biện** — artifact để đọc, in, gửi, họp.
5. **Guest-first, zero-friction** + dữ liệu thuộc về người dùng.
6. **Chất lượng thị giác/mobile** — cảm giác "sản phẩm xịn" mà không cần marketing.
7. **Đo lường hành động** (view semantics, UI latency) ngay từ ngày đầu.

### 6.3. Ta hơn họ ở đâu (phải giữ)

1. **Hành động**: NBA, soạn lời, kiểm tra lặp khuôn, an toàn tài khoản khách.
2. **Vòng học từ outcome** — thứ không thể copy bằng crawler.
3. **Nguồn bản địa** — rào cản ngôn ngữ/pháp lý/đối tác.
4. **Multi-tenant + đội nhóm** — B2B thật cần nhiều người, phân quyền, CRM.
5. **Tích hợp** (CRM/webhook/Zalo) — họ không có.
6. **Mô hình doanh thu rõ** — họ miễn phí, không có tín hiệu WTP.

---

## 7. Bài học áp dụng — cụ thể, có ưu tiên

### 7.1. ADOPT (làm ngay, 1–2 tuần, không cần đổi kiến trúc lớn)

| # | Điều học | Áp dụng vào | Việc cụ thể |
|---|---|---|---|
| A1 | `signal` ≠ `occurrence` | Schema ([KIEN-TRUC §2.2](../archive/08-kien-truc-2.2-gop.md#L62)) | Thêm bảng/khái niệm `occurrence` gắn `signal` + `event_day` + `source`; đếm `re-entry_count`; cap số lần xuất hiện/tuần cho mỗi signal |
| A2 | `coverage` + "không đủ dữ liệu" | [PRD §7.3](../PRD.md#L714) | Enum `provisional/partial/complete`; nếu thiếu dữ liệu hiển thị "chưa đủ dữ liệu" thay vì điểm 0; log lý do |
| A3 | Thẻ 2 dòng "Суть/Боль" | UI Decision card | Template cứng: `what` (năng lực) + `pain` (nỗi đau người mua, khuôn "X phải … thay vì …") + 2 badge bằng chứng |
| A4 | One-pager có phản biện | [PRD §7-C](../PRD.md#L296) | Spec `Decision Brief` 8 khối (xem 7.4) — **mobile-first**, đọc được trong 90 giây |
| A5 | Guest-first + loss-aversion | [PRD §7-G](../PRD.md#L349) | Cho xem 5 decision miễn phí không cần tài khoản; mời đăng nhập ở lúc họ bấm lưu/chia sẻ; nói rõ dữ liệu 30 ngày |
| A6 | Feedback "đồng ý/không đồng ý" | [PRD §7-F](../PRD.md#L339) | Trên mỗi brief: `agree/disagree` + lý do 1 dòng; lưu làm nhãn chất lượng cho mô hình |
| A7 | View semantics + unviewed + "N mới" | [PRD §7-H](../PRD.md#L358) | `reason=open` vs `active_1500ms`; filter ẩn đã xem; pill "N quyết định mới" thay vì tự chèn |
| A8 | Queue 8 bước + tiến trình ước lệ | Luồng soạn lời/brief | Hiển thị đúng 5–8 bước có tên, trạng thái `queued/researching`, câu "tiến trình ước lệ" |
| A9 | Telemetry hành động + latency | [PRD §5.2](../PRD.md#L164) | Đo `decision.open`, `brief.generate`, `outreach.copy`, `crm.push` + thời gian; ngưỡng 250 ms |
| A10 | Screenshot/demo mode + deep link | GTM | `?screenshot=1` để chụp ảnh; «decision mẫu» công khai; OG riêng cho từng decision (họ thiếu) |

### 7.2. ADAPT (làm ở beta, cần thiết kế lại cho VN)

| # | Điều học | Đừng copy | Làm thay thế |
|---|---|---|---|
| B1 | Xác thực 12 từ | Bắt người dùng SMB nhớ 12 từ | Zalo/Google one-tap + magic link; vẫn cho "chế độ khách" và export dữ liệu |
| B2 | Một điểm "Disrupt Score" | Gộp tiềm năng + độ tin cậy + độ khẩn | Tách 3 trường: `opportunity` (tiềm năng), `confidence` (bằng chứng), `urgency` (thời điểm); hiển thị riêng |
| B3 | One-pager dài 10 khối | Bắt người bán đọc 10 khối trên mobile | Rút còn **7 khối**, 2 khối đầu trả lời "có nên làm gì" trong 20 giây |
| B4 | Feed toàn cầu | Copy nguồn PH/GitHub/Watcha | Nguồn local theo [PRD §10.2](../PRD.md#L512); giữ PH/GitHub làm tín hiệu phụ, không làm lõi |
| B5 | 100% miễn phí | Không có tín hiệu WTP | Đặt giá ngay từ beta ([PRD §11](../PRD.md#L555)); đo "decision → meeting" để chứng minh giá trị |
| B6 | Font/thị giác nặng | 312 KB font + preloader 3 s | 1 font variable + system fallback; FCP < 2 s trên 4G VN |

### 7.3. AVOID (bẫy của họ)

1. **Research-only**: báo cáo hay nhưng không dẫn tới hành động → người dùng đọc xong vẫn phải tự làm. Ta phải kết thúc bằng "làm gì".
2. **Field AI để trống**: đừng ship schema có `assistantPotential` rồi 99,8% là "Не оценивается". Nếu chưa làm được, đừng đưa vào UI.
3. **Mặc định sort "mới"**: mật độ giá trị thấp (trung vị 8/100). Mặc định nên là "mạnh + mới" hoặc có chế độ "top 5 hôm nay".
4. **Không có giá/không có WTP**: miễn phí không chứng minh được nhu cầu trả tiền.
5. **SEO-less single route**: share đẹp nhưng Google không thấy; growth phụ thuộc tai truyền miệng.
6. **Không cảnh báo/không digest**: không có lý do quay lại mỗi sáng; PWA không push.
7. **Một người dùng**: 12 từ + không chia sẻ = chặn B2B team.
8. **API trả 4,9 MB**: giới hạn window, phân trang thật, nén.

### 7.4. Đề xuất sửa PRD (cần duyệt)

Đây là các thay đổi mình đề xuất, **chưa sửa file** — chờ anh/chị duyệt:

1. **[PRD §2](../PRD.md#L38) — thêm khái niệm `Occurrence`**: tách "thực thể" (Signal/Person/Org) và "lần xuất hiện" (Occurrence) + quy tắc chống lặp theo thời gian. Lý do: 19,9% tín hiệu của Disrupt Radar là xuất hiện lại; nếu gộp, ta sẽ spam.
2. **[PRD §7-C](../PRD.md#L296) — thêm artifact `Decision Brief`** với 8 khối: *Kết luận · Vì sao bây giờ · Nỗi đau (nguyên văn) · Ủng hộ / Phản đối · Ai liên hệ · Làm gì tiếp · Cách đo · Nguồn & độ tin cậy*. Đây là bản adapt từ one-pager của họ + 4 khối hành động.
3. **[PRD §7.3](../PRD.md#L714) — thêm 3 trường hiển thị**: `coverage` (provisional/partial/complete), `confidence` (0–1), `opportunity` (0–100) — **ba trường tách bạch, không gộp thành một "score"**; quy tắc UI: thiếu dữ liệu thì hiện "chưa đủ dữ liệu", không bịa điểm.
4. **[PRD §7-G](../PRD.md#L349) — onboarding guest-first**: 5 quyết định miễn phí không cần tài khoản; đăng nhập Zalo/Google ở thời điểm lưu/chia sẻ; nói rõ dữ liệu khách 30 ngày; cho export/import.
5. **[PRD §7-F](../PRD.md#L339) — thêm feedback `agree/disagree` trên brief** (kèm lý do) làm nhãn học, bên cạnh outcome.
6. **[PRD §7-H](../PRD.md#L358) — thêm "N mới" + unviewed filter + view semantics** (mở / đọc ≥1,5 s) và deep link mỗi decision.
7. **[Phụ lục A.1](../PRD.md#L722) — thêm dòng "Disrupt Radar"** vào bảng đối thủ gián tiếp/benchmark (không phải đối thủ trực tiếp), kèm kết luận: *discovery + evidence đã có người làm rất tốt; khoảng trống là action + outcome + local.*

### 7.5. Nếu Disrupt Radar tiến vào thị trường của ta

**Kịch bản:** họ thêm tiếng Anh, thêm nguồn SEA, thêm "outreach" — lúc đó họ thành đối thủ trực tiếp ở phân khúc "founder/agency tự làm outbound".

**Lợi thế ta phải dựng trước:**

1. **Dữ liệu outcome** (meeting/deal) theo tenant — họ không có và không thể mua.
2. **Nguồn local** (FB group kín, YouTube/TikTok tiếng Việt, đấu thầu) — họ không có pháp lý/đối tác.
3. **Hợp tác đội nhóm + CRM** — họ single-player.
4. **An toàn tài khoản khách** — họ không đụng tới tài khoản người dùng; ta thiết kế để *không bao giờ* dùng tài khoản khách, đó là điểm bán.
5. **Giá theo kết quả** — họ free, không có gói; ta có thể định giá theo "cuộc hẹn" để khác biệt.

---

## 8. Việc nên làm tuần này

- [ ] Chốt schema `Signal` vs `Occurrence` (A1) — 1 ngày, ảnh hưởng toàn bộ pipeline.
- [ ] Viết spec `Decision Brief` 8 khối (A4 + 7.4.2) — 1 ngày; dùng làm artifact trung tâm của beta.
- [ ] Thêm `coverage`/`confidence`/`opportunity` vào schema + quy tắc hiển thị (A2 + 7.4.3).
- [ ] Thiết kế guest-first 5 decision + điểm chuyển đổi "mất dữ liệu" (A5).
- [ ] Đặt telemetry 4 hành động + latency (A9) trước khi mời beta.
- [ ] Cập nhật Phụ lục A.1 PRD với dòng Disrupt Radar (7.4.7) — sau khi duyệt.

---

## Phụ lục A — Ảnh chụp (29/11/2026)

| Ảnh | Nội dung |
|---|---|
| [01](assets/disrupt-radar/01-desktop-signals-feed.png) | Feed Signals desktop |
| [02](assets/disrupt-radar/02-desktop-market-events.png) | Events thị trường |
| [03](assets/disrupt-radar/03-desktop-filters.png) | Bộ lọc (nguồn/người dùng/3 lớp/score 50+/ẩn đã xem) |
| [04](assets/disrupt-radar/04-desktop-signal-detail-panel.png) | Panel chi tiết tín hiệu |
| [05](assets/disrupt-radar/05-desktop-news-ask-panel.png) | Drawer "Спросить" về tin |
| [06](assets/disrupt-radar/06-desktop-hypotheses-empty.png) | Hypotheses empty state |
| [07](assets/disrupt-radar/07-desktop-account.png) | Account / 12 từ / guest 30 ngày |
| [08](assets/disrupt-radar/08-mobile-signals-feed.png) | Mobile feed (bottom nav) |
| [09](assets/disrupt-radar/09-desktop-sort.png) | Sắp xếp (Новые / Disrupt Score) |

## Phụ lục B — Trích dẫn nguyên văn đáng dùng

- *"Смотрите, какие стартапы набирают обороты, что запускают крупные игроки, и проверяйте гипотезы исследованиями с доказательствами, а не мнениями"*
- *"Опишите идею или риск — подготовим короткий отчёт с проверяемыми источниками."*
- *"Условный прогресс, не процент готовности"*
- *"Не потеряйте избранное. Гостевой профиль живёт 30 дней в этом браузере. Аккаунт вернёт избранное и оценки на другом устройстве."*
- *"Уже загруженные карточки остаются в ленте."*
- *"Всё в нашем мире конечно, как и эта лента"*
- *"Только сильные сигналы, 50 и выше"*
- *"Экспорт доступен только на PostgreSQL"* (lỗi nội bộ lộ ra UI — bài học: đừng để lỗi hạ tầng lọt ra người dùng)

## Phụ lục C — Giới hạn của phân tích này

- Chỉ dùng **guest + API công khai**; không chạy hypothesis thật, không thử thanh toán (không có).
- Các con số là **snapshot 29/11/2026, 12:30–12:35 ICT**; feed thay đổi liên tục nên tổng có thể lệch ±10 giữa các lần gọi.
- Phân tích bundle là **đọc code đã minify**, không có source map; suy luận về field/logic có thể sai ở chi tiết nhỏ.
- Không xác định được đội ngũ, doanh thu, hay số người dùng thật của họ.
- Ảnh chụp được tạo tự động bằng headless Chromium; có thể khác đôi chút so với trình duyệt thật (font/scroll).
