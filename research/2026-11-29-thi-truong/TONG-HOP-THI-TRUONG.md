# Tổng hợp khảo sát thị trường — bài học cho RIGHTLY

**Ngày:** 29/11/2026 · **Trạng thái:** bằng chứng, **không quy chuẩn** · **Không sửa tài liệu chuẩn tắc nào** (chờ duyệt)
**Phương pháp:** 7 agent khảo sát song song, mỗi agent một vùng thị trường, ghi một file riêng. Tổng **≈ 70 sản phẩm/danh mục**, giá đọc trực tiếp từ trang chính thức ngày 29/11/2026.
**Nguồn chi tiết:** [`01`](01-monitoring-va-social-listening.md) · [`02`](02-smb-social-intent.md) · [`03`](03-buyer-va-account-intelligence.md) · [`04`](04-viet-nam-va-sea.md) · [`05`](05-outreach-va-ai-sdr.md) · [`06`](06-revenue-intelligence-va-vong-hoc.md) · [`07`](07-nguon-du-lieu-va-provider.md)

**Quy ước tin cậy:** `[CT]` chính thức (trang/tài liệu của hãng) · `[FP]` nguồn thứ ba có ngày · `[CK]` chưa kiểm chứng. Mọi con số không có nhãn đều lấy từ file nguồn tương ứng và đã ghi ngày truy cập.

---

## 1. Bảy kết luận điều hành

| # | Kết luận | Mức tin cậy | Đụng vào đâu |
|---|---|---|---|
| 1 | **Thị trường Việt Nam không trống.** Tự Động Sale đã làm gần trọn tầng Pipeline bằng tiếng Việt, có bảng giá 6 gói; D2 Group và Base.vn đã làm gần đúng tầng Lens trên dữ liệu khác | **Cao** | `PRD-PIPELINE` Phụ lục A.1, `PRD.md` §3.2 |
| 2 | **Câu "không ai nối được vòng" sai một phần.** Gong, 6sense, HubSpot, Salesforce đã có vòng outcome → chấm lại; nhưng **tất cả bắt đầu từ CRM** | **Cao** | `PRD-PIPELINE` §3.1–3.2, `BRAND-FOUNDATION` §5 |
| 3 | **Kinh tế đơn vị đang âm ở mọi mức giá dự kiến.** Bình luận Facebook $2,00/1.000 (gấp 2–8 lần giả định), ngân sách grey $0,71/ngày chỉ mua ~350 bình luận, không phải 2.700 | **Cao** | `KIEN-TRUC-NEN-TANG` §7.2, `PRD-PIPELINE` §9 |
| 4 | **Product Hunt API cấm thương mại** — nguyên văn *"must not be used for commercial purposes"*. `RAD-001` đang dùng nó nguyên trạng | **Cao** | `RAD-001`, `PLT` điều khoản |
| 5 | **Lớp intent/signal độc lập đã bị hút vào platform.** 5 thương vụ trong 15 tháng; Zoom trả $266,8M trong đó $198,8M là goodwill | **Cao** | `BRAND-FOUNDATION` §4, `KIEN-TRUC-PIPELINE` |
| 6 | **Chỗ chưa ai chiếm vẫn tồn tại, nhưng hẹp hơn ta tuyên bố**: vòng kín cho **tín hiệu công khai, trước CRM, tiếng Việt**. Và **`confidence` + hạn dùng: 0/13 sản phẩm có cả hai** | Cao / Trung bình | `PRD-LENS` §3, §8 |
| 7 | **Gartner đã đặt tên khoảng giữa**: *Magic Quadrant for Revenue Action Orchestration* (13/10/2026, 13 vendor, 4 Leader) | **Cao** | Định vị, deck |

---

## 2. Ai đóng được vòng nào — bảng trung tâm

Đây là bảng để dùng trong deck và để tự kiểm tra mỗi khi thêm tính năng. Ký hiệu: ✅ có · 🟡 một phần · ❌ không.

| Nhóm | Tín hiệu | Phán đoán (score + reason) | `confidence` + hạn dùng | Hành động (NBA/soạn) | Ghi outcome | Học lại | Tiếng Việt + nguồn VN |
|---|---|---|---|---|---|---|---|
| Mention monitoring (Octolens, Kite, Syften, Brand24, Awario, F5Bot…) | ✅ | 🟡 | ❌ (0/10) | 🟡 (Kite đăng Reddit sau duyệt; còn lại nháp) | ❌ | ❌ | ❌ |
| SMB social intent (Prowlo, Redreach, Threvly, Pulse, RedShip, repco…) | ✅ | 🟡 (Threvly: score + lý do 1 dòng) | ❌ | 🟡 (3/12 có gửi tự động) | 🟡 (attribution ở 2 sản phẩm) | ❌ | 🟡 (Devi đọc nhóm FB kín; chưa ai tiếng Việt) |
| Buyer/account intelligence (Clay, Common Room, UserGems, 6sense, Apollo, Ocean.io…) | ✅ | 🟡 (điểm cấp tài khoản; "lý do" chỉ ở tooltip) | ❌ (0/13) | 🟡 (Clay/Unify có sequencing) | ✅ (nhờ CRM) | 🟡 (UserGems học một lần từ closed-won) | ❌ |
| Revenue intelligence (Gong, Clari/Salesloft, HubSpot, Salesforce, Terret, Backstory) | ✅ (từ CRM) | ✅ | 🟡 (HubSpot có confidence level) | ✅ | ✅ | ✅ (Gong: base + fine-tune + tune hằng ngày) | ❌ |
| Outreach / AI SDR (Instantly, Lemlist, 11x, AiSDR, Expandi, HeyReach…) | 🟡 | 🟡 (AiSDR/11x có "live signals") | ❌ | ✅ (gửi) | 🟡 (A/B theo tenant) | ❌ | ❌ |
| Việt Nam: TDS, D2 Group, Base.vn, BuyerBeats | ✅ | ✅ (TDS: điểm khớp + lý do) | ❌ | ✅ (TDS nhắn Messenger; tự nhận **không chốt đơn**) | 🟡 (CRM Kanban) | ❌ | ✅ (TDS, D2, Base) |
| **RIGHTLY (đích)** | ✅ công khai | ✅ | ✅ **cả 5 trường** | ✅ người dùng bấm gửi | ✅ ngoài CRM (4 nấc) | ✅ | ✅ |

**Đọc bảng này theo cột, không theo hàng.** Cột `confidence` + hạn dùng trống ở **cả bốn nhóm lớn** — đây là khoảng trống rẻ nhất để chiếm, vì nó là *cách trình bày*, không phải công nghệ mới. Cột "học lại" chỉ đầy ở nhóm bắt đầu từ CRM — nên chỗ đứng của RIGHTLY không phải "học lại" nói chung, mà **"học lại ở nơi chưa có CRM"**.

---

## 3. Ba mệnh đề định vị — cái gì đứng, cái gì phải bỏ

Câu cũ của RIGHTLY gộp ba mệnh đề vào một câu tuyệt đối. Tách ra thì:

| Mệnh đề | Kết luận | Xử lý |
|---|---|---|
| "Công cụ tìm khách dừng ở tín hiệu và nháp" | **Đúng** | Giữ |
| "Revenue intelligence đo được nhưng không sinh hành động" | **Sai từ 2026** — Salesloft nối forecast→task (14/4/2026), Gong Engage, Agentforce, Terret "answer-to-action" (15/7/2026) | **Bỏ** |
| "Không ai nối outcome → học lại để chọn đúng hơn" | **Sai ở tầng có CRM, đúng ở tầng tín hiệu công khai** | **Sửa, thêm điều kiện "trước CRM"** |

**Câu thay thế (đề xuất):**

> *"Các vòng học đang tồn tại đều bắt đầu từ CRM và kết thúc ở dự báo. RIGHTLY đóng vòng ở nơi chưa có CRM: tín hiệu công khai → quyết định → hành động → phản hồi thật → chọn lại."*

Vì sao câu này quan trọng hơn câu cũ: nó **không thể bị bắt lỗi** bởi một khách đang dùng Gong. Và nó biến "không có CRM" từ điểm yếu thành **điều kiện của thị trường ta chọn**.

**Kiến trúc học của ta không mới — và điều đó tốt.** Gong công bố (25/2/2026) đúng mô hình `prior chung × delta tenant`: base model trên deal thắng/thua của nhiều khách, fine-tune trên 2 năm deal của từng khách, trọng số cập nhật hằng ngày theo outcome. Nghĩa là ta không cần phát minh cơ chế; ta cần **áp nó vào miền khác** (tín hiệu công khai, trước CRM, tiếng Việt) và **chứng minh bằng số**.

---

## 4. Đối thủ Việt Nam — bảng phải thay vào Phụ lục A.1

Trước đây Phụ lục A.1 ghi *"Chưa tìm thấy player SMB intent-engagement cho VN/PH (chưa kiểm chứng)"*. Khảo sát này **bác bỏ** dòng đó.

| Sản phẩm | Làm gì | Giá niêm yết | Đối chiếu tầng RIGHTLY | Tin cậy |
|---|---|---|---|---|
| **Tự Động Sale (TDS)** | AI đọc bài + bình luận nhóm/trang bạn theo dõi, trả **điểm khớp + lý do**, nhắn Messenger hỏi nhu cầu, CRM Kanban, báo Telegram | 0 · 490k · 1,19M · **2,69M** · 5,9M · 12,9M ₫/tháng | **Gần trọn Pipeline.** Tự nhận *"chỉ xác nhận nhu cầu, không chốt đơn"*, **không hứa tỷ lệ chốt** | Cao `[CT]` |
| **D2 Group** | Market hub: `WHY_SELECTED` / `WHY_NOW`, URL nguồn + ngày, ACCEPT/GAP/REJECT | Theo SOW (không niêm yết) | Gần triết lý Lens + báo cáo | Cao `[CT]` |
| **Base.vn (Base Lead)** | Ma trận **Fit × Intent** (hai trục gated), AI chấm điểm **kèm lý do**, Prospect Search (chân dung → người ra quyết định) | ~20.000 ₫/user/tháng `[CK]` | Gần Lens, nhưng trên **lead inbound + danh bạ B2B**, không phải hội thoại công khai | Cao `[CT]` |
| **BuyerBeats** (Singapore) | Social → task → closed order cho SME, seed $2M | `[CK]` | Cùng mô hình, khác thị trường | Trung bình `[FP]` |
| **TrendScan** (founder Việt) | Intent radar cho **Reddit tiếng Anh** | $49–$499 | Chọn thị trường tiếng Anh — **đường lui có bằng chứng** | Trung bình `[FP]` |
| **Devi AI / One Stop Social** | Theo dõi từ khoá đa nền tảng, **đọc cả nhóm FB kín**, gợi ý reply/DM | $29–49/tháng | Lấn vào vùng đỏ của ta (nhóm kín = phiên đăng nhập) | Trung bình `[FP]` |
| **YouNet/SocialHeat, Kompa, vnSocial (VNPT)** | Giám sát thương hiệu cho doanh nghiệp/agency/chính quyền | Báo giá riêng | **Không** phải đối thủ trực tiếp: bán cho brand, không cho founder/PM tự phục vụ | Cao `[CT]` |

**Ba điều rút ra, theo thứ tự quan trọng:**

1. **Khoảng trống còn lại là *tích hợp*, không phải *tính năng*.** Không ai làm đủ ba tầng nối liền bằng tiếng Việt cho SMB Việt. Nhưng "không ai làm đủ ba" là câu yếu hơn "không ai làm tầng nào" — và nó dễ bị một động thái của TDS hoặc Base.vn xoá sổ.
2. **Trần giá Việt Nam thấp hơn giả thuyết.** Tool SMB Việt bán được **100k–2,69M ₫/tháng**; TDS đặt gói "phổ biến nhất" ở **2,69M₫ ≈ $105**. Không có bằng chứng ai trả **$399/tháng** cho phần mềm Việt. $399 ≈ 10,2M₫ — nằm ở gói **cao nhất** của TDS, nơi không có bằng chứng về khối lượng.
3. **TDS chạy trên phiên Facebook cá nhân của khách** — né được nhóm kín nhưng là vùng đỏ: vi phạm ToS, rủi ro khoá tài khoản, và từ **1/1/2026** vướng Luật BVDLCN (Luật 91/2025/QH15 + NĐ 356: đồng thuận theo từng mục đích, **im lặng không phải đồng ý**). Luật "không dùng tài khoản khách" của RIGHTLY **không phải hạn chế — là điểm bán**, nếu nói được thành một câu.

---

## 5. Kinh tế đơn vị — chỗ phải tính lại trước mọi thứ khác

| Hạng mục | Ta đang giả định | Số thật | Nguồn |
|---|---|---|---|
| Bình luận Facebook / 1.000 | $0,25–1,00 (`KIEN-TRUC-NEN-TANG` §7.2) | **$2,00** (Starter) · $1,70 (Scale) · $1,40 (Business); +proxy → $2,00–3,60 | `[CT]` Apify |
| Ngân sách grey / ngày ở beta | $0,71 mua được "5.000 node grey/ngày" | $0,71 chỉ mua **~350 bình luận/ngày** | `[CT]` Apify |
| Bình luận TikTok / 1.000 | — | $0,30–1,00 (rẻ hơn FB 2–6 lần) | `[CT]` Apify |
| YouTube | — | gần như **$0** (1 unit/lượt, 10.000 unit/ngày) | `[CT]` Google |
| Đọc lại dữ liệu đã lấy | không tính | **$0,0004/1.000 reads** — poll dataset hằng ngày ≈ $12/tháng/1M bản ghi | `[CT]` Apify |
| Gói Solo $79 | "có lãi" | $2,63/ngày doanh thu; **một** lượt 1.000 bình luận = **76% doanh thu một ngày** | tính từ 2 dòng trên |
| Giá trị một "quyết định" | — | $0,088/quyết định (rẻ hơn AiSDR $1,50/người ~17×, 11x ~21×) — **chưa gồm chi phí dữ liệu** | `[FP]` |

**Kết luận:** không thể định giá theo "quyết định/ngày" như `PRD-PIPELINE` §9 đang làm nếu chưa chặn được **số bản ghi**. Trần USD không bảo vệ được khi giá là per-record: một truy vấn duy nhất đốt hết ngân sách tháng.

**Ba đề xuất (cần anh chốt, chưa sửa tài liệu):**

1. **Trần theo bản ghi, song song trần USD.** `PLT`: `max_records_per_workspace_per_day`, `cost_per_result` đọc từ bảng giá đã đăng ký **theo tier** (cùng actor, giá chênh 1,8 lần giữa gói Free và Business).
2. **Định giá lại bằng VND, neo vào dải Việt Nam:** 0 · **990k** (solo, ≈$39) · **2.490k** (growth, ≈$98) · **5.900k** (team/agency, ≈$232), và mức 10–12,9M₫ chỉ khi có **attribution outcome**. Con số USD $79/$199/$399 hiện tại: $79 khớp dải, **$199 và $399 không có bằng chứng Việt Nam**.
3. **Green-first trước khi mở grey.** Facebook là nguồn đắt nhất và rủi ro nhất; YouTube gần như miễn phí, GitHub/TheirStack/Muasamcong rẻ. Xây tầng 01 bằng nguồn xanh, chứng minh giá trị, rồi mới mua grey.

---

## 6. Mười hai bài học, xếp theo (giá trị × độ bền moat)

Mỗi bài: **điều học → bằng chứng → tầng → thay đổi cụ thể**. ID trong ngoặc là yêu cầu hiện có cần sửa.

### #1. Moat là vòng học outcome, không phải dữ liệu, không phải lớp tín hiệu
**Học:** 5 thương vụ trong 15 tháng (Koala→Cursor, Pocus→Apollo, Warmly→HubSpot, Common Room→Zoom $266,8M, Trigify→HubSpot). GTMLens: *"The signal vendor pays for the data, carries the privacy risk, and hands the conversion moment to the platform… platforms do not lease fuel lines; they buy them."* Chỉ **Bombora** thật sự sở hữu dữ liệu (co-op 10 năm, 86% độc quyền); Clay/Apollo tự nhận là **data broker**.
**Tầng:** `[PIP]` `[PLT]`
**Việc:** viết `PIP-021` (vòng học) thành **vòng lặp có số đo** để đưa vào tài liệu đầu tư: ≥3 segment × ≥3 outcome, cohort 14 ngày, weight đã đổi thứ hạng, hit rate cohort sau không tệ hơn cohort trước. Trước ngưỡng đó, gọi là **prior**, kèm prior card (version, N, precision holdout) + fallback rule chuyên gia nếu prior thua holdout.

### #2. `confidence` + hạn dùng là khoảng trống rẻ nhất toàn thị trường
**Học:** 0/10 nhóm monitoring, 0/13 nhóm buyer intent có **cả hai**. Gần nhất Syften (accept/reject + lý do) và Threvly (score + lý do 1 dòng, $50/tháng) — tức **score + reason đã thành chuẩn ở mức $50**. Common Room tự viết *"Most lead and account scores are a black box"* rồi sửa bằng *"just a hover away"* — biết lỗi, không sửa được vì lý do chỉ ở tooltip, **không mang sang bước soạn lời**.
**Tầng:** `[LEN]` `[RAD]` `[PIP]`
**Việc:** 5 trường bắt buộc mỗi đối tượng Lens: `score` · `reason` (≤1 câu tiếng Việt) · `confidence` (**kèm lý do của confidence**: số nguồn, độ mới, mức khớp danh tính) · `risk` · `expires_at` (mặc định +14 ngày). **Thiếu `confidence` hoặc quá hạn → không vào hàng đợi.** Nghiệm thu `LEN-008` bằng "Pipeline đọc được từng thành phần", không bằng "hiển thị đẹp".

### #3. "Không tự gửi" là lợi thế bán hàng — cả ngành đang lùi về đó
**Học:** Mention **khai tử** Publish/Respond. Octolens: *"Nothing is posted — humans send from their own accounts."* Kite mặc định propose, chỉ đăng Reddit sau khi khách nối tài khoản và duyệt. 11x — hứa thay người — mất **70–80% khách** `[FP]`; chính AiSDR phải thêm co-pilot + "bạn duyệt trước khi gửi".
**Tầng:** `[PIP]` `[PLT]`
**Việc:** `PIP-004` (tự nhận là người làm sản phẩm) nâng thành **luật cứng + câu bán**: *"RIGHTLY không cần quyền ghi vào tài khoản của bạn."* Đồng thời biến "thận trọng" thành tính năng hiển thị: ramp 2 tuần, ngân sách chú ý, và **báo cáo ngược** *"tháng này đã không làm phiền 47 người"*.

### #4. Khuôn bị nhận diện, không phải AI bị phát hiện
**Học:** PNAS 2023 (6 thí nghiệm, ~4.600 người): người nhận phát hiện AI chỉ 50–52% — nhưng họ **nhận ra khuôn**. Chữ "AI" làm phản hồi **−36%**, xin cuộc họp **−44%**; offer thật **+28%**, social proof cụ thể **+41%** (Gong/30MPC, 85M+ email) `[FP]`. Tỷ lệ phản hồi 8,5% (2019) → ~5% (2026) trên 40M+ email.
**Tầng:** `[PIP]`
**Việc:** `PIP-001` thêm ràng buộc: mỗi phương án lời phải có **≥1 mệnh đề có nguồn + link** (`evidence_links[]`), chặn copy rỗng nghĩa, thêm `specificity_score`, lọc từ ngữ (AI, all-in-one, ROI, 10x), **bỏ CTA xin cuộc họp** ở lượt đầu.

### #5. Lọc "nhà cung cấp đội lốt người hỏi" phải là thành phần hạng nhất
**Học:** Kite loại bằng cụm `"hire me"`, `"I will build"`, `"we build"` + đọc karma; Octolens bỏ "posts by competitor employees". Hiệu quả nhưng **không có tên, không có điểm, không giải thích được**.
**Tầng:** `[LEN]` `[PLT]` `[RAD]`
**Việc:** thêm `supply_side_probability` (0–100) + `supply_side_signals[]`. ≥70 → chuyển sang **làn CUNG của Radar** (vẫn có giá trị: đó là tín hiệu đối thủ đang săn ở đâu), không vào Pipeline. 50–69 → cảnh báo + hạ `confidence`. Huấn luyện trên cụm tiếng Việt: *"ib em", "bên em", "nhận làm", "uy tín số 1", "giá rẻ"*.

### #6. Luật nơi đăng là dữ liệu, không phải lời khuyên
**Học:** Kite đọc rules subreddit trước khi soạn và **đề nghị bỏ qua thread** nếu không hợp — đó là thứ khiến việc tham gia không bị ban, và là thứ các tool khác bỏ qua. Với VN: luật **group Facebook công khai, diễn đàn ngành, Zalo OA** chưa ai làm.
**Tầng:** `[PIP]` `[PLT]`
**Việc:** mỗi cơ hội có `channel_rules`: `link_allowed` · `vendor_reply` (yes/no/only-if-asked) · `must_disclose` · `min_account_age`. Không gợi ý kênh nếu `vendor_reply = no`.

### #7. "Im lặng nhưng không mất dữ liệu"
**Học:** Syften: AI quyết định cái gì được thông báo, nhưng bài bị từ chối **vẫn nằm trong archive** kèm verdict + lý do. Giảm nhiễu mà không mất niềm tin.
**Tầng:** `[RAD]` `[PLT]`
**Việc:** mọi item bị loại lưu `rejected_reason` (8 mã cố định) + `rejected_at`; digest chỉ chứa item đã qua, nhưng có màn *"Đã bỏ qua hôm nay: N"* và nút *"tôi muốn xem lại loại này"*. Cho người dùng **sửa ngưỡng bằng ví dụ** — tín hiệu huấn luyện rẻ nhất.

### #8. Trần phải ở cấp cộng đồng, không phải cấp tài khoản
**Học:** Các tool tự gửi xây cả bộ chống ban (delay 1–60s, hạn mức theo tuổi tài khoản, dedupe) nhưng **chỉ giới hạn theo tài khoản** — 10 người bán cùng ngành vẫn dội được một thread.
**Tầng:** `[PIP]`
**Việc:** giữ `PIP-008` (trần mỗi thread) và **biến nó thành tính năng hiển thị**: *"thread này đã có 3 người cùng ngành trả lời 48 giờ qua"*. Không đối thủ nào bán được thứ này vì mô hình doanh thu theo khối lượng chống lại họ.

### #9. Nguồn nào được dùng cho AI training là thuộc tính của nguồn
**Học:** Voz đặt `Content-Signal: search=yes, ai-train=no` và chặn GPTBot/ClaudeBot; Reddit cấm train; Product Hunt cấm thương mại; Trendshift cấm phân phối lại. **Bốn loại ràng buộc khác nhau, không suy ra được từ `source_tier`.**
**Tầng:** `[PLT]`
**Việc:** cột `ai_training_allowed boolean NOT NULL` (mặc định false) + tách hai đường `inference_only` / `training_allowed`. Không tách thì hoặc vi phạm, hoặc mất vòng học một cách không cần thiết.

### #10. Trần USD không bảo vệ được khi giá là per-record
**Học:** Apify tính giá theo bản ghi; một truy vấn đốt hết ngân sách tháng. Cùng actor, giá chênh 1,8 lần giữa gói Free và Business.
**Tầng:** `[PLT]`
**Việc:** trần **số bản ghi** song song trần USD; `cost_per_result` đọc từ bảng giá đã đăng ký theo tier; cảnh báo trước khi chạm trần, cho nâng trần bằng credit (như Octolens).

### #11. "Sống sót khi mất nguồn" phải là cổng ra mắt
**Học:** GummySearch chết với **~135.000 người dùng và $35k MRR** — không vì sản phẩm dở, mà vì **một** phụ thuộc và **một** thay đổi chính sách (không đạt thoả thuận Reddit Data API; ngừng bán 30/11/2025, đóng 1/12/2026). Hệ sinh thái thay thế: 8 sản phẩm được chính founder giới thiệu, 25+ trên AlternativeTo. Và bài học kinh tế: Reddit API $0,24/1.000 call — một khách quét 500 subreddit/5 phút ≈ **$864/tháng**, trong khi gói bán $29–48.
**Tầng:** `[PLT]`
**Việc:** test *"tắt mọi nguồn grey"* chạy ở **cổng beta, với đúng nguồn mất nhiều nhất (Facebook)**. Nếu hàng đợi trống sau khi tắt FB → **chưa được ra mắt**. Thêm bảng *"giá trần dữ liệu ×10"* cho từng nguồn + **diễn tập mất nguồn trong 24 giờ** trước Cổng 1. Không gói nào được định giá dựa trên giá retail của nền tảng.

### #12. Pháp lý đã đảo chiều — và đó là vũ khí định vị
**Học:** Garante phạt **€2.000.000** (14/7/2026) + buộc xoá dữ liệu, bác lập luận "lợi ích chính đáng" cho mô hình enriched professional contact: *"hồ sơ trên mạng nghề nghiệp không tạo kỳ vọng hợp lý rằng dữ liệu sẽ bị gom và bán"* `[CT]`. VN từ **1/1/2026**: đồng thuận theo từng mục đích, im lặng ≠ đồng ý, "dịch vụ xử lý dữ liệu cá nhân" thành ngành nghề có điều kiện; **cấm mua bán dữ liệu cá nhân** → chợ data 1.000–4.000₫/người mất chỗ dựa pháp lý. 13/13 đối thủ trong nhóm buyer-intent **không copy được** lập trường "không lưu email cá nhân" mà không phá mô hình của họ.
**Tầng:** `[LEN]` `[PLT]`
**Việc:** `LEN-007` thêm một tuyên bố đối ngoại tiếng Việt + **trang "nguồn dữ liệu" công khai**; và dùng chính lập luận "không lưu email cá nhân" để né ngưỡng "dịch vụ xử lý dữ liệu cá nhân" của NĐ 356 trong **ý kiến pháp lý ở Cổng 0a** (kéo sớm hơn, không đợi Cổng 2).

---

## 7. Ba điều phải sửa trong tài liệu chuẩn tắc — chờ duyệt

| # | File / mục | Sửa gì | Vì sao | Ưu tiên |
|---|---|---|---|---|
| 1 | `PRD-PIPELINE.md` Phụ lục A.1, `PRD.md` §3.2 | **Bỏ** dòng "Chưa tìm thấy player SMB intent-engagement cho VN"; thêm TDS, D2 Group, Base.vn, BuyerBeats, TrendScan, Devi; ghi rõ khoảng trống là **tích hợp + vòng học**, không phải "chưa ai làm" | Khẳng định hiện tại đã bị bác bỏ bằng bảng giá niêm yết | **P0** |
| 2 | `PRD-PIPELINE.md` §3.1–3.2, `BRAND-FOUNDATION.md` §5 | Thay câu "không ai nối được vòng" bằng câu có điều kiện **"trước CRM"**; thêm dòng về category *Revenue Action Orchestration* của Gartner | Câu cũ bị bắt lỗi bởi bất kỳ khách nào đang dùng Gong/Salesloft | **P0** |
| 3 | `KIEN-TRUC-NEN-TANG.md` §7.2; `PRD-PIPELINE.md` §9 | Sửa $0,25–1,00 → **$2,00/1.000** bình luận FB; bỏ giả định "5.000 node grey/ngày"; thêm trần **số bản ghi**; định giá lại bằng VND theo dải Việt Nam | Kinh tế đơn vị đang âm; giá và kiến trúc phải sửa cùng nhau | **P1** |
| 4 | `RAD-001` + `PLT` điều khoản | Xử lý **Product Hunt cấm thương mại** (xin phép / đổi nguồn / bỏ); thêm cột `ai_training_allowed`; kiểm lại Trendshift (cấm phân phối lại) | Ràng buộc pháp lý, không phải sở thích kỹ thuật | **P0** |
| 5 | `PRD-LENS.md` §3, §6 | Bổ sung `supply_side_probability`, `confidence` kèm lý do, `expires_at` mặc định; `channel_rules` | Khoảng trống rẻ nhất, và là chỗ 0/13 đối thủ có | **P1** |
| 6 | `PRD-PIPELINE.md` §7, §10 | `rejected_reason`; trần cấp cộng đồng hiển thị; `signal_class` (chỉ behavioral được vào `warm_outreach`); `specificity_score` + `evidence_links[]` | Bốn bài học có bằng chứng đo lường, chi phí thấp | **P1** |

---

## 8. Những gì tài liệu này **không** chứng minh được

1. **Không có số liệu về người mua thật.** Tất cả giá là *giá người bán đặt*, không phải *giao dịch người mua đã trả*. Không có số khách trả tiền, churn, hay tỷ lệ Free→Paid của bất kỳ player nào — kể cả TDS.
2. **"Radar còn trống" là bằng chứng phủ định.** 12 lần gọi tìm kiếm (~39 truy vấn) không tìm thấy; **không suy ra là không tồn tại**. Tin cậy: trung bình.
3. **SEA gần như không có tài liệu.** 8 truy vấn; tiếng Anh về SMB SEA rất mỏng. Tin cậy thấp–trung bình.
4. **Chi phí proxy residential chưa đo.** Biến duy nhất có thể làm chi phí Facebook tăng tới 80% — phải đo ở Cổng 0 spike.
5. **Giá quote-only chưa kiểm chứng:** Gong, Clari, 6sense, ZoomInfo, Demandbase, Harmonic, Specter, Ocean.io, Mention, Determ, Talkwalker, Brandwatch, YouNet, Kompa, vnSocial, Wisesight.
6. **"Vòng học" của Salesloft / Terret / Aviso / Qualified chỉ là tuyên bố**, chưa có tài liệu cơ chế.
7. **Chưa test chất lượng tiếng Việt của đối thủ.** Nên chạy 10 từ khoá VN trên trial Awario/Brand24/Syften/TDS để **định lượng moat** thay vì tin vào tuyên bố.

---

## 9. Nguồn

Bảy file chi tiết trong thư mục này, mỗi file có mục "Nguồn" riêng với URL + ngày truy cập:

`01` monitoring & social listening · `02` SMB social intent · `03` buyer & account intelligence · `04` Việt Nam & SEA · `05` outreach & AI SDR · `06` revenue intelligence & vòng học · `07` nguồn dữ liệu & provider.
