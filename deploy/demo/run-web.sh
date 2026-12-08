#!/bin/bash
# Web RIGHTLY (demo có mật khẩu). Không có systemd trong container: vòng lặp tự khởi động lại.
set -a; . /opt/rightly/demo.env; set +a
export RIGHTLY_DEMO_READER_NAME="${RIGHTLY_DEMO_READER_NAME:-CPO RIGHTLY}" RIGHTLY_DB=/opt/rightly/db/rightly.db RIGHTLY_PROTOTYPE_FILE=/opt/rightly/src/prototype/rightly.html RIGHTLY_WORKER_CONFIG=/opt/rightly/src/config/worker.json RIGHTLY_DEMO_PUBLIC=1 PORT=3000 HOSTNAME=127.0.0.1 NODE_ENV=production
# cd trong vòng lặp: update.sh thay thư mục src rồi giết node, lần chạy sau vào bản mới.
while true; do cd /opt/rightly/src/app/.next/standalone && node server.js >> /opt/rightly/logs/web.log 2>&1; echo "$(date -Is) web thoát, khởi động lại sau 3s" >> /opt/rightly/logs/web.log; sleep 3; done
