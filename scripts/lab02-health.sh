#!/usr/bin/env bash
set -euo pipefail

roster=${1:-http://localhost:8080}
analytics=${2:-http://localhost:8081}
rank=${3:-http://localhost:8082}
for entry in "roster-service|$roster" "match-analytics-service|$analytics" "rank-calculator-service|$rank"; do
    name=${entry%%|*}
    base=${entry#*|}
    printf '\n=== %s ===\n' "$name"
    response=$(curl -sS -i --connect-timeout 10 --max-time 45 "${base%/}/api/v1/health")
    printf '%s\n' "$response"
    first_line=${response%%$'\n'*}
    if [[ ! $first_line =~ ^HTTP/[^[:space:]]+[[:space:]]200([[:space:]]|$) ]] ||
        ! grep -Eq '"status"[[:space:]]*:[[:space:]]*"UP"' <<< "$response"; then
        printf 'Health check failed for %s\n' "$name" >&2
        exit 1
    fi
done
