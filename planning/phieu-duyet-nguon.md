# Phiếu duyệt 11 nguồn

Việc 1 của [Mở Radar công khai và đo cổng](mo-radar-va-do-cong.md). Claude soạn ngày 08/12/2026. **CPO đọc, rồi tự chạy lệnh duyệt.** Agent không duyệt thay, không điền người duyệt, ngày duyệt, người đọc, ngày đọc hay nhịp chạy (`prd/06` §3 #3, #8; code chặn ở `app/src/worker/admin.ts`).

Mỗi phiếu lấy nguyên văn khối `legal` trong `config/sources/<nguồn>.json`. Chi phí lấy từ lần chạy thật trong `data/<nguồn>/run-*.json`.

## Cách duyệt

1. Đọc phiếu. Muốn sửa câu chữ thì sửa `legal.terms / purpose / pii / abroad` trong file nguồn. Mỗi lần sửa đổi `legal_hash`, nên lần duyệt cũ không còn giá trị.
2. Điền các ô chỉ người được điền: `approver`, `approvedAt`, `reader` (người đã đọc điều khoản), `readAt`, `cadence`. Tên phải có trong `humans` của `config/worker.json` (hiện là `CPO`, `Lev`).
3. Trên máy chủ chạy:

   ```bash
   node src/worker/main.ts approve <nguồn> --by <tên>
   ```

   Sau đó `node src/worker/main.ts --dry` (chế độ khô, không chạy nguồn, không tốn tiền) không còn `legal_hash_mismatch` hay `legal_missing` ở nguồn đó.
4. Duyệt pháp lý chưa bật chạy. Bật chạy theo lịch là một bước riêng: `worker switch <nguồn> collect on --by <tên>`. Sau này sẽ làm được trên `/admin` (việc 6).

## Tóm tắt

| Nguồn | Tầng | Ô người còn thiếu | Chi một lần chạy (thật) | Ước một tháng nếu chạy mỗi ngày |
|---|---|---|---|---|
| Báo Đấu thầu (`tender`) | Xanh | không | $0 | $0 |
| GitHub (`github`) | Xanh | không | $0 | $0 |
| Hacker News (`hn`) | Xanh | không | $0 | $0 |
| VietnamWorks (`vnw`) | Xám | `reader`, `readAt` | $0 | $0 |
| Unikorn (`unikorn`) | Xám | `reader`, `readAt` | $0 | $0 |
| Quảng cáo Meta (`ads`) | Xám, Apify | không | $0,435 | ≈ $13,1 |
| Reddit (`reddit`) | Xám, Apify | không | $0,348 | ≈ $10,4 |
| Product Hunt (`ph`) | Xám, feed + Apify | không | $0,228 | ≈ $6,8 |
| G2 (`g2`) | Xám, Apify | không | $0,05 | ≈ $1,5 |
| X (`x`) | Xám, Apify | không | $0,014 | ≈ $0,4 |
| Web công khai (`web_research`) | Xám | tất cả 5 ô | chưa chạy | $0 (không theo lịch) |

**Tổng nếu 5 nguồn Apify chạy mỗi ngày: khoảng $32 mỗi tháng.** Con số này lấy từ lần chạy thật gần nhất của mỗi nguồn (01–02/12), cao hơn mức $5 của gói Apify Free. CPO tự nâng gói. Chi thật thay đổi theo số kết quả mỗi lần chạy.

**Ô người đã điền sẵn từ 03/12:** 8 nguồn có `approver`, `approvedAt`, `reader`, `readAt`, `cadence` do CPO duyệt ngày 03/12 (ROADMAP §7). Duyệt trong config chưa đủ: worker chỉ tính lần duyệt đã ghi vào DB bằng lệnh `approve`. Nếu CPO vẫn đồng ý với câu chữ hiện tại, chỉ cần chạy lệnh ở bước 3 trên máy chủ.

### Hai điều cần biết trước khi bật lịch

1. **Xoá bản thô nguồn Xám sau 30 ngày chưa tự chạy.** Code đã có (`app/src/jobs/purge.ts`, lệnh `worker purge`), nhưng vòng chạy hằng ngày của worker chưa gọi nó, và `config/worker.json` đặt `purge.deleteFiles = false`. Đây là điều kiện của `prd/04` §5 #4 cho nguồn Xám. Claude đã thêm việc này vào EPIC (việc 8). Nên bật lịch nguồn Xám sau khi việc này xong.
2. **Câu "mục đích" của vài nguồn còn gọi tên đối thủ hay khách**, trái với nguyên tắc 07/12 "người đọc tự đánh giá" (`planning/README.md` mục 15). Bảng dưới là đề xuất. CPO quyết có sửa hay không; sửa thì phải duyệt lại.

| Nguồn | Câu hiện tại | Đề xuất |
|---|---|---|
| `unikorn` | "…sản phẩm công nghệ Việt mới ra mắt: đối thủ, đối tác hoặc khách tiềm năng của khách hàng RIGHTLY" | "Phát hiện sản phẩm công nghệ Việt mới ra mắt" |
| `g2` | "…để RIGHTLY định vị và để khách chào đúng lúc" | "Biết người dùng công cụ tìm khách, dữ liệu lead than gì (dữ liệu sai, giá, hỗ trợ)" |
| `x` | "Phát hiện ra mắt, thay đổi của đối thủ và tín hiệu thị trường…" | "Phát hiện ra mắt, thay đổi của công ty và tín hiệu thị trường…" (giữ phần sau) |

## Phiếu từng nguồn

### 1. Báo Đấu thầu (`tender`), Xanh

- **Điều khoản:** "Thông báo mời thầu là dữ liệu công bố theo Luật Đấu thầu (cùng nội dung với muasamcong, tầng Xanh theo prd/04 §3); robots.txt không chặn trang tìm kiếm."
- **Mục đích:** phát hiện cơ quan, doanh nghiệp đang mở thầu mua phần mềm, dịch vụ AI, chuyển đổi số.
- **Dữ liệu cá nhân:** không (tên cơ quan, tên gói thầu).
- **Ra nước ngoài:** không.
- **Chi phí:** $0, đọc trang trực tiếp.
- **Đường dự phòng:** muasamcong.mof.gov.vn bắt buộc reCAPTCHA, nên chỉ dùng để người tra mã thông báo; đăng ký nhận tin của Báo Đấu thầu.

### 2. GitHub (`github`), Xanh

- **Điều khoản:** REST API chính thức, dữ liệu repo công khai, không đăng nhập.
- **Mục đích:** phát hiện công cụ mã nguồn mở mới quanh bán hàng B2B, đo mức quan tâm bằng số sao.
- **Dữ liệu cá nhân:** chỉ tên tài khoản chủ repo công khai.
- **Ra nước ngoài:** có (GitHub, Mỹ).
- **Chi phí:** $0.
- **Đường dự phòng:** trang github.com/trending (chưa dùng).

### 3. Hacker News (`hn`), Xanh

- **Điều khoản:** API công khai của HN và Algolia, không đăng nhập.
- **Mục đích:** sản phẩm mới ra mắt và chủ đề cộng đồng kỹ thuật bàn quanh bán hàng B2B, AI agent.
- **Dữ liệu cá nhân:** chỉ tên tài khoản HN công khai của người đăng.
- **Ra nước ngoài:** có (Algolia, HN, Mỹ).
- **Chi phí:** $0.
- **Đường dự phòng:** API Firebase chính thức của HN (chỉ có top/new/show).

### 4. VietnamWorks (`vnw`), Xám

- **Điều khoản:** tin tuyển dụng công khai; robots.txt chỉ chặn hồ sơ, nộp đơn, đăng nhập.
- **Mục đích:** phát hiện công ty phần mềm, SaaS đang mở rộng đội bán.
- **Dữ liệu cá nhân:** không giữ tên người liên hệ; che SĐT, email trong mô tả.
- **Ra nước ngoài:** không.
- **Chi phí:** $0.
- **Đường dự phòng:** CareerViet (đang dùng). ITviec trả 403; TopCV, Glints chặn trình duyệt tự động, không dùng nếu không có thoả thuận.
- **Còn thiếu:** `reader`, `readAt`. Chưa ai ghi là đã đọc điều khoản VietnamWorks, nên lệnh duyệt sẽ báo lỗi tới khi có hai ô này.

### 5. Unikorn (`unikorn`), Xám

- **Điều khoản:** trang công khai, robots.txt cho phép (chặn `/api/*`, `/login`, `/profile`). Điều khoản cấm sao chép hàng loạt vượt API/MCP và yêu cầu ghi nguồn: đọc ≤ 12 trang mỗi lần, link thẻ về trang sản phẩm Unikorn. Không dùng API/MCP vì cần tài khoản.
- **Mục đích:** xem đề xuất sửa ở trên.
- **Dữ liệu cá nhân:** không giữ tên, ảnh người làm sản phẩm.
- **Ra nước ngoài:** không.
- **Chi phí:** $0.
- **Đường dự phòng:** API/MCP chính thức (cần tài khoản, phải hỏi CPO); sitemap sản phẩm.
- **Còn thiếu:** `reader`, `readAt`.
- **Lưu ý:** điều khoản cấm sao chép hàng loạt. Chạy mỗi ngày, mỗi lần ≤ 12 trang, là cách đọc nhẹ nhất có thể. CPO nhận rủi ro này khi duyệt.

### 6. Quảng cáo Meta (`ads`), Xám qua Apify

- **Điều khoản:** Thư viện quảng cáo Meta công khai, xem không cần đăng nhập. API chính thức `ads_archive` chỉ trả quảng cáo chính trị ngoài EU.
- **Mục đích:** biết doanh nghiệp phần mềm, AI nào đang trả tiền quảng cáo tìm khách.
- **Dữ liệu cá nhân:** không (tên trang doanh nghiệp, nội dung quảng cáo); không lấy trang Giới thiệu.
- **Ra nước ngoài:** có (Apify EU, Meta Mỹ).
- **Chi phí:** $0,435 một lần (73 quảng cáo, 01/12); trần $0,65 mỗi ngày, $16 mỗi tháng.
- **Đường dự phòng:** Meta Ad Library API nếu Meta mở cho quảng cáo thương mại ở Việt Nam; actor `data_xplorer/facebook-ads-library`.

### 7. Reddit (`reddit`), Xám qua Apify

- **Điều khoản:** bài công khai. Reddit chặn JSON công khai (403) nên đi qua Apify; API chính thức cần đăng ký ứng dụng.
- **Mục đích:** hiểu người bán B2B than gì về tìm khách, dữ liệu lead, công cụ.
- **Dữ liệu cá nhân:** không giữ tên người dùng; che SĐT, email; trích dịch ẩn danh kèm link bài gốc.
- **Ra nước ngoài:** có (Apify EU, Reddit Mỹ).
- **Chi phí:** $0,348 một lần (84 bài, 01/12); trần $0,55 mỗi ngày, $13 mỗi tháng.
- **Đường dự phòng:** Reddit Data API chính thức; actor `solidcode/reddit-scraper`.

### 8. Product Hunt (`ph`), Xám (feed + Apify)

- **Điều khoản:** feed công khai, robots.txt không chặn `/feed`; số bình chọn đọc trang qua actor Apify. API GraphQL mặc định cấm dùng thương mại nếu chưa xin phép, nên không dùng (CPO chốt 03/12).
- **Mục đích:** sản phẩm mới ra mắt quanh công cụ bán hàng B2B và công cụ AI.
- **Dữ liệu cá nhân:** không giữ tên người ra mắt.
- **Ra nước ngoài:** có (Product Hunt Mỹ, Apify EU).
- **Chi phí:** $0,228 lần chạy gần nhất (02/12); trần $0,35 mỗi ngày, $9 mỗi tháng.
- **Đường dự phòng:** API GraphQL v2 khi có phép; chỉ feed, không có số bình chọn.

### 9. G2 (`g2`), Xám qua Apify

- **Điều khoản:** đánh giá công khai. G2 chặn truy cập trực tiếp và trình duyệt tự động (403) nên đi qua Apify.
- **Mục đích:** xem đề xuất sửa ở trên.
- **Dữ liệu cá nhân:** không giữ tên người viết; chỉ giữ quy mô công ty, quốc gia.
- **Ra nước ngoài:** có (Apify EU, G2 Mỹ).
- **Chi phí:** $0,05 một lần (30 đánh giá, 01/12); trần $0,10 mỗi ngày, $2 mỗi tháng.
- **Đường dự phòng:** Capterra qua actor; API của G2 chỉ đọc đánh giá sản phẩm của chính mình.
- **Lưu ý:** G2 chặn truy cập tự động và Apify đi vòng qua chặn đó. Đây là nguồn rủi ro cao nhất trong 11 nguồn.

### 10. X (`x`), Xám qua Apify

- **Điều khoản:** tweet công khai, actor không đăng nhập.
- **Mục đích:** xem đề xuất sửa ở trên. Chỉ giữ câu trích ≤ 300 ký tự đã che SĐT, email, kèm link và tác giả công khai.
- **Dữ liệu cá nhân:** tên, handle công khai của tác giả; che SĐT, email trong nội dung.
- **Ra nước ngoài:** có (Apify EU, X Mỹ).
- **Chi phí:** $0,014 lần chạy gần nhất (100 tweet, 01/12); trần $0,25 mỗi ngày, $5 mỗi tháng.
- **Đường dự phòng:** actor `apidojo/tweet-scraper` (gói Free chỉ trả 10 tweet); X API chính thức (trả phí).

### 11. Web công khai (`web_research`), Xám

Nguồn này phục vụ đoạn mô tả có nguồn trên **trang Công ty** (EPIC Đọc RIGHTLY, việc 7). Claude đã viết lại khối `legal` ngày 08/12, vì bản cũ phục vụ "hồ sơ trước khi liên hệ, góc mở lời, vai trò công khai", đúng những thứ CPO đã bỏ ngày 07/12.

- **Điều khoản:** chỉ đọc trang công khai, GET, theo robots.txt từng host; không đăng nhập, không cookie, không vượt tường trả phí.
- **Mục đích:** viết đoạn mô tả công ty trên trang Công ty (công ty làm gì, sản phẩm, mốc gần đây); mỗi câu có link tới trang đã đọc.
- **Dữ liệu cá nhân:** không nêu tên, chức danh hay liên hệ của người; che email, SĐT trước khi lưu; không lưu danh bạ.
- **Ra nước ngoài:** có (đọc trang công khai ở mọi thị trường).
- **Chi phí:** $0. Tìm qua `html.duckduckgo.com`, ≤ 12 trang mỗi công ty.
- **Không theo lịch:** chạy khi trang Công ty cần viết hoặc làm mới mô tả.
- **Còn thiếu:** cả 5 ô người.
