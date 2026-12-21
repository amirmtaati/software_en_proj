#!/usr/bin/env bash
# Start the local course demo. Requires Bash 4.3+, Python 3.10+ and Bun.
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
if [[ $# -gt 1 || ( $# -eq 1 && $1 != --demo ) ]]; then
  echo "Usage: ./start.sh [--demo]" >&2
  exit 1
fi
if ! command -v bun >/dev/null; then
  echo "Install Bun from https://bun.sh and run this script again." >&2
  exit 1
fi

mkdir -p .local
python="$root/.venv/bin/python"
if [[ ! -x "$python" || ! -x .venv/bin/pip ]]; then
  python3 -m venv .venv
fi
if ! cmp -s backend/requirements.txt .venv/requirements.txt; then
  "$python" -m pip install --disable-pip-version-check -r backend/requirements.txt
  cp backend/requirements.txt .venv/requirements.txt
fi

(cd frontend && bun install --frozen-lockfile)

data_dir="$root/.local"
if [[ ${1:-} == --demo ]]; then
  data_dir="$data_dir/demo-$(TZ=Asia/Tehran date +%F)"
  mkdir -p "$data_dir"
  export VITE_CLINIC_DEMO=true
fi
export CLINIC_DATABASE="$data_dir/clinic.sqlite3"
[[ -s "$CLINIC_DATABASE" ]] || rm -f "$data_dir/seeded"
"$python" backend/manage.py migrate --noinput
if [[ ! -f "$data_dir/seeded" ]]; then
  "$python" backend/manage.py seed "$@"
  touch "$data_dir/seeded"
fi

pids=()
stop_servers() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  wait || true
}
trap stop_servers EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
"$python" backend/manage.py runserver 127.0.0.1:8000 --noreload &
pids+=("$!")
(cd frontend && exec bun node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort) &
pids+=("$!")
echo "Clinic: http://127.0.0.1:5173  |  Ctrl+C stops both servers."
wait -n
