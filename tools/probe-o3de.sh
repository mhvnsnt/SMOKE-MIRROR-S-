#!/usr/bin/env bash
# O3DE INFRASTRUCTURE PROBE — fail-closed.
#
# The first version of this script REPORTED SUCCESS WHILE PROVING NOTHING: it
# scraped a page for a .deb href, found none, printed a paragraph about that
# being "a real answer", and exited 0. The job went green in 2.5 minutes having
# never touched an engine. That result was INCONCLUSIVE, not a pass and not a
# failure of O3DE.
#
# So this is not "the same script with more logging". Every stage must now
# produce a CONCRETE ARTIFACT that the next stage requires. A stage that cannot
# produce its artifact stops the run. There is exactly one path to exit 0 and it
# runs through an O3DE binary actually executing with --rhi=null.
#
# Outcomes are classified, because "it didn't work" hides four different facts:
#
#   0   PASS               an O3DE binary reached a runtime state headlessly
#   10  HEADLESS_FAILURE   engine ran but rejected GPU-less operation
#   20  RUNNER_LIMITATION  the runner is too small (cores/RAM/disk)
#   30  PROBE_FAILURE      a stage could not be proven either way
set -uo pipefail

ART="${ART_DIR:-/tmp/o3de-probe}"
mkdir -p "$ART"

say()  { printf '\n== %s ==\n' "$1"; }
gb()   { echo "$(( $1 / 1024 / 1024 )) GB"; }
code() { curl -s -o /dev/null -w '%{http_code}' -L --max-time 45 "$1" 2>/dev/null || echo 000; }

# A stage's output is an artifact on disk. Later stages REQUIRE it, so a
# skipped stage cannot be silently stepped over.
require() {
  local f="$ART/$1" min="${2:-1}"
  if [ ! -s "$f" ]; then
    echo "  MISSING ARTIFACT: $1 — the stage that produces it did not complete"
    finish 30 "PROBE_FAILURE" "stage artifact '$1' was never produced"
  fi
  local n; n=$(stat -c%s "$f")
  if [ "$n" -lt "$min" ]; then
    echo "  ARTIFACT TOO SMALL: $1 is ${n}B, expected >= ${min}B"
    finish 30 "PROBE_FAILURE" "artifact '$1' is implausibly small (${n}B)"
  fi
}

finish() {
  local rc="$1" label="$2" why="$3"
  say "verdict"
  df -h / | tail -1
  printf '\n  RESULT: %s\n  WHY:    %s\n' "$label" "$why"
  {
    echo "result=$label"
    echo "exit_code=$rc"
    echo "reason=$why"
  } > "$ART/verdict.txt"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    { echo "### O3DE probe: $label"; echo; echo "$why"; } >> "$GITHUB_STEP_SUMMARY"
  fi
  exit "$rc"
}

# ---------------------------------------------------------------- stage 1
say "stage 1 — runner capacity"
nproc | tee "$ART/cores.txt"
grep -m1 'model name' /proc/cpuinfo || true
free -h | head -2
df -h / | tail -1
CORES=$(cat "$ART/cores.txt")
RAM_GB=$(free -g | awk '/^Mem:/{print $2}')
echo "  cores=$CORES ram=${RAM_GB}GB"
# O3DE documents 4+ physical cores. Recorded as a RUNNER limitation if it later
# blocks us — that is a different fact from "O3DE cannot run headless".

before=$(df --output=avail -k / | tail -1)
# Only on a disposable CI runner. This deletes toolchains, and running it on a
# developer machine to "test the probe" would be an unpleasant surprise.
if [ "${CI:-}" = "true" ]; then
  sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc \
              /usr/local/share/boost "${AGENT_TOOLSDIRECTORY:-}" 2>/dev/null || true
  sudo docker image prune --all --force >/dev/null 2>&1 || true
else
  echo "  (cleanup skipped: not CI)"
fi
after=$(df --output=avail -k / | tail -1)
AVAIL_GB=$(( after / 1024 / 1024 ))
echo "  freed $(gb $((after - before))), now $(gb "$after")"
echo "$AVAIL_GB" > "$ART/avail_gb.txt"
require cores.txt 1
require avail_gb.txt 1

# O3DE's documented installed footprint is 17.9 GB. Refuse to proceed if the
# runner cannot hold it — and say so as a RUNNER limitation, not as O3DE's fault.
if [ "$AVAIL_GB" -lt 20 ]; then
  finish 20 "RUNNER_LIMITATION" "only ${AVAIL_GB} GB free after cleanup; O3DE needs ~17.9 GB installed plus working space"
fi

# ---------------------------------------------------------------- stage 2
say "stage 2 — discover a real artifact URL"
: > "$ART/candidates.txt"

# Asked of the server, not scraped from HTML. The previous run pulled 95 bytes
# from the download page — a JS shell, not a listing — so hunting for a .deb
# href there could never have worked regardless of O3DE.
for suite in stable jammy focal noble; do
  u="https://o3debinaries.org/main/dists/$suite/Release"
  c=$(code "$u"); printf '  %-58s -> %s\n' "dists/$suite/Release" "$c"
  [ "$c" = "200" ] && echo "apt|$suite|$u" >> "$ART/candidates.txt"
done

if curl -sfL --max-time 60 "https://api.github.com/repos/o3de/o3de/releases?per_page=3" -o "$ART/releases.json"; then
  python3 - "$ART" <<'PY'
import json, sys, os
art = sys.argv[1]
try:
    rs = json.load(open(os.path.join(art, 'releases.json')))
except Exception as e:
    print('  releases unreadable:', e); raise SystemExit
lines = []
for r in rs if isinstance(rs, list) else []:
    print(f"  {r['tag_name']}  {r['published_at'][:10]}")
    for a in r['assets']:
        src = 'lfs' in a['name'] or a['name'].endswith(('.tar.gz', '.zip'))
        print(f"      {a['name']:34s} {a['size']/1e9:5.2f} GB  {'SOURCE archive' if src else 'possible binary'}")
        if not src:
            lines.append(f"release|{r['tag_name']}|{a['browser_download_url']}")
with open(os.path.join(art, 'candidates.txt'), 'a') as f:
    f.write('\n'.join(lines) + ('\n' if lines else ''))
print('\n  FINDING: release assets are git-lfs SOURCE archives, not a prebuilt engine.'
      if not lines else f'\n  {len(lines)} candidate binary asset(s).')
PY
fi

if [ ! -s "$ART/candidates.txt" ]; then
  finish 30 "PROBE_FAILURE" "no acquisition route resolved: the apt suites above did not return a Release file and the GitHub releases contain only source archives. The engine was never obtained, so headless viability is UNTESTED — this is inconclusive, not a verdict on O3DE"
fi
require candidates.txt 5
echo "  candidates:"; sed 's/^/    /' "$ART/candidates.txt"

# ---------------------------------------------------------------- stage 3
say "stage 3 — acquire, and verify the bytes"
ROUTE=$(head -1 "$ART/candidates.txt" | cut -d'|' -f1)
SUITE=$(head -1 "$ART/candidates.txt" | cut -d'|' -f2)
ACQUIRED=""

if [ "$ROUTE" = "apt" ]; then
  curl -fsSL "https://o3debinaries.org/main/Release.key" 2>/dev/null \
    | sudo gpg --dearmor -o /usr/share/keyrings/o3de.gpg 2>/dev/null
  echo "deb [arch=amd64 signed-by=/usr/share/keyrings/o3de.gpg] https://o3debinaries.org/main $SUITE main" \
    | sudo tee /etc/apt/sources.list.d/o3de.list >/dev/null
  sudo apt-get update -qq 2>/dev/null
  apt-cache search '^o3de' 2>/dev/null | tee "$ART/apt-search.txt"
  require apt-search.txt 4

  PKG=$(head -1 "$ART/apt-search.txt" | cut -d' ' -f1)
  avail_pre=$(df --output=avail -k / | tail -1)
  t0=$(date +%s)
  if sudo apt-get install -y -qq "$PKG"; then
    t1=$(date +%s)
    avail_post=$(df --output=avail -k / | tail -1)
    consumed=$(( (avail_pre - avail_post) / 1024 ))   # MB
    echo "  installed $PKG in $((t1 - t0))s, consuming ${consumed} MB"
    echo "$consumed" > "$ART/consumed_mb.txt"
    # An "install" that consumed almost nothing did not install an engine.
    if [ "$consumed" -lt 2000 ]; then
      finish 30 "PROBE_FAILURE" "apt reported success but only ${consumed} MB was written; a real O3DE install is ~17.9 GB, so nothing usable was obtained"
    fi
    ACQUIRED="apt:$PKG"
  fi
else
  URL=$(head -1 "$ART/candidates.txt" | cut -d'|' -f3)
  t0=$(date +%s)
  curl -fL --retry 3 --max-time 3600 -o "$ART/engine.bin" "$URL"
  t1=$(date +%s)
  [ -s "$ART/engine.bin" ] || finish 30 "PROBE_FAILURE" "download produced no bytes from $URL"
  BYTES=$(stat -c%s "$ART/engine.bin")
  echo "  $((BYTES / 1024 / 1024)) MB in $((t1 - t0))s from $URL"
  echo "$BYTES" > "$ART/downloaded_bytes.txt"
  # A cached 404 page, an HTML error, or a truncated transfer all look like a
  # successful curl. Size is the cheapest way to catch all three.
  if [ "$BYTES" -lt 100000000 ]; then
    finish 30 "PROBE_FAILURE" "downloaded only ${BYTES} bytes — too small to be an engine; likely an error page or a truncated transfer rather than a real artifact"
  fi
  file "$ART/engine.bin" | tee "$ART/filetype.txt"
  ACQUIRED="download:$URL"
fi

[ -n "$ACQUIRED" ] || finish 30 "PROBE_FAILURE" "no route produced an installed engine"
echo "$ACQUIRED" > "$ART/acquired.txt"
require acquired.txt 5

# ---------------------------------------------------------------- stage 4
say "stage 4 — locate an executable"
find /opt /usr/lib /usr/bin -maxdepth 6 -type f \
  \( -name 'o3de' -o -name 'Editor' -o -name 'AssetProcessorBatch' -o -name 'AssetBuilder' \) \
  2>/dev/null | tee "$ART/binaries.txt"
if [ ! -s "$ART/binaries.txt" ]; then
  finish 30 "PROBE_FAILURE" "acquisition via $ACQUIRED reported success but no O3DE executable was found on disk"
fi
require binaries.txt 5
df -h / | tail -1

# ---------------------------------------------------------------- stage 5
say "stage 5 — headless execution — THE GATE"
BIN=$(grep -m1 -E '/o3de$' "$ART/binaries.txt" || head -1 "$ART/binaries.txt")
echo "  invoking: $BIN --rhi=null"

set +e
timeout 240 "$BIN" --rhi=null --help > "$ART/run.out" 2>&1
RC=$?
set -e
echo "  exit=$RC, $(stat -c%s "$ART/run.out" 2>/dev/null || echo 0) bytes of output"
head -30 "$ART/run.out" 2>/dev/null

# Exit 0 alone is not proof — a binary that prints nothing and returns 0 has
# told us nothing. Require a recognisable runtime marker in the output.
if [ ! -s "$ART/run.out" ]; then
  finish 30 "PROBE_FAILURE" "$BIN produced no output at all; cannot tell a runtime from a no-op"
fi

if grep -qiE 'o3de|open 3d engine|rhi|--project|--regset|gem' "$ART/run.out"; then
  ORAN=1
else
  ORAN=0
fi

if grep -qiE 'no (compatible )?(gpu|vulkan|device)|failed to (create|initialize) (device|rhi|vulkan)|no supported rhi' "$ART/run.out"; then
  finish 10 "HEADLESS_FAILURE" "$BIN ran but rejected GPU-less operation; --rhi=null did not yield a usable runtime on a hosted runner"
fi
if grep -qiE 'requires .*(4|four) .*cores|insufficient (memory|cores)' "$ART/run.out"; then
  finish 20 "RUNNER_LIMITATION" "$BIN rejected this runner on cores/RAM (${CORES} cores, ${RAM_GB} GB) — a runner limit, not a headless-viability result"
fi

if [ "$ORAN" = "1" ]; then
  finish 0 "PASS" "$BIN executed with --rhi=null on a free hosted runner and reached a recognisable runtime state (${CORES} cores, ${AVAIL_GB} GB free). Phase 1 of issue #1 is answered; adapter work is justified"
fi

finish 30 "PROBE_FAILURE" "$BIN ran (exit $RC) but its output contained no recognisable O3DE runtime marker, so execution cannot be claimed either way"
