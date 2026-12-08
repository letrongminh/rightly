# Hướng dẫn chạy RIGHTLY trên máy (localhost)

Từ 08/12/2026 RIGHTLY chạy trên máy CPO; bản demo trên linux-box đã huỷ. Mọi lệnh dưới đây chạy từ thư mục gốc repo `LeadGenTools`. Script nằm ở [`deploy/local/run.sh`](deploy/local/run.sh).

## 1. Mở app

1. Mở **http://127.0.0.1:3000**.
2. Trình duyệt hỏi đăng nhập: tên `rightly`, mật khẩu là giá trị `RIGHTLY_DEMO_PASSWORD` trong `~/.config/rightly/demo.env`.
3. Vào trang quản trị: mở `/login`, bấm **"Vào bằng tài khoản demo"** (tài khoản này có quyền CPO), rồi mở http://127.0.0.1:3000/admin. Chưa đăng nhập thì `/admin` trả 404, như thể trang không tồn tại.

## 2. Lệnh

| Lệnh | Dùng khi |
|---|---|
| `deploy/local/run.sh dev` | **Xem thay đổi ngay.** App tự nạp lại mỗi khi code trên `main` đổi, ví dụ sau khi Claude merge một việc. Chỉ cần tải lại trang |
| `deploy/local/run.sh stop` | Dừng app (và worker nếu đang chạy) |
| `deploy/local/run.sh status` | Xem app và worker còn chạy không |
| `deploy/local/run.sh build` rồi `deploy/local/run.sh web` | Chạy bản build: nhanh hơn, giống lúc mở thật. **Không** tự cập nhật, đổi code thì `stop`, `build`, `web` lại |
| `deploy/local/run.sh worker` | Chạy worker (chốt số lúc 07:45, viết chữ bằng LLM, dọn dữ liệu quá hạn). Cần khoá FPT ở `~/.config/rightly/fpt.env`. Nguồn chưa duyệt pháp lý bị chặn, nên worker không lấy dữ liệu và không tốn tiền Apify |
| `deploy/local/run.sh rebuild` | Dựng lại DB bằng chữ LLM thật: nhập `data/` rồi chạy `pipeline --replay --close-issue`. Cần khoá FPT; tốn token. Chỉ thay DB cũ khi có ít nhất một thẻ đăng được; bản cũ giữ ở `data/local/rightly.prev.db`, sau đó chạy lại `dev` (hoặc `web`) |

Chỉ chạy một trong hai chế độ `dev` hoặc `web` mỗi lúc, vì cả hai cùng dùng cổng 3000.

Log nằm ở `data/local/logs/` (`dev.log`, `web.log`, `worker.log`).

## 3. Dữ liệu

- DB: `data/local/rightly.db` (thư mục `data/` không đưa lên git).
- Bản hiện tại dựng từ dữ liệu thật trong `data/`: 10 nguồn, 80 bản ghi, 58 tin, có số bản tin #1. Chữ được lắp từ mẫu và **chưa có Nhận định**. Chữ do LLM viết chỉ có khi chạy worker hoặc các lệnh viết của worker.
- Dựng lại DB từ đầu:

  ```bash
  deploy/local/run.sh stop
  RIGHTLY_DB=$PWD/data/local/rightly.db RIGHTLY_DATA_ROOT=$PWD node app/scripts/seed-demo.mjs --force
  deploy/local/run.sh dev
  ```

  Dựng lại thì mất mọi thứ đã ghi vào DB cũ: phản hồi Đáng đọc, Lưu, Theo dõi, đăng ký nhận tin, số đếm quay lại, và tin đã Gỡ.

## 4. Lệnh worker hay dùng

Chạy từ `app/`, trỏ vào DB ở máy:

```bash
cd app
export RIGHTLY_DB=$PWD/../data/local/rightly.db

node src/worker/main.ts --dry                     # xem nguồn nào bị chặn và vì sao (không chạy nguồn, không tốn tiền)
node src/worker/main.ts gate --start 2026-12-08   # số của cổng 25/12: người xem, quay lại, đăng ký, kết luận
node src/worker/main.ts approve <nguồn> --by CPO  # CPO duyệt pháp lý một nguồn (xem planning/phieu-duyet-nguon.md)
node src/worker/main.ts approve --group ai-news --by CPO --cadence "Hằng ngày"  # CPO duyệt cả nhóm AI News; bản khai phải có ô người (approver/reader/…, cadence "Hằng ngày"), lệnh in nguồn nào còn bị chặn
node src/worker/main.ts pipeline --replay --close-issue   # chọn → đăng → chốt số → viết bản tin trên dữ liệu đã nhập; thêm --source/--limit/--fake
node src/worker/main.ts card key-points --all --fake      # viết Ý chính cho thẻ đã đăng còn thiếu (bỏ --fake để gọi LLM thật); --card <id> để viết một thẻ
node src/worker/main.ts entity parents --dry            # xem sản phẩm nào sẽ gộp về công ty mẹ (luật tên, câu nguồn, hiểu biết LLM + kiểm web); --apply để ghi; worker tự chạy sau mỗi lượt chọn tin
node src/worker/main.ts entity parents --apply --recheck  # kiểm lại các lần gộp theo hiểu biết chưa kiểm được web; sai thì tự tách
node src/worker/main.ts entity split <sản_phẩm> --by CPO   # tách một sản phẩm khỏi công ty mẹ (cũng làm được trên /admin)
node src/worker/main.ts demand assign --dry        # xem lô tín hiệu nhu cầu (hỏi/mua/tuyển) sẽ hỏi LLM; bỏ --dry để gán thật, --fake để thử không gọi LLM
node src/worker/main.ts demand merge --dry         # xem cặp cụm nhu cầu trùng nghĩa LLM đề xuất; --apply để gộp thật, --fake để thử
node src/worker/main.ts demand split <mã_cụm> --by CPO   # tách một cụm nhu cầu đã bị gộp, trả tín hiệu về cụm gốc
node src/worker/main.ts company describe <công_ty> [--url <trang>]   # viết mô tả có nguồn cho trang Công ty
node src/worker/main.ts card remove <id> --reason "<lý do>" --by CPO   # Gỡ tin (cũng làm được trên /admin)
node src/worker/main.ts company describe <mã> --url <trang>   # viết mô tả có nguồn cho trang Công ty; --all cho công ty có ≥ 2 tin, --fake để thử không gọi LLM
```

## 5. Gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| `http://127.0.0.1:3000` không mở được | `deploy/local/run.sh status`; nếu không chạy thì `deploy/local/run.sh dev`. Xem `data/local/logs/dev.log` |
| Báo cổng 3000 đang bận | `deploy/local/run.sh stop`. Còn bận thì `lsof -nP -iTCP:3000 -sTCP:LISTEN` để xem tiến trình nào giữ cổng |
| `Chưa có data/local/rightly.db` | Dựng lại DB theo mục 3 |
| Trang trắng hoặc lỗi sau khi kéo code mới | `deploy/local/run.sh stop`, rồi `cd app && npm ci`, rồi `deploy/local/run.sh dev` |
