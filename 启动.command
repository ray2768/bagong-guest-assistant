#!/bin/zsh
# 双击启动巴公房子住客助手：住客页 http://127.0.0.1:4132/ ，前台工作台 http://127.0.0.1:4132/desk
cd "$(dirname "$0")/app" || exit 1
export PATH="$HOME/.local/node-current/bin:$PATH"
if lsof -iTCP:4132 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "4132 端口已经有服务在跑，直接打开页面。"; open "http://127.0.0.1:4132/"; open "http://127.0.0.1:4132/desk"
else
  (sleep 3; open "http://127.0.0.1:4132/"; open "http://127.0.0.1:4132/desk") &
  echo "正在启动……关掉这个窗口服务就停了。手机用下面日志里 lan 那一行的地址打开（同一个 Wi-Fi）。"
  npm start
fi
