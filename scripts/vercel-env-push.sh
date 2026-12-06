#!/usr/bin/env bash
# Push every variable of an env file to the linked Vercel project.
# Usage: scripts/vercel-env-push.sh [env-file] [targets...]
#   defaults: .env.local, production preview
# Existing values are overwritten (--force). Values go through stdin, never
# argv, and are never printed.
set -euo pipefail

file="${1:-.env.local}"
shift || true
targets=("$@")
[ ${#targets[@]} -eq 0 ] && targets=(production preview)

fail() { echo "$1" >&2; exit 1; }

command -v vercel >/dev/null || fail "vercel CLI not found: npm i -g vercel"
[ -f "$file" ] || fail "missing $file"
[ -f .vercel/project.json ] || fail "project not linked: run 'vercel link'"
for target in "${targets[@]}"; do
  case "$target" in
    production | preview | development) ;;
    *) fail "unknown target '$target' (production, preview or development)" ;;
  esac
done

lineno=0
while IFS= read -r line || [ -n "$line" ]; do
  lineno=$((lineno + 1))
  line="${line%$'\r'}" # files saved with Windows line endings
  # skip blanks and comments
  [[ -z "${line// }" || "$line" =~ ^[[:space:]]*# ]] && continue
  line="${line#export }"
  [[ "$line" == *=* ]] || fail "$file:$lineno: not NAME=value"
  name="${line%%=*}"
  value="${line#*=}"
  [[ "$name" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || fail "$file:$lineno: invalid name '$name'"
  # strip one pair of surrounding quotes
  if [[ "$value" =~ ^\"(.*)\"$ || "$value" =~ ^\'(.*)\'$ ]]; then value="${BASH_REMATCH[1]}"; fi
  [ -z "$value" ] && { echo "skip $name (empty)"; continue; }

  for target in "${targets[@]}"; do
    # secrets are write-only in the dashboard; NEXT_PUBLIC_* are public anyway
    flags=(--force --yes)
    [[ "$name" != NEXT_PUBLIC_* && "$target" != development ]] && flags+=(--sensitive)
    if out=$(printf '%s' "$value" | vercel env add "$name" "$target" "${flags[@]}" 2>&1); then
      echo "ok   $name -> $target"
    else
      echo "FAIL $name -> $target" >&2
      echo "$out" >&2
      exit 1
    fi
  done
done <"$file"
