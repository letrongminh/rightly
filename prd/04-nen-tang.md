# PRD 04 — Nền tảng dùng chung

**Phiên bản:** 1.4 · **Ngày:** 03/12/2026 · **Trạng thái:** ✅ Có hiệu lực cho **cả ba tầng**
**Vị trí:** phần chi tiết của [`../PRD.md`](../PRD.md). Sổ trạng thái: [`../ROADMAP.md`](../ROADMAP.md) §4 · Kiến trúc nền tảng: [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md).
**Nguồn gốc:** tách từ PRD Pipeline 3.2 (mục *Nguồn dữ liệu* + nhóm yêu cầu A, K). Nội dung giữ nguyên, ID đánh lại thành `PLT-nnn`. 1.2 (01/12/2026): §4 thêm sáu nguồn đã chạy thử một lần và dẫn [`06-quan-tri-va-nguon-du-lieu.md`](06-quan-tri-va-nguon-du-lieu.md) làm sổ nguồn; không đổi yêu cầu.

---

## 0. Vị trí trong dòng sản phẩm

Ba tầng sản phẩm dùng **chung một kho dữ liệu**. Tài liệu này là spec của phần dùng chung đó. Nó **không có người dùng cuối** — nó có ba khách hàng nội bộ:

| | **Radar** (tầng 01) | **Lens** (tầng 02) | **Pipeline** (tầng 03) |
|---|---|---|---|
| Tài liệu | [`01-radar.md`](01-radar.md) | [`02-lens.md`](02-lens.md) | [`03-pipeline.md`](03-pipeline.md) |
| Nhận từ nền tảng | tín hiệu thô, đã dedupe, đã phân tầng | như Radar | như Radar |

**Việc gì thuộc nền tảng:** thu thập tín hiệu từ nguồn · giữ bản ghi gốc và câu trích · phân loại ba tầng dữ liệu · chặn nguồn và kill switch · kiểm soát chi phí · tuân thủ pháp lý và điều khoản nền tảng · vòng đời dữ liệu và xoá theo yêu cầu.

**Việc gì không thuộc nền tảng:** phán đoán người và tổ chức (`02-lens.md`), chấm điểm và mở lời (`03-pipeline.md`), feed và digest (`PRD.md`). **Nền tảng không quyết định ai đáng nói chuyện.**

> **Một nguồn sự thật:** ranh giới ba tầng dữ liệu, bảng nguồn và rào chắn tầng Xám sống duy nhất ở đây. Các PRD khác **trích**, không chép lại.
> **Quy ước trích dẫn:** mọi `§x` trong tài liệu này là **tự tham chiếu**. Trích dẫn chéo phải ghi rõ tên file.

---

## 1. Phạm vi

| Trong phạm vi | Ngoài phạm vi |
|---|---|
| Adapter thu thập và provider sau adapter | Giao diện sản phẩm của bất kỳ tầng nào |
| Corpus dùng chung: `signal`, `thread`, `source`, `source_config` | Bảng riêng tenant, hàng đợi, NBA |
| Ba tầng dữ liệu 🟢/🟠/🔴 và rào chắn bắt buộc | Công thức chấm điểm, soạn lời |
| Chi phí theo nguồn, kill switch, sức khoẻ actor | Giá bán, gói, cổng thương mại |
| Tuân thủ: DPIA, DPA, quyền chủ thể, vòng đời dữ liệu | Chiến lược GTM, danh sách chờ |

Chi tiết kỹ thuật của lớp thu thập: [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) §5–§7. Tài liệu này **không** mô tả cách cài đặt, chỉ chốt **quyết định sản phẩm và yêu cầu**.

---

## 2. Nguyên tắc nền tảng

1. **Đọc cả cây hội thoại, không chỉ bài đăng.** Điểm vào có thể là một bình luận sâu trong luồng có tiêu đề không liên quan.
2. **LLM gán nhãn, code đếm.** Đổi model không đổi chuẩn. Mọi con số hiển thị cho người dùng phải tính được bằng code từ dữ liệu đã lưu.
3. **Ba tầng dữ liệu, ranh giới cứng.** 🟢 Xanh dùng tự do · 🟠 Xám dùng có rào chắn (§5) · 🔴 Đỏ **không bao giờ**, gồm đăng nhập hộ, dùng tài khoản của khách, tài khoản giả, vượt CAPTCHA, bot vào nhóm kín.
4. **Người dùng luôn là người bấm gửi.** Hệ thống không tự đăng, không tự nhắn.
5. **Vùng xám là cầu nối, không phải nền móng.** Mỗi nguồn 🟠 phải có đường 🟢 song song đang được xây, và phải tắt được trong ≤ 1 giờ mà sản phẩm vẫn chạy.

Nguyên tắc phán đoán: [`02-lens.md`](02-lens.md) §3. Nguyên tắc hành động: [`03-pipeline.md`](03-pipeline.md) §4. Triết lý thương hiệu: [`00-brand.md`](00-brand.md) §3.

---
## 3. Ba tầng dữ liệu — ranh giới cứng

| Tầng | Định nghĩa | Ví dụ | Quy định |
|---|---|---|---|
| 🟢 **Xanh** | API chính thức, dữ liệu do khách sở hữu, dữ liệu công bố | Graph API cho fanpage của khách; PPCA (nếu được duyệt); YouTube Data API; HN; muasamcong; search API (chỉ link + đoạn trích) | Dùng tự do trong khuôn khổ điều khoản |
| 🟠 **Xám** | Nội dung **công khai, xem được khi không đăng nhập**, thu thập qua provider | Nhóm FB công khai, fanpage (khi chưa có PPCA), bình luận TikTok, Voz/Tinhte, trang tuyển dụng | Chỉ dùng với **toàn bộ rào chắn §5** |
| 🔴 **Đỏ** | Cần đăng nhập, tài khoản của khách, tài khoản giả, vượt CAPTCHA/hạn chế kỹ thuật, nhóm kín | Quét nhóm bằng cookie, bot gia nhập nhóm, lấy UID hàng loạt | **Cấm tuyệt đối.** Nội dung nhóm kín chỉ vào hệ thống qua chụp 1 chạm do người dùng chủ động (PLT-011, PLT-012) |

---

## 4. Bảng nguồn

Sổ nguồn cấu hình được (bản khai, chạy thử, ba công tắc thu thập / hiển thị / xoá thô) ở [`06-quan-tri-va-nguon-du-lieu.md`](06-quan-tri-va-nguon-du-lieu.md). Bảng dưới là quyết định tầng dữ liệu và cơ chế lấy.

| Nguồn | Tầng | Cơ chế | Beta |
|---|---|---|---|
| Fanpage của khách | 🟢 | Graph API, khách tự cấp quyền | v1 |
| Fanpage công khai | 🟢 / 🟠 | PPCA (App Review + xác minh doanh nghiệp; Meta chỉ cho "phân tích/hiển thị bài và tương tác trên Page", chưa chắc được duyệt) → nếu không được thì provider | v1 |
| Nhóm FB công khai | 🟠 | Provider (Apify), actor không đăng nhập | v1, **nếu qua Cổng 0** |
| YouTube | 🟢 | **API chính thức** từ v1 (đổi so với quyết định D1 của PRD 2.0: YouTube là một phần của đường sống Xanh, không nên phụ thuộc provider) | v1 |
| TikTok | 🟠 | Provider | v1.1 |
| Tuyển dụng (TopCV, ITviec, VietnamWorks) | 🟠 / 🟢 | ~~Provider / crawler trang công khai~~ — thay bằng (01/12/2026): VietnamWorks có API tìm việc công khai, vẫn xếp 🟠 vì là trang tuyển dụng; ITviec trả 403, TopCV và Glints chặn trình duyệt tự động | v1 (VietnamWorks) |
| muasamcong | 🟢 | ~~Dữ liệu công bố~~ — thay bằng (01/12/2026): ô tìm kiếm bắt buộc reCAPTCHA, không tự động được; dùng trang tìm kiếm công khai của Báo Đấu thầu (§4.1) | v1 (đọc tay) |
| Search API (Exa/Serper) | 🟢 | Chỉ link + đoạn trích, để khám phá | v1 |
| Voz, Tinhte, Viblo | 🟠 | Provider / Crawlee | v1.1 |
| HN | 🟢 | Algolia, code hiện có. Đường sống độc lập với provider | v1 (không phải nguồn chính cho VN) |
| Nhóm kín, Zalo | 🔴 → chụp | Forward bot, chia sẻ, dán tay, extension | v1 |
| ~~Reddit, X~~ | ~~—~~ | ~~Giữ nguyên PRD 2.0: workstream giấy phép, v2~~ — thay bằng (01/12/2026): đã chạy thử **một lần** qua Apify (X, Reddit), chưa chạy theo lịch; xem §4.1 | thử 1 lần |
| LinkedIn | 🔴 → chụp | Chỉ dán tay / chia sẻ | v1 |

Quyết định D1 của PRD 2.0 vẫn giữ: **một provider (Apify) cho mọi nguồn cần nhiều bước**, kèm checklist chọn actor. **Ngoại lệ:** YouTube dùng API chính thức (xem bảng trên). Bổ sung: **loại ngay mọi actor yêu cầu cookie/đăng nhập**. Sáu nguồn đã chạy thử (Báo Đấu thầu, VietnamWorks, Reddit, G2, X, Meta Ad Library) nằm ở §4.1; chưa nguồn nào chạy theo lịch.

### 4.1. Sáu nguồn đã chạy thử một lần (01/12/2026)

Mỗi nguồn chạy **một lần**, có người bấm và chọn kết quả; **chưa nguồn nào chạy theo lịch**. Tới 03/12/2026 lý do là chưa có người duyệt pháp lý (điều #3, [`06`](06-quan-tri-va-nguon-du-lieu.md) §3); từ 03/12/2026 CPO đã duyệt hằng ngày cho năm trong sáu nguồn ở mục này: Báo Đấu thầu, Reddit, G2, X, Meta Ad Library (VietnamWorks chưa; danh sách đủ 8 nguồn ở `prd/06` §10.1), nhưng chưa có worker chạy theo lịch, và nguồn Xám còn thiếu job xoá bản thô 30 ngày, DPIA, DPA (§5). Với nguồn đi qua Apify, dataset bị xoá ngay sau mỗi lần chạy; bản thô ở `data/<nguồn>/` (đã gitignore).

| Nguồn | Tầng | Đường lấy | Kết quả một lần chạy | Chi phí | Đường khác bị chặn |
|---|---|---|---|---|---|
| X | 🟠 | Apify `kaitoeasyapi/twitter-x-data-tweet-scraper-pay-per-result-cheapest` build 1.1.178, 6 truy vấn | 100 tweet → 9 tin | $0,035 (3 lần chạy) | `apidojo/tweet-scraper` chỉ trả 10 tweet ở gói Free |
| Báo Đấu thầu | 🟢 (dữ liệu công bố; căn cứ chờ người duyệt ký) | Trang tìm kiếm công khai `thongtindauthau.com.vn`, tìm theo tên gói thầu, 8 từ khoá | 120 (116 không trùng) → 5 tin | $0 | `muasamcong.mof.gov.vn` bắt buộc reCAPTCHA |
| VietnamWorks | 🟠 | API tìm việc công khai, ngành IT Software/SaaS, nhóm Sales/Marketing, ≤ 30 ngày | 253 → giữ 48 → 7 tin, 4 cơ hội | $0 | ITviec 403; TopCV, Glints chặn trình duyệt tự động |
| Reddit | 🟠 | Apify `apify/reddit-scraper` build 0.0.27, 6 truy vấn | 84 bài → 3 chủ đề (8 bài) | $0,348 | JSON công khai trả 403 |
| G2 | 🟠 | Apify `azzouzana/g2-scraper` build 0.0.41, 4 sản phẩm, ≤ 3 sao, 180 ngày | 30 đánh giá → 3 tin, không lên feed | $0,05 | G2 chặn trình duyệt tự động; link dựng theo mẫu URL, chưa mở kiểm được |
| Meta Ad Library | 🟠 | Apify `apify/facebook-ads-scraper` build 0.0.416, 5 từ khoá, VN, đang chạy | 73 quảng cáo → 6 tin, 1 cơ hội | $0,435 | API `ads_archive` chính thức chỉ trả quảng cáo chính trị ngoài EU |

Tổng Apify ≈ $0,87 (X $0,035 qua 3 lần chạy thử actor, Reddit $0,348, G2 $0,05, Meta Ad Library $0,435). Nguồn hội thoại (X, Reddit, quảng cáo tìm theo từ khoá) nhiều nhiễu, cần bước lọc bằng AI trước khi chạy theo lịch; nguồn có cấu trúc (đấu thầu, tin tuyển dụng) ít lạc chủ đề hơn nhưng vẫn phải lọc ngày và tin chưa hợp lệ. Bản thô Reddit, G2 không giữ tên người viết. Chưa có job xoá bản thô sau 30 ngày (§5 #4): phải có trước khi chạy theo lịch.

---

## 5. Rào chắn bắt buộc cho tầng Xám

| # | Rào chắn | Cách thực thi |
|---|---|---|
| 1 | **Kill switch từng nguồn** | Bật/tắt bằng cấu hình, có hiệu lực trong ≤ 1 giờ; sản phẩm phải chạy được khi tắt mọi nguồn Xám |
| 2 | **≥ 2 actor dự phòng** mỗi nguồn | Đã kiểm, đổi bằng cấu hình |
| 3 | **Đo mức phụ thuộc** | Chỉ số "phụ thuộc nguồn xám" (`03-pipeline.md` §5.2); vượt 60% thì ưu tiên đầu tư nguồn Xanh |
| 4 | **Thu thập tối thiểu** | Văn bản gốc tự xoá sau 30 ngày; chỉ giữ câu trích ≤ 300 ký tự + link + nhãn; che SĐT/email; không ghép hồ sơ người giữa các nền tảng |
| 5 | **Không phân phối lại** | Không export toàn văn; UI chỉ hiện câu trích + link về nguồn |
| 6 | **Truy vết nguồn gốc** | Mọi tín hiệu có `origin`, `source_tier`, `license_note`, `actor_id` |
| 7 | **Go/no-go pháp lý trước MỌI lần thu thập nguồn Xám** (PLT-025) | **Cổng 0a**, trước cả spike: **người duyệt pháp lý là CPO** (CPO chốt 03/12/2026, thay cho ý kiến sơ bộ của luật sư; CPO nhận rủi ro pháp lý). CPO duyệt từng nguồn trong sổ đăng ký pháp lý (căn cứ truy cập, mục đích, thời hạn lưu, dữ liệu cá nhân, chuyển ra nước ngoài, người duyệt, ngày duyệt, nhịp chạy); DPIA/bản đồ dữ liệu; DPA với provider và LLM. Ý kiến luật sư về Luật Bảo vệ dữ liệu cá nhân VN và luật dữ liệu cá nhân **của mọi thị trường có nguồn hoặc người dùng** (căn cứ xử lý, thông báo, quyền chủ thể, chuyển dữ liệu ra nước ngoài khi dùng provider/LLM ở nước ngoài), điều khoản Meta/TikTok, và quyền với nội dung người dùng capture từ nhóm kín là **khuyến nghị**, không còn là điều kiện chặn Cổng 0a. Trước Cổng 1: mở rộng go cho việc dùng với design partner. Trước Cổng 2: ý kiến chính thức. Chưa có go thì chỉ chạy own-channel + capture + nguồn Xanh |
| 8 | **Minh bạch với khách** | Ghi rõ "dữ liệu từ web công khai qua bên thứ ba"; khách không bao giờ phải đưa thông tin đăng nhập |
| 9 | **Đường Xanh song song** | Nộp App Review PPCA ngay; xây chụp 1 chạm và extension như nền móng lâu dài. **Vùng xám là cầu nối, không phải nền móng** |

---

## 6. Ràng buộc giữ nguyên từ PRD 2.0

- Ba tầng nhà cung cấp (marketplace cào / nhà cung cấp có hợp đồng / nguồn mở chính thức): **"cào được" không có nghĩa là "được phép dùng"**.
- Quét lại qua provider tốn bằng lần đầu, nên nhịp quét thưa hơn (24/72 giờ). Không giả vờ có độ mới mà mình không trả tiền cho.
- Chính sách 30 ngày của YouTube xung đột với cửa sổ heat 90 ngày, nên sau 30 ngày xoá cả văn bản lẫn câu trích, chỉ giữ số liệu tổng hợp không chứa nội dung.
- Mỗi nền tảng là một adapter có 4 hàm (`enabled`, `seeds`, `expand`, `refresh`). Provider nằm *sau* adapter.

---

## 7. Yêu cầu chức năng

**Ưu tiên:** P0 = bắt buộc cho beta · P1 = sau beta · P2 = cân nhắc

> **Trạng thái do máy sinh — không sửa tay trong PRD.** Cột "Trạng thái" lấy từ sổ [`../ROADMAP.md`](../ROADMAP.md). Sửa sổ, rồi chạy `node scripts/docs-sync.mjs`.
> Từ vựng trạng thái: `chưa có` · `một phần` · `đã có` · `đã kiểm` · `hoãn` · `bỏ`.
> **ID bất biến, không tái sử dụng.** Cấp mới: nối vào **cuối dải** `PLT-001`…, kể cả khi yêu cầu cũ đã `bỏ`.
> Yêu cầu hiểu ai: [`02-lens.md`](02-lens.md) §6. Yêu cầu hành động: [`03-pipeline.md`](03-pipeline.md) §7.

**Mỗi yêu cầu P0 phải có tiêu chí nghiệm thu** trong ticket triển khai trước khi bắt đầu làm.

### A. Thu thập tín hiệu

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PLT-001 | Tìm điểm vào ở **cả bài đăng lẫn bình luận** | P0 | một phần |
| PLT-002 | Lọc nhanh bằng LLM; chỉ bung sâu các luồng đáng giá (~20%, tối thiểu 5) | P0 | một phần |
| PLT-003 | Bung đủ cây bình luận (Facebook, YouTube, TikTok, Voz qua provider) | P0 | một phần |
| PLT-004 | Quét lại sau 6/24/72 giờ (nguồn Xanh) hoặc 24/72 giờ (nguồn Xám); dedupe bằng `content_hash` | P0 | một phần |
| PLT-005 | Đọc luật cộng đồng (nội quy nhóm/subreddit) và gắn mức rủi ro | P0 | một phần |
| PLT-006 | **Nhóm Facebook công khai** qua provider, không đăng nhập (tầng 🟠) | **P0** | chưa có |
| PLT-007 | **Fanpage của chính người bán** qua Graph API (tầng 🟢) | **P0** | chưa có |
| PLT-008 | **Fanpage công khai** (đối thủ, KOL) qua PPCA; nếu chưa được duyệt thì qua provider (🟠) | P1 (hạ từ P0 để thu phạm vi beta; vẫn **nộp App Review ngay** ở Cổng 0) | chưa có |
| PLT-009 | YouTube (**API chính thức**, tầng 🟢) và TikTok (provider, 🟠): bình luận dưới video theo chủ đề | P0 (YouTube) · P1 (TikTok) | một phần |
| PLT-010 | **Sự kiện kích hoạt:** tin tuyển dụng, gói thầu công khai, doanh nghiệp mới, tin gọi vốn | **P0** (tuyển dụng) · P1 (thầu, còn lại) | một phần |
| PLT-011 | **Chụp 1 chạm:** (a) forward cho bot Zalo/Telegram, (b) chia sẻ từ điện thoại (PWA share target), (c) dán luồng thủ công. Nội dung từ **nhóm kín** phải kèm **xác nhận của người dùng** rằng họ là thành viên và nội dung chỉ dùng cho chính họ; được đánh dấu riêng tư, không bao giờ dùng chung, văn bản gốc xoá sau 7 ngày | **P0** (a, c) · P1 (b) | một phần |
| PLT-012 | **Extension "đọc khi bạn lướt":** tô sáng tín hiệu trên trang người dùng đang xem, 1 chạm đưa vào hàng đợi. Không tự cuộn, không chạy nền, không tự mở trang | P1, **chờ ý kiến luật sư** (Q7) | chưa có |
| PLT-013 | Voz, Tinhte, Viblo; HN giữ làm đường sống không phụ thuộc provider | P1 | một phần |
| PLT-014 | Gắn `market`, `lang`, **`source_id`**, **`source_tier` (green/grey/capture)**, `origin`, `license_note` cho mọi tín hiệu | P0 | một phần |
| PLT-015 | Giữ link nguồn và câu trích để kiểm tra được | P0 | một phần |
| PLT-016 | **Kill switch cho từng nguồn** bằng cấu hình; mỗi nguồn Xám có ≥ 2 actor dự phòng đã kiểm | **P0** | một phần |

> **Quy tắc tenant:** dữ liệu từ chụp 1 chạm (PLT-011, PLT-012) và từ fanpage của khách (PLT-007) là **riêng của tenant**, không vào corpus dùng chung.

### B. Nền tảng, tuân thủ, phi chức năng

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PLT-017 | **Ứng dụng web host, có đăng nhập, lưu trữ bền vững, multi-tenant** | **P0** | một phần |
| PLT-018 | Chi phí LLM/dữ liệu mỗi tenant trong trần; ghi `cost_event` mỗi lần chạy actor | P0 | một phần |
| PLT-019 | Trạng thái ghi nguyên tử, chạy lại không tạo bản trùng | P0 | một phần |
| PLT-020 | Vòng đời dữ liệu: văn bản gốc từ nguồn Xám, **tiêu đề thread và nội dung capture** tự xoá sau 30 ngày (capture từ nhóm kín: 7 ngày), chỉ giữ câu trích đã che PII + nhãn + link; **YouTube: sau 30 ngày xoá cả câu trích**, chỉ giữ số liệu tổng hợp; mọi dữ liệu tự xoá sau 180 ngày nếu không có decision được chấp nhận, action hay outcome. Việc xoá **lan sang provider** (xoá dataset sau khi nhập), **LLM** (dùng chế độ không lưu dữ liệu hoặc DPA) và **bản sao lưu** (xoay vòng ≤ 35 ngày) | **P0** | một phần |
| PLT-021 | Xử lý **yêu cầu xoá dữ liệu** của chủ thể trong ≤ 72 giờ, có theo dõi trạng thái và cảnh báo sắp quá hạn; trang chính sách công khai | **P0** | một phần |
| PLT-022 | Dashboard nội bộ: phụ thuộc nguồn xám, sức khoẻ actor, chi phí theo nguồn | P0 | một phần |
| PLT-023 | Không bao giờ yêu cầu, lưu, hay dùng thông tin đăng nhập mạng xã hội của khách | P0 | một phần |
| PLT-024 | **Nhật ký sự kiện hàng đợi:** `served`, `opened`, `accepted`, `skipped`, `expired` kèm phiên, thứ hạng, làn — nguồn dữ liệu cho TTD, acceptance, mở-không-quyết, overlap, phụ thuộc nguồn xám | **P0** | một phần |
| PLT-025 | **Go/no-go pháp lý trước MỌI lần thu thập nguồn Xám, kể cả spike Cổng 0**: CPO duyệt (thay ý kiến sơ bộ của luật sư, chốt 03/12/2026; luật sư là khuyến nghị), sổ đăng ký pháp lý từng nguồn (mục đích, điều khoản, căn cứ xử lý, DPA, chuyển dữ liệu ra nước ngoài, quyền với nội dung capture), bản đồ dữ liệu/DPIA, DPA với provider và nhà cung cấp LLM (§5). PPCA chỉ dùng nếu Meta duyệt **đúng mục đích** của sản phẩm | **P0** | một phần |
---

## 8. Câu hỏi mở

| # | Câu hỏi | Khi nào cần trả lời |
|---|---|---|
| N1 | Giá thu thập Facebook thực tế qua provider (ảnh hưởng biên gói trả phí) | Cổng 0b spike nguồn |
| N2 | PPCA có được Meta duyệt **đúng mục đích** của sản phẩm không; nếu không thì bao nhiêu nguồn phải đi đường 🟠 | Trước Cổng 1 |
| N3 | Số nguồn 🟠 tối đa có thể chạy đồng thời mà vẫn dưới ngưỡng phụ thuộc 60% | Cổng 1 |
| N4 | Ngưỡng và cơ chế xoá văn bản gốc: 30 ngày có đủ ngắn để lập luận tuân thủ, có đủ dài để giữ chất lượng tín hiệu | Trước Cổng 2, cùng luật sư |

Yêu cầu tương ứng: `PLT-nnn` trong sổ [`../ROADMAP.md`](../ROADMAP.md).

---
## Phụ lục A — Truy cập nền tảng (ràng buộc thật, phải thiết kế theo)

> Trích nguyên văn từ `03-pipeline.md` 3.2 Phụ lục A.2 và A.5. Đây là **ràng buộc của nền tảng**, không của riêng tầng 03 — nên nó thuộc tài liệu này.

---

### A.1. Truy cập nền tảng

| Nền tảng | Trạng thái 28/11/2026 | Hệ quả |
|---|---|---|
| **Reddit** | RSS tắt 13/11/2026 · yêu cầu API mới đóng 31/10/2026 · app chưa đăng ký bị cắt 12/1/2027 · public API chết 3/2027 · thương mại = hợp đồng doanh nghiệp (~$0,24/1.000 call), không có bậc tự phục vụ · Data API Terms (rev 20/7/2026) cấm kiếm doanh thu từ API mà không có văn bản cho phép · `.json` ẩn danh bị chặn từ 5/2026 · cấm nhắn riêng hàng loạt | **Đàm phán giấy phép, không phải việc code.** Đừng để chặn v1 |
| **X** | Không có bậc miễn phí · ~$0,005/post trả về · tìm gần chỉ 7 ngày · trần 3M post/tháng · 1M post ≈ $5.000 · rule automation 4/2026 cấm trả lời tự động chỉ dựa trên từ khoá | Người gửi tay là hợp lệ; **chi phí đọc** là ràng buộc |
| **LinkedIn** | Chỉ Partner Program · comments API trả 403 cho app thường · User Agreement cấm cào/bot · **phán quyết consent 9/2026** chống ProAPIs/Netswift · hiQ kết thúc 2022 | **Chỉ dán tay** |
| **Facebook / Threads** | Groups API bị xoá từ v19 (2024) · điều khoản cấm thu thập tự động · *Meta v. Bright Data*: cào công khai khi chưa đăng nhập **không** vi phạm, nhưng automation khi đã đăng nhập **vẫn** vi phạm | ~~Chỉ dán tay~~ (kết luận của 2.0). **Ở 3.0:** fanpage của khách và PPCA là 🟢; nhóm/fanpage công khai qua provider không đăng nhập là 🟠 có điều kiện (§5, PLT-025); mọi thứ cần đăng nhập là 🔴 |
| **YouTube** | 10.000 quota/ngày · bình luận 1 đơn vị · `search.list` trần **100 call/ngày** · chính sách buộc **xoá/refresh dữ liệu trong 30 ngày** | Khám phá yếu, đọc sâu tốt; **30 ngày xung đột với heat 90 ngày** |
| **Hacker News** | API chính thức + Algolia toàn văn, miễn phí, không cần key | Nguồn rẻ và sạch nhất |

---

### A.2. Bổ sung 29/11/2026 — truy cập Facebook

| Điểm | Nội dung | Mức kiểm chứng |
|---|---|---|
| Page Public Content Access (PPCA) | Cho phép đọc bài, bình luận công khai của Page mà app không quản lý. Cần App Review + xác minh doanh nghiệp, có thể phải ký thêm hợp đồng. Mục đích được phép: "phân tích và/hoặc hiển thị bài và tương tác trên Page" | Tài liệu chính thức của Meta |
| Nhóm FB | Không có đường Graph API nào để app bên thứ ba đọc feed của nhóm công khai bất kỳ; Groups API chỉ trả dữ liệu cho nhóm do app quản lý | Nhiều nguồn thứ cấp, nhất quán |
| Pháp lý cào khi không đăng nhập | *Meta v. Bright Data*: không vi phạm hợp đồng. Một nguồn cho rằng Meta đã sửa điều khoản đầu 2025 để bịt khe này | **Chưa kiểm chứng**, cần luật sư |
| Actor "no login" cho nhóm FB | Có nhiều trên Apify | Chưa kiểm chất lượng — Cổng 0 |

Nguồn: [Meta — Page Public Content Access](https://developers.facebook.com/docs/features-reference/page-public-content-access) · [Meta Content Library](https://transparency.meta.com/researchtools/meta-content-library) · [Datashake — Facebook Social Data API 2026](https://www.datashake.com/blog/facebook-social-data-api-in-2026) · [Thunderbit — Is scraping Facebook legal](https://thunderbit.com/blog/is-scraping-facebook-legal) · [Apify — Facebook Groups Scraper](https://apify.com/scrapier/Facebook-Groups-Scraper)
