#!/bin/bash
# Cập nhật bản demo trên linux-box từ HEAD của repo (chạy từ gốc repo).
# Khởi động lại web (vòng lặp + node); tunnel giữ nguyên nên địa chỉ không đổi.
# Dùng: deploy/demo/update.sh [--db <file .db mới>]
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d /tmp/rightly-deploy.XXXXXX)"
trap 'rm -rf "$WORK"' EXIT
git archive --format=tar.gz -o "$WORK/src.tgz" HEAD app config scripts prototype/rightly.html
SFTP=(sftp -q -o PubkeyAuthentication=no -P 26748 root@nl1.nodaroo.fun)
{
  echo "put $WORK/src.tgz /opt/rightly/upload/src.tgz"
  if [ "${1:-}" = "--db" ]; then echo "put $2 /opt/rightly/upload/rightly.db"; fi
  echo "put $HERE/run-web.sh /opt/rightly/run-web.sh"
  echo "put $HERE/run-tunnel.sh /opt/rightly/run-tunnel.sh"
  echo "put $HERE/run-worker.sh /opt/rightly/run-worker.sh"
} | SSH_ASKPASS="$HERE/askpass.sh" SSH_ASKPASS_REQUIRE=force DISPLAY=:0 "${SFTP[@]}" > /dev/null
DBSTEP=':'
# Thay DB khi web ĐÃ dừng: chép qua file tạm rồi mv (inode mới) và xoá -wal/-shm cũ.
# Chép đè khi tiến trình cũ còn mở file làm nó ghi WAL cũ vào DB mới → SQLITE_CORRUPT (05/12/2026).
if [ "${1:-}" = "--db" ]; then DBSTEP='rm -f /opt/rightly/db/rightly.db-wal /opt/rightly/db/rightly.db-shm && cp /opt/rightly/upload/rightly.db /opt/rightly/db/rightly.db.new && mv /opt/rightly/db/rightly.db.new /opt/rightly/db/rightly.db'; fi
cat > "$WORK/remote.sh" <<REMOTE
echo ===; set -e; cd /opt/rightly && chmod 700 run-web.sh run-tunnel.sh run-worker.sh && rm -rf src.new && mkdir src.new && bsdtar -xzf upload/src.tgz -C src.new && cd src.new/app && npm ci --no-audit --no-fund > /opt/rightly/logs/npm.log 2>&1 && npx next build > /opt/rightly/logs/build.log 2>&1 && cp -R .next/static .next/standalone/.next/ && cp -R public .next/standalone/ && cd /opt/rightly && rm -rf src.old && mv src src.old && mv src.new src && set +e; (pgrep -f 'run-web.sh|run-worker.sh' | xargs -r kill); (pgrep -f 'next-server|node server.js|src/worker/main.ts' | xargs -r kill); sleep 5; set -e; $DBSTEP; set +e; (nohup setsid ./run-web.sh > /dev/null 2>&1 < /dev/null &); (nohup setsid ./run-worker.sh > /dev/null 2>&1 < /dev/null &); sleep 8; pgrep -f run-tunnel.sh > /dev/null || (nohup setsid ./run-tunnel.sh > /dev/null 2>&1 < /dev/null &); sleep 4; echo "web: \$(curl -s -o /dev/null -w %{http_code} http://127.0.0.1:3000/api/health)"; echo "worker: \$(pgrep -fc src/worker/main.ts) tiến trình"; tail -3 logs/worker.log; grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' logs/tunnel.log | tail -1; echo ===
REMOTE
T=900 expect "$HERE/remote.exp" "$WORK/remote.sh" | sed -n '/===/,/===/p'
