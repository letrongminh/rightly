# Sản phẩm mới, mã nguồn mở và điều đang được bàn

**Phiên bản:** 0.2 · **Ngày:** 02/12/2026 · **Trạng thái:** CPO duyệt hướng ngày 02/12/2026; Hacker News, GitHub, Product Hunt (có số bình chọn qua Apify, CPO duyệt), Unikorn đã dựng vào prototype.
**Liên quan:** [`07-feed-va-goi-su-dung.md`](07-feed-va-goi-su-dung.md) (feed, làn, lớp ý nghĩa §9a) · [`06-quan-tri-va-nguon-du-lieu.md`](06-quan-tri-va-nguon-du-lieu.md) (bản khai nguồn, 10 điều không thể thương lượng) · [`../kien-truc/04-du-lieu-da-nguon.md`](../kien-truc/04-du-lieu-da-nguon.md) (bản ghi → sự kiện → câu chuyện).

## 1. Vì sao

Hôm nay đã có tín hiệu thị trường Việt: tuyển dụng, mời thầu, quảng cáo, gọi vốn. Còn thiếu một mảng: **sản phẩm nào vừa ra, mã nguồn mở nào đang được gắn sao, cộng đồng công nghệ đang bàn gì**. Product Hunt, GitHub, Hacker News, unikorn.vn là nơi các tin này xuất hiện trước.

Không mở tab "Trending" riêng (CPO giữ 4 tab, [`08-thiet-ke-ba-tab.md`](08-thiet-ke-ba-tab.md) §6). Tin mới đi vào Hôm nay như mọi tin khác.

## 2. Hai loại tin, hai mức kiểm chứng

| Loại | Ví dụ tiêu đề (mẫu) | Khẳng định được từ |
|---|---|---|
| **Ra mắt**, một lần | "Ra mắt Yogurt trên Hacker News (308 điểm, 119 bình luận): …" | Một lần chụp |
| **Mã nguồn mở mới** | "Repo mã nguồn mở mới matheusmongarde/garimpo: 368 sao sau 7 ngày" | Một lần chụp: ngày tạo repo và số sao lúc chụp |
| **Đang được bàn** | "Được bàn trên Hacker News (1036 điểm, 417 bình luận): “…”" | Một lần chụp |
| **Đang lên** (đà tăng) | "…, tăng 132 sao trong 7 ngày" (repo GitHub) | **Hai lần chụp** cách nhau ≥ 1 ngày. Script đã so được (§6); chưa có hai lần chụp đủ cách nên chưa thẻ nào ghi "tăng" |

"Trending" là một khẳng định: luôn kèm số và khoảng thời gian. Một lần chụp không được viết "đang tăng".

## 3. Lọc theo gói: hai trục

Top toàn cầu phần lớn là nhiễu với khách của gói `tu-van-ai` (công ty tư vấn AI/automation, đội bán SaaS B2B Việt Nam). Truy vấn và luật "Liên quan tới bạn" theo hai trục:

| Trục | Truy vấn | Ngưỡng | Luật trong `config/packs.json` |
|---|---|---|---|
| Công cụ bán hàng, tìm khách (đối thủ, thay thế) | HN: "sales", "CRM", "lead generation", "outbound"…; GitHub topic `sales`, `crm`, `lead-generation`…; Product Hunt danh mục sales, crm, marketing-automation, email-marketing | Thấp (Show HN ≥ 5 điểm, bài ≥ 30; repo ≥ 20 sao) | `rival-launch`, `market-launch` |
| Công cụ AI agent đang được chú ý (thứ khách tư vấn AI sẽ được hỏi tới) | HN: "agent", "agents", "MCP"; GitHub topic `ai-agents`, `mcp`, `agentic-ai`; Product Hunt danh mục artificial-intelligence | Cao (Show HN ≥ 50, bài ≥ 150; repo ≥ 1.000 sao). Product Hunt không có số bình chọn nên không có ngưỡng | `ai-tooling`, `ai-adoption` |

Ngưỡng và từ khoá là mặc định cấu hình được (trong script lấy dữ liệu, hiện ở bản khai quản trị), không phải điều không thể thương lượng.

Bước chọn vẫn do agent làm (`config/selection/<nguồn>.json`): chọn mã bản ghi, nhãn thực thể, thẻ nhóm khách; không viết văn cho thẻ.

## 4. Thể hiện trên app

- **Làn có sẵn:** ra mắt và repo mới vào **Sản phẩm mới**; bài được bàn vào **Sự kiện thị trường**. Chưa mở làn "Đang được chú ý": làn mới đụng nhiều chỗ của prototype (chip, trang làn, Hỏi RIGHTLY coi làn Sản phẩm mới là "đối thủ"), mở khi số tin đủ nhiều.
- **Số liệu nằm trong tiêu đề** (điểm, bình luận, sao, số ngày từ lúc tạo), chép từ nguồn.
- **Một sản phẩm, nhiều nguồn, một câu chuyện:** cùng nhãn thực thể ở các nguồn thì gom một thẻ (vd Yogurt: Show HN + repo GitHub).
- **Lớp ý nghĩa** ([`07`](07-feed-va-goi-su-dung.md) §9a) gom chủ đề và gợi ý Đọc tiếp trên cả tin mới.
- **Việt Nam:** tin từ HN, GitHub ghi "Có thể hợp với thị trường Việt Nam" kèm lý do (cộng đồng quốc tế), không ghi "Hợp".
- Câu chữ của nguồn giữ tiếng Anh nguyên văn. Dịch có nhãn "Bản dịch" là việc sau.

## 5. Kiểu sự kiện

| Kiểu | Trạng thái | Trường | Độ mạnh |
|---|---|---|---|
| `launch` | đang dùng (trước: chờ nguồn) | product, feature, platform, points, comments | ≥ 100 điểm: 3 · ≥ 20: 2 · còn lại 1 |
| `repo_launch` | mới | repo, stars, age_days, language, topics | ≥ 1.000 sao: 3 · ≥ 200: 2 · còn lại 1 |
| `attention` | mới | headline, platform, points, comments | ≥ 300 điểm: 3 · ≥ 100: 2 · còn lại 1 |

Không kiểu nào tạo Cơ hội. Kiểu nằm trong `config/event_types.json`; làn trong `config/feed.json`.

## 6. Nguồn

| Nguồn | Trạng thái | Cách lấy | Ghi chú |
|---|---|---|---|
| Hacker News | **Đã chạy thử 02/12/2026** | `scripts/hn-fetch.mjs`, API tìm kiếm công khai (Algolia), không key | Chỉ tìm trong tiêu đề và nội dung, khớp nguyên cụm: mặc định Algolia khớp lỏng |
| GitHub | **Đã chạy thử 02/12/2026** | `scripts/github-fetch.mjs`, REST API công khai, không token | Không có API cho trang Trending |
| Unikorn (unikorn.vn) | **Đã chạy thử 02/12/2026** | `scripts/unikorn-fetch.mjs`, đọc trang công khai (bảng xếp hạng tháng, 10 danh mục B2B/AI), nghỉ 3 giây giữa hai trang; dữ liệu trong payload của trang | Trang ra mắt **sản phẩm Việt** kiểu Product Hunt, không phải tin gọi vốn (kiểu `funding` vẫn chờ nguồn). Không RSS. API/MCP cần tài khoản: không dùng. robots.txt cho phép; điều khoản cấm sao chép hàng loạt vượt API/MCP và yêu cầu ghi nguồn, link về trang gốc: đọc 11 trang mỗi lần, link thẻ là trang sản phẩm Unikorn, không giữ tên/ảnh người làm sản phẩm. Xám |
| Product Hunt | **Đã chạy thử 02/12/2026** | `scripts/ph-fetch.mjs`, feed Atom công khai theo danh mục (`/feed?category=…`), không token; robots.txt không chặn `/feed` | Feed không có số bình chọn. CPO chọn actor Apify (02/12/2026, trần $0,5 mỗi lần thử): `--votes` gọi `maximedupre/product-hunt-scraper` build 12.1.1 (quyền hạn chế, không trường đăng nhập, $0,0034 mỗi sản phẩm) cho đúng các link feed đã giữ, rồi xoá dataset. **Ngày trên feed là ngày đăng bài**, thường trước ngày ra mắt vài ngày: ngày ra mắt lấy của actor; "cùng một lần ra mắt" khi: lần ra mắt rơi vào [ngày đăng − 1, ngày đăng + 30], đã diễn ra trước lúc chạy, và là lần ra mắt mới nhất của sản phẩm (actor trả số của lần mới nhất); không đạt thì bỏ khỏi lần chạy, không giữ ngày đăng bài với nhãn "Ra mắt". Tiêu đề ghi "hạng N ngày ra mắt; M bình chọn đến <ngày chụp>" vì hạng là của ngày ra mắt còn số bình chọn là lúc chụp. Danh mục sai tên trả feed chung không báo lỗi: script kiểm `<id>` của feed. API GraphQL (cấm dùng thương mại nếu chưa xin phép) không dùng. Xám |

Đà tăng (dòng cuối §2) cần chạy lặp. Chạy theo lịch phải có người duyệt pháp lý (điều #3, [`06`](06-quan-tri-va-nguon-du-lieu.md) §3). Trước mắt: bấm tay `github-fetch.mjs` hai lần cách nhau ≥ 1 ngày; lần sau tự so với `data/github/latest.txt` (hàm `trendFrom`, đã thử bằng dữ liệu giả: 7 ngày → "+132 sao"; dưới 1 ngày → không tính) và ghi `trend` trong nhật ký chạy.

HN và GitHub phân trang tới 3 trang mỗi truy vấn; vẫn thiếu thì nhật ký ghi `truncated`.

## 7. Thêm một loại tin khác sau này

1. Bản khai `config/sources/<nguồn>.json`: nguồn, pháp lý, ánh xạ bản ghi → sự kiện, mẫu thẻ.
2. Script `scripts/<nguồn>-fetch.mjs` (có `--dry`) và tên nguồn trong `SOURCES` (`scripts/lib/pipeline.mjs`).
3. Kiểu sự kiện mới (nếu cần) trong `config/event_types.json`; làn trong `config/feed.json`; luật liên quan trong `config/packs.json`.
4. `node scripts/records.mjs <nguồn>` → chọn trong `config/selection/<nguồn>.json` → `feed-build` → `semantic.mjs` → `feed-check`.

Không sửa code giao diện: thẻ, câu chuyện, chủ đề, Đọc tiếp, Sơ đồ dữ liệu ở quản trị tự chạy theo. Chỗ còn phải sửa tay: nhãn nguồn trong Hỏi RIGHTLY (`SRC_LABEL`, `srcType`). Ví dụ Product Hunt thêm vào trong cùng ngày: một script đọc feed, một bản khai, một bản chọn, hai dòng nhãn; không sửa kiểu sự kiện vì dùng lại `launch`.

## 8. Lần chạy đầu (02/12/2026)

- **Hacker News:** lấy 92, trùng 30, giữ 62 (32 Show/Launch HN, 30 bài); chọn 7 (bỏ GoModel: bài Show HN ngày 1/12 là bài cập nhật, sản phẩm ra mắt từ tháng 4).
- **GitHub:** lấy 48, trùng 9, giữ 39; 1 repo cách ly vì tạo quá 30 ngày; chọn 5, thành 4 thẻ vì Yogurt gom với thẻ HN.
- **Product Hunt:** 5 danh mục (sales, crm, marketing-automation, email-marketing, artificial-intelligence); lấy 250, trùng 10, loại 173 (đều quá 30 ngày), giữ 67; số bình chọn gắn được 67/67, actor $0,2278 (lần chạy trước bị hết giờ sau 48/67, $0,1632; thử 2 link $0,0068: tổng $0,398); chọn 9 (Valley 113 bình chọn hạng 11 ngày 24/11; Orthogonal 110, hạng 7…).
- **Unikorn:** 11 trang, lấy 196, trùng 41, loại 109 (quá 30 ngày), giữ 46; chọn 10 (Heilo, DeskQuant, Ads Spy Tool, TrolyPage, Sellora, Swich, Firetell, Broker CRM, Kit Việt, APIZ).
- Hôm nay: 44 tin trước khi có tài liệu này, 74 tin sau bốn nguồn mới (20 tin nhập tay, còn lại từ nguồn). Bốn nguồn mới chụp ngày 2/12, các nguồn cũ ngày 1/12: dải ngày chụp trên app ghi cả hai mốc; tiêu đề repo ghi ngày đếm sao.
- Lớp ý nghĩa: 11 chủ đề, có "Công cụ AI Agent hỗ trợ vận hành B2B" (7 tin Product Hunt, 1 tweet, 1 repo), "Các giải pháp AI hỗ trợ vận hành doanh nghiệp" (8 sản phẩm Unikorn), "Công cụ AI hỗ trợ bán hàng và CSKH" (2 Product Hunt + 1 Unikorn: chủ đề chéo nguồn), "Ứng dụng và tranh cãi về AI agent" (3 bài HN); Đọc tiếp 70/74 tin.
- Lần chạy thử đầu với từ khoá lỏng ra phần lớn bài HN lạc đề ("CRM" ra cả game, đồng hồ); dữ liệu lần đó đã xoá, đã siết như §6.
- Bài được bàn mang nhãn theo bài ("AI agent trong kiểm toán"), không theo công ty được nhắc trong tiêu đề, để không gộp nhầm với tin khác của công ty đó.

## 9. Chưa làm

- Thẻ đầu tiên ghi "tăng N sao": cần lần chụp GitHub thứ hai cách ≥ 1 ngày. Đà tăng cho HN, Product Hunt, Unikorn chưa làm.
- Làn "Đang được chú ý"; dịch có nhãn "Bản dịch" cho câu chữ tiếng Anh.
- Tin gọi vốn Việt (kiểu `funding`): Unikorn không có, cần nguồn khác.
- Tự chọn tin theo luật gói thay cho agent chọn tay (nút cổ chai khi thêm nhiều nguồn).
