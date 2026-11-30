# RIGHTLY — bản đồ repo

**RIGHTLY** — AI-Powered Revenue Intelligence & Activation Platform. Repo này chứa tài liệu sản phẩm và prototype code.

> **Quy ước gốc:** một sự thật — một chủ. Root chỉ có **ba tài liệu chính**; mọi thứ khác hoặc là một phần của chúng, hoặc là bằng chứng trong `research/`, hoặc là lịch sử trong `archive/`.

---

## Ba tài liệu chính

| Tài liệu | Trả lời câu hỏi | Chứa gì |
|---|---|---|
| **[`PRD.md`](PRD.md)** | Sản phẩm là gì, vì sao là **một** sản phẩm? | Brand tóm tắt, định vị, ba tầng + nền tảng, hợp đồng bàn giao giữa tầng, chỉ số, luật ID, dẫn nguồn |
| **[`ROADMAP.md`](ROADMAP.md)** | Đang ở đâu, khi nào mở giai đoạn tiếp? | Giai đoạn và cổng chỉ số, cổng nội bộ Pipeline, **sổ trạng thái 136 yêu cầu**, quyết định chờ, kill criteria |
| **[`KIEN-TRUC.md`](KIEN-TRUC.md)** | Xây thế nào? | Kiến trúc 4 lớp, xương sống dữ liệu, luật chung, luồng chính, chi phí, nợ kiến trúc |

## Phần chi tiết (thuộc ba tài liệu trên)

| Thư mục | Nội dung | Thuộc |
|---|---|---|
| [`prd/00-brand.md`](prd/00-brand.md) | Brand & Product Foundation — tên, tagline, vision, mission, 5 pillar, 3 tầng (đã khoá) | PRD |
| [`prd/01-radar.md`](prd/01-radar.md) | Radar — tầng 01, 56 yêu cầu `RAD` | PRD |
| [`prd/02-lens.md`](prd/02-lens.md) | Lens — tầng 02, 19 yêu cầu `LEN` | PRD |
| [`prd/03-pipeline.md`](prd/03-pipeline.md) | Pipeline — tầng 03, 36 yêu cầu `PIP` | PRD |
| [`prd/04-nen-tang.md`](prd/04-nen-tang.md) | Nền tảng dùng chung, 25 yêu cầu `PLT` | PRD |
| [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) | Thu thập, corpus, enrichment, chi phí, multi-tenancy, API nền tảng | Kiến trúc |
| [`kien-truc/02-radar.md`](kien-truc/02-radar.md) | `entity`/`occurrence`/`card`, feed, digest, SEO, API tầng 01 | Kiến trúc |
| [`kien-truc/03-phan-doan-va-hanh-dong.md`](kien-truc/03-phan-doan-va-hanh-dong.md) | Phán đoán, NBA, soạn lời, outcome, vòng học (tầng 02–03) | Kiến trúc |

---

## Cách làm việc

```bash
node scripts/docs-sync.mjs           # ghi cột Trạng thái từ ROADMAP §4.3 vào 4 PRD + sinh bảng tổng §4.1
node scripts/docs-sync.mjs --check   # chỉ kiểm, không ghi (chạy trước khi commit)
```

`--check` kiểm sáu thứ, trả mã thoát 1 nếu sai:

| Phép kiểm | Bắt lỗi gì |
|---|---|
| ID tuần tự, không trùng, đúng prefix | cấp ID sai thứ tự, dùng lại ID, ID đặt sai tầng |
| Sổ ↔ PRD khớp hai chiều | có trong PRD mà thiếu trong sổ, và ngược lại |
| Cột "Tài liệu" trong sổ đúng tài liệu sở hữu prefix | yêu cầu `LEN` nằm sai tài liệu |
| Mọi `RAD`/`LEN`/`PIP`/`PLT` được trích đều tồn tại (kể cả trong sổ) | trích ID đã bỏ hoặc gõ sai |
| Bảng tổng ROADMAP §4.1 khớp sổ | đếm tay sai |
| Link nội bộ resolve | link gãy sau khi đổi tên/tách file |

**Luật:** không sửa tay cột trạng thái trong PRD; sửa **ROADMAP §4** rồi chạy script. ID bất biến, không tái sử dụng.

---

## Bằng chứng — `research/` (không quy chuẩn)

Không dùng làm căn cứ quyết định. Khi PRD và research xung đột, **PRD thắng** và research phải được sửa hoặc ghi rõ là bằng chứng cũ.

| Tài liệu | Trả lời câu hỏi |
|---|---|
| [`research/INDEX.md`](research/INDEX.md) | Bản đồ nghiên cứu: câu hỏi → tài liệu → ngày → độ tin cậy |
| [`R01`](research/R01-thi-truong-doi-thu-toan-cau.md) | Đối thủ toàn cầu: 5 nhóm, ~70 sản phẩm, giá thật, bảng "ai đóng được vòng nào" |
| [`R02`](research/R02-viet-nam-va-sea.md) | Việt Nam và SEA: TDS, D2, Base, trần giá, luật dữ liệu 1/1/2026 |
| [`R03`](research/R03-san-pham-da-kiem-chung.md) | 5 sản phẩm đọc trực tiếp: FalcoScan, AIIStack, OpenPitch, MRRScout, StartupRadar |
| [`R04`](research/R04-nguon-du-lieu-va-phap-ly.md) | Nguồn dữ liệu, giá, điều khoản, rủi ro phụ thuộc nền tảng |
| [`R05`](research/R05-chien-luoc-swot-pestel.md) | Chiến lược: SWOT, PESTEL, 5 lựa chọn, kill criteria, 90 ngày |
| [`R06`](research/R06-disrupt-radar.md) | Disrupt Radar — benchmark của tầng 01 |
| [`R07`](research/R07-oss-va-du-lieu.md) | Mã nguồn mở theo lớp kiến trúc, license, nhà cung cấp dữ liệu |

---

## Lịch sử — `archive/`

Các phiên bản đã bị thay thế, giữ làm dấu vết quyết định. **Không trích dẫn archive làm căn cứ.** Xem [`archive/README.md`](archive/README.md).

---

## Prototype code

| Đường dẫn | Là gì |
|---|---|
| `conversation-worker/` | Worker Node v0.4: HN/YouTube/Reddit/X, chấm bình luận, hàng đợi. Test 5/5 pass nhưng **chạy trên API giả lập**, chưa từng gọi API thật |
| `prototype/rightly.html` | Prototype tương tác **một ứng dụng** RIGHTLY (D11, một file, dữ liệu minh hoạ, localStorage). Radar GĐ1–2: feed 3 làn, làn Nỗi đau, chủ đề, thực thể, thị trường của tôi, digest, danh sách chờ, quản trị; báo cáo giả thuyết một trang (RAD-029–032: dữ liệu cầu nội bộ, tiến trình ước lệ, đồng ý/không đồng ý, chia sẻ, xuất .md, hạn mức 3/tháng, 1 cho khách) kèm 3 báo cáo mẫu và chế độ chụp màn hình (RAD-037); trang tổng hợp chia sẻ được "Top 5 nỗi đau tuần này", "Sản phẩm AI đang lên" (RAD-035). Gói Solo (bật ở Quản trị hoặc lời mời từ danh sách chờ) biến thẻ chủ đề/thực thể thành việc và thêm mục "Việc của tôi": hàng đợi 7:3 với điểm Lens, NBA + lời soạn sẵn, kiểm tra nói rõ danh tính và lặp khuôn, kết quả 1 chạm, pipeline, hiệu quả chi phí, thông báo nóng. Mô phỏng alpha: 2 dự án trong một workspace, "Sang ngày mới", vòng Zalo "Trả lời ngay" (mở bài → dán lời → báo đã đăng), dán link / forward bot (PIP-032), gộp bình luận theo người (LEN-001), segment học (PIP-022), chi phí mỗi tenant (PLT-018), dashboard alpha; Quản trị có bộ mẫu câu trả lời tốt (PIP-011) và yêu cầu xoá dữ liệu 72 giờ (PLT-021) |
| `demand_signal_agent_v3.html` | Prototype UI một file, gọi API thật trong trình duyệt, **không lưu trữ bền** |

Đây là prototype tham chiếu — **không phải kiến trúc đích**. Prototype first, được viết lại toàn bộ khi cần (ROADMAP §1). Hiện trạng kỹ thuật: [`KIEN-TRUC.md`](KIEN-TRUC.md) §5.

---

## Nợ tài liệu đã biết

| # | Nợ | Trạng thái |
|---|---|---|
| 1 | ~~Pipeline chưa có PRD sống~~ | ✅ đã sửa |
| 2 | ~~Hai hệ ID~~ | ✅ đã sửa — một bộ ID cho mỗi tầng, sổ ở ROADMAP §4 |
| 3 | ~~Cross-reference gãy~~ | ✅ đã sửa |
| 4 | ~~Yêu cầu tầng 02 và nền tảng nằm nhờ trong PRD Pipeline~~ | ✅ đã sửa — tách `prd/02`, `prd/04` |
| 5 | ~~Nhiều tài liệu ở root, dễ miss~~ | ✅ đã sửa — root còn 3 tài liệu chính; sổ trạng thái hợp nhất vào ROADMAP |
| 6 | `kien-truc/03` phục vụ cả tầng 02 và 03 | ⏳ để ngỏ — tách khi tầng 02 thành việc thật |
| 7 | Research cũ trong `research/` còn link theo bố cục trước | ⏳ chấp nhận — là bằng chứng lịch sử; `R01`–`R07` là bản có hiệu lực |

---

## Ghi chú vận hành

- **Đã có git.** Baseline `be9ef83` (29/11/2026) chụp toàn bộ trạng thái trước tái cấu trúc — mọi thay đổi đều có đường lùi.
- Tên file/thư mục: PRD dùng tiếng Việt không dấu chữ hoa ở cấp tài liệu; phần chi tiết dùng số thứ tự (`01-`, `02-`) để giữ thứ tự đọc.
- Liên kết nội bộ ghi rõ **tên file** (`prd/02-lens.md` §5). Trích yêu cầu thì dùng **ID** (`LEN-012`), không dùng số mục.
- Trước khi commit: `node scripts/docs-sync.mjs --check`.
