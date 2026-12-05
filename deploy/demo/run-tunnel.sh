#!/bin/bash
# Cloudflare quick tunnel tới web cục bộ; địa chỉ *.trycloudflare.com ghi trong logs/tunnel.log.
while true; do cloudflared tunnel --no-autoupdate --url http://127.0.0.1:3000 >> /opt/rightly/logs/tunnel.log 2>&1; echo "$(date -Is) tunnel thoát, khởi động lại sau 5s" >> /opt/rightly/logs/tunnel.log; sleep 5; done
