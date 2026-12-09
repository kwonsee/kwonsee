#!/usr/bin/env bash
# kwonsee 개발 서버 동시 실행
#   백엔드  : conda 환경(venv) + uvicorn  → http://127.0.0.1:8080
#   프론트  : npm run dev (next)          → http://127.0.0.1:5173
# 실행: PowerShell에서 프로젝트 루트로 이동 후  .\start   (start.cmd가 Git Bash로 이 파일을 실행)
# 종료: Ctrl+C 한 번 (백엔드·프론트 모두 종료)

set -u
set -m   # 백그라운드 서버마다 별도 프로세스 그룹 → 종료 시 하위 프로세스까지 한 번에 정리

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONDA_ENV="venv"

# 1) conda 활성화 스크립트 찾기 (CONDA_EXE → miniconda3 → anaconda3 순서)
CONDA_SH=""
CANDIDATES=()
if [ -n "${CONDA_EXE:-}" ]; then
  CANDIDATES+=("$(dirname "$(dirname "$CONDA_EXE")")")
fi
CANDIDATES+=("$HOME/miniconda3" "$HOME/anaconda3" "$HOME/Anaconda3")
for base in "${CANDIDATES[@]}"; do
  if [ -f "$base/etc/profile.d/conda.sh" ]; then
    CONDA_SH="$base/etc/profile.d/conda.sh"
    break
  fi
done

if [ -z "$CONDA_SH" ]; then
  echo "[start] conda를 찾을 수 없습니다. start.sh의 CANDIDATES에 conda 설치 경로를 추가하세요."
  exit 1
fi

# shellcheck disable=SC1090
source "$CONDA_SH"
if ! conda activate "$CONDA_ENV"; then
  echo "[start] conda 환경 '$CONDA_ENV'를 활성화할 수 없습니다. (conda env list 로 이름 확인)"
  exit 1
fi

# 백엔드 패키지 확인·설치 (이미 설치돼 있으면 바로 넘어감)
echo "[start] 백엔드 패키지 확인 (requirements.txt)"
if ! python -m pip install -q --disable-pip-version-check -r "$ROOT/backend/requirements.txt"; then
  echo "[start] 패키지 설치에 실패했습니다. 위 오류를 확인하세요."
  exit 1
fi

FRONT_URL="http://127.0.0.1:5173"

# 브라우저 새 창 열기 (Windows / macOS / Linux)
open_browser() {
  if command -v cmd.exe >/dev/null 2>&1; then
    cmd.exe //c start "" "$1" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then
    open "$1"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$1" >/dev/null 2>&1
  fi
}

# 프론트 서버가 응답할 때까지 최대 30초 기다렸다가 브라우저를 연다
open_when_ready() {
  for _ in $(seq 1 60); do
    if curl -s -o /dev/null "$FRONT_URL"; then
      echo "[start] 브라우저를 엽니다 → $FRONT_URL"
      open_browser "$FRONT_URL"
      return
    fi
    sleep 0.5
  done
  echo "[start] 프론트 서버 응답이 없어 브라우저를 열지 못했습니다. 직접 $FRONT_URL 을 여세요."
}

# 2) 종료 처리: Ctrl+C 시 두 서버와 그 하위 프로세스까지 모두 끈다
BACK_PID=""
FRONT_PID=""
OPEN_PID=""

stop_process() {
  local pid="$1"
  [ -z "$pid" ] && return
  # Git Bash(Windows)에서는 Windows 프로세스 트리째 종료
  if [ -r "/proc/$pid/winpid" ] && command -v taskkill >/dev/null 2>&1; then
    taskkill //F //T //PID "$(cat "/proc/$pid/winpid")" >/dev/null 2>&1
  fi
  kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null
}

cleanup() {
  trap - INT TERM EXIT
  echo ""
  echo "[start] 서버를 종료합니다..."
  stop_process "$OPEN_PID"
  stop_process "$FRONT_PID"
  stop_process "$BACK_PID"
  wait 2>/dev/null
  echo "[start] 종료 완료"
}
trap cleanup INT TERM EXIT

# 3) 백엔드 실행
echo "[start] 백엔드 시작 → http://127.0.0.1:8080"
(cd "$ROOT/backend" && exec python -m uvicorn main:app --host 127.0.0.1 --port 8080 --reload) &
BACK_PID=$!

# 4) 프론트엔드 실행
echo "[start] 프론트엔드 시작 → $FRONT_URL"
(cd "$ROOT/frontend" && exec npm run dev) &
FRONT_PID=$!

# 5) 준비되면 브라우저 새 창으로 열기
open_when_ready &
OPEN_PID=$!

# 둘 중 하나가 끝나거나 Ctrl+C를 누를 때까지 대기
wait -n "$BACK_PID" "$FRONT_PID"
