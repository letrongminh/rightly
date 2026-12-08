#!/bin/bash
# Chạy RIGHTLY trên máy CPO (localhost), thay bản demo trên linux-box đã huỷ (08/12/2026).
# Dùng (từ gốc repo):
#   deploy/local/run.sh build     # npm ci nếu thiếu, next build, chép static + public vào standalone
#   deploy/local/run.sh dev       # chế độ dev ở http://127.0.0.1:3000, tự nạp lại khi code đổi (để xem thay đổi ngay)
#   deploy/local/run.sh web       # bản build ở http://127.0.0.1:3000, chạy nền, log data/local/logs/web.log
#   deploy/local/run.sh worker    # worker vòng lặp, chạy nền, log data/local/logs/worker.log
#   deploy/local/run.sh rebuild   # dựng lại DB bằng LLM: import-data → pipeline --replay --close-issue, thay DB cũ khi có thẻ
#   deploy/local/run.sh stop      # dừng web và worker do script này mở
#   deploy/local/run.sh status    # web và worker còn chạy không, /api/health trả gì
# DB: data/local/rightly.db (gitignore). Dựng lại từ data/:
#   deploy/local/run.sh rebuild   (bản LLM, giữ DB cũ ở rightly.prev.db)
#   RIGHTLY_DB=$PWD/data/local/rightly.db RIGHTLY_DATA_ROOT=$PWD node app/scripts/seed-demo.mjs --force   (bản mẫu)
# Mật khẩu (Basic Auth, tên `rightly`) và nút "Vào bằng tài khoản demo" lấy từ ~/.config/rightly/demo.env.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/app"
LOCAL="$ROOT/data/local"
mkdir -p "$LOCAL/logs"
export RIGHTLY_DB="$LOCAL/rightly.db"
export RIGHTLY_WORKER_CONFIG="$ROOT/config/worker.json"
export RIGHTLY_PROTOTYPE_FILE="$ROOT/prototype/rightly.html"

load_env() {
  # Chỉ nạp biến, không in ra.
  if [ -f "$HOME/.config/rightly/$1" ]; then set -a; . "$HOME/.config/rightly/$1"; set +a; fi
}

case "${1:-}" in
  build)
    cd "$APP"
    [ -d node_modules ] || npm ci --no-audit --no-fund
    npx next build
    cp -R .next/static .next/standalone/.next/
    cp -R public .next/standalone/
    ;;
  web)
    [ -f "$APP/.next/standalone/server.js" ] || { echo "Chưa build: chạy deploy/local/run.sh build"; exit 1; }
    [ -f "$RIGHTLY_DB" ] || { echo "Chưa có $RIGHTLY_DB: xem dòng dựng DB ở đầu script"; exit 1; }
    load_env demo.env
    export RIGHTLY_DEMO_READER_NAME="${RIGHTLY_DEMO_READER_NAME:-CPO RIGHTLY}" RIGHTLY_DEMO_PUBLIC=1 PORT=3000 HOSTNAME=127.0.0.1 NODE_ENV=production
    cd "$APP/.next/standalone"
    nohup node server.js >> "$LOCAL/logs/web.log" 2>&1 < /dev/null &
    echo $! > "$LOCAL/web.pid"
    sleep 3
    echo "web: http://127.0.0.1:3000 ($(curl -s -o /dev/null -w %{http_code} -u "rightly:${RIGHTLY_DEMO_PASSWORD:-}" http://127.0.0.1:3000/api/health))"
    ;;
  dev)
    # Chế độ phát triển: tự nạp lại khi code trên main đổi (sau mỗi lần Claude merge).
    [ -f "$RIGHTLY_DB" ] || { echo "Chưa có $RIGHTLY_DB: xem dòng dựng DB ở đầu script"; exit 1; }
    load_env demo.env
    export RIGHTLY_DEMO_READER_NAME="${RIGHTLY_DEMO_READER_NAME:-CPO RIGHTLY}" RIGHTLY_DEMO_PUBLIC=1
    cd "$APP"
    [ -d node_modules ] || npm ci --no-audit --no-fund
    nohup npx next dev -H 127.0.0.1 -p 3000 >> "$LOCAL/logs/dev.log" 2>&1 < /dev/null &
    echo $! > "$LOCAL/web.pid"
    sleep 6
    echo "dev: http://127.0.0.1:3000 ($(curl -s -o /dev/null -w %{http_code} -u "rightly:${RIGHTLY_DEMO_PASSWORD:-}" http://127.0.0.1:3000/api/health)), tự nạp lại khi code đổi"
    ;;
  worker)
    load_env fpt.env
    load_env apify.env
    export RIGHTLY_WORKER_ID=worker-local NODE_ENV=production
    cd "$APP"
    nohup node src/worker/main.ts >> "$LOCAL/logs/worker.log" 2>&1 < /dev/null &
    echo $! > "$LOCAL/worker.pid"
    echo "worker: pid $(cat "$LOCAL/worker.pid"), log data/local/logs/worker.log"
    ;;
  rebuild)
    # Dựng lại DB bằng chữ LLM thật: nhập data/ vào DB tạm, chạy trọn đường ống ở
    # chế độ replay (tuổi tin tính theo lúc lần chạy nguồn kết thúc), rồi mới thay
    # DB đang dùng. Không có thẻ nào thì giữ DB cũ và báo lỗi.
    load_env fpt.env
    export RIGHTLY_WORKER_ID=worker-local NODE_ENV=production
    NEXT="$LOCAL/rightly.next.db"
    rm -f "$NEXT" "$NEXT-wal" "$NEXT-shm"
    cd "$APP"
    echo "1/3 nhập dữ liệu vào $NEXT"
    RIGHTLY_DB="$NEXT" node src/worker/main.ts import-data
    echo "2/3 chạy pipeline --replay --close-issue (LLM thật: tốn token FPT)"
    if ! RIGHTLY_DB="$NEXT" node src/worker/main.ts pipeline --replay --close-issue; then
      echo "Lỗi: pipeline thất bại; giữ nguyên $RIGHTLY_DB, DB mới ở $NEXT" >&2
      exit 1
    fi
    CARDS="$(RIGHTLY_DB="$NEXT" node --no-warnings -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(process.env.RIGHTLY_DB,{readOnly:true});console.log(db.prepare('SELECT count(*) AS n FROM card').get().n)")"
    if [ "${CARDS:-0}" -lt 1 ]; then
      echo "Lỗi: pipeline không đăng được thẻ nào; giữ nguyên $RIGHTLY_DB, DB mới ở $NEXT" >&2
      exit 1
    fi
    echo "3/3 đăng được $CARDS thẻ: dừng web rồi thay DB"
    "$ROOT/deploy/local/run.sh" stop
    rm -f "$RIGHTLY_DB-wal" "$RIGHTLY_DB-shm" "$NEXT-wal" "$NEXT-shm"
    if [ -f "$RIGHTLY_DB" ]; then mv "$RIGHTLY_DB" "$LOCAL/rightly.prev.db"; fi
    mv "$NEXT" "$RIGHTLY_DB"
    echo "Đã thay DB: $RIGHTLY_DB (bản cũ: $LOCAL/rightly.prev.db)"
    echo "Chạy lại: deploy/local/run.sh dev   (hoặc deploy/local/run.sh web nếu đang dùng bản build)"
    ;;
  stop)
    for name in web worker; do
      if [ -f "$LOCAL/$name.pid" ]; then pid="$(cat "$LOCAL/$name.pid")"; pkill -TERM -P "$pid" 2>/dev/null || true; kill "$pid" 2>/dev/null || true; rm -f "$LOCAL/$name.pid"; echo "đã dừng $name"; fi
    done
    ;;
  status)
    for name in web worker; do
      if [ -f "$LOCAL/$name.pid" ] && kill -0 "$(cat "$LOCAL/$name.pid")" 2>/dev/null; then echo "$name: chạy (pid $(cat "$LOCAL/$name.pid"))"; else echo "$name: không chạy"; fi
    done
    ;;
  *)
    sed -n '2,14p' "$0"; exit 1
    ;;
esac
