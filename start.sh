#!/usr/bin/env bash
# Start the local course demo. Requires Bash 4.3+, Python 3 and Node.js 24.
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)' 2>/dev/null; then
  echo "Install Node.js 24 or newer (including npm), then run this script again." >&2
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

cd frontend
if [[ ! -f node_modules/vite/bin/vite.js ]] ||
   ! cmp -s package.json node_modules/.clinic-package.json ||
   ! cmp -s pnpm-lock.yaml node_modules/.clinic-lock.yaml; then
  if command -v pnpm >/dev/null && [[ $(pnpm --version) == 11.* ]]; then
    pnpm install --frozen-lockfile
  else
    npm exec --yes --package=pnpm@11.25.0 -- pnpm install --frozen-lockfile
  fi
  cp package.json node_modules/.clinic-package.json
  cp pnpm-lock.yaml node_modules/.clinic-lock.yaml
fi
cd "$root"

export CLINIC_DATABASE="$root/.local/clinic.sqlite3"
[[ -s "$CLINIC_DATABASE" ]] || rm -f .local/seeded
"$python" backend/manage.py migrate --noinput
if [[ ! -f .local/seeded ]]; then
  "$python" backend/manage.py seed
  touch .local/seeded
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
(cd frontend && exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort) &
pids+=("$!")
echo "Clinic: http://127.0.0.1:5173  |  Ctrl+C stops both servers."
wait -n
