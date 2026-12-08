# RIGHTLY — bản đồ repo

**RIGHTLY:** AI-Powered Revenue Intelligence & Activation Platform. Repo chứa tài liệu sản phẩm, app thật (`app/`) và prototype.

> **Quy ước:** một sự thật, một chủ. Mỗi điều chỉ được định nghĩa ở một tài liệu; nơi khác dẫn tới đó. Lịch sử nằm trong git và `ROADMAP.md` §7, không giữ bản cũ trong repo.

## Tài liệu chính

| Tài liệu | Trả lời câu hỏi |
|---|---|
| [`planning/`](planning/README.md) | **Đang làm gì, theo quyết định nào?** 4 EPIC và 25 quyết định CPO ngày 07/12/2026 (cổng 25/12 đo trên Radar công khai) |
| [`PRD.md`](PRD.md) | Sản phẩm là gì, vì sao là một sản phẩm: định vị, ba tầng + nền tảng, chỉ số |
| [`ROADMAP.md`](ROADMAP.md) | Giai đoạn, cổng, **sổ trạng thái 137 yêu cầu**, quyết định, nhật ký §7 |
| [`KIEN-TRUC.md`](KIEN-TRUC.md) | Xây thế nào: 4 lớp, xương sống dữ liệu, luật chung, chi phí |
| [`DESIGN.md`](DESIGN.md) | Trông thế nào: hệ thiết kế app đọc (học AlphaSignal, v0.5) |
| [`AGENTS.md`](AGENTS.md) | Agent làm việc thế nào: quy trình, kiểm tra, commit, dọn dẹp, khi nào phải hỏi |

## Phần chi tiết

| Tài liệu | Nội dung |
|---|---|
| [`prd/00-brand.md`](prd/00-brand.md) | Tên, tagline, vision, mission, 5 pillar, 3 tầng (**đã khoá**) |
| [`prd/01-radar.md`](prd/01-radar.md) | Radar, tầng 01, yêu cầu `RAD` |
| [`prd/02-lens.md`](prd/02-lens.md) | Lens, tầng 02, yêu cầu `LEN` |
| [`prd/03-pipeline.md`](prd/03-pipeline.md) | Pipeline, tầng 03, yêu cầu `PIP` |
| [`prd/04-nen-tang.md`](prd/04-nen-tang.md) | Nền tảng dùng chung, yêu cầu `PLT` |
| [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md) | Trang quản trị, sổ nguồn cấu hình được, **10 điều không thể thương lượng** |
| [`prd/07-feed-va-goi-su-dung.md`](prd/07-feed-va-goi-su-dung.md) | Feed lắp từ sự kiện có kiểu, chống giọng AI, gói trường hợp dùng |
| [`prd/09-san-pham-va-ma-nguon-mo.md`](prd/09-san-pham-va-ma-nguon-mo.md) | Tin sản phẩm mới và mã nguồn mở (Hacker News, GitHub, Product Hunt, Unikorn) |
| [`kien-truc/01-nen-tang.md`](kien-truc/01-nen-tang.md) | Thu thập, corpus, chi phí, SQLite + `sqlite-vec`, llama.cpp |
| [`kien-truc/02-radar.md`](kien-truc/02-radar.md) | `entity` / `occurrence` / `card`, feed, API tầng 01 |
| [`kien-truc/03-phan-doan-va-hanh-dong.md`](kien-truc/03-phan-doan-va-hanh-dong.md) | Phán đoán, NBA, soạn lời, vòng học (tầng 02–03) |
| [`kien-truc/04-du-lieu-da-nguon.md`](kien-truc/04-du-lieu-da-nguon.md) | 5 lớp dữ liệu đa nguồn; thêm nguồn hay kiểu sự kiện chỉ chạm cấu hình |
| [`kien-truc/05-lat-a0.md`](kien-truc/05-lat-a0.md) | Đặc tả worker đang chạy: DB, hàng đợi, ngân sách, cổng pháp lý, vòng đời dữ liệu (code trỏ tới các mục của nó) |
| [`kien-truc/06-lat-b-ban-tin.md`](kien-truc/06-lat-b-ban-tin.md) | Lát B: app đọc, số mỗi ngày, tự đăng |
| [`kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md`](kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md) | Dây chuyền nội dung: template, LLM viết, bộ kiểm, cách viết học AlphaSignal (§12) |
| [`Operation_Instructions.md`](Operation_Instructions.md) | Hướng dẫn chạy app trên localhost: mở app, lệnh, dữ liệu, lỗi hay gặp |
| [`deploy/local/run.sh`](deploy/local/run.sh) | Chạy app trên localhost (build, web, worker, dừng); DB `data/local/rightly.db`. Bản demo trên linux-box đã huỷ 08/12/2026 |

## Bằng chứng: `research/`

Không phải căn cứ quyết định; PRD và research xung đột thì PRD thắng. Bản đồ: [`research/INDEX.md`](research/INDEX.md).

| Tài liệu | Nội dung |
|---|---|
| [`R01`](research/R01-thi-truong-doi-thu-toan-cau.md) | Đối thủ toàn cầu: 5 nhóm, ~70 sản phẩm, giá thật |
| [`R02`](research/R02-viet-nam-va-sea.md) | Việt Nam và SEA, luật dữ liệu |
| [`R03`](research/R03-san-pham-da-kiem-chung.md) | 5 sản phẩm đọc trực tiếp |
| [`R04`](research/R04-nguon-du-lieu-va-phap-ly.md) | Nguồn dữ liệu, giá, điều khoản |
| [`R05`](research/R05-chien-luoc-swot-pestel.md) | SWOT, PESTEL, kill criteria |
| [`R06`](research/R06-disrupt-radar.md) | Disrupt Radar, benchmark tầng 01 |
| [`R07`](research/R07-oss-va-du-lieu.md) | Mã nguồn mở theo lớp, license |
| [`R08`](research/R08-kien-truc-ung-dung-doi-thu.md) | Đối thủ tổ chức "khám phá" và "hành động" |
| [`R09`](research/R09-ux-ba-tab.md) | UX ba tab cũ (Hỏi RIGHTLY, Cơ hội, Theo dõi); bằng chứng cũ |
| [`R10`](research/R10-alphasignal.md) | AlphaSignal: hình mẫu giao diện và cách viết |

## Code

| Đường dẫn | Là gì |
|---|---|
| `app/` | **App thật:** Next.js + SQLite, worker chạy nguồn, chọn tin, LLM viết, chốt số. Lệnh: `npm test`, `npm run typecheck`, `npm run worker -- <lệnh>` |
| `scripts/` | Lấy dữ liệu từng nguồn (`<nguồn>-fetch.mjs`), dựng bản ghi (`records.mjs`), dựng feed prototype (`feed-build.mjs`, `feed-check.mjs`), lớp ý nghĩa (`semantic.mjs`), tải model (`llama-setup.mjs`), kiểm tài liệu (`docs-sync.mjs`). Cách thêm hay chạy một nguồn: `AGENTS.md` §8 |
| `config/` | Bản khai nguồn, kiểu sự kiện, template nội dung, cấu hình worker và nhà cung cấp AI |
| `prototype/rightly.html` | Prototype một file (dữ liệu thật chụp 01–03/12/2026), mở ở `/prototype` của app chạy trên localhost. **Không phải kiến trúc đích**; một số tab (Cơ hội, Hỏi RIGHTLY) theo thiết kế đã bỏ ngày 07/12/2026 |
| `conversation-worker/`, `demand_signal_agent_v3.html` | Prototype đời đầu, giữ làm bằng chứng cho sổ §4.3 (AGENTS.md §10.2) |

## Kiểm tài liệu

```bash
node scripts/docs-sync.mjs           # ghi cột Trạng thái từ ROADMAP §4.3 vào 4 PRD + bảng tổng §4.1
node scripts/docs-sync.mjs --check   # chỉ kiểm (chạy trước khi commit)
```

`--check` bắt:
- ID sai thứ tự hay trùng;
- sổ và PRD lệch nhau;
- yêu cầu nằm sai tài liệu;
- trích ID không tồn tại;
- bảng tổng đếm sai;
- link nội bộ gãy.

Không sửa tay cột trạng thái trong PRD; sửa `ROADMAP.md` §4 rồi chạy script. ID bất biến, không tái sử dụng.

**Quy ước viết:**
- liên kết nội bộ ghi rõ tên file (`prd/02-lens.md` §5);
- trích yêu cầu thì dùng ID (`LEN-012`);
- tiếng Việt trong văn bản, tên riêng tiếng Anh giữ nguyên.
