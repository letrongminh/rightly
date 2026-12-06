# Bản demo có mật khẩu trên `linux-box` (05/12/2026)

Máy `linux-box` (cấu hình SSH ở `linux-box.ssh-config`, không commit) là **container** Ubuntu 24.04: 2 CPU, 6,3 GB RAM, không systemd, không quyền root thật (GNU tar hỏng, dùng `bsdtar`), từ ngoài chỉ vào được cổng SSH 26748 và chỉ bằng mật khẩu (`~/.config/rightly/linux-box.env`, chmod 600). SSH ở đó cần PTY: chạy lệnh qua `expect`, chép file qua `sftp`.

Đang chạy:
- `/opt/rightly/run-web.sh`: Next standalone ở `127.0.0.1:3000`, `RIGHTLY_DEMO_PUBLIC=1` và khoá `RIGHTLY_DEMO_PASSWORD` (Basic Auth, tên `rightly`, mật khẩu ở `~/.config/rightly/demo.env` máy CPO và `/opt/rightly/demo.env`).
- `/opt/rightly/run-tunnel.sh`: Cloudflare quick tunnel; địa chỉ `https://*.trycloudflare.com` nằm trong `/opt/rightly/logs/tunnel.log` và **đổi mỗi lần tunnel khởi động lại**.
- DB: `/opt/rightly/db/rightly.db`, dựng bằng `app/scripts/seed-demo.mjs` từ `data/` trên máy CPO rồi chép lên.

Cập nhật bản mới (từ gốc repo, sau khi commit): `deploy/demo/update.sh` (thêm `--db <file>` để thay DB). Script đóng gói `HEAD`, chép lên, build trong `src.new`, đổi thư mục rồi giết `node server.js` để vòng lặp chạy bản mới; in mã `/api/health` và địa chỉ tunnel. `deploy/demo/remote.exp <file-lệnh>` chạy lệnh bất kỳ trên máy.

Tài khoản: `/dang-nhap` có nút "Vào bằng tài khoản demo" (chỉ khi có `RIGHTLY_DEMO_PASSWORD`); tên hiển thị đặt bằng `RIGHTLY_DEMO_READER_NAME` (mặc định "CPO RIGHTLY"). Phiên 30 ngày, cookie HttpOnly; phản hồi Đáng đọc / Không hợp ghi vào `card_feedback`. Google OAuth là B2b.

- `/opt/rightly/run-worker.sh`: worker (vòng lặp, log `/opt/rightly/logs/worker.log`). Mỗi tick: đồng bộ bản khai, đặt lịch (nguồn chưa duyệt pháp lý bị cổng chặn nên không lấy dữ liệu, không cần token Apify), chốt số 07:45, câu mở số (vai Publisher, khoá FPT ở `/root/.config/rightly/fpt.env` chmod 600), xoá dữ liệu người đọc quá hạn. Log `missing_token` của settle-cost mỗi giờ là bình thường khi chưa có token Apify.

Container khởi động lại thì các vòng lặp mất: chạy lại `nohup setsid /opt/rightly/run-web.sh &`, `run-worker.sh` và `run-tunnel.sh` (tunnel mới có địa chỉ mới). Worker chết bất thường giữ khoá tối đa 2 phút rồi tự nhả. Lịch lấy dữ liệu 06:00 vẫn tắt cho tới khi CPO duyệt pháp lý từng nguồn (AGENTS §6).
