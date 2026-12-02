# Sản phẩm mới, mã nguồn mở và điều đang được bàn

**Phiên bản:** 0.1 · **Ngày:** 02/12/2026 · **Trạng thái:** CPO duyệt hướng ngày 02/12/2026; Hacker News, GitHub, Product Hunt đã dựng vào prototype.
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
| **Đang lên** (đà tăng) | "+1.200 sao trong 7 ngày" | **Hai lần chụp** cách nhau. Chưa làm (§6) |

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
| unikorn.vn | Chưa | Cần kiểm RSS, robots.txt, điều khoản | Lấp kiểu `funding` đang chờ nguồn |
| Product Hunt | **Đã chạy thử 02/12/2026** | `scripts/ph-fetch.mjs`, feed Atom công khai theo danh mục (`/feed?category=…`), không token; robots.txt không chặn `/feed` | **Không có số bình chọn** trong feed. Danh mục sai tên trả feed chung không báo lỗi: script kiểm `<id>` của feed và bỏ danh mục đó (ai-software bị bỏ ở lần chạy). Muốn có số bình chọn: API GraphQL (token nhà phát triển, mặc định cấm dùng thương mại, phải xin phép hello@producthunt.com) hoặc actor Apify đọc trang (Xám, có phí) |

Đà tăng (dòng cuối §2) cần chạy lặp. Chạy theo lịch phải có người duyệt pháp lý (điều #3, [`06`](06-quan-tri-va-nguon-du-lieu.md) §3). Trước mắt: bấm tay hai lần cách nhau vài ngày, so hai lần chụp.

## 7. Thêm một loại tin khác sau này

1. Bản khai `config/sources/<nguồn>.json`: nguồn, pháp lý, ánh xạ bản ghi → sự kiện, mẫu thẻ.
2. Script `scripts/<nguồn>-fetch.mjs` (có `--dry`) và tên nguồn trong `SOURCES` (`scripts/lib/pipeline.mjs`).
3. Kiểu sự kiện mới (nếu cần) trong `config/event_types.json`; làn trong `config/feed.json`; luật liên quan trong `config/packs.json`.
4. `node scripts/records.mjs <nguồn>` → chọn trong `config/selection/<nguồn>.json` → `feed-build` → `semantic.mjs` → `feed-check`.

Không sửa code giao diện: thẻ, câu chuyện, chủ đề, Đọc tiếp, Sơ đồ dữ liệu ở quản trị tự chạy theo. Chỗ còn phải sửa tay: nhãn nguồn trong Hỏi RIGHTLY (`SRC_LABEL`, `srcType`). Ví dụ Product Hunt thêm vào trong cùng ngày: một script đọc feed, một bản khai, một bản chọn, hai dòng nhãn; không sửa kiểu sự kiện vì dùng lại `launch`.

## 8. Lần chạy đầu (02/12/2026)

- **Hacker News:** lấy 92, trùng 30, giữ 62 (32 Show/Launch HN, 30 bài); chọn 7 (bỏ GoModel: bài Show HN ngày 1/12 là bài cập nhật, sản phẩm ra mắt từ tháng 4).
- **GitHub:** lấy 48, trùng 9, giữ 39; 1 repo cách ly vì tạo quá 30 ngày; chọn 5, thành 4 thẻ vì Yogurt gom với thẻ HN.
- **Product Hunt:** 5 danh mục hợp lệ (sales, crm, marketing-automation, email-marketing, artificial-intelligence); lấy 250, trùng 10, loại 173 (quá 30 ngày hoặc thiếu link/tên; lần chạy này chưa tách hai lý do), giữ 67; chọn 9.
- Hôm nay từ 44 lên 64 tin (20 tin nhập tay, còn lại từ nguồn). Ba nguồn mới chụp ngày 2/12, các nguồn cũ ngày 1/12: dải ngày chụp trên app ghi cả hai mốc; tiêu đề repo ghi ngày đếm sao.
- Lớp ý nghĩa: 10 chủ đề, có "Các công cụ AI agent cho B2B" (8 tin Product Hunt và 1 tweet), "Các kho mã nguồn mở mới" (3 repo GitHub), "Ứng dụng và tranh cãi về AI agent" (3 bài HN); Đọc tiếp 61/64 tin.
- Lần chạy thử đầu với từ khoá lỏng ra phần lớn bài HN lạc đề ("CRM" ra cả game, đồng hồ); dữ liệu lần đó đã xoá, đã siết như §6.
- Bài được bàn mang nhãn theo bài ("AI agent trong kiểm toán"), không theo công ty được nhắc trong tiêu đề, để không gộp nhầm với tin khác của công ty đó.

## 9. Chưa làm

- Đà tăng qua hai lần chụp; làn "Đang được chú ý"; dịch có nhãn.
- unikorn.vn; số bình chọn Product Hunt (xin phép API hoặc actor).
- Tự chọn tin theo luật gói thay cho agent chọn tay (nút cổ chai khi thêm nhiều nguồn).
