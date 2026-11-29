# RIGHTLY — Bản đồ tài liệu

Repo này chứa **tài liệu sản phẩm** của RIGHTLY (AI-Powered Revenue Intelligence & Activation Platform) và **prototype** code đi kèm.

> **Quy ước:** một sự thật — một chủ. Mỗi tài liệu sở hữu một nhóm sự thật; nơi khác chỉ **trích một câu + link**, không định nghĩa lại.

---

## 1. Thương hiệu

| Tài liệu | Nội dung | Trạng thái |
|---|---|---|
| [`BRAND-FOUNDATION.md`](BRAND-FOUNDATION.md) | Tên, category, tagline (phân cấp), vision, mission, triết lý 5 pillar, kiến trúc 3 tầng, quy tắc dùng | ✅ **Đã chốt** — nguồn duy nhất |

Mọi nội dung thương hiệu — website, pitch deck, investor presentation, ngôn ngữ trong app — **trích từ đây**. Không sửa cục bộ ở nơi khác.

---

## 2. Tài liệu có hiệu lực (normative)

| Tài liệu | Sản phẩm | Nội dung | Phiên bản |
|---|---|---|---|
| [`PRD.md`](PRD.md) | **Radar** — tầng 01, GĐ1–2 | Yêu cầu sản phẩm: vấn đề, người dùng, chỉ số, luồng, yêu cầu `R-*`, chấm điểm, nguồn, cổng phát hành | 4.1 |
| [`YEU-CAU.md`](YEU-CAU.md) | **Sổ yêu cầu** (register) | Nguồn duy nhất cho **trạng thái** của 129 yêu cầu · luật ID bất biến · từ vựng 6 giá trị | 1.0 |
| [`PRD-PIPELINE.md`](PRD-PIPELINE.md) | **Pipeline** — tầng 03, GĐ3 | Yêu cầu sản phẩm Pipeline: hàng đợi + NBA, chấm điểm, ba tầng dữ liệu, gói giá, cổng, đối thủ & truy cập nền tảng | 3.2 |
| [`KIEN-TRUC-RADAR.md`](KIEN-TRUC-RADAR.md) | **Radar** — GĐ1–2 | Kiến trúc: mô hình dữ liệu (`entity`/`occurrence`/`card`), thu thập theo làn, feed, digest, SEO, API | 1.1 |
| [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md) | nền tảng (Radar + Pipeline) | Kiến trúc nền tảng: xương sống, schema corpus, thu thập, enrichment, chi phí, triển khai, multi-tenancy, API nền tảng | 3.0 |
| [`KIEN-TRUC-PIPELINE.md`](KIEN-TRUC-PIPELINE.md) | **Pipeline** — tầng 03, GĐ3 | Kiến trúc Pipeline: bảng riêng tenant, phán đoán, NBA, soạn lời, outcome, vòng học, API sản phẩm | 3.0 |

### Cách trạng thái được quản

Văn bản yêu cầu nằm ở PRD. **Trạng thái nằm ở [`YEU-CAU.md`](YEU-CAU.md)** — một dòng mỗi yêu cầu.

```bash
node scripts/docs-sync.mjs           # ghi cột Trạng thái từ sổ vào PRD
node scripts/docs-sync.mjs --check   # chỉ kiểm, không ghi (chạy trước khi commit)
```

`--check` kiểm bốn thứ và trả mã thoát 1 nếu sai:

| Phép kiểm | Bắt lỗi gì |
|---|---|
| ID tuần tự, không trùng | Cấp ID sai thứ tự, dùng lại ID |
| Sổ ↔ PRD khớp hai chiều | Có trong PRD mà thiếu trong sổ, và ngược lại |
| Mọi `RAD-nnn`/`PIP-nnn` được trích đều tồn tại | Trích ID đã bỏ hoặc gõ sai |
| Link nội bộ resolve | Link gãy sau khi đổi tên/tách file |

**Không sửa tay cột "Trạng thái" trong PRD** — lần chạy sau sẽ ghi đè.

**Đọc theo vai:**

| Vai | Thứ tự |
|---|---|
| Product / CPO | `BRAND-FOUNDATION` → `PRD` → `KIEN-TRUC-RADAR` |
| Kỹ thuật / thiết kế | GĐ1–2: `PRD` → `KIEN-TRUC-NEN-TANG` → `KIEN-TRUC-RADAR` · GĐ3: `PRD-PIPELINE` → `KIEN-TRUC-NEN-TANG` → `KIEN-TRUC-PIPELINE` |
| Sales / founder bán hàng | `BRAND-FOUNDATION` §1, §5, §6.3 → `PRD` §1–5 |
| Investor | `BRAND-FOUNDATION` → `PRD` §1–5, §12 → `PRD-PIPELINE` §11 |

---

## 3. Bằng chứng — **không quy chuẩn**

Các tài liệu này cung cấp bằng chứng và phân tích, **không** dùng làm căn cứ ra quyết định sản phẩm.

| Tài liệu | Dùng cho |
|---|---|
| [`research/`](research/) | Nghiên cứu sâu sản phẩm tham chiếu (Disrupt Radar): mô hình dữ liệu, UX, one-pager, điểm yếu |
| [`PHAN-TICH-DOI-THU-DISRUPT-RADAR.md`](PHAN-TICH-DOI-THU-DISRUPT-RADAR.md) | Kết quả chạy thử báo cáo giả thuyết; nhóm đối thủ theo dõi nhóm Facebook |
| [`NGHIEN-CUU-OSS-VA-DU-LIEU.md`](NGHIEN-CUU-OSS-VA-DU-LIEU.md) | Mã nguồn mở theo lớp kiến trúc, license, nhà cung cấp dữ liệu và giá |
| [`reviews/`](reviews/) | Kết quả review theo từng mốc thời gian; phát hiện đã được hợp nhất vào PRD §16.1 và `KIEN-TRUC-RADAR` §18 |

---

## 4. Lịch sử

[`archive/`](archive/README.md) — các phiên bản đã bị thay thế, giữ làm dấu vết quyết định. **Không trích dẫn archive làm căn cứ** — từ Đợt 2, trong archive không còn tài liệu nào có hiệu lực.

---

## 5. Prototype code

| Đường dẫn | Là gì |
|---|---|
| `conversation-worker/` | Worker Node v0.4: HN/YouTube/Reddit/X, chấm bình luận, hàng đợi. Test 5/5 pass nhưng **chạy trên API giả lập**, chưa từng gọi API thật |
| `demand_signal_agent_v3.html` | Prototype UI "Demand Ledger v3" một file, gọi API thật trong trình duyệt, **không có lưu trữ bền** |

Đây là prototype tham chiếu — **không phải kiến trúc đích**. `KIEN-TRUC-NEN-TANG.md` §12.0 ghi lại hiện trạng kỹ thuật và những gì phải xây lại.

---

## 6. Nợ tài liệu đã biết

| # | Nợ | Trạng thái |
|---|---|---|
| 1 | ~~Pipeline chưa có PRD sống~~ | ✅ **Đã sửa Đợt 2** — nâng thành `PRD-PIPELINE.md` |
| 2 | ~~Hai hệ ID~~ | ✅ **Đã sửa** — toàn bộ về `RAD-nnn` / `PIP-nnn`; sổ `YEU-CAU.md` là nguồn duy nhất |
| 3 | Sáu cross-reference gãy (nay ở `KIEN-TRUC-PIPELINE.md`) | ✅ **Đã sửa Đợt 1** |
| 4 | 15 tham chiếu `PRD §x` trần (nay ở `KIEN-TRUC-PIPELINE.md`) | ✅ **Đã sửa Đợt 2** — nay là `PRD-PIPELINE §x` |
| 5 | `archive/06-kien-truc-v1.md` còn 3 link gãy (viết theo vị trí cũ ở root) | ✅ **Đã sửa** — repo không còn link gãy nào |

---

## 7. Ghi chú vận hành

- **Đã có git.** Baseline commit `be9ef83` (29/11/2026) chụp toàn bộ trạng thái trước tái cấu trúc — mọi thay đổi tài liệu đều có đường lùi.
- `.gitignore` loại trừ `.DS_Store`, `.gstack/`, `node_modules/`, `data/`, `out/`, `config.json`, `.env*`.
- Tên file dùng tiếng Việt không dấu, chữ hoa; giữ nguyên để không gãy liên kết.
- Liên kết nội bộ ghi rõ **tên file** (`PRD.md` §5). Trích yêu cầu thì dùng **ID** (`PIP-041`), không dùng số mục.
- Trước khi commit thay đổi tài liệu: `node scripts/docs-sync.mjs --check`.
