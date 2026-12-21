#!/bin/sh
set -eu
cd "$(dirname "$0")"

case "$#:${1:-}" in
  0:) exec docker compose up --build --wait ;;
  1:--demo) exec docker compose -f compose.yaml -f compose.demo.yaml up --build --wait ;;
  *) echo "Usage: ./start.sh [--demo]" >&2; exit 1 ;;
esac
