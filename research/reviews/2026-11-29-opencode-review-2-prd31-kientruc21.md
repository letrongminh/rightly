
> plan · hungerg-free

→ Read PRD.md
→ Read archive/08-kien-truc-2.2-gop.md
Tôi sẽ đọc trực tiếp hai tài liệu và đối chiếu từng dòng fix log, không chỉnh sửa tệp hay tạo tác vụ con.
→ Read reviews/2026-11-29-opencode-prd3-kientruc2.md
→ Read PRD.md [offset=570, limit=700]
→ Read archive/08-kien-truc-2.2-gop.md [offset=780, limit=700]
→ Read reviews/2026-11-29-opencode-prd3-kientruc2.md [offset=740, limit=500]
P = `PRD.md`; KT = `archive/08-kien-truc-2.2-gop.md`.

## A. Kiểm chứng fix log

### PRD §16.1

| # | Kết luận | Bằng chứng |
|---|---|---|
| 1 | **FIXED** | C2; KT §6.1: `relation_to_offer` thuộc pass 2, theo từng dự án. |
| 2 | **FIXED** | F2, §8.1; KT §8.1: segment xếp hạng không chứa `opener_style`. |
| 3 | **FIXED** | F1; KT §8.1–8.2: đếm action duy nhất, leave-one-out, baseline làm trơn. |
| 4 | **PARTIAL** | §5.1, K8; KT §2.2/§12 có event log, nhưng chưa chốt session và mẫu số `served`. |
| 5 | **FIXED** | Phụ lục A.2 đã thay kết luận “Chỉ dán tay” bằng Xanh/Xám có điều kiện. |
| 6 | **PARTIAL** | K9, §10.3#7 chặn Xám cho khách thật; Cổng 0 vẫn thu thập trước go/no-go pháp lý. |
| 7 | **FIXED** | §8.3, §9.1; KT §7.4: ngưỡng outreach 4,0, fallback `wait`. |
| 8 | **FIXED** | §8.1; KT §7.1 không loại chủ bài `is_op`. |
| 9 | **FIXED** | §6 bước 7, C5; KT §7.4/§12 chặn accept `review` chưa xác nhận. |
| 10 | **PARTIAL** | D8/D9 đã đổi; KT §7.4 lại huỷ reservation outreach sau 48h, trái D9. |
| 11 | **PARTIAL** | §5.3/E7 đổi tên và entitlement; KT §2.2/§9 thiếu dữ liệu chi phí và lợi nhuận. |
| 12 | **FIXED** | A9, §10.2; KT §5.6: YouTube dùng API chính thức. |
| 13 | **FIXED** | F1, §12 Cổng 2, Q10; KT §8.2: opt-in, seed Cổng 1. |
| 14 | **FIXED** | D7; KT §7.5 bắt buộc `expertise_refs` cho ba kiểu mở lời. |
| 15 | **FIXED** | §8.1–8.2; KT §7.1 dùng `E_khác` và cờ `ads_prohibited` riêng. |
| 16 | **PARTIAL** | K4/K5; KT §5.5 purge cục bộ, nhưng chưa lan tới LLM/provider/backup; YouTube vẫn giữ quote. |
| 17 | **PARTIAL** | §5.2 đổi trần beta; KT §9.3 đúng số học nhưng N nhỏ vẫn vượt $1. |
| 18 | **PARTIAL** | §7.L có hai đợt; “57” là số dòng ID, còn đếm nguyên tử A10/A11 là 58. |

### KT §17.1

| # | Kết luận | Bằng chứng |
|---|---|---|
| 1 | **FIXED** | §6.1/§2.2: bỏ `relation` khỏi enrichment, đưa vào decision. |
| 2 | **FIXED** | §2.2/§8.1: tách `rank_segment_key` và `learn_segment_key`. |
| 3 | **FIXED** | §8.1–8.2: `0≤good≤n`, LOOC, `p_ref`; `UNIQUE(action_id,stage)`. |
| 4 | **PARTIAL** | §2.2/§5.7/§11.1 có event và đơn vị thread/decision; acceptance/session chưa đủ. |
| 5 | **FIXED** | §2.2/§7.7/§12: `action_id NOT NULL`, tạo action `dm/offline`, quy tắc attribution. |
| 6 | **FIXED** | §7.4: mặc định `wait`, outreach `score≥4`, accept không hợp lệ trả 422. |
| 7 | **FIXED** | §7.1 chỉ loại tác giả là tenant, competitor hoặc vendor. |
| 8 | **PARTIAL** | §7.4 có lock/unique/reserved; D6 chưa có giá trị trần, quota 30 ngày chưa chống race xuyên ngày. |
| 9 | **PARTIAL** | §2.2 thêm field, nhưng `source_config` không biểu diễn own/capture; enum skip thiếu `thread_cap`. |
| 10 | **FIXED** | §5.5 purge title/capture; §2.1 có trigger kiểm tra cùng phạm vi tenant. |
| 11 | **PARTIAL** | §7.7 có ma trận/thuật toán; `responded` chỉ yêu cầu tác giả khác người bán, chưa đúng lead. |
| 12 | **FIXED** | §8.3 tách nhánh 80/20 và ghi assignment; trần áp cho vị trí hiển thị. |
| 13 | **FIXED** | §6.2, §7.1, §5.1, §7.6 đã xử lý bốn nhóm được nêu. |
| 14 | **PARTIAL** | §9.3 tính đúng theo N, nhưng trần $1 không đảm bảo ở N=1/5 và thiếu chi phí vận hành. |

## B. Vấn đề mới hoặc còn lại

1. **CRITICAL — P §12 Cổng 0, §10.3#7, Phụ lục A.5; KT §5.10.** Cổng 0 vẫn ingestion dữ liệu cá nhân công khai trước phê duyệt pháp lý; “công khai/không đăng nhập” và người dùng forward không tự tạo căn cứ xử lý. Capture nhóm kín thiếu bằng chứng quyền chia sẻ. **Sửa:** yêu cầu phê duyệt pháp lý trước mọi ingestion, kể cả spike; sổ nguồn phải ghi mục đích, ToS, DPA, chuyển dữ liệu xuyên biên giới và quyền capture; PPCA phải xác nhận đích danh mục đích lead-generation.

2. **HIGH — KT §7.7, §8.1; P §5.1.** Action chín sớm khi thành công nhưng thất bại phải đợi 14 ngày làm `good/n` thiên lệch tăng theo thời gian. Outcome thủ công cũng có thể ghi `call/deal` không có `responded`, hoặc `responded` sau `no_response`. **Sửa:** tính theo cohort đủ 14 ngày hoặc mô hình survival; siết cửa sổ outcome và chuyển trạng thái terminal; đổi tên `expected` nếu đo cả deal.

3. **HIGH — KT §7.7; P §5.1–5.2.** `responded` chấp nhận bất kỳ node nào do người khác viết dưới bài, kể cả mod, bot hoặc vendor. Điều này thổi bay North Star, pipeline và learning. **Sửa:** yêu cầu đúng `party_id` mục tiêu hoặc inbound được xác minh, loại bot/promo, lưu bằng chứng và ngưỡng precision tối thiểu theo nguồn.

4. **HIGH — KT §9.3.** Bảng chi phí **không sai cộng/chia hoặc phần trăm**, nhưng N=1/5 vẫn vượt trần beta $1; giả định giới hạn còn 1.500 node/ngày vẫn tốn $1,50 riêng chi phí grey ở giá cao. **Sửa:** bổ sung recheck, retry, embedding, notification, hosting; đặt ngân sách thực thi theo N và giá provider, không chỉ công bố trần.

5. **HIGH — P §5.1, §11; KT §15#6.** PRD bán 1–5 dự án/workspace và KT có `project_id`, nhưng KT vẫn ghi “v1: 1 tenant = 1 offer”. **Sửa:** chốt đa dự án cho mọi gói trả phí; thu hẹp Q5 thành quyền người dùng/phân quyền agency.

6. **HIGH — P C5/C6; KT §7.3–7.4, §2.2.** `labelAgreement`, `dataCompleteness`, `segmentEvidence` và các thành phần `risk` không có mapping số, calibration hay nguồn bằng chứng. Cơ chế khoá `warm_outreach`/thông báo theo workspace cũng không có schema. **Sửa:** định nghĩa hàm deterministic, bộ hiệu chuẩn và provenance; thêm bảng feature suspension với lý do, thời hạn và quyền mở lại.

7. **HIGH — P A7/A14/K7; KT §2.2, §5.2, §5.8.** Mọi signal bắt buộc `source_id`, nhưng `source_config.tier` chỉ có `green|grey`, không có `capture`, không có `owner_tenant_id`; bảng kết nối/token own-channel cũng không được định nghĩa. **Sửa:** thêm `tenant_channel/connection` và source config theo phạm vi tenant; chuẩn hoá tier `green|grey|capture`.

8. **HIGH — P E7, §5.3; KT §2.2, §9, §12.** E7 chưa tính được: thiếu subscription allocation, thời gian xử lý thực tế, gross margin, thời điểm chốt deal và quy tắc attribution. `cost_event` thiếu run/allocation, quantity và unit price. **Sửa:** tạo cost ledger và công thức CPConv; tách cost/conversation khỏi CPL/CAC; chỉ tính ROI khi có margin và deal đã xác minh.

9. **HIGH — P K3/K8; KT §2.2, §12.** Chưa có unique/idempotency cho thread, signal, decision, action. `GET /queue` lại ghi `served` và claim: retry/prefetch có thể tạo nhiều impression, làm sai acceptance và chiếm suất thread. **Sửa:** thêm khóa upsert theo scope, queue-request/session idempotency; chốt acceptance theo distinct decision hay impression.

10. **HIGH — P §5.2, D10; KT §7.7.** “Reply survival 24h ≥90%” là KPI beta, nhưng D10 hạ xuống P1 và beta chỉ dựa vào người dùng khai báo; không thể phân biệt còn sống với không ai kiểm tra. **Sửa:** đưa kiểm tra 24h lên P0 hoặc loại KPI khỏi beta.

11. **HIGH — P D6/D8/D9; KT §2.2, §7.4, §11.1.** D6 chưa có giá trị slot/cooldown và cấu hình giới hạn; counter chỉ theo tenant/platform. Quota outreach 30 ngày thiếu khoá chống race xuyên ngày; `thread_cap` được dùng nhưng thiếu trong enum. **Sửa:** thêm limit config versioned, counter phù hợp, lock/unique theo `(tenant,org,window)` và bổ sung reason code.

12. **MEDIUM — P §6 bước 7–8, D1; KT §4, §12.** “Sửa rồi chấp nhận” không thực hiện được: draft sinh sau accept và API không có PATCH draft. **Sửa:** tạo preview trước accept hoặc thêm PATCH action kèm `edited_by_user` và audit trail.

13. **MEDIUM — P C8; KT §7.6.** “Nhánh nóng/ấm” không được định nghĩa nên hạn dùng 72 giờ/7 ngày không deterministic; cập nhật score ghi đè version cũ. **Sửa:** suy ra hot/warm từ heat band đã chốt và lưu lịch sử decision version.

14. **HIGH — P K4, §10.4; KT §5.5, §6.0.** YouTube nói sau 30 ngày chỉ giữ aggregate nhưng schema vẫn giữ quote; regex PII không bao phủ tên, địa chỉ hoặc định danh khác; deletion không mô tả lan tới provider/LLM/backup. **Sửa:** retention riêng theo nguồn, đánh giá bộ mask PII và quy trình xoá downstream có trạng thái chứng nhận.

15. **MEDIUM — P G3, §12; KT §5.1.** Backfill đủ 30 ngày không bảo đảm phiên đầu có ≥10 dòng khả dụng sau ngưỡng act, tỷ lệ làn, hạn dùng và thread cap. **Sửa:** dự báo mật độ ở Cổng 0 và định nghĩa fallback/empty state; không cam kết ≥10 nếu chưa đo.

## Verdict

**PRD chưa sẵn sàng duyệt.** Ba điểm chặn chính:
1. Cơ sở pháp lý/nguồn chưa được duyệt trước Cổng 0 và capture nhóm kín.
2. Định nghĩa “cuộc hội thoại thật”, cửa sổ outcome và công thức learning còn làm lệch KPI.
3. Nhiều P0 chưa có kiến trúc khả thi: đa dự án, own/capture schema, confidence/safety, cost-efficiency và idempotency.
