# Đưa giao diện prototype vào app thật (brainstorm)

**Phiên bản:** 0.3 · **Ngày:** 06/12/2026 · **Trạng thái:** CPO duyệt U1–U4 ngày 06/12/2026 và chọn **kiểu thẻ A** ở bước 0. V1 đã làm (DESIGN.md v0.2); V2 chờ lát C.
**Yêu cầu:** CPO 06/12/2026: "Dù nội dung ở /prototype chưa tốt bằng bản app thật, UI/UX đẹp hơn, tốt hơn bản ở app thật nhiều. Brainstorm để đưa UI/UX của prototype vào app thật."
**Bằng chứng:** ảnh chụp bản demo ngày 06/12/2026 (`/` và `/prototype`, 390 px và 1440 px). Nguồn sự thật: [`DESIGN.md`](../DESIGN.md) v0.1, quyết định G1–G9 và phát hiện F1–F12 ở [`kien-truc/07`](07-noi-dung-va-thiet-ke-ban-tin.md) §1 và §8, khung thời gian [`kien-truc/06`](06-lat-b-ban-tin.md) (số đầu 11/12, đóng băng D10 từ 15/12), lát C [`kien-truc/08`](08-lat-c-ba-tab.md).

## 1. Hai bản khác nhau ở đâu

| | Prototype `/prototype` | App thật `/` |
|---|---|---|
| Chữ | Lấy thẳng từ bản ghi (tiếng Anh lẫn Việt, trích cắt giữa câu) | LLM viết theo template, có Tóm tắt + Nhận định, kiểm sự thật |
| Khung | Đầu trang có tab (Hôm nay · Hỏi RIGHTLY · Cơ hội · Theo dõi), ô tìm ⌘K, nút tài khoản; thanh tab đáy ở 390 px | Logo chữ, nút sáng/tối, "Đăng nhập" |
| Bố cục 1440 px | Hai cột: cột chính + cột phụ (đăng ký bản tin, "Thị trường của bạn") | Một cột 68ch giữa màn, hai bên trống |
| Một tin | Thẻ có khung, ảnh chữ viết tắt màu của thực thể, tên thực thể đậm, nhãn "Đối thủ" / "Khách tiềm năng" / "Mới", khối trích có gạch trái, nút "…" | Dòng meta, tiêu đề, hai đoạn, bốn nút chữ |
| Nhịp trang | Nhiều khối: "Liên quan tới bạn", chip làn có số, "Chủ đề đang nóng" (thẻ cuộn ngang), "Nổi bật", "Nỗi đau đang lên", từng làn có "Xem tất cả" | Một danh sách dài, chip làn và chủ đề ở cuối |
| Cá nhân hoá | Hộp "RIGHTLY nên để mắt tới gì cho bạn?" (4 câu, chip đối thủ), nhãn quan hệ trên thẻ | Câu nối trong Nhận định (G4); trang `/dang-nhap` |
| Màn đầu 390 px | Không thấy tin nào (F2) | Thấy ngay tin chính (G1) |

Kết luận: cái CPO thấy "đẹp hơn, tốt hơn" là **khung và cảm giác sản phẩm**, cụ thể ba thứ: (1) **thực thể là vật thể chính** của thẻ (ô màu chữ viết tắt + tên công ty lớn, `prototype/rightly.html:2310-2312`); (2) **câu trạng thái thị trường** đầu trang ("Thị trường đang có gì?" + "N tín hiệu mới hôm nay", `:3320`), làm trang có cảm giác sống; (3) **các khối có tên, có số** (làn, chủ đề, nổi bật). Cái app làm tốt hơn là **chữ** và **truy cập** (tin lên đầu, tiêu đề là link, chữ ≥ 13 px). Hướng đúng là **khung prototype + chữ app**.

## 2. Mâu thuẫn với quyết định đã chốt

App trông "trơn" một phần vì design review 05/12 **cố ý** bỏ nhiều thứ của prototype. Muốn đưa lại thì CPO phải mở lại các quyết định này (§6):

| Thứ muốn đưa lại | Đang bị chặn bởi | Đề xuất |
|---|---|---|
| Thẻ có khung | Không bị chặn: DESIGN §10 chỉ cấm thẻ **có bóng** | Thẻ có **viền 1px, không bóng**, bo `--r-md`; giữ đường kẻ cho bản tin `/b/<số>` (đọc như email) |
| Tên thực thể đậm, ảnh chữ viết tắt | F5 "thứ bậc ngược", DESIGN §4 | Dựng **hai biến thể** trên cùng dữ liệu để CPO chọn bằng mắt (§3, bước 0): (a) ô chữ viết tắt + tên thực thể ở dòng đầu, tiêu đề sự kiện ngay dưới (giữ F5); (b) thực thể lớn như prototype (mở lại F5) |
| Nhãn "Đối thủ" / "Khách tiềm năng" | G4; và **chưa dựng được**: `reader_profile` là chữ tự do, chưa có code đọc, đối thủ chưa phân giải thành thực thể (lát C0) | Để sau: cùng C0/B4 |
| Hộp "Liên quan tới bạn" đầu trang | G1, G4, F2 | Không đưa lại ở đầu. Nếu có: sau tin chính và 2–3 tin của số, chỉ khi đã khai hồ sơ |
| Nhãn "Mới", chip "+0" | DESIGN §10, F12 | Không đưa lại |
| Tab Hỏi RIGHTLY · Cơ hội · Theo dõi | Lát C: C0 sở hữu khung tab, nghiệm thu C0 so ảnh Radar khi cờ tắt | Không làm trước C0; người không có cờ không thấy thanh tab (thanh tab đáy còn ăn 56 px của tin chính ở 390 px) |
| Chip "Prototype" | G7 | Không đưa lại |
| Câu trạng thái thị trường | G7 cấm tagline, không cấm câu trạng thái | Nhận: dưới "Radar · ngày", một dòng tiêu đề + "N tin mới hôm nay" (số thật từ số đang mở) |
| Biểu tượng radar cạnh logo | DESIGN §6.4 (chỉ logo chữ), `prd/00` đã khoá | Không đổi (phải hỏi trước khi đụng brand) |

## 3. Ba hướng

### A. Khoác áo: giữ cấu trúc app, đổi ngôn ngữ thị giác (đề xuất)

Giữ thứ tự G1 (tin chính → tin của số → làn, chủ đề), SSR, tiêu đề là link, chữ ≥ 13 px. Làm theo hai đợt.

**Bước 0 (ngay, không đụng bản thật):** dựng hai biến thể thẻ (§2) trên dữ liệu demo, chụp 390/1440/tối cạnh prototype, CPO chọn. Khoảng nửa phiên.

**Đợt V1, lớp thị giác (~1–1,5 phiên):**
1. **Thẻ tin** theo biến thể CPO chọn: viền 1px không bóng; ô chữ viết tắt từ **bảng màu cố định đã kiểm tương phản** (chọn chữ sáng/tối theo độ sáng, kiểm cả chế độ tối), không màu băm tuỳ ý; tên thực thể (thêm một phép nối `entity` vào `CardView`, `app/src/reader/data.ts`); **meta hai dòng** ở 390 px (làn · thực thể · ngày; nguồn chuyển xuống hàng hành động) để không tràn.
2. **Câu trạng thái thị trường** dưới "Radar · ngày".
3. **Khối có tên** dưới tin của số: "Theo làn" (mỗi làn 3 tin + "Xem tất cả" mở `/?lan=`), "Chủ đề đang nóng" (thẻ cuộn ngang, dữ liệu chủ đề đã có ở Radar).
4. **Cột phụ ≥ 1180 px** (DESIGN §8 đã cho): chỉ "Số gần đây" + "Chủ đề đang nóng". Không ô email (gửi email ngoài lát B), không "Thị trường của bạn" (cần Theo dõi, lát C3).
5. Áp cho `/`, `/b/<số>` (giữ đường kẻ), `/t/<thẻ>`. Đầu trang: logo chữ + nút sáng/tối + tài khoản bằng **chữ viết tắt** (bảng `reader` không có ảnh). Không thêm migration.

**Đợt V2, sau 25/12 cùng lát C:** khung tab (C0), ô tìm ⌘K (phải nối `card` lọc `status = 'published'` và `filterPublicCards` trước khi trả kết quả: `searchCards` ở `app/src/db/search.ts:77` hiện trả rowid thô, sẽ lộ thẻ đã gỡ hay nguồn bị tắt công khai), nhãn quan hệ (sau B4 + C0), hộp hồ sơ dạng sheet (có bẫy tiêu điểm, Escape, `aria-expanded`), menu "…" (chỉ khi đã đăng nhập; khách vẫn thấy nút rời), khối trích nguồn (dùng `source_record.quote` đã nạp, cắt ở ranh giới **câu**; chỉ nguồn công khai; ghi "Trích nguồn").

### B. Chuyển bố cục: Radar thành màn "Hôm nay" của prototype

Thêm vào A: hộp "Liên quan tới bạn" lên đầu, các khối "Nổi bật", "Nỗi đau đang lên", "Sự kiện thị trường" theo ngày thay danh sách số. Trái G1 (F2: màn đầu không có tin), cần nhãn quan hệ và làn Nỗi đau có nguồn. Không đề xuất trước khi đo xong.

### C. Lấy nguyên prototype, nối dữ liệu thật

Phục vụ `prototype/rightly.html` (8 912 dòng) với API dữ liệu app. Mất SSR, thẻ là `role=button` (F1, `:2309`), chữ 11 px (F6), không test được, lát C phải viết lại. Không đề xuất.

## 4. Cách làm (V1)

- **DESIGN.md v0.2 trước, giao diện sau:** sửa §4 (thực thể trong thẻ theo biến thể chọn), §6.1, §6.4, §8; thêm bảng màu ô chữ viết tắt; giữ mọi luật §9.
- **Thành phần** (đặt tên để lát C dùng lại): `EntityAvatar`, `CardItem` (biến thể `list` có viền, `issue` có đường kẻ), `MarketState`, `LaneSection`, `TopicStrip`, `SideRail`, `EmptyState`. CSS ở `app/public/rightly.css` với token sẵn có; không thư viện UI; không cần JS.
- **Bảng trạng thái phải chụp:** khách chưa đăng nhập; đã đăng nhập không hồ sơ; Radar rỗng; chưa có số chốt; nguồn bị tắt công khai (D11); làn rỗng; 390 px có banner cookie (tin chính vẫn trong màn đầu); chế độ tối; tên thực thể rất dài; thẻ không có thực thể.
- **Kiểm:** test SSR (`page.tsx` có câu trạng thái, không markup tab), ảnh 390/1440/tối từng trang, tương phản ô chữ viết tắt ≥ 4,5:1 trên cả hai nền, `console --errors` sạch, deploy demo.

## 5. Thời điểm

Số đầu 11/12; đo 11–25/12; D10: tính năng người đọc ra **trước 15/12**. Lát B còn nhiều việc cho số đầu (B1a2 gửi Telegram đang chờ token, B3a, B3b) và B1e, B2b, B4–B6. Cổng KILL/CONTINUE (`06` §8) đo phản hồi nội dung, không so giao diện; đổi giao diện trước 15/12 chỉ làm khó đọc `content-report` tuần đầu, tuần hai vẫn đứng yên.

| Lựa chọn | Được | Mất |
|---|---|---|
| **Bước 0 ngay; V1 xong trước 11/12** (đề xuất) | Chuyên gia thấy bản mới từ số đầu | Lấy ~1,5 phiên trước số đầu; nếu chạm việc của số đầu thì lùi V1 sang 12–14/12 |
| V1 trong 12–14/12 | Không chen số đầu | Tuần đo đầu đổi giao diện giữa chừng |
| Tất cả sau 25/12 | Không đụng phép đo | Chuyên gia đánh giá trên bản CPO thấy kém |

## 6. Cần CPO chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| U1 | Hướng nào? | **A** (khung prototype + chữ app), hai đợt V1/V2; B xem lại sau 25/12 khi có số đo |
| U2 | Thẻ: thực thể ở dòng đầu + tiêu đề sự kiện (giữ F5), hay thực thể lớn như prototype (mở lại F5)? | **Chọn sau khi xem ảnh bước 0** |
| U3 | V1 ra khi nào? | **Trước 11/12**, lùi sang 12–14/12 nếu chạm việc của số đầu |
| U4 | Nhãn quan hệ, ô tìm, hộp hồ sơ, menu "…", khung tab để đợt V2 cùng lát C? | **Có** (chưa dựng an toàn được trước 11/12, §2, §3) |

## 7. Outside voice (06/12/2026)

`console-neo-fci/DeepSeek-V4.1-Flash`, chỉ đọc, đọc bản 0.1: 5 P1, 6 P2, 4 P3. Claude đối chiếu với code (`search.ts:77` không lọc trạng thái; `reader` không có cột ảnh; `CardView` chưa có tên thực thể; prototype thẻ là `role=button` ở `:2309`, câu trạng thái ở `:3320`). **Nhận 14, nhận một phần 1:**

- **Chẩn đoán thiếu** (nhận): prototype "sống" vì thực thể là vật thể chính và câu trạng thái thị trường; thêm bước 0 dựng hai biến thể thẻ cho CPO chọn, thêm câu trạng thái.
- **P1 nhận:** nhãn quan hệ chưa dựng được (để V2); ô tìm sẽ lộ thẻ đã gỡ/nguồn tắt công khai (V2, có lọc); migration 011 trùng lát C (V1 không thêm migration, dùng `source_record.quote` ở V2); khung tab giành phần của C0 và phá nghiệm thu C0 (không làm trước C0).
- **P1 nhận một phần — lịch:** outside voice đọc bảng hạn cũ của `06` (B1b, B1c, B2a đã xong 05–06/12), nhưng đúng là số đầu còn B1a2, B3a, B3b. Cắt V1 xuống lớp thị giác ~1–1,5 phiên, cho phép lùi sang 12–14/12.
- **P2 nhận:** tài khoản không có ảnh (chữ viết tắt); meta tràn ở 390 px (hai dòng); trích nguồn là chữ thô tiếng Anh, cắt giữa câu (V2, cắt theo câu, chỉ nguồn công khai); cột phụ vượt lát B (chỉ "Số gần đây" + "Chủ đề"); thiếu bảng trạng thái (§4); màu băm có thể trượt tương phản (bảng màu cố định).
- **P3 nhận:** thẻ có viền không bị khoá (sửa §2); biểu tượng radar đụng brand đã khoá (không đổi); thiếu `EmptyState`, `MarketState`; menu "…" trùng nút phản hồi đang tắt cho khách (V2, chỉ khi đăng nhập).
