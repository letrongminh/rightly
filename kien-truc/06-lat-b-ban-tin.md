# Kiến trúc 06 — Lát B: bản tin công khai cho chuyên gia, dây chuyền tự đăng

**Phiên bản:** 0.7 · **Ngày:** 05/12/2026 · **Trạng thái:** kế hoạch, eng review xong (§14). CEO review xong (spec review 5 → 7 → 8/10; outside voice: 1 Critical, 6 High, đã xử lý; CPO duyệt bản 0.3, bản 0.4 thêm D7–D11). Bản 0.5 theo design review: **tự đăng, không hàng chờ duyệt** (G6) và dây chuyền nội dung [`07-noi-dung-va-thiet-ke-ban-tin.md`](07-noi-dung-va-thiet-ke-ban-tin.md)
**Nguồn quyết định:** [`../docs/memos/ban-tin-chu-y-truoc.md`](../docs/memos/ban-tin-chu-y-truoc.md) (CPO duyệt 04/12/2026), cộng các quyết định CEO review ở §1a. **Plan này sửa bản ghi nhớ ở các chỗ sau:**
- đăng nhập nhiều người vào B (D1);
- feed mở công khai (D3);
- Litestream vào B (D5);
- người canh độc lập và màn chấm RAD-056 vào B (D6);
- mốc 25/12 đếm trên **mọi chuyên gia được mời**, đo bằng link ký theo người (D9), và tiêu chí đọc có cửa sổ cụ thể (§5);
- **bỏ hàng chờ duyệt, tự đăng ngay** (G6, design review 05/12/2026): sửa mục 4 của bản ghi nhớ ("tự đăng chỉ bật lại khi bộ đo đạt ngưỡng") và A0 §4.5 ("LLM không viết chữ"). Lý do và rủi ro: `07` §1.

**Agentic first (CPO, 05/12/2026):** không người trong vòng nội dung, người đọc luôn thấy lớp AI, có agent Biên tập sau đăng và agent Tối ưu; xem [`07`](07-noi-dung-va-thiet-ke-ban-tin.md) §0, đè lên các mục dưới khi mâu thuẫn.

**Thay cho:** phần còn lại của [`05-lat-a0.md`](05-lat-a0.md) (S5b, S5c, S6, S3/S7). S1–S5a giữ nguyên. Nghiệm thu của S5b, S6a, S3/S7 mà B cần được chép vào §6.

## 1. Mục tiêu và khung

- **Người dùng:** chuyên gia và người làm AI/automation, gồm chính team. Ai cũng đọc được feed (D3).
- **Luồng:** worker lấy tin hằng ngày → LLM chọn → LLM viết theo template → bộ kiểm tự động → tin lên Radar (công khai) và vào bản tin → bot gửi link ký cho từng người → CPO Gỡ nếu cần. Đăng nhập Google mở thêm câu nối cá nhân, phản hồi, chia sẻ có mã. Chi tiết: `07` §2.
- **Mốc:**
  - **11/12/2026:** số đầu tiên gửi cho chuyên gia đã mời;
  - **11–25/12/2026:** đợt thử 14 ngày;
  - **25/12/2026:** kiểm KILL/CONTINUE (§5).
- **Thứ tự theo số đầu (D4):** trước 11/12 làm phần cần cho số đầu (chọn → viết → đăng → Radar công khai → bot gửi → deploy). Google, hồ sơ, phản hồi, chia sẻ, đo lại nối vào trong 14 ngày thử. Quá hạn thì vẫn gửi bằng thứ đã có.

## 1a. Quyết định trong CEO review (04/12/2026, CPO)

| # | Câu hỏi | Chốt |
|---|---|---|
| D1 | Đo theo từng chuyên gia | **Tài khoản Google.** Lý do: đo theo người (mốc 25/12) và lưu hồ sơ cho "Liên quan tới bạn". *Chế độ Testing ban đầu bị E3 thay bằng Production.* |
| D2 | Chạy ở đâu | **Tên miền làm việc + VPS 8GB** (A0 §7), Caddy tự cấp HTTPS. Khi chốt tên miền D7: chuyển hướng 301 mọi đường dẫn từ tên miền làm việc sang D7, giữ ít nhất 12 tháng, để link chia sẻ không chết |
| D3 | Feed công khai và cổng RAD-056 | **Mở hết.** Radar và trang từng tin đọc được không cần đăng nhập, cho phép máy tìm kiếm. RAD-056 (≥ 80% trên ~100 thẻ) không còn chặn mở feed; nó vẫn là thước đo chất lượng. Lớp bảo vệ: ~~chỉ thẻ CPO duyệt mới lên~~ bộ kiểm tự động trước khi đăng và Gỡ sau khi đăng (G6, `07` §5). Điều không thể thương lượng `prd/06` §3 giữ nguyên |
| D4 | Phạm vi so với khung 1 tuần | **Giữ 11/12**, xếp phiên theo số đầu (§6) |
| D5 | Sao lưu | **Litestream** lên R2 hoặc B2 như A0 §4.10, giữ 30 ngày, khôi phục thử một lần trước 11/12 |
| D6 | Giữ gì của A0 mà B định bỏ | **Giữ cả hai:** người canh độc lập (A0 §4.9: timer 30 phút kiểm nhịp sống worker, độ trễ Litestream, đĩa trống; sai thì nhắn Telegram) và màn chấm RAD-056 (lưu `card_eval`) |
| D7 | Bảo vệ trang quản trị khi app mở ra Internet | **Chỉ tài khoản admin hệ thống (của CPO).** Không thêm lớp Tailscale. Route quản trị và API ghi của CPO kiểm `is_cpo` ở máy chủ; người khác nhận 404. Khuyến nghị (không bắt buộc): tài khoản Google đó bật xác thực 2 bước |
| D8 | Cookie đo khách chưa đăng nhập | **Giữ `anon_id`, chỉ đặt sau khi khách bấm đồng ý** trên banner cookie. Không đồng ý thì chỉ đếm gộp theo tin và theo số, không định danh. Cookie `ref` của chia sẻ không định danh khách, không cần đồng ý |
| D9 | Mẫu số mốc 25/12 (outside voice: Critical, mẫu tự chọn) | **Link ký theo người để đo.** Mỗi người được mời có mã ký (HMAC) trong link bản tin `/b/<số>?r=<mã>`. Mẫu số là toàn bộ người được mời; ai không mở thì tính là không đọc. Đăng nhập Google vẫn giữ cho cá nhân hoá, phản hồi, chia sẻ (D1 không đổi) |
| D10 | Đổi sản phẩm giữa lúc đo | **Đóng băng tính năng từ 15/12.** Tính năng nào ảnh hưởng người đọc (B4, B5 trừ khảo sát) phải ra trước 15/12; tuần thứ hai (18–24/12) đo trên sản phẩm đứng yên; sau 15/12 chỉ sửa lỗi. Ngoại lệ: khảo sát ngày 14, DSAR, thời hạn lưu |
| D11 | Pháp lý khi hiển thị và lập chỉ mục công khai | **Cờ theo nguồn, CPO bật.** Mỗi `config/sources/<nguồn>.json` có `publicDisplay` và `publicIndex`, mặc định tắt; CPO bật từng nguồn sau khi xem điều khoản (điều #8, agent không tự bật). Thẻ của nguồn chưa bật chỉ hiện cho người đã đăng nhập, không vào sitemap và OG. Nguồn chưa bật `publicIndex` thì trang có `noindex` |
| E1 | Duyệt trên Telegram | **Bỏ.** Duyệt trên web |
| E2 | Phản hồi theo tin | **Thêm.** "Đáng đọc" / "Không hợp", cần đăng nhập |
| E3 | Lan toả | **Thêm: chia sẻ tin.** Link tin kèm mã người chia sẻ; đăng ký Google mở (Production, `openid email profile`), có trang chính sách riêng tư. Sau D3 không còn tường chặn đọc; đăng nhập chỉ mở thêm tính năng |
| E4 | Đo lại gu LLM | ~~`select-bench --labels` mỗi tuần~~ → **`worker content-report`** mỗi tuần (`07` §7): không còn nhãn duyệt; nhãn là Gỡ và phản hồi người đọc |
| G1–G9 | Design review (05/12/2026) | Tin chính lên đầu; LLM viết tóm tắt + nhận định + câu nối cá nhân lồng trong chữ theo template có phiên bản; **tự đăng ngay, không duyệt**; đầu trang và nguồn gốc; màn chính tên **Radar** (G9). Xem [`07`](07-noi-dung-va-thiet-ke-ban-tin.md) §1 |

## 2. Phạm vi

| Có trong B | Để sau |
|---|---|
| Tự đăng sau `select` (G6); `compose` viết chữ theo template + bộ kiểm tự động (`07` §4–§5) | A/B template tự động |
| `publish`: chữ LLM đạt kiểm, trượt thì chữ từ mẫu `config/event_types.json`; kiểm bằng thư viện tách từ `feed-check`; Gỡ thẻ (bia mộ, lý do, `audit_log`), Gỡ một chạm từ Telegram | Lớp ý nghĩa S5c |
| Radar công khai: 3 làn có dữ liệu (`product`, `invest`, `event` của S5a); làn "Nỗi đau đang lên" hiện ghi chú "chưa có nguồn" (luật dữ liệu thật, AGENTS §7); trang từng tin; SSR + `sitemap.xml` + OG | Cơ hội, Hỏi RIGHTLY, Theo dõi |
| Màn chấm RAD-056 (D6), chỉ CPO | — |
| Đăng nhập Google; hồ sơ ngắn; câu nối cá nhân lồng trong Nhận định (`07` §3.3), không có khối "Liên quan tới bạn" | Đăng nhập khác (email, Zalo) |
| Bản tin: một số = trang `/b/<số>`, tự chốt sau lô cuối; bot Telegram nhắn riêng link ký cho từng người đã `/start` (`07` §6.4) | Email (cần SPF/DKIM) |
| Bộ đếm theo tin, theo người, theo số; phản hồi (E2); chia sẻ (E3) | Phân tích sâu, A/B |
| Trang số liệu cho CPO (đo lường, không phải bảng quản trị) | Bảng quản trị đầy đủ |
| `worker content-report` (E4 mới), `compose-bench` | — |
| Deploy VPS + Caddy + systemd, Litestream, Telegram thật, lịch 06:00 bật, người canh độc lập (D6) | PWA |
| DSAR cho người đọc (điều #4) | — |

## 3. Luồng và trạng thái

```
06:00 VN  worker: fetch → records → select (S5a)              [đã có]
              │
              ▼
   selection_proposal ── proposed ──► compose (LLM + template) ──► check (máy, `07` §5)
              │                                                     │ đạt: chữ LLM │ trượt: vai Sửa (≤ 2 vòng) → vẫn trượt: hoãn, không đăng
              │                                                     ▼
              │                                              publish ──► card published ──► (CPO) Gỡ → card removed (bia mộ)
              │                                                 │
              └── quarantined [cuối, kiểm khuôn S5a]            └─► trượt kiểm feed-check → proposal publish_failed [cuối, lý do lưu]
```

- `quarantined` là trạng thái cuối; `publish_failed` đưa lại được bằng `publish --retry-failed` (lỗi tạm thời không khoá vĩnh viễn bản ghi). Lần chạy sau đề xuất lại cùng bản ghi với cùng `prompt_version` thì bị khoá chống trùng của S5a chặn.
- Thẻ `removed` không đăng lại (bia mộ A0 §4.1), trừ khi CPO khôi phục.
- Mọi lần Gỡ và khôi phục ghi `audit_log` (ai, lúc, từ → tới, lý do). Đây là nhãn cho vòng tối ưu (`07` §7).
- Lô bị cách ly vì lỗi hệ thống (`bad_json`, `bad_shape`, LLM lỗi) không khoá vĩnh viễn bản ghi: `worker select --retry-quarantined` chọn lại các bản ghi đó (B1a). Cách ly vì nội dung (tên sai, mã lạ…) vẫn là cuối.
- Không có tin duyệt hay rà nội dung gửi CPO. Agent Biên tập sau đăng kiểm lại mỗi giờ và tự Gỡ (`07` §0.2). CPO chỉ nhận **cảnh báo vận hành** (hệ thống hỏng, số hôm nay không gửi được).

## 4. Dữ liệu (migration `007_ban_tin.sql`)

| Bảng / cột | Vai trò |
|---|---|
| `selection_proposal.status` thêm `published`, `publish_failed`; cột `publish_error` | Trạng thái tự đăng. SQLite không sửa được CHECK: tạo bảng mới, chép, đổi tên trong một giao dịch |
| `card` thêm cột `text_origin` (`llm`/`template`), `template_id`, `template_version`, `prompt_hash` (ALTER ADD, không dựng lại bảng). Chữ đã đăng nằm ở cột **có sẵn** `headline_vi` (tiêu đề), `body_vi` (tóm tắt), `consequence_vi` (nhận định) (`001_core.sql:237–239`); `card_version` băm cả chữ đó. Không có bảng chữ thứ hai | Một chủ cho chữ của thẻ (E-A3) |
| `compose_batch` (id, card/proposal, `template_id@version`, `model_version`, `prompt_hash`, tokens_in, tokens_out, status `ok`/`error`/`fallback`, lỗi, created_at) + `compose_check` (compose_batch_id, kiểm, đoạn vi phạm, created_at) | Mỗi lần gọi LLM viết và kiểm chéo; token cộng vào **cùng** trần `select.maxTokensPerDay` với `select_batch` (E-A5) |
| `personal_clause` (card_id, `match_key` = vai trò + entity_id/segment đã sắp, `template_version`, `model_version`, câu, created_at; UNIQUE(card_id, match_key, template_version, model_version)) | Câu nối sinh sẵn (`07` §3.3) |
| `issue_delivery` (issue_no, invitee_id, mã `r` đã ký, `delivered_at` NULL, attempts, last_error, telegram_message_id; UNIQUE(issue_no, invitee_id)) | Gửi riêng từng người, chống gửi hai lần, mẫu "đã nhận" (E-A2) |
| `telegram_update` (update_id PRIMARY KEY, kind, chat_id, xử lý lúc, kết quả) | Long polling: `update_id` đã xử lý không xử lý lại (E-A1) |
| `invitee` (id, tên hiển thị, mã ký, `telegram_chat_id` NULL, created_at, reader_id NULL khi người đó đăng nhập và bấm "đây là tôi" từ link ký) + `reader` (id, google_sub UNIQUE, email, tên hiển thị, `is_cpo`, `referred_by_code` NULL, created_at, deleted_at) | Tài khoản. `is_cpo` lấy từ danh sách email trong cấu hình máy chủ, không tự đăng ký được |
| `reader_profile` (reader_id, sản phẩm, đối thủ[], nhóm khách[], thị trường) | Nguồn của câu nối cá nhân (`07` §3.3) |
| `issue` (số UNIQUE tăng dần, ngày VN UNIQUE (một số mỗi ngày), `closed_at`, `sent_at`) + `issue_card` (issue_no, card_id, position; UNIQUE(issue_no, card_id)) | Một số bản tin. Số đã chốt thì bất biến; không chốt được số rỗng |
| `read_event` (id, reader_id NULL, invitee_id NULL, anon_id NULL, kind `issue_open` / `card_open` / `card_click_out`, issue_no NULL, card_id NULL, share_code NULL, created_at) | Đo đọc. `anon_id` là cookie ngẫu nhiên cho người chưa đăng nhập **đã bấm đồng ý** (D8); chưa đồng ý thì dòng `read_event` có `anon_id` NULL (chỉ đếm gộp). Không đặt và không ghi với bot (User-Agent bot, `HEAD`, prefetch); trang chính sách nói rõ cookie này. Khi đăng nhập, các dòng của `anon_id` hiện tại trong 30 ngày gần nhất được gán `reader_id`, một lần, chỉ trình duyệt đó; số liệu đã báo cáo không bị tính lại |
| `card_feedback` (reader_id, card_id, value `worth` / `not_fit`, updated_at; UNIQUE(reader_id, card_id)) | E2 |
| `share_link` (code UNIQUE, reader_id, card_id, created_at; UNIQUE(reader_id, card_id)) | E3 |
| `survey_answer` (invitee_id, câu hỏi, trả lời, created_at) | Câu hỏi ngày 14 |
| `session` (id ngẫu nhiên, reader_id, created_at, expires_at, revoked_at) | Phiên đăng nhập |

**Thời hạn lưu** (mặc định cấu hình được trong `config/worker.json`, ghi trong trang chính sách; `prd/06` §3 #4):

| Dữ liệu | Giữ |
|---|---|
| `read_event`, cookie `anon_id` | 90 ngày |
| `personal_clause` | tới khi thẻ bị Gỡ, tối đa 90 ngày |
| `issue_delivery`, `telegram_update` | 90 ngày; `invitee.telegram_chat_id` xoá theo DSAR |
| `session` | tới khi hết hạn hoặc thu hồi, rồi xoá |
| `survey_answer` | 12 tháng |
| `reader`, `reader_profile`, `card_feedback`, `share_link` | tới khi người dùng xoá tài khoản hoặc gửi DSAR |
| Bản sao lưu Litestream | 30 ngày |

DSAR **xoá cứng** mọi dòng của người đó trong `reader`, `reader_profile`, `read_event`, `card_feedback`, `share_link`, `survey_answer`, `session`. `reader.deleted_at` chỉ dùng để tạm khoá, không thay cho xoá.

## 5. Phép đo và mốc 25/12

- **Ai được đếm (D9):**
  - **mọi chuyên gia CPO mời**, ghi bằng `worker reader invite <tên hiển thị>`. Lệnh trả mã ký; tên thật để ở danh sách riêng của CPO, DB chỉ có tên hiển thị;
  - mỗi số gửi bằng `worker issue send <số>`. Lệnh ghi `sent_at` và in danh sách link ký theo người để CPO gửi;
  - mở link ký thì ghi `issue_open` cho người đó, dù có đăng nhập hay không;
  - người tự đăng ký qua chia sẻ đếm riêng, không vào mẫu số;
  - báo kèm cỡ mẫu `n`. Với 20–30 người, ±1 người đổi tỷ lệ khoảng 4–5 điểm phần trăm, nên kết quả sát ngưỡng thì CPO quyết, không để máy quyết.
- **"Đọc một số":** người đó có `issue_open` của số đó, hoặc `card_open` một thẻ thuộc số đó, **tính tới 23:59 ngày 25/12/2026** (giờ VN).
- **Tuần thứ hai:** các số có `sent_at` từ 18/12 tới hết 24/12/2026 (giờ VN).
- **Số không gửi được** (lỗi hệ thống) ghi `issue_skipped`. Tuần thứ hai có dưới 3 số đã gửi vì lỗi hệ thống thì cửa sổ đo **không hợp lệ**, đo lại, không tính là người đọc không đọc (`07` §0.4 mục 7).
- **Đạt tiêu chí đọc:** đọc **ít nhất 3 số** của tuần thứ hai. Nếu tuần thứ hai có dưới 3 số (nhịp do CPO chốt trước 11/12, §8) thì phải đọc **mọi số** của tuần đó.
- **Câu hỏi ngày 14:**
  - banner trên trang mở bằng link ký (không cần đăng nhập), mở từ **21/12**: "Nếu bản tin dừng, anh/chị thấy thế nào?" với ba mức Rất tiếc / Hơi tiếc / Không sao;
  - lưu ở `survey_answer`; bot tự nhắn câu hỏi cho người được mời ngày 21/12 và nhắc một lần ngày 23/12 cho người chưa trả lời.
- **CONTINUE** khi một trong hai điều sau đúng (cả hai đều tính trên **người được đếm**):
  - ≥ 40% người được đếm chọn "Rất tiếc". Người không trả lời tính là không chọn. Tỷ lệ trả lời báo riêng;
  - ≥ 50% người được đếm đạt tiêu chí đọc.

  Báo kèm: tỷ lệ "Rất tiếc" trên **người đã trả lời** và tỷ lệ đọc trên **người đã nhận** (`delivered_at`, `07` §6.4), để CPO thấy khi cổng bị kéo bởi ít người trả lời hay gửi lỗi. Ngưỡng và mẫu số không đổi.
  Không đạt cả hai thì đổi khuôn hoặc nội dung bản tin trước khi xây thêm. Quyết định tối 25/12/2026, sau khi đóng cửa sổ đọc.
- **Theo dõi, không phải cổng:**
  - lượt bấm, phản hồi và điểm RAD-056 theo tin;
  - số lượt chia sẻ, số người đăng ký nhờ chia sẻ;
  - tỷ lệ Gỡ trên tin đã đăng, tỷ lệ trượt kiểm, `llm` so với `template` (`07` §7).

## 6. Phiên thi công

Mỗi phiên ≤ 2 giờ, worktree `../LeadGenTools-b<n>`, Claude kiểm trước khi merge (AGENTS §4). Ước tính 14 phiên (thêm B1e agent Biên tập theo agentic first) (thêm B1d1, B1d2 theo `07`; tách B1a1, B1a2 sau eng review). **Chữ LLM từ số đầu (CPO, 05/12/2026):** B1d1 và B1d2 xong trước số thử 09/12; B1d chạy song song với B2a và B1a2 (thư mục khác nhau, §14). **Đóng băng tính năng người đọc từ 15/12 (D10).** Hạn ở cột cuối là ngày mục tiêu; trễ thì áp thứ tự cắt bên dưới. **Ngày 09/12 mà B2a chưa xong** thì bỏ ngay sitemap, OG và trang số liệu khỏi số đầu.

| Phiên | Việc | Nghiệm thu | Hạn |
|---|---|---|---|
| **B1a1** | Migration `007` (dựng lại `selection_proposal` **trước**, rồi mới tạo bảng phụ thuộc; giữ nguyên `UNIQUE (source_id, prompt_version, record_ids_json)` và hai chỉ mục; `PRAGMA defer_foreign_keys=ON` vì `migrate.ts:69` chạy trong `BEGIN IMMEDIATE` với `foreign_keys=ON`, nên `foreign_keys=OFF` là vô tác dụng); cột mới của `card`; bảng `compose_batch`, `compose_check`, `personal_clause`, `issue_delivery`, `telegram_update`; Gỡ/khôi phục (hàm + CLI); `select --retry-quarantined`, `publish --retry-failed`; CLI `reader invite` (một người hay `--file <đường dẫn ngoài repo>`), `issue send` (in link ký), tính §5 (`worker metrics`, có số người chưa `/start`); khoá `compose` trong `config.ts` `TOP_KEYS`; cờ `publicDisplay`/`publicIndex` (mặc định tắt, D11) | Test: chuyển trạng thái đúng sơ đồ §3, Gỡ có `audit_log`; migration chạy lại được trên DB có dữ liệu S5a, **chạy thật lệnh upsert `ON CONFLICT` của `select.ts` trên bảng dựng lại** và kiểm đủ chỉ mục; fixture tính §5 đúng từ CLI | 06/12 |
| **B1a2** | **Telegram thật:** bỏ hai chặn `live` (`notify.ts`, `config.ts:200`); bộ gửi riêng cho người đọc (không đi qua `notify()`, vì `assertSafeNotifyText` chặn `@` và dãy 9+ chữ số); **bộ long polling là thành phần riêng** có `AbortController`, khởi động sau `acquireWorkerLock`, dừng trước khi đóng DB, lưu offset trong `telegram_update`; lỗi 409 (đang có webhook hay phiên cũ) là lỗi riêng, báo CPO; `/start <mã mời>`; cảnh báo vận hành gửi CPO (không có nút Gỡ, không có tin rà nội dung: agentic first); gửi: giữ chỗ dòng `issue_delivery` trước khi gửi, 429 thì chờ `retry_after`, lỗi 4xx rõ ràng thì ghi lỗi, **lỗi mạng mơ hồ thì đánh dấu `ambiguous`, không tự gửi lại**, báo CPO; ≤ 1 tin/giây mỗi chat | Test với server Telegram giả 127.0.0.1: cùng `update_id` hai lần chỉ xử lý một; lệnh lạ từ chat không phải người được mời bị bỏ qua; lỗi rõ ràng không gửi trùng, lỗi mơ hồ được đếm; dừng worker giữa lúc chờ `getUpdates` không ghi vào DB đã đóng; đổi hai test cũ khẳng định `live` ném lỗi (`worker-notify.test.ts:101`, `worker-config.test.ts:38`) | 07/12 |
| **B1b** | `publish` **tự động** sau `select` (G6): **dùng lại `groupStories` và `renderCard` của `scripts/lib/pipeline.mjs`** (một bản cài, không viết lại), ghi `story` rồi `card`; thư viện kiểm tách từ `feed-check`, `feed-check --db`. **B1b là phiên duy nhất sửa `pipeline.mjs`**; các sửa `renderParts`, `{observed_vn}`, tách câu `voiceLint` của B1d1 chuyển sang B1b để hai worktree không sửa chung hàm | Test: đề xuất `proposed` đi thẳng tới đăng; hai đề xuất cùng chuyện thành **một** thẻ; **hai chuỗi sự kiện khác nhau của cùng thực thể trong cùng tuần thành hai thẻ** (hiện `story_id = story:<chủ thể>:<tuần ISO>` ở `pipeline.mjs:620` gộp nhầm, và `card` có `UNIQUE (entity_id, story_id, owner_key)`: sửa khoá chuyện, có fixture); thẻ đăng xong ghi chỉ mục tìm kiếm (`indexCardText`, hiện chưa có nơi gọi); **chữ thẻ đã đăng bất biến**: đổi template chỉ áp cho thẻ mới, nên `card_eval` theo `card_version` không bị mồ côi; đề xuất không dựng được chuyện thì không có thẻ và `publish_failed`; trượt kiểm thì `publish_failed` kèm lý do; `feed-check --db` 0 lỗi trên thẻ đăng từ dữ liệu thật trong DB tạm | 07/12 |
| **B1d1** | Migration 008 (`compose_deferred`, `defer_count`, `next_retry_at`, `last_error_json`, `compose_batch.status` thêm `deferred`, bảng `agent_action` chỉ thêm, `model_binding`, `template_active`, `issue_skipped`, `issue_correction`; `07` §0.4). **Bộ viết `compose` trọn một đường** trong `app/src/compose/` (chỉ file mới, không sửa `pipeline.mjs`): nạp template, dựng prompt, gọi LLM, đọc khuôn ra có tham chiếu (`value_refs`, `entity_refs`), ghi `compose_batch`/`compose_check`, quyết định hoãn (không có nhánh chữ mẫu); 4 template trong `config/content/templates/` (ví dụ từ tin thật); kiểm khuôn/độ dài/giọng/link/ngôn ngữ, tuổi tin. **Ngân sách:** một hàm tính token đã dùng trên cả `select_batch` và `compose_batch` (thay `tokensSpentToday` ở `select.ts:575`); `select` ≤ trần − `compose.reserveTokens`, `compose` ≤ phần giữ, giữ chỗ chi phí xấu nhất trước khi viết; chi phí `compose` ghi `cost_event` với `run_id` NULL, một dòng cho mỗi `compose_batch` (ngoài chỉ mục chống trùng `uq_cost_event_run`, nên không đụng chi phí `select` cùng lần chạy; khoá cũ giữ nguyên, quyết định lúc kiểm B1a1) | Một template chạy trọn từ đề xuất tới thẻ có `text_origin=llm` trên DB tạm; test mỗi luật một ca đạt, một ca trượt từ tin thật; `select` không ăn phần giữ chỗ của `compose`; hết trần thì tin Telegram ghi "hết trần token", không ghi "API lỗi" | 07/12 |
| **B1d2** | `07` §5 phần còn lại: kiểm số (cả số bằng chữ, chỉ trường có kiểu, nguyên token), tên, phủ định, gán nhầm bản ghi, thời gian, mức chắc chắn, trích dẫn; **lượt LLM kiểm chéo có đoạn chứng do máy kiểm** (`07` §0.4 mục 1); `verify-bench`; **luật tuổi tin theo kiểu sự kiện** trong `config/event_types.json` (`freshness: occurred | observed`: quảng cáo đang chạy, tin tuyển còn hạn tính theo lần thấy gần nhất; ra mắt, bài viết tính theo ngày xảy ra); **template v2** cho Nhận định bớt lặp khuôn "Người làm AI nên lưu ý…"; tập dò / tập giữ cố định; **vòng tự sửa ≤ 2** (Kiểm trả lỗi có đoạn chứng cho Viết; vẫn trượt thì `compose_deferred`, không đăng chữ mẫu); bảng `agent_action` (`07` §0.3); `compose-bench`; **bật đường LLM** | Test các ca phủ định, số bằng chữ, hai bản ghi cùng chuyện; `compose-bench` thật trên `fpt-gemma` in tỷ lệ đạt từng kiểm và **tỷ lệ tin đạt trọn (mục tiêu ≥ 70%)**; dưới mục tiêu thì phiên tiếp sửa template trước số thử, không tắt đường LLM; Claude đọc 20 tin đạt kiểm (kiểm phiên thi công, AGENTS §4), ghi số câu sai lọt qua vào nhật ký | **08/12** (số thử 09/12 đi bằng chữ LLM) |
| **B1e** | **Agent Biên tập sau đăng + phục hồi** (`07` §0.2, §0.4 mục 4, 11): mỗi giờ kiểm lại tin đã đăng; chỉ Gỡ vì bằng chứng sự thật (hai lần liên tiếp), tín hiệu người đọc chỉ hạ thứ tự; tự khôi phục trong 72 giờ; trần Gỡ mỗi ngày; `issue_correction` + một tin đính chính cho người đã nhận; `compose-retry` (≤ 3 lần); báo cáo vận hành hằng ngày; `model_binding` + khối `roles` trong `config/ai-providers.json` | Test: nguồn 404 một lần không Gỡ, hai lần Gỡ; nguồn khớp lại thì tự khôi phục; 4 phiếu Không hợp không Gỡ; tin đã gửi bị Gỡ thì đúng người nhận một tin đính chính; tin hoãn được thử lại và dừng sau 3 lần | 10/12 |
| **B1c** | `issue` + `issue_card`, **tự chốt số bằng một việc theo lịch ở giờ chốt** (mặc định 07:45 giờ VN; từ chối chạy khi còn việc `running`, thử lại sau 5 phút, quá 08:30 thì chốt với những gì đã đăng; tạo số theo khoá ngày VN nên chạy lại không tạo số thứ hai), chọn tin chính (độ tin cậy cao nhất trong các tin có chữ `llm`), bot nhắn riêng link ký cho từng `invitee` có `telegram_chat_id` (`07` §6.4); DSAR người đọc (xoá cứng 7 bảng + `invitee`) và job xoá theo thời hạn lưu (kéo lên trước khi mở tài khoản, điều #4) | Test: bia mộ không đăng lại; số đã chốt bất biến, không chốt được số rỗng; mỗi người một link ký đúng mã, gửi lỗi thì thử lại và ghi log, không gửi hai lần; thẻ Gỡ khỏi số đã gửi thì `/b/<số>` ghi "1 tin đã được gỡ"; DSAR xoá đủ trong ≤ 72 giờ | 08/12 |
| **B2a** | Next.js đọc công khai theo thiết kế `07` §6 (tin chính lên đầu, tin là link, chữ 16 px, `DESIGN.md`, `/nguon`) (kèm banner đồng ý cookie, D8): Radar (làn có thẻ thì hiện, làn rỗng ghi "chưa có tin"; khối "Nỗi đau đang lên" ghi "chưa có nguồn"), `/t/<card>`, `/b/<số>`, SSR + sitemap + OG, `read_event` ghi qua **beacon POST riêng** sau khi trang tải (không ghi lúc dựng trang, để trang công khai được cache ngắn và bot không chạy JS thì không bị đếm), trang chính sách riêng tư (thời hạn lưu, cookie), thẻ bị Gỡ trả 410 | Ảnh 390 px, 1440 px, tối; smoke `next build && next start`; test lọc bot; `/b/<số>` chưa chốt trả 404; `console --errors` sạch | 08/12 |
| **B2b** | Đăng nhập Google (thử trên `http://localhost:3000`), phiên + CSRF + giới hạn 5 lần lỗi đăng nhập mỗi 15 phút + quyền CPO; trang quản trị (xem `agent_action`, Gỡ/khôi phục khẩn, số liệu); trang số liệu; màn chấm RAD-056 | Test CSRF, giới hạn đăng nhập, phiên thu hồi, route CPO trả 404 cho người khác; một lượt chấm ghi đúng `card_eval` và có `audit_log`; ảnh chụp | 09/12 |
| **B3a** | **Deploy mỏng trước số thử** (ngay khi B2a merge): Deploy theo A0 §4.8 (build `next build` ngoài máy chủ, chép bản standalone lên; máy 8GB đang chạy worker và hai model): DNS, Caddy, redirect URI thật, tệp bí mật chmod 600, systemd (web, worker), Telegram thật, lịch 06:00 bật; chạy `select` trên dữ liệu mới để có đề xuất cho số đầu | Số thử mở được trên tên miền thật; CPO đăng nhập Google trên tên miền thật bằng điện thoại; một vòng ngày chạy trọn | 09/12 (số thử tối 09/12 trên tên miền thật) |
| **B3b** | Litestream (A0 §4.10) + khôi phục thử; người canh độc lập (A0 §4.9) | Khôi phục ra máy khác, `integrity_check` ok; tắt worker thì người canh nhắn trong ≤ 30 phút | 10–11/12 |
| **B4** | Đăng nhập Google cho mọi người, nút "đây là tôi" nối `invitee` với `reader`, hồ sơ ngắn lần đầu (bỏ qua được), câu nối cá nhân lồng trong Nhận định (`07` §3.3, cache theo mục hồ sơ khớp), gán `anon_id` | Test luật khớp; câu nối trượt kiểm thì không hiện; hai người cùng mục khớp dùng chung một dòng `personal_clause`; trạng thái chưa khai hồ sơ; trình duyệt nhúng Telegram/Zalo: link ký vẫn đếm được khi đăng nhập thất bại; ảnh chụp | 11–14/12 |
| **B5** | Phản hồi (E2), chia sẻ (E3, ghi `referred_by_code`), câu hỏi ngày 14 (**bot tự nhắn ngày 21/12**, không cần CPO nhắc tay), trang số liệu theo người (tính đúng §5) | Test một phiếu mỗi người mỗi thẻ; mã chia sẻ cuối cùng thắng; số liệu §5 khớp truy vấn tay | 11–14/12 (khảo sát: trước 21/12) |
| **B6** | `worker content-report` (E4 mới, `07` §7): theo template và phiên bản, làn, nguồn: tỷ lệ bấm, Không hợp, Gỡ, trượt kiểm; `llm` so với `template`; in cỡ mẫu `n` | Báo cáo in đúng trên fixture | 11–20/12 (không ảnh hưởng người đọc) |

**Thứ tự cắt nếu trễ số đầu** (B1d1, B1d2 không nằm trong danh sách cắt: chữ LLM từ số đầu là quyết định của CPO; nếu B1d2 trễ thì cắt các mục dưới trước):
1. sitemap và OG;
2. màn chấm RAD-056;
3. trang số liệu (đọc thẳng DB);
4. diễn tập khôi phục và người canh (B3b) dời ra sau số đầu; trước 11/12 chỉ cần đường ghi Litestream và systemd tự khởi động lại;
5. bot nhắn riêng (B1a2): `issue send` in link ký để gửi tay là đường dự phòng;
6. ngưỡng cuối: số đầu gửi qua kênh với link ký `/b/<số>?r=` trên tên miền thật, dù chưa có đăng nhập.

## 7. Quy tắc chi tiết

- **Phiên và quyền:**
  - cookie phiên `HttpOnly`, `Secure`, `SameSite=Lax`, hạn 30 ngày, lưu ở bảng `session` để thu hồi được;
  - CSRF token cho mọi POST;
  - OAuth dùng `state` và PKCE;
  - chỉ email trong danh sách CPO của cấu hình máy chủ mới có `is_cpo`;
  - đăng xuất thu hồi phiên;
  - route của CPO (`/duyet`, `/so-lieu`) trả 404 cho người khác.
- **Câu nối cá nhân** (thay khối "Liên quan tới bạn", `07` §3.3):
  - một thẻ khớp khi thực thể hoặc tên trong thẻ khớp sản phẩm hay đối thủ đã khai (khớp tên gập như S5a `foldName`), hoặc nhãn `segment:*` khớp nhóm khách đã khai;
  - thẻ khớp được đẩy lên ngay sau tin chính, Nhận định có thêm câu nối; không khớp thì không có câu nối;
  - chưa khai hồ sơ thì hiện một dòng mời khai sau tin chính, không ẩn feed.
- **Bản tin:**
  - số tăng dần;
  - một số gồm các thẻ đăng từ sau số trước, tối đa 10 thẻ, tin chính đầu, còn lại xếp theo làn rồi độ tin cậy;
  - bot nhắn riêng link ký `/b/<số>?r=<mã>`; giờ gửi và nhịp do CPO chốt (§8);
  - mã chia sẻ nằm trong query `?s=<mã>`.
- **Chia sẻ:** link `/t/<card>?s=<mã>` mở được không cần đăng nhập. Mỗi lần mở ghi `card_open` kèm mã, và cookie `ref` giữ mã 30 ngày (mã mở sau cùng thắng). Đăng ký trong 30 ngày đó thì ghi `reader.referred_by_code`.
- **Bản tin, thời điểm:** `issue` được tự chốt sau lô cuối buổi sáng; `/b/<số>` chỉ tồn tại từ lúc đó. Thẻ vượt quá 10 thì sang số sau.
- **Thẻ bị Gỡ:** `/t/<card>` trả 410 với dòng "Tin đã được gỡ"; `/b/<số>` bỏ thẻ đó; OG và sitemap bỏ theo.
- **Nhãn cho vòng tối ưu:** CPO Gỡ và phản hồi người đọc, hai cột riêng trong `content-report`; không cột nào ghi đè cột kia.
- **DSAR và sao lưu:** xoá trong DB ≤ 72 giờ; bản đã xoá còn trong Litestream tối đa 30 ngày (A0 §4.7). Trang chính sách nói rõ điều này.

## 8. Phụ thuộc từ CPO (chốt và kiểm trước 06/12, trừ danh sách mời)

- Tên miền làm việc, VPS 8GB, quyền SSH (D2).
- Tài khoản R2 hoặc B2 cho Litestream (D5).
- Dự án Google Cloud: màn đồng ý ở chế độ Production với `openid email profile`, redirect URI trên tên miền làm việc, client id/secret ở file chmod 600 ngoài repo. Cần trang chính sách riêng tư (B2 dựng trang, CPO duyệt câu chữ).
- Bot Telegram (token, chat id) ở `~/.config/rightly/telegram.env`.
- **Khuôn bản tin:** số tin mỗi số, nhịp, giờ gửi. **Mặc định nếu CPO chưa chốt:** hằng ngày, chốt 07:45, gửi 08:00 giờ VN, tối đa 10 tin. Kênh mặc định: bot Telegram nhắn riêng; người được mời bấm link `t.me/<bot>?start=<mã>` một lần (bot không nhắn được người chưa `/start`). Người không dùng Telegram: CPO gửi link ký in từ `issue send` qua kênh khác.
- Danh sách 20–30 chuyên gia (giữ riêng), gửi lời mời và link tham gia kênh trước 11/12.
- **Gửi thử số đầu cho 2–3 người trong team tối 09/12** (trên tên miền thật, sau B3a), sửa khuôn trước khi mời 20+ người và bắt đầu đếm 14 ngày.
- Xem điều khoản và bật `publicDisplay` / `publicIndex` cho từng nguồn (D11), **trước 09/12**. Đây là việc người phải làm (điều #8, agent không tự bật). Chưa bật nguồn nào thì Radar công khai trống với khách chưa đăng nhập.
- Nâng gói Apify (CPO đã nhận).

## 9. Giờ thi công: điều người làm sẽ gặp

| Giờ | Câu hỏi | Trả lời trong plan |
|---|---|---|
| 1 (nền) | Đổi CHECK của `selection_proposal` thế nào mà không mất đề xuất S5a? | §4: tạo bảng mới, chép, đổi tên trong một giao dịch; chụp DB trước migration (A0 §4.10) |
| 2–3 (lõi) | Thẻ dựng từ đề xuất lấy chữ ở đâu? | LLM viết theo template `config/content/templates/`, qua bộ kiểm `07` §5; trượt thì mẫu `config/event_types.json` như `feed-build` (G6 thay A0 §4.5) |
| 2–3 | Một đề xuất gom nhiều bản ghi thì thành mấy thẻ? | Một đề xuất = một thẻ (`record_ids` là bằng chứng); khoá thẻ `(entity_id, story_id)` của A0 §4.1 chặn trùng |
| 4–5 (nối) | Web ghi `read_event` có tranh khoá ghi với worker không? | Ghi ngắn, `busy_timeout` 3 giây (A0 §3). Trang công khai cache ngắn (vài chục giây) để đợt bot hay lượt truy cập dồn không chặn vòng sự kiện. Người làm B2a phải đo |
| 4–5 | OAuth trên localhost rồi lên tên miền thật | Hai redirect URI trong cùng client Google |
| 6+ (hoàn thiện) | Số liệu mốc 25/12 có đúng không? | B5: test fixture tính §5 so với truy vấn tay |

## 10. Bảng lỗi và cách cứu (rút từ CEO review)

| Đường đi | Có thể hỏng | Cứu | Người dùng thấy |
|---|---|---|---|
| `select` (LLM) | lỗi mạng, JSON hỏng, từ chối | Đã có ở S5a: lô `error` hay cách ly, báo `select_failed`; `--retry-quarantined` | CPO thấy "0 đề xuất" và tin Telegram |
| `compose` | trượt kiểm `07` §5 | Vai Sửa viết lại ≤ 2 vòng; vẫn trượt thì hoãn tin (`compose_deferred`), thử lại lần chạy sau | Tin chưa lên; không bao giờ thấy chữ mẫu |
| `compose` | API FPT lỗi, hết trần token | Thử lại với giãn cách tới 07:30 giờ VN; quá hạn thì số đi với các tin đã có lớp AI; không có tin nào thì không gửi số hôm đó, cảnh báo vận hành | Số ít tin hơn hoặc không có số hôm đó |
| Long polling Telegram | 409 (webhook còn đặt hay phiên cũ chưa đóng) | Lỗi riêng, dừng polling, báo CPO kèm cách sửa (`deleteWebhook`) | Nút Gỡ không chạy tới khi sửa |
| Gửi tin cho người đọc | lỗi mạng sau khi Telegram có thể đã nhận | `ambiguous`, không gửi lại, báo CPO | Có thể thiếu một tin; không bao giờ nhận hai |
| Long polling Telegram | mạng, token sai | Giãn cách thử lại; người canh báo khi không có `getUpdates` thành công > 30 phút | CPO nhận Telegram khi có lại mạng; nút Gỡ chậm |
| `publish` | trượt kiểm `feed-check` | `publish_failed` kèm lý do, đếm trong `worker metrics`; `publish --retry-failed` đưa về `proposed` | Không có thẻ; CPO thấy số trong tin Telegram |
| Bot gửi link ký | Telegram lỗi, người chặn bot | Thử lại 3 lần, ghi log; người lỗi in trong `issue send` để CPO gửi tay | Người đó nhận link qua kênh khác |
| Đăng nhập Google | `state` sai, mã hết hạn, Google lỗi | Từ chối, ghi log không kèm token, trang "Thử lại" | Nút thử lại, không lộ chi tiết |
| Ghi `read_event` | DB bận | Bỏ qua lượt ghi đó, ghi log đếm số lần bỏ; không làm hỏng trang | Trang vẫn hiện |
| Worker chết hoặc lịch không chạy | tiến trình chết | systemd khởi động lại; người canh nhắn trong ≤ 30 phút | CPO nhận Telegram |
| Litestream ngừng | mạng, khoá R2 | Người canh kiểm độ trễ > 1 giờ thì nhắn | CPO nhận Telegram |
| Thẻ sai đã lên | LLM chọn sai hay viết sai mà lọt kiểm (G6: không có người duyệt trước) | Gỡ một chạm từ Telegram: bia mộ, 410, bỏ khỏi `/b/` và sitemap | "Tin đã được gỡ" |

Không có lỗi nào được nuốt im: mỗi dòng trên hoặc hiện cho người dùng, hoặc nhắn CPO, hoặc có số đếm trong log.

## 11. Nếu kết quả 25/12 là KILL

- Dừng gửi; giữ trang đọc thêm 30 ngày với dòng thông báo, rồi tắt.
- Xoá dữ liệu người đọc (`reader`, `invitee`, hồ sơ, sự kiện, phiếu, phiên) **90 ngày sau ngày dừng**, báo trước qua kênh gửi.
- Cam kết chuyển hướng 301 (D2) chỉ áp dụng khi đi tiếp và có tên miền D7.
- Tên miền làm việc và VPS: CPO quyết giữ hay huỷ.

## 12. Không làm trong B

- Duyệt trên Telegram (E1, CPO bỏ).
- A/B template tự động (`07` §10); lớp ý nghĩa S5c; Cơ hội, Hỏi RIGHTLY, Theo dõi; email; PWA; đăng nhập khác Google (đã hoãn, §2).
- Lớp Tailscale cho quản trị (D7).

## 13. Kết quả CEO review (04–05/12/2026)

**Chế độ:** SELECTIVE EXPANSION (CPO chọn). **Đã có, dùng lại:**
- S1–S4: DB, hàng việc, worker, cổng, nhập bản ghi.
- S5a: `selection_proposal`, `select-bench`.
- `scripts/lib/pipeline.mjs`: `groupStories`, `renderCard`.
- `scripts/feed-check.mjs`; `scripts/lib/ai.mjs`.
- Prototype: giao diện, token màu, hồ sơ, "Liên quan tới bạn".

**Kiến trúc sau B:**

```
              Internet (HTTPS, Caddy, tên miền làm việc)
                 │
     ┌───────────┴─────────────┐
     │ web (Next.js standalone)│── /, /t/<card>, /b/<số> (công khai, cache ngắn, cờ D11)
     │                         │── /api/beacon (read_event), /auth/google (state+PKCE)
     │                         │── /duyet /so-lieu /cham (chỉ is_cpo, D7)
     └───────────┬─────────────┘
                 │ SQLite WAL (một file) ── Litestream → R2/B2 (D5)
     ┌───────────┴─────────────┐
     │ worker (một tiến trình) │── 06:00 VN: fetch → records → select ── Telegram
     │  + sidecar llama.cpp    │── compose (LLM `fpt-gemma`, API FPT) → check → publish (pipeline.mjs) → issue → bot DM
     │  + Telegram long polling │── /start, gửi link ký; cảnh báo vận hành cho CPO
     │  + agent Biên tập (mỗi giờ) │── kiểm lại, tự Gỡ (agentic first)
     └─────────────────────────┘
     người canh (timer systemd 30 phút) ── Telegram (D6)
```

**Tóm tắt theo mục:**
1. **Kiến trúc.** Dùng lại `pipeline.mjs` để không có hai bản dựng thẻ. Web chỉ ghi việc nhỏ (beacon, phản hồi, duyệt). Điểm hỏng đơn lẻ là một VPS; đã có Litestream và người canh.
2. **Lỗi và cách cứu.** Xem §10; không lỗi nào bị nuốt im.
3. **Bảo mật.**
   - Quản trị chỉ cho `is_cpo` (D7);
   - OAuth `state` + PKCE, CSRF, giới hạn đăng nhập;
   - bí mật chmod 600 ngoài repo;
   - cờ công khai theo nguồn (D11);
   - cookie khách chỉ đặt khi đồng ý (D8).
4. **Dữ liệu và tương tác.** Trạng thái đề xuất (§3); số đã chốt bất biến; thẻ Gỡ trả 410; trình duyệt nhúng vẫn đếm nhờ link ký (D9).
5. **Chất lượng code.** Một bản cài dựng thẻ; đổi CHECK bằng dựng lại bảng trong một giao dịch.
6. **Kiểm thử.** Nghiệm thu từng phiên (§6), có fixture tính §5 và test lọc bot, CSRF, DSAR.
7. **Hiệu năng.** Trang công khai cache ngắn, lượt đọc đi qua beacon. Build ngoài máy chủ 8GB.
8. **Quan sát.** Telegram hằng ngày "Đã đăng N tin" (bản 0.5), người canh, `worker metrics`.
9. **Deploy và quay lui.** Chụp DB trước migration `007`; systemd; lùi bản standalone trước đó; khôi phục từ Litestream.
10. **Dài hạn.** Đóng băng từ 15/12 (D10); dọn dẹp khi KILL (§11); chuyển hướng 301 khi có D7. Khả năng đảo ngược: 4/5.
11. **Thiết kế.** Có giao diện (Hôm nay, trang tin, bản tin, duyệt, số liệu, banner đồng ý): chuyển sang `/plan-design-review`.

**Outside voice** (opencode, `console-neo-fci/DeepSeek-V4.1-Flash`): 1 Critical, 6 High, 4 Medium, 2 Low.
- Ba phát hiện sửa bằng quyết định của CPO: mẫu số tự chọn (D9), đổi sản phẩm giữa lúc đo (D10), pháp lý công khai (D11).
- Còn lại sửa thẳng vào plan:
  - CLI đo có từ B1a;
  - DSAR kéo lên B1c;
  - `publish` dùng lại `pipeline.mjs`, tách B1c;
  - nhãn E4 không mở tự đăng;
  - beacon;
  - gửi thử 2–3 người;
  - dọn dẹp khi KILL;
  - `share_link` UNIQUE; build ngoài máy.
- Đã kiểm trong code: `card.story_id NOT NULL` (`001_core.sql:235`), chưa có code ghi `story`, A0 đặt `force-dynamic`.

**Spec review** (opencode, 3 vòng): 5 → 7 → 8/10. Sửa của vòng 3 và của outside voice **chưa được reviewer kiểm lại**.

## 14. Eng review (05/12/2026)

**Đích:** plan này (v0.5 → v0.6) cùng [`07-noi-dung-va-thiet-ke-ban-tin.md`](07-noi-dung-va-thiet-ke-ban-tin.md) (v0.2 → v0.3). **Chỉ đạo CPO trong review:** chữ LLM từ số đầu, giảm việc tay, viết `DESIGN.md` ngay, màn chính tên "Radar". **Kết quả Scope Challenge:** giữ phạm vi (scope accepted as-is). Phạm vi tăng do CPO chỉ đạo: B1d2 kéo lên trước số thử; B1a tách đôi.

### 14.1. Đã có, dùng lại

| Cần | Có sẵn | Cách dùng |
|---|---|---|
| Chữ đã đăng | `card.headline_vi/body_vi/consequence_vi`, `card_version`, `prompt_version`, `model_version` (`001_core.sql:232–255`) | Ghi thẳng vào đây; bỏ bảng `card_text` của v0.5 |
| Gọi LLM | `app/src/select/llm.ts` → `scripts/lib/ai.mjs` → `fpt-gemma` (`gemma-4-31B-it`, API FPT; `config/ai-providers.json`) | `compose` dùng cùng client. LLM là API trực tuyến, không phải sidecar |
| Dựng thẻ, giọng | `groupStories`, `renderCard`, `voiceLint` (`pipeline.mjs`), `config/voice_lint.json` | B1b sửa và dùng; B1d chỉ gọi |
| Trần token | `select.maxTokensPerDay` + `tokensSpentToday` (`select.ts:575`) | Mở rộng sang `compose_batch` |
| Thông báo | `notify()` dry + `notify_log` (`notify.ts`) | Giữ cho tin vận hành gửi CPO; người đọc dùng bộ gửi riêng |
| Vòng worker, khoá | `runServiceLoop` (`service.ts:127`), `acquireWorkerLock` | Bộ long polling là thành phần riêng trong cùng tiến trình |
| Tìm kiếm | `indexCardText`, `upsertCardVector` (`db/search.ts`, chưa có nơi gọi) | Gọi từ `publish` |

### 14.2. Kiến trúc

Hai hình dạng cho `compose`:
- **A (chọn): module `app/src/compose/`** (TypeScript, có test như `select`), một hàm công khai `composeCard(db, proposal, cfg) → {text, origin}`; bên trong giấu template, prompt, kiểm, kiểm chéo, ngân sách, rơi về chữ mẫu.
- **B: mở rộng `pipeline.mjs`** để `renderCard` gọi LLM. Bỏ vì `pipeline.mjs` là thư viện chung của prototype (`feed-build`), không có test TS, và sẽ trộn dựng thẻ với gọi mạng.

A giấu nhiều chính sách sau một cửa nhỏ. Cờ đỏ đã sửa:
- chủ đôi cho chữ thẻ (`card_text` cạnh cột `card`): một chủ là `card`;
- hai cách tính token (`select_batch` riêng): một hàm chung;
- hai worktree sửa chung `pipeline.mjs`: chỉ B1b sửa;
- danh sách khoá cấu hình chép tay (`TOP_KEYS`): thêm `compose`, có test cấu hình.

```
06:00  scheduler ─► fetch ─► records ─► select ──► compose ─► kiểm máy ─► kiểm chéo LLM ─► publish ─► index
                                         │ (trần token chung, select chừa reserve)        │ trượt: chữ mẫu
07:45  scheduler ─► issue close (chờ việc running, khoá theo ngày VN)
08:00  deliver ─► issue_delivery (giữ chỗ → gửi → delivered | error | ambiguous) ─► Telegram người đọc
luôn   poller (AbortController, offset ở telegram_update) ─► /start → invitee.chat_id ; Gỡ (HMAC + chat CPO) → card removed
```

### 14.3. Phát hiện

| # | Mức | Tin cậy | Chỗ | Phát hiện | Xử lý |
|---|---|---|---|---|---|
| E-A1 | CRITICAL | 9 | `notify.ts` (`live` ném lỗi), `config.ts:200` | Không có đường nhận tin Telegram (nút Gỡ, `/start`) và chưa có gửi thật | B1a2: long polling, thành phần riêng |
| E-A2 | CRITICAL | 9 | `notify.ts:39` | Gửi link ký qua `notify()` sẽ bị chặn (dãy số, `@`) | Bộ gửi riêng, bảng `issue_delivery` |
| E-A3 | CRITICAL | 9 | `001_core.sql:237–239` | `card_text` trùng cột chữ có sẵn của `card` | Bỏ `card_text` |
| E-A4 | CRITICAL | 8 | plan §6 | Chữ LLM từ số đầu cần B1d2 trước 09/12 | Lịch mới, B1d song song B2a |
| E-A5 | INFO | 9 | `select.ts:575`, `repo.ts:472`, `config.ts:51` | Trần token chỉ đếm `select_batch`; chi phí `compose` bị chống trùng nhầm; khoá cấu hình đóng | B1d1 |
| E-A6 | INFO | 8 | plan §5, §7 | Việc tay: đọc 20 tin, nhắc khảo sát, mời từng người | Kiểm chéo LLM, bot nhắc, `--file` |
| E-A8 | INFO | 8 | `ai-providers.json` | LLM là API trực tuyến; lỗi API lúc 06:00 | Thử lại tới 07:30, rồi chữ mẫu và báo |
| E-T1 | INFO | 9 | `worker-notify.test.ts:101`, `worker-config.test.ts:38` | Hai test khẳng định `live` bị cấm | Đổi trong B1a2 |

Outside voice (opencode `console-neo-fci/DeepSeek-V4.1-Flash`): 2 Critical, 6 High, 6 Medium, 3 Low. Claude đã đối chiếu code với các khẳng định chính (`pipeline.mjs:620`, `001_core.sql:255/276`, `select.ts:575`, `config.ts:200`, `db/search.ts` không có nơi gọi): đúng.

| # | Mức | Phát hiện | Xử lý |
|---|---|---|---|
| 1 | Critical | B1a quá lớn cho 2 giờ, nằm trên đường găng | Tách B1a1 / B1a2; `issue send` in link là đường dự phòng |
| 2 | Critical | Số thử 09/12 chưa có địa chỉ (deploy 10/12) | B3a deploy mỏng 09/12, số thử tối 09/12 trên tên miền thật |
| 3 | High | B1b và B1d1 cùng sửa `pipeline.mjs` | Chỉ B1b sửa `pipeline.mjs` |
| 4 | High | Không ai sở hữu bộ viết `compose` | Nghiệm thu B1d1: một template chạy trọn |
| 5 | High | "Chốt sau lô cuối" không có tín hiệu | Việc theo lịch 07:45, khoá theo ngày |
| 6 | High | `story_id` theo tuần gộp nhầm hai chuyện | Nghiệm thu B1b, có fixture |
| 7 | High | Long polling không có chỗ trong vòng worker | Thành phần riêng, `AbortController`, 409 riêng |
| 8 | High | Không chống được gửi trùng khi lỗi mạng | Giữ chỗ trước, `ambiguous` không gửi lại |
| 9 | Medium | `publish_failed` khoá vĩnh viễn | `publish --retry-failed` |
| 10 | Medium | Dựng lại bảng trong giao dịch có `foreign_keys=ON` | Thứ tự, `defer_foreign_keys`, test upsert thật |
| 11 | Medium | Sửa chữ thẻ làm mồ côi `card_eval` | Chữ thẻ đã đăng bất biến |
| 12 | Medium | Trần token chung chỉ trên giấy | Hàm chung, reserve, `origin` trong khoá chi phí, khoá cấu hình |
| 13 | Medium | Chữ LLM từ số đầu không có mục tiêu đo | Mục tiêu ≥ 70% tin đạt trọn trong `compose-bench`, tỷ lệ `llm`/`template` trong tin Telegram hằng ngày. **Không** thêm công tắc tắt đường LLM (CPO đã chốt) |
| 14 | Medium | Việc tay ẩn: người chưa `/start`, cờ D11, câu chữ chính sách, khuôn bản tin | Đếm người chưa `/start`; D11 hạn 09/12 (phải là người, điều #8); khuôn có mặc định |
| 15 | Low | Plan nói chưa có `DESIGN.md` | Đã sửa `07` §8 |
| 16 | Low | Thẻ đăng không vào chỉ mục tìm kiếm | `publish` gọi `indexCardText` |
| 17 | Low | Guard `notify` chặn link ký | Bộ gửi riêng (E-A2) |

### 14.4. Kiểm thử

```
CODE PATHS                                              USER FLOWS
[+] app/src/compose/ (mới)                              [+] Vòng ngày không người
  ├── [GAP] chọn template theo section/event_type          ├── [GAP] [→E2E] (headless) 06:00 → gửi 08:00, server LLM + Telegram giả
  ├── [GAP] khuôn ra có tham chiếu (thiếu ref → mẫu)       └── [GAP] [→E2E] (headless) API LLM lỗi → chữ mẫu, số vẫn gửi
  ├── [GAP] 12 kiểm máy, mỗi kiểm đạt + trượt            [+] CPO Gỡ
  ├── [GAP] [→EVAL] kiểm chéo LLM                         ├── [GAP] Gỡ từ Telegram → 410, bỏ khỏi /b/
  └── [GAP] ngân sách chung, reserve                       └── [GAP] chat lạ / HMAC sai bị từ chối
[+] publish (B1b)                                       [+] Người được mời
  ├── [★★ có] trượt feed-check (S5a)                       ├── [GAP] /start ghi chat_id, số sau nhận DM
  ├── [GAP] hai chuỗi một tuần → hai thẻ                   └── [GAP] chưa /start → đếm, in link dự phòng
  └── [GAP] retry-failed, chỉ mục tìm kiếm              [+] Người đọc có hồ sơ
[+] Telegram (B1a2)                                        └── [GAP] câu nối hiện / trượt kiểm thì ẩn
  ├── [GAP] update_id trùng, offset, 409
  └── [GAP] gửi: 429, 4xx, ambiguous
[+] migration 007
  └── [GAP] dựng lại bảng + upsert ON CONFLICT thật + chỉ mục
LLM: [→EVAL] compose-bench trên tin người chọn (`config/selection/`), mục tiêu ≥ 70% tin đạt trọn
COVERAGE: 1/22 nhánh có test (dự kiến: mọi nhánh có test trong phiên của nó)
```

Kế hoạch kiểm thử chi tiết: `~/.gstack/projects/LeadGenTools/minhlt-main-eng-review-test-plan-20261205-0300.md`.

### 14.5. Hiệu năng

- Gọi LLM mỗi ngày: ≤ 10 tin × (1 viết + 1 kiểm chéo) + câu nối theo tổ hợp khớp. Nhỏ so với trần 400.000 token/ngày (`config.ts:76`).
- Gửi Telegram: 20–30 tin mỗi số, ≤ 1 tin/giây mỗi chat, dưới giới hạn chung.
- Vòng tải `tokensSpentToday` đọc cả bảng `select_batch` rồi lọc ngày trong JS (`select.ts:575–580`): đổi sang truy vấn theo `created_at` có chỉ mục (`idx_select_batch_created` đã có) khi viết hàm chung.

### 14.6. Chế độ hỏng mới

| Đường | Hỏng thực tế | Có test | Có xử lý | Người dùng thấy |
|---|---|---|---|---|
| compose | LLM bịa số | kiểm số + kiểm chéo + vòng sửa | hoãn tin | tin chưa lên |
| compose | API FPT sập lúc 06:00 | E2E server giả | thử tới 07:30 | số ít tin hơn hoặc không có số, cảnh báo vận hành |
| issue close | còn việc chạy | test lịch | chờ, chốt muộn nhất 08:30 | số muộn tối đa 45 phút |
| deliver | mạng rớt sau khi gửi | test `ambiguous` | không gửi lại, báo | có thể thiếu một tin |
| poller | webhook cũ (409) | test 409 | dừng, báo CPO | `/start` chưa nhận |
| migration 007 | UNIQUE chép sai → `select` ném lỗi | test upsert thật | chụp DB trước | không có tin mới |

Không có chế độ hỏng nào vừa không test, vừa không xử lý, vừa im lặng: **0 lỗ hổng nghiêm trọng**.

### 14.7. Song song

| Bước | Module | Phụ thuộc |
|---|---|---|
| B1a1 | `app/migrations`, `app/src/db`, `app/src/worker` (CLI) | — |
| B1a2 | `app/src/worker` (telegram), `app/test` | B1a1 |
| B1b | `scripts/lib/pipeline.mjs`, `app/src/jobs` | B1a1 |
| B1d1 → B1d2 | `app/src/compose`, `config/content` | B1a1 |
| B2a | `app/src/app` | B1a1 (đọc bảng) |
| B1c | `app/src/jobs`, `app/src/worker` (lịch) | B1b, B1a2 |
| B3a | máy chủ | B2a, B1c |

Lane A: B1a1 → B1a2 → B1c. Lane B: B1d1 → B1d2. Lane C: B1b. Lane D: B2a. Chạy B1a1 trước; xong thì chạy A, B, C, D song song (thư mục tách nhau), merge B1b trước B1c, rồi B3a. Xung đột: `app/src/worker` (B1a2, B1c) đi tuần tự trong lane A.

### 14.8. Không làm (eng review)

- Webhook Telegram (cần HTTPS trước 10/12 và một điểm vào công khai nữa; long polling đủ).
- Model LLM thứ hai cho kiểm chéo.
- Công tắc tự tắt đường LLM khi tỷ lệ đạt thấp (CPO chốt chữ LLM từ số đầu).
- Tìm kiếm trên web (chỉ ghi chỉ mục, chưa có màn tìm).

### 14.9. Việc thi công

- [x] **T1 (P1, người ~1 ngày / CC ~2 giờ)** — B1a1 — migration 007 và CLI. Từ: E-A3, OV 1, 9, 10. Kiểm: test migration + upsert thật.
- [ ] **T2 (P1, ~1 ngày / ~2 giờ)** — B1a2 — Telegram thật, long polling, bộ gửi riêng. Từ: E-A1, E-A2, OV 7, 8, 17. Kiểm: test server giả.
- [x] **T3 (P1, ~1 ngày / ~2 giờ)** — B1b — publish tự động, khoá chuyện, chỉ mục, sửa `pipeline.mjs`. Từ: OV 3, 6, 16. Kiểm: `feed-check --db` 0 lỗi.
- [x] **T4 (P1, ~1 ngày / ~2 giờ)** — B1d1 — bộ viết compose, ngân sách chung. Từ: E-A5, OV 4, 12. Kiểm: một template trọn đường.
- [ ] **T5 (P1, ~1 ngày / ~2 giờ)** — B1d2 — kiểm còn lại, kiểm chéo, compose-bench ≥ 70%. Từ: E-A4, E-A6, OV 13. Kiểm: compose-bench thật.
- [x] **T6 (P1, ~4 giờ / ~1 giờ)** — B1c — chốt số theo lịch. Từ: OV 5. Kiểm: test lịch. (05/12/2026: chốt số 07:45/hạn chót 08:30, bộ xếp hạng tất định, DSAR người đọc, xoá theo thời hạn lưu; phần gửi link ký qua Telegram chờ B1a2.)
- [ ] **T7 (P1, ~4 giờ / ~1 giờ)** — B3a — deploy mỏng 09/12. Từ: OV 2. Kiểm: số thử mở trên tên miền thật.
- [ ] **T8 (P2, ~2 giờ / ~20 phút)** — B5 — bot nhắn khảo sát 21/12, 23/12. Từ: E-A6. Kiểm: test lịch.

### 14.10. Kiểm thực tế

| Tiền đề | Khẳng định | Bằng chứng | Kết luận |
|---|---|---|---|
| Chữ thẻ đã có cột | `headline_vi`, `body_vi`, `consequence_vi` | `001_core.sql:237–239` | đúng |
| LLM là API trực tuyến | `fpt-gemma` = `gemma-4-31B-it` qua FPT | `config/ai-providers.json` | đúng |
| Telegram live chưa có | ném lỗi ở `notify` và `config` | `notify.ts` (mode live), `config.ts:200` | đúng |
| Trần token chỉ đếm select | `tokensSpentToday` đọc `select_batch` | `select.ts:575` | đúng |
| Khoá chuyện theo tuần | `story:<key>:<isoWeek>` | `pipeline.mjs:620` | đúng |
| Migration trong giao dịch | `BEGIN IMMEDIATE`, `foreign_keys=ON` | `migrate.ts:69`, `connect.ts:43` | đúng |
| Chỉ mục tìm kiếm chưa ai gọi | chỉ test gọi | `app/test/search.test.ts:30` | đúng |

REALITY: premise-table pass 7 tiền đề, unverified=0 kien-truc/06-lat-b-ban-tin.md:455
REALITY: already-done pass không có commit nào làm B1–B3 sau 9e16039 (453a1b3 chỉ là tài liệu) kien-truc/06-lat-b-ban-tin.md:139
REALITY: surface-check finding lệnh `publish --retry-failed`, `reader invite --file`, `content-report` chưa có trong CLI worker; là việc của B1a1, B6 app/src/worker/main.ts:311
REALITY: binding-decisions pass G6 tự đăng, chữ LLM từ số đầu, D9 và ngưỡng KILL giữ nguyên kien-truc/06-lat-b-ban-tin.md:43
REALITY: numbers pass 400.000 token/ngày [measured: app/src/worker/config.ts:76]; ≤ 10 tin/số và mục tiêu 70% [estimated] kien-truc/06-lat-b-ban-tin.md:404
REALITY: deferred-asks pass không có issue liên kết kien-truc/06-lat-b-ban-tin.md:437
REALITY: pr-count pass đẩy thẳng main theo quy trình repo, mỗi phiên một worktree merge fast-forward AGENTS.md:81

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | CLEAR | 4 proposals, 3 accepted, 0 deferred |
| Outside Review | opencode `console-neo-fci/DeepSeek-V4.1-Flash` (thay Codex, theo CLAUDE.md), plan-review | Independent 2nd opinion | 3 | ISSUES FOUND → resolved | CEO: 13; design (dây chuyền nội dung): 13; eng: 17 (2 Critical, 6 High), mọi phát hiện đã xử lý trong plan |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | ISSUES OPEN (đã chuyển thành việc thi công) | 8 issues, 0 critical gaps |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | ISSUES OPEN (đã vào plan) | score: 5/10 → 8/10, 9 decisions (G1–G9) |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **OUTSIDE COVERAGE:** opencode (DeepSeek V4.1 Flash, FCI gateway) chạy đủ ở CEO, design (dây chuyền nội dung) và eng review; cả ba hoàn tất, VERDICT: FINDINGS, mọi phát hiện có cách xử lý. Ngưỡng KILL và mẫu số D9 không đổi theo quyết định CPO.
- **CROSS-MODEL:** Claude và DeepSeek cùng thấy Telegram chưa có đường nhận và trần token chỉ đếm `select`. Chỉ DeepSeek bắt được: B1a quá lớn, số thử 09/12 chưa có địa chỉ, `story_id` gộp nhầm, gửi trùng khi lỗi mạng. Chỉ Claude bắt được: `card_text` trùng cột `card`, guard `notify` chặn link ký.
- **VERDICT:** CEO CLEARED. Eng và design review đã chạy, phát hiện đã thành việc thi công (§14.9); chưa có lần chạy CLEAR.

NO UNRESOLVED DECISIONS
