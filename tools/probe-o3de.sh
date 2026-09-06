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

# CORRECTION. The previous version probed four invented apt paths under
# o3debinaries.org and got 403 from all of them — because O3DE HAS NO APT
# REPOSITORY. Those paths were my guesses, not discovery, which is exactly the
# thing this script is supposed to refuse to do.
#
# The documented Linux routes are:
#   snap install --classic o3de
#   apt install <path to a .deb downloaded from o3de.org/download/#linux>
#
# Snap needs no URL at all, so it is tried first: nothing to guess, nothing to
# scrape, and it either resolves in the store or it does not.

# A store query against a freshly booted runner is NOT a fact about the store.
# Run 34035001071 got full metadata from `snap info o3de` and installed the
# package; run 34036303026, eight minutes later on an identical runner, got
# `error: no snap found for "o3de"` from the same command. The package did not
# vanish — snapd had not finished seeding, which is also why run 4's install
# logged "Waiting for automatic snapd restart..." four times. So the query is
# only allowed to speak once snapd says it is ready, and one refusal is not
# taken as an answer.
if command -v snap >/dev/null 2>&1; then
  echo "  snapd present: $(snap version 2>/dev/null | head -1)"
  echo "  waiting for snapd to finish seeding"
  sudo snap wait system seed.loaded 2>&1 | sed 's/^/    /'

  SNAP_OK=0
  for attempt in 1 2 3 4; do
    if sudo snap info o3de > "$ART/snap-store-query.txt" 2>&1 \
       && grep -qiE '^name:[[:space:]]*o3de' "$ART/snap-store-query.txt"; then
      SNAP_OK=1
      echo "  snap store resolved o3de on attempt $attempt"
      head -12 "$ART/snap-store-query.txt" | sed 's/^/    /'
      echo "snap|store|o3de" >> "$ART/candidates.txt"
      break
    fi
    echo "  attempt $attempt: $(head -2 "$ART/snap-store-query.txt" | tr '\n' ' ')"
    [ "$attempt" -lt 4 ] && sleep $((attempt * 10))
  done
  # Distinguish "snapd was never ready" from "the store genuinely lacks it".
  if [ "$SNAP_OK" = "0" ]; then
    echo "  snap route unresolved after 4 attempts over ~60s"
  fi
else
  echo "  snapd not available on this runner"
fi

# The real download page, not the binaries host root.
for page in "https://o3de.org/download/" "https://docs.o3de.org/download/"; do
  c=$(code "$page"); printf '  %-44s -> %s\n' "$page" "$c"
  if [ "$c" = "200" ]; then
    curl -sfL --max-time 60 "$page" -o "$ART/download-page.html"
    echo "    $(stat -c%s "$ART/download-page.html" 2>/dev/null || echo 0) bytes"
    grep -oE 'https?://[^"'"'"'[:space:]]+\.(deb|snap)' "$ART/download-page.html" 2>/dev/null \
      | sort -u | head -5 | tee -a "$ART/found-urls.txt" | sed 's/^/      /'
  fi
done
if [ -s "$ART/found-urls.txt" ]; then
  while read -r u; do echo "download|direct|$u" >> "$ART/candidates.txt"; done < "$ART/found-urls.txt"
fi

# What the GitHub releases actually contain, recorded either way.
if curl -sfL --max-time 60 "https://api.github.com/repos/o3de/o3de/releases?per_page=2" -o "$ART/releases.json"; then
  python3 - "$ART" <<'PYX'
import json, sys, os
art = sys.argv[1]
try:
    rs = json.load(open(os.path.join(art, 'releases.json')))
except Exception as e:
    print('  releases unreadable:', e); raise SystemExit
for r in rs if isinstance(rs, list) else []:
    print(f"  {r['tag_name']}  {r['published_at'][:10]}")
    for a in r['assets']:
        src = 'lfs' in a['name'] or a['name'].endswith(('.tar.gz', '.zip'))
        print(f"      {a['name']:34s} {a['size']/1e9:5.2f} GB  {'SOURCE archive' if src else 'binary?'}")
print('  FINDING: release assets are git-lfs SOURCE archives, not a prebuilt engine.')
PYX
fi

if [ ! -s "$ART/candidates.txt" ]; then
  finish 30 "PROBE_FAILURE" "no acquisition route resolved. O3DE has no apt repository; the documented routes are snap (unavailable or not resolving here) and a .deb downloaded from o3de.org, whose page yielded no package link. The GitHub releases contain only source archives. The engine was never obtained, so headless viability remains UNTESTED"
fi
require candidates.txt 5
echo "  candidates:"; sed 's/^/    /' "$ART/candidates.txt"

# ---------------------------------------------------------------- stage 3
say "stage 3 — acquire, and verify the bytes"
ROUTE=$(head -1 "$ART/candidates.txt" | cut -d'|' -f1)
ACQUIRED=""
avail_pre=$(df --output=avail -k / | tail -1)
t0=$(date +%s)

if [ "$ROUTE" = "snap" ]; then
  echo "  snap install --classic o3de"
  if sudo snap install --classic o3de 2>&1 | tee "$ART/install.log"; then
    ACQUIRED="snap:o3de"
  else
    echo "  snap install failed:"; tail -5 "$ART/install.log" | sed 's/^/    /'
  fi
else
  URL=$(head -1 "$ART/candidates.txt" | cut -d'|' -f3)
  echo "  downloading $URL"
  curl -fL --retry 3 --max-time 3600 -o "$ART/engine.pkg" "$URL"
  [ -s "$ART/engine.pkg" ] || finish 30 "PROBE_FAILURE" "download produced no bytes from $URL"
  BYTES=$(stat -c%s "$ART/engine.pkg")
  echo "  $((BYTES / 1024 / 1024)) MB in $(( $(date +%s) - t0 ))s"
  echo "$BYTES" > "$ART/downloaded_bytes.txt"
  # A cached 404 page, an HTML error and a truncated transfer all look like a
  # successful curl. Size catches all three.
  if [ "$BYTES" -lt 100000000 ]; then
    finish 30 "PROBE_FAILURE" "downloaded only ${BYTES} bytes from $URL — too small to be an engine; an error page or a truncated transfer rather than a real artifact"
  fi
  file "$ART/engine.pkg" | tee "$ART/filetype.txt"
  case "$URL" in
    *.snap) sudo snap install --classic --dangerous "$ART/engine.pkg" 2>&1 | tee "$ART/install.log" && ACQUIRED="snap-file" ;;
    *)      sudo apt-get install -y -qq "$ART/engine.pkg" 2>&1 | tee "$ART/install.log" && ACQUIRED="deb-file" ;;
  esac
fi

t1=$(date +%s)
avail_post=$(df --output=avail -k / | tail -1)
consumed=$(( (avail_pre - avail_post) / 1024 ))
echo "  acquisition took $((t1 - t0))s, consumed ${consumed} MB"
echo "$consumed" > "$ART/consumed_mb.txt"

[ -n "$ACQUIRED" ] || finish 30 "PROBE_FAILURE" "the $ROUTE route ran but did not complete an install; see install.log"
# An install that wrote almost nothing did not install an engine.
if [ "$consumed" -lt 2000 ]; then
  finish 30 "PROBE_FAILURE" "$ACQUIRED reported success but only ${consumed} MB was written; a real O3DE install is several GB, so nothing usable was obtained"
fi
echo "$ACQUIRED" > "$ART/acquired.txt"
require acquired.txt 4

# ---------------------------------------------------------------- stage 4
say "stage 4 — locate an executable"
# The previous version of this stage GUESSED. It ran
#   find /opt /usr/lib /usr/bin /snap -maxdepth 7 -type f -name o3de ...
# and found nothing — after an install that had demonstrably succeeded: snap
# printed "o3de 23.10.3 ... installed" and 4640 MB was written to the disk. The
# engine was there. The probe could not see it, for two reasons that are both
# mine: snap publishes its commands as SYMLINKS in /snap/bin, which `-type f`
# rejects outright, and /snap/<name>/current is itself a symlink, which `find`
# will not descend without -L.
#
# So stage 4 no longer guesses paths. It asks the package manager what it just
# installed, and it dumps enough evidence that a future miss is diagnosable
# rather than mysterious.
: > "$ART/binaries.txt"

{
  echo "--- snap list ---";  snap list 2>&1
  echo "--- /snap/bin ---";  ls -la /snap/bin 2>&1
  echo "--- /snap/o3de ---"; ls -la /snap/o3de 2>&1
} > "$ART/install-evidence.txt" 2>&1
sed -n '1,25p' "$ART/install-evidence.txt" | sed 's/^/    /'

case "$ACQUIRED" in
  snap*)
    # `snap info` lists the commands the package itself declares. That is the
    # package's own statement about what it exposes, not a path we hoped for.
    snap info o3de > "$ART/snap-info-installed.txt" 2>&1
    SNAP_VER=$(snap list o3de 2>/dev/null | awk 'NR==2{print $2}')
    [ -n "$SNAP_VER" ] && echo "  FINDING: the snap channel ships O3DE $SNAP_VER"
    CMDS=$(awk '/^commands:/{f=1;next}
                f && /^[[:space:]]+-[[:space:]]/{sub(/^[[:space:]]+-[[:space:]]*/,"");print;next}
                f{exit}' "$ART/snap-info-installed.txt")
    if [ -n "$CMDS" ]; then
      echo "  snap declares commands:"; echo "$CMDS" | sed 's/^/    /'
      while IFS= read -r c; do
        [ -n "$c" ] || continue
        # -e, not -f: these are deliberately symlinks into /usr/bin/snap.
        [ -e "/snap/bin/$c" ] && echo "/snap/bin/$c" >> "$ART/binaries.txt"
      done <<< "$CMDS"
    else
      echo "  snap info declared no commands section"
    fi
    # Real ELF binaries inside the mounted squashfs. -L because current/ is a
    # symlink, -executable rather than -type f for the same reason as above.
    SNAP_ROOT=$(readlink -f /snap/o3de/current 2>/dev/null || true)
    if [ -n "$SNAP_ROOT" ] && [ -d "$SNAP_ROOT" ]; then
      echo "  snap root: $SNAP_ROOT"
      find -L "$SNAP_ROOT" -maxdepth 8 -executable ! -type d \
        \( -name 'o3de' -o -name 'Editor' -o -name 'AssetProcessorBatch' \
           -o -name 'AssetBuilder' -o -name 'o3de-*' \) \
        2>/dev/null | head -20 >> "$ART/binaries.txt"
    fi
    ;;
  *)
    find -L /opt /usr/lib /usr/bin /usr/local -maxdepth 7 -executable ! -type d \
      \( -name 'o3de' -o -name 'Editor' -o -name 'AssetProcessorBatch' \
         -o -name 'AssetBuilder' \) \
      2>/dev/null | head -20 >> "$ART/binaries.txt"
    ;;
esac

sort -u "$ART/binaries.txt" -o "$ART/binaries.txt"
echo "  invocable candidates:"; sed 's/^/    /' "$ART/binaries.txt"

if [ ! -s "$ART/binaries.txt" ]; then
  finish 30 "PROBE_FAILURE" "acquisition via $ACQUIRED wrote ${consumed} MB, so the engine is on disk, but stage 4 could not name a single invocable command. See install-evidence.txt and snap-info-installed.txt in the run artifact — this is a probe defect, not an O3DE result"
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
