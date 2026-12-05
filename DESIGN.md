# DESIGN.md — hệ thiết kế RIGHTLY (app đọc, lát B)

**Phiên bản:** 0.1 · **Ngày:** 05/12/2026 · **Nguồn:** token lấy nguyên từ `prototype/rightly.html` (khối `:root` và chế độ tối); quyết định G1–G9 và F1–F12 của design review ([`kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md`](kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md) §1, §6, §8). Giọng và tagline: [`prd/00-brand.md`](prd/00-brand.md) (đã khoá, file này không định nghĩa lại).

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

Dùng biến CSS, không viết mã màu trực tiếp trong component.

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--bg` | `#F4F6FB` | `#0D1020` | nền trang |
| `--surface` | `#FFFFFF` | `#151A2E` | khối nội dung, sheet |
| `--surface-2` | `#EEF1F8` | `#1B2138` | nền phụ, hàng xen |
| `--sunk` | `#E8ECF4` | `#202740` | ô nhập, vùng lõm |
| `--ink` | `#151A2D` | `#EEF0F8` | chữ chính |
| `--muted` | `#5F6980` | `#AFB7CD` | dòng meta, chú thích |
| `--faint` | `#656E84` | `#8F99B3` | chữ phụ nhất (vẫn ≥ 4,5:1) |
| `--line` | `#DDE2EC` | `#2A3250` | đường kẻ giữa tin |
| `--accent` | `#2F45D8` | `#8592FF` | link, nút chính, vòng tiêu điểm |
| `--accent-hover` | `#2639BD` | `#9AA4FF` | hover |
| `--accent-soft` | `#E9ECFF` | `#252C52` | nền chip được chọn |
| `--on-accent` | `#FFFFFF` | `#0D1020` | chữ trên nền accent |
| `--lane-product` | `#2F45D8` | `#8592FF` | làn Sản phẩm |
| `--lane-invest` | `#A86400` | `#E7A646` | làn Đầu tư |
| `--lane-event` | `#0B8577` | `#3CC4B3` | làn Sự kiện |
| `--lane-demand` | `#C23A54` | `#FF8C9D` | làn Nỗi đau (chưa có nguồn) |
| `--good` / `--good-soft` | `#16794A` / `#E2F3EA` | `#65D79A` / `#173324` | trạng thái tốt |
| `--warn` / `--warn-soft` | `#925600` / `#FBF0DD` | `#F0B354` / `#352810` | cảnh báo |
| `--bad` / `--bad-soft` | `#B4232F` / `#FBE6E8` | `#FF8993` / `#3B1D24` | lỗi, tin đã gỡ |
| `--scrim` | `rgba(12,16,31,.46)` | `rgba(2,4,12,.68)` | nền sau sheet |

- Chế độ tối theo `prefers-color-scheme`, ghi đè bằng `data-theme="light|dark"` trên `<html>`, như prototype.
- Màu làn chỉ dùng cho chấm hay chữ nhỏ của dòng meta, không tô nền cả tin.
- Tương phản: chữ thường ≥ 4,5:1, chữ lớn ≥ 3:1. Bộ token trên đạt (muted trên bg ≈ 5,1:1, trắng trên accent ≈ 7:1).

## 4. Chữ

- **Họ chữ:** `--f-body: "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif`; `--f-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace` (chỉ cho mã, số liệu bảng).
- **Thang (px / line-height / weight):**

| Vai | Cỡ | Dòng | Đậm |
|---|---|---|---|
| Tiêu đề tin chính | 24 | 1,25 | 700 |
| Tiêu đề trang, tên số | 22 | 1,3 | 700 |
| Tiêu đề tin | 18 (≥ 768 px: 20) | 1,3 | 650 |
| Nội dung (Tóm tắt, Nhận định) | **16** | 1,55 | 400 |
| Dòng meta, dòng nguồn, nút | 13–14 | 1,4 | 500 |
| Nhỏ nhất cho chữ đọc | **13** | — | — |

- Không dưới 13 px cho bất kỳ chữ nào người đọc cần đọc (prototype đang có 11 px: bỏ).
- **Độ dài dòng:** khối đọc `max-width: 68ch` (60–70 ký tự). Màn rộng không kéo dài dòng chữ ra cả màn.
- **Thứ bậc:** sự kiện là tiêu đề, tên thực thể nằm trong tiêu đề. Không có dòng tên thực thể đậm riêng phía trên tiêu đề (F5).
- Tiêu đề tối đa 2 dòng trong danh sách, cắt ở ranh giới từ; trang tin không cắt.

## 5. Khoảng cách, bo góc, lớp

- **Thang khoảng cách:** 4 · 8 · 12 · 16 · 24 · 32 · 48 px. Lề trang 16 px ở 390 px, 24 px từ 768 px.
- **Giữa hai tin:** 20–24 px, có `1px solid var(--line)`.
- **Bo góc:** `--r-sm 10px` (chip, ô nhập), `--r-md 14px` (nút, khối nhỏ), `--r-lg 18px` (sheet), `--r-xl 24px` (hộp thoại lớn).
- **Bóng:** `--shadow` (sheet, hộp thoại), `--shadow-small` (menu). Danh sách tin không có bóng.
- **Đầu trang:** cao `--header-h: 56px`, dính trên cùng.

## 6. Thành phần

### 6.1. Một tin trong danh sách (`<article>`)

```
● Sản phẩm · Product Hunt · 14/12/2026          ← meta, 13 px, muted; chấm màu làn
Tiêu đề: sự kiện, chủ ngữ là thực thể ↗         ← <a href="/t/<card>">, 18–20 px
Tóm tắt (≤ 220 ký tự)                           ← 16 px, ink
Nhận định (≤ 160 ký tự), câu nối cá nhân ở cuối  ← 16 px, ink
Nguồn ↗ · Chia sẻ · Đáng đọc · Không hợp          ← hàng hành động, mỗi mục ≥ 44 px
```

- Tiêu đề là `<a>` thật; không dùng `role="button"` trên cả khối (F1). Link nguồn là link thứ hai, `target="_blank" rel="noopener"`.
- Số có nhãn ("12 người theo dõi"); trích dẫn cắt ở ranh giới câu (F12).

### 6.2. Tin chính

Khuôn 6.1, tiêu đề 24 px, Nhận định tới 280 ký tự, đứng đầu Radar và đầu mỗi số. Không ảnh minh hoạ nếu nguồn không có ảnh được phép dùng (D11).

### 6.3. Dòng nguồn và trang `/nguon`

Một dòng mỗi tin: `Tên nguồn · ngày · ↗`. Bấm tên nguồn mở `/nguon#<nguồn>` (cách lấy, cờ công khai D11, ngày cập nhật). Không có băng cảnh báo lặp ở đầu làn (G8).

### 6.4. Đầu trang

Logo chữ `RIGHTLY` bên trái; bên phải: nút chế độ sáng/tối, "Đăng nhập" (hay ảnh đại diện). Không tagline, không chip "Prototype" (G7).

### 6.5. Chip làn và Chủ đề

Nằm dưới các tin của số hôm nay (G1). Chip cao ≥ 44 px vùng chạm (chip nhìn 32 px được, vùng chạm phải 44 px). Không xuống hai dòng trên màn rộng: cuộn ngang.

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
| 390 px | một cột, lề 16 px |
| 768 px | một cột, khối đọc 68ch giữa màn |
| ≥ 1024 px | khối đọc 68ch; cột phụ bên phải (chủ đề, số gần đây) chỉ khi rộng ≥ 1180 px |

Ảnh chụp kiểm mỗi lần đổi giao diện: 390 px, 1440 px, chế độ tối (AGENTS §3).

## 9. Khả năng tiếp cận

- Vùng chạm ≥ 44 × 44 px (prototype đang có 32–38 px ở `.btn.sm`, `.seg`, `.u-rel-set`: sửa).
- `:focus-visible` vòng 3 px màu `--accent`, có `outline-offset`.
- Mọi điều hướng là `<a>`; mọi hành động là `<button>`. Không gắn sự kiện bấm lên `<div>`.
- Nhãn `aria-label` cho nút chỉ có biểu tượng. Không dùng placeholder thay nhãn.
- `prefers-reduced-motion`: tắt chuyển động không cần thiết.
- Ngôn ngữ trang `lang="vi"`; tên riêng tiếng Anh giữ nguyên.

## 10. Không làm

- Thẻ xếp chồng có bóng cho danh sách tin.
- Nhãn "Mới" trên mọi tin, chip "+0", số không nhãn.
- Khối hay nhãn "Liên quan tới bạn".
- Chữ dưới 13 px, dòng dài hơn 70 ký tự.
- Tagline trên app, chip "Prototype" trên bản công khai.
- Mã màu viết trực tiếp trong component.
