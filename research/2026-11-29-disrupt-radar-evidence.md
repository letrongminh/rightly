# Disrupt Radar — hồ sơ bằng chứng kỹ thuật

Tài liệu này là phụ lục kỹ thuật của [2026-11-29-disrupt-radar.md](2026-11-29-disrupt-radar.md). Mọi thứ dưới đây lấy từ **quan sát trực tiếp** ngày 29/11/2026, trừ khi ghi rõ "suy luận".

---

## 1. Cách thu thập

| Bước | Công cụ | Ghi chú |
|---|---|---|
| Tải trang + render | Chromium headless (Playwright Chromium 1254) điều khiển bằng `puppeteer-core` | Desktop 1440×900, mobile 390×844 (DPR 2), locale mặc định, không đăng nhập |
| Ghi network | CDP qua Puppeteer: `request`/`response`, lưu body của `/api/*` và `_rsc` | Body giới hạn 20 KB cho log; payload feed đầy đủ lấy riêng bằng `curl` |
| Gọi API trực tiếp | `curl` + cookie jar, `POST /api/guest` để có `dr_profile` | Không dùng token của người khác; không brute-force |
| Đọc client | Tải 13 chunk JS + 3 file CSS từ `/_next/static/chunks/*`, grep chuỗi tiếng Nga và identifier | Bundle đã minify, không source map → phần suy luận được đánh dấu |
| Lịch sử | Wayback CDX + snapshot ngày 12/09 và 03/11/2026 | Xác nhận định vị không đổi từ ngày đầu |
| Hạ tầng | `dig`, `whois`, ipinfo, header HTTP | Cloud.ru Moscow, Next.js self-host |

**Lưu ý đạo đức:** trong lúc khảo sát, một **guest profile** đã được tạo (và nâng cấp thành tài khoản cụm 12 từ) chỉ để đọc API công khai. **Không chạy hypothesis**, không gửi bất kỳ form nghiên cứu nào, không tạo nội dung. Không có dữ liệu của người khác bị truy cập.

**Snapshot số liệu:** feed thay đổi liên tục; tổng số có thể lệch ±10 giữa hai lần gọi cách nhau vài phút (đã quan sát: `opensource` 481 → 491; `all` 1.699).

---

## 2. Schema `card` — 55 trường

Lấy từ union key của 1.699 item trong `/api/feed?...&after=2000`.

### 2.1. Định danh & hiển thị

| Trường | Kiểu | Ví dụ | Ghi chú |
|---|---|---|---|
| `id` | string | `sig_301871f31f8d5f0ac22a6f53f7849130` | ID thực thể |
| `slug` | string | trùng `id` | Dùng cho URL `?signal=` |
| `name` | string | `AIBT`, `openBitFun/OpenBitFun` | Tên hiển thị |
| `monogram` | string | `A` | Chữ cái avatar |
| `websiteUrl` | string? | `https://aibtapp.com/zh/` | Trang chủ |
| `githubRepo` | string? | `openBitFun/OpenBitFun` | Chỉ với open-source |
| `shortDescription` / `short_description` | string | `Тестирование AI-привычек…` | Tiêu đề phụ (1 dòng) |
| `description` | string | `AIBT проводит бесплатный тест…` | "Суть" — 1–2 câu |
| `pain` | string | `Пользователь обсуждает с AI наугад…` | "Боль" — 1 câu, khuôn "X phải … thay vì …" |

### 2.2. Phân loại

| Trường | Kiểu | Giá trị quan sát |
|---|---|---|
| `stream` | enum | `early_projects`, `opensource`, `jobs`, `funding` |
| `audience` | string[] | `business`, `consumer`, `developer` |
| `layer1` | enum | `desktop`, `mobile`, `other_device` |
| `layer2` | enum[] | `ui_genui`, `keyboard_text`, `voice`, `other` |
| `layer3` | enum[] | `productivity`, `other`, `education`, `social`, `video`, `fun`, `wellness` |
| `topicTags` | string[]? | Nhãn chủ đề tự do (null ở đa số) |
| `badges` | string[] | `Trendshift #8`, `+520★ / 7d`, `+4 вакансий`, `SW ускоряется`, `Series A` |
| `jobBadges` | string[]? | Huy hiệu riêng cho tin tuyển dụng |

### 2.3. Bằng chứng & đo lường

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `sourceUrls` | string[] | Link gốc (PH, GitHub, Wellfound, Watcha, blog…) |
| `sourceLabels` | string[] | `signal:producthunt`, `signal:trendshift`, `signal:wellfound:ai-engineer-jobs`, `signal:aifunding`, `signal:github-trending`, `signal:techcrunch-venture`, `signal:a16z-speedrun`, `signal:watcha` |
| `coverage` | enum | `provisional` (83%), `partial` (6%), `complete` (11%) |
| `score` | number? | Disrupt Score 0–100; null với jobs/funding |
| `upvotes` | number? | Upvote từ nguồn (PH/Watcha) |
| `starsNow` | number? | Sao GitHub hiện tại |
| `starsGrowth7d` / `starsGrowth30d` | number? | Tăng sao tuyệt đối |
| `starsGrowthPercent7d` / `starsGrowthPercent30d` | number? | Tăng sao % |
| `swMonthlyVisits` | number? | Traffic SimilarWeb/tháng |
| `swGrowth3m` | number? | Tăng trưởng 3 tháng |
| `swAccelerating` | bool? | Cờ "đang tăng tốc" |
| `swTrafficUnavailable` | bool? | Không có dữ liệu traffic |
| `mentions` | object[]? | `{platform, url, title, author, postedAt, count}` — platform: `x`, `hackernews`, `reddit`, `producthunt` |
| `funding` / `fundingRound` / `fundingAmountUsd` / `fundingTotalRaisedUsd` | object/number? | Vòng gọi vốn |
| `jobOpenings` / `newVacancies` / `jobsCollection` / `employeeRange` | number/string? | Tuyển dụng & quy mô |
| `russiaAudience` | string? | Khoảng người dùng tại Nga, ví dụ `1 000 000–10 000 000` |
| `noDataTraction` | bool | Không có dữ liệu traction |
| `assistantPotential` | object | `{verdict: no/yes, confidence: low/medium/high, reason}` — **1.696/1.699 là `no/low/Не оценивается`** |

### 2.4. Vòng đời & tương tác

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `firstSeenAt` | ISO | Lần đầu ingest |
| `updatedAt` | ISO | Lần cập nhật |
| `eventDate` / `eventDayMsk` | date | Ngày sự kiện (nguồn) / ngày nhóm trong feed (MSK) |
| `viewedAt`, `viewCount` | date/number | Do client ghi qua `/api/views` |
| `reaction`, `userAction`, `actedAt` | enum/date | `like` / `dismiss` / `top` |
| `previousLinks` | string[] | Link lần xuất hiện trước |
| `updatedAfterView` | bool | Có cập nhật sau khi người dùng xem |

### 2.5. Item cấp feed (bao ngoài `card`)

```json
{
  "occurrenceId": "pub_b2c406c14467793333a2859e86aabead",
  "signalId": "sig_301871f31f8d5f0ac22a6f53f7849130",
  "eventDayMsk": "2026-11-29",
  "sortAt": "2026-11-29T02:11:40.483Z",
  "rankScore": 3,
  "card": { ...55 trường... },
  "firstViewedAt": null,
  "lastViewedAt": null,
  "viewCount": 0,
  "feedback": null
}
```

---

## 3. API map

Tất cả dưới `https://disrupt-radar.app`. Không có versioning; không có API key; auth bằng cookie `dr_profile` (httpOnly) do `POST /api/guest` cấp.

### 3.1. Phiên & tài khoản

| Method | Path | Body / Query | Trả về |
|---|---|---|---|
| POST | `/api/guest` | `{}` | 201, set cookie `dr_profile` |
| GET | `/api/account` | — | `{"session":null}` hoặc `{"session":{"profileId":"g_…","expiresAt":"2026-12-29T…"}}` |
| POST | `/api/account` | `{}` (tạo) / `{phrase:[…]}` (đăng nhập — suy luận) | 201 `{"session":{…},"phrase":["enrich","found",…12 từ]}` |
| POST | `/api/audience/visit` | — (không body) | 202/204 |

Ghi chú: `expiresAt` của guest = **+30 ngày**; không có email/OTP/OAuth.

### 3.2. Feed

| Method | Path | Query / Body | Ghi chú |
|---|---|---|---|
| GET | `/api/feed` | `stream=all\|early_projects\|opensource\|jobs\|funding`, `viewFilter=all\|unviewed`, `sort=newest\|score`, `before`, `after`, `anchorOccurrenceId`, `fromStart=1`, `count=1`, `favorites=1`, `minScore=50`, `audiences=business`, `layer1/layer2/layer3` | `count=1` → chỉ `{totalMatching}`; `after=N` trả **tới N+1 item trong một response** (đã thử `after=2000` → 1.699 item, 4,9 MB) |
| GET | `/api/feed?favorites=1` | — | `{"items":[]}` |
| PATCH | `/api/feed/session` | `{"sessionId","occurrenceId","expectedRevision","clearNewCount"?}` | `{"revision":n}`; **409** khi revision lệch → client refetch |
| POST | `/api/views` | `{"occurrenceId","reason":"open"\|"active_1500ms"}` | 201 |
| POST | `/api/actions` | `{"occurrenceId","kind":"like"\|"dismiss"\|"top","cleared":false}` | 201 |

Response feed:

```json
{
  "sessionId": "214d…",
  "revision": 0,
  "activeOccurrenceId": "pub_…",
  "beforeCursor": null,
  "afterCursor": "20",
  "newCount": 0,
  "firstNewOccurrenceId": null,
  "items": [ … ]
}
```

### 3.3. Hypothesis

| Method | Path | Body | Ghi chú |
|---|---|---|---|
| GET | `/api/hypotheses` | — | `{"hypotheses":[]}` (guest) |
| POST | `/api/hypotheses` | `{"query":"<câu giả thuyết>"}` | `{"run":{"id":"…"}}`; lỗi → toast "Не удалось поставить гипотезу в очередь" |
| GET | `/api/hypotheses/:id` | — | `{run:{status:"queued"\|"researching"\|"complete"\|"failed", report?}, feedback?, canManage}`; id `demo…` = báo cáo mẫu |
| POST | `/api/hypotheses/:id/export` | `{"include":{"scifi":true\|false}}` | `{status:"ready", downloadUrl}`; **409 `run_not_complete`**; lỗi `no_entities`, `export_backend_unavailable` ("Экспорт доступен только на PostgreSQL") |

Vòng đời job: `submitting → queued → researching → complete/failed`; 8 bước hiển thị: *Понимание запроса → Сбор информации → Поиск проектов → Поиск ключевой информации → Валидация и контраргументы → Генерация отчёта → Уточнение формулировок → Финализация*.

### 3.4. Tin thị trường (product news)

| Method | Path | Query / Body | Trả về |
|---|---|---|---|
| GET | `/api/product-news` | `limit=15`, `latest=1`, `sinceAt`, `sinceId` | `{"productNewsAi":true,"items":[{id, publicationId, analysisId, companyId, companyName, title, summaryMarkdown, publishedAt, sourcePublishedAt, firstPublishedAt, updatedAt, sources:[{url,title}], viewedAt}]}` |
| POST | `/api/product-news/state` | `{"newsId","action":"view"\|"resume"}` | 200 |
| POST | `/api/product-news/chat` | (chưa gọi thử) | Chat về một tin |

### 3.5. Telemetry

| Method | Path | Ghi chú |
|---|---|---|
| POST | `/api/telemetry/ui-latency` | Client đo thời gian render sau click; gửi khi > 250 ms, kèm `action` + `kind:"feedback"` |
| POST | `/api/audience/visit` | Đếm phiên/khách |

Client còn có `trackUiRequest(name, fn)` bọc các hành động: `hypothesis.submit/export/share`, `nav.*`, `feed.filter.*`, `feed.filters.apply`, `feed.strong-only`.

---

## 4. One-pager của hypothesis — lược đồ suy luận

Không chạy thật; các khối dưới đây lấy từ JSX của component `HypothesisOnePager` trong bundle `0wyxsa3wltpmd.js` / `3ozcki9g-37og.js`.

| Khối | Trường dữ liệu (tên trong code) |
|---|---|
| Header | `report.header.title`, `report.query` |
| KPI | `kpis[{label, value, caption}]` — section aria-label "Ключевые метрики" |
| Главное | `mainConclusion` |
| Что это такое | `whatItIs` (text) |
| Какие боли решает | `pains[{lead, detail}]` |
| Аргументы «за» | `evidenceFor[{lead, detail}]` |
| Аргументы «против» | `evidenceAgainst[{lead, detail}]` |
| Аудитория и размер рынка | `audienceSize.rows[{segment, label, value}]`, highlight `ru_som` |
| Подходит ли для РФ | `ruFit{bullets[], conclusion}` |
| Конкурентный ландшафт · N | `competitors[{website, company, role, pain, metrics, funding, ruAnalog}]` |
| Вердикт discovery | `verdict.probabilityPercent`, `verdict.interactionFrequency{bucket, rationale}`, `verdict.factors[{factor: audience\|growth\|competition, assessment}]`, `verdict.scenarios[{name, potential}]` |
| Источники | `sources[{url, title?}]` |
| Disclaimer | `disclaimer` |

Nhãn verdict (`HYPOTHESIS_VERDICT_LABELS`):

| Key | Nhãn |
|---|---|
| `investigate` | "Высокий потенциал" |
| `watch` | "Нужно следить" |
| `pass` | "Низкий потенциал" |

Hành động trên báo cáo: `Назад`, `Excel` (modal chọn `include.scifi`), share (copy link), **agree/disagree** (`согласен` / `считаю иначе`, kèm trạng thái spinner). Có `demo` mode cho ID `demo…`, và `?screenshot=1` để chụp.

---

## 5. Hạ tầng & hiệu năng đo được

| Chỉ số | Giá trị | Điều kiện |
|---|---|---|
| IP / ASN | `95.174.93.241` / AS208677 Cloud Technologies (Cloud.ru), Moscow | ipinfo |
| DNS | `name.com` NS | dig |
| TTFB (curl, VN→Moscow) | ~0,78 s | 29/11 |
| TTFB (browser) | 1.195 ms | headless, cold |
| FCP | 3.368 ms | cold, desktop 1440 |
| DOMContentLoaded / load | 3.228 / 4.958 ms | |
| Tổng transfer | 735 KB | 76 request |
| Font | 14 file OTF, **312 KB** | preload 6 file |
| JS | 11–12 chunk, **302 KB** transfer | 1 chunk 89 KB, 1 chunk 72 KB |
| Fetch (API + RSC) | 77 KB | feed 20 item + RSC |
| CSS | 19 KB / 21 request | |
| Response header | `x-powered-by: Next.js`, `cache-control: private, no-store`, HSTS 1 năm | Không có CDN header |
| Manifest | `{"name":"Disrupt Radar","short_name":"Radar","display":"standalone","start_url":"/","orientation":"portrait"}` | |
| `robots.txt` / `sitemap.xml` | **404** | |
| Asset | `og-image.png` 200 (52 KB), `icon-192/512` 200; `apple-touch-icon` 404 | |

Feed payload: 20 item ≈ 48 KB; 1.699 item ≈ **4,9 MB** (API không chặn window lớn).

---

## 6. Design tokens (từ CSS)

| Token | Giá trị |
|---|---|
| `--radar-blue` | `#0080ff` (light: `#39f`) |
| `--radar-blue-wash` | `#0080ff14` / `#3399ff29` |
| `--radar-line` | `#f0f0f0` / `#1f1f1f` |
| `--background` | `#000` / `#fff` |
| `--card` | `#171717` / `#fff` |
| `--text-*` | xs .75rem · sm .875rem · base 1rem · lg 1.125rem · xl 1.25rem · 2xl 1.5rem · 3xl 1.875rem |
| Font | `sbDisplay`, `sbText`, `sbSans` (+ fallback) |
| Bo góc | panel 32px; card 20px; `corner-shape: superellipse(1.15)` |
| Layout desktop | cột giữa **600 px**; panel phải `clamp(320px, 50vw − 300px, 400px)`; breakpoint **1024 px** |
| Mobile | `.radar-bottom-nav` + `env(safe-area-inset-bottom)`; sheet filter/detail |
| Motion | tôn trọng `prefers-reduced-motion`; animation seam 1px khi mở panel |

---

## 7. Bản đồ UI (những gì đã thấy)

- **Nav**: Сигналы / События / Гипотезы / Профиль; thêm **Избранное** (favorites) trong feed.
- **Feed header**: sort (Новые / Disrupt Score), nút Фильтры, Избранное (có đếm).
- **Filter sheet**: Отбор (Disrupt Score 50+, Скрыть просмотренные) · Источник сигнала (Ранние проекты, Новые раунды, Opensource, Вакансии) · Тип пользователя (Business, Consumer, Developer) · Слои (Среда: Mobile/Desktop/Другой девайс; Интерфейс: Текст/Голос/UI·genUI/Другое; Сценарии: Развлечения/Общение/Работа/Обучение/Wellness/Видео/Другое) · footer Сбросить / Показать • 1699.
- **Card actions**: Поделиться (copy link), score (mở tooltip), Сохранить/В избранное, Интересно, Не интересно, Подробнее.
- **Detail panel**: Подробности · Рынок и финансирование · Слои · Медиа/Упоминания · Вакансии.
- **News drawer**: "Разберите новость" + 5 chip câu hỏi + textarea "Вопрос о новости".
- **Hypotheses**: empty state + composer + danh sách run + one-pager.
- **Account**: тема (Системная/Светлая/Тёмная), 12 từ, guest 30 ngày, Создать аккаунт / Войти по 12 словам / Проверить фразу.

---

## 8. Đối chiếu nhanh với số liệu công bố trong bài chính

| Số liệu | Nguồn |
|---|---|
| 1.699 occurrence / 1.361 signal / 19,9% xuất hiện lại | `/api/feed?...after=2000` |
| 809 early / 491 opensource / 272 jobs / 127 funding (dump) | cùng nguồn; API `count=1` cho 809/481/268/120 tại thời điểm gọi |
| 637 PH · 383 Trendshift · 271 Wellfound · 158 Watcha · 108 GitHub · 90 aifunding · 36 TechCrunch · 13 a16z (dump) | cùng nguồn |
| 1.409 provisional / 182 complete / 108 partial | cùng nguồn |
| Score: 1.267 có điểm, median 8, mean 16, max 81; 240 = 0; 45 ≥ 60 | cùng nguồn |
| 1.696/1.699 `assistantPotential` trống | cùng nguồn |
| 1.699 item = 4,9 MB | `curl` + `wc -c` |

---

## 9. Giới hạn & suy luận

- **Không có source map**; tên field trong one-pager là **suy luận từ JSX**, có thể khác tên API thật.
- Chưa chạy hypothesis → chưa biết chất lượng văn bản/nguồn thực tế của báo cáo; mới chỉ biết cấu trúc.
- Chưa thử đăng nhập bằng 12 từ trên thiết bị thứ hai; chưa thử import/export dữ liệu.
- Chưa kiểm tra rate limit, quota, hay chi phí vận hành thật của họ.
- Các con số snapshot trong khoảng 12:20–12:35 ICT; feed là dữ liệu sống.
- Không xác định được đội ngũ/người sáng lập/doanh thu.
