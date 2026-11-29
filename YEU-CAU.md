# Yêu cầu — sổ đăng ký (register)

**Nguồn duy nhất cho TRẠNG THÁI.** Văn bản yêu cầu nằm ở PRD; sổ này nói mỗi yêu cầu đang ở đâu.

Bốn bộ ID, một bộ cho mỗi tầng sản phẩm và một cho lớp nền tảng:

| Tầng / lớp | Tài liệu | Prefix | Số yêu cầu | chưa có | một phần | đã có | đã kiểm |
|---|---|---|---|---|---|---|---|
| Radar — tầng 01 (GĐ1–2) | `PRD.md` | `RAD` | 49 | 45 | 3 | 1 | 0 |
| Lens — tầng 02 (GĐ3) | `PRD-LENS.md` | `LEN` | 19 | 8 | 10 | 1 | 0 |
| Pipeline — tầng 03 (GĐ3, trả phí) | `PRD-PIPELINE.md` | `PIP` | 36 | 29 | 6 | 1 | 0 |
| Nền tảng dùng chung (cả 3 tầng) | `PRD-NEN-TANG.md` | `PLT` | 25 | 15 | 6 | 4 | 0 |
| **Tổng** | — | — | **129** | **97** | **25** | **7** | **0** |

## Cách dùng

1. Sửa **Trạng thái** và **Bằng chứng** ở đây — không sửa tay cột Trạng thái trong PRD.
2. Chạy `node scripts/docs-sync.mjs` để ghi cột Trạng thái vào PRD và kiểm tính toàn vẹn.
3. `node scripts/docs-sync.mjs --check` chỉ kiểm, không ghi (dùng trước khi commit).

### Từ vựng trạng thái — chỉ 6 giá trị

| Giá trị | Nghĩa |
|---|---|
| `chưa có` | Đã duyệt trong PRD, chưa có dòng code nào |
| `một phần` | Có prototype/dòng code chạy được, chưa đủ yêu cầu |
| `đã có` | Đã xây đủ, chưa có bằng chứng kiểm |
| `đã kiểm` | Có bằng chứng kiểm (test, số đo, demo) ghi ở cột Bằng chứng |
| `hoãn` | Cố ý chưa làm, có lý do ở Ghi chú |
| `bỏ` | Không làm nữa; **ID không được tái sử dụng** |

### Luật

- **ID bất biến.** `RAD` / `LEN` / `PIP` / `PLT` + 3 số, cấp tuần tự trong từng prefix, không đổi, **không tái sử dụng** kể cả khi yêu cầu bị bỏ.
- **Một dòng một yêu cầu.** Không gộp. Một yêu cầu thuộc đúng **một** tài liệu.
- Yêu cầu mới: cấp ID tiếp theo **ở cuối dải** của tài liệu tương ứng (`RAD-050`, `LEN-020`, `PIP-037`, `PLT-026`).
- Đổi nội dung yêu cầu thì sửa PRD; sổ này không chứa nội dung.
- **Tầng nào sở hữu yêu cầu thì tài liệu tầng đó quyết định.** Trích chéo phải ghi rõ tên file.

## Sổ

| ID | Tên | Tài liệu | Nhóm | Ưu tiên | Trạng thái | Bằng chứng | Trạng thái gốc |
|---|---|---|---|---|---|---|---|
| RAD-001 | Sản phẩm mới: Product Hunt, GitHub trending/Trendshift, Hacker News (Show HN) | PRD.md | A | GĐ1 | đã có | `conversation-worker/` | HN: Đã có (worker) |
| RAD-002 | Ai đang đầu tư: tin tuyển dụng (TopCV, ITviec, VietnamWorks — vị trí AI/data/chuyển đổi số), gói… | PRD.md | A | GĐ1 (tuyển dụng, gọi vốn) · GĐ2 (thầu) | chưa có | — | Chưa có |
| RAD-003 | Sự kiện thị trường: blog/changelog/trang tin của OpenAI, Anthropic, Google, Microsoft, Meta + FP… | PRD.md | A | GĐ1 | chưa có | — | Chưa có |
| RAD-004 | Tín hiệu cầu: bình luận và bài trong nhóm Facebook công khai (provider), bình luận YouTube, Voz/… | PRD.md | A | GĐ2 | một phần | `conversation-worker/` | Một phần (worker: YouTube, HN) |
| RAD-005 | Đo lực kéo bổ sung: sao GitHub 7/30 ngày, upvote, thứ hạng trending | PRD.md | A | GĐ1 | chưa có | — | Chưa có |
| RAD-006 | Mỗi tín hiệu giữ source_id, origin, link gốc, ngày sự kiện | PRD.md | A | GĐ1 | một phần | — | Một phần |
| RAD-007 | Thêm nguồn = thêm một adapter, không sửa lõi | PRD.md | A | GĐ1 | một phần | `conversation-worker/` | Prototype (worker) |
| RAD-008 | Thực thể ≠ lần xuất hiện: một sản phẩm/công ty/chủ đề là một *thực thể* | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-009 | Thẻ 2 dòng: "Là gì" (1–2 câu) + dòng thứ hai theo làn: "Nỗi đau" (1 câu, khuôn "X phải … thay vì… | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-010 | Huy hiệu bằng chứng ngay dưới tên: +520★/7 ngày, #8 trending hôm nay, Tuyển 3 vị trí AI, Gọi vốn… | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-011 | Dòng "Hợp với thị trường VN?": Có / Có thể / Chưa rõ + 1 câu lý do | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-012 | coverage: provisional / partial / complete, hiển thị nhãn | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-013 | Chi tiết thẻ: panel bên (desktop) / sheet (mobile): mô tả, thị trường & gọi vốn, tuyển dụng, nhắ… | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-014 | Không hiển thị trường AI nào chưa chạy được cho đa số thẻ (bài học assistantPotential của Disrup… | PRD.md | B | GĐ1 | chưa có | — | — |
| RAD-015 | Làn Sản phẩm mới | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-016 | Làn Ai đang đầu tư (tuyển dụng, gọi vốn, thầu) | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-017 | Làn Sự kiện thị trường, nhóm theo ngày, tóm tắt 2 đoạn (*điều gì xảy ra* + *hệ quả cụ thể*) | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-018 | Làn Nỗi đau đang lên (§9) | PRD.md | C | GĐ2 | chưa có | — | — |
| RAD-019 | Sắp xếp: "Nổi bật" (mặc định) · "Mới nhất" | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-020 | "N mới từ lần trước" (pill, không tự chèn làm nhảy trang) | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-021 | Phản hồi 1 chạm trên thẻ: Lưu · Thú vị · Không thú vị | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-022 | Mobile-first: bottom nav, mở thẻ bằng sheet | PRD.md | C | GĐ1 | chưa có | — | — |
| RAD-023 | Watchlist: theo dõi thực thể (đối thủ, sản phẩm, công ty), ngách, từ khoá | PRD.md | D | GĐ1 (thực thể, ngách) · GĐ2 (từ khoá, chủ đề cầu) | chưa có | — | — |
| RAD-024 | Tab "Thị trường của tôi": dòng thời gian thay đổi của mọi mục đang theo dõi | PRD.md | D | GĐ2 | chưa có | — | — |
| RAD-025 | Digest email hằng ngày/hằng tuần, tối đa 5 dòng, chỉ gửi tới email đã xác nhận và chỉ khi có tha… | PRD.md | D | GĐ1 | chưa có | — | — |
| RAD-026 | Digest Zalo (Zalo OA) | PRD.md | D | GĐ2 | chưa có | — | — |
| RAD-027 | Cảnh báo tức thì cho sự kiện mạnh của đối thủ trong watchlist (đổi giá, ra tính năng lớn, bị tha… | PRD.md | D | GĐ2 | chưa có | — | — |
| RAD-028 | Hỏi về tin/sự kiện: drawer với 5 câu gợi ý + ô hỏi tự do | PRD.md | E | GĐ1 | chưa có | — | — |
| RAD-029 | Báo cáo giả thuyết một trang: nhập một câu → báo cáo gồm *Kết luận chính · Là gì · Nỗi đau · Lập… | PRD.md | E | GĐ2 | chưa có | — | — |
| RAD-030 | Báo cáo dùng dữ liệu cầu nội bộ (số người nhắc, câu trích ẩn danh, xu hướng) bên cạnh tìm kiếm w… | PRD.md | E | GĐ2 | chưa có | — | — |
| RAD-031 | Hiển thị tiến trình theo bước có tên, ghi rõ "tiến trình ước lệ" | PRD.md | E | GĐ2 | chưa có | — | — |
| RAD-032 | Giới hạn miễn phí: ví dụ 3 báo cáo/tháng cho tài khoản, 1 cho khách | PRD.md | E | GĐ2 | chưa có | — | — |
| RAD-033 | Mỗi thẻ, mỗi chủ đề cầu, mỗi thực thể có trang riêng (URL đọc được, SSR), có trong sitemap | PRD.md | F | GĐ1 | chưa có | — | — |
| RAD-034 | Ảnh chia sẻ (OG) riêng cho từng thẻ/chủ đề, sinh tự động | PRD.md | F | GĐ1 | chưa có | — | — |
| RAD-035 | Trang tổng hợp có thể chia sẻ: "Top 5 nỗi đau SME Việt về AI tuần này", "10 sản phẩm AI đang lên… | PRD.md | F | GĐ2 | chưa có | — | — |
| RAD-036 | Nút chia sẻ Zalo/Facebook/LinkedIn | PRD.md | F | GĐ1 | chưa có | — | — |
| RAD-037 | Báo cáo giả thuyết mẫu và chế độ chụp màn hình cho marketing | PRD.md | F | GĐ2 | chưa có | — | — |
| RAD-038 | Dùng ngay không cần tài khoản | PRD.md | G | GĐ1 | chưa có | — | — |
| RAD-039 | Đăng nhập Google (GĐ1), Zalo (GĐ2), magic link email | PRD.md | G | GĐ1 / GĐ2 | chưa có | — | — |
| RAD-040 | Mời đăng nhập đúng lúc sắp mất: khi lưu, theo dõi, bật digest, hoặc hồ sơ khách sắp hết hạn | PRD.md | G | GĐ1 | chưa có | — | — |
| RAD-041 | Chọn ngách + đối thủ trong ≤ 30 giây sau 3 thẻ đầu (bỏ qua được) | PRD.md | G | GĐ1 | chưa có | — | — |
| RAD-042 | Nút "Xem N người đang hỏi" trên thẻ nỗi đau → danh sách chờ. N = số tài khoản khác nhau (đếm the… | PRD.md | H | GĐ2 | chưa có | — | — |
| RAD-043 | Danh sách chờ hỏi bắt buộc 2 câu (bán gì, cho ai) và tuỳ chọn: công ty, vai trò, đang tìm khách … | PRD.md | H | GĐ2 | chưa có | — | — |
| RAD-044 | Chấm đủ chuẩn mỗi người trong danh sách chờ theo *hợp ICP × nỗi đau × mức gấp*, cộng hành vi (bấ… | PRD.md | H | GĐ2 | chưa có | — | — |
| RAD-045 | Pipeline: hàng đợi quyết định, NBA, soạn lời, outcome, pipeline nhẹ — theo spec PRD-PIPELINE.md … | PRD.md | H | GĐ3 | chưa có | — | — |
| RAD-046 | Nhật ký sự kiện: hiển thị, đã đọc (≥ 1,5 giây), mở chi tiết, phản hồi, theo dõi, chia sẻ, mở dig… | PRD.md | I | GĐ1 | chưa có | — | — |
| RAD-047 | Dashboard nội bộ: các chỉ số §5.2, tín hiệu mới/ngày theo nguồn, chi phí theo nguồn | PRD.md | I | GĐ1 | chưa có | — | — |
| RAD-048 | Đo độ trễ giao diện cho hành động > 250 ms | PRD.md | I | GĐ1 | chưa có | — | — |
| RAD-049 | Bật/tắt từng nguồn bằng cấu hình | PRD.md | I | GĐ1 | chưa có | — | — |
| LEN-001 | Gộp bình luận theo người trong cùng nền tảng | PRD-LENS.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| LEN-002 | Vai trò và tổ chức chỉ khi người đó tự nêu | PRD-LENS.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| LEN-003 | Tổ chức là một loại đối tượng (cùng bảng với người, kind = person \| organization): tên, website,… | PRD-LENS.md | A | **P0** | chưa có | — | Chưa có |
| LEN-004 | Nối người với tổ chức chỉ khi người đó tự nêu nơi làm việc | PRD-LENS.md | A | P1 | chưa có | — | Chưa có |
| LEN-005 | Lịch sử tương tác với đối tượng (đã tiếp cận chưa, kết quả gì) | PRD-LENS.md | A | P0 | chưa có | — | Chưa có |
| LEN-006 | Ghép người giữa các nền tảng chỉ khi họ tự liên kết công khai | PRD-LENS.md | A | P2 | chưa có | — | Chưa có |
| LEN-007 | Không tìm thêm email, số điện thoại cá nhân | PRD-LENS.md | A | P0 | chưa có | — | Chưa có |
| LEN-008 | Chấm điểm theo §5, kèm lý do đọc được | PRD-LENS.md | B | P0 | một phần | `conversation-worker/` | Prototype (worker): có điểm, thiếu lý do |
| LEN-009 | Phân biệt đối thủ đội lốt người hỏi với founder sản phẩm khác nhưng là khách. "Đối thủ" được xác… | PRD-LENS.md | B | P0 | một phần | `conversation-worker/` | Prototype (worker), đang là nhãn chung — phải sửa |
| LEN-010 | Tín hiệu tính bằng code: câu hỏi chưa ai trả lời, cụm me-too, độ nóng theo nhánh, luật cộng đồng | PRD-LENS.md | B | P0 | đã có | `conversation-worker/` | Đã có (worker) |
| LEN-011 | Sinh NBA từ quyết định (taxonomy `PRD-PIPELINE.md` §8) | PRD-LENS.md | B | P0 | chưa có | — | Chưa có |
| LEN-012 | Độ tin cậy của quyết định | PRD-LENS.md | B | **P0** (nâng từ P1) | chưa có | — | Chưa có |
| LEN-013 | Mức rủi ro hiển thị: khả năng bị mod xoá, mức độ nhạy cảm của cộng đồng, overlap | PRD-LENS.md | B | **P0** | một phần | — | Một phần (`rules_risk`) |
| LEN-014 | Kết quả kỳ vọng ("kiểu tín hiệu này có ~x% phản hồi"), lấy từ prior + dữ liệu tenant | PRD-LENS.md | B | P1 | chưa có | — | Chưa có |
| LEN-015 | Hạn dùng của quyết định: nhánh nóng (trả lời mới nhất ≤ 2 ngày) hết hạn sau 72 giờ, ấm (≤ 7 ngày… | PRD-LENS.md | B | P0 | một phần | — | Một phần |
| LEN-016 | Từ ngữ người mua dùng (trích nguyên văn, gom theo tần suất) | PRD-LENS.md | C | P1 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| LEN-017 | Phản đối hay gặp | PRD-LENS.md | C | P1 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| LEN-018 | Tổ chức đang nói nhiều / có nhiều sự kiện kích hoạt | PRD-LENS.md | C | P1 | một phần | `demand_signal_agent_v3.html` | Prototype (v3, một phần) |
| LEN-019 | Validator: sổ cái giả thuyết, truy vấn phản chứng, khoảng trống hai phía | PRD-LENS.md | C | P2 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| PIP-001 | 2–3 phương án, bám đúng một chi tiết riêng của người đó, mỗi phương án một kiểu mở lời (§8.2) | PRD-PIPELINE.md | A | P0 | một phần | `demand_signal_agent_v3.html` | Prototype (v3): 1 phương án |
| PIP-002 | Cùng ngôn ngữ với bình luận gốc | PRD-PIPELINE.md | A | P0 | một phần | `demand_signal_agent_v3.html` | Prototype (v3) |
| PIP-003 | Kiểm tra lặp khuôn trước khi copy: độ giống với câu đã gửi (cả workspace), tỷ lệ kết thúc bằng c… | PRD-PIPELINE.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker CLI) |
| PIP-004 | Bắt buộc nói rõ là người làm sản phẩm khi có nhắc sản phẩm | PRD-PIPELINE.md | A | P0 | một phần | `demand_signal_agent_v3.html` | Prototype (v3, cần kiểm chứng) |
| PIP-005 | Gợi ý nhắn riêng chỉ mở sau khi người đó phản hồi | PRD-PIPELINE.md | A | P0 | chưa có | — | Chưa có |
| PIP-006 | Slot, thời gian nghỉ, giới hạn mỗi ngày theo nền tảng và theo workspace. Giá trị khởi đầu (có ve… | PRD-PIPELINE.md | A | P0 | chưa có | — | Chưa có |
| PIP-007 | Kho chuyên môn: các kiểu case_story, resource_share, honest_pitch bắt buộc trích ≥ 1 nội dung th… | PRD-PIPELINE.md | A | **P0** | chưa có | — | Chưa có |
| PIP-008 | Trần mỗi thread: tối đa N workspace (mặc định 2) được hiển thị cùng một thread. Suất được giữ kh… | PRD-PIPELINE.md | A | **P0** | chưa có | — | Chưa có |
| PIP-009 | warm_outreach: chỉ khi org_score ≥ ngưỡng (`PRD-LENS.md` §5.3) | PRD-PIPELINE.md | A | **P0** | chưa có | — | Chưa có |
| PIP-010 | Theo dõi câu trả lời còn sống/bị xoá sau 24 giờ | PRD-PIPELINE.md | A | P1 (hạ từ P0; trong beta người dùng khai sự cố) | một phần | `conversation-worker/` | Prototype (worker, Reddit, chạy tay) |
| PIP-011 | Bộ tiêu chí "câu trả lời tốt" và bộ mẫu 100 câu đã chấm tay, dùng để đánh giá mỗi lần đổi prompt… | PRD-PIPELINE.md | A | **P0** | chưa có | — | Chưa có |
| PIP-012 | Tự phát hiện Đã đăng bằng cách tìm câu trả lời của người dùng trong lần quét lại, trên các nguồn… | PRD-PIPELINE.md | B | **P0** | chưa có | — | Chưa có |
| PIP-013 | Tự phát hiện Họ phản hồi (có người trả lời dưới câu của người dùng) | PRD-PIPELINE.md | B | **P0** | chưa có | — | Chưa có |
| PIP-014 | Link theo dõi riêng cho mỗi lời (tuỳ chọn, tắt được cho cộng đồng cấm link) → Click | PRD-PIPELINE.md | B | P1 (hạ từ P0) | chưa có | — | Chưa có |
| PIP-015 | Link đặt lịch gắn mã (Google Calendar/Calendly) → Có cuộc gọi | PRD-PIPELINE.md | B | P1 | chưa có | — | Chưa có |
| PIP-016 | Ghi tay 1 cú bấm cho phần còn lại: Có cuộc gọi (tới khi có PIP-046), Có deal, Mất, Sai người, sự… | PRD-PIPELINE.md | B | P0 | chưa có | — | Chưa có (chỉ có CLI) |
| PIP-017 | Pipeline nhẹ, trạng thái tự chảy từ outcome | PRD-PIPELINE.md | B | P0 | chưa có | — | Chưa có |
| PIP-018 | Báo cáo hiệu quả chi phí theo kênh (§5.3): chi phí mỗi cuộc hội thoại = (phí gói phân bổ cho dự … | PRD-PIPELINE.md | B | **P0** | chưa có | — | Chưa có |
| PIP-019 | Giá trị deal và lý do thắng/thua (danh sách chọn) | PRD-PIPELINE.md | B | P1 | chưa có | — | Chưa có |
| PIP-020 | Ranh giới CRM: mọi trường phải hoặc engine tự điền, hoặc NBA cần đến | PRD-PIPELINE.md | B | P0 | đã có | — | Nguyên tắc |
| PIP-021 | Trọng số học = tỷ lệ thành công của segment (đã co về prior chung, không tính dữ liệu của chính … | PRD-PIPELINE.md | C | **P0** | một phần | — | Prototype một phần (tenant), prior chưa có |
| PIP-022 | Hai loại segment: segment xếp hạng = persona × loại tín hiệu × nguồn × market (dùng khi chấm điể… | PRD-PIPELINE.md | C | P0 | chưa có | — | Chưa có |
| PIP-023 | Thử nghiệm kiểu mở lời: 80% lượt hiển thị đưa kiểu tốt nhất theo trung bình lên đầu, 20% chọn th… | PRD-PIPELINE.md | C | P1 (tắt bằng cờ ở beta) | chưa có | — | Chưa có |
| PIP-024 | Học từ bỏ qua có lý do | PRD-PIPELINE.md | C | P1 | chưa có | — | Chưa có |
| PIP-025 | Hiển thị bằng chứng học ("kiểu mở lời X có tỷ lệ phản hồi gấp N lần Y ở nhóm Z") | PRD-PIPELINE.md | C | P1 | chưa có | — | Chưa có |
| PIP-026 | Setup ≤ 10 phút, có mẫu cho 2 phân khúc beachhead | PRD-PIPELINE.md | D | P0 | chưa có | — | — |
| PIP-027 | Bản đồ cộng đồng tự đề xuất: nhóm, fanpage, kênh, nguồn sự kiện | PRD-PIPELINE.md | D | P1 (beta dùng **danh sách soạn sẵn** cho 2 phân khúc beachhead, nằm trong PIP-057) | chưa có | — | — |
| PIP-028 | Lấy bù dữ liệu 30 ngày khi setup. Mục tiêu phiên đầu ≥ 10 dòng (mật độ đo ở Cổng 0) | PRD-PIPELINE.md | D | P0 | chưa có | — | — |
| PIP-029 | Nạp kho chuyên môn: upload file, dán link, crawl website của chính người bán | PRD-PIPELINE.md | D | P0 | chưa có | — | — |
| PIP-030 | Đẩy thông báo tín hiệu reply_now qua Zalo/Telegram/email, có giới hạn để không làm phiền | PRD-PIPELINE.md | E | P0 | chưa có | — | — |
| PIP-031 | Hàng đợi dùng được trên điện thoại (web responsive / PWA) | PRD-PIPELINE.md | E | P0 | chưa có | — | — |
| PIP-032 | Bot Zalo/Telegram vừa nhận forward (A11a) vừa gửi thông báo (PIP-061) | PRD-PIPELINE.md | E | Gộp vào A11a + PIP-061 (không tính là P0 riêng) | chưa có | — | — |
| PIP-033 | Webhook khi có outcome mới | PRD-PIPELINE.md | F | P1 | chưa có | — | — |
| PIP-034 | Đồng bộ đối tượng và deal sang HubSpot / Pipedrive | PRD-PIPELINE.md | F | P1 | chưa có | — | — |
| PIP-035 | Xuất sự kiện có UTM sang công cụ phân tích của khách | PRD-PIPELINE.md | F | P1 | chưa có | — | — |
| PIP-036 | API/MCP | PRD-PIPELINE.md | F | P2 | chưa có | — | — |
| PLT-001 | Tìm điểm vào ở cả bài đăng lẫn bình luận | PRD-NEN-TANG.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker): HN, X; Reddit/YouTube mới ở mức bài/video |
| PLT-002 | Lọc nhanh bằng LLM | PRD-NEN-TANG.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| PLT-003 | Bung đủ cây bình luận (Facebook, YouTube, TikTok, Voz qua provider) | PRD-NEN-TANG.md | A | P0 | chưa có | — | Chưa có cho nguồn VN |
| PLT-004 | Quét lại sau 6/24/72 giờ (nguồn Xanh) hoặc 24/72 giờ (nguồn Xám) | PRD-NEN-TANG.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker) |
| PLT-005 | Đọc luật cộng đồng (nội quy nhóm/subreddit) và gắn mức rủi ro | PRD-NEN-TANG.md | A | P0 | một phần | `conversation-worker/` | Prototype (worker), Reddit only |
| PLT-006 | Nhóm Facebook công khai qua provider, không đăng nhập (tầng 🟠) | PRD-NEN-TANG.md | A | **P0** | chưa có | — | Chưa có, chờ Cổng 0 |
| PLT-007 | Fanpage của chính người bán qua Graph API (tầng 🟢) | PRD-NEN-TANG.md | A | **P0** | chưa có | — | Chưa có |
| PLT-008 | Fanpage công khai (đối thủ, KOL) qua PPCA | PRD-NEN-TANG.md | A | P1 (hạ từ P0 để thu phạm vi beta; vẫn **nộp App Review ngay** ở Cổng 0) | chưa có | — | Chưa có |
| PLT-009 | YouTube (API chính thức, tầng 🟢) và TikTok (provider, 🟠): bình luận dưới video theo chủ đề | PRD-NEN-TANG.md | A | P0 (YouTube) · P1 (TikTok) | một phần | `conversation-worker/` | Adapter YouTube có trong worker, chưa có truy vấn VN |
| PLT-010 | Sự kiện kích hoạt: tin tuyển dụng, gói thầu công khai, doanh nghiệp mới, tin gọi vốn | PRD-NEN-TANG.md | A | **P0** (tuyển dụng) · P1 (thầu, còn lại) | chưa có | — | Chưa có |
| PLT-011 | Chụp 1 chạm: (a) forward cho bot Zalo/Telegram, (b) chia sẻ từ điện thoại (PWA share target), (c… | PRD-NEN-TANG.md | A | **P0** (a, c) · P1 (b) | một phần | `demand_signal_agent_v3.html` | (c) Prototype (v3) |
| PLT-012 | Extension "đọc khi bạn lướt": tô sáng tín hiệu trên trang người dùng đang xem, 1 chạm đưa vào hà… | PRD-NEN-TANG.md | A | P1, **chờ ý kiến luật sư** (Q7) | chưa có | — | Chưa có |
| PLT-013 | Voz, Tinhte, Viblo | PRD-NEN-TANG.md | A | P1 | đã có | `conversation-worker/` | HN: Đã có (worker) |
| PLT-014 | Gắn market, lang, source_id, source_tier (green/grey/capture), origin, license_note cho mọi tín … | PRD-NEN-TANG.md | A | P0 | chưa có | — | Chưa có |
| PLT-015 | Giữ link nguồn và câu trích để kiểm tra được | PRD-NEN-TANG.md | A | P0 | đã có | `conversation-worker/` | Đã có (worker) |
| PLT-016 | Kill switch cho từng nguồn bằng cấu hình | PRD-NEN-TANG.md | A | **P0** | chưa có | — | Chưa có |
| PLT-017 | Ứng dụng web host, có đăng nhập, lưu trữ bền vững, multi-tenant | PRD-NEN-TANG.md | B | **P0** | chưa có | — | **Chưa có, đây là khoảng cách lớn nhất** |
| PLT-018 | Chi phí LLM/dữ liệu mỗi tenant trong trần | PRD-NEN-TANG.md | B | P0 | chưa có | — | Chưa có |
| PLT-019 | Trạng thái ghi nguyên tử, chạy lại không tạo bản trùng | PRD-NEN-TANG.md | B | P0 | đã có | `conversation-worker/` | Đã có (worker) |
| PLT-020 | Vòng đời dữ liệu: văn bản gốc từ nguồn Xám, tiêu đề thread và nội dung capture tự xoá sau 30 ngà… | PRD-NEN-TANG.md | B | **P0** | chưa có | — | Chưa có |
| PLT-021 | Xử lý yêu cầu xoá dữ liệu của chủ thể trong ≤ 72 giờ, có theo dõi trạng thái và cảnh báo sắp quá… | PRD-NEN-TANG.md | B | **P0** | chưa có | — | Chưa có |
| PLT-022 | Dashboard nội bộ: phụ thuộc nguồn xám, sức khoẻ actor, chi phí theo nguồn | PRD-NEN-TANG.md | B | P0 | chưa có | — | Chưa có |
| PLT-023 | Không bao giờ yêu cầu, lưu, hay dùng thông tin đăng nhập mạng xã hội của khách | PRD-NEN-TANG.md | B | P0 | đã có | — | Nguyên tắc |
| PLT-024 | Nhật ký sự kiện hàng đợi: served, opened, accepted, skipped, expired kèm phiên, thứ hạng, làn — … | PRD-NEN-TANG.md | B | **P0** | chưa có | — | Chưa có |
| PLT-025 | Go/no-go pháp lý trước MỌI lần thu thập nguồn Xám, kể cả spike Cổng 0: ý kiến sơ bộ của luật sư,… | PRD-NEN-TANG.md | B | **P0** | chưa có | — | Chưa có |

**Tổng:** 129 yêu cầu — RAD 49 · LEN 19 · PIP 36 · PLT 25.
