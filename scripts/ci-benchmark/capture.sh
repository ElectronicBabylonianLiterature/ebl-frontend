#!/usr/bin/env bash
set -euo pipefail

case "$1" in
  serial) script=test:ci ;;
  workers) script=test:ci:workers ;;
  diagnostic) script=test:diag:handles ;;
  *) printf 'Unknown test mode: %s\n' "$1" >&2; exit 2 ;;
esac

output=$2
mkdir -p "$output"
output=$(cd "$output" && pwd)
rm -f -- "$output/summary.json"
raw=$(mktemp -d)
trap 'rm -rf -- "$raw"' EXIT
export CI=true
node -e 'if (!require("canvas").createCanvas(1,1)) process.exit(1)'
git ls-files -z '*.snap' | xargs -0 sha256sum > "$raw/snapshots-before"
yarn -s "$script" --listTests --json > "$raw/manifest.json"
yarn -s "$script" --showConfig > "$raw/config.json"

memory_events=$(awk -F: '$1 == "0" {print "/sys/fs/cgroup" $3 "/memory.events"}' /proc/self/cgroup)
if [[ -r "$memory_events" ]]; then cp "$memory_events" "$raw/memory-before"; fi

status=0
/usr/bin/time -f '%e %M %U %S' -o "$raw/time" \
  timeout --kill-after=10s 23m yarn "$script" --json --outputFile="$raw/jest.json" --coverageDirectory="$raw/coverage" \
  > "$raw/jest.log" 2>&1 &
command_pid=$!
while kill -0 "$command_pid" 2>/dev/null; do
  ps -eo pid=,ppid=,rss=,args= | awk -v root="$command_pid" '
    { parent[$1] = $2; memory[$1] = $3; worker[$1] = $0 ~ /\/jest-worker\/build\/workers\/processChild\.js/ }
    END {
      for (pid in parent) {
        ancestor = pid
        while (ancestor in parent && ancestor != root && ancestor != 0) {
          ancestor = parent[ancestor]
        }
        if (ancestor == root) { total += memory[pid]; workers += worker[pid] }
      }
      print total+0, workers+0
    }' >> "$raw/rss"
  sleep 2 &
  wait $!
done
wait "$command_pid" || status=$?
if [[ -r "$memory_events" ]]; then cp "$memory_events" "$raw/memory-after"; fi
git ls-files -z '*.snap' | xargs -0 sha256sum > "$raw/snapshots-after"
cat "$raw/jest.log"
node "$(dirname "$0")/summarize.cjs" "$1" "$raw" "$output" "$status"
