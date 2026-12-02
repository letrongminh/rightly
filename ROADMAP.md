# ROADMAP — RIGHTLY

**Phiên bản:** 1.1 · **Ngày:** 01/12/2026 · **Trạng thái:** ✅ Có hiệu lực
**Đây là gì:** tài liệu trả lời **"đang ở đâu và khi nào mở giai đoạn tiếp theo"**. Nó là **nguồn duy nhất** cho trạng thái yêu cầu và cho quyết định chờ.
**Không chứa:** nội dung yêu cầu (→ [`PRD.md`](PRD.md) và `prd/`), cách xây (→ [`KIEN-TRUC.md`](KIEN-TRUC.md)).

## 0. Cách dùng

1. Muốn biết **yêu cầu X đang ở đâu** → §4.
2. Muốn biết **được mở giai đoạn tiếp chưa** → §2 (cổng chỉ số).
3. Muốn biết **phải quyết gì** → §6.
4. Sửa trạng thái: sửa **ở đây**, rồi chạy `node scripts/docs-sync.mjs`.

## 1. Nguyên tắc chuyển giai đoạn

- **Chuyển theo cổng chỉ số, không theo thời hạn.** Không đặt ngày cho giai đoạn (chỉ đạo 29/11/2026).
- **Không mở cổng sau khi trượt cổng trước.** Trượt thì sửa chất lượng, không thêm tính năng.
- **Cổng đo bằng thứ có số ngay.** Giữ chân tuần 4 đo liên tục từ GĐ1 nhưng chỉ là cổng trước GĐ3.
- **Cổng không đạt thì được thu hẹp phạm vi**, không được nâng ngưỡng cho dễ qua.
- **Làm đủ phạm vi giai đoạn, không cắt lát phát hành** (quyết định 30/11/2026). Thứ tự xây theo phụ thuộc ở §5.1.
- **Prototype first, được viết lại toàn bộ** (quyết định 30/11/2026). `conversation-worker/` và `demand_signal_agent_v3.html` chỉ là tham chiếu; code đích được viết lại khi cần. Trạng thái `một phần` dựa trên prototype không có nghĩa là giữ lại code đó.

---

## 2. Giai đoạn phát hành

Chuyển giai đoạn khi qua cổng; **không đặt thời hạn** cho giai đoạn. Thứ tự xây theo phụ thuộc kỹ thuật ở [`kien-truc/02-radar.md`](kien-truc/02-radar.md) §16.

| Giai đoạn | Nội dung | Cổng ra |
|---|---|---|
| **1. Radar cung** | RAD-001–RAD-003, RAD-005–RAD-007 · RAD-008–RAD-014 · RAD-015–RAD-017, RAD-019–RAD-022 · RAD-023 (thực thể, ngách), RAD-025 · RAD-028 · RAD-033, RAD-034, RAD-036 · RAD-038–RAD-041 (Google) · RAD-046–RAD-049 · RAD-050, RAD-051 (thực thể), RAD-052, RAD-053, RAD-056 | **Mở GĐ2:** 500 người đăng ký digest đã xác nhận · tỷ lệ bấm digest ≥ 10% (tỷ lệ mở chỉ theo dõi, vì bị Apple Mail Privacy Protection thổi phồng) · thẻ có điểm ≥ 60% · ≥ 20 occurrence mới/ngày · độ sâu phiên ≥ 5 |
| **2. Radar cầu** | RAD-002 (thầu), RAD-004 · RAD-018 · RAD-023 (từ khoá, chủ đề), RAD-024, RAD-026, RAD-027 · RAD-029–RAD-032 · RAD-035, RAD-037 · RAD-039 (Zalo) · RAD-042–RAD-044 · RAD-051 (chủ đề nỗi đau), RAD-054, RAD-055 | **Mở GĐ3:** giữ chân tuần 4 ≥ 25% (cohort đầu tiên đủ 4 tuần) · ≥ 40% người đăng ký có watchlist · ≥ 10% bấm "Xem người đang hỏi" · danh sách chờ ≥ 200, trong đó ≥ 30 đủ chuẩn · 10–15 design partner đủ chuẩn **đã đồng ý** chạy Pipeline bán thủ công (việc chạy diễn ra ở Cổng 1, §3) |
| **3. Lens + Pipeline** | RAD-045 = spec `prd/02-lens.md` (hiểu ai) + `prd/03-pipeline.md` (hàng đợi, NBA, soạn lời, outcome, pipeline), bán cho design partner và danh sách chờ đủ chuẩn | Người trả tiền đầu tiên từ danh sách chờ; sau đó dùng cổng của `prd/03-pipeline.md` §10 |

Giữ chân tuần 4 được đo liên tục từ GĐ1, nhưng chỉ là cổng trước GĐ3: cổng mở GĐ2 đo chất lượng feed, kích hoạt và digest, những thứ có số ngay.

---

## 3. Cổng nội bộ của Pipeline

> Pipeline là **Giai đoạn 3** của dòng sản phẩm (§2). Các cổng dưới đây là cổng **nội bộ của Pipeline**, bắt đầu sau khi GĐ3 được mở.

Chỉ mở nấc sau khi qua cổng trước. Không đặt thời hạn cho nấc (chỉ đạo 29/11/2026, PRD 4.1).

| Nấc | Nội dung | Cổng ra |
|---|---|---|
| **0a. Pháp lý sơ bộ** | Làm song song chuẩn bị kỹ thuật. Luật sư cho ý kiến sơ bộ (PLT-025); lập sổ đăng ký pháp lý cho nguồn spike; **nộp App Review PPCA**; dựng adapter nguồn Xanh (YouTube, fanpage của team) | Có **go** cho từng nguồn Xám dùng ở spike. **No-go → spike chỉ chạy nguồn Xanh + capture** |
| **0b. Spike nguồn** | **Chỉ chạy sau 0a. Spike nội bộ, không có khách; dữ liệu xoá khi kết thúc.** Chạy 2 actor không đăng nhập trên ~20 nhóm FB công khai + 10 fanpage thuộc ngách AI/automation & SaaS VN; thử nguồn tuyển dụng; thử bot Zalo OA nhận tin forward; đo mật độ cho phiên đầu (PIP-028) | Lấy được **≥ 50% bình luận** so với số thật · **≥ 15 tín hiệu đạt chuẩn/tuần** cho 1 dự án mẫu · chi phí ≤ $1/1.000 bình luận. **Trượt → bỏ PLT-006, dồn vào chụp 1 chạm + extension, viết lại §2.5** |
| **1. Proof** | **Điều kiện vào: go pháp lý (PLT-025) mở rộng cho việc dùng nguồn Xám với design partner**, nếu không thì chỉ chạy nguồn Xanh + capture. **Tenant 0 = chính team** (bán tư vấn AI) + design partner đã đồng ý ở GĐ2 (tối thiểu 3: 2 phân khúc A, 1 phân khúc B). Chạy bán thủ công. Gán nhãn 300 tín hiệu + 100 câu trả lời. Gửi tay 30 câu trả lời + 10 `warm_outreach` | Top-10 ≥ 6/10 · hit rate ≥ 15% (trả lời) / ≥ 8% (outreach) · ≥ 3 cuộc gọi · 0 sự cố ban · đo được độ chính xác tự phát hiện `Đã đăng`/`Họ phản hồi` theo nguồn · ngưỡng `prd/02-lens.md` §5.3 đã tinh chỉnh |
| **2. Product** | v1 hosted tự phục vụ: hàng đợi + NBA + chụp 1 chạm + outcome tự ghi + pipeline + hiệu quả chi phí + thông báo đẩy + nhật ký sự kiện (PLT-024) + **prior dùng chung (seed từ Cổng 1)** | 10 workspace trả tiền · NBA acceptance ≥ 40% · mở-không-quyết ≤ 30% · ghi tự động ≥ 70% (trên nguồn hỗ trợ) · ý kiến pháp lý chính thức |
| **3. Moat** | Bật bandit kiểu mở lời, lịch hẹn tự ghi (PIP-015), theo dõi câu trả lời còn sống (PIP-010), tích hợp CRM, TikTok/Voz, extension (nếu luật sư đồng ý), B2C giá trị cao | Hit rate cải thiện theo tuần · phụ thuộc nguồn xám < 60% · cost/tenant/day ≤ $0,50 |

**Cổng 1 trượt → sửa bộ chấm và kho chuyên môn/cách soạn lời. Không mở nguồn mới, không thêm tính năng.**

---

## 4. Sổ trạng thái yêu cầu

**Đây là nguồn duy nhất cho trạng thái.** Cột trạng thái trong `prd/*` được **sinh ra từ bảng này** — không sửa tay ở PRD.

### 4.1. Tổng quan

<!-- docs-sync:summary:start -->
| Tầng / lớp | Prefix | Tài liệu | Yêu cầu | chưa có | một phần | đã có | đã kiểm | hoãn | bỏ |
|---|---|---|---|---|---|---|---|---|---|
| Radar | `RAD` | [`prd/01-radar.md`](prd/01-radar.md) | 57 | 52 | 5 | 0 | 0 | 0 | 0 |
| Lens | `LEN` | [`prd/02-lens.md`](prd/02-lens.md) | 19 | 8 | 10 | 1 | 0 | 0 | 0 |
| Pipeline | `PIP` | [`prd/03-pipeline.md`](prd/03-pipeline.md) | 36 | 29 | 6 | 1 | 0 | 0 | 0 |
| Nền tảng | `PLT` | [`prd/04-nen-tang.md`](prd/04-nen-tang.md) | 25 | 15 | 7 | 3 | 0 | 0 | 0 |
| **Tổng** | — | — | **137** | **104** | **28** | **5** | **0** | **0** | **0** |
<!-- docs-sync:summary:end -->

Bảng trên do `node scripts/docs-sync.mjs` sinh từ §4.3 — không sửa tay.

### 4.2. Từ vựng trạng thái — chỉ 6 giá trị

| Giá trị | Nghĩa |
|---|---|
| `chưa có` | Đã duyệt trong PRD, chưa có dòng code nào |
| `một phần` | Có prototype/dòng code chạy được, chưa đủ yêu cầu |
| `đã có` | Đã xây đủ, chưa có bằng chứng kiểm |
| `đã kiểm` | Có bằng chứng kiểm (test, số đo, demo) ghi ở cột Bằng chứng |
| `hoãn` | Cố ý chưa làm, có lý do |
| `bỏ` | Không làm nữa; **ID không được tái sử dụng** |

### 4.3. Sổ

| ID | Tên | Tài liệu | Nhóm | Ưu tiên | Trạng thái | Bằng chứng | Trạng thái gốc |
|---|---|---|---|---|---|---|---|
| RAD-001 | Sản phẩm mới: Product Hunt, GitHub trending/Trendshift, Hacker News (Show HN) | prd/01-radar.md | A | GĐ1 | một phần | `conversation-worker/` (chỉ HN, prototype) | HN: Đã có (worker) |
| RAD-002 | Ai đang đầu tư: tin tuyển dụng (TopCV, ITviec, VietnamWorks — vị trí AI/data/chuyển đổi số), gói… | prd/01-radar.md | A | GĐ1 (tuyển dụng, gọi vốn) · GĐ2 (thầu) | chưa có | — | Chưa có |
| RAD-003 | Sự kiện thị trường: blog/changelog/trang tin của OpenAI, Anthropic, Google, Microsoft, Meta + FP… | prd/01-radar.md | A | GĐ1 | chưa có | — | Chưa có |
| RAD-004 | Tín hiệu cầu: bình luận và bài trong nhóm Facebook công khai (provider), bình luận YouTube, Voz/… | prd/01-radar.md | A | GĐ2 | một phần | `conversation-worker/` | Một phần (worker: YouTube, HN) |
| RAD-005 | Đo lực kéo bổ sung: sao GitHub 7/30 ngày, upvote, thứ hạng trending | prd/01-radar.md | A | GĐ1 | chưa có | — | Chưa có |
| RAD-006 | Mỗi tín hiệu giữ source_id, origin, link gốc, ngày sự kiện | prd/01-radar.md | A | GĐ1 | một phần | — | Một phần |
| RAD-007 | Thêm nguồn = thêm một adapter, không sửa lõi | prd/01-radar.md | A | GĐ1 | một phần | `conversation-worker/` | Prototype (worker) |
| RAD-008 | Thực thể ≠ lần xuất hiện: một sản phẩm/công ty/chủ đề là một *thực thể* | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-009 | Thẻ 2 dòng: "Là gì" (1–2 câu) + dòng thứ hai theo làn: "Nỗi đau" (1 câu, khuôn "X phải … thay vì… | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-010 | Huy hiệu bằng chứng ngay dưới tên: +520★/7 ngày, #8 trending hôm nay, Tuyển 3 vị trí AI, Gọi vốn… | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-011 | Dòng "Hợp với thị trường VN?": Có / Có thể / Chưa rõ + 1 câu lý do | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-012 | coverage: provisional / partial / complete, hiển thị nhãn | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-013 | Chi tiết thẻ: panel bên (desktop) / sheet (mobile): mô tả, thị trường & gọi vốn, tuyển dụng, nhắ… | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-014 | Không hiển thị trường AI nào chưa chạy được cho đa số thẻ (bài học assistantPotential của Disrup… | prd/01-radar.md | B | GĐ1 | chưa có | — | — |
| RAD-015 | Làn Sản phẩm mới | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-016 | Làn Ai đang đầu tư (tuyển dụng, gọi vốn, thầu) | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-017 | Làn Sự kiện thị trường, nhóm theo ngày, tóm tắt 2 đoạn (*điều gì xảy ra* + *hệ quả cụ thể*) | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-018 | Làn Nỗi đau đang lên (§9) | prd/01-radar.md | C | GĐ2 | chưa có | — | — |
| RAD-019 | Sắp xếp: "Nổi bật" (mặc định) · "Mới nhất" | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-020 | "N mới từ lần trước" (pill, không tự chèn làm nhảy trang) | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-021 | Phản hồi 1 chạm trên thẻ: Lưu · Thú vị · Không thú vị | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-022 | Mobile-first: bottom nav, mở thẻ bằng sheet | prd/01-radar.md | C | GĐ1 | chưa có | — | — |
| RAD-023 | Watchlist: theo dõi thực thể (đối thủ, sản phẩm, công ty), ngách, từ khoá | prd/01-radar.md | D | GĐ1 (thực thể, ngách) · GĐ2 (từ khoá, chủ đề cầu) | chưa có | — | — |
| RAD-024 | Tab "Thị trường của tôi": dòng thời gian thay đổi của mọi mục đang theo dõi | prd/01-radar.md | D | GĐ2 | chưa có | — | — |
| RAD-025 | Digest email hằng ngày/hằng tuần, tối đa 5 dòng, chỉ gửi tới email đã xác nhận và chỉ khi có tha… | prd/01-radar.md | D | GĐ1 | chưa có | — | — |
| RAD-026 | Digest Zalo (Zalo OA) | prd/01-radar.md | D | GĐ2 | chưa có | — | — |
| RAD-027 | Cảnh báo tức thì cho sự kiện mạnh của đối thủ trong watchlist (đổi giá, ra tính năng lớn, bị tha… | prd/01-radar.md | D | GĐ2 | chưa có | — | — |
| RAD-028 | Hỏi về tin/sự kiện: drawer với 5 câu gợi ý + ô hỏi tự do | prd/01-radar.md | E | GĐ1 | chưa có | — | — |
| RAD-029 | Báo cáo giả thuyết một trang: nhập một câu → báo cáo gồm *Kết luận chính · Là gì · Nỗi đau · Lập… | prd/01-radar.md | E | GĐ2 | chưa có | — | — |
| RAD-030 | Báo cáo dùng dữ liệu cầu nội bộ (số người nhắc, câu trích ẩn danh, xu hướng) bên cạnh tìm kiếm w… | prd/01-radar.md | E | GĐ2 | chưa có | — | — |
| RAD-031 | Hiển thị tiến trình theo bước có tên, ghi rõ "tiến trình ước lệ" | prd/01-radar.md | E | GĐ2 | chưa có | — | — |
| RAD-032 | Giới hạn miễn phí: ví dụ 3 báo cáo/tháng cho tài khoản, 1 cho khách | prd/01-radar.md | E | GĐ2 | chưa có | — | — |
| RAD-033 | Mỗi thẻ, mỗi chủ đề cầu, mỗi thực thể có trang riêng (URL đọc được, SSR), có trong sitemap | prd/01-radar.md | F | GĐ1 | chưa có | — | — |
| RAD-034 | Ảnh chia sẻ (OG) riêng cho từng thẻ/chủ đề, sinh tự động | prd/01-radar.md | F | GĐ1 | chưa có | — | — |
| RAD-035 | Trang tổng hợp có thể chia sẻ: "Top 5 nỗi đau SME Việt về AI tuần này", "10 sản phẩm AI đang lên… | prd/01-radar.md | F | GĐ2 | chưa có | — | — |
| RAD-036 | Nút chia sẻ Zalo/Facebook/LinkedIn | prd/01-radar.md | F | GĐ1 | chưa có | — | — |
| RAD-037 | Báo cáo giả thuyết mẫu và chế độ chụp màn hình cho marketing | prd/01-radar.md | F | GĐ2 | chưa có | — | — |
| RAD-038 | Dùng ngay không cần tài khoản | prd/01-radar.md | G | GĐ1 | chưa có | — | — |
| RAD-039 | Đăng nhập Google (GĐ1), Zalo (GĐ2), magic link email | prd/01-radar.md | G | GĐ1 / GĐ2 | chưa có | — | — |
| RAD-040 | Mời đăng nhập đúng lúc sắp mất: khi lưu, theo dõi, bật digest, hoặc hồ sơ khách sắp hết hạn | prd/01-radar.md | G | GĐ1 | chưa có | — | — |
| RAD-041 | Chọn ngách + đối thủ trong ≤ 30 giây sau 3 thẻ đầu (bỏ qua được) | prd/01-radar.md | G | GĐ1 | chưa có | — | — |
| RAD-042 | Nút "Xem N người đang hỏi" trên thẻ nỗi đau → danh sách chờ. N = số tài khoản khác nhau (đếm the… | prd/01-radar.md | H | GĐ2 | chưa có | — | — |
| RAD-043 | Danh sách chờ hỏi bắt buộc 2 câu (bán gì, cho ai) và tuỳ chọn: công ty, vai trò, đang tìm khách … | prd/01-radar.md | H | GĐ2 | chưa có | — | — |
| RAD-044 | Chấm đủ chuẩn mỗi người trong danh sách chờ theo *hợp ICP × nỗi đau × mức gấp*, cộng hành vi (bấ… | prd/01-radar.md | H | GĐ2 | chưa có | — | — |
| RAD-045 | Pipeline: hàng đợi quyết định, NBA, soạn lời, outcome, pipeline nhẹ — theo spec prd/03-pipeline.md … | prd/01-radar.md | H | GĐ3 | chưa có | — | — |
| RAD-046 | Nhật ký sự kiện: hiển thị, đã đọc (≥ 1,5 giây), mở chi tiết, phản hồi, theo dõi, chia sẻ, mở dig… | prd/01-radar.md | I | GĐ1 | chưa có | — | — |
| RAD-047 | Dashboard nội bộ: các chỉ số §5.2, tín hiệu mới/ngày theo nguồn, chi phí theo nguồn | prd/01-radar.md | I | GĐ1 | chưa có | — | — |
| RAD-048 | Đo độ trễ giao diện cho hành động > 250 ms | prd/01-radar.md | I | GĐ1 | chưa có | — | — |
| RAD-049 | Bật/tắt từng nguồn bằng cấu hình | prd/01-radar.md | I | GĐ1 | chưa có | — | — |
| RAD-050 | Khuôn thẻ có "Vì sao đáng chú ý", dòng bằng chứng và mục "Tiếp theo là gì" | prd/01-radar.md | J | GĐ1 | chưa có | — | — |
| RAD-051 | Vòng đời tín hiệu 4 nấc theo số nhóm nguồn độc lập | prd/01-radar.md | J | GĐ1 (thực thể) · GĐ2 (chủ đề nỗi đau) | chưa có | — | — |
| RAD-052 | Độ tin cậy bằng chứng tách khỏi điểm làn | prd/01-radar.md | J | GĐ1 | chưa có | — | — |
| RAD-053 | Nguồn Hugging Face cho làn Sản phẩm mới | prd/01-radar.md | J | GĐ1 | chưa có | — | — |
| RAD-054 | Google Trends Việt Nam làm nguồn kiểm chứng | prd/01-radar.md | J | GĐ2 | chưa có | — | — |
| RAD-055 | Doanh nghiệp nhận trang sản phẩm/công ty — cầu nối thứ hai sang Pipeline | prd/01-radar.md | J | GĐ2 | chưa có | — | — |
| RAD-056 | Bộ mẫu chấm chất lượng ~100 thẻ, ≥ 80% đạt mới mở feed công khai | prd/01-radar.md | J | GĐ1 | chưa có | — | — |
| RAD-057 | Chủ đề nỗi đau dựng từ một lần chụp: chỉ hiện số đếm thật, không hiện chuỗi 8 tuần hay "N người đang hỏi", tách khỏi chủ đề minh hoạ, tắt nguồn thì ẩn | prd/01-radar.md | K | GĐ2 | một phần | `prototype/rightly.html` (01/12/2026) | Prototype |
| LEN-001 | Gộp bình luận theo người trong cùng nền tảng | prd/02-lens.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| LEN-002 | Vai trò và tổ chức chỉ khi người đó tự nêu | prd/02-lens.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| LEN-003 | Tổ chức là một loại đối tượng (cùng bảng với người, kind = person \| organization): tên, website,… | prd/02-lens.md | A | **P0** | chưa có | — | Chưa có |
| LEN-004 | Nối người với tổ chức chỉ khi người đó tự nêu nơi làm việc | prd/02-lens.md | A | P1 | chưa có | — | Chưa có |
| LEN-005 | Lịch sử tương tác với đối tượng (đã tiếp cận chưa, kết quả gì) | prd/02-lens.md | A | P0 | chưa có | — | Chưa có |
| LEN-006 | Ghép người giữa các nền tảng chỉ khi họ tự liên kết công khai | prd/02-lens.md | A | P2 | chưa có | — | Chưa có |
| LEN-007 | Không tìm thêm email, số điện thoại cá nhân | prd/02-lens.md | A | P0 | chưa có | — | Chưa có |
| LEN-008 | Chấm điểm theo §5, kèm lý do đọc được | prd/02-lens.md | B | P0 | một phần | `conversation-worker/` | Prototype (worker): có điểm, thiếu lý do |
| LEN-009 | Phân biệt đối thủ đội lốt người hỏi với founder sản phẩm khác nhưng là khách. "Đối thủ" được xác… | prd/02-lens.md | B | P0 | một phần | `conversation-worker/` | Prototype (worker), đang là nhãn chung — phải sửa |
| LEN-010 | Tín hiệu tính bằng code: câu hỏi chưa ai trả lời, cụm me-too, độ nóng theo nhánh, luật cộng đồng | prd/02-lens.md | B | P0 | đã có | `conversation-worker/` | Đã có (worker) |
| LEN-011 | Sinh NBA từ quyết định (taxonomy `prd/03-pipeline.md` §8) | prd/02-lens.md | B | P0 | chưa có | — | Chưa có |
| LEN-012 | Độ tin cậy của quyết định | prd/02-lens.md | B | **P0** (nâng từ P1) | chưa có | — | Chưa có |
| LEN-013 | Mức rủi ro hiển thị: khả năng bị mod xoá, mức độ nhạy cảm của cộng đồng, overlap | prd/02-lens.md | B | **P0** | một phần | — | Một phần (`rules_risk`) |
| LEN-014 | Kết quả kỳ vọng ("kiểu tín hiệu này có ~x% phản hồi"), lấy từ prior + dữ liệu tenant | prd/02-lens.md | B | P1 | chưa có | — | Chưa có |
| LEN-015 | Hạn dùng của quyết định: nhánh nóng (trả lời mới nhất ≤ 2 ngày) hết hạn sau 72 giờ, ấm (≤ 7 ngày… | prd/02-lens.md | B | P0 | một phần | — | Một phần |
| LEN-016 | Từ ngữ người mua dùng (trích nguyên văn, gom theo tần suất) | prd/02-lens.md | C | P1 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| LEN-017 | Phản đối hay gặp | prd/02-lens.md | C | P1 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| LEN-018 | Tổ chức đang nói nhiều / có nhiều sự kiện kích hoạt | prd/02-lens.md | C | P1 | một phần | `demand_signal_agent_v3.html` | Prototype (v3, một phần) |
| LEN-019 | Validator: sổ cái giả thuyết, truy vấn phản chứng, khoảng trống hai phía | prd/02-lens.md | C | P2 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| PIP-001 | 2–3 phương án, bám đúng một chi tiết riêng của người đó, mỗi phương án một kiểu mở lời (§8.2) | prd/03-pipeline.md | A | P0 | một phần | `demand_signal_agent_v3.html` | Prototype (v3): 1 phương án |
| PIP-002 | Cùng ngôn ngữ với bình luận gốc | prd/03-pipeline.md | A | P0 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| PIP-003 | Kiểm tra lặp khuôn trước khi copy: độ giống với câu đã gửi (cả workspace), tỷ lệ kết thúc bằng c… | prd/03-pipeline.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker CLI) |
| PIP-004 | Bắt buộc nói rõ là người làm sản phẩm khi có nhắc sản phẩm | prd/03-pipeline.md | A | P0 | một phần | `demand_signal_agent_v3.html` | Prototype (v3, cần kiểm chứng) |
| PIP-005 | Gợi ý nhắn riêng chỉ mở sau khi người đó phản hồi | prd/03-pipeline.md | A | P0 | chưa có | — | Chưa có |
| PIP-006 | Slot, thời gian nghỉ, giới hạn mỗi ngày theo nền tảng và theo workspace. Giá trị khởi đầu (có ve… | prd/03-pipeline.md | A | P0 | chưa có | — | Chưa có |
| PIP-007 | Kho chuyên môn: các kiểu case_story, resource_share, honest_pitch bắt buộc trích ≥ 1 nội dung th… | prd/03-pipeline.md | A | **P0** | chưa có | — | Chưa có |
| PIP-008 | Trần mỗi thread: tối đa N workspace (mặc định 2) được hiển thị cùng một thread. Suất được giữ kh… | prd/03-pipeline.md | A | **P0** | chưa có | — | Chưa có |
| PIP-009 | warm_outreach: chỉ khi org_score ≥ ngưỡng (`prd/02-lens.md` §5.3) | prd/03-pipeline.md | A | **P0** | chưa có | — | Chưa có |
| PIP-010 | Theo dõi câu trả lời còn sống/bị xoá sau 24 giờ | prd/03-pipeline.md | A | P1 (hạ từ P0; trong beta người dùng khai sự cố) | một phần | `conversation-worker/` | Prototype (worker, Reddit, chạy tay) |
| PIP-011 | Bộ tiêu chí "câu trả lời tốt" và bộ mẫu 100 câu đã chấm tay, dùng để đánh giá mỗi lần đổi prompt… | prd/03-pipeline.md | A | **P0** | chưa có | — | Chưa có |
| PIP-012 | Tự phát hiện Đã đăng bằng cách tìm câu trả lời của người dùng trong lần quét lại, trên các nguồn… | prd/03-pipeline.md | B | **P0** | chưa có | — | Chưa có |
| PIP-013 | Tự phát hiện Họ phản hồi (có người trả lời dưới câu của người dùng) | prd/03-pipeline.md | B | **P0** | chưa có | — | Chưa có |
| PIP-014 | Link theo dõi riêng cho mỗi lời (tuỳ chọn, tắt được cho cộng đồng cấm link) → Click | prd/03-pipeline.md | B | P1 (hạ từ P0) | chưa có | — | Chưa có |
| PIP-015 | Link đặt lịch gắn mã (Google Calendar/Calendly) → Có cuộc gọi | prd/03-pipeline.md | B | P1 | chưa có | — | Chưa có |
| PIP-016 | Ghi tay 1 cú bấm cho phần còn lại: Có cuộc gọi (tới khi có PIP-015), Có deal, Mất, Sai người, sự… | prd/03-pipeline.md | B | P0 | chưa có | — | Chưa có (chỉ có CLI) |
| PIP-017 | Pipeline nhẹ, trạng thái tự chảy từ outcome | prd/03-pipeline.md | B | P0 | chưa có | — | Chưa có |
| PIP-018 | Báo cáo hiệu quả chi phí theo kênh (§5.3): chi phí mỗi cuộc hội thoại = (phí gói phân bổ cho dự … | prd/03-pipeline.md | B | **P0** | chưa có | — | Chưa có |
| PIP-019 | Giá trị deal và lý do thắng/thua (danh sách chọn) | prd/03-pipeline.md | B | P1 | chưa có | — | Chưa có |
| PIP-020 | Ranh giới CRM: mọi trường phải hoặc engine tự điền, hoặc NBA cần đến | prd/03-pipeline.md | B | P0 | đã có | — | Nguyên tắc |
| PIP-021 | Trọng số học = tỷ lệ thành công của segment (đã co về prior chung, không tính dữ liệu của chính … | prd/03-pipeline.md | C | **P0** | một phần | — | Prototype một phần (tenant), prior chưa có |
| PIP-022 | Hai loại segment: segment xếp hạng = persona × loại tín hiệu × nguồn × market (dùng khi chấm điể… | prd/03-pipeline.md | C | P0 | chưa có | — | Chưa có |
| PIP-023 | Thử nghiệm kiểu mở lời: 80% lượt hiển thị đưa kiểu tốt nhất theo trung bình lên đầu, 20% chọn th… | prd/03-pipeline.md | C | P1 (tắt bằng cờ ở beta) | chưa có | — | Chưa có |
| PIP-024 | Học từ bỏ qua có lý do | prd/03-pipeline.md | C | P1 | chưa có | — | Chưa có |
| PIP-025 | Hiển thị bằng chứng học ("kiểu mở lời X có tỷ lệ phản hồi gấp N lần Y ở nhóm Z") | prd/03-pipeline.md | C | P1 | chưa có | — | Chưa có |
| PIP-026 | Setup ≤ 10 phút, có mẫu cho 2 phân khúc beachhead | prd/03-pipeline.md | D | P0 | chưa có | — | — |
| PIP-027 | Bản đồ cộng đồng tự đề xuất: nhóm, fanpage, kênh, nguồn sự kiện | prd/03-pipeline.md | D | P1 (beta dùng **danh sách soạn sẵn** cho 2 phân khúc beachhead, nằm trong PIP-026) | chưa có | — | — |
| PIP-028 | Lấy bù dữ liệu 30 ngày khi setup. Mục tiêu phiên đầu ≥ 10 dòng (mật độ đo ở Cổng 0) | prd/03-pipeline.md | D | P0 | chưa có | — | — |
| PIP-029 | Nạp kho chuyên môn: upload file, dán link, crawl website của chính người bán | prd/03-pipeline.md | D | P0 | chưa có | — | — |
| PIP-030 | Đẩy thông báo tín hiệu reply_now qua Zalo/Telegram/email, có giới hạn để không làm phiền | prd/03-pipeline.md | E | P0 | chưa có | — | — |
| PIP-031 | Hàng đợi dùng được trên điện thoại (web responsive / PWA) | prd/03-pipeline.md | E | P0 | chưa có | — | — |
| PIP-032 | Bot Zalo/Telegram vừa nhận forward (PLT-011a) vừa gửi thông báo (PIP-030) | prd/03-pipeline.md | E | Gộp vào PLT-011a + PIP-030 (không tính là P0 riêng) | chưa có | — | — |
| PIP-033 | Webhook khi có outcome mới | prd/03-pipeline.md | F | P1 | chưa có | — | — |
| PIP-034 | Đồng bộ đối tượng và deal sang HubSpot / Pipedrive | prd/03-pipeline.md | F | P1 | chưa có | — | — |
| PIP-035 | Xuất sự kiện có UTM sang công cụ phân tích của khách | prd/03-pipeline.md | F | P1 | chưa có | — | — |
| PIP-036 | API/MCP | prd/03-pipeline.md | F | P2 | chưa có | — | — |
| PLT-001 | Tìm điểm vào ở cả bài đăng lẫn bình luận | prd/04-nen-tang.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker): HN, X; Reddit/YouTube mới ở mức bài/video |
| PLT-002 | Lọc nhanh bằng LLM | prd/04-nen-tang.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| PLT-003 | Bung đủ cây bình luận (Facebook, YouTube, TikTok, Voz qua provider) | prd/04-nen-tang.md | A | P0 | chưa có | — | Chưa có cho nguồn VN |
| PLT-004 | Quét lại sau 6/24/72 giờ (nguồn Xanh) hoặc 24/72 giờ (nguồn Xám) | prd/04-nen-tang.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| PLT-005 | Đọc luật cộng đồng (nội quy nhóm/subreddit) và gắn mức rủi ro | prd/04-nen-tang.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker), Reddit only |
| PLT-006 | Nhóm Facebook công khai qua provider, không đăng nhập (tầng 🟠) | prd/04-nen-tang.md | A | **P0** | chưa có | — | Chưa có, chờ Cổng 0 |
| PLT-007 | Fanpage của chính người bán qua Graph API (tầng 🟢) | prd/04-nen-tang.md | A | **P0** | chưa có | — | Chưa có |
| PLT-008 | Fanpage công khai (đối thủ, KOL) qua PPCA | prd/04-nen-tang.md | A | P1 (hạ từ P0 để thu phạm vi beta; vẫn **nộp App Review ngay** ở Cổng 0) | chưa có | — | Chưa có |
| PLT-009 | YouTube (API chính thức, tầng 🟢) và TikTok (provider, 🟠): bình luận dưới video theo chủ đề | prd/04-nen-tang.md | A | P0 (YouTube) · P1 (TikTok) | một phần | `conversation-worker/` | Adapter YouTube có trong worker, chưa có truy vấn VN |
| PLT-010 | Sự kiện kích hoạt: tin tuyển dụng, gói thầu công khai, doanh nghiệp mới, tin gọi vốn | prd/04-nen-tang.md | A | **P0** (tuyển dụng) · P1 (thầu, còn lại) | chưa có | — | Chưa có |
| PLT-011 | Chụp 1 chạm: (a) forward cho bot Zalo/Telegram, (b) chia sẻ từ điện thoại (PWA share target), (c… | prd/04-nen-tang.md | A | **P0** (a, c) · P1 (b) | một phần | `demand_signal_agent_v3.html` | (c) Prototype (v3) |
| PLT-012 | Extension "đọc khi bạn lướt": tô sáng tín hiệu trên trang người dùng đang xem, 1 chạm đưa vào hà… | prd/04-nen-tang.md | A | P1, **chờ ý kiến luật sư** (Q7) | chưa có | — | Chưa có |
| PLT-013 | Voz, Tinhte, Viblo; HN giữ làm đường sống không phụ thuộc provider | prd/04-nen-tang.md | A | P1 | một phần | `conversation-worker/` (chỉ HN; Voz/Tinhte/Viblo chưa có) | HN: Đã có (worker) |
| PLT-014 | Gắn market, lang, source_id, source_tier (green/grey/capture), origin, license_note cho mọi tín … | prd/04-nen-tang.md | A | P0 | chưa có | — | Chưa có |
| PLT-015 | Giữ link nguồn và câu trích để kiểm tra được | prd/04-nen-tang.md | A | P0 | đã có | `conversation-worker/` | Đã có (worker) |
| PLT-016 | Kill switch cho từng nguồn bằng cấu hình | prd/04-nen-tang.md | A | **P0** | chưa có | — | Chưa có |
| PLT-017 | Ứng dụng web host, có đăng nhập, lưu trữ bền vững, multi-tenant | prd/04-nen-tang.md | B | **P0** | chưa có | — | **Chưa có, đây là khoảng cách lớn nhất** |
| PLT-018 | Chi phí LLM/dữ liệu mỗi tenant trong trần | prd/04-nen-tang.md | B | P0 | chưa có | — | Chưa có |
| PLT-019 | Trạng thái ghi nguyên tử, chạy lại không tạo bản trùng | prd/04-nen-tang.md | B | P0 | đã có | `conversation-worker/` | Đã có (worker) |
| PLT-020 | Vòng đời dữ liệu: văn bản gốc từ nguồn Xám, tiêu đề thread và nội dung capture tự xoá sau 30 ngà… | prd/04-nen-tang.md | B | **P0** | chưa có | — | Chưa có |
| PLT-021 | Xử lý yêu cầu xoá dữ liệu của chủ thể trong ≤ 72 giờ, có theo dõi trạng thái và cảnh báo sắp quá… | prd/04-nen-tang.md | B | **P0** | chưa có | — | Chưa có |
| PLT-022 | Dashboard nội bộ: phụ thuộc nguồn xám, sức khoẻ actor, chi phí theo nguồn | prd/04-nen-tang.md | B | P0 | chưa có | — | Chưa có |
| PLT-023 | Không bao giờ yêu cầu, lưu, hay dùng thông tin đăng nhập mạng xã hội của khách | prd/04-nen-tang.md | B | P0 | đã có | — | Nguyên tắc |
| PLT-024 | Nhật ký sự kiện hàng đợi: served, opened, accepted, skipped, expired kèm phiên, thứ hạng, làn — … | prd/04-nen-tang.md | B | **P0** | chưa có | — | Chưa có |
| PLT-025 | Go/no-go pháp lý trước MỌI lần thu thập nguồn Xám, kể cả spike Cổng 0: ý kiến sơ bộ của luật sư,… | prd/04-nen-tang.md | B | **P0** | chưa có | — | Chưa có |

---

## 5. Thứ tự thi công trong mỗi giai đoạn

### 5.0. Alpha nội bộ — CPO dùng hằng ngày (trước beta)

**Trạng thái: chưa triển khai** (chỉ đạo CPO 30/11/2026). Làm **prototype app hoàn chỉnh có thể tương tác trước**; lát A0–A4 chỉ bắt đầu khi CPO duyệt prototype. Prototype đã mô phỏng trải nghiệm alpha (lô 1, 30/11/2026): 2 dự án, ngày mô phỏng, vòng Zalo "Trả lời ngay", dán link / forward bot, dashboard 6 tiêu chí bên dưới ở tab Hiệu quả.

**Mục tiêu:** một ứng dụng RIGHTLY chạy **dữ liệu thật** trên stack đích, CPO là người dùng duy nhất. Nếu sau 2 tuần CPO vẫn dùng hằng ngày thì mới mời beta. Đây là bản dựng đầu tiên trên stack đích (prototype first, C4); code `conversation-worker/` chỉ dùng làm tham chiếu.

**Đã chốt (CPO, 30/11/2026):** hai dự án trong một workspace — (1) bán RIGHTLY, (2) sản phẩm AI ở công việc chính · deploy cloud + PWA trên điện thoại · nguồn xanh + dán link + crawl nhóm Facebook công khai qua provider (tầng Xám, giữ rào chắn ở `prd/04-nen-tang.md`) · LLM: FPT AI DeepSeek-V4.1-Flash.

**Tiêu chí "xứng đáng mời beta"** (CPO tự đo trên dashboard alpha):

| Chỉ số | Ngưỡng trong 2 tuần liên tiếp |
|---|---|
| Ngày mở app | ≥ 5/7 ngày mỗi tuần |
| Radar: thẻ CPO thấy "đáng đọc" (bấm Thú vị, hoặc chấm trên trang công ty) | ≥ 50% số thẻ đã chấm |
| Pipeline: việc mỗi dự án | ≥ 10/tuần |
| NBA được chấp nhận | ≥ 40% |
| Hội thoại thật (cả hai dự án) | ≥ 2/tuần |
| Chi phí vận hành | ≤ $5/ngày (LLM + provider + hosting) |

**Lát thi công** (mỗi lát ra bản chạy được, kiểm bằng ảnh chụp 390 px và 1440 px):

| Lát | Việc | Cần từ CPO |
|---|---|---|
| **A0. Nền móng** | `app/`: Next.js + TypeScript, Postgres 16 + pgvector (Docker khi dev), pg-boss worker, schema lõi, đăng nhập một người, khung PWA theo D11 (Trang chủ · Tìm · Việc · Thị trường · Digest), giao diện theo token của `prototype/rightly.html` | — |
| **A1. Radar thật** | Adapter HN, GitHub, Hugging Face, RSS tin VN · enrich thẻ bằng LLM · điểm "Nổi bật", nhóm nguồn, vòng đời · feed, chi tiết, theo dõi · nút "Thú vị" trên thẻ làm tín hiệu "đáng đọc" | `FPT_API_KEY` |
| **A2. Pipeline thật** | Thiết lập 2 dự án · thu hội thoại YouTube + HN + **dán link/văn bản** · Lens chấm bằng code + nhãn LLM · NBA, 2–3 lời soạn, kiểm tra nói rõ danh tính và lặp khuôn · hàng đợi, kết quả, pipeline | Khoá YouTube Data API · mô tả offer dự án 2 |
| **A3. Facebook + chủ đề nỗi đau** | Crawl nhóm công khai qua provider, trần ngân sách/ngày, kill switch · gom chủ đề nỗi đau theo tuần · sự kiện tuyển dụng | Tài khoản provider + danh sách nhóm |
| **A4. Lên mây** | VPS Singapore, Docker Compose (web + worker + DB), sao lưu · cài PWA + Web Push cho "Trả lời ngay" · dashboard chi phí và chỉ số alpha | Tài khoản VPS · đồng ý chi phí |

Zalo OA, digest email, đăng nhập Google và nhiều người dùng **để sau alpha**.

### 5.1. Giai đoạn 1 — Radar cung (đang làm)

Làm **đủ phạm vi GĐ1** ở §2, không cắt lát phát hành (quyết định 30/11/2026). Thứ tự dưới đây theo phụ thuộc kỹ thuật ([`kien-truc/02-radar.md`](kien-truc/02-radar.md) §16.1); khối sau bắt đầu khi khối trước chạy được, không chờ hoàn thiện. Prototype first: mỗi khối ra bản chạy được trước, làm chắc sau.

| Khối | Việc | Yêu cầu | Phải chốt trước khi bắt đầu |
|---|---|---|---|
| **1. Hợp đồng dữ liệu** | Schema Radar (`entity`, `occurrence`, `card`, `metric_snapshot`, khoá idempotency) · kiểm thử "chạy lại" và "thiếu dữ liệu" | RAD-006 · RAD-008, RAD-012 | — |
| **2. Nội dung** | Adapter HN, GitHub/Trendshift, Hugging Face, RSS sự kiện, RSS startup VN, Product Hunt (theo D4) · enrich + score + coverage · nhóm nguồn, vòng đời, độ tin cậy bằng chứng · occurrence · adapter tuyển dụng + gọi vốn · bộ mẫu chấm chất lượng | RAD-001–RAD-003, RAD-005, RAD-007 · RAD-009–RAD-011, RAD-014 · RAD-050–RAD-053 · RAD-056 | D4 (Product Hunt) · `kien-truc/02-radar.md` §17 #1 (danh sách RSS VN), #2 (tuyển dụng: provider hay crawl) |
| **3. Đọc** | Feed "Nổi bật"/"Mới nhất" + bộ lọc · trang SSR + sitemap + OG · chi tiết thẻ · nhật ký sự kiện · reaction | RAD-015–RAD-017, RAD-019–RAD-022 · RAD-013 · RAD-033, RAD-034 · RAD-046 | §17 #7 (slug) · D7 (tên miền) trước khi bật sitemap/OG ở production · **RAD-056 đạt ≥ 80% trước khi mở feed công khai** |
| **4. Giữ chân** | Guest + Google + gộp tài khoản · watchlist (thực thể, ngách) · digest email kèm mục "Nỗi đau tuần này" · Hỏi · onboarding · chia sẻ + mã giới thiệu · dashboard nội bộ · bật/tắt nguồn | RAD-038–RAD-041 · RAD-023, RAD-025 · RAD-028 · RAD-036 · RAD-047–RAD-049 | D7 (tên miền) trước khi gửi email thật (SPF/DKIM) |

**Phân phối GĐ1** — người phụ trách: **CPO**. Mục tiêu là cổng mở GĐ2 (500 người đăng ký digest đã xác nhận). Đo số người đọc mới mỗi tuần theo kênh (mã giới thiệu RAD-036 + UTM) trên dashboard nội bộ (RAD-047). SEO là kênh chậm, không được tính là kế hoạch phân phối chính.

### 5.2. Giai đoạn 3 — Pipeline

Sau review, PRD có **57 dòng yêu cầu P0** (58 nếu tách PLT-010, PLT-011 theo từng phần) (đã hạ PLT-008, PIP-014, PIP-010, PIP-027, PIP-023 xuống P1, gộp PIP-032, thêm PLT-024, PLT-025). Đây vẫn là phạm vi lớn, nên P0 được **xây theo cổng**, không cùng lúc:

| Đợt | Phải xong trước | Nhóm yêu cầu P0 |
|---|---|---|
| **0** | Cổng 0b (spike) | PLT-025 (go/no-go pháp lý sơ bộ cho nguồn spike) |
| **1** | Cổng 1 (chạy bán thủ công cho tenant 0 + design partner) | PLT-001–PLT-006, PLT-009, PLT-010 (tuyển dụng), PLT-011a/c, PLT-014–PLT-016 · LEN-001–LEN-003, LEN-007 · LEN-008–LEN-011, LEN-015 · PIP-001–PIP-004, PIP-007, PIP-011 · PLT-019, PLT-020, PLT-023, PLT-025 (mở rộng cho design partner) |
| **2** | Cổng 2 (tự phục vụ) | PLT-007 · LEN-005 · LEN-012, LEN-013 · PIP-005, PIP-006, PIP-008, PIP-009 · PIP-012, PIP-013, PIP-016–PIP-018, PIP-020 · PIP-021, PIP-022 · PIP-026, PIP-028, PIP-029 · PIP-030, PIP-031 · PLT-017, PLT-018, PLT-021, PLT-022, PLT-024 |

Mỗi yêu cầu P0 có tiêu chí nghiệm thu trong ticket trước khi bắt đầu đợt của nó. Thêm P0 mới phải bỏ hoặc hạ một P0 khác.

---

## 6. Quyết định chờ và tiêu chí dừng

### 6.1. Quyết định chờ

| # | Câu hỏi | Trả lời khi nào |
|---|---|---|
| D1 | Ngách thứ hai sau AI/automation | Trong GĐ2 |
| D2 | Digest mặc định hằng ngày hay hằng tuần | Khi A/B ở GĐ1 đủ mẫu |
| D3 | Tầng 02 (Lens) là phần của tầng 03 hay sản phẩm riêng có tên riêng; kèm sửa hợp đồng `PRD.md` §3: "Radar → Lens" (kiến trúc nói Lens đọc `signal` của nền tảng, không đọc bảng Radar) và "Pipeline → Radar" (chưa có yêu cầu RAD nào tiêu thụ rating) | Trước GĐ3 |
| D4 | Product Hunt cấm thương mại: xin phép, đổi nguồn, hay bỏ | Trước khi viết adapter PH |
| D5 | Định giá VND cuối cùng (990k / 2.490k / 5.900k là đề xuất) | Sau 10 design partner |
| D6 | Có mở phía buyer (scouting) không, và khi nào. Gói "Nhà đầu tư dò startup" (`prd/07` §7) thuộc D6 (CPO, 01/12/2026) | Sau khi corpus đủ mật độ |
| D7 | Tên miền (và subdomain cho Radar) — **pending** (CPO, 30/11/2026) | Trước khi bật sitemap/OG ở production và gửi digest thật (§5.1 khối 3–4); dev/staging không bị chặn |
| ~~D8~~ | ~~Thêm bộ mẫu chấm tay ~100 thẻ~~ — **đã chốt 30/11/2026, thành RAD-056** | Xong |
| D9 | Đổi chỉ số vận hành "≥ 20 occurrence mới/ngày" thành "thẻ có điểm mỗi làn mỗi ngày" (kiến trúc ước tính ~300 entity mới/ngày, nên 20 gần như luôn đạt) | Trước khi đo cổng mở GĐ2 |
| D10 | Google Trends API (alpha): có được cấp quyền không, và lượng tìm ở Việt Nam cho từ khoá B2B ngách có đủ để kiểm chứng không. Nộp đơn ngay; nếu không được cấp hoặc dữ liệu bằng 0 thì RAD-054 chuyển `hoãn` và bỏ nhóm `search` khỏi điều kiện vòng đời | Trước khối "Corpus cầu" của GĐ2 |
| ~~D11~~ | ~~Radar và Pipeline là một ứng dụng hay hai?~~ — **đã chốt 30/11/2026 (CPO): một ứng dụng, "tín hiệu chính là việc"** (theo mô hình Reddit Pro, bằng chứng [`research/R08`](research/R08-kien-truc-ung-dung-doi-thu.md)). Không có sản phẩm hay app Pipeline riêng. ~~Gói trả phí biến chủ đề/thực thể trên Radar thành việc (người khớp offer, lời soạn sẵn, nút "Theo đuổi") và thêm mục "Việc của tôi" (hàng đợi · pipeline · hiệu quả · thiết lập).~~ — thay bằng (01/12/2026): giao diện là tab **Cơ hội** (thẻ 5 câu, Mang đi / Bỏ qua, trạng thái tự suy ra và giấu khỏi màn hình) và **Hỏi RIGHTLY**, theo [`prd/05-co-hoi-va-hoi-rightly.md`](prd/05-co-hoi-va-hoi-rightly.md). Người dùng miễn phí thấy một thẻ ví dụ cấp công ty và số đếm; danh tính người cụ thể chỉ có ở tầng 03. Điều hướng 4 tab đã chừa chỗ cho Cơ hội để GĐ3 không phải chuyển đổi | Xong |

### 6.2. Tiêu chí dừng (kill criteria)

| # | Tiêu chí | Ngưỡng | Hệ quả |
|---|---|---|---|
| K1 | % quyết định có outcome sau 90 ngày beta | < 30% | Dừng bán "vòng học"; chỉ bán quyết định + đo lường |
| K2 | Chi phí dữ liệu / quyết định | > $0,50 | Cắt nguồn grey hoặc đổi đơn vị bán |
| K3 | Tắt Facebook → hàng đợi có trống? | Trống | Chưa được ra mắt |
| K4 | % tài khoản dùng ≥ 2 tầng sau 6 tháng | < 40% | Sản phẩm đang là ba tool ghép — cắt một tầng |
| K5 | WTP của 10 design partner | < 990.000₫/tháng | Trần giá thật thấp hơn giả thuyết — đổi phân khúc |
| K6 | Chất lượng tiếng Việt so với đối thủ VN (10 từ khoá) | Không hơn | Moat ngôn ngữ không tồn tại — đổi sang "pháp lý + outcome" |

Nguồn các ngưỡng: [`research/R05`](research/R05-chien-luoc-swot-pestel.md) §7.

---

## 7. Nhật ký

| Ngày | Thay đổi |
|---|---|
| 29/11/2026 | Chuẩn hoá ID lần một: `RAD-nnn` / `PIP-nnn` + sổ `ROADMAP.md` + script đồng bộ |
| 29/11/2026 | Tách tầng: đặt tên tầng 02 là **Lens**; bốn bộ ID `RAD`/`LEN`/`PIP`/`PLT` |
| 30/11/2026 | Tái cấu trúc tài liệu: root còn ba tài liệu chính (PRD / Roadmap / Kiến trúc); sổ trạng thái hợp nhất vào tài liệu này |
| 30/11/2026 | Review CPO trước implement. Quyết định: làm đủ GĐ1, không cắt lát · digest có mục "Nỗi đau tuần này" biên tập tay · cổng digest đo tỷ lệ bấm · prototype first, được viết lại toàn bộ · CPO phụ trách phân phối · tên miền pending (D7). Thêm §5.1, D7–D9; §4.1 do script sinh; sửa RAD-001, PLT-013 và ID cũ trong sổ; cổng GĐ3 và Cổng 1 không còn đếm trùng design partner |
| 30/11/2026 | Brainstorm discovery × intelligence (CPO duyệt): thêm RAD-050–RAD-056 (khuôn thẻ có bằng chứng, vòng đời tín hiệu theo nhóm nguồn độc lập, độ tin cậy bằng chứng, Hugging Face, Google Trends kiểm chứng, doanh nghiệp nhận trang, bộ mẫu chấm chất lượng). D8 đóng thành RAD-056; thêm D10. Không đổi ID và số mục cũ |
| 30/11/2026 | Chốt D11 — một ứng dụng: Pipeline là lớp hành động gắn vào thẻ Radar, không phải app riêng (research R08). Gộp hai prototype thành `prototype/rightly.html` |
| 30/11/2026 | Thêm §5.0 Alpha nội bộ: CPO dùng hằng ngày trên dữ liệu thật trước khi mời beta; 5 lát A0–A4, tiêu chí "xứng đáng mời beta". Cùng ngày: hoãn triển khai, làm prototype app hoàn chỉnh trước |
| 30/11/2026 | Prototype `rightly.html`: lô 1 mô phỏng alpha (2 dự án, ngày mô phỏng, vòng Zalo "Trả lời ngay", dán link / forward bot, PIP-011, PIP-022, LEN-001, PLT-018, PLT-021, dashboard 6 tiêu chí); lô 2 Radar GĐ2: báo cáo giả thuyết RAD-029–032 + mẫu và chế độ chụp RAD-037, trang tổng hợp chia sẻ được RAD-035. Trạng thái các ID giữ "chưa có" vì đây là prototype, chưa phải bản dựng |
| 30/11/2026 | Prototype: lô hành trình còn thiếu — vòng digest buổi sáng (RAD-025), cài PWA + quyền thông báo (PIP-030), tự đóng "Không phản hồi" sau 14 ngày (PIP §6 bước 10–11), dòng hết hạn, hàng đợi rỗng, chạm trần chi phí (PLT-018). Còn để sau: bảng giá + thanh toán (trước beta), extension / chia sẻ từ điện thoại và kết nối fanpage (alpha thật) |
| 30/11/2026 | Prototype `rightly.html` thiết kế lại UX (CPO chọn giữ bản đầy đủ, bỏ nhánh gọn): lô 1 tách console nội bộ + gom công cụ mô phỏng vào nút "Prototype", bỏ dấu vết tiến độ (ID yêu cầu, GĐ, design partner, ngân sách provider); lô 2 IA 4 tab, Hôm nay có khối "Liên quan tới bạn", Việc một danh sách, Bản tin sáng thành trang con của Theo dõi, cài đặt về menu tài khoản; lô 3 thẻ gọn và sheet 4 khối; lô 4 thiết lập một màn 3 câu, Radar hỏi "Sản phẩm của bạn" thay cho chọn ngách, đổi từ ngữ nội bộ sang lời thường |
| 30/11/2026 | CPO chốt sau phản biện outside voice: Việc → **Cơ hội** (thẻ 5 câu, Mang đi, trạng thái tự suy ra và giấu), Khám phá → **Hỏi RIGHTLY** (agent nghiên cứu: dữ liệu riêng trước, mỗi ý có nguồn, Ủng hộ / Bác bỏ / Chưa đủ dữ liệu). **Bỏ North Star khỏi hệ thống**: CPO tự kiểm chứng. Hợp đồng ở `prd/05-co-hoi-va-hoi-rightly.md`; prototype trước, PRD viết lại sau |
| 30/11/2026 | Prototype theo `prd/05`: lô A tab Cơ hội (thẻ 5 câu, Mang đi, dòng lịch sử tự suy ra, RIGHTLY đã học được); lô B tab Hỏi RIGHTLY (agent nghiên cứu mô phỏng trên dữ liệu chủ đề / công ty có sẵn: kế hoạch → chạy nền → báo cáo có nguồn, tỷ lệ nguồn riêng / web, giả thuyết theo dõi có ngưỡng). Khớp dữ liệu chặt: không đủ từ đặc trưng thì trả "Chưa đủ dữ liệu", người dùng bỏ chọn được dữ liệu không liên quan trong kế hoạch |
| 30/11/2026 | Prototype `rightly.html` chạy **dữ liệu thật** mặc định (CPO chọn: persona chính RIGHTLY, tên thật như trên nguồn, chỉ nguồn tin doanh nghiệp/gọi vốn/ra mắt + tuyển dụng). 17 tin kiểm chứng có link, 4 Cơ hội cấp công ty (CMC Clex, RateGain, khách của MatchaTalent, Mini AI). Ẩn chủ đề nỗi đau, cơ hội cấp người, câu trích vì chưa bật nguồn cộng đồng; Hỏi RIGHTLY không bịa ý web, nói "Chưa đủ dữ liệu" khi không có tin. Bỏ case study chưa có thật khỏi lời soạn. Sửa tách từ của agent (giữ dấu tiếng Việt, "đ" không bị xoá) |
| 01/12/2026 | Sửa dữ liệu thật theo outside voice: thay 4 cơ hội ngoài nhóm khách (CMC, RateGain, khách MatchaTalent, Mini AI) bằng 5 công ty AI/SaaS Việt đang tuyển đội bán (Innotech, FoxAI, Global Technology Solutions, BEST Logistics Technology, Vietmap LBS); sửa dữ kiện (ngày Mini AI, TECHFEST 200–300 triệu USD, Base.vn 17/9), gắn nhãn bài PR và "Suy ra"; lời soạn chỉ mời dùng thử, không hứa dữ liệu chưa có. Hỏi RIGHTLY: kho và lượt tách theo chế độ, lượt reset theo tháng, tin báo chí/tuyển dụng tính là nguồn thứ cấp (không phải "dữ liệu riêng"), kiểm chứng giả thuyết chỉ ra Ủng hộ / Bác bỏ / Chưa đủ dữ liệu. Băng "dữ liệu chụp 30/11/2026" |
| 01/12/2026 | Hợp đồng `prd/06-quan-tri-va-nguon-du-lieu.md` (0.1 → outside voice → 0.3 theo chỉ đạo CPO: mở tối đa, chỉ khoá 10 điều không thể thương lượng). Prototype trang quản trị `#qt` thay console `#admin`: sổ nguồn dạng bản khai, vòng đời và ba công tắc, phiên bản có diff và luật trường nhận dạng, chạy thử xem trước (thô đã che → chuẩn → thẻ), agent tích hợp mô phỏng (sinh code kết nối, từ chối nguồn cần đăng nhập hay địa chỉ nội bộ), thư viện kết nối, khớp công ty, sổ pháp lý, nhật ký bất biến; gom mục cũ |
| 01/12/2026 | Thử nguồn X qua Apify: actor `kaitoeasyapi/twitter-x-data-tweet-scraper` (build 1.1.178, LIMITED_PERMISSIONS, không đăng nhập; `apidojo/tweet-scraper` bị giới hạn 10 tweet ở gói Free nên để làm đường dự phòng). Một lần chạy 6 truy vấn: 100 tweet, $0,014, đã xoá dataset trên Apify; khoảng 60% là nhiễu (crypto, chính trị, chiến dịch quảng bá), chọn tay 9 tweet lên feed với link, ngày và câu trích gốc. Script `scripts/x-apify-fetch.mjs` và `scripts/x-import.mjs`; nguồn `s-x` hiện trong trang quản trị ở trạng thái chạy thử, chưa chạy theo lịch (chờ duyệt pháp lý, điều #3). |
| 01/12/2026 | Thử thêm 5 nguồn, mỗi nguồn một lần chạy thật, chọn tay rồi nhập qua `scripts/ext-import.mjs` (khối `RIGHTLY_EXT`, trang quản trị tự sinh bản khai, trạng thái chạy thử): **Đấu thầu** (Báo Đấu thầu; muasamcong bắt buộc reCAPTCHA nên không tự động) 116 thông báo → 5 tin; **VietnamWorks** (API công khai, lọc ngành IT Software/SaaS + nhóm Sales/Marketing; ITviec 403) 48 tin → 7 công ty; **Reddit** (apify/reddit-scraper, $0,348) 84 bài → 3 chủ đề Nỗi đau thật, tách khỏi TOPICS vì không có chuỗi 8 tuần; **G2** (azzouzana/g2-scraper, $0,05) 30 đánh giá ≤ 3 sao → 3 tin than phiền về Apollo, HubSpot, ZoomInfo; **Meta Ad Library** (apify/facebook-ads-scraper, $0,435) 73 quảng cáo → 6 nhà quảng cáo SaaS. Tổng Apify hôm nay ≈ $0,85. |
| 01/12/2026 | Prototype: màn chờ thiết lập Cơ hội không còn ghi cứng "3 nguồn". Danh sách nơi Cơ hội đọc ở chế độ dữ liệu thật thêm VietnamWorks và quảng cáo đang chạy (Meta Ad Library) khi có dữ liệu, nên màn chờ ghi "Đang đọc 4 nguồn tin công khai" kèm tên từng nguồn; trạng thái đã lưu được bổ sung nguồn mới, không đổi lựa chọn cũ. |
| 01/12/2026 | Outside voice (DeepSeek V4.1 Flash, neo-fci) review 6 nguồn mới: 22 phát hiện, Claude kiểm lại từng điểm rồi sửa. **Đã sửa:** quảng cáo không còn hạn tự đặt (ngày tin = mẫu mới nhất, cơ hội chỉ khi ≤ 30 ngày → Cogover, Sunteco thành tin); G2 không lên feed (link chưa kiểm được, điều #2); VietnamWorks, Meta Ad Library, cơ hội từ tin tuyển dụng hạ tầng Xám; câu trích ≤ 300 ký tự; mỗi tin mang `origin`/`source_tier`/`license_note`; sửa tên "Ngân hàng Chính sách xã hội", dịch "offer", gắn "Suy ra" cho Retriever, nhãn ngôn ngữ tweet, câu trích Reddit, bỏ EmeSoft khỏi Cơ hội; số ước lượng của người biên tập được ghi nhãn; script: regex SĐT có dấu chấm/gạch, xoá dataset trong `finally`, ghi `input_sent`, tender lọc chưa hợp lệ / không ngày / > 30 ngày, vnw đếm số bị lọc, bản thô Reddit/G2 bỏ tên người viết; tài liệu sửa tổng chi Apify ≈ $0,87 (X có 3 lần chạy), bỏ "~60% nhiễu" chưa đo. **Chưa làm (trước khi chạy theo lịch):** job xoá bản thô sau 30 ngày, ý kiến pháp lý từng nguồn Xám, bộ lọc nhiễu bằng AI, allow-list trang quảng cáo, trần chi phí tháng khớp nhịp chạy. |
| 01/12/2026 | Tài liệu (đề xuất 0.1, chưa làm vào prototype): `kien-truc/04-du-lieu-da-nguon.md` chuẩn hoá dữ liệu đa nguồn thành 5 lớp (phong bì thô → bản ghi nguồn → sự kiện có kiểu → thực thể → câu chuyện), tách nhà cung cấp / connector / nguồn, ánh xạ là dữ liệu, danh mục có phiên bản, lớp ghi đè, chạy lại, dấu vết, cổng chất lượng; mục tiêu: đổi nhà cung cấp, thêm nguồn, thêm kiểu sự kiện, sửa câu chữ, thêm trường hợp dùng đều chỉ chạm một chỗ cấu hình. `prd/07-feed-va-goi-su-dung.md`: feed lắp từ sự kiện qua mẫu trình bày, AI chỉ dịch, chọn câu trích, gắn nhãn; danh mục kiểu sự kiện, công thức feed, gói trường hợp dùng. Outside voice (DeepSeek V4.1 Flash, neo-fci): 24 phát hiện, Claude kiểm từng điểm với code và tài liệu, sửa cả 24 vào bản 0.2. Chính: mọi lớp mang `owner_tenant_id` và lọc như `01-nen-tang` §2.1; `event_type` = `signal.kind`, chủ thể giữ `subject_party_id`, `event_id` không chứa slug; bản ghi nguồn chỉ thêm, khoá có `mapping_version`, văn bản gốc vẫn xoá sau 30 ngày; che PII là bước cố định của connector; connector là tầng dưới adapter; `occurrence` giữ nguyên làm đơn vị lưu và đo, câu chuyện chỉ gom khi hiển thị, `story_id` xác định theo tuần; luật Cơ hội có một chủ sở hữu; `tender_award`, `complaint` ghi "chờ nguồn"; tách phần tối thiểu cho prototype. `docs-sync` kiểm thêm `prd/05`–`07` và `kien-truc/04` (bắt được ở `prd/06` một mã yêu cầu PLT chưa có trong sổ, đã sửa câu). Bảng xung đột (§11) liệt kê 9 chỗ cần sửa khi CPO duyệt. |
| 01/12/2026 | Làm bước 1–4 của `kien-truc/04` §10 cho 5 nguồn (Đấu thầu, VietnamWorks, quảng cáo Meta, Reddit, G2; X chưa chuyển). `schemas/` (4 hợp đồng), `config/` (10 kiểu sự kiện, công thức feed, bộ kiểm giọng, 2 gói, 5 bản khai, bản chọn), `scripts/records.mjs` (336 bản ghi, 316 sự kiện, 0 lỗi lược đồ; cách ly 15 thông báo thầu chưa hợp lệ và 2 quảng cáo trùng mã), `scripts/feed-build.mjs` thay `ext-import.mjs`, `scripts/feed-check.mjs`. Thẻ 4 dòng lắp từ mẫu, sheet có bảng dữ kiện, "Liên quan" = "Khớp: <luật của gói>"; không còn đoạn văn viết tay. Độ mạnh sự kiện nay tính bằng luật (một vị trí sales/BD/growth = 2; quản lý, trưởng nhóm, người bán đầu tiên, hoặc ≥ 2 người = 3; trước đây người biên tập đặt 3 cho mọi tin), nên Cơ hội còn 8: K&M (điểm 3,84) và nextX (3,0) xuống mức "Chờ" vì dưới ngưỡng 4. Sửa trong lúc làm: Cogover từ 6 thành 5 mẫu quảng cáo (gộp trùng mã), luật độ mạnh trước đó không bao giờ khớp. Outside voice (DeepSeek V4.1 Flash, neo-fci): 4 P1, 8 P2. Đã sửa: che PII ở phong bì thô, cổng PII mọi trường chữ, cổng ngày đăng ở tương lai, `content_version` giữa các lần chạy, cổng `link_status`, kiểm giọng thư mời, nhãn "Suy ra", gói không khai nhóm khách thì không tạo Cơ hội, `feed-check` tính lại hạn độc lập (5/5 khớp), chủ đề theo gói. Bác: "công thức rút ngắn hạn sai" (ý định là cửa sổ tính từ ngày sự kiện; đổi tên thành `window_days_from_event` cho rõ). **Chưa làm:** ngày chụp prototype (30/11) sớm hơn ngày chạy nguồn (1/12) nên tin đăng 1–2/12 hiện "hôm nay"; gom câu chuyện chéo nguồn; ngày đóng thầu; script fetch tự ghi phong bì và che bản thô; render lại thẻ trong trình duyệt khi sửa mẫu; chuyển nguồn X. |
| 01/12/2026 | CPO duyệt làm hết phần còn lại của bước 1–4. **Ngày chụp** chuyển sang 1/12/2026 (cùng ngày chạy các nguồn): `SNAP` trong `pipeline.mjs` và `TODAY` của prototype ở chế độ dữ liệu thật; tin báo, CareerViet nhập tay 30/11 dời đúng 1 ngày (số ngày +1, hạn Cơ hội −1); băng đầu trang ghi cả hai ngày. **Câu chuyện gom chéo nguồn** theo thực thể đã duyệt trong bản chọn; thẻ thuộc nguồn có sự kiện mạnh nhất, link mỗi bản ghi theo nhãn nguồn của nó. **Nguồn X** chuyển sang sự kiện có kiểu (`social_post`, 100 bản ghi, 100 sự kiện): 9 tweet thành 7 thẻ (3 tweet ChatGPT for Sales gộp một câu chuyện; mã thẻ X giữ tiền tố `xt` qua `id_prefix` để không trùng tin nhập tay `x1`), tiêu đề "@tài khoản nhắc tới <thực thể> trên X", "Liên quan" theo luật gói (đối thủ được nhắc, thị trường); feed còn 45 tin; Cơ hội đang hiện còn 7 (Vietmap LBS xuống "Chờ": tin thành 8 ngày tuổi theo ngày chụp mới, điểm 3,9 < 4). **Mẫu tiêu đề** trong quản trị (`#qt-mau`): sửa phần chữ, xem trước trên tin thật, bộ kiểm giọng chặn lưu, lưu thì dựng lại tiêu đề, "Liên quan", Cơ hội; có "Về mẫu gốc" và dòng nhật ký; khoá `rightly-tpl-real-v1` vào danh sách reset. **Bản thô có phong bì** (opencode, kiểm lại): script fetch che SĐT/email trước khi ghi bản thô và ghi `envelopes-<run>.json`; `scripts/fetch.mjs --source <id>` chạy một cửa; `scripts/test-envelope.mjs` 25 kiểm tra; sửa lỗi che PII bỏ sót từ phần tử thứ 13 (`map` truyền chỉ số vào `depth`); bộ lọc ">30 ngày", "không ngày" của đấu thầu đưa vào bản khai (phép `older_than_days`, tính theo ngày thấy tin), nên đấu thầu còn 50/116 bản ghi, 5 thẻ không đổi. **Ngày đóng thầu:** không làm được — trang tìm kiếm Báo Đấu thầu không có ngày đóng thầu, không có trang chi tiết; ngày đóng thầu chỉ ở muasamcong (reCAPTCHA); ghi vào bản khai, hạn đấu thầu tính ngày đăng báo + 30 ngày. |
| 01/12/2026 | Outside voice (DeepSeek V4.1 Flash, neo-fci) cho đợt trên: 3 P1, 7 P2, 5 P3, Claude kiểm từng điểm. **Đã sửa:** `normalized` của đấu thầu ghi email chưa che (che khi ghi, và che lại bản thô/chuẩn hoá đang có trên máy); bản ghi của nguồn không lên feed (G2) không được gộp vào thẻ nguồn khác (thử bằng bản chọn tạm: bị chặn kèm lý do); `feed-check` dùng một bộ nhớ chung cho mọi nguồn và thêm kiểm "trình duyệt dựng tiêu đề khớp Node" (28/28); bộ so sánh trong trình duyệt khớp `pipeline.mjs`, phép lạ báo lỗi; xem trước và nút Lưu dùng cùng một chuỗi; nút đổi thành "Lưu trên trình duyệt này" kèm "Xuất JSON" để đưa vào `config/event_types.json`, nhật ký ghi trước/sau; một kiểu `request` cho mọi phong bì (`envelopeRequest` ở `apify.mjs`), `sha256`/`stable`/`maskPayload` còn một bản; bản khai `s-x` sinh từ `config/sources/x.json`; câu chuyện phụ của cùng thực thể vào hàng cách ly kèm lý do; ngưỡng ngày đấu thầu trong script đọc từ bản khai; bản chọn gộp mục cùng thực thể (X còn 7 mục, mã `xt1`–`xt7`); biến mẫu dài được cắt thay vì bỏ. **Chưa sửa:** chưa có kiểm tự động cho 5 Cơ hội nhập tay (dữ liệu nằm trong code prototype); tin blog và tweet cùng thực thể vẫn là hai thẻ (prototype đã đánh dấu "có diễn biến mới"). |
| 01/12/2026 | `feed-check` kiểm tự động 5 Cơ hội nhập tay (xr1–xr5): chạy khối dữ liệu của prototype trong vm như trình duyệt (sau khi dời ngày chụp), đối chiếu mỗi Cơ hội với tin CareerViet làm bằng chứng (`item.opp`): có link https thật, tên khớp, số ngày sự kiện = ngày "Cập nhật" theo ngày chụp (bắt dời ngày hai lần hoặc quên dời), hạn = "Hạn" trên tin hoặc không vượt cửa sổ 30 ngày, hạn ≥ 1, tin có dòng "Liên quan" loại khách tiềm năng, thư mời và lý do qua bộ kiểm giọng. Bản thật 5/5 đạt; thử 7 bản sai cố ý (quên dời ngày, dời hai lần, hạn lệch, mất link, cụm cấm, quá hạn, không thuộc nhóm khách): cả 7 đều đỏ, mã thoát 1. Thêm `--html <file>` để kiểm bản khác. |
| 01/12/2026 | Prototype: **gộp tin blog/báo nhập tay và tin từ nguồn (X…) cùng thực thể thành một thẻ.** Bộ dựng `RIGHTLY_REAL` nhóm tin theo thực thể, xâu theo khoảng cách ngày ≤ cửa sổ câu chuyện (`config/feed.json` 30 ngày, hoặc mức riêng của kiểu sự kiện; cùng luật `groupStories`); thẻ dẫn = tin có Cơ hội, rồi điểm cao nhất (Cơ hội giữ nguyên tin làm bằng chứng; hai Cơ hội trong một chuỗi thì không gộp), ngày thẻ = tin mới nhất, link của mọi tin dồn vào mục Nguồn, dòng "Liên quan" của tin gộp chuyển về thẻ dẫn. Thẻ ghi "+N chuyện khác" ngay sau tên nguồn (không bị cắt ở 390px); sheet có mục "Diễn biến khác cùng chủ đề" (từng tin, câu trích, link riêng); trang thực thể có đủ các mốc. Hiện gộp một thẻ: ChatGPT for Sales (bài ra mắt OpenAI 17/11 + 3 tweet) → feed 44 thẻ; HubSpot Prospecting Agent (231 và 6 ngày) và VC Vietnam (152 và 1 ngày) giữ hai thẻ vì cách quá 30 ngày. Sửa thêm lỗi cũ: link tweet trong câu chuyện nhiều tweet đều mang nhãn của tweet dẫn (`@bretonwill`), nay nhãn theo tài khoản của chính tweet. `feed-check` thêm kiểm: không còn hai thẻ cùng thực thể trong cửa sổ, tin gộp có link https và link có trong mục Nguồn, tổng chuyện khớp, không dòng "Liên quan" mồ côi, không Cơ hội mất tin; thử tắt bước gộp thì kiểm báo đỏ. Kiểm: `node --check` từng script, ảnh 1440/390/tối, console sạch, feed-check, test-envelope 25/25, docs-sync. **Thiếu outside voice:** `console-neo-fci/DeepSeek-V4.1-Flash` chạy hai lần đều hết giờ (rớt mạng ~45 phút, rồi "Timed out waiting for response data"), dự phòng `opencode-go/hungerg-free` báo "Model unavailable"; chỉ có Claude tự soát. |
| 01/12/2026 | Outside voice cho đợt gộp thẻ cùng thực thể (chạy lại theo yêu cầu CPO, `console-neo-fci/DeepSeek-V4.1-Flash`, đọc diff): 0 P1, 4 P2, 4 P3, Claude kiểm từng điểm. **Đã sửa:** thẻ gộp ghi ngày của chính tin dẫn và thêm "tin mới nhất N ngày trước" (thẻ vẫn xếp theo tin mới nhất), nhãn "Mới" chỉ theo tin dẫn, điểm là điểm của tin dẫn; dòng "Liên quan" chuyển từ tin gộp sang thẻ dẫn lấy chữ của thẻ dẫn (trước đó tiêu đề thẻ có thể lấy chữ của tin bị gộp); `feed-check` dựng lại chuỗi y như bộ dựng (trước đó chuỗi có 2 Cơ hội không liền kề bị báo đỏ oan; đã thử: tắt gộp → đỏ, 2 Cơ hội trong chuỗi → xanh, không gộp); dòng thời gian trang thực thể giữ nhãn "up" và không vỡ khi tin thiếu nhãn; nhãn link chỉ lấy thuộc tính dạng chữ/số của bản ghi. **Bác:** "+N chuyện khác" lớn hơn số dòng trong mục Diễn biến khác (đếm theo sự kiện, mỗi sự kiện có link trong mục Nguồn, cùng quy ước thẻ câu chuyện đã có); lo `feed-check` lỗi tên biến (đã chạy thật, xanh). |
| 01/12/2026 | Prototype: **tìm kiếm khớp cả nội dung tin**, không chỉ tên thực thể như trước. Khớp tên xếp trước (chuỗi con, như cũ); sau đó khớp nội dung ở đầu từ (gõ "ERP" không khớp "ENTERPRISE") trên tiêu đề, câu trích, nhãn, dữ kiện, mô tả, nhãn link (vd "X · @samsom32450") và nội dung các tin đã gộp vào thẻ. Dòng kết quả ghi "Khớp: <đoạn chữ>" để thấy vì sao ra. Kiểm trên trình duyệt: "samsom32450", "bretonwill", "Gong" (câu trích tweet) → ChatGPT for Sales; "ERP" → 1 kết quả (Global Technology Solutions); "tuyển" → 12; "zzqx" → "Không tìm thấy công ty, sản phẩm hay tin nào khớp". `node --check`, ảnh 390/1440/tối, console sạch. |
| 01/12/2026 | Tài liệu (đề xuất 0.1, chưa làm vào prototype): `research/R09-ux-ba-tab.md` nghiên cứu đối thủ (ChatGPT/Gemini deep research, Consensus, Perplexity, Klue/Crayon; Common Room, Apollo, Unify/UserGems, Superhuman; Owler, Feedly, Google Alerts), hành vi người dùng (trích dẫn làm tăng lòng tin kể cả khi sai, báo nhiều thì bị tắt, tín hiệu chỉ có ở 19–31% công ty mỗi quý, số tỷ lệ trả lời đều tự công bố), Zalo, và hiện trạng ba tab. `prd/08-thiet-ke-ba-tab.md` đề xuất: 7 nguyên tắc chung; Cơ hội chia theo độ gấp, lời soạn ngay trên thẻ, "Để sau", trạng thái xong, hỏi kết quả sau 3 ngày; Hỏi RIGHTLY mẫu điền từ hồ sơ, "RIGHTLY đang có", bản mẫu, báo cáo đếm nguồn mỗi phía, thư viện, hỏi tiếp; Theo dõi đầu trang là "thay đổi từ lần trước", đối thủ đã khai tự được theo dõi, hai nhịp báo, tắt tiếng. 5 quyết định chờ CPO (Q1–Q5). |
| 01/12/2026 | Outside voice cho `prd/08` + R09 (`console-neo-fci/DeepSeek-V4.1-Flash`): 5 P1, 7 P2, 4 P3, Claude kiểm từng điểm với `prd/05`, `AGENTS.md`, R09 và nhận hết; `prd/08` lên 0.2. Chính: đoạn trích cạnh ý chỉ là nhãn, nó còn làm người đọc tin hơn (thêm câu gốc, chip loại nguồn, cơ cấu nguồn, dòng ngược chiều); "Hôm nay" chỉ khi ảnh chụp trong ngày; trạng thái trống kèm tình trạng từng nguồn; bỏ số trên tab Cơ hội vì `prd/05` §2.3 cấm "số việc phải làm" (prototype đang vi phạm); giữ tỷ lệ nguồn gốc của `prd/05` §3.2; dòng "Khớp" bắt buộc trên thẻ danh sách; chặn liên hệ lặp 14 ngày; hạn suy ra từ quảng cáo không vào nhóm gấp; "30 giây" thành giả thuyết cần đo; thêm chỉ số chi phí. Quyết định chờ CPO tăng lên 7 (Q1–Q7). |
| 01/12/2026 | CPO chốt `prd/08` §6: giữ 4 tab (Q1); Cơ hội có "Để sau", hỏi kết quả sau 3 ngày, bỏ số trên tab chỉ còn chấm, chặn liên hệ lặp 14 ngày (Q2, Q3, Q6, Q7; `prd/05` §2.3–2.4 sửa theo); báo cáo Hỏi RIGHTLY đếm nguồn mỗi phía (Q4); báo Zalo theo loại sự kiện để sau (Q5). |
| 02/12/2026 | Prototype: dựng `prd/08` vào ba tab, ba phiên opencode song song (`console-neo-fci/DeepSeek-V4.1-Flash`, mỗi phiên một worktree). Cơ hội hết 2 giờ; Theo dõi và Hỏi RIGHTLY mất mạng (thử lại 80 lần) nên bị dừng trước khi báo cáo. Claude gộp: phiên Cơ hội đã viết đè commit gốc, nên phần Theo dõi và Hỏi được áp dạng bản vá lên Cơ hội v2; xung đột duy nhất là danh sách khoá reset. **Kiểm và sửa:**<ul><li>Theo dõi ghi "1 tin mới" cho câu chuyện 3 tweet và giấu 2 link → đếm và liệt kê từng tin;</li><li>"RIGHTLY đang có 47 tin" đếm cả khối X cũ → 45;</li><li>bản mẫu ghi "0% từ người thật… chưa bật nguồn cộng đồng" trong khi 3/4 bằng chứng là tweet RIGHTLY thu, và gọi blog OpenAI là "Báo" → sửa;</li><li>lỗi cũ trong `ageDays` (lấy phần nguyên số giờ): tin "Cập nhật 30/11" hiện "hôm nay", tweet 28/11 hiện 29/11 → tính theo ngày lịch giờ Việt Nam; tuổi 30 tin tăng đúng 1 ngày, hạn Cơ hội không đổi, feed-check xanh.</li></ul>`node --check`, ảnh 390/1440/tối cả ba tab, console sạch, test-envelope đạt. Chưa làm: H8, báo Zalo (Q5). |
| 02/12/2026 | Outside voice cho đợt ba tab (`console-neo-fci/DeepSeek-V4.1-Flash`, đọc diff): 3 P1, 10 P2, 6 P3, Claude kiểm từng điểm. **Đã sửa:**<ul><li>hạn và "còn N ngày" của Cơ hội tính theo ngày thật đã trôi từ ngày chụp;</li><li>"hạn thật" chỉ khi bản ghi có `expires_at` hoặc tin nhập tay có nhãn "Hạn"; còn lại ghi "cửa sổ gợi ý", kể cả làn hội thoại;</li><li>Để sau, chặn lặp 14 ngày, hỏi kết quả sau 3 ngày dùng ngày hiệu lực (ngày mô phỏng + ngày thật), nên chạy ở chế độ dữ liệu thật;</li><li>Mang đi qua sheet chi tiết cũng ghi ngày liên hệ;</li><li>chặn lặp theo mã thực thể;</li><li>chip lọc theo loại tín hiệu;</li><li>trạng thái trống nói "trong ảnh chụp 1/12" thay cho "hôm nay", không đếm thẻ thiếu ngày quyết;</li><li>chấm tab Cơ hội chỉ khi đã có gói và xong 3 câu;</li><li>Theo dõi: giả thuyết đã xem không báo lại mãi; câu "đã đọc 0 tin mới" sửa thành số tin của ảnh chụp; đối thủ chưa có tin hiện tên thay vì slug; Zalo ghi "chưa có";</li><li>Hỏi RIGHTLY: đếm nguồn theo link khác nhau thay vì số ý; tỷ lệ nguồn gốc tính tin X là người thật trên mạng xã hội; thẻ bản mẫu lấy số và ngày từ dữ liệu, thiếu bài ra mắt thì không mượn tin khác;</li><li>bảng nguồn ghi "chưa ghi lúc chạy xong" thay cho "lỗi".</li></ul>**Bác:** "mới nhất lấy tin cũ nhất" (số ngày nhỏ là tin mới hơn); `ageDays` lệch theo múi giờ máy (cộng 7 giờ cho kết quả như nhau dù máy chạy giờ Việt Nam hay UTC). |
| 02/12/2026 | Nguồn + Prototype: chạy thật lớp ý nghĩa (`scripts/semantic.mjs`, token-api.fpt.ai, key ở `~/.config/rightly/fpt.env`). Lần chạy đầu 50 lần gọi; chỉnh ngưỡng theo phản hồi CPO (điều hướng lỏng, có nhãn, ẩn được): Đọc tiếp 41/44 thẻ (trung bình 4 gợi ý), 7 chủ đề do `gemma-4-31B-it` đặt tên, cả 7 qua bộ kiểm giọng; cùng chuyện khác nguồn 0 nhóm (chưa cặp nào đạt cosine ≥ 0,93 và điểm chấm lại ≥ 0,85). Thêm **Sơ đồ dữ liệu** ở quản trị (`#qt-he-thong`): `feed-build.mjs` ghi số đếm từng tầng vào `RIGHTLY_EXT[nguồn].stats` (không đổi thẻ nào), `semantic.mjs` ghi `RIGHTLY_SEM.stats`. Lần chạy gần nhất: lấy về 662, phong bì 453, bản ghi 385, cách ly 68 (Báo Đấu thầu: 51 cũ hơn 30 ngày, 15 trang ghi "Chưa hợp lệ"; Meta: 2 trùng), sự kiện 365, chọn 31, 44 thẻ trên Hôm nay, 10 Cơ hội, chi phí Apify $0,847. feed-check thêm hai kiểm: số đếm khớp khối, và mọi gợi ý/chủ đề/nhóm gộp trỏ tới tin có link và ngày, tên chủ đề qua bộ kiểm giọng (thử hỏng có chủ đích: bắt đúng id lạ và tên có "đột phá!"). Ảnh 390/1440/tối, console sạch. |
| 02/12/2026 | Outside voice cho lớp ý nghĩa + Sơ đồ dữ liệu (`console-neo-fci/DeepSeek-V4.1-Flash`, khung "điều hướng lỏng, dữ kiện chặt"): 1 P1, 7 P2, 9 P3; Claude kiểm từng điểm. **Đã sửa:**<ul><li>P1: feed-check so `n_items` với feed sau gộp theo nghĩa nên sẽ đỏ mãi khi có nhóm gộp → so với feed trước bước gộp (thử nhóm giả `x7+xt6`: xanh);</li><li>thẻ có Cơ hội không gộp theo nghĩa (bằng chứng của Cơ hội không lẫn link công ty khác);</li><li>bấm chủ đề trong sheet chi tiết hoặc từ quản trị không đóng sheet, giữ bố cục quản trị → trang chủ đề đi qua router gốc;</li><li>cột "Đã chọn" cộng mã bản ghi với chủ đề Nỗi đau → tách `selected_records` / `selected_topics` (28 + 3);</li><li>bước 1 ghi "bỏ 166 bản trùng" không khớp 453 phong bì → "209 bản không vào phong bì: trùng hoặc ngoài điều kiện lọc của nguồn";</li><li>"tách lại được" khi chưa có nút tách → bỏ câu đó;</li><li>tên/tóm tắt chủ đề mang số không có trong tiêu đề tin bị loại (semantic.mjs và feed-check);</li><li>feed-check thay phép so hiển nhiên bằng: bản ghi + cách ly = phong bì, Đọc tiếp khác công ty và ≤ 5, nhóm gộp ≥ 2 nguồn;</li><li>embedding ghi cache theo `index` API trả về; chi phí ghi 3 số lẻ, nhãn rõ là cộng từng nguồn; ô Đọc tiếp không còn là link sai.</li></ul>**Bác:** nâng ngưỡng Đọc tiếp vì 85/176 gợi ý có điểm chấm lại < 0,05 (CPO chọn điều hướng lỏng; ngưỡng cosine 0,83 vẫn là nhóm gần nhất, trang quản trị ghi rõ luật "hoặc"). **Để sau:** nút tách thẻ gộp; ngưỡng gộp cùng chuyện 0,93 cao hơn cosine lớn nhất quan sát (0,895) nên hiện không gộp được cặp nào — chờ dữ liệu nhiều hơn để chỉnh; dấu vân tay nội dung cho `RIGHTLY_SEM`. |
| 02/12/2026 | Nguồn + Prototype: sản phẩm mới, mã nguồn mở, điều đang được bàn (`prd/09`, CPO duyệt bước 1). Hai nguồn mới chạy thử một lần, $0, không key: **Hacker News** (`scripts/hn-fetch.mjs`, API Algolia; lấy 92, giữ 62, chọn 8) và **GitHub** (`scripts/github-fetch.mjs`, REST API; lấy 48, giữ 39, cách ly 1 repo quá 30 ngày, chọn 5). Lần thử đầu với từ khoá lỏng ra phần lớn bài HN lạc đề (dữ liệu lần đó đã xoá) → chỉ tìm trong tiêu đề/nội dung, khớp nguyên cụm, hai trục (bán hàng ngưỡng thấp; AI agent ngưỡng cao). Kiểu `launch` bật, thêm `repo_launch`, `attention`; gói `tu-van-ai` thêm 4 luật liên quan. Không mở làn mới: dùng Sản phẩm mới và Sự kiện thị trường. Hôm nay 44 → 56 tin; Yogurt gom Show HN + repo GitHub thành một câu chuyện. Lớp ý nghĩa chạy lại: 9 chủ đề, Đọc tiếp 52/56. Kiểm ảnh tìm ra và sửa: dòng "Câu chuyện gồm 2 sự kiện … trong Hacker News" cho câu chuyện HN + GitHub → ghi đủ hai nguồn; tin HN/GitHub mặc định "Hợp với thị trường Việt Nam" → "Có thể hợp" kèm lý do; điểm HN chưa hiện trên thẻ → đưa vào tiêu đề. feed-check xanh, ảnh 390/1440/tối, console sạch. |
| 02/12/2026 | Nguồn + Prototype: **Product Hunt** theo yêu cầu CPO. Tìm đường: API GraphQL v2 cần token nhà phát triển và mặc định cấm dùng thương mại nếu chưa xin phép; feed Atom công khai theo danh mục không cần token, robots.txt không chặn, nhưng không có số bình chọn → dùng feed (`scripts/ph-fetch.mjs`, $0). Danh mục sai tên trả feed chung không báo lỗi → script kiểm `<id>` của feed (bắt được ai-software ở lần chạy). Lấy 250, giữ 67 ra mắt trong 30 ngày, chọn 10 (Valley, Ploid, Kata Send là đối thủ/thay thế). Dùng lại kiểu `launch`, không sửa code thẻ; chỉ thêm nhãn nguồn ở Hỏi RIGHTLY. Hôm nay 56 → 66 tin; lớp ý nghĩa chạy lại: 10 chủ đề, có "Các công cụ AI agent cho B2B"; Đọc tiếp 63/66. feed-check xanh (9 nguồn), ảnh 390/1440/tối, console sạch. Số bình chọn: chờ CPO chọn xin phép API hay actor Apify. |
| 02/12/2026 | Outside voice cho HN, GitHub, Product Hunt (`console-neo-fci/DeepSeek-V4.1-Flash`, khoảng 1 giờ vì mạng chập chờn): 0 P1, 6 P2, 10 P3; Claude kiểm từng điểm. **Đã sửa:**<ul><li>hai mốc ngày chụp (1/12 nguồn cũ, 2/12 ba nguồn mới) mà dải trên app chỉ ghi 1/12 → ghi cả hai; tiêu đề repo ghi ngày đếm sao;</li><li>GoModel không phải ra mắt (bài cập nhật, ra mắt từ tháng 4) → bỏ khỏi bản chọn;</li><li>bài được bàn mang nhãn công ty được nhắc (KPMG, United Airlines) → nhãn theo bài, tránh gộp nhầm với tin khác của công ty;</li><li>HN trong Hỏi RIGHTLY ghi "Người thật trên mạng xã hội" → "Diễn đàn công nghệ";</li><li>luật "mới ra mắt" áp cả bài được bàn → bỏ;</li><li>nhãn "Được bàn nhiều" → "Được chú ý"; bỏ AWS Quick Docs (lệch trục); bỏ từ khoá "Vietnam" khỏi trục bán hàng;</li><li>script: báo khi kết quả bị cắt (chưa phân trang), GitHub thử lại khi hết hạn mức, `age_days` từ 0, Product Hunt đếm riêng lý do loại; tăng version feed, packs;</li><li>tài liệu: bỏ hai số không có nhật ký (404 bài lần thử đầu, số lượt gọi FPT từng lần); dùng "tin" cho số trên Hôm nay.</li></ul>**Bác:** "Hôm nay chỉ hiện 47 thẻ" (bỏ sót 20 tin nhập tay; app hiện 64 tin); "thiếu ảnh trong repo" (ảnh kiểm nằm ngoài repo theo quy ước). Hôm nay 64 tin, Đọc tiếp 61/64, 10 chủ đề; feed-check xanh. |
| 02/12/2026 | Nguồn + Prototype: làm tiếp phần còn dở của `prd/09`. **Product Hunt có số bình chọn** (CPO chọn actor Apify, trần $0,5): `ph-fetch.mjs --votes` gọi `maximedupre/product-hunt-scraper` build 12.1.1 (đã đọc input schema; quyền hạn chế, không trường đăng nhập; $0,0034/sản phẩm) cho đúng link feed đã giữ. Thử 2 link $0,0068; lần đầu hết giờ sau 48/67 ($0,1632) và lộ một giả định sai: ngày trên feed là ngày đăng bài, không phải ngày ra mắt → lấy ngày ra mắt của actor, chỉ gắn số khi lần ra mắt rơi vào [ngày đăng − 1, + 30], lưu bản thô `votes-<id>.json`; lần hai 67/67 ($0,2278). Tổng Apify phiên này $0,398. **Unikorn** (`unikorn-fetch.mjs`, $0): hoá ra là trang ra mắt sản phẩm Việt, không phải tin gọi vốn; không RSS, API/MCP cần tài khoản (không dùng); đọc 11 trang công khai theo robots.txt và điều khoản (không sao chép hàng loạt, ghi nguồn + link về trang gốc, không giữ tên người làm sản phẩm); giữ 46, chọn 10. **Phân trang** HN/GitHub tới 3 trang. **Đà tăng sao GitHub**: lần chụp sau tự so với lần trước khi cách ≥ 1 ngày (thử bằng dữ liệu giả; chưa có hai lần chụp thật đủ cách). **Tách / gộp lại thẻ gộp** (khoá `rightly-split-v1`, đã thêm vào danh sách reset): thử trên ChatGPT for Sales 74 → 75 thẻ, gộp lại → 74, khoá sạch. Hôm nay 74 tin, 10 nguồn, lớp ý nghĩa 10 chủ đề, Đọc tiếp 70/74; feed-check xanh, ảnh 390/1440/tối, console sạch. |
| 02/12/2026 | Outside voice cho Product Hunt có số bình chọn, Unikorn, phân trang, đà tăng, tách thẻ (`console-neo-fci/DeepSeek-V4.1-Flash`): 1 P1, 11 P2, 9 P3; Claude kiểm từng điểm. **Đã sửa:**<ul><li>P1: README ghi tổng Apify $0,87, thiếu $0,398 của Product Hunt → $1,27;</li><li>lần thử 2 link $0,0068 không có nhật ký → đọc lại lịch sử chạy trên Apify, lưu sổ chi `data/ph/apify-ledger-2026-12-02.json` (3 lần, $0,3978);</li><li>Product Hunt: sản phẩm không xác nhận được lần ra mắt giữ ngày đăng bài với nhãn "Ra mắt" → bỏ khỏi lần chạy; thêm luật bỏ lịch ra mắt chưa tới và chỉ nhận lần ra mắt mới nhất (kiểm trên bản thô đã lưu: 0/67 bị ảnh hưởng); ghi chú quản trị nói "±1 ngày" lệch code → sửa;</li><li>tiêu đề trộn hạng ngày ra mắt với số bình chọn lúc chụp → "hạng N ngày ra mắt; M bình chọn đến 2/12"; Unikorn ghi "bình chọn đến 2/12";</li><li>tách thẻ: tin đã tách bị loại trước khi dựng chuỗi (không còn gộp hai tin cách hơn cửa sổ); khoá theo link nguồn thay vì mã thẻ theo vị trí; tự dọn khoá cũ (thử lại: khoá cũ bị dọn, 74 → 75 → 74);</li><li>Unikorn: trang trả 200 mà 0 sản phẩm thì cảnh báo, mọi trang 0 thì dừng, ghi `rsc_bytes`;</li><li>`trendFrom` chặn giờ chạy hỏng; bỏ link không có slug khi khớp actor;</li><li>prd/09: "Ba nguồn mới" → bốn; ghi rõ 44 là trước tài liệu này.</li></ul>**Bác:** "nút tách chết với tin gộp lồng nhau" (tin lồng vẫn nằm trong chuỗi theo thực thể nên lọc trước khi dựng chuỗi tách được). **Để sau (P3):** ghi robots.txt và điều khoản Unikorn vào nhật ký mỗi lần chạy; sổ chi Apify cộng dồn theo phiên; phân trang chưa từng chạy thật (chưa truy vấn nào quá 1 trang). Lớp ý nghĩa chạy lại vì câu chữ thẻ đổi: 11 chủ đề, có "Công cụ AI hỗ trợ bán hàng và CSKH" (Product Hunt + Unikorn); Đọc tiếp 70/74. |
| 02/12/2026 | Prototype: review UX bằng opencode (`console-neo-fci/DeepSeek-V4.1-Flash`, đọc chữ hiển thị 4 tab + code), Claude kiểm bằng ảnh chụp; opencode (`opencode-go/deepseek-v4.1-flash#max`) sửa 9 lỗi, Claude sửa thêm. Thẻ và sheet ghi loại sự kiện (Đang tuyển, Mời thầu, Ra mắt…; tin nhập tay ghi Tin báo/Bài blog/Thông cáo) thay tên làn "Ai đang đầu tư"; Bằng chứng chỉ ghi tên nguồn. Hôm nay: mỗi làn tối đa 5 thẻ rồi "Xem cả N tin" (`HOME_LANE_LIMIT`, mặc định cấu hình được), tin ở Nổi bật không lặp ở làn, tin quá 30 ngày (hoặc cửa sổ riêng của kiểu sự kiện) chỉ hiện trong làn đầy đủ dưới "Cũ hơn"; trang từ 80 thẻ, 17.550px xuống 23 thẻ, khoảng 6.300px ở 390px. Tiêu đề và chip làn theo mốc TODAY ("ngày 1/12" khi ảnh chụp đã cũ). Theo dõi không lặp tiêu đề tin; bỏ câu cấu hình nội bộ khỏi "Báo cho tôi"; "Liên quan tới bạn" ghi "Theo hồ sơ của bạn · sửa"; Hỏi RIGHTLY ghi đủ hai mốc chụp; sheet đưa Đọc tiếp xuống cuối, thanh hành động có nhãn chữ, vừa 320px; `--faint` sáng 5,1:1. Outside voice (`console-neo-fci/DeepSeek-V4.1-Flash`): 0 P1, 3 P2, 8 P3; đã sửa P2 nhãn tin nhập tay, P2 tràn 320px, P3 số "Xem thêm", P3 tên trợ năng; bác P2 "mất dòng N từ thị trường của bạn" (đã mất từ trước trên main, lớp `relHTML` ghi đè). Chưa làm: cho người chưa có gói xem Cơ hội thật (đổi hợp đồng `prd/05`, chờ CPO); "Liên quan tới bạn" còn xếp tin mở thầu không khớp lên đầu (luật xếp hạng); tin đăng 2/12 vẫn ghi "hôm nay" vì TODAY là 1/12; GĐ1 chưa đổi chữ "hôm nay"; chấm màu làn cạnh nhãn loại sự kiện. |
| 02/12/2026 | Tài liệu: `prd/05` lên v0.3, "Hợp đồng: Cơ hội, Agent RIGHTLY và Theo dõi", theo hướng CPO chốt cùng ngày: thiết kế cho quy mô nền tảng (hàng trăm nghìn tin, kéo về liên tục; ảnh chụp prototype chỉ là giới hạn demo); giữ 4 tab thành một vòng Theo dõi → Hôm nay → Cơ hội → Agent RIGHTLY; Hỏi RIGHTLY là nghiên cứu sâu thật, có nghiên cứu web nhiều bước, dữ liệu RIGHTLY là tầng bằng chứng và khác biệt; Agent RIGHTLY một agent bốn cửa (tab, sheet tin, trang chủ đề, hồ sơ công ty từ thẻ Cơ hội); báo cáo dẫn tới hành động; Theo dõi thêm công ty mục tiêu nối sang Cơ hội và luật chống quá tải báo; Cơ hội chọn 10 thẻ/ngày theo thực thể, một thẻ mỗi thực thể. Bỏ luật "không có dữ liệu riêng thì Chưa đủ dữ liệu, không lấp bằng web"; thay bằng nhãn gốc Dữ liệu RIGHTLY / Web, cờ "chỉ có web", sàn 2 nguồn độc lập để kết luận. Đồng bộ `prd/08` (§4.1, H3, H5, H10, H11, T4), `prd/03`, README. Bản thảo do opencode (`opencode-go/deepseek-v4.1-flash#max`) viết, Claude đối chiếu và sửa 3 ghi nhận sai "quyết định CPO". Outside voice (`console-neo-fci/DeepSeek-V4.1-Flash`): 2 P1, 6 P2, 4 P3, đã sửa hết trừ trích mục cũ trong `research/R09` (bằng chứng, không quy chuẩn): trần trang, độ sâu, thời gian mỗi lượt; không vượt tường trả phí mềm; chỉ GET, `robots.txt`, kiểm đích sau chuyển hướng; định nghĩa "10 thẻ tốt nhất" và "nguồn độc lập"; kiểm lại giả thuyết chạy tay tới khi có nguồn được duyệt chạy theo lịch (điều #3); báo cáo đã lưu là lớp dữ liệu có hạn lưu và xoá được. 8 câu chờ CPO ở `prd/05` §6.1 (a–h). |
| 03/12/2026 | Tài liệu: `prd/05` lên v0.4, ghi 8 câu CPO chốt: agent tạm tự tìm và đọc trang như script thu thập, SearXNG sau, tạm chưa đặt trần chi phí mỗi lượt (vẫn ghi chi phí; trần trang, độ sâu, thời gian giữ làm phanh); trang đã đọc lưu vào kho với `origin` = `web_research`, không tính là nguồn riêng; "tỷ lệ nguồn riêng" chỉ theo dõi, không chặn; định dạng nhập công ty mục tiêu (§4.4) dùng được mọi nước; hồ sơ công ty tính chung hạn mức; trần giả thuyết và trần công ty mục tiêu theo gói; nhãn "phân tích từ web" cho mọi thị trường. Thêm tiền đề **thị trường toàn cầu** (Việt Nam là thị trường dữ liệu dày nhất để bắt đầu) và mục tiêu "chất lượng thông tin cao nhất". Outside voice (`console-neo-fci/DeepSeek-V4.1-Flash`): 2 P1, 6 P2, 5 P3, đã sửa hết: Cơ hội chấp nhận bằng chứng `web_research` có cờ "chỉ có web" (để công ty ngoài Việt Nam thành Cơ hội được); `web_research` là nguồn Xám trong sổ nguồn, có công tắc, kill switch, nhật ký, cần go/no-go PLT-025 trước khi mở cho người dùng ngoài; văn bản `web_research` không tin cậy ở mọi nơi đọc lại; đối chiếu công ty theo `prd/06` §4; nhập danh sách không tự mở thu thập theo lịch; thu hẹp các câu ghi "CPO duyệt". Chưa làm: rà PRD, `prd/06` (luật dữ liệu mới chỉ nêu Việt Nam), kiến trúc, nguồn và prototype theo hướng toàn cầu. |
