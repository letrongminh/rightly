#!/bin/sh
# SSH_ASKPASS: đọc mật khẩu linux-box từ ~/.config/rightly/linux-box.env (chmod 600), không in ra đâu khác.
. "$HOME/.config/rightly/linux-box.env"
printf '%s\n' "$LINUX_BOX_PASSWORD"
