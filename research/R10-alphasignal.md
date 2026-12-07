# R10. AlphaSignal: hình mẫu cho RIGHTLY

**Ngày:** 07/12/2026 · **Người đọc:** CPO · **Yêu cầu:** CPO 07/12/2026, "tìm ra một hình mẫu thực sự rất đáng giá: alphasignal.ai. Explore thật kỹ, mọi ngóc ngách và học hỏi sản phẩm này".
**Cách làm:** đọc trực tiếp ~25 trang công khai bằng trình duyệt (khách, không đăng ký tài khoản), ở 1440 px và 390 px: feed (Latest, Upvotes, dạng lưới/danh sách, bộ lọc), trang tin, trang tin bài báo khoa học và repo, trang công ty, trang chủ đề, danh sách chủ đề và công ty, Editorial, lưu trữ bản tin và hai số email (ngày thường, Chủ nhật), bảng giá, trang quảng cáo, giới thiệu, đội biên tập và chuẩn biên tập, đăng nhập, ô tìm ⌘K; cùng lớp cho agent (`llms.txt`, bản `.md` của từng trang, OpenAPI, MCP server card, agent skill). Ảnh: [`assets/r10-alphasignal/`](assets/r10-alphasignal/). Mọi số dưới đây là số **AlphaSignal tự công bố** trên trang của họ ngày 07/12/2026, chưa kiểm độc lập.

## 1. Họ là gì

- **Câu định vị:** "The Front Page of AI" / "AI moves faster than any field in history. AlphaSignal tracks every paper, repo, model and release in real time: organized, searchable, and tuned to your work."
- **Lịch sử (trang About):** bắt đầu là **bản tin** ("show people in AI the developments worth their time, and leave out the rest"); làm tay không kịp nên dựng phần mềm đọc cả ngành; bản tin chỉ chia sẻ được "một lát mỏng" của những gì máy tìm ra và ai cũng nhận cùng một số → dựng **newsroom liên tục** trên cùng nền, cá nhân hoá theo ngách. Đây gần như đúng con đường RIGHTLY đang đi: bản tin (Số) trên một Radar liên tục.
- **Quy mô tự công bố:** 381.884 người đăng ký; 6 số/tuần; 664 số lưu trữ (từ 2023); 135 công ty, 22 chủ đề × 77 chủ đề con; 80% người đọc "build or lead AI"; 52,9% doanh nghiệp 1.000+ người.
- **Tiền:** quảng cáo native trong bản tin (trang `/advertise` riêng: số đọc, cơ cấu nghề, vùng, cỡ công ty, 4 kiểu chỗ đặt) + gói trả phí **Newsletter Pro $12/tháng** (không quảng cáo, cá nhân hoá, chủ đề tự chọn, giờ gửi) và **Full Access $20/tháng** (cả web, papers/repos/models, 25+ chủ đề con, feed riêng, quà tặng credit đối tác). Miễn phí: feed theo mới/upvote, 10 chủ đề lớn, 3 bài Pro mỗi 30 ngày, bản tin chung có quảng cáo.

## 2. Bản đồ sản phẩm

| Bề mặt | Có gì | Ảnh |
|---|---|---|
| **Feed `/`** | Tab LATEST / UPVOTES; lưới 3 cột thẻ có ảnh hay dạng danh sách; mỗi thẻ: logo + tên nguồn (công ty) · giờ, tiêu đề, một câu tóm tắt, số upvote, chủ đề, nút lưu; nhãn PRO; bộ lọc 3 hàng: Loại (News, Papers, Repos, Models, Editorial) · Chủ đề · Chủ đề con (khoá Pro) | 01, 03 |
| **Điện thoại** | Danh sách một cột, ảnh nhỏ bên phải; thanh đáy 4 biểu tượng: Feed · Chủ đề · Công ty · Tìm | 02 |
| **Trang tin `/news/<slug>`** | Tiêu đề chữ có chân lớn (serif), một câu dek, công ty · thời gian · upvote · lưu; ảnh; **TAKEAWAYS** 6 gạch đầu dòng; thân bài có tiêu đề mục, bảng; **"5 sources"** liệt kê nguồn gốc (X, GitHub, …); "Details: By AlphaSignal newsroom"; **Set AI source**, **Copy page**; ô đăng ký bản tin giữa bài ("Subscribing creates a free account"); **Next reads** | 05 |
| **Bài báo / repo `/paper`, `/repo`** | Cùng khuôn, nhưng sau Takeaways và 2 đoạn là **tường đăng ký**: "Every news story is free with an account" (X, GitHub, Google, email) | — |
| **Trang công ty `/company/<id>`** | Logo, link web/GitHub/X, **Follow**; About (máy viết); **Activity**: số tin theo tháng (biểu đồ cột); Focus areas (chủ đề); Related (thực thể liên quan); danh sách tin lọc theo loại có đếm | 06 |
| **Trang chủ đề `/topic/<id>`** | Cùng khuôn công ty: About, Activity, chủ đề con, **Top companies**, Follow | 07 |
| **`/companies`** | Bảng xếp hạng 135 công ty theo tổng upvote tin của họ; "Get listed" | — |
| **`/topics`** | 22 chủ đề, chủ đề con, số tin | — |
| **Editorial** | Bài dài có tên tác giả người thật: Deep dive, Tutorial, Opinion | — |
| **Bản tin (email)** | Xem §3 | 08 |
| **Ô tìm ⌘K** | Tab All / Stories / Companies / Topics / Subtopics / Pages; mục **Trending**; "or paste a link"; phím ↑↓ ↵ ↔ Esc | 04 |
| **Đăng ký** | Trang bản tin chỉ một ô email + X / GitHub / Google, số người đăng ký và logo công ty người đọc | 09 |
| **Đội biên tập + chuẩn biên tập** | Tên người chịu trách nhiệm, cách lấy nguồn (nguồn gốc trước; nguồn thứ cấp không bao giờ là căn cứ duy nhất), độc lập với quảng cáo, **chính sách đính chính** (sửa công khai, `dateModified`, ghi chú đính chính có ngày khi đổi nghĩa) | — |
| **Cho agent** | `llms.txt`; **mỗi trang có bản `.md`** (front-matter: url, ngày, chủ đề, loại, phút đọc); OpenAPI; **MCP server** 17 công cụ (`list_news`, `search_news`, `get_article`, `list_for_you`, `list_bookmarks`, `list_follows`, `get_company_activity`, `list_company_leaderboard`…), OAuth 2.1; agent skill `alphasignal-news` | — |

## 3. Bản tin: cấu trúc một số

Số ngày thường (07/12/2026, "6 min read"):

1. **Tiêu đề số** là một luận điểm, không phải "Số 312": "35B model fits $300 GPU — the AI stack is collapsing fast"; dòng phụ liệt kê 4 tin.
2. **"Hey,"** + 3–4 câu nêu **mẫu hình** chung của các tin ("Access is being democratized at every layer"), kết bằng một câu ý kiến.
3. **Summary** = mục lục có **thời gian đọc** (6 phút 1 giây): Top Paper · Top Model · Top Repo · Signals (6 dòng đánh số).
4. **Mỗi mục Top**: tiêu đề, ▲ số like, giải thích bằng giọng nói chuyện ("Think of it like…"), gạch đầu dòng **"What this opens up for you"**, chi tiết dùng được ngay (lệnh cài, tên repo), một câu "one catch", nút **Forward** / **Read more**.
5. Quảng cáo native xen giữa ("Presented by …", cùng khuôn với tin), **Our Events** (webinar), **Signals** (danh sách xếp hạng một dòng mỗi tin, có like), lời mời nâng cấp Pro ("You are not getting all of AlphaSignal").

Số Chủ nhật = **Deep dive** một chủ đề (vd. ba cách chạy coding agent trên model nén dưới 4 bit) do **một tác giả có tên và tiểu sử** viết, kết bằng "Implications for AI engineers" (các quyết định cụ thể).

## 4. Điều làm họ mạnh (đối chiếu RIGHTLY)

| # | Điều họ làm | RIGHTLY hiện có | Bài học |
|---|---|---|---|
| A | **Hai sản phẩm, một máy:** bản tin là cửa vào, newsroom liên tục là nơi ở lại | Số + Radar (cùng hướng) | Đúng hướng; củng cố quyết định Radar + Số |
| B | **Tiêu đề số là một luận điểm**, mở số bằng "mẫu hình hôm nay" | `intro_vi` một câu ≤ 160 ký tự, tiêu đề "Số N · ngày" | Cho Publisher viết **tiêu đề số** (luận điểm) + mở 3 câu nêu mẫu hình; số có mục lục + phút đọc |
| C | **Takeaways** gạch đầu dòng đầu mỗi bài, rồi phần giải thích | Tóm tắt + Nhận định (2 đoạn) | Thẻ ở Radar giữ ngắn; **trang tin** thêm 3–6 Takeaways có kiểm sự thật từng dòng (F1) |
| D | **"N sources"** liệt kê mọi nguồn của tin | Một link "Nguồn ↗" | Hiện **mọi** bản ghi của câu chuyện (đã có trong `record_ids_json`), đúng lời hứa "mỗi ý có nguồn" |
| E | **"What this opens up for you"** | Câu nối cá nhân (E3-S4, chưa làm) | Cùng ý: mỗi tin có phần "điều này đổi gì cho bạn" (đã là luật template v5) |
| F | **Trang công ty/chủ đề** có Activity theo tháng, Focus areas, Related, Follow | Có Theo dõi công ty (06/12); chưa có trang công ty (`/e/<id>` dời sang lát C) | **Kéo trang công ty lên sớm**: dữ liệu đã đủ (`entity`, `card`, `event`), là đích của nút Theo dõi và tốt cho tìm kiếm |
| G | **Upvote** công khai + tab xếp theo upvote; bảng xếp hạng công ty | Đáng đọc / Không hợp riêng tư | Không chép số like khi chưa có người đọc thật (luật không bịa số). Có thể hiện **số người thấy Đáng đọc** khi đủ lớn |
| H | **Chuẩn biên tập + chính sách đính chính** công khai, người chịu trách nhiệm có tên | Agentic first, Biên tập tự Gỡ (E2) | Trang **"Cách RIGHTLY viết tin"**: agent nào làm gì, kiểm gì, Gỡ và đính chính thế nào, ai chịu trách nhiệm (CPO). Ghi chú đính chính có ngày trên trang tin (E2-S4) |
| I | **Lớp cho agent:** `.md` mỗi trang, `llms.txt`, MCP `list_for_you` | Chưa có | Khớp "agentic first" + Hỏi RIGHTLY: `.md` và `llms.txt` rẻ; MCP sau |
| J | **Đăng ký một chạm** (X/GitHub/Google), ô đăng ký giữa bài | Bot Telegram + link ký; Google ở E3 | Ô "Nhận số mỗi sáng" giữa trang tin, dẫn vào bot Telegram |
| K | **⌘K** có tab, Trending, dán link | ⌘K tin + công ty (06/12) | Thêm Trending khi ô rỗng; dán link nguồn → tìm tin RIGHTLY về nó |
| L | **Loại nội dung** (News/Papers/Repos/Models) làm bộ lọc chính | Làn (Sản phẩm/Đầu tư/Sự kiện/Nỗi đau) | Giữ làn (ngách của RIGHTLY là "ai đang mua/bán AI", không phải paper/repo) |
| M | **Thẩm mỹ:** nền tối, tiêu đề serif lớn, meta chữ mono hoa giãn, lưới thẻ có ảnh | Nền sáng, sans, thẻ viền | Không đổi bộ nhận diện (brand đã khoá); có thể học **ảnh tin** (OG của nguồn khi được phép, D11) và tiêu đề trang tin lớn hơn |

## 5. Điều không nên chép

- **Số upvote trông như dựng sẵn:** nhiều tin cùng đúng 4.500 hay 4.501 upvote. RIGHTLY chỉ hiện số thật (`AGENTS.md` §7, không bịa số).
- **Tường đăng ký giữa bài** và nhãn PRO trong cửa sổ đo 11–25/12: cản người đọc mới, làm nhiễu phép đo; xem lại sau 25/12 cùng định giá (D5).
- **Quảng cáo trong số** trước khi có người đọc.
- **Chuyển hẳn sang loại nội dung paper/repo/model:** ngách RIGHTLY là tín hiệu mua bán AI ở thị trường địa phương, không phải tin nghiên cứu toàn cầu (họ đã phủ kín).

## 6. Đề xuất cho planning

Theo luật `planning/README.md` (EPIC là kết quả sản phẩm):

| Đưa vào | Story đề xuất | Lý do thời điểm |
|---|---|---|
| E1 | **Số có tiêu đề luận điểm + mở 3 câu + mục lục có phút đọc** (Publisher viết, kiểm sự thật như `intro_vi`) | Người đọc thấy ngay từ số đầu 11/12; ảnh hưởng đúng thứ đang đo |
| E2 | **Trang "Cách RIGHTLY viết tin"** + ghi chú đính chính có ngày trên trang tin | Lưới an toàn của quyết định đăng ngay; tăng tin cậy với chuyên gia |
| E2 hay E1 | **Trang tin: Takeaways có kiểm + danh sách mọi nguồn** | Đúng lời hứa "mỗi ý có nguồn"; trước 15/12 |
| E3 | **Trang công ty** `/e/<id>` (About có chứng, tin theo tháng, chủ đề, Theo dõi) — kéo từ E5-S3 lên | Đích của nút Theo dõi đã có |
| Mới, sau 25/12 | **EPIC "RIGHTLY cho agent"**: `.md` mỗi trang, `llms.txt`, rồi MCP (`list_for_you`, `search`) | Agentic first; rẻ ở bước `.md` |
