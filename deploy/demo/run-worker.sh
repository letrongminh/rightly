#!/bin/bash
# Worker RIGHTLY trên linux-box (không có systemd): vòng lặp tự khởi động lại.
# Mỗi tick: đồng bộ bản khai nguồn, đặt lịch (nguồn chưa duyệt pháp lý bị cổng chặn,
# không lấy dữ liệu), chốt số 07:45, viết câu mở số, xoá dữ liệu người đọc quá hạn.
# Khoá FPT ở /root/.config/rightly/fpt.env (chmod 600) cho các vai LLM.
export RIGHTLY_DB=/opt/rightly/db/rightly.db RIGHTLY_WORKER_ID=worker-demo NODE_ENV=production
while true; do
  cd /opt/rightly/src/app && node src/worker/main.ts >> /opt/rightly/logs/worker.log 2>&1
  echo "$(date -Is) worker thoát, khởi động lại sau 30s" >> /opt/rightly/logs/worker.log
  sleep 30
done
