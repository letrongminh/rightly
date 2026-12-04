# Kiến trúc 06 — Lát B: bản tin công khai cho chuyên gia, có hàng chờ duyệt

**Phiên bản:** 0.3 · **Ngày:** 04/12/2026 · **Trạng thái:** kế hoạch, đang qua CEO review (spec review 5 → 7 → 8/10; outside voice: 1 Critical, 6 High, đã xử lý; CPO duyệt bản 0.3, bản 0.4 thêm D7–D11)
**Nguồn quyết định:** [`../docs/memos/ban-tin-chu-y-truoc.md`](../docs/memos/ban-tin-chu-y-truoc.md) (CPO duyệt 04/12/2026), cộng các quyết định CEO review ở §1a. **Plan này sửa bản ghi nhớ ở các chỗ sau:**
- đăng nhập nhiều người vào B (D1);
- feed mở công khai (D3);
- Litestream vào B (D5);
- người canh độc lập và màn chấm RAD-056 vào B (D6);
- mốc 25/12 đếm trên **mọi chuyên gia được mời**, đo bằng link ký theo người (D9), và tiêu chí đọc có cửa sổ cụ thể (§5).

**Thay cho:** phần còn lại của [`05-lat-a0.md`](05-lat-a0.md) (S5b, S5c, S6, S3/S7). S1–S5a giữ nguyên. Nghiệm thu của S5b, S6a, S3/S7 mà B cần được chép vào §6.

## 1. Mục tiêu và khung

- **Người dùng:** chuyên gia và người làm AI/automation, gồm chính team. Ai cũng đọc được feed (D3).
- **Luồng:** worker lấy tin hằng ngày → LLM đề xuất → CPO duyệt → tin lên Hôm nay (công khai) và vào bản tin → người đọc mở link; đăng nhập Google mở thêm cá nhân hoá, phản hồi, chia sẻ có mã.
- **Mốc:**
  - **11/12/2026:** số đầu tiên gửi cho chuyên gia đã mời;
  - **11–25/12/2026:** đợt thử 14 ngày;
  - **25/12/2026:** kiểm KILL/CONTINUE (§5).
- **Thứ tự theo số đầu (D4):** trước 11/12 làm phần cần cho số đầu (duyệt → đăng → Hôm nay công khai → deploy). Google, hồ sơ, phản hồi, chia sẻ, đo lại nối vào trong 14 ngày thử. Quá hạn thì vẫn gửi bằng thứ đã có.

## 1a. Quyết định trong CEO review (04/12/2026, CPO)

| # | Câu hỏi | Chốt |
|---|---|---|
| D1 | Đo theo từng chuyên gia | **Tài khoản Google.** Lý do: đo theo người (mốc 25/12) và lưu hồ sơ cho "Liên quan tới bạn". *Chế độ Testing ban đầu bị E3 thay bằng Production.* |
| D2 | Chạy ở đâu | **Tên miền làm việc + VPS 8GB** (A0 §7), Caddy tự cấp HTTPS. Khi chốt tên miền D7: chuyển hướng 301 mọi đường dẫn từ tên miền làm việc sang D7, giữ ít nhất 12 tháng, để link chia sẻ không chết |
| D3 | Feed công khai và cổng RAD-056 | **Mở hết.** Hôm nay và trang từng tin đọc được không cần đăng nhập, cho phép máy tìm kiếm. RAD-056 (≥ 80% trên ~100 thẻ) không còn chặn mở feed; nó vẫn là thước đo chất lượng. Lớp bảo vệ: chỉ thẻ CPO duyệt mới lên. Điều không thể thương lượng `prd/06` §3 giữ nguyên |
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
| E4 | Đo lại gu LLM | **Thêm.** `select-bench --labels` mỗi tuần |

## 2. Phạm vi

| Có trong B | Để sau |
|---|---|
| Hàng chờ duyệt: duyệt / bỏ / sửa nhãn (làn, nhãn, thực thể đã cấp) | Tự đăng (bật lại khi bộ đo đạt ≥ 70% / ≤ 20%, A0 §4.5) |
| `publish`: chữ từ mẫu `config/event_types.json`, kiểm bằng thư viện tách từ `feed-check`; Gỡ thẻ (bia mộ, lý do, `audit_log`) | Lớp ý nghĩa S5c |
| Hôm nay công khai: 3 làn có dữ liệu (`product`, `invest`, `event` của S5a); làn "Nỗi đau đang lên" hiện ghi chú "chưa có nguồn" (luật dữ liệu thật, AGENTS §7); trang từng tin; SSR + `sitemap.xml` + OG | Cơ hội, Hỏi RIGHTLY, Theo dõi |
| Màn chấm RAD-056 (D6), chỉ CPO | — |
| Đăng nhập Google; hồ sơ ngắn; khối "Liên quan tới bạn" | Đăng nhập khác (email, Zalo) |
| Bản tin: một số = trang `/b/<số>` + tin nhắn có link | Email (cần SPF/DKIM) |
| Bộ đếm theo tin, theo người, theo số; phản hồi (E2); chia sẻ (E3) | Phân tích sâu, A/B |
| Trang số liệu cho CPO (đo lường, không phải bảng quản trị) | Bảng quản trị đầy đủ |
| `select-bench --labels` (E4) | — |
| Deploy VPS + Caddy + systemd, Litestream, Telegram thật, lịch 06:00 bật, người canh độc lập (D6) | PWA |
| DSAR cho người đọc (điều #4) | — |

## 3. Luồng và trạng thái

```
06:00 VN  worker: fetch → records → select (S5a)              [đã có]
              │
              ▼
   selection_proposal ── proposed ──► (CPO) approved ──► publish ──► card published
              │                │                            │             │
              │                └──► (CPO) rejected [cuối]   │             └─► (CPO) Gỡ → card removed (bia mộ)
              └── quarantined [cuối, kiểm khuôn S5a]        └─► trượt kiểm feed-check → proposal publish_failed
                                                                (lý do lưu; CPO sửa nhãn rồi duyệt lại được)
```

- `rejected` và `quarantined` là trạng thái cuối. Lần chạy sau đề xuất lại cùng bản ghi với cùng `prompt_version` thì bị khoá chống trùng của S5a chặn. Prompt đổi thì có thể đề xuất lại; trang duyệt hiện "đã bỏ trước đây".
- Thẻ `removed` không đăng lại (bia mộ A0 §4.1), trừ khi CPO khôi phục.
- Mọi chuyển trạng thái do CPO gây ra đều ghi `audit_log` (ai, lúc, từ → tới, lý do). Đây là **nhãn duyệt** cho E4.
- Lô bị cách ly vì lỗi hệ thống (`bad_json`, `bad_shape`, LLM lỗi) không khoá vĩnh viễn bản ghi: `worker select --retry-quarantined` chọn lại các bản ghi đó (B1). Cách ly vì nội dung (tên sai, mã lạ…) vẫn là cuối.
- Worker nhắn Telegram mỗi sáng: "N đề xuất chờ duyệt" kèm link trang duyệt.

## 4. Dữ liệu (migration `007_ban_tin.sql`)

| Bảng / cột | Vai trò |
|---|---|
| `selection_proposal.status` thêm `approved`, `rejected`, `publish_failed`; cột `decided_by`, `decided_at`, `decision_note`, `publish_error` | Duyệt. SQLite không sửa được CHECK: tạo bảng mới, chép, đổi tên trong một giao dịch |
| `invitee` (id, tên hiển thị, mã ký, created_at, reader_id NULL khi người đó đăng nhập và bấm "đây là tôi" từ link ký) + `reader` (id, google_sub UNIQUE, email, tên hiển thị, `is_cpo`, `referred_by_code` NULL, created_at, deleted_at) | Tài khoản. `is_cpo` lấy từ danh sách email trong cấu hình máy chủ, không tự đăng ký được |
| `reader_profile` (reader_id, sản phẩm, đối thủ[], nhóm khách[], thị trường) | Nguồn của "Liên quan tới bạn" |
| `issue` (số UNIQUE tăng dần, ngày VN, `closed_at`, `sent_at`) + `issue_card` (issue_no, card_id, position; UNIQUE(issue_no, card_id)) | Một số bản tin. Số đã chốt thì bất biến; không chốt được số rỗng |
| `read_event` (id, reader_id NULL, invitee_id NULL, anon_id NULL, kind `issue_open` / `card_open` / `card_click_out`, issue_no NULL, card_id NULL, share_code NULL, created_at) | Đo đọc. `anon_id` là cookie ngẫu nhiên cho người chưa đăng nhập **đã bấm đồng ý** (D8); chưa đồng ý thì dòng `read_event` có `anon_id` NULL (chỉ đếm gộp). Không đặt và không ghi với bot (User-Agent bot, `HEAD`, prefetch); trang chính sách nói rõ cookie này. Khi đăng nhập, các dòng của `anon_id` hiện tại trong 30 ngày gần nhất được gán `reader_id`, một lần, chỉ trình duyệt đó; số liệu đã báo cáo không bị tính lại |
| `card_feedback` (reader_id, card_id, value `worth` / `not_fit`, updated_at; UNIQUE(reader_id, card_id)) | E2 |
| `share_link` (code UNIQUE, reader_id, card_id, created_at; UNIQUE(reader_id, card_id)) | E3 |
| `survey_answer` (invitee_id, câu hỏi, trả lời, created_at) | Câu hỏi ngày 14 |
| `session` (id ngẫu nhiên, reader_id, created_at, expires_at, revoked_at) | Phiên đăng nhập |

**Thời hạn lưu** (mặc định cấu hình được trong `config/worker.json`, ghi trong trang chính sách; `prd/06` §3 #4):

| Dữ liệu | Giữ |
|---|---|
| `read_event`, cookie `anon_id` | 90 ngày |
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
- **Đạt tiêu chí đọc:** đọc **ít nhất 3 số** của tuần thứ hai. Nếu tuần thứ hai có dưới 3 số (nhịp do CPO chốt trước 11/12, §8) thì phải đọc **mọi số** của tuần đó.
- **Câu hỏi ngày 14:**
  - banner trên trang mở bằng link ký (không cần đăng nhập), mở từ **21/12**: "Nếu bản tin dừng, anh/chị thấy thế nào?" với ba mức Rất tiếc / Hơi tiếc / Không sao;
  - lưu ở `survey_answer`; CPO nhắc thêm qua kênh gửi.
- **CONTINUE** khi một trong hai điều sau đúng (cả hai đều tính trên **người được đếm**):
  - ≥ 40% người được đếm chọn "Rất tiếc". Người không trả lời tính là không chọn. Tỷ lệ trả lời báo riêng;
  - ≥ 50% người được đếm đạt tiêu chí đọc.

  Không đạt cả hai thì đổi khuôn hoặc nội dung bản tin trước khi xây thêm. Quyết định tối 25/12/2026, sau khi đóng cửa sổ đọc.
- **Theo dõi, không phải cổng:**
  - lượt bấm, phản hồi và điểm RAD-056 theo tin;
  - số lượt chia sẻ, số người đăng ký nhờ chia sẻ;
  - tỷ lệ duyệt trên đề xuất.

## 6. Phiên thi công

Mỗi phiên ≤ 2 giờ, worktree `../LeadGenTools-b<n>`, Claude kiểm trước khi merge (AGENTS §4). Ước tính 10 phiên. **Đóng băng tính năng người đọc từ 15/12 (D10).** Hạn ở cột cuối là ngày mục tiêu; trễ thì áp thứ tự cắt bên dưới. **Ngày 09/12 mà B2a chưa xong** thì bỏ ngay sitemap, OG và trang số liệu khỏi số đầu.

| Phiên | Việc | Nghiệm thu | Hạn |
|---|---|---|---|
| **B1a** | Migration `007` (gồm dựng lại `selection_proposal` để đổi CHECK); duyệt/bỏ/sửa nhãn (hàm + CLI); `select --retry-quarantined`; tin Telegram "N đề xuất chờ duyệt"; CLI `reader invite`, `issue send`, tính §5 (`worker metrics`); cờ `publicDisplay`/`publicIndex` trong bản khai (mặc định tắt, D11) | Test: chuyển trạng thái đúng sơ đồ §3, mọi chuyển có `audit_log`; migration chạy lại được trên DB có dữ liệu S5a; fixture tính §5 đúng từ CLI | 06/12 |
| **B1b** | `publish` từ đề xuất `approved`: **dùng lại `groupStories` và `renderCard` của `scripts/lib/pipeline.mjs`** (một bản cài, không viết lại), ghi `story` rồi `card`; thư viện kiểm tách từ `feed-check`, `feed-check --db` | Test: chỉ `approved` mới đăng; hai đề xuất cùng chuyện thành **một** thẻ; đề xuất không dựng được chuyện thì không có thẻ và `publish_failed`; trượt kiểm thì `publish_failed` kèm lý do; `feed-check --db` 0 lỗi trên thẻ đăng từ dữ liệu thật trong DB tạm. `export` cho prototype không làm nữa (prototype không còn là đích) | 07/12 |
| **B1c** | Gỡ/khôi phục; `issue` + `issue_card`, "Chốt số"; DSAR người đọc (xoá cứng 7 bảng + `invitee`) và job xoá theo thời hạn lưu (kéo lên trước khi mở tài khoản, điều #4) | Test: bia mộ không đăng lại; số đã chốt bất biến, không chốt được số rỗng; thẻ Gỡ khỏi số đã gửi thì `/b/<số>` ghi "1 tin đã được gỡ"; DSAR xoá đủ trong ≤ 72 giờ | 08/12 |
| **B2a** | Next.js đọc công khai (kèm banner đồng ý cookie, D8): Hôm nay (làn có thẻ thì hiện, làn rỗng ghi "chưa có tin"; khối "Nỗi đau đang lên" ghi "chưa có nguồn"), `/t/<card>`, `/b/<số>`, SSR + sitemap + OG, `read_event` ghi qua **beacon POST riêng** sau khi trang tải (không ghi lúc dựng trang, để trang công khai được cache ngắn và bot không chạy JS thì không bị đếm), trang chính sách riêng tư (thời hạn lưu, cookie), thẻ bị Gỡ trả 410 | Ảnh 390 px, 1440 px, tối; smoke `next build && next start`; test lọc bot; `/b/<số>` chưa chốt trả 404; `console --errors` sạch | 08/12 |
| **B2b** | Đăng nhập Google (thử trên `http://localhost:3000`), phiên + CSRF + giới hạn 5 lần lỗi đăng nhập mỗi 15 phút + quyền CPO; trang duyệt (thứ tự thẻ, Chốt số); trang số liệu; màn chấm RAD-056 | Test CSRF, giới hạn đăng nhập, phiên thu hồi, route CPO trả 404 cho người khác; một lượt chấm ghi đúng `card_eval` và có `audit_log`; ảnh chụp | 09/12 |
| **B3a** | Deploy theo A0 §4.8 (build `next build` ngoài máy chủ, chép bản standalone lên; máy 8GB đang chạy worker và hai model): DNS, Caddy, redirect URI thật, tệp bí mật chmod 600, systemd (web, worker), Telegram thật, lịch 06:00 bật; chạy `select` trên dữ liệu mới để có đề xuất cho số đầu | CPO đăng nhập Google trên tên miền thật bằng điện thoại; một vòng ngày chạy trọn | 10/12 |
| **B3b** | Litestream (A0 §4.10) + khôi phục thử; người canh độc lập (A0 §4.9) | Khôi phục ra máy khác, `integrity_check` ok; tắt worker thì người canh nhắn trong ≤ 30 phút | 10–11/12 |
| **B4** | Đăng nhập Google cho mọi người, nút "đây là tôi" nối `invitee` với `reader`, hồ sơ ngắn lần đầu, "Liên quan tới bạn" (luật §7), gán `anon_id` | Test luật khớp; trạng thái chưa khai hồ sơ; trình duyệt nhúng Telegram/Zalo: link ký vẫn đếm được khi đăng nhập thất bại; ảnh chụp | 11–14/12 |
| **B5** | Phản hồi (E2), chia sẻ (E3, ghi `referred_by_code`), câu hỏi ngày 14, trang số liệu theo người (tính đúng §5) | Test một phiếu mỗi người mỗi thẻ; mã chia sẻ cuối cùng thắng; số liệu §5 khớp truy vấn tay | 11–14/12 (khảo sát: trước 21/12) |
| **B6** | `select-bench --labels` (E4): in **tỷ lệ CPO duyệt trên đề xuất** (độ chính xác trên đề xuất) theo nguồn và theo `prompt_version`, cột riêng cho phản hồi người đọc. Không thay bộ đo S5a và **không dùng để bật lại tự đăng**; cổng tự đăng vẫn là ≥ 70% / ≤ 20% của S5a | Bộ đo in đúng trên fixture | 11–20/12 (không ảnh hưởng người đọc) |

**Thứ tự cắt nếu trễ số đầu:**
1. sitemap và OG;
2. màn chấm RAD-056;
3. trang số liệu (đọc thẳng DB);
4. diễn tập khôi phục và người canh (B3b) dời ra sau số đầu; trước 11/12 chỉ cần đường ghi Litestream và systemd tự khởi động lại;
5. ngưỡng cuối: số đầu gửi qua kênh với link ký `/b/<số>?r=` trên tên miền thật, dù chưa có đăng nhập.

## 7. Quy tắc chi tiết

- **Phiên và quyền:**
  - cookie phiên `HttpOnly`, `Secure`, `SameSite=Lax`, hạn 30 ngày, lưu ở bảng `session` để thu hồi được;
  - CSRF token cho mọi POST;
  - OAuth dùng `state` và PKCE;
  - chỉ email trong danh sách CPO của cấu hình máy chủ mới có `is_cpo`;
  - đăng xuất thu hồi phiên;
  - route của CPO (`/duyet`, `/so-lieu`) trả 404 cho người khác.
- **"Liên quan tới bạn":**
  - một thẻ là liên quan khi thực thể hoặc tên trong thẻ khớp sản phẩm hay đối thủ đã khai (khớp tên gập như S5a `foldName`), hoặc nhãn `segment:*` khớp nhóm khách đã khai;
  - lấy tối đa 5 thẻ, mới nhất trước;
  - chưa khai hồ sơ thì hiện một ô mời khai, không ẩn feed.
- **Bản tin:**
  - số tăng dần;
  - một số gồm các thẻ đăng từ sau số trước, tối đa 10 thẻ (CPO chọn thứ tự trên trang duyệt);
  - tin nhắn gửi kèm link `/b/<số>`; kênh và nhịp do CPO chốt (§8);
  - mã chia sẻ nằm trong query `?s=<mã>`.
- **Chia sẻ:** link `/t/<card>?s=<mã>` mở được không cần đăng nhập. Mỗi lần mở ghi `card_open` kèm mã, và cookie `ref` giữ mã 30 ngày (mã mở sau cùng thắng). Đăng ký trong 30 ngày đó thì ghi `reader.referred_by_code`.
- **Bản tin, thời điểm:** `issue` được tạo khi CPO bấm "Chốt số" trên trang duyệt; `/b/<số>` chỉ tồn tại từ lúc đó. Thẻ đã duyệt vượt quá 10 thì sang số sau.
- **Thẻ bị Gỡ:** `/t/<card>` trả 410 với dòng "Tin đã được gỡ"; `/b/<số>` bỏ thẻ đó; OG và sitemap bỏ theo.
- **Nhãn cho E4:** nhãn chuẩn là quyết định của CPO (duyệt hay bỏ). Phản hồi của người đọc là cột riêng trong báo cáo; khi lệch với CPO thì báo lệch, không ghi đè.
- **DSAR và sao lưu:** xoá trong DB ≤ 72 giờ; bản đã xoá còn trong Litestream tối đa 30 ngày (A0 §4.7). Trang chính sách nói rõ điều này.

## 8. Phụ thuộc từ CPO (chốt và kiểm trước 06/12, trừ danh sách mời)

- Tên miền làm việc, VPS 8GB, quyền SSH (D2).
- Tài khoản R2 hoặc B2 cho Litestream (D5).
- Dự án Google Cloud: màn đồng ý ở chế độ Production với `openid email profile`, redirect URI trên tên miền làm việc, client id/secret ở file chmod 600 ngoài repo. Cần trang chính sách riêng tư (B2 dựng trang, CPO duyệt câu chữ).
- Bot Telegram (token, chat id) ở `~/.config/rightly/telegram.env`.
- **Khuôn bản tin:** số tin mỗi số, nhịp (hằng ngày hay 2–3 lần/tuần), giờ gửi, kênh. Lưu ý: bot Telegram không nhắn riêng được người chưa bấm `/start`, nên chọn kênh Telegram hoặc nhóm Zalo mà người được mời tự tham gia qua link.
- Danh sách 20–30 chuyên gia (giữ riêng), gửi lời mời và link tham gia kênh trước 11/12.
- **Gửi thử số đầu cho 2–3 người trong team trước 09/12**, sửa khuôn trước khi mời 20+ người và bắt đầu đếm 14 ngày.
- Xem điều khoản và bật `publicDisplay` / `publicIndex` cho từng nguồn (D11).
- Nâng gói Apify (CPO đã nhận).

## 9. Giờ thi công: điều người làm sẽ gặp

| Giờ | Câu hỏi | Trả lời trong plan |
|---|---|---|
| 1 (nền) | Đổi CHECK của `selection_proposal` thế nào mà không mất đề xuất S5a? | §4: tạo bảng mới, chép, đổi tên trong một giao dịch; chụp DB trước migration (A0 §4.10) |
| 2–3 (lõi) | Thẻ dựng từ đề xuất lấy chữ ở đâu? | Mẫu `config/event_types.json` như `feed-build`; LLM không viết chữ (A0 §4.5) |
| 2–3 | Một đề xuất gom nhiều bản ghi thì thành mấy thẻ? | Một đề xuất = một thẻ (`record_ids` là bằng chứng); khoá thẻ `(entity_id, story_id)` của A0 §4.1 chặn trùng |
| 4–5 (nối) | Web ghi `read_event` có tranh khoá ghi với worker không? | Ghi ngắn, `busy_timeout` 3 giây (A0 §3). Trang công khai cache ngắn (vài chục giây) để đợt bot hay lượt truy cập dồn không chặn vòng sự kiện. Người làm B2a phải đo |
| 4–5 | OAuth trên localhost rồi lên tên miền thật | Hai redirect URI trong cùng client Google |
| 6+ (hoàn thiện) | Số liệu mốc 25/12 có đúng không? | B5: test fixture tính §5 so với truy vấn tay |

## 10. Bảng lỗi và cách cứu (rút từ CEO review)

| Đường đi | Có thể hỏng | Cứu | Người dùng thấy |
|---|---|---|---|
| `select` (LLM) | lỗi mạng, JSON hỏng, từ chối | Đã có ở S5a: lô `error` hay cách ly, báo `select_failed`; `--retry-quarantined` | CPO thấy "0 đề xuất" và tin Telegram |
| `publish` | trượt kiểm `feed-check` | `publish_failed` kèm lý do; CPO sửa nhãn rồi duyệt lại | Trang duyệt hiện lý do |
| Đăng nhập Google | `state` sai, mã hết hạn, Google lỗi | Từ chối, ghi log không kèm token, trang "Thử lại" | Nút thử lại, không lộ chi tiết |
| Ghi `read_event` | DB bận | Bỏ qua lượt ghi đó, ghi log đếm số lần bỏ; không làm hỏng trang | Trang vẫn hiện |
| Worker chết hoặc lịch không chạy | tiến trình chết | systemd khởi động lại; người canh nhắn trong ≤ 30 phút | CPO nhận Telegram |
| Litestream ngừng | mạng, khoá R2 | Người canh kiểm độ trễ > 1 giờ thì nhắn | CPO nhận Telegram |
| Thẻ sai đã lên | CPO duyệt nhầm | Gỡ: bia mộ, 410, bỏ khỏi `/b/` và sitemap | "Tin đã được gỡ" |

Không có lỗi nào được nuốt im: mỗi dòng trên hoặc hiện cho người dùng, hoặc nhắn CPO, hoặc có số đếm trong log.

## 11. Nếu kết quả 25/12 là KILL

- Dừng gửi; giữ trang đọc thêm 30 ngày với dòng thông báo, rồi tắt.
- Xoá dữ liệu người đọc (`reader`, `invitee`, hồ sơ, sự kiện, phiếu, phiên) **90 ngày sau ngày dừng**, báo trước qua kênh gửi.
- Cam kết chuyển hướng 301 (D2) chỉ áp dụng khi đi tiếp và có tên miền D7.
- Tên miền làm việc và VPS: CPO quyết giữ hay huỷ.

## 12. Không làm trong B

- Duyệt trên Telegram (E1, CPO bỏ).
- Tự đăng; lớp ý nghĩa S5c; Cơ hội, Hỏi RIGHTLY, Theo dõi; email; PWA; đăng nhập khác Google (đã hoãn, §2).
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
     │  + sidecar llama.cpp    │── publish (pipeline.mjs) khi CPO duyệt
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
8. **Quan sát.** Telegram hằng ngày, "N đề xuất chờ duyệt", người canh, `worker metrics`.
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

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | CLEAR | mode: SELECTIVE_EXPANSION; 4 proposals, 3 accepted, 0 deferred; 11 CPO decisions (D1–D11); 0 critical gaps |
| Outside Review | opencode `console-neo-fci/DeepSeek-V4.1-Flash` (thay Codex, theo CLAUDE.md) | Independent 2nd opinion | 1 | ISSUES FOUND | 13 findings; 13 resolved (3 by CPO decision, 10 plan edits); 0 unresolved |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 0 | — | — |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | — | — |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **OUTSIDE COVERAGE:** opencode (DeepSeek V4.1 Flash, FCI gateway), plan-review phase, completed; 13 findings, all dispositioned. Spec review: 3 rounds, same provider, final 8/10, last edits not re-verified.
- **CROSS-MODEL:** Claude (CEO review) and DeepSeek agree on the scope and timeline risk. DeepSeek alone caught the self-selected KILL denominator, the missing `story` writer and public-indexing legal exposure; Claude caught the per-person measurement gap (G1) and the OAuth domain dependency.
- **VERDICT:** CEO CLEARED. Eng review required (not run); design review next per CPO.

NO UNRESOLVED DECISIONS
