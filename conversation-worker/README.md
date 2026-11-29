# Demand Ledger – worker lớp hội thoại (v0.4)

Worker Node chạy theo lịch. Mỗi lần chạy, nó đi qua 6 bước:

1. **Tìm điểm vào** ở cả bài đăng lẫn bình luận.
2. **Lọc nhanh** các luồng bằng LLM.
3. **Bung toàn bộ cây hội thoại** cho khoảng 20% luồng tốt nhất.
4. **Quét lại** các luồng đã bung sau 6, 24 và 72 giờ, chỉ lấy bình luận mới.
5. **Chấm từng bình luận kèm ngữ cảnh**: bài gốc và chuỗi bình luận cha.
6. **Xếp hàng đợi "nói chuyện với ai"** theo cơ hội vào cuộc trò chuyện.

Kết quả mở được trong Demand Ledger v3 (file HTML).

Yêu cầu: Node 18.17 trở lên. Không cần cài thư viện, không cần `npm install`.

## Chạy nhanh

```bash
cp config.example.json config.json      # sửa sản phẩm, khách mục tiêu, đối thủ, truy vấn
export FPT_API_KEY=...                  # LLM: FPT AI, model DeepSeek-V4.1-Flash
node src/cli.js run                     # chạy một lần (HN bật sẵn, miễn phí)
node src/cli.js watch --every 60        # chạy lặp mỗi 60 phút
node src/cli.js merge-v3 --into du-an_ledger_v1.json   # gộp vào file dự án để mở trong v3
npm test                                # kiểm thử với API giả lập, không cần mạng
```

Kết quả nằm trong thư mục `out/`:

- `<project>.queue.csv` và `.queue.json`: hàng đợi người nên trả lời.
- `<project>.v3conv.json`: lớp hội thoại theo định dạng v3.

Trạng thái lưu trong `data/<project>.state.json`, dùng để nhớ luồng đã bung, lịch quét lại, kết quả đã ghi và danh sách người đã xoá.

## Bật từng nền tảng

| Nền tảng | Biến môi trường | Ghi chú |
| --- | --- | --- |
| HN | không cần | Bật sẵn. Tìm cả trong bình luận, nên bắt được nhu cầu nằm sâu trong luồng có tiêu đề không liên quan |
| YouTube | `YT_API_KEY` | Hạn mức 10.000 đơn vị/ngày. Mỗi lần tìm tốn 100 đơn vị, mỗi trang bình luận tốn 1. Bình luận của chủ kênh tự bị coi là vendor |
| Reddit | `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` | Dùng app OAuth và đặt `userAgent` đúng chuẩn. **Dùng cho mục đích thương mại cần đúng điều khoản Data API và gói trả phí của Reddit.** Bung cả nhánh ẩn ("load more comments") và nhánh "continue this thread". Đọc luật subreddit để cảnh báo |
| X | `X_BEARER_TOKEN` | API search/recent, chỉ lấy được 7 ngày gần nhất. Bung cả conversation và quote post. Chi phí tính theo lượt đọc, nên chỉ bung luồng đã qua lọc. Kiểm tra gói API hiện hành trước khi bật |
| LinkedIn, Facebook, Threads, TikTok | không | Không cào ở backend. Dùng chức năng dán luồng trong v3, hoặc extension theo đặc tả |

## Tín hiệu do code tính (không cần LLM)

- **Câu hỏi chưa ai trả lời**: bình luận đang hỏi mà chưa có câu trả lời thật từ người khác. Được ưu tiên ×1,3.
- **Cụm "me too"**: những câu như "same here", "+1", "mình cũng vậy" bên dưới một bình luận. Mỗi câu tăng 10% điểm cho bình luận gốc, và người viết câu đó cũng được đưa vào hàng đợi.
- **Độ nóng theo nhánh**: tính theo lần trả lời mới nhất trong nhánh, không theo tuổi bài đăng.
  - ≤2 ngày: Nóng
  - ≤7 ngày: Ấm
  - ≤30 ngày: Nguội dần
  - ≤90 ngày: Cũ
- **Người bán đội lốt người hỏi**: code dùng biểu thức để gợi ý ứng viên (các cụm như "I'm building…", "our platform…"), rồi LLM quyết định:
  - `competitor` (bán thứ tương tự): loại khỏi hàng đợi.
  - Founder làm sản phẩm khác nhưng gặp đúng vấn đề: vẫn là `buyer`.
- **Luật cộng đồng**: subreddit cấm tự quảng cáo bị gắn `rules_risk=high`. Hành động gợi ý chuyển thành "Chỉ trả lời giúp, không nhắc sản phẩm".

Công thức điểm của mỗi bình luận:

```
score = intent × (1 + authority/3) × độ nóng nhánh × (1,3 nếu chưa ai trả lời) × (1 + 0,1 × số me-too) × (0,85 nếu luật cộng đồng chặt) × hệ số kiểu người
```

Điểm bằng 0 nếu bình luận là của bot, spam, vendor, đối thủ, chủ kênh, hoặc không liên quan. **Hệ số kiểu người** học từ kết quả bạn ghi lại, khi đã có từ 3 kết quả trở lên.

## Ghi kết quả, chống lặp khuôn, theo dõi câu trả lời

```bash
node src/cli.js outcome <person_key> answered     # replied_thread | dm | answered | meeting | deal | wrong
node src/cli.js track-reply abc123 --text "..."   # id bình luận Reddit bạn đã đăng
node src/cli.js survival                          # sau 24h: còn sống hay bị mod xoá
node src/cli.js check-reply "câu định gửi"        # cảnh báo nếu giống câu đã gửi
node src/cli.js forget reddit:username            # xoá mọi dữ liệu của một người
```

`check-reply` cảnh báo trong hai trường hợp:

- câu định gửi giống hơn 45% một câu đã gửi;
- 6 trong 10 câu gần nhất đều kết thúc bằng câu hỏi.

## Nguyên tắc

- Chỉ dữ liệu công khai, qua API chính thức.
- Chỉ lưu tài khoản công khai kèm link tới bình luận gốc, và vai trò, tổ chức người đó tự nêu.
- Không tìm email hay số điện thoại, không gửi tin tự động.
- Mặc định trả lời công khai trước. Chỉ nhắn riêng khi người đó đã phản hồi.

## Cấu trúc mã

```
src/cli.js            lệnh
src/pipeline.js       điều phối một lần chạy
src/platforms/*.js    hn, youtube, reddit, x: seeds() / expand() / refresh()
src/classify.js       lọc luồng gốc + chấm bình luận (prompt)
src/signals.js        tín hiệu bằng code, độ nóng, độ giống
src/rank.js           điểm, gom người, hàng đợi
src/export.js         CSV/JSON, định dạng v3, gộp file dự án
test/                 kiểm thử với API giả lập
```

Muốn thêm một nền tảng mới, viết một module có 4 hàm `enabled`, `seeds`, `expand`, `refresh`, rồi đăng ký trong `PLATFORMS` (file `pipeline.js`).
