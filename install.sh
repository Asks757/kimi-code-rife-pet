#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

APP_ARG=""
DIST_ARG=""
PREV=""
for a in "$@"; do
  if [ "$PREV" = "--app" ]; then APP_ARG="$a"; fi
  if [ "$PREV" = "--dist" ]; then DIST_ARG="$a"; fi
  PREV="$a"
done

find_electron() {
  if [ -n "${KCM_RUNTIME_EXE:-}" ] && [ -x "${KCM_RUNTIME_EXE}" ]; then
    echo "${KCM_RUNTIME_EXE}"; return 0
  fi
  local candidates=(
    "/opt/Kimi Code/kimi-code"
    "/usr/lib/kimi-code/kimi-code"
    "/Applications/Kimi Code.app/Contents/MacOS/Kimi Code"
    "$HOME/Applications/Kimi Code.app/Contents/MacOS/Kimi Code"
  )
  if [ -n "$APP_ARG" ]; then
    if [ "$(basename "$APP_ARG")" = "desktop-dist" ]; then
      candidates=("$APP_ARG/../../kimi-code" "${candidates[@]}")
    else
      candidates=("$APP_ARG/kimi-code" "$APP_ARG/Kimi Code" "${candidates[@]}")
    fi
  fi
  local c
  for c in "${candidates[@]}"; do
    if [ -x "$c" ]; then echo "$c"; return 0; fi
  done
  return 1
}

RUNTIME=""
if command -v node >/dev/null 2>&1; then
  RUNTIME="node"
  if E=$(find_electron); then export KCM_RUNTIME_EXE="$E"; fi
  exec node "$SCRIPT_DIR/scripts/install.mjs" "$@"
fi

if E=$(find_electron); then
  export KCM_RUNTIME_EXE="$E"
  exec env ELECTRON_RUN_AS_NODE=1 "$E" "$SCRIPT_DIR/scripts/install.mjs" "$@"
fi

echo "未找到系统 node，也未找到 Kimi Code 客户端程序。请用 KCM_RUNTIME_EXE 指定客户端可执行文件后重试。" >&2
exit 1
