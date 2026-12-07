# Research — bản đồ bằng chứng

**Trạng thái:** không quy chuẩn. Research là **bằng chứng**, không phải căn cứ quyết định.
Khi PRD và research xung đột: **PRD thắng**, và research phải được sửa hoặc ghi rõ là bằng chứng cũ.

**Quy ước:** mọi số liệu phải có nguồn + ngày truy cập. Không đọc được nguồn thì ghi **"chưa kiểm chứng"**. Không tìm thấy không có nghĩa là không tồn tại.

---

## Bản đồ: câu hỏi → tài liệu

| Câu hỏi | Tài liệu | Ngày | Độ tin cậy | Dùng ở đâu |
|---|---|---|---|---|
| Đối thủ toàn cầu làm gì, giá bao nhiêu, ai đóng được vòng nào? | [`R01`](R01-thi-truong-doi-thu-toan-cau.md) | 29/11/2026 | Cao (giá đọc trang chính thức) | `PRD.md` §6 |
| Việt Nam và SEA đã có ai làm chưa? Khoảng trống có thật không? | [`R02`](R02-viet-nam-va-sea.md) | 29–30/11/2026 | **Cao** cho "đã có người làm"; **trung bình** cho "Radar còn trống" (bằng chứng phủ định) | `PRD.md` §6, `ROADMAP.md` §6 |
| 5 sản phẩm cụ thể (FalcoScan, AIIStack, OpenPitch, MRRScout, StartupRadar) thật sự làm gì? | [`R03`](R03-san-pham-da-kiem-chung.md) | 30/11/2026 | Cao — đọc trực tiếp trang + OpenAPI + Wayback | `PRD.md` §6, `prd/02-lens.md` |
| Nguồn dữ liệu nào dùng được, giá thật, điều khoản, rủi ro bị cắt? | [`R04`](R04-nguon-du-lieu-va-phap-ly.md) | 29/11/2026 | Cao (giá/điều khoản chính thức); một số provider **chưa kiểm chứng** | `KIEN-TRUC.md` §3, §5; `prd/04-nen-tang.md` |
| Nên đi hướng nào? SWOT, PESTEL, kill criteria? | [`R05`](R05-chien-luoc-swot-pestel.md) | 30/11/2026 | Phân tích (không phải bằng chứng) | `ROADMAP.md` §6 |
| Disrupt Radar — benchmark tầng 01 | [`R06`](R06-disrupt-radar.md) | 29/11/2026 | Cao (đọc app + API + Wayback) | `prd/01-radar.md` |
| Mã nguồn mở và nhà cung cấp dữ liệu theo lớp kiến trúc | [`R07`](R07-oss-va-du-lieu.md) | 29/11/2026 | Trung bình (giá/tính năng của OSS thay đổi) | `kien-truc/01-nen-tang.md` |
| Đối thủ tổ chức khám phá và hành động trong một hay nhiều ứng dụng? | [`R08`](R08-kien-truc-ung-dung-doi-thu.md) | 30/11/2026 | Cao cho ảnh trang chính thức/App Store; chưa xem giao diện sau đăng nhập | `PRD.md` §3, `ROADMAP.md` D11 |
| Ba tab Hỏi RIGHTLY, Cơ hội, Theo dõi: đối thủ làm thế nào, người dùng cư xử ra sao, hiện trạng prototype? | [`R09`](R09-ux-ba-tab.md) | 01/12/2026 | Trung bình (phần lớn trang nhà cung cấp, số "tự công bố" ghi rõ; chưa xem giao diện sau đăng nhập; chưa phỏng vấn người dùng) | bằng chứng cũ: thiết kế ba tab đã bỏ ngày 07/12/2026 |
| AlphaSignal làm sản phẩm tin AI thế nào: giao diện, cách viết, bản tin, lớp cho agent? | [`R10`](R10-alphasignal.md) | 07/12/2026 | Cao cho điều đọc trực tiếp; số liệu là số họ tự công bố | `DESIGN.md`, `kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md` §12 |

---

## Lịch sử cô đọng

Bản đầy đủ của research trước khi tái cấu trúc (18 file, ~8.100 dòng) nằm trong git history:

| Bản cô đọng | Từ | Ghi chú |
|---|---|---|
| `R01` | 5 file khảo sát nhóm monitoring / SMB intent / buyer-intent / outreach / revenue intelligence | cắt ~80% văn xuôi, giữ bảng giá + bài học + "chưa kiểm chứng" |
| `R02` | 1 file VN/SEA + phần VN của file buyer-intent | giữ gần nguyên (bằng chứng VN mỏng) |
| `R03` | 5 file sản phẩm + bản tổng hợp ngắn | giữ bảng + sự thật kiểm chứng được |
| `R04` | 1 file nguồn dữ liệu | đổi tên, giữ nguyên nội dung |
| `R05` | 3 file chiến lược (SWOT/PESTEL, đánh giá toàn sản phẩm, tổng hợp thị trường) | gộp, bỏ lặp |
| `R06` | 3 file Disrupt Radar (phân tích, bằng chứng, đối thủ) | gộp |
| `R07` | 1 file ở root | đổi tên, giữ nguyên |

Tìm bản đầy đủ: `git log --all -- research/` và commit ngay trước commit "research: cô đọng và cấu trúc lại".

---

## Nguyên tắc cập nhật

1. **Một câu hỏi — một tài liệu.** Thêm bằng chứng mới thì sửa tài liệu hiện có, không tạo file mới, trừ khi là một câu hỏi mới.
2. **Ghi ngày truy cập** cho mọi giá và điều khoản.
3. **Giữ nhãn tin cậy** (thống nhất toàn bộ research):
   `[CT]` = đọc trực tiếp trang/tài liệu chính thức · `[FP]` = **báo cáo first-party của chính nhà cung cấp**, có ngày công bố (phải đọc như marketing có số) · `[B3]`/`[TT-3]` = nguồn thứ ba có ngày · `[CK]` = chưa kiểm chứng.
4. **Không xoá phát hiện bất lợi.** Bằng chứng phản bác giả thuyết của RIGHTLY phải được giữ — đó là lý do tồn tại của research.
