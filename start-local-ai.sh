#!/usr/bin/env bash
# 一键启动「官网 AI 咨询 → 本地 Ollama」链路
# ------------------------------------------------------------
# 用法：
#   ./start-local-ai.sh                       # 默认 localhost.run（免注册）
#   ./start-local-ai.sh --provider=cloudflared # Cloudflare Quick Tunnel
#   ./start-local-ai.sh --provider=ngrok       # ngrok（需先 brew install ngrok 并配置 authtoken）
#   ./start-local-ai.sh --revert               # 前端切回 EdgeOne /api/chat
#   ./start-local-ai.sh --stop                 # 停止本地代理与隧道
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
PROXY="$ROOT/local-ai-server/proxy.js"
RUNTIME="$ROOT/local-ai-server"
LOG="$RUNTIME/tunnel.log"
PROXY_LOG="$RUNTIME/proxy.log"
PROXY_PID="$RUNTIME/proxy.pid"
TUNNEL_PID="$RUNTIME/tunnel.pid"
CHAT="$ROOT/chat.html"
MODEL="lfm3-omni:2b-nvfp4"
PORT=8787

PROVIDER="localhost.run"
for arg in "$@"; do
  case "$arg" in
    --provider=*) PROVIDER="${arg#*=}" ;;
    --revert) set_revert=1 ;;
    --stop) set_stop=1 ;;
    -h|--help)
      sed -n '2,12p' "$0"; exit 0 ;;
  esac
done

update_chat() {
  local url="$1"
  python3 - "$CHAT" "$url" <<'PY'
import sys, re
p, url = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read()
pat = r'(// LOCAL_AI_ENDPOINT_START.*?\n)const AI_API_BASE = \'[^\']*\';(\n// LOCAL_AI_ENDPOINT_END)'
new, n = re.subn(pat, lambda m: m.group(1) + "const AI_API_BASE = '" + url + "';" + m.group(2), s, count=1, flags=re.S)
assert n == 1, 'LOCAL_AI_ENDPOINT markers not found in chat.html'
open(p, 'w', encoding='utf-8').write(new)
print('[ok] chat.html API_BASE ->', url or "(空，回退 /api/chat)")
PY
}

stop_all() {
  for pf in "$TUNNEL_PID" "$PROXY_PID"; do
    if [ -f "$pf" ]; then
      pid="$(cat "$pf")"
      kill "$pid" 2>/dev/null || true
      rm -f "$pf"
      echo "[stop] killed $pid"
    fi
  done
  # 清理 ssh 子进程（localhost.run 模式会派生 ssh）
  pkill -f "nokey@localhost.run" 2>/dev/null || true
}

if [ "${set_stop:-0}" = "1" ]; then
  stop_all; exit 0
fi
if [ "${set_revert:-0}" = "1" ]; then
  update_chat ""; echo "[ok] 已切回 EdgeOne /api/chat"; exit 0
fi

echo "=== 1/4 检查本地 Ollama ==="
if ! curl -sf --max-time 5 http://127.0.0.1:11434/api/tags >/dev/null; then
  echo "[err] Ollama 未启动（http://127.0.0.1:11434）" >&2; exit 1
fi
if ! curl -s --max-time 5 http://127.0.0.1:11434/api/tags | grep -q "\"$MODEL\""; then
  echo "[err] 模型 $MODEL 不存在，请先 ollama pull $MODEL" >&2; exit 1
fi
echo "[ok] Ollama 运行中，模型 $MODEL 已就绪"

echo "=== 2/4 启动本地安全代理 ==="
if curl -sf --max-time 3 "http://127.0.0.1:$PORT/health" >/dev/null; then
  echo "[ok] 代理已在 127.0.0.1:$PORT 运行"
else
  nohup node "$PROXY" > "$PROXY_LOG" 2>&1 &
  echo $! > "$PROXY_PID"
  for i in $(seq 1 15); do
    curl -sf --max-time 2 "http://127.0.0.1:$PORT/health" >/dev/null && break
    sleep 0.5
  done
  curl -sf --max-time 3 "http://127.0.0.1:$PORT/health" >/dev/null || { echo "[err] 代理启动失败，见 $PROXY_LOG" >&2; exit 1; }
  echo "[ok] 代理已启动（PID $(cat "$PROXY_PID")）"
fi

echo "=== 3/4 启动公网隧道（$PROVIDER）==="
# 先停旧隧道
if [ -f "$TUNNEL_PID" ]; then
  kill "$(cat "$TUNNEL_PID")" 2>/dev/null || true
  rm -f "$TUNNEL_PID"
fi
pkill -f "nokey@localhost.run" 2>/dev/null || true
: > "$LOG"

case "$PROVIDER" in
  localhost.run)
    nohup ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -N \
      -R 80:localhost:$PORT nokey@localhost.run >> "$LOG" 2>&1 &
    echo $! > "$TUNNEL_PID"
    REGEX='https://[a-z0-9]+\.app\.lhr\.life'
    ;;
  cloudflared)
    command -v cloudflared >/dev/null || { echo "[err] 未安装 cloudflared" >&2; exit 1; }
    nohup cloudflared tunnel --url "http://127.0.0.1:$PORT" --no-autoupdate >> "$LOG" 2>&1 &
    echo $! > "$TUNNEL_PID"
    REGEX='https://[a-z0-9-]+\.trycloudflare\.com'
    ;;
  ngrok)
    command -v ngrok >/dev/null || { echo "[err] 未安装 ngrok：brew install ngrok && ngrok config add-authtoken <token>" >&2; exit 1; }
    nohup ngrok http "$PORT" --log=stdout >> "$LOG" 2>&1 &
    echo $! > "$TUNNEL_PID"
    REGEX='https://[a-z0-9-]+\.ngrok(-free)?\.app'
    ;;
  *)
    echo "[err] 不支持的 provider: $PROVIDER" >&2; exit 1 ;;
esac

URL=""
for i in $(seq 1 50); do
  URL="$(grep -oE "$REGEX" "$LOG" | head -1 || true)"
  [ -n "$URL" ] && break
  sleep 1
done
if [ -z "$URL" ]; then
  echo "[err] 隧道未分配到公网地址，查看 $LOG" >&2; exit 1
fi

echo "=== 4/4 同步到 chat.html 并验证 ==="
update_chat "$URL"
sleep 1
if curl -sf --max-time 20 "$URL/health" | grep -q '"ok":true'; then
  echo "[ok] 公网链路已通：$URL/health"
else
  echo "[warn] 公网 /health 暂未通过，稍后重试或查看 $LOG" >&2
fi

echo ""
echo "============================================================"
echo " 公网 API: $URL/v1/chat/completions"
echo " 本地代理: http://127.0.0.1:$PORT  | 模型: $MODEL"
echo " 已更新:   $CHAT"
echo ""
echo " 下一步：确认聊天正常后执行"
echo "   git add chat.html && git commit -m 'update: local AI tunnel' && git push"
echo " 停止服务: ./start-local-ai.sh --stop"
echo " 切回云端: ./start-local-ai.sh --revert"
echo "============================================================"
