#!/usr/bin/env bash
# 운영 페이지 원본 HTML을 순차로 받는다(요청 사이 3초 — 프로덕션 버스트 금지).
# 사용: scripts/fetch.sh <저장 폴더>
set -euo pipefail
out=${1:?저장 폴더를 지정하세요}
mkdir -p "$out"
here=$(cd "$(dirname "$0")" && pwd)
grep -v '^#' "$here/pages.txt" | while read -r name path; do
  [ -z "$name" ] && continue
  curl -s -A "imjangon-audit/1.0" -o "$out/$name.html" -w "$name %{http_code} %{size_download}\n" "https://imjangon.co.kr$path"
  sleep 3
done
