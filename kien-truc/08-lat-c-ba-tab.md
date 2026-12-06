# Lát C: Cơ hội, Hỏi RIGHTLY, Theo dõi vào app thật

**Phiên bản:** 0.4 · **Ngày:** 06/12/2026 · **Trạng thái:** đã qua outside voice (§9); CPO chốt §8 ngày 06/12/2026. Bắt đầu sau khi lát B xong.
**Yêu cầu:** CPO 06/12/2026, "đưa các tab này vào app thật (lát C)".
**Nguồn sự thật (không chép lại luật):** hợp đồng [`prd/05`](../prd/05-co-hoi-va-hoi-rightly.md) v0.4 (Cơ hội, Agent RIGHTLY, Theo dõi; 8 câu chốt 03/12), thiết kế [`prd/08`](../prd/08-thiet-ke-ba-tab.md) v0.3 (C1–C9, H1–H11, T1–T7, Q1–Q7 chốt 01/12), [`prd/06`](../prd/06-quan-tri-va-nguon-du-lieu.md) §3 (10 điều không thương lượng), [`DESIGN.md`](../DESIGN.md), prototype `prototype/rightly.html` (bản dựng, chưa thử người dùng).
**Nền đã có (lát B):** `app/` Next.js 16 + SQLite; worker có hàng việc, cổng pháp lý, ngân sách token; dây chuyền nội dung năm vai (`kien-truc/07` §0.5) với kiểm sự thật chặt (F1) và Auditor; `entity`, `event`, `story`, `card`, `issue`; `reader`, `session`, `reader_profile`, `card_feedback`; `agent_action` chỉ thêm; `scripts/research.mjs` (hồ sơ công ty chạy tay, 03/12); bản khai nguồn `web_research`.

## 0. Ràng buộc đặt trước mọi thứ

1. **Không làm nhiễu phép đo bản tin.** Memo [`docs/memos/ban-tin-chu-y-truoc.md`](../docs/memos/ban-tin-chu-y-truoc.md): đo 20–30 chuyên gia 11–25/12, KILL/CONTINUE 25/12; `kien-truc/06` D10 đóng băng tính năng người đọc từ 15/12. Vì vậy:
   - lát C nằm sau cờ tính năng (§1), chỉ thành viên team được bật;
   - người đọc bản tin không thấy tab, route hay markup mới; Radar, `/t/<thẻ>`, `/b/<số>` không đổi. Tên "Radar" đã lên từ B2a (05/12), trước cửa sổ đo; lát C không đổi gì ở đó. Nghiệm thu C0 có **so ảnh** Radar/`/b/1` trước và sau khi cờ tắt;
   - việc nền của lát C **không được làm trễ số bản tin** (§5.3).
   Mở cho người đọc ngoài team là quyết định sau 25/12.
   **Thứ tự** (CPO 06/12/2026): lát C bắt đầu **sau khi lát B xong**; không chạy song song với B1e. Phiên lát B đang chờ đầu vào của CPO (B1a2 chờ token Telegram) không chặn lát C.
2. **Agentic first** (`kien-truc/07` §0): thẻ Cơ hội, hồ sơ công ty, báo cáo nghiên cứu, "Thay đổi từ lần trước" đều do agent viết và tự kiểm; không người duyệt nội dung; trượt kiểm thì sửa ≤ 2 vòng rồi hoãn, không hiện chữ mẫu thay thế.
3. **Chặt sự thật, thả diễn đạt** (F1): mọi số, tên, ngày, câu trích truy được tới bản ghi có link và ngày; câu trích là chuỗi con nguyên văn của bản ghi/trang đã lưu, **máy kiểm từng câu** (§4).
4. **Quy mô nền tảng** (prd/05 §1): mọi truy vấn nóng có chỉ mục (§3.2); không quét bảng `event` theo người đọc.
5. **Thị trường toàn cầu:** luật, định dạng, câu chữ không cứng Việt Nam; ngày và "sáng mai" theo múi giờ của người đọc (`reader_profile.timezone`, mặc định từ trình duyệt).
6. **10 điều không thương lượng** (`prd/06` §3), nhất là #1 (không đăng nhập/cookie/tường phí), #3 (không tự bật lịch), #4 (che SĐT/email, không thu danh bạ), #6 (chữ trên web và trong hồ sơ là dữ liệu), #7 (code đọc trang chạy cách ly, không có bí mật), #8 (agent không tự duyệt pháp lý).

## 1. Cờ tính năng và quyền

- **Bảng `reader_feature(reader_id, flag, enabled_at, enabled_by)`**, PK `(reader_id, flag)`. Cờ `tabs_c` bật bằng `worker reader feature <mã> tabs_c on --by <tên>` (người trong `humans` của `worker.json`). Không suy từ `is_cpo` (tài khoản demo hiện cũng là `is_cpo = 1`).
- **Một hàm `requireFeature(request, 'tabs_c')`** được gọi ở **mọi** page loader, route handler, API và **lúc đặt việc** (`opportunity`, `research`): không có cờ → 404 (page/API) hoặc từ chối đặt việc. Server không gửi markup tab hay link ẩn cho người không có cờ. Việc đã xếp hàng **kiểm lại cờ lúc chạy**; cờ bị gỡ thì việc dừng.
- **Mọi truy vấn theo người đọc lọc theo `reader_id` của phiên**; không bao giờ nhận `reader_id` từ client. Mọi POST qua `sameOrigin` + token CSRF gắn phiên.
- **Tài khoản demo của CPO** (dùng chung mật khẩu) có `tabs_c` và **chạy được nghiên cứu web mới** (CPO 06/12/2026). Đây là chạy thử theo lượt bấm, không theo lịch (`prd/06` #3); mọi công tắc của bản khai `web_research` vẫn có hiệu lực (§5.4). Vì nhiều người có thể dùng chung mật khẩu: trần mặc định **5 lượt nghiên cứu/ngày** cho tài khoản này (cấu hình), mỗi phiên tối đa 1 lượt đang chạy, quá trần thì từ chối (không xếp hàng); mỗi lượt ghi `agent_action` kèm mã phiên băm. Mọi bản ghi `web_research` mang `research_run_id` để xoá theo lượt nếu có trang rác.

## 2. Bốn tab và hồ sơ

- Điều hướng **Radar · Hỏi RIGHTLY · Cơ hội · Theo dõi** (chỉ khi có cờ). Thanh tab ở đáy trên 390 px, ở đầu trang từ 768 px (theo prototype).
- **Trang thực thể `/e/<id>`**: thẻ đã đăng, sự kiện, lịch sử tiếp cận, bộ hành động chung **Theo dõi · Đào sâu** (+ **Mang đi** nếu đang là Cơ hội) (prd/08 nguyên tắc 6).
- **Hồ sơ 3 câu** (prd/05 §7): bán gì · bán cho ai · khách đang dùng gì thay thế (đối thủ) + thị trường + múi giờ, ghi `reader_profile` (thêm cột `timezone`). Văn bản hồ sơ là dữ liệu không tin cậy: chỉ vào khối DATA đã thoát, có trần độ dài.
- **Đối thủ trong hồ sơ → mục Theo dõi**: đồng bộ idempotent (thêm/bớt mục `origin = 'profile'`, không đụng mục tự thêm). Tên đối thủ được phân giải thành thực thể bằng `entity_alias` (khớp nguyên dạng đã gấp dấu); không khớp thì mục ở trạng thái "Cần xác nhận" kèm 1–3 gợi ý, không tự gán.

## 3. Mô hình dữ liệu

### 3.1. Bảng mới

**Đổi 06/12/2026:** migration `011_luu_theo_doi.sql` (kien-truc/09 §8.5, CPO chọn làm Theo dõi và Lưu đồng bộ ngay) đã tạo `watch_item`, `watch_seen` đúng thiết kế dưới đây và thêm `saved_card`, chỉ mục `card(entity_id, published_at)`; mọi số migration của lát C lùi 1. Số migration cấp trước theo phiên (không hai worktree cùng tạo một số): **012** C0 · **013** C1 · **014** C2 · **015** C3 · **016** C4 · **017** C5. Không sửa 001–010. Cột NULL-able trong khoá duy nhất dùng cột sinh `ifnull` theo quy ước `001_core.sql`. Mọi cột trạng thái có `CHECK`.

| Bảng (migration) | Cột chính | Ghi chú |
|---|---|---|
| `reader_feature` (012) | reader_id, flag, enabled_at, enabled_by | §1 |
| `watch_item` (**011, đã làm**) | id, reader_id, kind CHECK(`company`,`competitor`,`topic`,`hypothesis`), entity_id NULL, query NULL, hypothesis_id NULL, origin CHECK(`profile`,`manual`,`import`,`research`), status CHECK(`active`,`confirm`), muted_until NULL, created_at; cột sinh `target_key = kind ‖ ifnull(entity_id,'') ‖ ifnull(query,'') ‖ ifnull(hypothesis_id,'')`; UNIQUE (reader_id, target_key) | |
| `watch_seen` (**011, đã làm**) | reader_id PK, seen_at | |
| `entity_profile` (013) | entity_id PK, country NULL, industry NULL, segments_json, description_vi NULL, evidence_record_ids_json, model_version, updated_at | Đầu vào chấm "khớp"; mỗi trường có bản ghi chứng, do agent trích từ bản ghi (không đoán) |
| `opportunity` (013) | id, reader_id, entity_id NULL, day_local, tz, tier CHECK(`company`,`demand`), demand_key NULL; CHECK `(tier='company' AND entity_id IS NOT NULL AND demand_key IS NULL) OR (tier='demand' AND entity_id IS NULL AND demand_key IS NOT NULL)`, score, rank, who_vi, why_now_vi, offer_vi, where_vi, approach_vi, match_field CHECK(`product`,`segments`,`competitors`), match_text, expires_at, expiry_kind CHECK(`real`,`suggested`), confidence, frozen_at, text_origin, template_id, template_version, prompt_hash, model_version, created_at; cột sinh `subject_key = tier ‖ ifnull(entity_id,'') ‖ ifnull(demand_key,'')`; UNIQUE (reader_id, subject_key, day_local) | Danh sách ngày **đóng băng** lúc dựng (§5.1); `demand_key` = cụm nhu cầu (§5.1b) |
| `opportunity_claim` (013) | opportunity_id, field, text_vi, record_id, quote NULL, field_path NULL, check_name, passed | Câu nào dựa vào đoạn trích nào; máy kiểm |
| `opportunity_draft` (013) | opportunity_id, idx, text_vi, checks_json | Lời soạn 1/3…3/3 |
| `opportunity_action` (013) | id, opportunity_id, reader_id, action CHECK(`take`,`skip`,`later`), channel NULL, reason NULL, until NULL, at | |
| `opportunity_outcome` (017) | opportunity_id PK, reader_id, answer CHECK(`yes`,`not_yet`), at | |
| `research_run` (014) | id, reader_id, door CHECK(`tab`,`card`,`topic`,`opportunity`), subject_ref, question_vi, plan_json, plan_hash, status CHECK(`planned`,`queued`,`running`,`done`,`failed`,`stopped`), verdict CHECK(`support`,`refute`,`insufficient`) NULL, n_independent_support, n_independent_refute, rightly_links, total_links, stop_reason, model_version, prompt_hash, report_hash, tokens, pages_read, parent_run_id NULL, started_at, finished_at | |
| `research_claim` (014) | id, run_id, section, text_vi, origin CHECK(`rightly`,`web`), side CHECK(`support`,`refute`,`context`) | |
| `research_claim_source` (014) | claim_id, record_id, url, quote, read_at, site_key, syndication_key | Một khẳng định nhiều nguồn; `site_key` = tên miền đăng ký (eTLD+1), `syndication_key` = cụm gần trùng |
| `hypothesis` (017) | id, reader_id, statement_vi, last_run_id, verdict, checked_at, state CHECK(`active`,`stopped`) | |
| `watch_import` (015) | id, reader_id, raw_name, website, country, registry_id, status CHECK(`matched`,`confirm`,`unknown`), candidates_json, entity_id NULL | Cột liên hệ cá nhân bị bỏ trước khi lưu |

Trang web đọc trong lượt nghiên cứu lưu như mọi bản ghi: `source_record` với `source_id = 'web_research'` (cần dòng `source` tương ứng, đồng bộ từ bản khai), thêm cột `site_key`, `syndication_key`, `research_run_id` (013).

Vector cho cấp demand: bảng `vec_demand_eg2_768` (vec0, cùng model EmbeddingGemma 768 chiều như `vec_card_eg2_768` ở `002_queue_search.sql`), nhúng **bằng sidecar cục bộ** (chữ bài của người khác không gửi ra ngoài), có việc nhúng bù; chi phí ghi `cost_event(kind='embed')`. Bản ghi này **dùng chung**, không thuộc người đọc nào.

### 3.2. Chỉ mục cho truy vấn nóng

`event(subject_entity_id, occurred_at)`, `card(entity_id, published_at)`, `watch_item(reader_id, status)`, `watch_item(entity_id)` (sự kiện mới → ai đang theo dõi), `opportunity(reader_id, day_local, rank)`, `opportunity(reader_id, demand_key)`, `opportunity_claim(opportunity_id)`, `opportunity_claim(record_id)`, `vec_demand_eg2_768` (012), `opportunity_action(reader_id, at)`, `opportunity_action(opportunity_id)`, `research_run(reader_id, started_at)`, `research_claim(run_id, section)`, `research_claim_source(claim_id)`, `source_record(site_key)`.

### 3.3. Xoá và thời hạn lưu

- **DSAR** (`deleteReader`) xoá cứng thêm: `reader_feature`, `watch_*`, `opportunity*`, `research_run`, `research_claim*`, `hypothesis`, `watch_import`. **Không xoá** trang `web_research` dùng chung (đã che PII, thuộc kho RIGHTLY, hạn lưu riêng PLT-020); DSAR theo người/link của **chủ thể trang** vẫn đi đường `jobs/dsar.ts` có sẵn.
- **Thời hạn** (thêm vào `purgeReaderData`, mặc định cấu hình được): `opportunity*` 90 ngày; `research_*` 12 tháng; `opportunity_action`/`outcome` 12 tháng (nuôi vòng học); `watch_import` 30 ngày.

## 4. Kiểm sự thật cho Cơ hội và báo cáo

- **Thẻ Cơ hội:** mỗi trường có sự kiện (Ai, Vì sao bây giờ, Ở đâu) phải có ≥ 1 dòng `opportunity_claim` với câu trích nguyên văn từ bản ghi (máy kiểm như B1d3: chuỗi con, số/tên trong đoạn chứng), rồi Auditor. "Khớp" = `match_text` phải là chuỗi con của đúng trường hồ sơ `match_field` (máy kiểm), và phải dựa vào `entity_profile` có chứng; không có `entity_profile` thì không có thẻ.
- **Lời soạn** kiểm theo prd/05 §7 và PIP-004: nói rõ người gửi, không nhận đã có kết quả, xin cuộc gọi ngắn, có đường từ chối; cụm cấm của `voice_lint`.
- **Báo cáo nghiên cứu:** mỗi khẳng định có ≥ 1 `research_claim_source` với câu trích nguyên văn của bản ghi/trang đã lưu; nguồn độc lập = khác `site_key` **và** khác `syndication_key`; kết luận Ủng hộ/Bác bỏ cần ≥ 2 nguồn độc lập cùng phía (cấu hình), dưới sàn là "Chưa đủ dữ liệu"; tỷ lệ nguồn gốc theo link khác nhau; không trả lời "nên bán gì".

## 5. Việc nền và agent nghiên cứu

### 5.1. Cơ hội mỗi ngày

- Ứng viên cấp công ty = thực thể có sự kiện kích hoạt (kiểu có `opportunity.create = true` trong `config/event_types.json`; hạn theo `deadline_from`) trong cửa sổ hạn, cộng thực thể trong Theo dõi có sự kiện mới. Truy vấn qua chỉ mục `event(subject_entity_id, occurred_at)` và `watch_item(entity_id)`.
- Xếp hạng tất định theo prd/05 §2.6 (một thực thể hoặc một cụm nhu cầu một thẻ, trọng số trong cấu hình, cộng điểm khi có trong Theo dõi, **suất tối thiểu mỗi cấp** `company` / `demand` đọc từ cấu hình). Có cả hai cấp ngay từ bản đầu (CPO 06/12/2026).
- **Danh sách ngày đóng băng** lúc dựng (`frozen_at`, `day_local` giữ nguyên cả khi người đọc đổi múi giờ giữa ngày); sự kiện đến sau vào danh sách hôm sau. Thẻ bị hoãn (Writer/Auditor trượt) hay cấp không có ứng viên thì suất để trống, không lấp bằng thẻ yếu hơn hay thẻ bịa (ít mà đúng).
- **Công tắc nguồn áp dụng lúc đọc, không chỉ lúc dựng:** trang Cơ hội nối mỗi thẻ với nguồn của các `opportunity_claim`; nguồn bị tắt hiển thị hay bị xoá thô thì thẻ ẩn ngay (`prd/06` §10.1), dù danh sách đã đóng băng.
- Chặn 14 ngày: thực thể (cấp công ty) hoặc `demand_key` và các bài thành viên của nó (cấp demand) có `opportunity_action.action = 'take'` trong 14 ngày (cấu hình) không vào ứng viên.

### 5.1b. Cấp `demand`: nhu cầu đang được hỏi công khai

CPO 06/12/2026: cấp "người đang hỏi" của prd/05 §2.1 làm ở dạng chung là **demand**, làm luôn, không chờ nguồn cộng đồng được duyệt chạy theo lịch. Trong code gọi là `opportunity tier = 'demand'`, không lẫn với đoạn feed "Nỗi đau" hay làn `demand` của Reddit.

- **Đầu vào:** bản ghi **đã có trong kho** (đã thu bằng lần chạy thử tay hoặc lịch đã duyệt) mang sự kiện có cờ `opportunity.demand_signal = true` trong `config/event_types.json` (mặc định `discussion`, `social_post`; kiểm cấu hình: `demand_signal` và `create` không cùng bật). Nguồn chỉ được dùng khi bản khai có `feed = true`, link đã kiểm (`link_status` không phải `unverified`) và có **nơi trả lời công khai** (thread, bài). Vì vậy G2 (`feed: false`, link chưa kiểm, chủ thể là sản phẩm) không vào cấp demand. Lát C **không** thu thêm, không bật lịch cho nguồn nào (#3, #8); thiếu bản ghi thì cấp này trống, kèm ghi chú thật "chưa có nguồn nhu cầu mới".
- **Gom cụm tất định:** nhúng bài bằng sidecar cục bộ; liên kết đơn (single-linkage) trên các bài **xếp theo `record_id`**, ngưỡng cosine cố định trong cấu hình, cửa sổ ngày cố định; `demand_key = sha256(record_id thành viên đã xếp)`. Gom **bỏ qua** `subject_entity_id`, `handle`, `author_name` để cụm không thành hồ sơ một người. Cùng kho, cùng cấu hình → cùng cụm, cùng danh sách.
- **Thẻ trả lời 5 câu ở mức nhu cầu:** *Ai* = nhóm người đang hỏi, chỉ dựng từ **trường có cấu trúc** của bài trong cụm (`attrs.community` của Reddit, tên nền tảng), chứng là `opportunity_claim.field_path` thay cho câu trích; không có trường đó thì *Ai* = "người dùng <nền tảng>"; + vì sao khớp với "bạn bán gì". *Vì sao bây giờ* = bài mới nhất và số bài trong cụm. *Ở đâu* = link các bài công khai. *Tiếp cận* = trả lời công khai trong chính thread, giúp trước chưa chào (PIP-005: chỉ gợi ý nhắn riêng sau khi họ phản hồi). **Hạn** = bài mới nhất + cửa sổ cấu hình, `expiry_kind = 'suggested'`.
- **Dữ liệu cá nhân (#4):** không dựng hồ sơ người; chữ thẻ không nêu tên hay tài khoản người, chỉ link tới bài công khai; câu trích trong thẻ demand che `@handle` và tên tài khoản (ngoài SĐT/email đã che lúc lưu); thẻ demand không vào Theo dõi theo người.
- **Kiểm sự thật** như §4: câu *Vì sao bây giờ* và câu khớp có câu trích nguyên văn từ bài trong cụm; *Ai* kiểm bằng `field_path` (giá trị phải có trong bản ghi); "Khớp" phải là chuỗi con của trường hồ sơ.

### 5.2. Agent nghiên cứu (C2, C4)

```
câu hỏi + cửa vào + hồ sơ (DATA, đã thoát)
  → Planner (vai Writer): câu hỏi con, truy vấn tìm, trần  ← người dùng xác nhận/sửa; lưu plan_hash
  → tra kho RIGHTLY (FTS5 + sqlite-vec trên card/story/source_record)
  → bộ thực thi THEO LUẬT (không do model chọn URL):
       URL chỉ từ (a) kết quả tìm của truy vấn đã có trong kế hoạch, (b) link trích từ trang
       đã đọc, cùng tên miền với kết quả (a), độ sâu ≤ d; ≤ N trang, ≤ T giây
       → fetcher cách ly (tiến trình riêng, không có DB/khoá LLM; §5.4)
       → che PII → lưu source_record(web_research)
  → Viết báo cáo (vai Writer): khẳng định + nguồn + nhãn gốc + phía
  → kiểm máy (§4) → Auditor → sửa ≤ 2 vòng → done | hoãn (lỗi hạ tầng không đốt lượt)
```

Chữ trên trang **không đổi kế hoạch**: model chỉ được đề xuất câu hỏi con lúc lập kế hoạch; muốn tìm thêm truy vấn mới thì phải thành kế hoạch mới (`plan_hash` mới) do người dùng xác nhận.

### 5.3. Không làm trễ bản tin

- Việc mới (`opportunity`, `research`, `entity_profile`) chạy trong cùng worker nhưng **ưu tiên thấp hơn mọi việc của bản tin**; không nhận việc lát C trong khung **00:00–08:00 giờ VN**; mỗi lúc tối đa 1 việc lát C.
- **Ngân sách token riêng** `tabsC.reserveTokens` (cấu hình), không lấy từ phần của `select`/`compose`. Hết ngân sách thì hoãn tới hôm sau, không chạm phần bản tin.
- Khoá chống trùng việc `(reader, loại, chủ thể, ngày)`; mỗi người đọc tối đa K việc nghiên cứu đang chờ.

### 5.4. Fetcher cách ly (prd/06 #7)

- Tiến trình con riêng, chỉ nhận URL và trả HTML đã giới hạn; không có biến môi trường bí mật, không mở DB.
- **Chống DNS rebinding:** phân giải một lần, kiểm IP công khai, **kết nối tới đúng IP đã kiểm** (dispatcher riêng, giữ `Host` và SNI); kiểm lại sau mỗi chuyển hướng. Chặn IPv4 nội bộ, IPv6 nội bộ, IPv4-mapped IPv6, `0.0.0.0`, `169.254.169.254`.
- `robots.txt` từng host, GET, không cookie, không đăng nhập; trang đòi đăng nhập/trả phí → "bị chặn".
- Tôn trọng bản khai `web_research`: kill switch, `blocked_domains`, công tắc `collect` (tắt = không chạy lượt nghiên cứu web nào, chỉ tra kho RIGHTLY), `visible`, xoá thô.

## 6. Lát thi công

Mỗi phiên ≤ 2 giờ, worktree `../LeadGenTools-c<n>`, Claude kiểm từng phiên (test, typecheck, smoke, chạy thật trên DB tạm, ảnh 390/1440/tối). Bắt đầu sau khi lát B xong (CPO 06/12/2026).

| Phiên | Việc | Nghiệm thu chính |
|---|---|---|
| **C0** | Migration 012; `reader_feature` + `requireFeature` + CSRF; khung 4 tab; hồ sơ 3 câu + timezone; đồng bộ đối thủ → Theo dõi; trang `/e/<id>` | Không cờ: mọi route lát C 404 (page, API, RSC), không có markup tab; so ảnh Radar/`/b/1` khi cờ tắt không đổi; A không đọc/ghi được dữ liệu của B; hồ sơ có câu lệnh chèn không lọt ra ngoài khối DATA |
| **C1a** | Migration 013 phần `entity_profile`; agent trích hồ sơ thực thể từ bản ghi (ngành, nhóm khách, nước, mô tả; mỗi trường có chứng) | Trường không có câu trích nguyên văn bị bỏ; chạy thật trên thực thể của DB demo |
| **C1b** | Phần còn lại của 013; ứng viên + xếp hạng + đóng băng; Writer viết 5 câu + lời soạn (template `opportunity` của Radar Factory); kiểm §4; Mang đi/Bỏ qua/Để sau; chặn 14 ngày; trạng thái kết thúc + bảng trạng thái nguồn; **cấp `demand`** (§5.1b): nhúng bù, gom cụm, thẻ mức nhu cầu | Hai tin cùng công ty → một thẻ; ba bài gần nghĩa → một thẻ demand; chạy hai lần trên cùng kho → cùng `demand_key` và cùng danh sách; bản ghi G2/link chưa kiểm → không thẻ demand; *Ai* không có trường chứng → dạng chung; câu trích không còn `@handle`; hạn demand đúng cửa sổ; Mang đi một thẻ demand → cụm đó không vào lại 14 ngày; tắt `visible` sau khi đóng băng → thẻ ẩn ngay; đổi múi giờ giữa ngày → vẫn một danh sách; cấp không có ứng viên → suất trống; Mang đi 13 ngày trước → không vào; thiếu claim nguyên văn hay "Khớp" sai trường → không thẻ; danh sách đóng băng; suất theo cấp đọc từ cấu hình |
| **C2a** | Fetcher cách ly (§5.4) + test SSRF/rebinding/robots/đăng nhập/PII; bản khai và công tắc `web_research` | Test rebinding, IPv4-mapped IPv6, 169.254.169.254, chuỗi chuyển hướng; kill switch và `collect = 0` chặn lượt web |
| **C2b** | Migration 014; việc `research` (§5.2, §5.3) cho cửa (d) hồ sơ công ty từ thẻ Cơ hội; kế hoạch xác nhận trước; kết thúc bằng Mang đi + Theo dõi | Câu lệnh trong trang không đổi kế hoạch/URL; câu trích không nguyên văn bị bỏ; việc lát C không chạy 00:00–08:00 và không đụng ngân sách bản tin; tài khoản demo của CPO chạy được lượt web mới; hai phiên cùng lúc vượt trần 5 lượt/ngày → bị từ chối; gỡ cờ sau khi xếp hàng → việc không chạy |
| **C3** | Migration 015; Theo dõi T1, T2, T3, T5, T6; nhập danh sách (dán nhanh + CSV), đối chiếu `tax_id > domain > tên đã gấp dấu khớp nguyên` (khớp theo địa chỉ chưa có vì kho chưa có địa chỉ); sự kiện trên công ty mục tiêu → ứng viên Cơ hội; báo chỉ trong app (không Telegram/email trong cửa sổ đo) | Tắt tiếng ẩn đúng thực thể tới hạn; email/SĐT trong tệp bị bỏ và báo; tên gần đúng → "Cần xác nhận" |
| **C4a** | Migration 016 (nếu cần); Hỏi RIGHTLY tab: nghiên cứu mở, báo cáo khuôn H5, thư viện H7, hỏi tiếp H6, H11 | Ba bản chép một thông cáo = 1 nguồn độc lập; 1 nguồn mỗi phía → "Chưa đủ dữ liệu"; mỗi khẳng định có link + ngày |
| **C4b** | Cửa (b) "Hỏi về tin này", (c) "Đào sâu" chủ đề/thực thể; H2 "RIGHTLY đang có" theo độ tươi từng nguồn (không dùng khái niệm ảnh chụp); ra hành động H10 | Nút "Theo dõi N công ty" hỏi xác nhận một lần |
| **C5a** | Migration 017 phần `opportunity_outcome`; hỏi kết quả sau 3 ngày (C6); "RIGHTLY đã học được": **một lần thử = một lần Mang đi có câu trả lời**, mẫu số là số lần thử, dưới 5 ghi "chưa đủ lần thử" | Fixture mẫu số; chữ "dưới 5 lần" |
| **C5b** | `hypothesis`; kiểm lại **chạy tay** (#3); báo trong app khi ≥ 3 nguồn độc lập mới, tối đa 1 báo/tuần; chỉ số console prd/05 §5 | "Không đổi" không báo; hai thay đổi cùng tuần → một báo |

Ước tính: 10 phiên, bắt đầu sau khi lát B xong.

## 7. Không làm trong lát C

Gửi hộ, chuỗi gửi tự động, Kanban; báo Zalo/Telegram/email cho lát C (Q5 prd/08; trong cửa sổ đo chỉ báo trong app); xuất Sheet/CRM; hồ sơ từng người đang hỏi (cấp demand chỉ ở mức nhu cầu, §5.1b); gói Free/Solo, hạn mức theo gói và thanh toán (hạn mức là cấu hình); thẻ đối thủ cập nhật hằng tuần (H8); khớp công ty theo địa chỉ.

## 8. Quyết định CPO (chốt 06/12/2026)

| # | Câu hỏi | Chốt |
|---|---|---|
| Q1 | Khi nào làm, cho ai xem? | Lát C bắt đầu **sau khi lát B xong**; vẫn sau cờ `tabs_c` (team) trong cửa sổ đo bản tin |
| Q2 | Cấp thẻ Cơ hội? | Cấp **công ty** + cấp **demand** (dạng chung của "người đang hỏi"), làm luôn, không chờ nguồn cộng đồng được duyệt chạy theo lịch (§5.1b) |
| Q3 | Thứ tự phiên? | C0 → C1a/b → C2a/b → C3 → C4a/b → C5a/b (theo đề xuất, không bị bác) |
| Q4 | Tài khoản demo? | Tài khoản demo của CPO xem lát C và **chạy nghiên cứu web mới** (§1) |
| Q5 | Giờ chạy và ngân sách? | Không chạy 00:00–08:00 giờ VN; ngân sách riêng mặc định **300k token/ngày**, cấu hình được (`tabsC.reserveTokens`) |
| Q6 | Hồ sơ mặc định của tài khoản demo? | Hồ sơ RIGHTLY, như prototype |

## 9. Outside voice (06/12/2026)

### 9.1. Bản 0.1

`console-neo-fci/DeepSeek-V4.1-Flash`, chỉ đọc, đọc bản 0.1: 15 P1, 5 P2, 1 P3. Claude kiểm từng điểm với code và tài liệu (ví dụ: `scripts/research.mjs:222-230` kiểm IP rồi `fetch` theo tên miền ở dòng 288, đúng là hở DNS rebinding; `event` chỉ có chỉ mục `occurred_at`, `source_id`, `record_id`; tài khoản demo đã là `is_cpo = 1`). **Nhận 20, nhận một phần 1:**

- **P1 nhận:** bỏ cấp "người đang hỏi" phải là quyết định CPO + schema sẵn (Q2, `tier`); cờ không có chỗ lưu và điểm chặn (§1 `reader_feature`, `requireFeature` ở mọi route và lúc đặt việc); thiếu dữ liệu để chấm "khớp" (`entity_profile` có chứng, C1a); thẻ Cơ hội không có chứng theo từng câu (`opportunity_claim`, kiểm `match_text`, kiểm lời soạn); UNIQUE với NULL trong SQLite (cột sinh `target_key`); thiếu chỉ mục (§3.2); fetcher không cách ly, hở DNS rebinding (§5.4, C2a); vòng web để model chọn URL trái "chữ trên trang không đổi kế hoạch" (§5.2 bộ thực thi theo luật, `plan_hash`); tài khoản demo là ngoài team về pháp lý (Q4); việc mới tranh worker và ngân sách với bản tin (§5.3, Q5); phiên quá to và trùng số migration (tách C1a/b, C2a/b, C4a/b, C5a/b; cấp trước 011–016); DSAR sẽ xoá nhầm trang web dùng chung (§3.3); không tính được "nguồn độc lập" (`site_key`, `syndication_key`); thiếu test phân quyền (C0).
- **P1 nhận một phần:** "đổi tên Hôm nay → Radar làm nhiễu phép đo" — tên Radar đã lên từ B2a (05/12), trước cửa sổ đo, lát C không đổi; vẫn nhận phần so ảnh Radar/`/b/1` khi cờ tắt vào nghiệm thu C0 và viết lại §0 cho rõ.
- **P2 nhận:** provenance và nhiều nguồn mỗi khẳng định (`plan_hash`, `report_hash`, `research_claim_source`); công tắc pháp lý `web_research` vào nghiệm thu (C2a); `day_vn` trái thị trường toàn cầu (`day_local` + `tz`, `reader_profile.timezone`); phân giải đối thủ/chủ đề và đồng bộ hồ sơ (§2); kênh báo và mẫu số học chưa định nghĩa (chỉ trong app; định nghĩa lần thử ở C5a).
- **P3 nhận:** H2 dùng khái niệm ảnh chụp (đổi sang độ tươi từng nguồn); danh sách Cơ hội trong ngày phải đóng băng, suất hoãn để trống (§5.1).

### 9.2. Phần sửa theo quyết định CPO (bản 0.3)

Cùng model, chỉ đọc, chỉ xét phần đổi theo quyết định CPO 06/12/2026 (cấp demand, tài khoản demo chạy web): 3 P1, 10 P2, 5 P3. Claude đối chiếu với config (`g2.json` có `feed: false`; `event_types.json` chưa có cờ demand, dùng `opportunity.create`; `vec0` mới chỉ có `vec_card_eg2_768`). **Nhận cả 18:**

- **P1:** G2 không được vào thẻ demand (cần `feed = true`, link đã kiểm, nơi trả lời công khai); cờ `demand_signal`/`opportunity_trigger` chưa có trong config (dùng `opportunity.create` cho cấp công ty, thêm `opportunity.demand_signal`); *Ai* của thẻ demand là nhãn suy ra, không qua được kiểm câu trích (chứng bằng `field_path` của trường có cấu trúc).
- **P2:** gom cụm phải tất định (single-linkage theo `record_id`, `demand_key` = băm thành viên); chưa có bảng vector cho bài (`vec_demand_eg2_768`, nhúng bằng sidecar cục bộ); tài khoản demo cần trần số cụ thể (5 lượt/ngày, 1 lượt/phiên, từ chối khi quá); danh sách đóng băng làm công tắc hiển thị mất tác dụng (kiểm lúc đọc); trang rác qua tài khoản chung (`research_run_id`, xoá theo lượt); câu trích lộ `@handle` (che, gom bỏ qua chủ thể/tác giả); hợp đồng còn gọi cấp "người" (đã sửa `prd/05` v0.5); thiếu CHECK nối `tier` với `entity_id`/`demand_key`; hạn thẻ demand chưa định nghĩa; chặn 14 ngày chưa phủ demand.
- **P3:** chỉ mục `opportunity_claim`; tên `demand` trùng khái niệm khác (gọi rõ `tier = 'demand'`); đổi múi giờ giữa ngày; kiểm lại cờ lúc chạy việc; cấp không có ứng viên thì suất trống.
