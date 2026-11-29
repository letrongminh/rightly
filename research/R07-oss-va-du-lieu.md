# Nghiên cứu mã nguồn mở & nguồn dữ liệu

**Ngày:** 28/11/2026 · **Phạm vi:** OSS phù hợp toàn phần/một phần + nhà cung cấp dữ liệu cho [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md)
**Cách đọc:** giá và license đã đối chiếu tại thời điểm ghi. Mục ghi *chưa kiểm chứng* hoặc *cần kiểm lại* thì không dùng làm căn cứ cam kết. **Giá thay đổi nhanh — kiểm lại trước mỗi quyết định mua.**

---

## 0. Bảy kết luận

1. **Có một dự án Apache-2.0 gần trùng kiến trúc: OpenMagpie** (§3). Nó đã cài đúng mô hình "thu thập dùng chung + phán đoán riêng" — tức là nguyên tắc #2 của kiến trúc.
2. **Không adopt CRM mã nguồn mở** (§6). Twenty và EspoCRM đều AGPL-3.0 và vượt xa ranh giới PRD E6.
3. **Thứ đáng adopt nhất không phải lớp crawl mà là lớp đo lường**: eval + observability (§4). Vì hào là chất lượng phán đoán.
4. **Dữ liệu thô mua được — nên nó không phải hào** (§5). Hào là nhãn + outcome tích luỹ và độ phủ local.
5. **Cùng một dữ liệu Reddit có thể đắt gấp 16 lần tuỳ actor**: $0,25 → $4,00/1.000 bình luận (§5.4.1). Chọn actor là quyết định chi phí, không phải chi tiết.
6. **Ở MVP nên thuê cả YouTube, dù nó miễn phí** (§5.4.3). Tiết kiệm được $0,70 cho corpus v1 không đáng đổi lấy một bộ tích hợp thứ hai. Chuyển về API chính thức khi vượt ~100.000 bình luận/tháng.
7. **Không nhà cung cấp nào bán được quyền đối với nội dung của người dùng** (§5.2). Kể cả enterprise $100k/năm cũng cấm redistribute.

---

## 1. Cảnh báo license (OSS)

Đây là SaaS thương mại. License là **ràng buộc kiến trúc**, không phải chi tiết pháp lý cuối dự án.

| Tầng | License | Nghĩa với SaaS | Ví dụ |
|---|---|---|---|
| **A — An toàn** | MIT · Apache-2.0 · BSD · PostgreSQL | Dùng, sửa, bán, không phải mở mã nguồn | promptfoo, DeepEval, Langfuse (core), Crawlee, Trigger.dev, Splink, pg-boss, BullMQ, pgvector, fugashi, SudachiPy, **OpenMagpie** |
| **B — Không phải OSI** | Elastic-2.0 · BUSL-1.1 · SSPL | Nguồn mở được nhưng **cấm** một số dùng thương mại | Arize Phoenix (Elastic-2.0), một số bản Meilisearch (BUSL-1.1) |
| **C — Copyleft mạng** | AGPL-3.0 | Người dùng tương tác qua mạng với bản **sửa** → phải cung cấp mã nguồn. Chạy nguyên bản như service riêng thường được chấp nhận, phải rà từng ca | Twenty CRM, EspoCRM, ParadeDB `pg_search` |
| **D — Copyleft mạnh** | GPL-3.0 | Nhúng vào code của mình → **toàn bộ** phải GPL. Tránh nhúng | underthesea, Typesense |

**Quy tắc:** nhúng trực tiếp chỉ Tầng A. Tầng C chỉ chạy như tiến trình riêng không sửa đổi. Tầng B và D: không dùng.

---

## 2. OSS theo lớp kiến trúc

●●● đầy đủ → dùng ngay · ●●○ khớp phần lớn → tham chiếu/fork · ●○○ chỉ khớp thành phần · ○○○ không khớp

| Lớp | OSS | License | Khớp | Quyết định |
|---|---|---|---|---|
| **Acquisition** | **OpenMagpie** | Apache-2.0 | ●●○ | **Blueprint**, port mô hình Feed/Watch |
| Framework crawl | **Crawlee** · **Playwright** | Apache-2.0 | ●●● | **Dùng** cho forum không API |
| **Corpus — vector** | **pgvector** | PostgreSQL | ●●● | **Dùng** |
| Corpus — BM25 | `tsvector` gốc / `pg_textsearch` | PostgreSQL | ●●● | **Dùng**; tránh ParadeDB (AGPL) |
| Search engine riêng | Meilisearch · Typesense | ⚠️ | ●●○ | Không dùng v1 |
| **Đo chất lượng phán đoán** | **promptfoo** | MIT | ●●● | **Dùng ngay** |
| Eval kiểu pytest | DeepEval | Apache-2.0 | ●●○ | Tùy chọn |
| **Observability + chi phí** | **Langfuse** | MIT (`ee/` riêng) | ●●● | **Dùng** |
| Observability thay thế | Arize Phoenix | **Elastic-2.0** ⚠️ | ●●○ | Không dùng |
| Chống lặp khuôn | `datasketch` / Jaccard trigram | MIT | ●●● | Prototype đã có |
| **CRM / pipeline** | Twenty · EspoCRM | AGPL ⚠️ | ●○○ | **Không adopt** (§6) |
| Entity resolution | **Splink** | MIT | ●●○ | Tham chiếu khi cần |
| **Job queue** | **pg-boss** · BullMQ | MIT | ●●● | **Dùng** pg-boss |
| Workflow dài | Trigger.dev | Apache-2.0 | ●●○ | Cân nhắc v3 |
| **Auth** | **Better Auth** · Auth.js · Zitadel | MIT/ISC/Apache | ●●● | **Dùng** Better Auth |
| **Web app** | Next.js | MIT | ●●● | **Dùng** |
| BI | **Superset** (Apache) · Metabase (AGPL) | ✅/⚠️ | ●○○ | Hoãn |
| NLP Việt | **spaCy** · pyvi | MIT | ●●○ | **Dùng spaCy**; tránh underthesea (GPL) |
| NLP Nhật | **fugashi** · SudachiPy | MIT+BSD / Apache | ●●● | **Dùng** |

---

## 3. OpenMagpie — phát hiện quan trọng nhất của phần OSS

[github.com/obris-dev/openmagpie](https://github.com/obris-dev/openmagpie) · Apache-2.0 · Django · CLI (UI đang làm)

### 3.1. Trùng kiến trúc

| OpenMagpie | Kiến trúc của mình |
|---|---|
| `Feed` = tập nguồn + nhật ký item | Corpus dùng chung |
| `Watch` đăng ký Feed | Tenant đăng ký truy vấn |
| **"One feed can back many watches, so you pay for source polling once"** | **Chính là "shared crawl"** — đã cài đặt |
| `semantic_filter` + action chain | Enrichment → judgment → NBA |
| `WatchActionDelivery` at-least-once + dedup key | Audit + chống trùng |
| Ticker single-flight theo stage | Scheduler §5.4 |
| `User`/`Account`/`AccountScopedAPIView` | Multi-tenancy §11 |
| Engine Protocol, OpenAI-compatible | Adapter LLM |

### 3.2. Có gì / không có gì

**Có:** 6 connector (Reddit, HN gồm cả bình luận, RSS/Atom, X, YouTube, Product Hunt), pipeline 4 stage, delivery audit, multi-account, CLI đầy đủ.
**Không có:** `Decision`, NBA, công thức xếp hạng theo cơ hội, vòng học từ outcome, CRM, validator/GTM knowledge, local market, UI.

→ **Nó là lớp acquisition hoàn chỉnh và dừng đúng chỗ sản phẩm bắt đầu.**

### 3.3. Ba lý do không dùng nguyên bản

1. **Connector dùng đường không chính thức.** README ghi X/YouTube "ride an unofficial route" với *session cookie*, kèm cảnh báo ToS; Reddit "needs nothing". Dùng nguyên bản là thừa hưởng rủi ro pháp lý — đúng thứ PRD §10 cấm.
2. **Python/Django** trong khi kiến trúc chọn TypeScript.
3. **CLI-only, chưa có UI**; chính họ đang xây bản hosted.

### 3.4. Hai đường

| | **A — Blueprint (khuyến nghị)** | **B — Chạy như service riêng** |
|---|---|---|
| Làm | Đọc mô hình Feed/Watch + code connector; port sang TS | Chạy OpenMagpie làm microservice, **thay toàn bộ connector** |
| Được | Một ngôn ngữ, không phụ thuộc, không rủi ro pháp lý | Tiết kiệm vài tuần |
| Mất | Công port | Polyglot, bảo trì fork |

**Việc rẻ và chắc chắn có lợi:** đọc `apps/core/sources/` — học `SourcePayload` + registry, phần tốn thời gian nhất khi viết adapter.

---

## 4. Eval + observability — nhóm đáng adopt nhất

Hào là *chất lượng quyết định*, mà PRD §13 ghi rõ chưa có bộ mẫu đánh giá nào và worker chưa từng chạy API thật. Không đo được thì mỗi lần đổi prompt là một canh bạc.

- **promptfoo** (MIT, [github](https://github.com/promptfoo/promptfoo)) — biến 300 bình luận gán nhãn thành test suite trong CI; so nhiều model cạnh nhau; OpenAI mua lại 3/2026 và cam kết giữ MIT.
- **Langfuse** (MIT, `ee/` riêng) — trace từng lần gọi: prompt version, token, chi phí. Đúng yêu cầu "đếm chi phí theo tenant ngay mỗi lần gọi".
- **Không dùng Arize Phoenix** — Elastic-2.0, không phải OSI.

---

## 5. Nguồn dữ liệu

Đây là phần mới. Quyết định D1 (PRD §10.1): **MVP dùng một provider (Apify) cho mọi nguồn cần auth — kể cả YouTube đang miễn phí; chỉ giữ HN ở đường không provider.** Lý do: cái mua được không phải dữ liệu mà là số bề mặt tích hợp phải quản.

### 5.1. Bốn tiêu chí chọn nguồn

| Tiêu chí | Câu hỏi | Vì sao quan trọng |
|---|---|---|
| **Hợp pháp** | Có được phép dùng thương mại và phục vụ lại không? | Không có cái này thì mọi thứ khác vô nghĩa |
| **Độ sâu** | Có lấy được cả cây bình luận, cả nhánh ẩn không? | Nguyên tắc #1 của sản phẩm là đọc cả cây |
| **Giá / 1.000 kết quả** | Bao nhiêu, và có phí ẩn không? | Chênh tới 16× giữa các actor cùng dữ liệu |
| **Delta** | Có trả "chỉ cái mới từ T" không? | Không có thì quét lại tốn bằng lần đầu (§5.7) |

### 5.2. Ba tầng pháp lý — không được lẫn

| Tầng | Ví dụ | Bạn nhận được | Bạn **không** nhận được |
|---|---|---|---|
| **Nền tảng cào** | Apify, Bright Data, Thordata, Exa | Dữ liệu nhanh, nhiều nguồn; bạn là bên kiểm soát dữ liệu | Không có giấy phép nội dung. **Bạn** chịu trách nhiệm tuân thủ điều khoản nền tảng |
| **Nhà cung cấp có hợp đồng** | Cision, Muck Rack, Brandwatch, Meltwater, Datastreamer | Hợp đồng, SLA, bồi thường có giới hạn | Hợp đồng của họ **cũng** cấm redistribute nội dung (Cision ghi rõ "not resell, redistribute, download, or store") |
| **Nguồn mở chính thức** | HN, YouTube API, Bluesky Jetstream, Mastodon, Qiita API | Quyền truy cập rõ ràng | — |

**Sự thật cốt lõi:** bài đăng thuộc về tác giả, và bị điều khoản nền tảng chi phối. Một chuỗi license nhiều tầng chỉ **hẹp dần** quyền, không bao giờ mở rộng ra. Kể cả Brandwatch $20k–100k/năm cũng không cho bạn bán lại nội dung.

**Hệ quả thiết kế:** chỉ hiển thị **trích dẫn ngắn + link + kết quả phán đoán**. Không xuất bản hàng loạt, không export toàn văn. Đây là ranh giới giữa "công cụ phân tích" và "kho phát tán nội dung".

### 5.3. Bảng tổng hợp theo nền tảng

| Nền tảng | Nguồn nên dùng | Giá tham chiếu | Delta? | Tầng |
|---|---|---|---|---|
| **Hacker News** | API chính thức + Algolia | **$0** | Có (theo `created_at_i`) | T1 |
| **YouTube** | Data API v3 chính thức | **$0** trong hạn mức | Có | T1 |
| **Bluesky** | Jetstream firehose + `api.bsky.app` | **$0** | **Có (stream)** | T1 |
| **Mastodon** | Public API | **$0** | Có | T1 |
| **Qiita** | API v2 `/api/articles` | **$0** | Có | T1 |
| **Zenn** | **Không có API chính thức** → Crawlee | $0 (tự viết) | Không | T1 (tự xây) |
| **Reddit** | Apify actor (chọn kỹ) · Bright Data · hoặc chờ giấy phép | **$0,25–4,00/1.000 bình luận** | Thường **không** | T2 |
| **X** | twitterapi.io · TwexAPI · Apify | **$0,05–0,15/1.000 tweet** (chính thức $5,00) | Một phần | T2 |
| **VOZ (VN)** | Apify actor · Crawlee | **$2,00/1.000 chủ đề** | Không | T2 |
| **LinkedIn / Facebook** | **Dán tay** | $0 | — | — |

### 5.4. Chi tiết từng nền tảng

#### 5.4.1. Reddit — chọn actor là quyết định chi phí

Cùng một dữ liệu (bình luận + cây), giá chênh **16 lần**:

| Actor / nguồn | Giá | Ghi chú |
|---|---|---|
| `xtracto/reddit-comment-tree` | **$0,25 / 1.000 bình luận** | Lấy cả cây bình luận; actor cộng đồng, ít người dùng — **chưa được chứng minh** |
| `lordfloofington/reddit-scraper` | $2 / 1.000 bài · **$3 / 1.000 bình luận** | Không phí tối thiểu mỗi lần chạy |
| `quarra/reddit-comments-scraper` | **$2,20 / 1.000 bình luận** | Cả cây bình luận |
| `trudax/reddit-scraper-lite` | ~**$4 / 1.000** ($3,40 ở gói Business) | + $0,02/GB bộ nhớ mỗi lần chạy, sàn $0,04/lần |
| `harshmaur/reddit-scraper` | $2 / 1.000 dòng + $0,02/lần chạy + $0,50/1.000 nếu bật AI analysis | |
| **Bright Data** | **$1,50 / 1.000 record** (PAYG) · $499/tháng gồm 384.000 record · 5.000 record miễn phí/tháng | "record price is the whole bill" — không phí nền tảng cộng thêm |

**Ba lưu ý thực dụng:**
1. **Đo trước khi cam kết.** Chạy cùng một thread qua 2–3 actor, so độ đầy đủ cây + giá thực. Chênh 16× nghĩa là chọn sai tốn gấp 16.
2. **Gộp nhiều query vào một lần chạy.** Apify có sàn $0,04/lần + $0,02/GB bộ nhớ; nhiều lần chạy nhỏ thì phí sàn lấn át giá dữ liệu.
3. **Actor cộng đồng có thể chết.** Actor $0,25 tốt nhưng ít người dùng → phải có phương án hai.

**Kho dữ liệu miễn phí — có nhưng có bẫy:**
- **PullPush** (`api.pullpush.io`): phủ 2005 → **5/2025**, không cần auth.
- **Arctic Shift** (`arctic-shift.photon-reddit.com`): phủ **5/2025 → nay**, độ trễ index 24–48h, không cần auth, không gọi Reddit lúc query.
- ⚠️ **Bẫy:** cả hai là kho bên thứ ba của dữ liệu công khai. Ghi chú trên dataset card của chính họ: *"Commercial use may require a separate agreement with Reddit."* Miễn phí ≠ được phép dùng thương mại. **Chỉ dùng để nghiên cứu/cổng 1, không đưa vào sản phẩm trả tiền.**

**Chính thức:** Data API thương mại là hợp đồng doanh nghiệp, không có bậc tự phục vụ (PRD Phụ lục A). GummySearch chết ở đây với ~140k người dùng.

#### 5.4.2. X — thuê rẻ hơn chính thức 33 lần

| Nguồn | Giá / 1.000 tweet đọc | Ghi chú |
|---|---|---|
| **X API chính thức** | **$5,00** | Có hợp đồng trực tiếp; tìm gần chỉ 7 ngày |
| **twitterapi.io** (Prism Digital) | **$0,15** (profile $0,18) | Không cần tài khoản developer X; có MCP server |
| **TwexAPI** | ~**$0,05** | 20.000 credit miễn phí |
| **GetXAPI** | ~**$0,05** | |
| **Apify Tweet Scraper V2** | Theo actor | |

Chênh **33–100×** so với chính thức. Ở giá $5/1.000, đọc X cho một tenant là không khả thi; ở $0,15 thì khả thi.

⚠️ Các dịch vụ này tự ghi rõ "not licensed by X, access can change". Đây là **cầu nối, không phải hào** — và phải giữ `origin` để xoá được khi cần.

#### 5.4.3. YouTube — thuê ở MVP, chính thức khi volume lớn

Data API chính thức: 10.000 quota/ngày; `commentThreads.list` = **1 đơn vị**, trả tới 100 bình luận → **~1 triệu bình luận/ngày miễn phí**. Ràng buộc thật là `search.list` (100 đơn vị, trần 100 call/ngày) — **khám phá kém**.

Thuê qua Apify: **$0,20–0,50/1.000 bình luận** (nhiều actor, $0,20 rẻ nhất).

| | Chính thức | Apify |
|---|---|---|
| Công dựng | Project GCP + key + xử lý trần `search.list` | ~1 giờ nếu adapter Apify đã có |
| Corpus v1 (~2.000 bình luận) | $0 | **≈ $0,70** |
| Sản xuất (2.000/ngày) | $0 | **≈ $21/tháng** |
| Khám phá | Kém | Tốt hơn |

**Kết luận:** ở MVP, thuê — vì $0,70 không đáng để có thêm một bộ auth + quota + schema phải bảo trì, và vì khám phá của actor tốt hơn. **Chuyển về chính thức khi vượt ~100.000 bình luận/tháng** (lúc đó $35/tháng bắt đầu đáng để làm adapter thứ hai).

Vẫn phải xử lý chính sách **xoá/refresh dữ liệu trong 30 ngày** (kiến trúc §5.5).

#### 5.4.4. HN, Bluesky, Mastodon, Qiita — tự chủ, miễn phí

- **HN:** API chính thức + Algolia toàn văn, không cần key. Nguồn rẻ và sạch nhất.
- **Bluesky:** Jetstream `wss://jetstream1.us-east.bsky.network` — firehose **thời gian thực**, không cần auth. Đây là nguồn **duy nhất** vừa rẻ, vừa real-time, vừa không có rủi ro giấy phép. Có OSS tiêu thụ sẵn ([skygrep](https://repos.ecosyste.ms/topics/bluesky-jetstream), [firehose dashboard](https://github.com/lukeslp/firehose)).
- **Mastodon:** public API, nhiều endpoint gọi ẩn danh được; rate limit reset ~5 phút.
- **Qiita:** API v2 `/api/articles` hoạt động, dùng rộng rãi.

#### 5.4.5. Zenn — không có API chính thức

Ghi nhận từ thực tế cộng đồng Nhật: *"Zenn の記事一覧の API は、公式に説明されているものではない"* — API không được công bố chính thức, spec có thể đổi bất cứ lúc nào. Vậy Zenn phải đọc bằng **Crawlee/Playwright**, không dựa vào API.

#### 5.4.6. Local — phần khó nhất, và là nơi chiến lược local-first được kiểm chứng

| Nguồn | Thực trạng | Cách lấy |
|---|---|---|
| **VOZ (VN)** | Có actor Apify: `claude_code_reviewer/voz-scraper` — **$2,00/1.000 chủ đề**; có board mode (lọc từ khoá tiêu đề) và full-thread mode (lấy mọi reply, giới hạn `maxReplies`), không cần đăng nhập | Thuê, **nhưng**: actor cộng đồng, ~1 người dùng → chưa chứng minh. Phải có phương án Crawlee |
| **Tinhte (VN)** | Chưa tìm thấy actor | Crawlee |
| **Viblo (VN)** | Chưa tìm thấy actor | Crawlee |
| **Qiita (JP)** | API v2 | Tự chủ, miễn phí |
| **Zenn (JP)** | Không API chính thức | Crawlee |
| **Pantip (TH)** | Chưa kiểm chứng | Crawlee |

**Về nhà cung cấp social listening Việt Nam:** Reputa, vnSocial, SocialNet — tất cả là **brand-reputation / giám sát truyền thông cho tổ chức và cơ quan nhà nước**, không có API công khai, không phục vụ SMB intent-engagement. Xác nhận lại khoảng trống ở §A.1 của PRD Phụ lục A — nhưng cũng có nghĩa: **không có nhà cung cấp sẵn cho diễn đàn VN**; phải thuê actor hoặc tự viết.

#### 5.4.7. Exa — lớp khám phá cho forum không có API

[Exa](https://exa.ai/pricing) là search API trả kết quả ngữ nghĩa trên web công khai, pay-as-you-go, không cần subscription:

| Endpoint | Giá | Ghi chú |
|---|---|---|
| `/search` lite | **$4 / 1.000 request** | Gồm 10 kết quả/request |
| `/search` auto/fast | **$7 / 1.000 request** | |
| `/search` deep | $12–15 / 1.000 request | |
| Contents | **$1 / 1.000 trang** | |
| Kết quả thêm (>10) | +$1 / 1.000 | |

1.000 request miễn phí/tháng. Giá thực tế ~$0,004–0,007/lần tìm.

**Vì sao đáng chú ý:** nó giải bài toán "không có API cho forum local". Thay vì viết crawler cho từng trang, dùng Exa **tìm URL** của thread khớp nhu cầu, rồi Crawlee **fetch nội dung**. Đây là cách mở rộng phủ local nhanh nhất mà không phải đàm phán gì.

Kite (đối thủ) đã dùng Exa trong ngăn xếp của họ — dấu hiệu hướng này hiệu quả.

#### 5.4.8. Tầng enterprise — không khả thi cho MVP

| Nhóm | Giá 2026 | Có cấp quyền redistribute? |
|---|---|---|
| SMB (Awario, Brand24, Mention) | $29–200/tháng | Không |
| Mid (Sprout, Hootsuite, Buzzmonitor) | $200–600/tháng | Không |
| Enterprise (Brandwatch, Talkwalker, Meltwater, Cision) | **$800/tháng → $100k+/năm**, hợp đồng 12 tháng | **Không** — điều khoản cấm resell/redistribute |

Brandwatch $20k–100k/năm; Meltwater $6k–25k/năm. Không phù hợp MVP, và **không giải quyết** vấn đề quyền nội dung.

### 5.5. Tính toán cho corpus v1

Kịch bản: 3 dự án thật, ~2.000 bình luận Reddit/dự án, 1.000 tweet/dự án, 500 chủ đề VOZ, YouTube + HN + Qiita dùng chính thức.

| Hạng mục | Số lượng | Giá | Chi phí |
|---|---|---|---|
| Reddit — actor rẻ (`xtracto`) | 6.000 bình luận | $0,25/1k | **$1,50** |
| Reddit — actor đắt (`trudax`) | 6.000 bình luận | $4,00/1k | **$24,00** |
| X — `twitterapi.io` | 3.000 tweet | $0,15/1k | **$0,45** |
| X — chính thức | 3.000 tweet | $5,00/1k | **$15,00** |
| VOZ — Apify | 500 chủ đề | $2,00/1k | **$1,00** |
| YouTube, HN, Qiita, Bluesky | — | $0 | **$0** |
| **Tổng (chọn rẻ)** | | | **≈ $3** |
| **Tổng (chọn đắt nhất)** | | | **≈ $40** |

**Kết luận:** corpus v1 đủ để dựng UX end-to-end tốn **$3–40**, không phải hàng nghìn. Việc chọn actor/nguồn ảnh hưởng lớn hơn số lượng dữ liệu. **Đây là lý do quyết định D1 đúng: rào cản không phải tiền, mà là thời gian và quyền truy cập.**

Ở trạng thái sản xuất (thuê liên tục, 5.000 node/ngày dùng chung): Reddit 3.000 × $0,25/1k + X 2.000 × $0,15/1k ≈ **$1,05/ngày ≈ $31/tháng tổng**, chia cho mọi tenant.

### 5.6. Bảng chọn nguồn

**Nguyên tắc MVP: MỘT provider cho mọi nguồn cần auth hoặc nhiều bước — kể cả nguồn đang miễn phí.** Thứ mua được không phải dữ liệu mà là **số bề mặt tích hợp phải quản**.

| Nền tảng | MVP | Cơ chế | Ghi chú |
|---|---|---|---|
| **HN** | ✅ | **Không provider** — Algolia / API chính thức | Là một GET, không key. Chuyển sang provider là **thêm** cấu hình, không bớt |
| **Reddit** | ✅ | **Apify** | Đo 2–3 actor trước — giá chênh 16× |
| **X** | ✅ | **Apify** (hoặc `twitterapi.io`) | Chính thức $5/1k không khả thi |
| **YouTube** | ✅ | **Apify** | Miễn phí, nhưng thuê để giảm bề mặt. Đổi về chính thức khi >100k/tháng |
| **VOZ** | ✅ | **Apify** | Thị trường local ưu tiên; actor chưa chứng minh → cần phương án Crawlee |
| **LinkedIn, Facebook** | ✅ | Dán tay | Không có đường hợp pháp |
| Tinhte, Viblo | ⏳ nấc 2 | Apify nếu có actor, Crawlee nếu không | Chưa có actor |
| Qiita, Zenn, Pantip | ⏳ nấc 2 | Apify / Crawlee | Qiita có API v2; Zenn không có API chính thức |
| Bluesky, Mastodon | ⏳ nấc 2 | Tự chủ (stream) | Miễn phí, real-time — nhưng khác mô hình request–response |

**Hai nguồn cố ý không qua provider:** HN (đã có code, không auth) — và về sau Bluesky (stream). Không phải vì chúng tốt hơn, mà vì **cần một đường sống độc lập**: provider bị tạm ngưng thì sản phẩm vẫn trả được hàng đợi thay vì im lặng.

**Hệ quả phải chấp nhận:** dùng một provider cho mọi nguồn là tập trung rủi ro (tài khoản bị ngưng = mất mọi nguồn trả tiền) và làm mất khả năng thấy chi phí theo nguồn. Bốn cơ chế bù lại ở kiến trúc §5.6.

---

## 6. CRM mã nguồn mở — không adopt

| Dự án | License | Vấn đề |
|---|---|---|
| **Twenty** | AGPL-3.0 (core) + file doanh nghiệp thương mại · v2.41.0 (9/2026) · TypeScript/Postgres | Tầng C; mang custom object, workflow, sync Gmail — vượt xa PRD E6 |
| **EspoCRM** | **AGPL-3.0** (đổi từ GPLv3 từ 12/2023) · 10.1.1 (11/2026) · PHP | Tầng C + **PHP**, thêm runtime |
| Krayin · Frappe CRM | Cần kiểm từng bản | Cùng vấn đề: CRM đầy đủ, không phải pipeline hẹp |

PRD E6: *mọi trường CRM phải hoặc engine tự điền, hoặc NBA cần đến*. Không CRM OSS nào thoả — chúng thiết kế cho người dùng nhập tay. Adopt nghĩa là kéo vào hàng trăm trường không dùng, thêm UI thứ hai, tạo hai nguồn sự thật cho `outcome`.

**Cần xây là bảng `pipeline` 5 stage** trên `outcome` đã có — khoảng một tuần.
**Khi nào đổi ý:** nếu cần đồng bộ email/lịch hai chiều thật. Lúc đó cân nhắc Twenty như **service riêng**, không nhúng.

---

## 7. Những gì OSS và nhà cung cấp **không** giải quyết

| Vấn đề | Giải quyết được? | Thực tế |
|---|---|---|
| **Giấy phép đọc Reddit thương mại** | ❌ | Không thư viện và không nhà cung cấp nào cấp được. Đã xử lý tạm bằng D1 (thuê), vẫn là workstream đàm phán |
| **Quyền phục vụ lại nội dung** | ❌ | Không ai bán. Giới hạn bằng thiết kế: trích dẫn ngắn + link |
| **Công thức xếp hạng theo cơ hội bắt chuyện** | ❌ | Không OSS nào làm. Đây là IP của mình |
| **NBA taxonomy + chọn NBA** | ❌ | Tự viết (kiến trúc §7.3) |
| **Vòng học từ outcome theo phân khúc** | ❌ | OpenMagpie có roadmap "thumbs up/down → few-shot" — khác bản chất |
| **Validator / GTM knowledge** | ❌ | Tự xây làm view |
| **Actor cho diễn đàn local** | ⚠️ | Chỉ VOZ có, chưa chứng minh. Còn lại phải tự viết |
| **Delta / quét lại tăng dần** | ⚠️ | Hầu hết actor trả snapshot → chi phí quét lại = chi phí lần đầu |

**Kết luận:** OSS + nhà cung cấp lo được ~50% khối lượng kỹ thuật (hạ tầng, connector, queue, search, eval, observability, dữ liệu thô) và **0%** phần tạo ra khác biệt.

---

## 8. NLP cho hai thị trường chính

| Ngôn ngữ | Chọn | License | Ghi chú |
|---|---|---|---|
| **Tiếng Việt** | **spaCy** (tokenizer VN) | MIT ✅ | An toàn, đang bảo trì |
| | pyvi | MIT ✅ | Release ~4 năm trước — chỉ dùng nếu chấp nhận đóng băng |
| | **underthesea** | **GPL-3.0** ❌ | Tốt nhưng Tầng D. **Không nhúng** |
| **Tiếng Nhật** | **fugashi** (MeCab) | MIT + BSD-3 ✅ | Nhanh nhất |
| | **SudachiPy** | Apache-2.0 ✅ | Tách từ chuẩn hơn, hợp văn bản lịch sự |

NLP cục bộ chỉ cần cho (a) khớp từ khoá prefilter, (b) kiểm tra câu trả lời đúng ngôn ngữ. LLM đã làm phần hiểu ngôn ngữ.

---

## 9. Ngăn xếp đề xuất

### Nấc 1 — Proof (3–4 tuần)
| Việc | Dùng |
|---|---|
| Bộ 300 bình luận gán nhãn + đo top-10 | **promptfoo** |
| Corpus 3 dự án thật | **Apify** (Reddit/X/VOZ) — $3–40 |
| Ghi outcome | bảng tính, chưa cần |

### Nấc 2 — Product (6–8 tuần)
| Lớp | Chọn |
|---|---|
| Web + API | Next.js |
| DB + vector | Postgres + pgvector |
| Queue/cron | pg-boss |
| Auth | Better Auth |
| Trace + chi phí | Langfuse |
| Connector **HN** | tự viết — code đã có trong worker |
| Connector **Reddit / X / YouTube / VOZ** | **một adapter Apify dùng chung**, có `capabilities()` + actor dự phòng mỗi nguồn |
| Forum local chưa có actor (nấc 2) | Apify generic / Crawlee + **Exa** để khám phá URL |
| CRM/pipeline | tự viết 5 stage |

### Nấc 3 — Moat (8–12 tuần)
| Việc | Dùng |
|---|---|
| Entity resolution | **Splink** |
| BI cho GTM knowledge | **Superset** nếu thật cần |
| Workflow dài | **Trigger.dev** nếu cron không đủ |

---

## 10. Việc nên làm ngay

1. **Đo 2–3 actor Reddit trên cùng một thread** (~2 giờ). Chênh 16× giữa $0,25 và $4,00 — phải biết mình mua gì trước khi cam kết.
2. **Dựng corpus v1 $3–40** cho 3 dự án thật, đủ để chạy hết luồng UX.
3. **Cài promptfoo, dựng 30 ca đầu** của bộ 300 nhãn (~nửa ngày). Bước mở khoá cổng 1.
4. **Chọn actor + phương án hai cho mỗi nguồn** (Reddit, X, YouTube, VOZ) — ghi vào config: `primary`, `fallback`, `costPerResult`, `incremental`, và **có cần cookie phiên không** (nếu có → loại ngay).
5. **Không cài gì khác.** Đúng tinh thần "make it simple" và cổng 1.

---

## 11. Nguồn

**OSS gần nhất:** [OpenMagpie](https://github.com/obris-dev/openmagpie) · [harken](https://github.com/VladUZH/harken) · [subscope](https://trendshift.io/repositories/45465)
**Crawl:** [Crawlee](https://github.com/apify/crawlee) (Apache-2.0) · [Arctic Shift](https://arctic-shift.photon-reddit.com)
**Eval/obs:** [promptfoo](https://github.com/promptfoo/promptfoo) (MIT) · [DeepEval](https://github.com/confident-ai/deepeval) (Apache-2.0) · [Langfuse](https://github.com/langfuse/langfuse) (MIT) · [Phoenix](https://github.com/Arize-ai/phoenix) (Elastic-2.0 ⚠️) · [bảng license](https://github.com/CodesbyFebin/Open-Source-Ai-Full-Stack/blob/main/docs/stacks/eval-observability.md)
**CRM:** [Twenty vs EspoCRM](https://deployopen.com/comparisons/crm/espocrm/espocrm-vs-twenty) · [EspoCRM đổi sang AGPLv3](https://www.espocrm.com/blog/espocrm-license/)
**Job queue:** [pg-boss/BullMQ/Trigger.dev 2026](https://www.shipgarden.com/gallery/open-source-background-jobs-nextjs-2026)
**Entity resolution:** [Splink 5](https://moj-analytical-services.github.io/splink/)

**Giá nền tảng cào:** [Apify pricing](https://paywithlocus.com/guides/apify-pricing) · [Reddit actor $0,25/1k](https://apify.com/xtracto/reddit-comment-tree/pricing) · [Reddit actor $2,20/1k](https://apify.com/quarra/reddit-comments-scraper/pricing) · [Reddit $2/posts $3/comments](https://apify.com/lordfloofington/reddit-scraper/pricing) · [Apify $4/1k & phí sàn](https://use-apify.com/docs/how-to-use-apify/scrape-reddit) · [Bright Data social listening](https://brightdata.com/products/web-scraper/social-listening) · [Bright Data $0,75/1k](https://brightdata.com/blog/web-data/best-instagram-scrapers)
**So sánh X:** [Twitter/X API alternatives 2026](https://twexapi.io/twitter-api-alternatives) · [twitterapi.io $0,15/1k](https://theaiagentindex.com/compare/thordata-vs-twitterapi-io)
**YouTube:** [Apify $0,20/1k](https://apify.com/plainrows/youtube-comments-scraper/pricing) · [YouTube quota](https://developers.google.com/youtube/v3/determine_quota_cost) · [YouTube policies 30 ngày](https://developers.google.com/youtube/terms/developer-policies)
**Reddit archive:** [PullPush/Arctic Shift + cảnh báo thương mại](https://huggingface.co/datasets/quantranger/reddit-sre-corpus/blob/main/README.md) · [arctic-shift-mcp](https://github.com/brayanguinand/arctic-shift-mcp)
**VOZ:** [actor VOZ $2/1k](https://apify.com/claude_code_reviewer/voz-scraper) · [VOZ threads & replies](https://apify.com/claude_code_reviewer/voz-scraper-en/api/openapi)
**Local JP:** [Qiita API v2 thực tế](https://zenn.dev/chai0917/articles/fbd02d695c6565) · [Zenn API không chính thức](https://zenn.dev/shoyomayabot/articles/zenn-qiita-sync-one-repo)
**Local VN:** [Reputa](https://apps.apple.com/ie/app/reputa/id1457304324) · [vnSocial](https://apps.apple.com/us/app/vnsocial/id6738041114) · [SocialNet](https://play.google.com/store/apps/details?id=com.sociallistening)
**Khám phá:** [Exa pricing](https://exa.ai/docs/admin/pricing)
**Enterprise:** [Social listening cost 2026](https://www.circlify.ai/blog/social-listening-cost) · [Cision monitoring appendix](https://www.cision.com/legal/service-appendices/monitoring-services-appendix/) · [vì sao agency không relicense được](https://sourcex.si/insights/social-listening-data-why-agencies-usually-cant-relicense-it)
**NLP:** [underthesea (GPL)](https://github.com/undertheseanlp/underthesea) · [pyvi (MIT)](https://packages.ecosyste.ms/registries/pypi.org/packages/pyvi) · [spaCy tokenizer VN](https://github.com/explosion/spaCy/commit/1d59fdbd39876eb2aac03f66c03529fc6c40b5bc) · [fugashi](https://deps.dev/pypi/fugashi)
