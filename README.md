# RIGHTLY — bản đồ repo

**RIGHTLY** — AI-Powered Revenue Intelligence & Activation Platform. Repo này chứa tài liệu sản phẩm và prototype code.

> **Quy ước gốc:** một sự thật — một chủ. Root chỉ có **ba tài liệu chính**; mọi thứ khác hoặc là một phần của chúng, hoặc là bằng chứng trong `research/`, hoặc là lịch sử trong `archive/`.

---

## Ba tài liệu chính

| Tài liệu | Trả lời câu hỏi | Chứa gì |
|---|---|---|
| **[`PRD.md`](PRD.md)** | Sản phẩm là gì, vì sao là **một** sản phẩm? | Brand tóm tắt, định vị, ba tầng + nền tảng, hợp đồng bàn giao giữa tầng, chỉ số, luật ID, dẫn nguồn |
| **[`ROADMAP.md`](ROADMAP.md)** | Đang ở đâu, khi nào mở giai đoạn tiếp? | Giai đoạn và cổng chỉ số, cổng nội bộ Pipeline, **sổ trạng thái 137 yêu cầu**, quyết định chờ, kill criteria |
| **[`KIEN-TRUC.md`](KIEN-TRUC.md)** | Xây thế nào? | Kiến trúc 4 lớp, xương sống dữ liệu, luật chung, luồng chính, chi phí, nợ kiến trúc |
| **[`planning/`](planning/README.md)** | Đang làm gì? | EPIC (kết quả sản phẩm) và Story (lát ≤ 1 phiên) với trạng thái; làm việc theo đây từ 06/12/2026 |
| **[`DESIGN.md`](DESIGN.md)** | Trông thế nào? | Hệ thiết kế app đọc: token màu sáng/tối, chữ, khoảng cách, thành phần, trạng thái, tiếp cận; màn chính tên Radar |

## Phần chi tiết (thuộc ba tài liệu trên)

| Thư mục | Nội dung | Thuộc |
|---|---|---|
| [`prd/00-brand.md`](prd/00-brand.md) | Brand & Product Foundation — tên, tagline, vision, mission, 5 pillar, 3 tầng (đã khoá) | PRD |
| [`prd/01-radar.md`](prd/01-radar.md) | Radar — tầng 01, 57 yêu cầu `RAD` | PRD |
| [`prd/02-lens.md`](prd/02-lens.md) | Lens — tầng 02, 19 yêu cầu `LEN` | PRD |
| [`prd/03-pipeline.md`](prd/03-pipeline.md) | Pipeline — tầng 03, 36 yêu cầu `PIP` | PRD |
| [`prd/04-nen-tang.md`](prd/04-nen-tang.md) | Nền tảng dùng chung, 25 yêu cầu `PLT` | PRD |
| [`prd/05-co-hoi-va-hoi-rightly.md`](prd/05-co-hoi-va-hoi-rightly.md) | Hợp đồng: **Cơ hội** (thẻ 5 câu, Mang đi, 10 thẻ/ngày chọn từ mọi sự kiện), **Agent RIGHTLY** (4 cửa vào, nghiên cứu web + dữ liệu riêng, mỗi ý có nguồn), **Theo dõi** (công ty mục tiêu, đối thủ, chủ đề, giả thuyết; chống quá tải báo); không có North Star | Hợp đồng |
| [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md) | Hợp đồng: trang quản trị, sổ nguồn cấu hình được (bản khai, chạy thử, ba công tắc), 10 điều không thể thương lượng | Hợp đồng |
| [`prd/07-feed-va-goi-su-dung.md`](prd/07-feed-va-goi-su-dung.md) | Hợp đồng (đề xuất): feed lắp từ sự kiện có kiểu qua mẫu trình bày, chống giọng AI, danh mục kiểu sự kiện, công thức feed, gói trường hợp dùng | Hợp đồng |
| [`prd/08-thiet-ke-ba-tab.md`](prd/08-thiet-ke-ba-tab.md) | Đề xuất thiết kế lại Hỏi RIGHTLY, Cơ hội, Theo dõi (nguyên tắc chung, khung 390px, thay đổi từng tab, 5 quyết định chờ CPO); bằng chứng ở `research/R09` | Đề xuất |
| [`prd/09-san-pham-va-ma-nguon-mo.md`](prd/09-san-pham-va-ma-nguon-mo.md) | Sản phẩm mới, mã nguồn mở, điều đang được bàn (Hacker News, GitHub, Product Hunt, Unikorn): hai loại tin và mức kiểm chứng, hai trục lọc theo gói, kiểu sự kiện `launch`/`repo_launch`/`attention`, cách thêm loại tin khác |
| [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) | Thu thập, corpus, enrichment, chi phí, multi-tenancy, API nền tảng | Kiến trúc |
| [`kien-truc/02-radar.md`](kien-truc/02-radar.md) | `entity`/`occurrence`/`card`, feed, digest, SEO, API tầng 01 | Kiến trúc |
| [`kien-truc/03-phan-doan-va-hanh-dong.md`](kien-truc/03-phan-doan-va-hanh-dong.md) | Phán đoán, NBA, soạn lời, outcome, vòng học (tầng 02–03) | Kiến trúc |
| [`kien-truc/04-du-lieu-da-nguon.md`](kien-truc/04-du-lieu-da-nguon.md) | Dữ liệu đa nguồn (đề xuất): 5 lớp và hợp đồng, đổi nhà cung cấp / thêm nguồn / thêm kiểu sự kiện chỉ chạm cấu hình | Kiến trúc |

---

## Cách làm việc

```bash
node scripts/docs-sync.mjs           # ghi cột Trạng thái từ ROADMAP §4.3 vào 4 PRD + sinh bảng tổng §4.1
node scripts/docs-sync.mjs --check   # chỉ kiểm, không ghi (chạy trước khi commit)
node scripts/x-apify-fetch.mjs        # nguồn X: chạy thử một lần qua Apify (token ở ~/.config/rightly/apify.env, không vào repo), ghi data/x/
node scripts/x-import.mjs data/x/curated-<runId>.json   # đưa tweet đã chọn vào khối RIGHTLY_X của prototype
node scripts/tender-fetch.mjs         # Đấu thầu: thông báo mời thầu phần mềm, AI (Báo Đấu thầu, không qua bên trung gian)
node scripts/vnw-fetch.mjs            # Tuyển dụng: công ty IT Software/SaaS tuyển sales, BD, growth (API công khai VietnamWorks)
node scripts/reddit-fetch.mjs         # Nỗi đau: bài Reddit về tìm khách, dữ liệu lead (Apify, token như trên)
node scripts/g2-fetch.mjs             # Than phiền đối thủ: đánh giá ≤ 3 sao trên G2 (Apify)
node scripts/ads-fetch.mjs            # Ai đang quảng cáo: Thư viện quảng cáo Meta, Việt Nam (Apify)
node scripts/records.mjs <nguồn>      # lần chạy mới nhất → bản ghi nguồn + sự kiện có kiểu (data/<nguồn>/records-, events-, quarantine-) theo config/sources/<nguồn>.json
node scripts/feed-build.mjs           # lắp thẻ, chủ đề, Cơ hội từ sự kiện + mẫu + bản chọn config/selection/ → khối RIGHTLY_EXT, RIGHTLY_REG (--dry: chỉ in; PACK=<gói> đổi gói)
node scripts/feed-check.mjs           # kiểm khối đã dựng (link, ngày, số có trong bản ghi, cụm cấm, câu trích ≤ 300, hạn Cơ hội tính lại, tiêu đề trình duyệt khớp Node) và 5 Cơ hội nhập tay (đối chiếu tin CareerViet: link, ngày "Cập nhật", "Hạn", nhóm khách, giọng); --html <file> để kiểm bản khác; --db <file> để kiểm các thẻ ĐÃ ĐĂNG trong DB bằng cùng thư viện luật
node scripts/llama-setup.mjs          # tải llama-server dựng sẵn + model GGUF theo config/local-models.json vào runtime/ (gitignore), kiểm sha256, xoá thứ không còn trong bản kê (--dry: xem trước)
node scripts/ai-check.mjs             # thử embed + rerank đang chọn (mặc định llama.cpp tại chỗ); --embed=fpt-e5 --rerank=fpt-bge: online qua FPT AI; --watchdog: giết sidecar embed, kiểm nó tự sống lại
node scripts/semantic.mjs             # lớp ý nghĩa: Đọc tiếp, chủ đề, gộp cùng chuyện; nhà cung cấp theo config/ai-providers.json, đổi bằng --embed= --rerank= --llm= hoặc RIGHTLY_EMBED / RIGHTLY_RERANK / RIGHTLY_LLM
node scripts/research.mjs --dry && node scripts/research.mjs && node scripts/research.mjs --build   # hồ sơ công ty trước khi liên hệ: tìm/đọc web công khai theo robots.txt, kiểm từng câu trích nguyên văn, ghi data/research/ rồi khối RIGHTLY_RES
```

`--check` kiểm sáu thứ, trả mã thoát 1 nếu sai:

| Phép kiểm | Bắt lỗi gì |
|---|---|
| ID tuần tự, không trùng, đúng prefix | cấp ID sai thứ tự, dùng lại ID, ID đặt sai tầng |
| Sổ ↔ PRD khớp hai chiều | có trong PRD mà thiếu trong sổ, và ngược lại |
| Cột "Tài liệu" trong sổ đúng tài liệu sở hữu prefix | yêu cầu `LEN` nằm sai tài liệu |
| Mọi `RAD`/`LEN`/`PIP`/`PLT` được trích đều tồn tại (kể cả trong sổ) | trích ID đã bỏ hoặc gõ sai |
| Bảng tổng ROADMAP §4.1 khớp sổ | đếm tay sai |
| Link nội bộ resolve | link gãy sau khi đổi tên/tách file |

**Luật:** không sửa tay cột trạng thái trong PRD; sửa **ROADMAP §4** rồi chạy script. ID bất biến, không tái sử dụng.

---

## Bằng chứng — `research/` (không quy chuẩn)

Không dùng làm căn cứ quyết định. Khi PRD và research xung đột, **PRD thắng** và research phải được sửa hoặc ghi rõ là bằng chứng cũ.

| Tài liệu | Trả lời câu hỏi |
|---|---|
| [`research/INDEX.md`](research/INDEX.md) | Bản đồ nghiên cứu: câu hỏi → tài liệu → ngày → độ tin cậy |
| [`R01`](research/R01-thi-truong-doi-thu-toan-cau.md) | Đối thủ toàn cầu: 5 nhóm, ~70 sản phẩm, giá thật, bảng "ai đóng được vòng nào" |
| [`R02`](research/R02-viet-nam-va-sea.md) | Việt Nam và SEA: TDS, D2, Base, trần giá, luật dữ liệu 1/1/2026 |
| [`R03`](research/R03-san-pham-da-kiem-chung.md) | 5 sản phẩm đọc trực tiếp: FalcoScan, AIIStack, OpenPitch, MRRScout, StartupRadar |
| [`R04`](research/R04-nguon-du-lieu-va-phap-ly.md) | Nguồn dữ liệu, giá, điều khoản, rủi ro phụ thuộc nền tảng |
| [`R05`](research/R05-chien-luoc-swot-pestel.md) | Chiến lược: SWOT, PESTEL, 5 lựa chọn, kill criteria, 90 ngày |
| [`R06`](research/R06-disrupt-radar.md) | Disrupt Radar — benchmark của tầng 01 |
| [`R07`](research/R07-oss-va-du-lieu.md) | Mã nguồn mở theo lớp kiến trúc, license, nhà cung cấp dữ liệu |
| [`R10`](research/R10-alphasignal.md) | AlphaSignal (bản tin + newsroom AI, 381K người đăng ký): bản đồ sản phẩm, cấu trúc số, lớp cho agent, bài học và đề xuất cho planning |

---

## Lịch sử — `archive/`

Các phiên bản đã bị thay thế, giữ làm dấu vết quyết định. **Không trích dẫn archive làm căn cứ.** Xem [`archive/README.md`](archive/README.md).

---

## Prototype code

| Đường dẫn | Là gì |
|---|---|
| `conversation-worker/` | Worker Node v0.4: HN/YouTube/Reddit/X, chấm bình luận, hàng đợi. Test 5/5 pass nhưng **chạy trên API giả lập**, chưa từng gọi API thật |
| `prototype/rightly.html` | Prototype tương tác **một ứng dụng** RIGHTLY (D11, một file, localStorage). **Mặc định chạy dữ liệu thật, ngày chụp 1/12/2026** (tin báo, CareerViet nhập tay ngày 30/11/2026, dời đúng một ngày cho cùng mốc): 74 tin có link nguồn và 3 chủ đề Nỗi đau thật; 20 tin nhập tay, còn lại đến từ năm nguồn chạy thử một lần ngày 01/12/2026 (X, Báo Đấu thầu, VietnamWorks, Reddit, Thư viện quảng cáo Meta) và bốn nguồn chạy thử ngày 02/12/2026 (Hacker News, GitHub, Product Hunt, Unikorn; dải ngày chụp ghi cả hai mốc); thẻ gộp có nút "Tách thành thẻ riêng", tin đã tách có "Gộp lại"; G2 cũng đã chạy nhưng không lên feed vì link chưa kiểm được; tổng Apify ≈ $1,27 (lần chạy gần nhất của X, Meta, Reddit, G2: $0,868; số bình chọn Product Hunt ngày 02/12, ba lần chạy: $0,398, sổ chi ở `data/ph/apify-ledger-2026-12-02.json`); băng đầu trang ghi ngày chụp và "không tự cập nhật"; tính năng cần nguồn chưa có thì ẩn kèm ghi chú. Đổi dữ liệu ở Prototype › Dữ liệu. **Bốn tab Hôm nay · Hỏi RIGHTLY · Cơ hội · Theo dõi**: Hôm nay có 4 làn, khối "Liên quan tới bạn" (7 nhãn, đầu khối ghi "Theo hồ sơ của bạn · sửa"; dòng "Hợp với thị trường của bạn (X)" theo thị trường khai trong hồ sơ, chỉ hiện khi tin có câu lý do, thị trường khác Việt Nam thì ghi "RIGHTLY chưa chấm độ hợp cho X", chưa khai thì ẩn; hồ sơ có 4 câu gồm "Bán ở thị trường nào") và dải "N cơ hội mới cho bạn"; tiêu đề ghi theo mốc TODAY của ảnh chụp ("hôm nay" khi đúng ngày, "ảnh chụp 1/12" khi ảnh chụp đã cũ), chip làn chỉ ghi "+N"; mỗi làn trên Hôm nay tối đa 5 thẻ rồi "Xem thêm N tin" (mặc định cấu hình được `HOME_LANE_LIMIT`), tin đã ở Nổi bật không lặp ở làn, tin quá 30 ngày (hoặc cửa sổ riêng của kiểu sự kiện) chỉ hiện trong làn đầy đủ dưới mục "Cũ hơn"; thẻ và sheet ghi loại sự kiện (Đang tuyển, Mời thầu, Ra mắt…) thay tên làn, Bằng chứng chỉ ghi tên nguồn; sheet đưa "Đọc tiếp" xuống cuối, thanh hành động có nhãn chữ; Cơ hội tối đa 10 thẻ/ngày (8 công ty thật: 5 CareerViet, 3 VietnamWorks; K&M và nextX ở mức "Chờ" vì điểm tính bằng luật dưới ngưỡng; số ước lượng của người biên tập được ghi nhãn), người miễn phí thấy một thẻ ví dụ. **Ba tab làm lại theo `prd/08` (02/12/2026):** **Cơ hội:** đi thẳng từ màn 3 câu tới danh sách; thẻ chia nhóm Sắp hết hạn · Tuần này · Còn thời gian; chỉ hạn thật (tin tuyển dụng) vào nhóm gấp, hạn suy ra từ quảng cáo ghi "cửa sổ gợi ý"; mỗi thẻ có dòng "Khớp:", chip loại nguồn, lời soạn ngay trên thẻ và ba nút: "Mang đi → kênh", "Để sau", "Bỏ qua" (chọn lý do một chạm); công ty đã Mang đi trong 14 ngày không vào lại hàng; sau 3 ngày hỏi "Họ trả lời chưa?"; trạng thái xong kèm tóm tắt; khi trống thì có bảng trạng thái từng nguồn; tab chỉ có chấm "có mới", không có số; mỗi thẻ Cơ hội có nút phụ **Nghiên cứu công ty** mở hồ sơ trước khi liên hệ (RIGHTLY_RES: đoạn ngắn theo prd/05 §3.2, mỗi câu có chip Dữ liệu RIGHTLY/Web, câu trích nguyên văn, link và ngày đọc, "Điều chưa biết", góc mở lời; chỉ hiện khi có hồ sơ đã kiểm). **Hỏi RIGHTLY:** mẫu câu điền từ hồ sơ (đối thủ, nhóm khách); ô Thị trường trong kế hoạch lấy từ hồ sơ, chưa khai thì phải chọn mới chạy được và dòng "RIGHTLY đang có N tin · chủ đề · nguồn"; bản phân tích mẫu dựng từ dữ liệu thật (ChatGPT for Sales, kết luận "Chưa đủ dữ liệu"); hạn mức hiện ở modal kế hoạch; thư viện "Bản phân tích của bạn"; hỏi tiếp trong luồng; báo cáo đếm nguồn mỗi phía, giữ tỷ lệ nguồn gốc, có mục lục; khai đối thủ ngay tại chỗ khi chưa có hồ sơ. **Theo dõi:** đầu trang là "Thay đổi từ lần trước", gộp theo thực thể, mở ra từng tin có link và ngày, kèm "Vì sao báo"; đối thủ trong hồ sơ tự được theo dõi; tắt tiếng 7 ngày hoặc hẳn, có hoàn tác; "Báo cho tôi" một dòng (báo Zalo theo loại sự kiện: sắp có); hồ sơ thu thành một dòng ở cuối. Băng "dữ liệu chụp" thu thành chip một dòng ở mọi tab; Cơ hội ghi "Ảnh chụp 1/12 · N ngày trước" khi ảnh chụp cũ hơn ngày thật. sheet tin 4 khối Chuyện gì · Liên quan tới bạn · Nên làm gì · Bằng chứng, kèm câu trích gốc và link. **Tin từ 5 nguồn chạy thử dựng từ sự kiện có kiểu** (`kien-truc/04`, `scripts/feed-build.mjs`): thẻ 4 dòng (tên + nhãn · tiêu đề lắp từ mẫu · một câu trích · nguồn, ngày, "+N chuyện khác"), sheet có bảng dữ kiện và dòng "Khớp: <luật của gói>" thay văn viết tay. Câu chuyện gom chéo nguồn theo thực thể đã duyệt (vd 3 tweet về ChatGPT for Sales thành một câu chuyện). **Một thực thể = một thẻ:** tin nhập tay (blog, báo) và tin từ nguồn cùng thực thể, cách nhau không quá cửa sổ câu chuyện (30 ngày, hoặc mức riêng của kiểu sự kiện), gộp thành một thẻ: thẻ dẫn là tin có Cơ hội rồi tới tin điểm cao nhất, thẻ ghi ngày của tin dẫn kèm "tin mới nhất N ngày trước", chân thẻ ghi "+N chuyện khác", sheet có mục "Diễn biến khác cùng chủ đề" giữ link riêng từng tin, trang thực thể có đủ các mốc; ô tìm kiếm khớp cả nội dung tin và tin đã gộp (vd gõ tên tài khoản tweet), dòng kết quả ghi "Khớp: <đoạn chữ>" (hiện chỉ ChatGPT for Sales: bài ra mắt của OpenAI + 3 tweet; HubSpot và VC Vietnam để hai thẻ vì các tin cách nhau quá 30 ngày). **Sản phẩm mới và mã nguồn mở** (`prd/09`): Hacker News (`hn-fetch.mjs`), GitHub (`github-fetch.mjs`) Product Hunt (`ph-fetch.mjs`, feed công khai; số bình chọn và ngày ra mắt thật qua actor Apify với `--votes`) và Unikorn (`unikorn-fetch.mjs`, sản phẩm Việt mới ra mắt) chạy thử 02/12/2026, ra mắt và repo mới vào làn Sản phẩm mới, bài được bàn vào Sự kiện thị trường, số điểm/sao trong tiêu đề, cùng sản phẩm ở hai nguồn gom một thẻ. Quản trị › **Sơ đồ dữ liệu** (`#qt-he-thong`): đường đi của dữ liệu từ 6 nguồn chạy thật và tin nhập tay tới Hôm nay, Cơ hội, Đọc tiếp, Hỏi RIGHTLY, với số đếm thật từng tầng (lấy về, phong bì, bản ghi, sự kiện, đã chọn, thẻ, cách ly theo lý do, chi phí) do `feed-build.mjs` ghi vào `RIGHTLY_EXT[nguồn].stats`; khối lớp ý nghĩa cho thấy mô hình, ngưỡng, độ phủ Đọc tiếp, chủ đề và số lần gọi model của `semantic.mjs`. **Lớp ý nghĩa** (`scripts/semantic.mjs`; EmbeddingGemma 2 (270M) và `bge-reranker-v2-m3` chạy llama.cpp tại chỗ, đặt tên chủ đề bằng `gemma-4-31B-it` của FPT AI; ghi `RIGHTLY_SEM`): hàng "Chủ đề đang nóng" trên Hôm nay, trang chủ đề `#c-<id>` có nút "Đào sâu chủ đề này", mục "Đọc tiếp" trong chi tiết tin (ẩn được từng gợi ý), gộp tin cùng chuyện khác nguồn khi đủ ngưỡng. Quản trị › **Chất lượng** (`#qt-chatluong`), chế độ dữ liệu thật: **bộ mẫu chấm chất lượng thẻ RAD-056** trên mọi thẻ đang ở Hôm nay (74 thẻ ngày 03/12/2026), mỗi thẻ hiện Là gì, Vì sao đáng chú ý, độ hợp với Việt Nam và link nguồn; người chấm Đạt/Không theo 3 tiêu chí, kèm ghi chú; lọc Chưa chấm / Không đạt / Tất cả; bảng theo nguồn; cổng ≥ 100 thẻ đã chấm và ≥ 80% đạt; lần chấm gắn phiên bản thẻ (thẻ đổi chữ hay link thì phải chấm lại); lưu `rightly-card-eval-real-v1`, "Xuất JSON" theo khuôn `card_eval`. Trang bản khai nguồn hiện người duyệt pháp lý và nhịp chạy đã duyệt. Quản trị › **Mẫu tiêu đề** (`#qt-mau`): sửa phần chữ của mẫu từng kiểu sự kiện, xem trước trên tin thật, bộ kiểm giọng chặn trước khi lưu, lưu thì feed, "Liên quan" và Cơ hội dựng lại không lấy lại dữ liệu; có "Về mẫu gốc" và dòng nhật ký. **Trang quản trị `#qt`** (`#admin` tự chuyển sang) theo `prd/06`: 10 bản khai nguồn, trạng thái chạy thử, ba công tắc thu thập/hiển thị/xoá thô, thêm nguồn bằng agent (mô phỏng), thư viện kết nối, pháp lý, nhật ký bất biến, 10 điều không thể thương lượng được chặn và đếm. Mô phỏng alpha giữ nguyên: 2 dự án trong một workspace, "Sang ngày mới", vòng Zalo "Trả lời ngay", dán link/forward bot, gộp bình luận theo người, segment học, chi phí mỗi tenant, dashboard alpha, cài PWA, tự đóng "Không phản hồi" sau 14 ngày, chạm trần chi phí nguồn Xám, "Thử tình huống" và tua nhanh 7/14 ngày. Không hiện North Star |
| `prototype/rightly-gon.html` | Nhánh **tinh gọn** để so sánh với `rightly.html` (một file, dữ liệu minh hoạ, localStorage). Một việc duy nhất: "mỗi sáng, vài người đang hỏi đúng thứ bạn bán, kèm lời trả lời sẵn". Bắt đầu bằng 2 câu hỏi và xem người thật trước khi đăng ký; 3 tab Hôm nay · Đang chờ · Thị trường; sheet trả lời 3 tầng (câu hỏi → một lời gợi ý → lý do và lời khác gập lại); ngôn ngữ thường; nút mô phỏng gom vào "Bảng điều khiển prototype" |
| `demand_signal_agent_v3.html` | Prototype UI một file, gọi API thật trong trình duyệt, **không lưu trữ bền** |

Đây là prototype tham chiếu — **không phải kiến trúc đích**. Prototype first, được viết lại toàn bộ khi cần (ROADMAP §1). Hiện trạng kỹ thuật: [`KIEN-TRUC.md`](KIEN-TRUC.md) §5.

---

## Nợ tài liệu đã biết

| # | Nợ | Trạng thái |
|---|---|---|
| 1 | ~~Pipeline chưa có PRD sống~~ | ✅ đã sửa |
| 2 | ~~Hai hệ ID~~ | ✅ đã sửa — một bộ ID cho mỗi tầng, sổ ở ROADMAP §4 |
| 3 | ~~Cross-reference gãy~~ | ✅ đã sửa |
| 4 | ~~Yêu cầu tầng 02 và nền tảng nằm nhờ trong PRD Pipeline~~ | ✅ đã sửa — tách `prd/02`, `prd/04` |
| 5 | ~~Nhiều tài liệu ở root, dễ miss~~ | ✅ đã sửa — root còn 3 tài liệu chính; sổ trạng thái hợp nhất vào ROADMAP |
| 6 | `kien-truc/03` phục vụ cả tầng 02 và 03 | ⏳ để ngỏ — tách khi tầng 02 thành việc thật |
| 7 | Research cũ trong `research/` còn link theo bố cục trước | ⏳ chấp nhận — là bằng chứng lịch sử; `R01`–`R07` là bản có hiệu lực |

---

## Ghi chú vận hành

- **Đã có git.** Baseline `be9ef83` (29/11/2026) chụp toàn bộ trạng thái trước tái cấu trúc — mọi thay đổi đều có đường lùi.
- Tên file/thư mục: PRD dùng tiếng Việt không dấu chữ hoa ở cấp tài liệu; phần chi tiết dùng số thứ tự (`01-`, `02-`) để giữ thứ tự đọc.
- Liên kết nội bộ ghi rõ **tên file** (`prd/02-lens.md` §5). Trích yêu cầu thì dùng **ID** (`LEN-012`), không dùng số mục.
- Trước khi commit: `node scripts/docs-sync.mjs --check`.
- Quy trình làm việc của agent (kiểm tra, outside voice, commit, push, khi nào phải hỏi): [`AGENTS.md`](AGENTS.md).
- **Nhật ký 01/12/2026:** cập nhật dòng `prototype/rightly.html` và bảng phần chi tiết (thêm `prd/06`) theo prototype 01/12/2026; sổ trạng thái 137 yêu cầu.
