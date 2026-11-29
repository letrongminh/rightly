# Outside-voice review — PRD 3.0 + Kiến trúc 2.0

Model: opencode-go/hungerg-free · 29/11/2026 · read-only. Chạy bị timeout ở 900s: 3 agent con hoàn tất, agent thứ 4 và phần tổng hợp cuối **chưa có**. Đây là output thô, chưa được kiểm chứng; xem phần đã kiểm chứng trong hội thoại.


---

## Agent: Audit contradictions and schema (completed)

<task id="ses_ddab57879ffeezqjwpYsSqTfep" state="completed">
<task_result>
Đã audit **read-only**, không chỉnh sửa tệp. Tôi đọc đầy đủ PRD 3.0 và kiến trúc 2.0; hai bản archive chỉ dùng để đối chiếu lịch sử ID.

**Ký hiệu đường dẫn tuyệt đối:**
- **P** = `/Users/minhlt/Downloads/Projects/LeadGenTools/PRD.md`
- **A** = `/Users/minhlt/Downloads/Projects/LeadGenTools/archive/08-kien-truc-2.2-gop.md`
- **R2** = `/Users/minhlt/Downloads/Projects/LeadGenTools/archive/05-prd-v2.md`

**Tổng cộng: 45 phát hiện — 2 critical, 20 high, 19 medium, 4 low.**

## CRITICAL

### 1. `relation` phụ thuộc tenant nhưng lại là nhãn dùng chung
- **Dòng/trích:** `A:109–121` — “NHÃN KHÁCH QUAN (không phụ thuộc tenant)”, `relation = buyer | competitor | vendor_other`; `A:525–530` — pass 1 ghi `relation`, phụ thuộc tenant: “Không”, rồi loại global `relation ∉ {competitor, vendor_other}`; `P:281` — phải phân biệt “founder sản phẩm khác nhưng là khách”.
- **Vì sao:** Một founder có thể là đối thủ của tenant A nhưng khách hàng tiềm năng của tenant B. Lưu `relation` dùng chung sẽ loại nhầm người này cho toàn bộ tenant, làm sai prefilter, score và NBA.
- **Sửa:** Chỉ giữ nhãn khách quan như `is_human`, `is_promo`, `persona` ở `enrichment`. Chuyển `relation_to_offer` sang bảng/phán đoán riêng từng tenant; pass 2 xác định competitor/vendor/buyer theo offer.

### 2. `w_learn` cần `opener_style` trước khi action tồn tại
- **Dòng/trích:** `P:323–324,383,396` — segment gồm “kiểu mở lời”, `w_learn` nằm trong công thức điểm; `A:552–567` — gọi `learnWeight(segment)` khi chấm decision; `A:645,663` — `opener_style` chỉ được sinh khi soạn 2–3 phương án.
- **Vì sao:** Đây là vòng phụ thuộc vòng: không thể tính `w_learn` P0 cho decision khi chưa biết kiểu mở lời; ngược lại, kiểu mở lời lại được chọn sau decision. Công thức P0 không thể chạy đúng như viết.
- **Sửa:** Tách `rank_segment = persona × signal_kind × source × market` để xếp hạng decision, và `learning_segment` đầy đủ để học sau action. Hoặc sinh candidate action trước khi chốt score cuối.

## HIGH

### 3. Hai công thức learning khác nhau
- **Dòng/trích:** `P:323,396` — “`global_prior(segment) × tenant_delta(segment)`”; `A:666–669` — “`p_tenant(seg) / p_baseline(tenant)`”.
- **Vì sao:** Nhân prior với delta và chia posterior cho baseline là hai thuật toán khác nhau, cho trọng số khác nhau dùng cùng dữ liệu.
- **Sửa:** Chọn một công thức chuẩn. Nếu dùng hierarchical posterior, sửa PRD F1/§8.1 và schema thành `posterior + baseline`; nếu giữ phép nhân, lưu riêng `global_prior` và `tenant_delta`. Thêm golden test cho cùng bộ `n/good`.

### 4. `p_baseline` không xử lý tenant chưa có outcome
- **Dòng/trích:** `A:666–673` — “`p_baseline = tỷ lệ phản hồi chung của tenant`”; `P:323` — prior dùng chung nhằm giải cold-start.
- **Vì sao:** Tenant mới có `n_t = 0`, vì vậy `p_baseline(tenant)` bằng 0/0 hoặc chưa tồn tại. Prior chung không giải được bài toán nếu weight vẫn chia cho baseline tenant.
- **Sửa:** Định nghĩa baseline dự phòng từ prior toàn hệ thống hoặc seed Cổng 1, lưu `baseline_value/source/version`, và quy tắc rõ ràng khi denominator = 0.

### 5. Fallback `reply_now` vi phạm taxonomy đóng
- **Dòng/trích:** `P:425` — `reply_now` chỉ khi “câu hỏi chưa ai trả lời, nhánh còn nóng”; `A:624–626` — sau các điều kiện, code vẫn `return "reply_now"`.
- **Vì sao:** Một bình luận đã được trả lời và không nóng vẫn có thể nhận `reply_now`, đồng thời kích hoạt thông báo nóng H1.
- **Sửa:** Fallback phải là `wait` hoặc nhánh review. Định nghĩa `isHot/isCold` và viết bảng truth test cho toàn bộ 9 NBA.

### 6. Decision `review`, `wait`, `skip` vẫn có thể đi tiếp thành action
- **Dòng/trích:** `P:284,432–433` — confidence thấp vào “cần xem xét”, `wait/skip` không phải hành động; `A:595,613–626` — `review` không bị chặn trong `chooseNBA`; `A:785–792` — API vẫn có accept và tạo action.
- **Vì sao:** Người dùng có thể accept/post một quyết định đáng lẽ phải xem xét, chờ hoặc bỏ qua. Điều này phá C5 và các rào chắn an toàn.
- **Sửa:** `accept` chỉ hợp lệ với `verdict = act` và NBA actionable. `review → wait`, `skip` tự ghi lý do; API action trả 409/422 cho wait/skip/review.

### 7. `warm_outreach` bỏ qua ngưỡng `org_score`
- **Dòng/trích:** `P:430` — “`org_score` vượt ngưỡng”; `A:614–615,629–634` — lane trigger chỉ kiểm tra `outreachAllowed`, không kiểm tra score.
- **Vì sao:** PRD không định nghĩa ngưỡng, còn kiến trúc cho phép mọi trigger đủ điều kiện hậu cần. Không thể xác định khi nào một sự kiện đủ mạnh để chủ động tiếp cận.
- **Sửa:** Thêm hằng số được duyệt như `ORG_ACTION_THRESHOLD` vào PRD và code; `outreachAllowed` phải kiểm tra `org_score`, confidence và recency.

### 8. Trần thread áp ở “gợi ý” hay “accept”?
- **Dòng/trích:** `P:300,433` — tối đa N workspace “được gợi ý”, vượt trần thì `skip`; `A:638` — “`thread_claim` được ghi khi tenant accept”.
- **Vì sao:** Trước khi có ai accept, tenant thứ 3 vẫn được gợi ý. Như vậy D8 không ngăn được việc nhiều workspace cùng nhận cùng thread.
- **Sửa:** Đặt reservation/claim ở thời điểm sinh hoặc hiển thị suggestion, có TTL và trạng thái active; hoặc sửa PRD để trần chỉ áp cho accepted claim.

### 9. `reason_code` khi skip bị API nhận nhưng schema không lưu
- **Dòng/trích:** `P:326` — học từ “bỏ qua có lý do”; `A:683` — dùng “`skip + reason_code`”; `A:786` — API nhận `{reason_code}`; `A:125–152` — decision/action không có trường lưu mã này.
- **Vì sao:** F4 không thể hoạt động; `decision.reason` hiện là lý do xếp hạng do code sinh, không phải lý do người dùng skip.
- **Sửa:** Thêm `decision.status`, `skip_reason_code`, `decided_at` hoặc bảng `decision_event`; validate mã lý do bằng enum.

### 10. Thiếu timestamp và sự kiện hàng đợi/phiên
- **Dòng/trích:** `P:161–164` — TTD từ “mở một dòng” đến accept/skip và tỷ lệ “mở mà không quyết trong phiên”; `A:414` — quét lại sau “`accepted_at`”; `A:125–150` — schema không có `opened_at`, `accepted_at`, `skipped_at`, `session_id`.
- **Vì sao:** Không thể tính TTD, mở-không-quyết, acceptance theo impression thật hoặc lên lịch outcome detection sau accept. `notification.opened_at` chỉ là mở thông báo, không phải mở dòng queue.
- **Sửa:** Thêm bảng `decision_event/queue_impression` với `session_id`, `shown_at`, `opened_at`, `decided_at`, `decision_id`; thêm `action.accepted_at`.

### 11. Metric NBA dùng đơn vị NBA, nhưng schema/learning đếm action
- **Dòng/trích:** `P:149–151,163–165` — North Star và hit rate tính theo “NBA”; `A:140–159,293,645` — một NBA sinh 2–3 action; `A:663` — `n = số action đã posted`.
- **Vì sao:** Cùng một NBA có thể tạo nhiều outcome/action. Đếm action sẽ làm sai NBA acceptance, tỷ lệ đã đăng, hit rate và North Star; nhiều action trên cùng thread có thể bị tính thành nhiều cuộc hội thoại.
- **Sửa:** Chốt grain chuẩn: distinct `decision_id` cho NBA, distinct `conversation_key/thread_id` cho cuộc hội thoại. Một NBA chỉ tính một lần dù có nhiều variant.

### 12. API outcome không thể điền `outcome.action_id` bắt buộc
- **Dòng/trích:** `A:154–159` — outcome có `action_id`; `A:795` — API body chỉ `{party_id, stage, deal_value?, reason_code?}`; `P:313` — cho phép ghi tay cả “kênh riêng tư”.
- **Vì sao:** Outcome private có thể không có action tương ứng; API hiện tại không thể tạo bản ghi hợp lệ theo schema, trừ khi ngầm suy đoán action gần nhất.
- **Sửa:** Hoặc bắt buộc `action_id` trong API, hoặc cho phép NULL kèm `attribution_type` và `source_ref`; mọi outcome private phải liên kết một action DM hoặc nguồn attribution rõ ràng.

### 13. Vòng đời outcome tự động/tay không nhất quán
- **Dòng/trích:** `P:223–224` — “Lịch hẹn… → Có cuộc gọi”, chỉ deal/sai người/private cần bấm tay; `P:312–313` — E4 là P1, E5 không liệt kê `Mất`; `A:156,335,918` — schema có `lost/no_response`, kiến trúc bắt buộc `lost` do người dùng ghi.
- **Vì sao:** Trong beta, E4 chưa tự ghi thì “Có cuộc gọi” phải bấm tay, trái luồng người dùng. `Mất` và `Không phản hồi` không có quy trình ghi rõ, khiến pipeline có thể kẹt.
- **Sửa:** Sửa E5/luồng §6 để bao gồm `Mất`, `Không phản hồi`, và `Có cuộc gọi` khi E4 chưa triển khai; hoặc promote E4 lên P0.

### 14. `signal` thiếu `source_id` dù schema khác phụ thuộc vào nó
- **Dòng/trích:** `A:73–91` — signal có `origin/actor_id` nhưng không có `source_id`; `A:197,225` — `source_config` và `cost_event` dùng `source_id`; `A:448–451,663` — purge/đo chất lượng và segment `source`.
- **Vì sao:** Không có khóa khớp trực tiếp giữa signal và `fb_group@apify`, `fb_page@ppca`, `yt@official`. Kill/purge theo nguồn và segment learning phải suy đoán từ platform/origin/actor.
- **Sửa:** Thêm `signal.source_id NOT NULL REFERENCES source_config(source_id)`; dùng cùng khóa cho purge, cost, health và segment.

### 15. D6 yêu cầu bảng đếm slot nhưng schema không có bảng/cấu hình đó
- **Dòng/trích:** `P:298` — slot/cooldown/giới hạn ngày theo platform và workspace; `A:640` — “bảng đếm theo `(tenant, platform, date)`”; `A:43,177–228` — không có bảng hoặc trường tương ứng.
- **Vì sao:** Guardrail P0 không có nơi lưu số lượng, thời điểm mở lại hoặc cấu hình trần; API 429 được mô tả nhưng không thể thực thi bền vững.
- **Sửa:** Thêm `rate_limit_counter/action_slot` và cấu hình `platform_limit`, `workspace_limit`, `cooldown_until`; quy định reset theo múi giờ.

### 16. Đa dự án đã có trong gói và metric nhưng không có trong schema
- **Dòng/trích:** `P:157,516–519` — metric “mỗi dự án”, gói có 1/3/5 dự án; `A:178–188,901` — tenant chỉ có một `offer`, “v1: 1 tenant = 1 offer”.
- **Vì sao:** Không tách được queue, query, outcome, chi phí và mật độ tín hiệu theo dự án. Growth 3 dự án không thể triển khai đúng với schema hiện tại.
- **Sửa:** Thêm `project` và `project_id` vào tenant/query/decision/action/outcome; hoặc chốt `tenant = project` và sửa gói, metric, onboarding tương ứng.

### 17. Mô hình chi phí vượt trần KPI và chưa phân bổ chi phí shared
- **Dòng/trích:** `P:173,534` — `cost/tenant/day ≤ $0,50`; `A:702` — “~$0,15–0,70”; `A:453–457` — shared acquisition dùng “trần tenant còn lại” nhưng job không thuộc một tenant duy nhất.
- **Vì sao:** Kịch bản kiến trúc tự vượt ngưỡng chấp nhận. Đồng thời không rõ tenant nào chịu trần khi một query chung phục vụ nhiều tenant.
- **Sửa:** Mô hình hóa theo gói/volume sao cho trần ≤ 0,50 hoặc đổi KPI; phân bổ estimated shared cost theo `owner_tenants[]` trước khi kiểm tra trần.

### 18. Phụ lục PRD vẫn kết luận Facebook “Chỉ dán tay”
- **Dòng/trích:** `P:649` — Facebook/Threads: “Chỉ dán tay”; nhưng `P:250–252,472–473` — nhóm FB public qua provider và fanpage public qua PPCA/provider; `P:681–684` — PPCA và actor no-login được đề cập là đường hiện tại.
- **Vì sao:** Cùng một PRD vừa cấm vừa cho phép thu thập Facebook tự động, dễ dẫn tới triển khai/source review sai.
- **Sửa:** Cập nhật dòng A.2: tách rõ đăng nhập/cookie bị cấm, PPCA được duyệt là Xanh, provider no-login là Xám có điều kiện; hoặc đánh dấu A.2 là bối cảnh lịch sử không còn hiệu lực.

### 19. Nội dung thô/PII có đường lưu tồn tại ngoài quy tắc 30 ngày
- **Dòng/trích:** `P:274,371` — che PII và xoá văn bản gốc; `A:213` — `capture.raw_payload`; `A:64` — `thread.title`; `A:422–425` — purge chủ yếu đặt `signal.text = NULL`, còn mặc định xoá khi “không có action/outcome”.
- **Vì sao:** Raw payload/title có thể chứa SĐT, email hoặc nội dung nhóm kín và không được mô tả xoá sau 30 ngày. “Không có tương tác” trong PRD cũng rộng hơn “không có action/outcome” trong kiến trúc.
- **Sửa:** Mask trước khi persist raw payload, hoặc chỉ lưu transient/encrypted với TTL ngắn; đưa `thread.title` và capture payload vào purge; định nghĩa “tương tác” thống nhất.

### 20. Khóa ngoại có thể nối dữ liệu shared với dữ liệu riêng tenant
- **Dòng/trích:** `A:57` — mọi đọc phải lọc owner; `A:76,94–107,125–126` — `subject_party_id`, `party.org_party_id`, `decision.party_id` không có ràng buộc cùng scope; `A:617` — dùng `ctx.party.respondedBefore`.
- **Vì sao:** Một signal shared có thể tham chiếu party private, hoặc person shared có `org_party_id` private, làm join lộ dữ liệu tenant khác. `respondedBefore` cũng dễ bị hiểu nhầm là trạng thái global của Party.
- **Sửa:** Bắt buộc signal/thread/party cùng `owner_tenant_id` hoặc tạo bản public projection riêng; derive `responded_before` từ action/outcome của đúng tenant.

### 21. Prior dùng chung vừa là P0 vừa bị đẩy sang Cổng 3; consent vừa chốt vừa mở
- **Dòng/trích:** `P:11,323` — prior chung cần ngay và F1 là P0; `P:534` — prior chung nằm ở Cổng 3; `P:566` — Q10 “opt-in hay opt-out?” còn mở; `A:185,673,905` — schema và kiến trúc đã chốt opt-in.
- **Vì sao:** Không rõ prior có phải điều kiện của beta hay không, và không biết consent mặc định nào được triển khai. Điều này ảnh hưởng cold-start, schema và quyền riêng tư.
- **Sửa:** Đưa prior vào Cổng 2 nếu F1 P0, hoặc hạ F1 và sửa tuyên bố đầu PRD; chốt Q10 thành opt-in/opt-out trước khi triển khai `prior_opt_in`.

### 22. Grounding D7 yếu hơn yêu cầu
- **Dòng/trích:** `P:299` — mọi lời phải trích ít nhất một nội dung thật từ kho; `A:646` — chỉ bắt buộc `expertise_refs` khi phương án “có nhắc sản phẩm/dịch vụ”.
- **Vì sao:** `case_story` hoặc `resource_share` có thể không có tài liệu thật; việc đổi style thành `help_answer` cũng không đảm bảo xoá nội dung quảng cáo khỏi câu trả lời.
- **Sửa:** Bắt buộc refs cho `case_story/resource_share/honest_pitch`; `help_answer` chỉ được dùng khi không có match và phải regenerate/strip mọi nhắc sản phẩm.

## MEDIUM

### 23. Chi phí mỗi cuộc hội thoại thiếu dữ liệu đầu vào
- **Dòng/trích:** `P:167,180` — “(Phí sản phẩm + thời gian quy đổi) / số hội thoại thật”; `A:184,225,799` — chỉ có `channel_benchmarks`, `cost_event.usd` và view ROI.
- **Vì sao:** Schema không có phí gói phân bổ, tỷ lệ quy đổi thời gian hoặc quy tắc attribution, nên metric P0 không tính được đúng công thức.
- **Sửa:** Thêm `subscription_allocation`, `hourly_cost`, `attribution_window`; tách so sánh cost/conversation với CPL và cost/deal với CAC.

### 24. YouTube: PRD dùng provider ở MVP, kiến trúc mặc định API chính thức
- **Dòng/trích:** `P:474` — “Provider ở MVP; API chính thức khi > 100k bình luận/tháng”; `A:253–254,437,475` — `yt@official` nằm trong acquisition Xanh và đường sống độc lập.
- **Vì sao:** Khác nhau về tier, chi phí, retention và adapter cần xây ở beta.
- **Sửa:** Chọn một phương án MVP và đồng bộ `source_config`, sơ đồ, cost model và retention; nếu giữ provider, phải có `yt@apify` grey.

### 25. E7 là P0/“mỗi workspace” nhưng chỉ nằm trong gói Growth
- **Dòng/trích:** `P:177,315` — mỗi workspace phải thấy ROI, E7 P0; `P:517–521` — Solo không có ROI, Growth mới có.
- **Vì sao:** Người dùng Solo/Free không thể đạt kỳ vọng sản phẩm và Cổng 2 dù E7 được gọi là lõi P0.
- **Sửa:** Đưa E7 vào mọi gói beta, hoặc sửa P0/“mỗi workspace” và tiêu chí Cổng 2 cho đúng entitlement.

### 26. Bandit và expected response vốn P1 lại nằm trong luồng mặc định
- **Dòng/trích:** `P:286,325` — C7 và F3 là P1; `A:317,338,645` — luồng end-to-end tính expected và chạy bandit; `A:677` — vẫn ghi “F3, P1”.
- **Vì sao:** Nếu không có feature flag, beta sẽ phụ thuộc tính năng được xếp sau beta; nếu có flag, tài liệu lại không nêu.
- **Sửa:** Đặt flag `learning.bandit`/`decision.expected` tắt ở v1, hoặc promote lên P0 và cập nhật gate.

### 27. Pipeline “tự chảy” nhưng không có bảng chuyển trạng thái
- **Dòng/trích:** `P:226,314` — “Mới → Đã tiếp cận → Đang trao đổi → Cuộc gọi → Deal / Mất”, tự chảy từ outcome; `A:156,162–164,331–335` — outcome enum và pipeline stage không được ánh xạ.
- **Vì sao:** Không rõ `clicked` có tiến pipeline không, `wrong_person/no_response` về đâu, hoặc làm sao tạo trạng thái `Mới` khi chưa có outcome.
- **Sửa:** Thêm state machine outcome→pipeline, trạng thái đầu khi qualified decision được tạo, quy tắc không lùi và trạng thái terminal.

### 28. Dedupe tổ chức dùng mã số thuế nhưng schema không có trường
- **Dòng/trích:** `A:95` — ID tổ chức hash `domain|tax_id|name`; `A:103–104` — không có `tax_id`; `A:493` — dedupe theo domain, mã số thuế hoặc tên chuẩn hoá.
- **Vì sao:** Cùng một tổ chức có thể tạo nhiều Party, làm sai chuỗi trigger và vòng trần `warm_outreach` 30 ngày.
- **Sửa:** Thêm `tax_id`, `normalized_name`, external IDs và unique constraint theo scope; định nghĩa thứ tự ưu tiên dedupe.

### 29. Backfill 30 ngày không được bảo đảm khi reuse corpus
- **Dòng/trích:** `P:195,335` — phải lấy bù 30 ngày và phiên đầu có ≥10 dòng; `A:350` — “Truy vấn đã có thì dùng ngay corpus sẵn có”.
- **Vì sao:** Corpus cũ có thể không phủ đủ 30 ngày hoặc đã bị purge; tenant mới vẫn có thể nhận hàng đợi rỗng.
- **Sửa:** Lưu coverage window theo query/source; chỉ reuse nếu phủ đủ 30 ngày, ngược lại backfill các khoảng thiếu.

### 30. SLA xoá dữ liệu 72 giờ không có request lifecycle
- **Dòng/trích:** `P:372` — xử lý ≤72 giờ; `A:227,426,816` — chỉ có `tombstone`, thao tác xoá và endpoint, không có request/status/deadline.
- **Vì sao:** Không theo dõi được yêu cầu nào sắp quá hạn hoặc chứng minh đã hoàn tất đúng SLA.
- **Sửa:** Thêm `deletion_request(id, subject_hash, received_at, due_at, status, completed_at)` liên kết tombstone và cảnh báo quá hạn.

### 31. Party bị loại vĩnh viễn sau một lần tiếp cận
- **Dòng/trích:** `P:441` — cùng tổ chức không quá một lần/30 ngày; `A:655` — Party có action posted “thì không vào hàng đợi nữa”, trừ DM.
- **Vì sao:** Sau 30 ngày, tổ chức có trigger mới vẫn bị chặn vĩnh viễn nếu chưa từng phản hồi, trái logic cửa sổ 30 ngày.
- **Sửa:** Giới hạn suppression theo thời gian/NBA; cho phép tái vào queue khi có trigger mới sau khi hết cửa sổ 30 ngày.

### 32. Quy tắc “me too” giảm intent chưa được kiến trúc thực hiện
- **Dòng/trích:** `P:390` — “Me too nhận intent của cha trừ 1”; `A:552–567` — công thức điểm không có bước kế thừa intent; pass 2 chỉ gán `intent`.
- **Vì sao:** Các comment me-too có thể được chấm như câu hỏi gốc, làm sai score và `reply_to_parent`.
- **Sửa:** Thêm bước code xác định me-too, copy `parent.intent - 1` trước scoring và test các nhánh cha–con.

### 33. Metric báo cáo/ban thiếu sự kiện tương ứng
- **Dòng/trích:** `P:169,546` — tỷ lệ mod xoá/ban/spam report và tắt workspace vượt ngưỡng; `A:132,151,156–159,598–603` — không có outcome/incident cho reported/banned.
- **Vì sao:** `survival_status` có thể theo dõi xoá, nhưng không đủ để tính ban/spam report hay tắt workspace theo cửa sổ và mẫu tối thiểu.
- **Sửa:** Thêm `safety_incident` hoặc outcome stages `reported/banned/mod_deleted`; định nghĩa workspace disable threshold/window/min sample.

### 34. Grey dependency và overlap đổi đơn vị so với PRD
- **Dòng/trích:** `P:170–171` — grey dependency tính “tín hiệu trong hàng đợi”, overlap tính “tín hiệu được gợi ý”; `A:470,768` — grey dependency tính `decision hiển thị`, overlap tính `party`.
- **Vì sao:** Một Party có nhiều signal và một signal có nhiều decision; hai metric có thể cho tỷ lệ khác nhau dù cùng dữ liệu, ảnh hưởng ngưỡng 60% và quyết định mở nguồn.
- **Sửa:** Chốt một đơn vị duy nhất, ví dụ distinct decision hiển thị cho grey và distinct thread/party suggestion cho overlap; ghi rõ time window và dedupe key.

### 35. “Tín hiệu đạt chuẩn” không có định nghĩa
- **Dòng/trích:** `P:157,531` — mật độ tín hiệu và Cổng 0 đều yêu cầu “tín hiệu đạt chuẩn”; `A:125–138` — có score/verdict nhưng không nói ngưỡng nào làm tín hiệu đạt chuẩn.
- **Vì sao:** Cổng 0 và KPI beta có thể được tính theo tiêu chí khác nhau.
- **Sửa:** Định nghĩa predicate SQL, ví dụ score > 0 và verdict act, kèm lane/project/week; dùng cùng predicate trong dashboard và gate.

### 36. `rules_risk = high` không đồng nghĩa “cấm quảng cáo”
- **Dòng/trích:** `P:395` — `w_rules ×0,85` khi “cộng đồng cấm tự quảng cáo”; `A:558,619` — áp cho mọi `rules_risk === "high"`.
- **Vì sao:** Cộng đồng nhạy cảm nhưng không cấm quảng cáo vẫn bị giảm điểm và ép `reply_help_only`.
- **Sửa:** Tách `rules_risk` khỏi `advertising_prohibited`; chỉ áp 0,85/help-only cho cờ cấm quảng cáo.

### 37. Công thức `w_stack` lệch một sự kiện
- **Dòng/trích:** `P:411` — “+15% mỗi sự kiện”; `A:566` — `1 + 0.15 × (eventsIn60d - 1)`.
- **Vì sao:** Nếu `eventsIn60d` gồm sự kiện hiện tại, kiến trúc không cộng 15% cho sự kiện đầu tiên, trái PRD.
- **Sửa:** Hoặc bỏ `-1`, hoặc sửa PRD thành “mỗi sự kiện bổ sung ngoài sự kiện đang xét”; thêm ví dụ 1/2/4 sự kiện.

### 38. Enum tier và phạm vi Đỏ/capture không thống nhất
- **Dòng/trích:** `P:258` — `green/grey/red-capture`; `P:579` — ngoài phạm vi “bất cứ thứ gì thuộc tầng Đỏ”; `P:465,481` — nội dung Đỏ vẫn được chụp; `A:25,66,505` — dùng `green|grey|capture`.
- **Vì sao:** Có thể ghi ba giá trị tier khác nhau cho cùng dữ liệu, hoặc hiểu nhầm rằng capture từ nhóm kín bị cấm.
- **Sửa:** Chuẩn hoá `green|grey|capture`; nói rõ capture là nội dung nguồn Đỏ do người dùng chủ động đưa vào, không phải adapter Đỏ.

### 39. Kiến trúc tự đặt ngưỡng nhưng PRD không chốt
- **Dòng/trích:** `A:595,605,624–625` — confidence `<0,5`, expected `n ≥20`, `isHot/isCold`; `P:284–286,425,432,546` — không có các ngưỡng này, kể cả ngưỡng tắt workspace.
- **Vì sao:** Cùng một decision có thể được review/expected/reply_now khác nhau giữa PRD và implementation; các ngưỡng ảnh hưởng an toàn không được duyệt.
- **Sửa:** Thêm bảng ngưỡng chuẩn vào PRD: confidence, expected sample, hot/cold, safety disable; code chỉ tham chiếu hằng số đã version hoá.

### 40. Phương án dự phòng Cổng 0 phụ thuộc extension P1 chưa được pháp lý duyệt
- **Dòng/trích:** `P:256` — A12 là P1, “chờ ý kiến luật sư”; `P:531,550` — nếu A6 trượt thì “dồn vào chụp 1 chạm + extension”; `P:534` — extension chỉ làm nếu luật sư đồng ý.
- **Vì sao:** Kế hoạch dự phòng ngay tại Cổng 0 phụ thuộc tính năng chưa được phép và xếp sau beta.
- **Sửa:** Fallback Cổng 0 chỉ dùng A11a/A11c P0; extension là phương án có điều kiện sau ý kiến pháp lý, hoặc promote A12 kèm legal gate rõ ràng.

### 41. “Sửa rồi chấp nhận” không có bước/API sửa draft
- **Dòng/trích:** `P:209,212` — “Sửa rồi chấp nhận”, sau đó mới xem phương án lời; `A:324–325,785–792` — accept decision trước, rồi tạo action; API không có PATCH draft.
- **Vì sao:** Không thể sửa nội dung trước khi accept vì draft chưa tồn tại; `regenerate` không phải thao tác sửa của người dùng.
- **Sửa:** Sinh preview trước accept, hoặc thêm `PATCH /v1/actions/:id` và bước “sửa variant → accept action”; lưu `edited_by_user` và `accepted_at`.

## LOW

### 42. Số actor dự phòng chưa thống nhất
- **Dòng/trích:** `P:260,492` — “≥ 2 actor dự phòng”; `A:200,468` — `actors[] ≥ 2`, gồm primary và fallback.
- **Vì sao:** PRD có thể được hiểu là 1 primary + 2 fallback, còn kiến trúc chỉ yêu cầu 1 primary + 1 fallback.
- **Sửa:** Ghi rõ “ít nhất 2 actor tổng cộng” hoặc đổi schema/test thành ít nhất 3 actor.

### 43. Ánh xạ G1–G4 → J4 làm mất `round history`
- **Dòng/trích:** `P:362,720` — J4 gộp Validator nhưng chỉ còn sổ cái, truy vấn phản chứng, khoảng trống hai phía; `R2:250` — G4 cũ là “Lịch sử qua các vòng (round history)”.
- **Vì sao:** Một yêu cầu Validator bị biến mất khỏi ID hiện hành dù bảng ánh xạ tuyên bố G1–G4 đều chuyển sang J4.
- **Sửa:** Thêm round history vào J4 hoặc tách J4a–J4d và cập nhật ánh xạ.

### 44. Change log liệt kê thiếu ID mới
- **Dòng/trích:** `P:611` — chỉ ghi “D7, D8, K4–K5”; `P:709,724` — thực tế có thêm D9, D11 và K4–K7.
- **Vì sao:** Người đọc §16 sẽ bỏ sót warm outreach, bộ mẫu lời, dashboard nguồn và nguyên tắc không dùng login khi đối chiếu thay đổi.
- **Sửa:** Đổi thành D7–D9, D11, K4–K7 hoặc tách các dòng change log theo nhóm.

### 45. `pipeline.owner` vi phạm E9
- **Dòng/trích:** `P:317` — mọi trường CRM phải do engine tự điền hoặc NBA cần đến; `A:163` — pipeline có `owner` nhưng không nêu nguồn hoặc mục đích NBA.
- **Vì sao:** Đây là trường thủ công không được auto-fill và không phục vụ NBA nào trong taxonomy hiện tại.
- **Sửa:** Bỏ `owner` khỏi v1, hoặc bổ sung NBA assignment và nguồn dữ liệu tự động; kiểm tra lại toàn bộ schema pipeline theo E9.
</task_result>
</task>

---

## Agent: Audit math and learning (completed)

<task id="ses_ddab5749cffera95JzPmgxUND4" state="completed">
<task_result>
Đã đọc toàn bộ **PRD.md (724 dòng)** và **archive/08-kien-truc-2.2-gop.md (941 dòng)**. Không chỉnh sửa file hoặc chạy thao tác ghi dữ liệu.

- **PRD** = `/Users/minhlt/Downloads/Projects/LeadGenTools/PRD.md`
- **KT** = `/Users/minhlt/Downloads/Projects/LeadGenTools/archive/08-kien-truc-2.2-gop.md`

**Mức độ:**  
- **Critical:** công thức/schema không thể triển khai đúng hoặc làm sai số P0.  
- **High:** lỗi logic/đo lường có thể thay đổi xếp hạng, hàng đợi hoặc kết luận hiệu quả.  
- **Medium:** thiếu định nghĩa, không nhất quán hoặc dễ tạo sai lệch nhưng còn có thể sửa cục bộ.

---

## 1. Critical — Bảng chi phí N=1/N=2 sai arithmetik và mâu thuẫn với trần chi phí

**Dòng/trích:**
- `KT:689` — “Giả định: corpus dùng chung nhận **5.000 node mới/ngày**; N tenant cùng segment.”
- `KT:693` — “5.000 node × ~$0,25–1,00/1.000 … **$1,25–5,00 tổng**, chia N”
- `KT:702-704`:
  > “Chi phí/tenant/ngày | ~$0,10–0,55 | **~$0,15–0,70**”  
  > “Doanh thu Solo/ngày | $99 → ~$3,3 | **$79 → ~$2,6**”  
  > “Tỷ lệ chi phí biến đổi | 3–17% | **6–27%**”
- `PRD:173` — “Cost/tenant/day … ≤ $0,50”
- `PRD:517` — Solo **$79/tháng**.

**Phân tích/math:**

Phép tính giá grey ở `KT:693` là đúng:

\[
5{,}000/1{,}000 \times \$0{,}25\text{–}\$1{,}00=\$1{,}25\text{–}\$5{,}00
\]

Nhưng kết luận theo tenant thì không thể đúng:

- **N=1:** riêng chi phí grey đã là **$1,25–5,00/ngày**, cao hơn toàn bộ khoảng “$0,10–0,55”.
- **N=2:** chi phí grey phân bổ là **$0,625–2,50/ngày**, đã vượt phần lớn khoảng “$0,15–0,70”, chưa cộng LLM, RAG, capture và own-channel.
- Với cùng phạm vi công việc, chi phí dùng chung giảm khi N tăng; chi phí riêng mỗi tenant không đổi. Vì vậy **N=2 không thể đắt hơn N=1** trừ khi cố ý thêm nguồn/RAG, nhưng tài liệu không đưa lượng hay đơn giá tương ứng.
- Bảng dùng tháng 30 ngày:
  \[
  79/30=\$2{,}633/ngày
  \]
  Tỷ lệ đúng cho N=1 là:
  \[
  0{,}10/2{,}633=3{,}80\%,\quad 0{,}55/2{,}633=20{,}89\%
  \]
  Tỷ lệ đúng cho N=2 là:
  \[
  0{,}15/2{,}633=5{,}70\%,\quad 0{,}70/2{,}633=26{,}58\%
  \]
  Khoảng **3–17%** của N=1 thực chất tính theo giá cũ **$99/30 = $3,30**:
  \[
  0{,}10/3{,}30=3{,}03\%,\quad 0{,}55/3{,}30=16{,}67\%
  \]
- Trần $0,50 cũng bị vượt: `$0,55 = 110%` trần và `$0,70 = 140%` trần.

**Vì sao:** Mô hình giá và quyết định giữ Solo $79 đang dựa trên một bảng chi phí không thể tái tạo. Đây là lỗi chặn trực tiếp việc đánh giá biên lợi nhuận.

**Sửa cụ thể:** Dựng lại theo công thức:

\[
C_t=\frac{C_{\text{shared}}}{N}+C_{\text{private},t}+C_{\text{fixed},t}
\]

Tách rõ N=1/N=2 dùng cùng phạm vi chi phí; đưa đơn giá LLM/token, RAG, provider, recheck và chi phí cố định. Chốt quy ước tháng 30 ngày hoặc 365 ngày và tính lại toàn bộ tỷ lệ. Nếu trần là $0,50 thì chi phí grey dành cho mỗi tenant phải là:

\[
C_{\text{grey},t}\le 0{,}50-C_{\text{private},t}-C_{\text{fixed},t}
\]

---

## 2. Critical — `good/n` có thể vượt 1 và tạo Beta không hợp lệ

**Dòng/trích:**
- `KT:154-159` — bảng `outcome` cho phép nhiều dòng `stage` cho cùng `action_id`.
- `KT:663`:
  > “`good` = số outcome ∈ {responded, call, deal}, `n` = số action đã `posted`.”
- `KT:679`:
  > “Thompson sampling trên `Beta(good + 1, n − good + 1)`”

**Phân tích/math:**

Không có ràng buộc duy nhất `(action_id, stage)` hoặc “một outcome hiện tại/action”. Một action có thể ghi `responded`, `call`, `deal`:

\[
n=1,\quad good=3
\]

Khi đó:

\[
p_{\text{tenant}}=\frac{3+\alpha p_g}{1+\alpha}
\]

có thể lớn hơn 1 nếu prior cao, còn bandit tạo:

\[
Beta(4,-1)
\]

là phân phối không hợp lệ. Ngay cả khi chưa vượt 1, tỷ lệ `good/n` vẫn bị đếm trùng cùng một thành công.

**Vì sao:** Toàn bộ posterior, trọng số xếp hạng và bandit có thể bị làm lệch hoặc crash.

**Sửa cụ thể:** Đếm theo **action duy nhất**, không theo outcome:

\[
n=\operatorname{countDistinct}(action\_id)\text{ đã posted và đã đủ cửa sổ quan sát}
\]

\[
good=\operatorname{countDistinct}(action\_id)\text{ có ít nhất một outcome đạt điều kiện trong cửa sổ}
\]

Hoặc dùng stage cao nhất trên mỗi action. Bắt buộc `0 ≤ good ≤ n`; thêm unique constraint/idempotency key cho outcome.

---

## 3. Critical — Segment học phụ thuộc `opener_style`, nhưng điểm được tính trước khi có opener

**Dòng/trích:**
- `PRD:324` — “Segment = `persona × loại tín hiệu × nguồn × kiểu mở lời × market`”
- `KT:170` — `segment_key -- persona|signal_kind|source|opener_style|market`
- `KT:553-567` — cả `score` và `orgScore` đều gọi `learnWeight(segment)`.
- `KT:140-152` — `opener_style` chỉ nằm trên `action`, được tạo sau `decision`.
- `KT:605` — `expected` cũng lấy `posterior(segment)` ngay trên `decision`.

**Phân tích/math:**

Chuỗi phụ thuộc hiện tại là:

\[
decision.score \rightarrow learnWeight(segment)
\rightarrow segment.opener\_style
\rightarrow action.opener\_style
\]

Nhưng `action` được tạo **sau** `decision`. Trước khi soạn lời, hệ thống không biết sẽ dùng `help_answer`, `case_story` hay `honest_pitch`. Vì vậy `learnWeight(segment)` không có đầu vào hợp lệ tại thời điểm xếp hạng. Điều tương tự xảy ra với `confidence.segmentEvidence` và `expected`.

Ngoài ra, `signal` không có `source_id` ổn định (`KT:73-91` chỉ có `platform`, `source_tier`, `origin`, `actor_id`), nên thành phần `source` trong segment cũng không thể tái tạo nhất quán khi đổi actor.

**Vì sao:** Đây là vòng lặp phụ thuộc, không phải chỉ là thiếu chi tiết. Không thể triển khai đúng cả scoring lẫn expected response.

**Sửa cụ thể:** Tách hai segment:

1. **Ranking segment:** `persona | signal_kind | source_id | market`, không chứa opener.
2. **Post-action learning segment:** thêm `opener_style`.

Thêm `source_id` ổn định vào `signal`/`action` và snapshot `segment_key` trên action. Nếu muốn học theo opener ngay từ đầu, phải tính expected cho từng phương án sau khi draft, không dùng làm `w_learn` trước đó.

---

## 4. Critical — Không thể đo acceptance, TTD, mở-không-quyết, grey dependency hay overlap với schema hiện tại

**Dòng/trích:**
- `PRD:161-164`:
  > “TTD trong phiên … mở một dòng → lúc chấp nhận/bỏ qua”  
  > “% dòng đã mở nhưng không có quyết định trong phiên”  
  > “Số NBA được chấp nhận / số NBA được gợi ý”
- `PRD:170-171` — grey dependency và overlap dựa trên tín hiệu “trong hàng đợi”/“được gợi ý”.
- `KT:470`:
  > “`grey_dependency = |decision hiển thị| … / |decision hiển thị|`”
- `KT:768`:
  > “`overlap_rate(segment) = |party được gợi ý cho ≥ 2 tenant| / |party được gợi ý|`”
- `KT:125-151`, `KT:217-225` — schema không có sự kiện served/opened/accepted/skipped, rank hiển thị hoặc session.

**Phân tích/math:**

- `decision.computed_at` là thời điểm hệ thống tính, không phải thời gian NBA được gợi ý hoặc hiển thị.
- `action.status` cho biết trạng thái hiện tại nhưng không có `accepted_at`, `skipped_at` hay lịch sử chuyển trạng thái.
- `notification.opened_at` chỉ áp dụng cho notification, không phải mở dòng trong queue.
- Không có `session_id`, `opened_at`, `rank`, `lane`, `score_version` tại thời điểm hiển thị.
- Vì vậy không thể tính:
  \[
  acceptance=\frac{\#accepted}{\#suggested}
  \]
  khi không biết `#suggested`; không thể tính median TTD khi thiếu hai mốc thời gian.
- PRD đo **signal**, KT đổi sang **decision** hoặc **party**. Một party có thể gộp nhiều signal, nên ba tỷ lệ này không cùng đơn vị.
- Queue là view động (`KT:654`), nếu không snapshot rank thì “Top-10” không thể tái lập.

**Vì sao:** Các chỉ số này là điều kiện qua Cổng 2 và là North Star của sản phẩm; hiện chưa thể đo được.

**Sửa cụ thể:** Thêm bảng sự kiện append-only:

```text
decision_event(
  id, tenant_id, decision_id, event_type,
  occurred_at, session_id, rank, lane,
  score, score_version, source_id
)
```

với `event_type ∈ {served, opened, accepted, edited_accepted, skipped, expired}`. Chốt một đơn vị duy nhất cho grey dependency và overlap; snapshot segment/rank/source tại thời điểm served. Định nghĩa denominator là “decision duy nhất được gợi ý” hay “mỗi lần hiển thị”.

---

## 5. Critical — API ghi outcome không bắt buộc liên kết action, làm hỏng attribution và learning

**Dòng/trích:**
- `KT:154-159` — `outcome` có `action_id`, `party_id`.
- `KT:795`:
  > “POST /v1/outcomes body: `{party_id, stage, deal_value?, reason_code?}`”
- `KT:663` — learning cần ghép outcome với action posted.

**Phân tích/math:**

Request không yêu cầu `action_id`. Nếu server tự suy ra “action gần nhất của party”, tài liệu không nói quy tắc nào. Một party có thể có nhiều action, nhiều NBA và nhiều kênh. Khi đó:

\[
outcome \xrightarrow{?} action \xrightarrow{?} opener\_style/source/segment
\]

là phép nối không xác định. Một deal có thể bị gán cho action khác với action tạo ra deal, làm sai tỷ lệ opener, hit rate và ROI.

**Vì sao:** Đây là mắt xích giữa hành động và kết quả. Nếu attribution không xác định, mọi phép học và báo cáo ROI đều có thể sai.

**Sửa cụ thể:** Bắt buộc `action_id` hoặc một `attribution_id` đã xác thực. Thêm:

- unique/idempotency key để trùng webhook không tạo outcome trùng;
- `occurred_at` riêng với `recorded_at`;
- quy tắc chọn primary action khi có nhiều touch;
- nếu hỗ trợ multi-touch, lưu bảng attribution riêng thay vì gán ngầm.

---

## 6. Critical — “ROI theo kênh” chưa có công thức và so sánh các đơn vị khác nhau

**Dòng/trích:**
- `PRD:167`:
  > “Chi phí mỗi cuộc hội thoại = (Phí sản phẩm + thời gian quy đổi) / số hội thoại thật”
- `PRD:180`:
  > “Chi phí mỗi cuộc hội thoại … vs CAC/CPL các kênh khác”
- `PRD:315` — E7 gọi là “Báo cáo ROI theo kênh”.
- `PRD:316` — giá trị deal là P1.
- `KT:184` — `channel_benchmarks jsonb`.
- `KT:225` — `cost_event` có `tenant_id NULL`.

**Phân tích/math:**

Ba đại lượng không cùng đơn vị:

- Chi phí/hội thoại: `USD / conversation`
- CPL: `USD / lead`
- CAC: `USD / customer`

Không thể kết luận kênh này tốt hơn chỉ vì `cost/conversation < CPL`, trừ khi đã biết tỷ lệ hội thoại trở thành lead. Tương tự, ROI thật cần doanh thu hoặc lợi nhuận:

\[
ROI=\frac{\text{attributed gross profit}-\text{fully loaded cost}}
{\text{fully loaded cost}}
\]

Schema hiện tại thiếu:

- chi phí subscription phân bổ, labor, LLM/data trong cùng một cost ledger;
- quy tắc phân bổ `cost_event.tenant_id = NULL`;
- benchmark có channel, period, currency, spend, leads, customers;
- cửa sổ attribution và định nghĩa qualified conversation/lead;
- currency, gross margin, closed_won timestamp;
- xử lý mẫu số 0.

**Vì sao:** E7 là P0 nhưng hiện chỉ có thể so sánh hai con số không tương đương; không thể gọi đó là ROI.

**Sửa cụ thể:** Tách thành hai cấp:

1. **Cost efficiency P0:**
   \[
   CPConv=\frac{\text{subscription alloc + data + LLM + labor}}
   {\#\text{qualified conversations}}
   \]
2. **ROI khi có dữ liệu deal:**
   \[
   ROI=\frac{\text{gross profit attributed}-\text{fully loaded cost}}
   {\text{fully loaded cost}}
   \]

Thêm bảng `channel_benchmark` và `cost_allocation` có schema cụ thể. Nếu chưa có deal/margin thì đổi tên báo cáo thành “chi phí hiệu quả”, không gọi ROI.

---

## 7. Critical — Công thức Bayesian đếm trùng tenant, có thể chia cho 0 và trộn hai đại lượng khác nhau

**Dòng/trích:**
- `PRD:323` — “`global_prior(segment) × tenant_delta(segment)`”
- `KT:666-668`:
  > “`p_global = (good_g + 1)/(n_g + 2)` — mọi tenant opt-in”  
  > “`p_tenant = (good_t + α · p_global)/(n_t + α)`”  
  > “`weight = clamp(p_tenant/p_baseline(tenant), 0.30, 1.60)`”
- `KT:672` — baseline là “tỷ lệ phản hồi chung của tenant”.
- `KT:605` — `expected.response_rate = posterior(segment)`.

**Phân tích/math:**

Ba vấn đề:

1. **Double counting:** `p_global` chứa dữ liệu của chính tenant, rồi `p_tenant` lại cộng dữ liệu tenant đó lần nữa. Ví dụ global `n_g=100, good_g=10`, trong đó tenant có `n_t=10, good_t=10`:
   \[
   p_g=11/102=0{,}1078
   \]
   \[
   p_t=(10+10\times0{,}1078)/20=0{,}5539
   \]
   Nếu loại tenant khỏi global:
   \[
   p_{g,-t}=1/92=0{,}0109
   \]
   \[
   p_t=(10+10\times0{,}0109)/20=0{,}5054
   \]
2. **Division by zero:** tenant mới có `p_baseline=0`. Nếu `p_tenant=0` nữa thì `0/0`; nếu dương thì tỷ lệ vô hạn trước khi clamp.
3. **Sai estimand:** `good` gồm `responded/call/deal`, tức là xác suất “thành công ở bất kỳ stage”; nhưng baseline và `response_rate` là tỷ lệ phản hồi. Một action có deal nhưng không có outcome responded vẫn tính good nhưng không tính response.
4. PRD nói nhân `global_prior × tenant_delta` nhưng không định nghĩa `tenant_delta`; KT lại dùng tỷ lệ với baseline. Hai công thức không tương đương.

**Vì sao:** Trọng số học có thể bị sai ngay từ đầu và không có ý nghĩa xác suất như UI mô tả.

**Sửa cụ thể:** Chốt một công thức canonical. Dùng leave-one-tenant-out:

\[
p_{g,-t}=\frac{good_{g,-t}+1}{n_{g,-t}+2}
\]

\[
p_t=\frac{good_t+\alpha p_{g,-t}}{n_t+\alpha}
\]

Làm trơn baseline và định nghĩa fallback khi chưa có mẫu. Tách `response_rate` khỏi `good_rate`; `expected.n` chỉ tính mẫu thật, không tính pseudo-count của prior.

---

## 8. High — Thompson sampling không thể bảo đảm trần khám phá 20%

**Dòng/trích:**
- `PRD:325` — “bandit, có trần khám phá 20%”
- `KT:679`:
  > “Thompson sampling … Trần khám phá 20%: tối đa 20% số lần hiển thị được dành cho phương án không phải tốt nhất theo trung mean.”

**Phân tích/math:**

Thompson sampling thuần không có bảo đảm hard cap. Với hai arm chưa có dữ liệu, xác suất chọn arm không phải “best theo mean” có thể xấp xỉ 50%, vượt 20%. Nếu ép cap sau khi lấy mẫu, phân phối lựa chọn bị biến dổi và không còn Thompson sampling chuẩn.

Ngoài ra `n` ở `KT:663` là số action **posted**, còn trần khám phá lại tính trên số lần **hiển thị**. Hai denominator không thể dùng thay nhau.

**Vì sao:** Thuật toán không thể vừa là Thompson sampling thuần vừa đáp ứng đúng cam kết 20%; metric exploration cũng không đo được.

**Sửa cụ thể:** Chọn một trong hai:

- epsilon-greedy 20% có hard cap;
- Thompson sampling có exploration budget và thuật toán constrained rõ ràng.

Log `assignment_id`, `displayed_at`, `selected_action_id`, `posted_action_id`, `reward_at`. Khởi tạo Beta từ global prior thay vì mặc định `Beta(1,1)` nếu muốn tận dụng prior.

---

## 9. High — Công thức loại toàn bộ bài gốc nếu không phải kênh của tenant

**Dòng/trích:**
- `PRD:386`:
  > “Điểm = 0 nếu là bot, spam, vendor, đối thủ, hoặc không liên quan.”
- `KT:570`:
  > “`score = 0` khi … `(is_op && !thread.is_own_channel)`.”

**Phân tích/math:**

Một người mua đăng bài trong group công khai:

- `is_human=true`
- `relation=buyer`
- `intent=3`
- `is_op=true`
- không phải kênh tenant

Theo KT:

\[
score=0
\]

dù không thuộc bất kỳ điều kiện loại nào trong PRD. Điều này đặc biệt nghiêm trọng với nguồn dạng bài đăng hoặc forum thread, nơi người hỏi thường là OP.

**Vì sao:** Recall bị giảm hệ thống và mất đúng loại tín hiệu có ý định mua rõ ràng.

**Sửa cụ thể:** Bỏ điều kiện `is_op && !is_own_channel`. Chỉ loại tác giả nếu thực sự là `competitor`, `vendor_other`, `is_promo`, hoặc chính người bán/tenant. Nếu có lý do kinh doanh để không tiếp cận chủ bài, phải là một guardrail riêng, có lý do và được đo recall.

---

## 10. High — Hệ số `w_stack` lệch một sự kiện giữa PRD và code mô tả

**Dòng/trích:**
- `PRD:411`:
  > “Nhiều sự kiện trên cùng tổ chức trong 60 ngày: +15% mỗi sự kiện, tối đa ×1,45.”
- `KT:566`:
  > “`Math.min(1.45, 1 + 0.15 * (eventsIn60d - 1))`”

**Phân tích/math:**

Gọi \(E\) là tổng số sự kiện trong 60 ngày, gồm sự kiện đang xét:

- PRD đọc tự nhiên:
  \[
  \min(1{,}45,1+0{,}15E)
  \]
- KT:
  \[
  \min(1{,}45,1+0{,}15(E-1))
  \]

Ví dụ:

- \(E=1\): PRD có thể cho **1,15**, KT cho **1,00**.
- \(E=2\): PRD **1,30**, KT **1,15**.

Ngoài ra chưa định nghĩa “sự kiện” là gì khi cùng một job/tender xuất hiện ở nhiều nguồn; nếu đếm theo signal thì dữ liệu trùng có thể làm tăng điểm giả.

**Vì sao:** Điểm tổ chức thay đổi tùy cách hiểu công thức và mức độ dedupe, không còn deterministic.

**Sửa cụ thể:** Chốt \(E_{\text{other}}\) = số sự kiện khác, phân biệt duy nhất trong 60 ngày:

\[
w_{\text{stack}}=\min(1{,}45,1+0{,}15E_{\text{other}})
\]

Thêm khóa dedupe sự kiện như tender ID, job posting URL/ID, company registration ID. Sửa cả PRD và KT cùng định nghĩa.

---

## 11. High — NBA không có ngưỡng điểm và fallback có thể gán `reply_now` sai taxonomy

**Dòng/trích:**
- `PRD:430`:
  > “`warm_outreach` … `org_score` vượt ngưỡng”
- `KT:595` — `verdictFromScore(score)` không được định nghĩa.
- `KT:611-627`:
  > trigger: `return outreachAllowed(ctx) ? "warm_outreach" : "wait"`  
  > cuối hàm: `if (isCold(ctx)) return "wait"; return "reply_now";`

**Phân tích/math:**

Không có ngưỡng `org_score` nào được nêu. Nếu `fit>0`, `trigger_strength≥1`, recency còn hiệu lực thì score dương; chỉ cần quota cho phép là thành `warm_outreach`, bất kể độ phù hợp thấp.

Với conversation, một nhánh đã có câu trả lời, không còn unanswered nhưng chưa bị xếp loại “cold”, sẽ rơi vào fallback `reply_now`. Điều này trái `PRD:425` (“câu hỏi chưa ai trả lời, nhánh còn nóng”) và `PRD:432` (`wait` khi đã có câu trả lời tốt/chưa đủ tín hiệu).

**Vì sao:** Có thể đẩy outreach yếu hoặc tiếp tục reply khi không còn lý do, ảnh hưởng hit rate và an toàn kênh.

**Sửa cụ thể:** Định nghĩa bảng ngưỡng cho từng lane, `verdictFromScore`, `isHot`, `isCold`. Thêm điều kiện `org_score ≥ threshold_trigger` vào `chooseNBA`. Fallback cuối hàm nên là `wait`, không phải `reply_now`.

---

## 12. High — Tỷ lệ hai lane và hạn dùng chưa đủ để triển khai hàng đợi deterministic

**Dòng/trích:**
- `PRD:413` — tỷ lệ mặc định 7 hội thoại : 3 sự kiện.
- `KT:572`:
  > “Hàng đợi lấy top theo từng làn theo `tenant.lane_ratio` … Làn nào thiếu thì nhường chỗ.”
- `KT:653-655`:
  > “`decision.expires_at`: 72 giờ với nhánh nóng, 7 ngày với nhánh ấm, 30 ngày với làn sự kiện.”  
  > “Queue là view tính lại mỗi lần đọc.”

**Phân tích/math:**

Với giới hạn 5 dòng của gói Free:

\[
5\times\frac7{10}=3{,}5,\quad 5\times\frac3{10}=1{,}5
\]

Không có quy tắc rounding. Có thể ra 3/2 hoặc 4/1. `lane_ratio` là jsonb tùy ý, chưa quy định tổng phải dương, normalize hay xử lý lane = 0.

Ngoài ra:

- Chưa nói `wait`/`skip` có được lấp vào hàng đợi hay không.
- “Nóng/ấm” không được định nghĩa, trong khi heat còn có mức 30/90 ngày.
- Score được lưu trong `decision`, nhưng queue “tính lại” không nói rõ có tính lại score khi nhánh có reply mới hay chỉ lọc decision cũ.
- `expires_at` cố định có thể hết hạn khi nhánh vừa nóng lại, hoặc giữ một decision với score đã cũ.

**Vì sao:** Hai lần đọc có thể trả hàng đợi khác nhau mà không giải thích được; metric acceptance/TTD cũng không ổn định.

**Sửa cụ thể:** Định nghĩa thuật toán phân bổ nguyên, ví dụ largest remainder; chuẩn hóa lane ratio; chỉ đưa `verdict ∈ {act, review}` và NBA khả thi vào pool. Quy định thứ tự refill. Tính lại score khi có signal/reply mới hoặc version hóa decision và cập nhật `expires_at` theo trạng thái mới.

---

## 13. High — Thread cap và outreach quota có thể bị vượt do race và reservation muộn

**Dòng/trích:**
- `KT:219-221` — `thread_claim`, `outreach_ledger`.
- `KT:638-640`:
  > “`thread_claim` được ghi khi tenant accept.”  
  > “`outreach_ledger` được ghi khi action … chuyển sang `posted`.”  
  > “Vượt trần thì API accept trả 429.”
- `KT:618` — kiểm tra `threadClaims(ctx.thread) >= ctx.cap` khi chọn NBA.

**Phân tích/math:**

Thread đang có 1 claim, cap=2. Tenant A và B cùng đọc `threadClaims=1`, cùng nhận NBA. Cả hai accept đồng thời; nếu không có transaction khóa và unique constraint, có thể tạo claim thứ 3:

\[
1+1+1=3>2
\]

Với outreach, 5 action được accept nhưng chưa posted thì ledger chưa có bản ghi. Tenant vẫn có thể accept thêm. Khi cả 6 action posted trong cùng ngày:

\[
\#posted=6>\text{quota }5
\]

**Vì sao:** Các rào chắn chống spam/overlap không thực sự enforce dù UI đã kiểm tra.

**Sửa cụ thể:** Dùng transaction + row/advisory lock cho thread và `(tenant, date)`; unique `(thread_id, tenant_id)`. Thêm reservation ở thời điểm accept cho outreach/slot, với trạng thái `reserved/posted/released/expired`. Đếm cả reservation đang hiệu lực khi kiểm tra quota.

---

## 14. High — “Họ phản hồi” chưa xác định đúng người, cửa sổ thời gian và mẫu đã chín

**Dòng/trích:**
- `PRD:151`:
  > “Cuộc hội thoại thật … người đó trả lời công khai, nhắn lại, đặt lịch…”
- `PRD:165` — hit rate = có hội thoại thật / NBA đã đăng.
- `KT:332`:
  > “recheck thấy có trả lời dưới câu đó → outcome: responded”
- `KT:156-159` — outcome chỉ có `recorded_at`.
- `KT:663` — `n` là toàn bộ action posted.

**Phân analyse/math:**

“Có trả lời dưới câu” có thể là bot, vendor khác hoặc chủ cộng đồng, không nhất thiết là lead. Ngoài ra chưa có attribution window: action posted 1 giờ trước và 30 ngày trước đều cùng nằm trong denominator, dù chưa có thời gian tương đương để phản hồi.

`recorded_at` là thời gian hệ thống phát hiện/ghi, không phải `occurred_at`. Vì vậy không thể tính response latency hay đánh giá theo cohort posted.

Với `warm_outreach` qua form/email/hotline, cơ chế recheck thread ở `KT:332` không áp dụng được.

**Vì sao:** Hit rate có thể bị thổi cao bởi reply không liên quan và bị đánh giá sai theo thời gian.

**Sửa cụ thể:** Định nghĩa `qualifying_response` = đúng `party_id` phản hồi trong \(W\) ngày sau posted. Thêm `occurred_at`, `response_at`, `matured_at`, external event ID. Chỉ tính hit rate trên cohort đã đủ \(W\) ngày; tự chốt `no_response` sau \(W\). Với outreach ngoài thread, dùng webhook/inbound hoặc ghi tay có bằng chứng.

---

## 15. High — Confidence, risk và metric an toàn chưa có hàm tính/dữ liệu đo

**Dòng/trích:**
- `KT:588-595`:
  > “`confidence = clamp(labelAgreement * dataCompleteness * segmentEvidence, 0, 1)`”  
  > “`verdict = confidence < 0.5 ? review : verdictFromScore(score)`”
- `KT:600-603`:
  > “`mod_delete` … lịch sử survival_status”  
  > “`community_sensitivity` … tỷ lệ bị báo cáo/xoá … 30 ngày”
- `PRD:169`:
  > “Số sự cố bị mod xoá, ban, báo cáo spam / số lượt đã đăng”

**Phân tích/math:**

Ba thành phần confidence không có mapping số, range hay cách calibration. Tích của chúng chỉ được gọi “xác suất” nếu đã hiệu chỉnh; nếu không thì chỉ là heuristic 0–1.

`labelAgreement` giữa pass 1 và pass 2 cũng chưa rõ so giữa những nhãn nào, vì pass 1 có persona/relation còn pass 2 có relevance/intent. Self-consistency hai lần chỉ chạy cho “candidate top”, nhưng candidate top lại cần score/confidence.

Schema có `survival_status` nhưng không có bảng sự kiện report/ban/mod-delete với actor, thời điểm, community và action. Vì vậy không thể tính đúng cả `community_sensitivity` lẫn tỷ lệ bị báo cáo/ban.

**Vì sao:** Người dùng thấy “độ tin cậy” và “rủi ro” nhưng các số này không reproducible; metric an toàn P0 cũng không đo được.

**Sửa cụ thể:** Định nghĩa từng hàm thành bảng quy tắc deterministic; hiệu chỉnh confidence trên bộ mẫu. Thêm `moderation_event(action_id, community_id, type, occurred_at, source)` và công thức tỷ lệ rõ ràng. Tách `risk.overlap` là số **được gợi ý**, không phải số claim đã accept.

---

## 16. High — Recall, Top-10 precision và cổng hit rate chưa có thiết kế đánh giá tái lập được

**Dòng/trích:**
- `PRD:158-159`:
  > “Recall … % tín hiệu trong bộ mẫu biết trước đáp ứng…”  
  > “Top-10 precision … người dùng đánh giá ‘đáng hành động’.”
- `PRD:532`:
  > “Gửi tay 30 câu trả lời + 10 warm_outreach … hit rate ≥15% / ≥8%.”
- `KT:543` — có bộ mẫu 300 tín hiệu/100 câu trả lời nhưng không có lược đồ evaluation.

**Phân tích/math:**

Recall cần biết cả population lấy mẫu, đơn vị signal/party, ground truth và các tín hiệu bị prefilter loại. Top-10 cần snapshot thứ tự tại thời điểm hiển thị; queue động hiện tại không lưu rank.

Ở Cổng 1:

- 30 reply: 4/30 = **13,3%** trượt; 5/30 = **16,7%** đạt.
- 10 outreach: 0/10 trượt; 1/10 = **10%** đạt.

Một outcome duy nhất có thể lật kết quả cổng. Đây là quyết định quá nhạy với nhiễu và chưa có khoảng tin cậy.

**Vì sao:** Không thể phân biệt cải thiện thật với may mắn hoặc thay đổi cách chấm tay.

**Sửa cụ thể:** Thêm `evaluation_set`, `ground_truth_label`, `annotation_version`, `rank_snapshot`. Chốt sampling frame và đơn vị đo. Với cổng nhỏ, dùng Wilson interval hoặc yêu cầu thêm mẫu thay vì so sánh một điểm số trần.

---

## 17. Medium — `partyScore` không thể tính xác định từ schema

**Dòng/trích:**
- `PRD:398`:
  > “Điểm của một người = điểm bình luận cao nhất × (1 + 0,15 × số bình luận liên quan khác, tối đa 3).”
- `KT:561`:
  > “`partyScore = max(score) * (1 + 0.15 * Math.min(3, relatedCount - 1))`”

**Phân tích/math:**

`relatedCount` không có định nghĩa: cùng thread, cùng topic, cùng khoảng thời gian, cùng persona hay chỉ cùng party? Schema không có trường related/relationship giữa các signal.

Ngoài ra comment chiến thắng thuộc segment A, các comment khác thuộc segment B; boost 1,45 có thể đến từ những comment không liên quan hoặc thậm chí score 0.

**Vì sao:** Điểm party có thể thay đổi tùy cách đếm và khuếch đại tín hiệu nhiễu.

**Sửa cụ thể:** Định nghĩa quan hệ “liên quan” bằng điều kiện đo được; lưu danh sách signal liên quan và `winning_signal_id`. Chỉ boost từ comment có `relevance=true`; snapshot segment của comment chiến thắng.

---

## 18. Medium — Học từ skip/wrong_person chưa có nơi lưu và công thức cập nhật

**Dòng/trích:**
- `KT:681-683`:
  > “`skip + reason_code` và `wrong_person` cập nhật … `skip_rate` … dùng để hạ prefilter/score.”
- `KT:786`:
  > “POST /v1/decisions/:id/skip body: `{reason_code}`”
- `KT:125-138` — `decision` không có `reason_code`, `skipped_at` hoặc trạng thái skip.

**Phân tích/math:**

Không rõ `skip_rate` là:

\[
\frac{\#skip}{\#suggested},\quad
\frac{\#skip}{\#served},\quad
\frac{\#skip}{\#eligible}
\]

và “hạ score/prefilter” không có hàm, bước nhỏ hay giới hạn. Request skip cũng không nói ghi vào bảng nào.

**Vì sao:** F4 không thể triển khai hoặc đánh giá; dữ liệu âm có thể bị mất.

**Sửa cụ thể:** Lưu `decision_event(type=skipped, reason_code, occurred_at)`. Định nghĩa denominator và công thức cập nhật có version, ví dụ multiplicative penalty dựa trên posterior của skip rate với smoothing.

---

## 19. Medium — Công thức ước tính chi phí trước khi chạy thiếu đơn giá và không bao quát toàn bộ chi phí

**Dòng/trích:**
- `KT:378` — `costPerResult?: number` là tùy chọn.
- `KT:453-457`:
  > “ước tính = số seed × costPerResult × hệ số bung cây”
- `KT:691-698` — chỉ có số call, không có USD/call hoặc token/call; capture/own-channel ghi “Thấp”.

**Phân tích/math:**

Không thể suy ra chi phí/tenant/ngày khi thiếu:

- đơn giá LLM input/output token;
- số token trung bình/call;
- hệ số bung cây và cách ước lượng;
- phí tối thiểu mỗi run, retry, recheck;
- chi phí embedding/RAG, notification, hosting;
- đơn giá capture/own-channel.

`cost_event` có thể ghi USD nhưng tài liệu chỉ yêu cầu rõ cho actor; chưa quy định bắt buộc ghi token/cost cho LLM.

**Vì sao:** Không thể kiểm tra trước hoặc đối soát sau với bảng chi phí N=1/N=2.

**Sửa cụ thể:** Thêm rate card có version và cost model theo từng adapter/LLM. Bắt buộc `cost_event` ghi units, unit price, quantity, model/prompt version; phân biệt estimated và actual cost.

---

## 20. Medium — Giá VND của Solo không nhất quán với hai gói còn lại

**Dòng/trích:**
- `PRD:514-519`:
  > Solo: `$79` — `1.490.000đ`  
  > Growth: `$199` — `3.990.000đ`  
  > Team: `$399` — `7.990.000đ`

**Phân tích/math:**

Tỷ giá ngầm:

- Solo:
  \[
  1{,}490{,}000/79\approx18{,}861\ VND/USD
  \]
- Growth:
  \[
  3{,}990{,}000/199\approx20{,}050\ VND/USD
  \]
- Team:
  \[
  7{,}990{,}000/399\approx20{,}025\ VND/USD
  \]

Nếu dùng tỷ giá chung khoảng 20.025:

\[
79\times20{,}025=1{,}581{,}975đ
\]

Solo thấp hơn khoảng **91.975đ** so với quy đổi chung. Có thể đây là chiết khấu cố ý, nhưng tài liệu không ghi.

**Vì sao:** Doanh thu/ngày và tỷ lệ chi phí sẽ sai nếu dùng bảng giá VND làm nguồn tính.

**Sửa cụ thể:** Ghi rõ tỷ giá và ngày áp dụng, hoặc ghi Solo là “chiết khấu X% so với quy đổi USD”. Dùng cùng một nguồn doanh thu cho mọi tính toán margin.

---

## Kết luận

Các phép nhân cơ bản của scoring như `w_cluster ≤ 1,50`, `partyScore ≤ 1,45` và giá grey `$1,25–5,00` nhìn chung nhất quán. Tuy nhiên, **vòng học chưa thể triển khai đúng** do segment vòng lặp, `good/n` không duy nhất, prior double counting và bandit không bảo đảm exploration cap. Đồng thời, **hầu hết metric P0 chưa có event/schema để đo**, còn **ROI và bảng chi phí đang sai đơn vị hoặc sai arithmetic**. Những điểm 1–7 nên được xử lý trước khi dùng các con số này làm cổng phát hành hoặc cam kết kinh doanh.
</task_result>
</task>

---

## Agent: Audit P0 support and risks (completed)

<task id="ses_ddab57449ffeHVyeiumHhyjdJT" state="completed">
<task_result>
# Audit READ-ONLY — PRD 3.0 và kiến trúc sản phẩm 2.0

**Tài liệu đã đọc toàn văn:**

- `/Users/minhlt/Downloads/Projects/LeadGenTools/PRD.md` — 724 dòng.
- `/Users/minhlt/Downloads/Projects/LeadGenTools/archive/08-kien-truc-2.2-gop.md` — 941 dòng.

Dưới đây, `PRD` và `KT` là viết tắt của hai đường dẫn trên. Audit chỉ đánh giá **thiết kế trên tài liệu**, không khẳng định code đã triển khai hay chưa.

## Kết luận nhanh

- Có **60 dòng yêu cầu chứa P0** trong bảng §7.
- Tách theo đúng các mục con được ghi ưu tiên riêng, có **62 yêu cầu P0 nguyên tử**.
- Trong đó **A6 là P0 có điều kiện**: vẫn tính theo PRD hiện tại, nhưng Cổng 0 có thể loại bỏ. Nếu loại A6, còn **61 P0 không điều kiện**.
- Theo ánh xạ kiến trúc:
  - **15/62** có thiết kế tương đối đủ để triển khai và kiểm thử.
  - **30/62** chỉ được hỗ trợ một phần.
  - **10/62** chưa có thiết kế/schema/luồng đủ khả thi.
  - **7/62** có khung kiến trúc nhưng bị chặn bởi giả định nguồn/danh tính chưa kiểm chứng.
- Ba rủi ro chặn go-live lớn nhất là:
  1. **Mâu thuẫn chính sách Facebook và cơ sở pháp lý xử lý dữ liệu cá nhân VN.**
  2. **Vòng outcome tự động và ROI chưa có thiết kế thực thi khả thi.**
  3. **Scope P0 và thứ tự phát hành mâu thuẫn, quá lớn cho một small team.**

---

# 1. Đếm P0 chính xác

## 1.1. Quy tắc đếm

Nguồn chuẩn là bảng yêu cầu §7, không đếm các lần nhắc lại ở tóm tắt, lịch sử thay đổi hoặc Phụ lục B.

- `PRD:238` — “**P0 = bắt buộc cho beta**”.
- `PRD:239` — “**Mỗi yêu cầu P0 phải có tiêu chí nghiệm thu**”.
- Các dòng `PRD:31–32`, `PRD:183`, `PRD:609`, `PRD:705`, `PRD:708`, `PRD:721` là tóm tắt/đổi chiều ưu tiên, không phải yêu cầu mới.

## 1.2. Kết quả theo nhóm

| Nhóm | Số dòng có P0 | Số P0 nguyên tử |
|---|---:|---:|
| A — Signal | 14 | 16 |
| B — Đối tượng | 5 | 5 |
| C — Decision | 7 | 7 |
| D — Action | 11 | 11 |
| E — Outcome/CRM | 7 | 7 |
| F — Learning | 2 | 2 |
| G — Onboarding | 4 | 4 |
| H — Thông báo/mobile | 3 | 3 |
| I — Tích hợp | 0 | 0 |
| J — GTM/Validator | 0 | 0 |
| K — Nền tảng/tuân thủ | 7 | 7 |
| **Tổng** | **60** | **62** |

## 1.3. Cách xử lý dòng tách và P0 điều kiện

| Dòng | Cách đếm |
|---|---|
| `PRD:253` — A9 | **1 P0**: YouTube. TikTok là P1 nên không cộng thêm. |
| `PRD:254` — A10 | **2 P0**: tuyển dụng và gói thầu. Doanh nghiệp mới/gọi vốn là P1. |
| `PRD:255` — A11 | **2 P0**: `(a)` forward bot và `(c)` dán tay. `(b)` PWA share là P1. |
| `PRD:250` — A6 | **Tính 1 P0 điều kiện** vì tài liệu hiện vẫn ghi P0; `PRD:531` cho phép bỏ A6 nếu Cổng 0 trượt. |
| `PRD:252` — A8 | Vẫn **1 P0 không điều kiện**: PPCA là phương án ưu tiên, provider là phương án thay thế. |
| A3, A16, H1, H3 | Không tách tiếp theo từng nền tảng/kênh vì PRD không đặt ưu tiên riêng cho từng phần. Nếu tách Zalo/Telegram hoặc bốn nguồn trong A3, số đếm sẽ phụ thuộc quy ước không được tài liệu định nghĩa. |

**Kết quả:** 60 dòng; **62 P0 nguyên tử; 61 nếu loại P0 điều kiện A6**.

---

# 2. Phát hiện xếp hạng theo mức nghiêm trọng

## 1. CRITICAL — Chính sách Facebook tự mâu thuẫn; rủi ro pháp lý nguồn xám và dữ liệu cá nhân VN bị đánh giá quá muộn

**Bằng chứng:**

- `PRD:250` — A6 là P0: “**Nhóm Facebook công khai qua provider, không đăng nhập**”.
- `PRD:464` — Xám cho phép nội dung công khai thu thập qua provider.
- Nhưng `PRD:649` lại kết luận Facebook/Threads: “**Chỉ dán tay**”.
- `PRD:497` — “**Pháp lý trước Cổng 2**”.
- `PRD:531–533` — Cổng 0 bắt đầu tư vấn luật, Cổng 1 chạy dữ liệu, mãi đến Cổng 2 mới yêu cầu “ý kiến pháp lý đã có”.
- `KT:15–17` — dữ liệu công khai và nhãn khách quan được chia sẻ, thu thập/gán nhãn một lần.
- `KT:267–268` — nội dung sau regex PII mask được đưa vào LLM.
- `KT:675` — prior dùng chung chỉ giữ số đếm và ẩn danh, nhưng điều này chưa chứng minh dữ liệu nguồn được xử lý hợp pháp.

**Vì sao:**

- “Công khai” và “không đăng nhập” **không tự động tạo ra căn cứ xử lý hợp pháp** cho việc lập hồ sơ nhu cầu mua hàng phục vụ bán hàng.
- Tài liệu chưa có đánh giá riêng cho: mục đích/căn cứ xử lý, nghĩa vụ thông báo, quyền chủ thể, đánh giá tác động, dữ liệu chuyển ra nước ngoài, vai trò controller/processor, DPA với provider/LLM.
- PPCA cũng chưa chắc cấp quyền cho mục đích lead-generation; `PRD:681` chỉ trích mục đích “phân tích/hiển thị bài và tương tác”.
- Mâu thuẫn `PRD:250` với `PRD:649` cho phép đội kỹ thuật chọn cách diễn giải rủi ro hơn mà không có quyết định pháp lý rõ ràng.

**Fix cụ thể:**

1. Thống nhất một chính sách nguồn duy nhất; sửa `PRD:649` hoặc hạ A6 khỏi P0.
2. Đặt **legal go/no-go trước khi ingestion xám vào môi trường production**, không phải trước Cổng 2.
3. Thêm source legal register: nguồn, căn cứ truy cập, điều khoản, mục đích được phép, DPA, thời hạn lưu, người phê duyệt.
4. Hoàn thành DPIA/data map cho public corpus, LLM, provider, prior và deletion.
5. Nếu chưa có ý kiến luật sư, chạy capture-only/own-channel; không chia sẻ raw personal data giữa tenant.

---

## 2. CRITICAL — Outcome tự động, North Star và ROI chưa có thiết kế đủ khả thi

**Bằng chứng:**

- `PRD:151` — North Star dựa trên “cuộc hội thoại thật”.
- `PRD:166` — mục tiêu “**Tỷ lệ ghi tự động ≥ 70%**”.
- `PRD:183` — “**báo cáo ROI theo kênh (E7) là P0**”.
- `PRD:309–310` — E1/E2 bắt buộc tự phát hiện đăng và phản hồi.
- `KT:390` — “Nguồn không hỗ trợ thì UI hiện nút bấm tay thay thế”.
- `KT:899` vẫn để ngỏ: “**Phát hiện ‘posted’ bằng author match có tin cậy với FB grey...?**”.
- `KT:150` — `external_comment_id` là tùy chọn.
- `KT:331–335` chỉ mô tả luồng recheck, không có thuật toán khớp tác giả/bình luận.
- `KT:799` chỉ có endpoint `/views/roi`; `KT:184` có `channel_benchmarks`; `KT:225` có `cost_event`, nhưng không có công thức ROI.

**Vì sao:**

- Với bài đăng thủ công, hệ thống có thể không biết URL/comment ID cha để phát hiện phản hồi.
- Handle Facebook xám có thể không ổn định; text matching dễ false positive.
- Chưa có bảng external comment, quan hệ cha–con ngoài hệ thống, confidence cho match hoặc bước xác nhận của người dùng.
- E7 chưa định nghĩa cách tính phí sản phẩm phân bổ, thời gian người dùng, kỳ benchmark, tiền tệ, attribution window hay cách so sánh “chi phí/hội thoại” với CAC/CPL.
- Không có outcome đáng tin thì prior, pipeline, ROI và week-4 retention đều không có nền tảng.

**Fix cụ thể:**

1. Thêm `outcome_event`, `external_object`, `external_comment` với unique constraint và provenance.
2. Tạo source coverage matrix: nguồn nào tự phát hiện được `posted/responded`, độ chính xác, fallback.
3. Match ph
</task_result>
</task>

---

## Agent: Continue P0 audit (running)

(không có output)