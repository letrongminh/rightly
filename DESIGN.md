# DESIGN.md — hệ thiết kế RIGHTLY (app đọc, lát B)

**Phiên bản:** 0.5 · **Ngày:** 07/12/2026 · **Đổi ở 0.5:** học giao diện AlphaSignal (CPO 07/12/2026: "Copy cách họ làm UI/UX"; [`research/R10-alphasignal.md`](research/R10-alphasignal.md), [`planning/doc-nhu-san-pham-tin-ai.md`](planning/doc-nhu-san-pham-tin-ai.md)). Nền tối mặc định, xám trung tính, nhấn cam; tiêu đề serif hẹp, meta mono viết hoa; viền 1 px, góc vuông; thanh mục RADAR · BẢN TIN · CHỦ ĐỀ · CÔNG TY và thanh đáy trên điện thoại; Radar dạng lưới có chân thẻ; trang tin dạng bài; trang công ty và chủ đề (§3, §4, §5, §6.1, §6.3–§6.5, §6.10, §8). Token đo bằng computed style trên alphasignal.ai ngày 07/12/2026. · **Đổi ở 0.4:** Theo dõi công ty, Lưu theo tài khoản, ô tìm ⌘K và trang `/tim`, menu "…" khi đã đăng nhập, đầu trang có Tìm / Đã lưu / Theo dõi (§6.4, §6.9). **Đổi ở 0.3:** tương tác V1b (`kien-truc/09` §8, CPO chốt 06/12/2026): cả khối thẻ là một link, mở tin trong ngăn chi tiết, Đã đọc làm mờ, Lưu trong trình duyệt + trang `/da-luu`, lời mời đăng nhập cho khách bấm phản hồi (§6.8). **Đổi ở 0.2:** lớp thị giác V1 từ prototype ([`kien-truc/09`](kien-truc/09-giao-dien-prototype-vao-app.md), CPO duyệt 06/12/2026, chọn kiểu thẻ A): ô thực thể, thẻ có viền trên Radar, câu trạng thái thị trường, khối theo làn, chủ đề cuộn ngang, cột phụ. · **Nguồn:** token lấy nguyên từ `prototype/rightly.html` (khối `:root` và chế độ tối); quyết định G1–G9 và F1–F12 của design review ([`kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md`](kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md) §1, §6, §8). Giọng và tagline: [`prd/00-brand.md`](prd/00-brand.md) (đã khoá, file này không định nghĩa lại).

Mọi màn của app (`app/`) dùng file này. Có điều chưa ghi ở đây thì theo prototype. Muốn lệch khỏi file này thì sửa file trước, rồi mới sửa giao diện.

## 1. Nguyên tắc

1. **Nội dung trước, giải thích sau.** Màn đầu ở 390 px phải thấy tin chính. Bộ lọc, chủ đề, gợi ý nằm dưới tin.
2. **Thật và có nguồn.** Mỗi tin có một dòng nguồn (tên nguồn · ngày · link). Không số không nhãn, không trích dẫn cắt giữa câu.
3. **Đọc như bản tin, không như bảng điều khiển.** Danh sách có đường kẻ, không xếp chồng thẻ có bóng. Bóng chỉ dùng cho lớp nổi (sheet, menu).
4. **Cá nhân hoá nằm trong chữ.** Không có nhãn hay khối "Liên quan tới bạn". Câu nối nằm cuối Nhận định (`07` §3.3).
5. **Ít chữ trang trí.** Không nhãn "Mới" trên mọi tin, không chip "+0", không lặp băng cảnh báo nguồn.

## 2. Tên gọi

| Thứ | Tên | Không dùng |
|---|---|---|
| Màn chính `/` | **Radar** | "Hôm nay", "Feed", "Trang chủ" |
| Một số bản tin `/b/<số>` | "Số 7 · Thứ Hai 14/12/2026" | "Digest #7" |
| Trang một tin `/t/<card>` | tiêu đề của tin | — |
| Logo chữ | `RIGHTLY` (viết hoa toàn bộ, `prd/00` §6.4) | "Rightly", "rightly" |
| Phản hồi | "Đáng đọc" / "Không hợp" | "Thích", "👍" |
| Tin đã gỡ | "Tin đã được gỡ" | "Lỗi", "Không tìm thấy" |

## 3. Màu

Dùng biến CSS, không viết mã màu trực tiếp trong component. **Tối là mặc định** (giống hình mẫu), không theo `prefers-color-scheme`. Người đọc chọn Sáng bằng nút trên đầu trang (`data-theme="light"`, lưu `rightly-theme`).

| Token | Tối (mặc định) | Sáng | Dùng cho |
|---|---|---|---|
| `--bg` | `oklch(0.1275 0 0)` | `oklch(0.985 0 0)` | nền trang, nền thẻ |
| `--surface` | `oklch(0.1275 0 0)` | `oklch(1 0 0)` | khối nội dung, sheet |
| `--surface-2` | `oklch(0.219 0 0)` | `oklch(0.955 0 0)` | ô hình đầu thẻ, tin đã đọc, hover |
| `--sunk` | `oklch(0.18 0 0)` | `oklch(0.94 0 0)` | ô nhập |
| `--ink` | `oklch(0.88 0 0)` | `oklch(0.2 0 0)` | tiêu đề |
| `--text` | `oklch(0.7 0 0)` | `oklch(0.36 0 0)` | chữ thân |
| `--muted` | `oklch(0.62 0 0)` | `oklch(0.47 0 0)` | dòng meta |
| `--faint` | `oklch(0.55 0 0)` | `oklch(0.5 0 0)` | dấu ngăn, chữ phụ nhất (≥ 4,5:1) |
| `--line` | `oklch(0.247 0 0)` | `oklch(0.9 0 0)` | mọi viền 1 px |
| `--accent` | `oklch(0.72 0.161 46.6)` | `oklch(0.56 0.17 46.6)` | nhấn cam: mục đang xem, ▲ đã chọn, link, vòng tiêu điểm |
| `--accent-soft` | cam 14 % | cam 12 % | nền nút đã chọn |
| `--on-accent` | `oklch(0.1275 0 0)` | trắng | chữ trên nền cam |
| `--lane-*` | product xanh `oklch(0.74 0.12 250)`, invest vàng `oklch(0.8 0.13 85)`, event ngọc `oklch(0.76 0.11 175)`, demand hồng `oklch(0.72 0.15 15)` | đậm hơn cùng sắc | chỉ chấm và chữ nhỏ của làn |
| `--good` / `--warn` / `--bad` (+ `-soft`) | xanh lá / vàng / đỏ sáng | đậm | trạng thái |
| `--av-0`…`--av-7` | như cũ | như cũ | tông ô thực thể; ô lớn đầu thẻ dùng tông này pha 22 % trên `--surface-2` |
| `--scrim` | `oklch(0 0 0 / .7)` | `oklch(0.2 0 0 / .45)` | nền sau sheet |

- Không dùng màu cho cả khối. Màu chỉ xuất hiện ở ba chỗ: nhấn cam, chấm làn, ô thực thể.
- Đầu trang: nền `--bg` trong suốt 72 % + `backdrop-filter: blur(12px)`, viền dưới `--line`.
- Tương phản: chữ thường ≥ 4,5:1, chữ lớn ≥ 3:1. Tối: `--text` trên `--bg` ≈ 8:1, `--muted` ≈ 5,9:1, `--faint` ≈ 4,6:1.

## 4. Chữ

Hình mẫu dùng Instrument Serif, Funnel Sans, CP Mono. Hai font đầu không có bộ tiếng Việt (vỡ dấu khi thử ngày 07/12/2026). CP Mono là font trả phí. RIGHTLY dùng các font gần nhất có đủ tiếng Việt, tự host ở `app/public/fonts/` (woff2, các bộ latin, latin-ext, vietnamese; ≈ 436 KB):

| Vai | Họ chữ | Thay cho |
|---|---|---|
| `--f-display`: tiêu đề trang, tiêu đề bài, tên công ty | **Noto Serif Display**, độ rộng 62,5 %, 400 | Instrument Serif |
| `--f-title`: tiêu đề tin trong lưới | **Inter Tight** 500 | Funnel Sans |
| `--f-body`: chữ thân | **Inter** 400/500/600, letter-spacing −0,006em | Inter |
| `--f-mono`: thanh mục, meta, nhãn, nút chân thẻ | **JetBrains Mono** 400, VIẾT HOA, letter-spacing 0,08em | CP Mono |

| Vai | Cỡ / dòng |
|---|---|
| Tiêu đề trang (Radar, công ty, chủ đề, số) | serif 40/44 (390 px: 32/36) |
| Tiêu đề bài `/t` | serif 40/46, giữa (390 px: 30/34) |
| Tiêu đề tin trong lưới | Inter Tight 18/23 (tin chính 22/27) |
| Chữ thân, tóm tắt | Inter 15/23 (trang bài 17/28) |
| Meta, thanh mục, nhãn | mono 12/16, viết hoa |

- **Chữ mono viết hoa 12 px** là ngoại lệ duy nhất của luật "không dưới 13 px". Nó chỉ dùng cho nhãn ngắn: tên mục, làn, nguồn, ngày. Hình mẫu dùng 11 px; RIGHTLY tăng lên 12 px.
- **Độ dài dòng:** khối đọc của trang bài tối đa 680 px. Tóm tắt trong lưới cắt 2 dòng, tiêu đề cắt 3 dòng.
- **Thứ bậc:** sự kiện là tiêu đề (F5). Tên thực thể nằm ở ô đầu thẻ và trong dòng meta, không bao giờ làm tiêu đề.

## 5. Khoảng cách, bo góc, lớp

- **Thang khoảng cách:** 4 · 8 · 12 · 16 · 24 · 32 · 48 px. Lề trang 16 px ở 390 px, 24 px từ 768 px.
- **Giữa hai tin:** 20–24 px, có `1px solid var(--line)`.
- **Bo góc:** **0** cho thẻ, nút, ô, chip (hình mẫu). Chỉ sheet đáy trên điện thoại và hộp thoại lớn bo 4 px.
- **Bóng:** `--shadow` (sheet, hộp thoại), `--shadow-small` (menu). Danh sách tin không có bóng.
- **Lưới thẻ trên Radar:** các thẻ ghép sát, chung viền 1 px `--line` (lưới kẻ ô, không khe hở). Đệm 16 px. Bản tin `/b/<số>` giữ đường kẻ giữa tin (đọc như email).
- **Đầu trang:** cao `--header-h: 56px`, dính trên cùng. Dưới 768 px có thanh mục đáy cao 60 px (+ vùng an toàn).

## 6. Thành phần

### 6.1. Thẻ tin trong lưới (`<article class="item tile">`)

```
┌────────────────────────────────┐
│ ┌────────────────────────────┐ │ ← ô hình (đệm 16): nền --surface-2 pha tông thực thể,
│ │  AP                        │ │   chữ viết tắt serif 56 px, tên thực thể mono ở góc dưới
│ │                      APIZ  │ │   (không có ảnh được phép, D11)
│ └────────────────────────────┘ │
│ [AP] PRODUCT HUNT · 14/12      │ ← meta mono 12, ô thực thể 16 px
│ Tiêu đề sự kiện (Inter Tight)  │ ← 18/23, tối đa 3 dòng
│ Tóm tắt hai dòng…              │ ← 15/23, --text, cắt 2 dòng
├──────┬───────────┬───┬───┬─────┤
│ ▲ 3  │ SẢN PHẨM  │ ↗ │ ⌑ │ …   │ ← chân 44 px, ô ngăn bằng viền 1 px
└──────┴───────────┴───┴───┴─────┘
```

- Cả phần trên chân thẻ là **một** `<a href="/t/<thẻ>">` (F1), `aria-labelledby` tiêu đề; mở ngăn chi tiết khi có JS (§6.8).
- **▲ Đáng đọc:** nút `data-feedback="worth"`, kèm số người chọn thật lấy từ `card_feedback`; 0 thì không in số. Khách bấm thì hiện lời mời đăng nhập. Đã chọn thì có màu cam và số cộng 1 ngay.
- **LÀN:** chữ mono, có chấm màu làn.
- **↗ Nguồn:** mở link gốc ở tab mới; dấu trang (Lưu); **…** là menu gồm Theo dõi (khi đã đăng nhập, thẻ có thực thể), Chia sẻ, Không hợp. Nút chỉ có biểu tượng thì có `aria-label`.
- **Dưới 768 px:** mỗi tin một hàng. Chữ bên trái; ô hình thu thành ô vuông 72 px bên phải; tóm tắt ẩn; chân thẻ giữ nguyên.
- Kiểu danh sách (`?xem=list`) ở màn rộng: một cột, ô hình 120 px bên phải.
- Bản tin `/b/<số>` và Theo dõi giữ kiểu dòng cũ (đầu thẻ + tiêu đề + tóm tắt + nhận định + hàng nút), dùng token mới.

### 6.2. Tin chính

Từ v0.5 Radar không còn tin chính. Tin chính chỉ còn ở đầu mỗi số `/b/<số>`: dùng khuôn dòng, tiêu đề 24 px, Nhận định dài tới 280 ký tự. Không có ảnh minh hoạ nếu nguồn không có ảnh được phép dùng (D11).

### 6.3. Trang tin `/t/<thẻ>` dạng bài, dòng nguồn, `/nguon`

Khối giữa rộng tối đa 680 px, theo trang bài của hình mẫu. Thứ tự trên trang:
1. meta mono: LÀN · NGUỒN · NGÀY;
2. tiêu đề serif, căn giữa;
3. tóm tắt, chữ lớn hơn chữ thân;
4. hàng thực thể: ô chữ viết tắt, tên (link tới trang công ty), Theo dõi;
5. khung **NHẬN ĐỊNH** (nhãn mono, viền 1 px);
6. trích dẫn của nguồn;
7. **N NGUỒN**: mỗi bản ghi của thẻ một dòng (tiêu đề bản ghi hay tên nguồn, ngày, ↗);
8. hàng nút;
9. **ĐỌC TIẾP**: tối đa 3 tin, ưu tiên cùng chuyện, rồi cùng công ty, rồi mới nhất. Nếu ở ngăn chi tiết thì là danh sách link.

Bấm tên nguồn mở `/nguon#<nguồn>`, trang này cho biết cách lấy tin, cờ công khai (D11) và ngày cập nhật. Không có băng cảnh báo lặp lại ở đầu làn (G8).

### 6.4. Đầu trang và thanh mục

- **≥ 768 px:** từ trái qua phải gồm:
  - logo chữ `RIGHTLY`;
  - thanh mục mono viết hoa **RADAR · BẢN TIN · CHỦ ĐỀ · CÔNG TY**; mục đang xem màu `--ink`, gạch chân cam 2 px, `aria-current="page"`;
  - ô tìm dạng nút rộng "Tìm tin, công ty… ⌘K" (bấm mở ô tìm nổi §6.9);
  - Đã lưu, Theo dõi;
  - nút Sáng/Tối;
  - Đăng nhập, hay vòng chữ viết tắt kèm tên nếu đã đăng nhập.
- **< 768 px:** đầu trang chỉ còn logo, Tìm, Sáng/Tối, tài khoản. Thanh mục đáy cố định có 5 mục, mỗi mục là biểu tượng kèm nhãn mono: Radar, Bản tin, Chủ đề, Công ty, Đã lưu. Banner cookie và toast nằm trên thanh đáy.
- Không tagline, không chip "Prototype" (G7).

### 6.5. Radar `/`

- Đầu trang Radar có ba dòng:
  - nhãn mono "RADAR · ngày";
  - `<h1>` serif "Thị trường đang có gì?";
  - một dòng số thật bằng mono: "N TIN TRÊN RADAR · M MỚI TRONG 24 GIỜ · SỐ X →" (bỏ vế bằng 0).
- **Thanh tab:** MỚI NHẤT (theo ngày nguồn, mới trước) · ĐÁNG ĐỌC (theo số "Đáng đọc" thật, rồi theo ngày). Bên phải là nút đổi Lưới/Danh sách (`?xem=list`).
- **Hàng LỌC:** chip làn (Sản phẩm · Đầu tư · Sự kiện); chủ đề là menu `<details>` liệt kê nhãn kèm số tin. Đang lọc thì chip chọn có màu cam, cạnh đó có "Bỏ lọc".
- **Lưới:** ≥ 1100 px ba cột; 768–1099 px hai cột; dưới 768 px danh sách. Mỗi trang 30 tin, "Xem thêm" dẫn tới `?trang=`.
- Cột phụ, dải chủ đề và khối theo làn của v0.2 bỏ. Chủ đề và công ty có trang riêng (§6.10).
- Làn chưa có nguồn: một dòng chữ dưới lưới.

### 6.8. Đọc và thao tác (V1b)

- **Ngăn chi tiết:** bấm thường vào thẻ trên Radar, `/b/<số>`, `/da-luu` mở tin trong ngăn (≥ 768 px: ngăn phải rộng tối đa 560 px; < 768 px: sheet đáy cao 92dvh, bo trên `--r-lg`), nền mờ `--scrim`, nền phía sau `inert`. Thanh trên: ‹ Tin trước · Tin sau › (theo thứ tự trên trang) · Mở trang · ✕. Địa chỉ đổi sang `/t/<thẻ>` chuẩn (không mang `?r=`); Back, Esc, ✕, bấm nền đều đóng; tiêu điểm vào ngăn, bẫy Tab, đóng thì về đúng thẻ đã mở. ⌘/Ctrl/Shift/chuột giữa, không có JS, hay tải lỗi: mở trang `/t` như cũ. Nội dung lấy từ `/t/<thẻ>?manh=1` (mảnh không `<main>`, `no-store`, `noindex`); tin đã gỡ: báo trong ngăn và ẩn thẻ khỏi danh sách.
- **Đo:** ngăn mở ≥ 5 giây khi tab đang xem mới gửi `card_open` (một lần mỗi tin mỗi lần tải trang), giống trang `/t`.
- **Đã đọc:** mở tin (ngăn hay trang) hoặc bấm Nguồn. Chỉ làm mờ: tiêu đề và tên `--muted`, nền thẻ `--surface-2`; không ẩn, không đổi thứ tự. Lưu trong trình duyệt (`rightly-read-v1`, 500 mã); người chọn "Không" ở banner cookie thì chỉ giữ trong tab.
- **Lưu:** nút "Lưu" / "Đã lưu" (`aria-pressed`), toast xác nhận; danh sách trong trình duyệt (`rightly-saved-v1`, 200 mã, không gửi máy chủ); đầu trang hiện "Đã lưu N" khi có; `/da-luu?ids=` dựng phía máy chủ các tin còn công khai theo thứ tự lưu, `noindex`.
- **Khách bấm Đáng đọc / Không hợp:** nút mang `aria-disabled="true"` (không `disabled`, để còn bấm được), bấm mở lời mời nhỏ "Đăng nhập để RIGHTLY học từ lựa chọn của bạn" (Đăng nhập · Để sau), Esc đóng.
- **Toast** một chỗ, `role=status`, trên mọi lớp; mở lời mời thì ẩn toast.

### 6.9. Theo dõi, Tìm, menu "…" (V2 làm sớm)

- **Hàng nút:** khách: Nguồn ↗ · Lưu · Chia sẻ · Đáng đọc · Không hợp. Đã đăng nhập: Nguồn ↗ · Lưu · Theo dõi · "…" (menu nổi: Chia sẻ, Đáng đọc, Không hợp; Esc đóng, tiêu điểm về "…"). Một dòng ở 390 px.
- **Theo dõi:** chỉ thẻ có thực thể; "Theo dõi" / "Đang theo dõi" (`aria-pressed`, nền `--good-soft`), toast "Đang theo dõi X. Tin mới gom ở mục Theo dõi". Trang `/theo-doi`: mỗi công ty một khối (tên + "N mới" + nút bỏ theo dõi), 3 tin mới nhất; rỗng thì hướng dẫn; khách thì mời đăng nhập.
- **Tìm:** ô tìm nổi giữa màn (rộng tối đa 640 px), kết quả: tiêu đề + "công ty · làn · ngày"; < 2 ký tự: "Gõ ít nhất 2 ký tự"; không có: "Không có tin nào khớp". `/tim` cùng nội dung, dựng phía máy chủ.
- **Đăng nhập:** lời mời và trang Theo dõi gửi `?next=`; sau đăng nhập về đúng trang; trang tài khoản có nút "Quay lại trang đang đọc" khi có `next`.

### 6.10. Trang công ty và chủ đề

- **`/cong-ty`:** lưới ô công ty, mỗi ô có ô chữ viết tắt, tên, "N TIN · MỚI NHẤT dd/mm". Sắp theo số tin trong 30 ngày, rồi theo tổng số tin. Chỉ đếm tin công khai.
- **`/cong-ty/<mã>`:**
  - ô chữ viết tắt lớn, tên serif, loại thực thể, tên miền (nếu có);
  - nút Theo dõi;
  - dòng số thật: số tin, ngày tin đầu, ngày tin mới nhất;
  - **HOẠT ĐỘNG**: cột theo tháng trong 12 tháng gần nhất, có nhãn số;
  - **CHỦ ĐỀ**: chip dẫn tới trang chủ đề;
  - **CÔNG TY LIÊN QUAN**: các công ty chung chủ đề;
  - lưới tin, có tab theo làn kèm số tin.
- **`/chu-de`** và **`/chu-de/<nhãn>`:** cùng khuôn với trang công ty. Trang chủ đề có thêm **CÔNG TY HÀNG ĐẦU** trong chủ đề đó.
- Mã lạ, hay không có tin công khai: 404.
- Không viết văn giới thiệu khi chưa có nguồn; phần giới thiệu chỉ là số thật.

### 6.6. Banner đồng ý cookie (D8)

Một dòng ở đáy, nền `--surface`, viền trên `--line`; hai nút "Đồng ý" / "Không". Không che tin chính ở 390 px.

### 6.7. Ô mời khai hồ sơ

Một dòng sau tin chính: "Khai sản phẩm của bạn để Radar nói rõ tin nào chạm tới bạn" + link. Bỏ qua được, không chặn đọc.

## 7. Trạng thái

| Màn | Rỗng | Lỗi | Khác |
|---|---|---|---|
| Radar | "Chưa có tin mới hôm nay. Số gần nhất: …" + link | Nguồn lỗi không hiện cho người đọc | Làn chưa có nguồn: một dòng chữ, không khung rỗng |
| `/t/<card>` | — | 404 | Gỡ: 410 "Tin đã được gỡ" + link về Radar |
| `/b/<số>` | không có số rỗng | Số chưa chốt: 404 | Tin bị Gỡ: "1 tin đã được gỡ" |

Trang dựng phía máy chủ (SSR), không skeleton.

## 8. Bố cục và cỡ màn

| Cỡ | Bố cục |
|---|---|
| 390 px | một cột, lề 16 px; Radar dạng danh sách; thanh mục đáy |
| 768 px | Radar lưới hai cột; trang bài 680 px giữa màn |
| ≥ 1100 px | Radar lưới ba cột, khối rộng tối đa 1200 px |

Ảnh chụp kiểm mỗi lần đổi giao diện: 390 px, 1440 px, chế độ sáng (vì tối nay là mặc định) (AGENTS §3).

## 9. Khả năng tiếp cận

- Vùng chạm ≥ 44 × 44 px (prototype đang có 32–38 px ở `.btn.sm`, `.seg`, `.u-rel-set`: sửa).
- `:focus-visible` vòng 3 px màu `--accent`, có `outline-offset`.
- Mọi điều hướng là `<a>`; mọi hành động là `<button>`. Không gắn sự kiện bấm lên `<div>`.
- Nhãn `aria-label` cho nút chỉ có biểu tượng. Không dùng placeholder thay nhãn.
- `prefers-reduced-motion`: tắt chuyển động không cần thiết.
- Ngôn ngữ trang `lang="vi"`; tên riêng tiếng Anh giữ nguyên.

## 10. Không làm

- Thẻ có bóng hay bo tròn cho danh sách tin (viền 1px góc vuông, §5).
- Số bịa (upvote, người theo dõi) cho đẹp lưới; ảnh không có quyền dùng.
- Chép logo, tên, chữ của AlphaSignal; chỉ học khuôn.
- Link lồng trong link thẻ; nút `disabled` im lặng cho khách.
- Ẩn hay hạ thứ hạng tin đã đọc trong cửa sổ đo.
- Tên thực thể lớn làm tiêu đề thẻ (kiểu B của bước 0).
- Màu ô thực thể ngoài bảng `--av-*`.
- Nhãn "Mới" trên mọi tin, chip "+0", số không nhãn.
- Khối hay nhãn "Liên quan tới bạn".
- Chữ dưới 13 px, dòng dài hơn 70 ký tự.
- Tagline trên app, chip "Prototype" trên bản công khai.
- Mã màu viết trực tiếp trong component.
