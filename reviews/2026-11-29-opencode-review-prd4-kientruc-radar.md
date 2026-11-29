[0m
> plan · hungerg-free
[0m
[0m✱ [0mGlob "**/PRD.md"[90m 1 match[0m
[0m✱ [0mGlob "**/KIEN-TRUC-RADAR.md"[90m 1 match[0m
[0m✱ [0mGlob "**/archive/08-kien-truc-2.2-gop.md"[90m 1 match[0m
[0m→ [0mRead PRD.md[90m [limit=2000][0m
[0m→ [0mRead KIEN-TRUC-RADAR.md[90m [limit=2000][0m
[0m✱ [0mGrep "^#{1,4} .*5|^## 5\.|^### 5\."[90m in archive/08-kien-truc-2.2-gop.md · 88 matches[0m
[0m→ [0mRead archive/08-kien-truc-2.2-gop.md[90m [offset=430, limit=200][0m
[0m✱ [0mGrep "embedding|centroid|author_handle|CREATE TABLE signal|signal\("[90m in archive/08-kien-truc-2.2-gop.md · 19 matches[0m
## Phát hiện

**P0 — Cổng GĐ1 không thể đo đúng hạn** (`PRD.md` §5.1–5.2, §12; `KIEN-TRUC-RADAR.md` §16.1). GĐ1 chỉ 2–3 tuần nhưng lại yêu cầu giữ chân tuần 4 ≥25%; cohort đầu tiên chưa thể có dữ liệu tuần 4. **Sửa:** tách cổng “sẵn sàng mở GĐ2” — chất lượng feed, kích hoạt, vận hành digest — và cổng tăng trưởng có W4 trước GĐ3; không kéo dài GĐ1.

**P0 — Hợp đồng tính điểm chưa đủ để chạy “Nổi bật”** (`PRD.md` §8; `KIEN-TRUC-RADAR.md` §3.2, §5.1–5.3). `impact`, `vn_relevance`, `event_strength`, `niche_relevance` được nhắc nhưng không có nơi lưu bền vững giữa các job. `traction` chưa định nghĩa cách tổng hợp ba chỉ số hoặc xử lý dữ liệu thiếu; `vn_fit=unknown` bị gán 0,3, trái nguyên tắc “không bịa điểm”. **Sửa:** thêm `score_inputs` có kiểu theo làn hoặc JSON có schema; quy định dữ liệu tối thiểu để được tính điểm, thiếu thì `score=NULL`; không quy đổi `unknown` thành số; chốt công thức percentile và cohort 30 ngày.

**P1 — Truy vấn feed có thể ẩn thẻ và lỗi phân trang** (`KIEN-TRUC-RADAR.md` §7.1; `PRD.md` R-B1, R-B5). `INNER JOIN card` làm thẻ provisional không có card biến mất khỏi cả “Mới nhất”. Gom entity sau `LIMIT/OFFSET` tạo trang ngắn, mất occurrence và lặp entity qua ranh giới trang; `OFFSET` lại bất ổn khi điểm thay đổi vì đọc/watch. **Sửa:** `LEFT JOIN LATERAL`, chỉ áp `score IS NOT NULL` cho “Nổi bật”; dùng `ROW_NUMBER() PARTITION BY entity_id` trước phân trang, kèm keyset cursor và overfetch.

**P1 — Ràng buộc UNIQUE vừa hụt chống trùng, vừa gộp nhầm sự kiện** (`KIEN-TRUC-RADAR.md` §3.2, §5.2, §8.2). `UNIQUE(entity_id,lane,event_day,reason)` không thực thi giới hạn 1 occurrence/7 hay 14 ngày khi worker chạy song song, nhưng lại trộn hai sự kiện thị trường khác của cùng công ty trong ngày. `metric_snapshot` không có khoá; `change_event` và `digest_run` không có khoá idempotency nên retry có thể nhân bản dữ liệu hoặc gửi digest trùng. **Sửa:** dùng `source_event_key/idempotency_key`, kiểm tra rate-limit trong transaction; thêm UNIQUE cho snapshot, change event và `(profile_id,channel,scheduled_for)`.

**P1 — Thiếu liên kết nguồn của occurrence** (`PRD.md` R-A6, R-B6, R-C5, R-I2; `KIEN-TRUC-RADAR.md` §3.2, §7.1). `source_urls text[]` không đủ để lọc theo nguồn, dựng chi tiết tuyển dụng/gọi vốn có cấu trúc, đo tín hiệu/chi phí theo nguồn hay gộp cùng sự kiện giữa nhiều nguồn. **Sửa:** thêm `occurrence_source(occurrence_id,source_id,signal_id,origin,url,external_id)`; bổ sung filter source/audience/“chỉ tín hiệu mạnh” còn thiếu của R-C5.

**P1 — Không đủ dữ liệu cho badge và trigger lực kéo** (`PRD.md` R-A5, R-B3; `KIEN-TRUC-RADAR.md` §3.2–5.3). Schema chỉ có sao/upvote/traffic tuyệt đối; chưa bảo đảm baseline 7 ngày, `trending_rank`, tăng trưởng traffic, và §4 không có adapter lấy traffic. Vì vậy `+520★/7 ngày`, `#8 trending` và trigger tăng ≥50% có thể không tính được. **Sửa:** chuẩn hóa snapshot theo bucket thời gian, lưu rank/baseline/growth và nguồn đo; chọn một nguồn traffic hoặc bỏ chỉ số này khỏi PRD.

**P1 — Nội dung thẻ và route SEO lệch nhau** (`PRD.md` R-B2, R-C3, R-F1; `KIEN-TRUC-RADAR.md` §5.1, §10.1). Bắt buộc `pain_vi` khớp regex “thay vì” cho mọi loại thẻ khiến tin gọi vốn/sự kiện phải bịa “nỗi đau”. Đồng thời `/su-kien/[slug]` không có `slug` tương ứng trong `occurrence`; dùng slug công ty sẽ va chạm canonical giữa nhiều tin. **Sửa:** cho phép `pain_vi=NULL`; sự kiện dùng “hệ quả cụ thể”; thêm slug duy nhất và trang canonical cho từng occurrence.

**P1 — Guest merge có thể lỗi khoá và mất dữ liệu** (`PRD.md` R-G1–G-G3; `KIEN-TRUC-RADAR.md` §3.2, §11). `email/google_sub/zalo_id` không có UNIQUE, dễ tạo tài khoản trùng. Update hàng loạt `watch/reaction` sang user sẽ vi phạm PRIMARY KEY nếu user đã có cùng mục; `ask_thread`, `waitlist`, digest settings và referral không nằm trong danh sách chuyển. **Sửa:** partial UNIQUE indexes cho danh tính; merge trong transaction với `ON CONFLICT DO NOTHING/UPDATE`, chuyển đầy đủ dữ liệu, hợp nhất preferences và xoay cookie sau khi hoàn tất.

**P1 — Con số “N người đang hỏi” không đúng nghĩa** (`PRD.md` §9.2, R-H1; `KIEN-TRUC-RADAR.md` §6.5). `count(distinct author_handle)` vừa gộp nhầm cùng tên giữa nền tảng, vừa đếm nhiều lần một người có nhiều handle; ngoài ra nó đếm cả `complaint`, không chỉ người đang tìm giải pháp/hỏi giá. **Sửa:** dùng khóa tác giả theo nguồn, chỉ ghép danh tính khi có liên kết rõ ràng; lọc `need_type` phù hợp. Nếu chưa giải quyết danh tính, đổi nhãn thành “N tác giả công khai”.

**P1 — Lịch sử chủ đề không đủ để tính tăng trưởng 8 tuần** (`PRD.md` §9; `KIEN-TRUC-RADAR.md` §3.2, §6.2–6.4, §8.1). Không có bảng embedding/centroid; `topic_member` chỉ có thời điểm gán, không có thời điểm kết thúc/version. Khi tách/gộp topic, dữ liệu quá khứ thay đổi nhưng snapshot cũ không được restate; snapshot tuần cũng chưa có khoá duy nhất. Ngoài ra không có quan hệ topic–đối thủ để tính `complaint_spike`. **Sửa:** lưu embedding/model version, lịch sử assignment, snapshot `(topic,week_start)` và quy tắc tính lại; thêm bảng mention topic–competitor kèm bằng chứng.

**P1 — Digest có thể gửi sai nội dung và làm nhiễm referral** (`PRD.md` §4.6, R-D3; `KIEN-TRUC-RADAR.md` §8.2, §10.3). Schema không có trạng thái email/Zalo đã xác nhận; dùng `/r/[code]` cho link digest sẽ cộng `referral.clicks` cho chính người nhận. Việc lấp thêm top occurrence chung để đủ ba mục cũng có thể làm digest không còn chỉ gồm biến động thật. **Sửa:** thêm `email_verified_at/digest_confirmed_at`; dùng route digest riêng với `ref=digest_id`; chỉ lấy item từ change event, ít thì gửi ít.

**P1 — Công thức đo lường có đơn vị không tương thích** (`PRD.md` §5.2, R-I1; `KIEN-TRUC-RADAR.md` §7.2, §10.3, §13). Hệ số chia sẻ lấy “phiên mới / người hoạt động”; tỷ lệ bấm R-H1 lấy số event / số profile nên một người bấm nhiều lần có thể vượt 100%; độ sâu phiên đổi từ “số thẻ mỗi phiên” thành median nhưng không chốt mean/median. `impression` lại chưa có trigger/định nghĩa viewability. **Sửa:** một metric contract gồn đơn vị, cửa sổ, dedupe; dùng unique profile cho tỷ lệ bấm, chốt mean hoặc p75 cho độ sâu, ghi impression cùng ngưỡng hiển thị với `read_1500`.

**P1 — Điểm yếu chiến lược lớn nhất: phễu đang đo độ tò mò, không phải ý định mua Pipeline** (`PRD.md` §2.3, R-H1–R-H3; `KIEN-TRUC-RADAR.md` §12). WAU, watchlist, hypothesis và bấm “Xem người đang hỏi” chủ yếu là hành vi nghiên cứu thị trường. `intent_score` không biết công ty, vai trò, bài toán acquisition hiện tại, mức độ khẩn cấp hay khả năng chi trả; 200 người waitlist có thể không có ai hợp ICP. **Sửa:** bổ sung bộ câu hỏi định tính Pipeline-qualified — công ty/vai trò, vấn đề cần giải quyết, quy mô/timeline — và chấm `ICP fit × pain × urgency`; thử nghiệm với 10–15 design partner trước khi xây GĐ3, đo waitlist → workspace hoạt động → trả phí.

**P2 — Phạm vi GĐ1 quá rộng so với 2–3 tuần** (`PRD.md` §12; `KIEN-TRUC-RADAR.md` §15–16). Hạ tầng một app/worker/DB là hợp lý; chỗ làm chậm là nhiều adapter song song, Hỏi streaming, pre-render OG lưu object storage và dashboard tinh chỉnh. **Sửa:** mỗi làn chỉ một adapter đáng tin, RSS cấu hình chung; OG render theo request/CDN; nếu thiếu thời gian, hoãn Trendshift, các job board phụ và Hỏi sang GĐ2, đồng thời sửa PRD. HDBSCAN cùng nightly split/merge cũng nên hoãn đến khi có dữ liệu đo lỗi.

**P2 — Một số R-xx/hợp đồng API còn thiếu** (`PRD.md` R-D1, R-E4, R-F5; `KIEN-TRUC-RADAR.md` §11, §14). Gợi ý watchlist chưa dùng lịch sử đọc; báo cáo thiếu xuất file và chế độ chụp; `DELETE /api/watch/:id` không khớp vì bảng `watch` không có `id`. **Sửa:** thêm logic gợi ý, export/chụp, và định danh watch bằng `target_kind+target_id` hoặc thêm `id`.

## Ba việc nên sửa trước

1. **Chốt hợp đồng dữ liệu GĐ1:** `score_inputs`, occurrence–source, slug occurrence, metric baseline và các UNIQUE/idempotency trước khi viết thêm adapter/UI.
2. **Sửa các đường chạy trọng yếu:** feed/pagination, guest merge, digest idempotency/attribution và công thức metrics; thêm test retry, race và dữ liệu thiếu.
3. **Chốt lại gate và phễu:** tách W4 khỏi quyết định mở GĐ2, cắt phạm vi GĐ1, và định nghĩa waitlist “đủ ICP + pain + urgency” trước GĐ3.
