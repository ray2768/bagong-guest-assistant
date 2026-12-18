#!/bin/bash
# 重启评测用的临时服务（只动这里列的端口）：bash servers.sh 4185 4181 4182 4183
# 运行目录（测试对话存档、日志）放系统临时文件夹，不进仓库
S="${TMPDIR:-/tmp}/bagong-eval"; mkdir -p "$S"
A="$(cd "$(dirname "$0")/../../app" && pwd)"
export PATH="$HOME/.local/node-current/bin:$PATH"
for p in "$@"; do
  pid=$(lsof -tiTCP:${p} -sTCP:LISTEN); [ -n "$pid" ] && kill $pid
done
sleep 1
cd "$A"
for p in "$@"; do
  rm -rf "$S/rt-eval-${p}"
  (PORT=${p} RUNTIME_DIR="$S/rt-eval-${p}" nohup npm start > "$S/srv${p}.log" 2>&1 &)
done
sleep 5
for p in "$@"; do printf '%s ' "$p"; curl -s "http://127.0.0.1:${p}/api/health"; echo; done
