# Bản demo có mật khẩu trên `linux-box` (05/12/2026)

Máy `linux-box` (cấu hình SSH ở `linux-box.ssh-config`, không commit) là **container** Ubuntu 24.04: 2 CPU, 6,3 GB RAM, không systemd, không quyền root thật (GNU tar hỏng, dùng `bsdtar`), từ ngoài chỉ vào được cổng SSH 26748 và chỉ bằng mật khẩu (`~/.config/rightly/linux-box.env`, chmod 600). SSH ở đó cần PTY: chạy lệnh qua `expect`, chép file qua `sftp`.

Đang chạy:
- `/opt/rightly/run-web.sh`: Next standalone ở `127.0.0.1:3000`, `RIGHTLY_DEMO_PUBLIC=1` và khoá `RIGHTLY_DEMO_PASSWORD` (Basic Auth, tên `rightly`, mật khẩu ở `~/.config/rightly/demo.env` máy CPO và `/opt/rightly/demo.env`).
- `/opt/rightly/run-tunnel.sh`: Cloudflare quick tunnel; địa chỉ `https://*.trycloudflare.com` nằm trong `/opt/rightly/logs/tunnel.log` và **đổi mỗi lần tunnel khởi động lại**.
- DB: `/opt/rightly/db/rightly.db`, dựng bằng `app/scripts/seed-demo.mjs` từ `data/` trên máy CPO rồi chép lên.

Cập nhật bản mới: `git archive HEAD app config scripts` → `sftp` lên `/opt/rightly/upload/src.tgz` → `bsdtar -xzf` vào `/opt/rightly/src` → `npm ci && npx next build` trong `src/app` → chép `.next/static` và `public` vào `.next/standalone` → giết tiến trình `node server.js` (vòng lặp tự chạy lại).

Container khởi động lại thì hai vòng lặp mất: chạy lại `nohup setsid /opt/rightly/run-web.sh &` và `run-tunnel.sh`. Chưa có worker, chưa bật lịch 06:00 (cần duyệt pháp lý từng nguồn, AGENTS §6).
