#!/usr/bin/env bash
# usage: brief.sh N  → writes task-N-brief.md (global rules + decisions + rulings + task text) and prints its path
set -euo pipefail
N="$1"; W=.superpowers/sdd/07-addim-4-ana-axtaris-plan; P=docs/07-addim-4-ana-axtaris-plan.md; OUT="$W/task-$N-brief.md"
{
  echo "# Brief — Tapşırıq $N (plan: $P, spec: docs/02-spec.md)"
  echo
  awk '/^## Ümumi qaydalar/{f=1} /^### Tapşırıq 0/{f=0} f' "$P"
  echo
  echo "## Controller rulings that bind this task (override plan text where they differ)"
  grep '^- Ruling:' "$W/progress.md" || true
  echo
  awk -v n="$N" '
    /^### Tapşırıq [0-9]+/ { cur=$3; sub(/[^0-9].*/, "", cur); f=(cur==n) }
    /^## (Final dalğasına|Addım 4 bitdi)/ { f=0 }
    f' "$P"
} > "$OUT"
echo "$OUT"
