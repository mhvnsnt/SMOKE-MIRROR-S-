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
#   0   PASS                 an RHI device initialised on the null backend
#   10  HEADLESS_FAILURE     engine ran but rejected GPU-less operation
#   20  RUNNER_LIMITATION    the runner is too small (cores/RAM/disk)
#   30  PROBE_FAILURE        a stage could not be proven either way
#   40  PARTIALLY_VERIFIED   real progress, short of the gate
#
# 40 exists because a ladder tempted me to call its lower rungs PASS. Levels 1
# and 2 print "rendering unproven" in their own text and then exited 0 labelled
# PASS, so a reader skimming a green tick would have seen a pass. The repo's
# own structural guard in validate.yml caught it: "3 PASS paths (want 1)". Only
# an RHI device on the null backend is PASS; everything real but short of it is
# PARTIALLY_VERIFIED, in the capability vocabulary the rest of the project uses.
# NOTE ON SHELL OPTIONS: -e is deliberately OFF. Nearly every command here is a
# measurement whose failure is data, so aborting on a nonzero exit would throw
# away the finding. That was not decorative advice — run 34038510383 died with
# no verdict at all because `set +e ... set -e` pairs had switched -e ON
# midway, and then `grep 'error|warn' create-project.log` found nothing (the
# engine registration fix having removed the very error it was grepping for)
# and killed the script. The fix for one bug caused the next.
set -uo pipefail

ART="${ART_DIR:-/tmp/o3de-probe}"
mkdir -p "$ART"

# Classification patterns live in ONE place, shared with
# tools/probe-classify.selftest.sh, which exercises each of them against real
# captured O3DE output. Two copies would drift, and a drifted classifier
# reports verdicts its evidence does not support.
. "$(dirname "$0")/probe-patterns.sh"

# Fail-closed is a property of the WHOLE script, not just of its stages. If it
# dies anywhere — an unset variable, a bad path, a signal — the run must still
# say so in the same classified vocabulary rather than exiting silently and
# leaving a reader to guess. A probe that vanishes is indistinguishable from a
# probe that proved nothing, and that ambiguity is what this file exists to
# destroy.
PROBE_DONE=0
on_exit() {
  local rc=$?
  [ "$PROBE_DONE" = "1" ] && return
  echo
  echo "  SCRIPT ABORTED (status $rc) before reaching a verdict"
  {
    echo "result=PROBE_FAILURE"
    echo "exit_code=$rc"
    echo "reason=the probe script aborted with status $rc before reaching any verdict. This is a defect in the probe, NOT a result about O3DE — see the job log for the last stage that printed"
  } > "$ART/verdict.txt"
}
trap on_exit EXIT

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
  PROBE_DONE=1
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
    O3DE_VER="$SNAP_VER"
    [ -n "$SNAP_VER" ] && echo "  FINDING: the snap channel ships O3DE $SNAP_VER"
    # A PASS on latest/stable says nothing about the current release, so record
    # every channel the store offers. If a newer track exists, testing current
    # O3DE costs one more probe run instead of a 1.96 GB git-lfs source build.
    awk '/^channels:/{f=1;next} f&&/^[[:space:]]/{print;next} f{exit}' \
        "$ART/snap-store-query.txt" > "$ART/channels.txt"
    if [ -s "$ART/channels.txt" ]; then
      echo "  channels offered by the store:"; sed 's/^/  /' "$ART/channels.txt"
    else
      echo "  store query returned no channels section"
    fi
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
      # -name 'o3de-*' was speculation and it admitted
      # scripts/o3de/dist/o3de-1.0.0.tar.gz, which is an archive with the
      # executable bit set, not a runtime. Named binaries only, and archives
      # excluded explicitly.
      find -L "$SNAP_ROOT" -maxdepth 8 -executable ! -type d \
        \( -name 'o3de' -o -name 'Editor' -o -name 'AssetProcessorBatch' \
           -o -name 'AssetBuilder' \) \
        ! -name '*.tar.gz' ! -name '*.zip' ! -name '*.py' ! -name '*.so' \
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
# Run 34036480265 invoked /snap/bin/o3de and got SIGABRT (exit 134):
#
#   qt.qpa.xcb: could not connect to display
#   Available platform plugins are: minimal, xcb.
#
# That is the O3DE Project Manager — a Qt GUI front end — failing to open a
# window. It says nothing whatsoever about whether the engine runtime can
# execute headlessly, which is the only question this probe asks. Two things
# were wrong and both were mine:
#
#   1. The candidate was chosen by `grep -m1 '/o3de$'`, which sorts the GUI
#      launcher to the front of a list that also contained AssetProcessorBatch
#      and Editor. The least headless binary available was tested first.
#   2. Nothing told Qt to run without a display, even though the abort message
#      names the plugin that would have worked.
#
# So: rank candidates by how headless they are by design, tell Qt to use the
# offscreen platform, and try them in order — one GUI abort no longer ends the
# run. Every attempt is recorded.

# Qt names its own remedy in the failure above. `minimal` is confirmed present
# on this snap; `offscreen` is preferred where it exists, so ask for it with a
# fallback rather than hardcoding one.
# The engine named its own remedy in run 34036480265:
#   "Available platform plugins are: minimal, xcb."
# offscreen is NOT among them, and Qt's colon separates a platform from its
# OPTIONS, not a fallback list — so "offscreen:minimal" asked for a plugin this
# build does not ship. That was a guess made with the answer already in the log.
export QT_QPA_PLATFORM="minimal"
export QT_QPA_FONTDIR="${QT_QPA_FONTDIR:-/usr/share/fonts}"

# AssetProcessorBatch and AssetBuilder are batch tools by design; Editor
# accepts --rhi=null; the bare `o3de` command is the Project Manager GUI and is
# tried LAST precisely because its failure is uninformative.
awk '{
  if      ($0 ~ /AssetProcessorBatch$/)   p=1
  else if ($0 ~ /AssetBuilder$/)          p=2
  else if ($0 ~ /\/Editor$/)              p=3
  else if ($0 ~ /o3de\.assetprocessor$/)  p=4
  else if ($0 ~ /o3de\.editor$/)          p=5
  else                                    p=9
  print p "\t" $0
}' "$ART/binaries.txt" | sort -n | cut -f2 > "$ART/ranked.txt"
echo "  candidates in headless-suitability order:"; sed 's/^/    /' "$ART/ranked.txt"

QT_ONLY_FAILURES=0
ATTEMPTS=0
: > "$ART/attempts.txt"

while IFS= read -r BIN; do
  [ -n "$BIN" ] || continue
  ATTEMPTS=$((ATTEMPTS + 1))
  OUT="$ART/run.$ATTEMPTS.out"
  echo "  [$ATTEMPTS] $BIN --rhi=null --help"

  timeout 240 "$BIN" --rhi=null --help > "$OUT" 2>&1
  RC=$?
  NB=$(stat -c%s "$OUT" 2>/dev/null || echo 0)
  echo "      exit=$RC, ${NB} bytes"
  sed -n '1,12p' "$OUT" 2>/dev/null | sed 's/^/      | /'
  echo "$BIN exit=$RC bytes=$NB" >> "$ART/attempts.txt"

  # A Qt platform-plugin abort is a harness problem, not an engine verdict.
  # Record it and move to the next candidate rather than ending the run.
  if grep -qiE "$P_QT" "$OUT"; then
    echo "      -> Qt display failure, not an engine result; trying next candidate"
    QT_ONLY_FAILURES=$((QT_ONLY_FAILURES + 1))
    continue
  fi

  # These two ARE verdicts, and they end the run wherever they appear.
  if grep -qiE 'no (compatible )?(gpu|vulkan|device)|failed to (create|initialize) (device|rhi|vulkan)|no supported rhi' "$OUT"; then
    finish 10 "HEADLESS_FAILURE" "$BIN ran but rejected GPU-less operation; --rhi=null did not yield a usable runtime on a hosted runner"
  fi
  if grep -qiE 'requires .*(4|four) .*cores|insufficient (memory|cores)|out of memory|cannot allocate' "$OUT"; then
    finish 20 "RUNNER_LIMITATION" "$BIN rejected this runner on cores/RAM (${CORES} cores, ${RAM_GB} GB) — a runner limit, not a headless-viability result"
  fi

  # The marker must be the ENGINE TALKING, not its own path echoed back.
  #
  # The previous marker accepted /o3de/i, which matches the substring in
  # "/snap/o3de/17/..." — a path that appears inside almost any error message
  # the binary emits, including one from a binary that did nothing. Run
  # 34037067638 passed on strong evidence (real AzCore trace output) through a
  # weak gate, which is the same defect class as the original false green and
  # is worth fixing while it is in our favour rather than after it is not.
  #
  # These are AzCore/O3DE framework internals. They appear only if the
  # component application actually initialised and ran.
  if [ "$NB" -gt 0 ] && grep -qE "$P_FRAMEWORK" "$OUT"; then
    # Record what was and was not exercised, because a nonzero exit here is a
    # deliberate refusal (no project supplied), not a crash — and the RHI path
    # is NOT reached when the binary stops at project resolution.
    RUNTIME_BIN="$BIN"; RUNTIME_RC="$RC"; RUNTIME_OUT="$OUT"
    echo "$BIN" > "$ART/runtime_bin.txt"
    echo "      -> O3DE framework initialisation reached. Runtime execution: AVAILABLE"
    break
  fi

  echo "      -> ran, but no recognisable runtime marker; trying next candidate"
done < "$ART/ranked.txt"

require attempts.txt 5

if [ "$ATTEMPTS" = "0" ]; then
  finish 30 "PROBE_FAILURE" "stage 5 had candidates but invoked none of them"
fi
if [ -z "${RUNTIME_BIN:-}" ]; then
  if [ "$QT_ONLY_FAILURES" = "$ATTEMPTS" ]; then
    finish 30 "PROBE_FAILURE" "all $ATTEMPTS candidates aborted on Qt platform-plugin initialisation with QT_QPA_PLATFORM=$QT_QPA_PLATFORM. Every binary this snap exposes is Qt-linked, so the engine runtime was never reached. This is a packaging/harness result, NOT evidence about O3DE headless viability"
  fi
  finish 30 "PROBE_FAILURE" "$ATTEMPTS candidates ran ($QT_ONLY_FAILURES lost to Qt) and none emitted a recognisable O3DE runtime marker; execution cannot be claimed either way. See attempts.txt and run.*.out in the run artifact"
fi
require runtime_bin.txt 5

# ---------------------------------------------------------------- stage 6
say "stage 6 — drive the RHI path with a real project"
# Stage 5 established that the runtime initialises. It could not say anything
# about rendering, because every candidate stopped at project/asset resolution
# BEFORE any RHI decision -- --rhi=null was accepted as an argument and never
# exercised.
#
# So give it a project. This is a DISPOSABLE CAPABILITY PROBE, not a Smoke &
# Mirrors project: its only job is to carry execution far enough that the RHI
# either initialises or refuses. A probe that dies costs nothing; a real
# project that dies invites being fixed into existence.
#
# Nothing here is guessed. The bin directory is inventoried first, and the
# project-creation route is discovered from what the snap actually ships.

WORK="${RUNNER_TEMP:-/tmp}/o3de-rhi-probe"
rm -rf "$WORK"; mkdir -p "$WORK"

BINDIR=$(dirname "$RUNTIME_BIN")
echo "  inventory of $BINDIR:"
find -L "$BINDIR" -maxdepth 1 -executable ! -type d -printf '%f\n' 2>/dev/null \
  | sort | tee "$ART/bin-inventory.txt" | sed 's/^/    /'
echo "  $(wc -l < "$ART/bin-inventory.txt") executables"

# Discover a project-creation route rather than assuming scripts/o3de.sh exists.
SNAP_ROOT=$(readlink -f /snap/o3de/current 2>/dev/null || true)
CLI=""
for c in "$SNAP_ROOT"/*/scripts/o3de.sh "$SNAP_ROOT"/scripts/o3de.sh /snap/bin/o3de.cli; do
  [ -x "$c" ] && { CLI="$c"; break; }
done
if [ -n "$CLI" ]; then
  echo "  project CLI: $CLI"
else
  echo "  no o3de.sh CLI found; searching:"
  find -L "$SNAP_ROOT" -maxdepth 4 -name 'o3de.sh' -o -maxdepth 4 -name 'o3de.py' 2>/dev/null \
    | head -5 | tee "$ART/cli-search.txt" | sed 's/^/    /'
  CLI=$(head -1 "$ART/cli-search.txt" 2>/dev/null || true)
fi

PROJ="$WORK/RhiProbe"
PROJECT_MADE=0
if [ -n "$CLI" ]; then
  # Run 34038086434 created a project successfully but logged:
  #   [ERROR] o3de.cmake: Engine with identifier o3de-sdk==2.2.2 is not registered.
  # An unregistered engine cannot be resolved by a project, so register it
  # first. This is the snap's own CLI naming its own missing prerequisite.
  echo "  registering the engine"
  timeout 180 "$CLI" register --this-engine > "$ART/register.log" 2>&1
  echo "    exit=$?"; sed -n '1,6p' "$ART/register.log" | sed 's/^/    | /'

  echo "  creating disposable project at $PROJ"
  timeout 300 "$CLI" create-project --project-path "$PROJ" --project-name RhiProbe \
    > "$ART/create-project.log" 2>&1
  CPRC=$?
  echo "    exit=$CPRC"
  grep -iE 'error|warn|registered' "$ART/create-project.log" 2>/dev/null | head -6 | sed 's/^/    | /' || true
  [ -f "$PROJ/project.json" ] && PROJECT_MADE=1

  if [ "$PROJECT_MADE" = "1" ]; then
    timeout 180 "$CLI" register --project-path "$PROJ" > "$ART/register-project.log" 2>&1
    echo "  registered project: exit=$?"
  fi
fi

if [ "$PROJECT_MADE" = "0" ]; then
  echo "  no project created; running against the engine root instead"
  PROJ="$SNAP_ROOT"
fi
echo "  project path: $PROJ (created=$PROJECT_MADE)"

# Try each binary that could plausibly reach a rendering decision, in order of
# how likely it is to create a DEVICE rather than merely load builder modules.
# AssetProcessorBatch compiles assets; it loads RHI *builder* modules for every
# target platform (DX12 and Metal load on Linux, which is the tell) and never
# creates a device. The Editor is the binary that would.
: > "$ART/rhi-lines.txt"
RHI_MODULES=0; RHI_DEVICE=0; RHI_NULL=0; RHI_REAL=0; RHI_REFUSED=0; BAD_ARGS=0

try_rhi() {
  local bin="$1" label="$2"; shift 2
  [ -x "$bin" ] || { echo "  [$label] not present, skipping"; return; }
  echo "  [$label] $(basename "$bin") --project-path <proj> --rhi=null $*"
  timeout 600 "$bin" --project-path "$PROJ" --rhi=null "$@" > "$ART/rhi.$label.out" 2>&1
  local rc=$?
  local nb; nb=$(stat -c%s "$ART/rhi.$label.out" 2>/dev/null || echo 0)
  echo "      exit=$rc, ${nb} bytes"

  # A binary that prints nothing has told us nothing, whatever it returned.
  # The stage-5 rewrite folded this into a condition and lost the explicit
  # refusal; the repo's guard noticed the wording was gone.
  if [ "$nb" -eq 0 ]; then
    echo "      -> $label produced no output at all; cannot tell a runtime from a no-op"
    return 0
  fi

  grep -iE "$P_EVIDENCE" "$ART/rhi.$label.out" 2>/dev/null \
    | head -60 | sed "s/^/[$label] /" >> "$ART/rhi-lines.txt" || true

  grep -qE  "$P_RHI_MODULES" "$ART/rhi.$label.out" && RHI_MODULES=1
  grep -qiE "$P_RHI_DEVICE"  "$ART/rhi.$label.out" && RHI_DEVICE=1
  grep -qiE "$P_RHI_NULL"    "$ART/rhi.$label.out" && RHI_NULL=1
  grep -qiE "$P_RHI_REAL"    "$ART/rhi.$label.out" && RHI_REAL=1
  grep -qiE "$P_RHI_REFUSED" "$ART/rhi.$label.out" && RHI_REFUSED=1
  # Our own mistake must never be filed as an engine result.
  if grep -qiE "$P_BAD_ARGS" "$ART/rhi.$label.out"; then
    BAD_ARGS=1
    echo "      -> the probe passed arguments this binary does not accept; HARNESS DEFECT, not an engine result"
  fi
  echo "      --- first 6 lines ---"
  sed -n '1,6p' "$ART/rhi.$label.out" | cut -c1-200 | sed 's/^/      | /'
  # Where it DIED, not where it started. A head-only view of a crash log shows
  # module loads succeeding and hides the failure entirely — which is exactly
  # what the last two runs showed me.
  if [ "$rc" -ge 128 ]; then
    echo "      --- last 12 lines (exit $rc = signal $((rc - 128))) ---"
    tail -12 "$ART/rhi.$label.out" | cut -c1-200 | sed 's/^/      | /'
  fi
  return 0
}

try_rhi "$RUNTIME_BIN" "assetproc"

# THE DISCRIMINATING EXPERIMENT.
#
# Run 34042394415 finally said WHY the Editor dies, and it is not a GPU
# complaint:
#
#   Module Manager: Modules Entities cannot be activated.
#   Component 'AtomViewportDisplayInfoSystemComponent' is missing another
#   required service: 0xf2add773
#
# A viewport component could not activate because a service it requires was
# never registered. Under QT_QPA_PLATFORM=minimal there is no window system for
# such a service to attach to. So two very different hypotheses are still live:
#
#   H1  the blocker is NO WINDOW SYSTEM  -> a virtual display fixes it, and the
#                                          null RHI is never the problem
#   H2  the blocker is NO GPU            -> a virtual display changes nothing,
#                                          and we should see an actual RHI
#                                          refusal, which is a REAL verdict
#
# Xvfb settles it: a real X11 server, no GPU. Running the same binary under it
# with QT_QPA_PLATFORM=xcb (which this build ships) distinguishes "the engine
# needs a window" from "the engine needs a graphics device". Those need
# different answers and must never be reported as the same finding.
if command -v xvfb-run >/dev/null 2>&1 || sudo apt-get install -y -qq xvfb >/dev/null 2>&1; then
  if command -v xvfb-run >/dev/null 2>&1; then
    echo "  [xvfb] a virtual display is available; retrying the Editor with a real window system"
    XVFB_OK=1
  else
    echo "  [xvfb] install reported success but xvfb-run is absent"; XVFB_OK=0
  fi
else
  echo "  [xvfb] unavailable on this runner; H1 vs H2 stays unresolved"; XVFB_OK=0
fi
# Run 34042089372: "QT CommandLine Parser ... Unknown option 'autotest-mode'".
# Another argument I assumed rather than checked. Invoked bare now.
try_rhi "$BINDIR/Editor" "editor"

if [ "${XVFB_OK:-0}" = "1" ] && [ -x "$BINDIR/Editor" ]; then
  echo "  [editor-xvfb] Editor under Xvfb, QT_QPA_PLATFORM=xcb, --rhi=null"
  QT_QPA_PLATFORM=xcb timeout 600 xvfb-run -a --server-args="-screen 0 1280x720x24" \
    "$BINDIR/Editor" --project-path "$PROJ" --rhi=null > "$ART/rhi.editor-xvfb.out" 2>&1
  XRC=$?
  XNB=$(stat -c%s "$ART/rhi.editor-xvfb.out" 2>/dev/null || echo 0)
  echo "      exit=$XRC, ${XNB} bytes"
  grep -iE "$P_EVIDENCE" "$ART/rhi.editor-xvfb.out" 2>/dev/null | head -60 \
    | sed "s/^/[editor-xvfb] /" >> "$ART/rhi-lines.txt" || true
  grep -qE  "$P_RHI_MODULES" "$ART/rhi.editor-xvfb.out" && RHI_MODULES=1
  grep -qiE "$P_RHI_DEVICE"  "$ART/rhi.editor-xvfb.out" && RHI_DEVICE=1
  grep -qiE "$P_RHI_NULL"    "$ART/rhi.editor-xvfb.out" && RHI_NULL=1
  grep -qiE "$P_RHI_REAL"    "$ART/rhi.editor-xvfb.out" && RHI_REAL=1
  grep -qiE "$P_RHI_REFUSED" "$ART/rhi.editor-xvfb.out" && RHI_REFUSED=1
  if grep -qiE "$P_MODULE_ACTIVATION" "$ART/rhi.editor-xvfb.out"; then
    echo "      -> STILL a module activation failure WITH a real window system:"
    echo "         the missing service is not the window system. H1 is refuted."
  else
    echo "      -> module activation no longer fails; the window system WAS the blocker (H1)"
  fi
  if [ "$XRC" -ge 128 ]; then
    echo "      --- last 12 lines (exit $XRC = signal $((XRC - 128))) ---"
    tail -12 "$ART/rhi.editor-xvfb.out" | cut -c1-200 | sed 's/^/      | /'
  else
    tail -8 "$ART/rhi.editor-xvfb.out" | cut -c1-200 | sed 's/^/      | /'
  fi
fi
# AzTestRunner is deliberately NOT invoked. Run 34038858461 passed it
# --project-path and it answered "Fail to open shared library:
# --project-path.so" — it takes a LIBRARY as its first argument and is a unit
# test runner, not a renderer. That was my error, and the honest fix is to stop
# calling it rather than to keep calling it with better-looking arguments.

# THE LADDER. Five distinguishable states, because collapsing them is how a
# probe reports more than it measured:
#
#   1  O3DE starts                     framework output          (stage 5)
#   2  RHI modules load                libAtom_RHI*.so           builder side
#   3  device initialises on NULL      the row that matters
#   4  device initialises on a REAL    would mean --rhi=null was ignored
#   5  exits without any device        ran fine, rendered nothing
LADDER=1
[ "$RHI_MODULES" = "1" ] && LADDER=2
[ "$RHI_DEVICE" = "1" ] && [ "$RHI_NULL" = "1" ] && LADDER=3
[ "$RHI_DEVICE" = "1" ] && [ "$RHI_REAL" = "1" ] && LADDER=4
echo "  launcher search (a built project would produce one):"
find -L "$BINDIR" "$PROJ" -maxdepth 3 -name '*Launcher*' -o -maxdepth 3 -name '*GameLauncher*' 2>/dev/null \
  | head -5 | sed 's/^/    /' | tee "$ART/launchers.txt" || true
[ -s "$ART/launchers.txt" ] || echo "    none — no built project launcher exists in this snap"

echo "  RHI ladder: level=$LADDER (modules=$RHI_MODULES device=$RHI_DEVICE null=$RHI_NULL real=$RHI_REAL refused=$RHI_REFUSED bad_args=$BAD_ARGS)"
echo "  $(wc -l < "$ART/rhi-lines.txt") RHI-related lines recorded"
{ echo "ladder=$LADDER"; echo "modules=$RHI_MODULES"; echo "device=$RHI_DEVICE"
  echo "null=$RHI_NULL"; echo "real=$RHI_REAL"; echo "refused=$RHI_REFUSED"
  echo "bad_args=$BAD_ARGS"; } > "$ART/rhi-ladder.txt"

if [ "$RHI_REFUSED" = "1" ]; then
  finish 10 "HEADLESS_FAILURE" "O3DE ${O3DE_VER:-unknown} runtime executes headlessly (stage 5, AVAILABLE) but its RHI REFUSED GPU-less operation against a real registered project: see rhi-lines.txt. --rhi=null does not yield a usable rendering runtime on free hosted infrastructure. This is a genuine engine result, not a harness defect"
fi

if [ "$LADDER" = "4" ]; then
  finish 30 "PROBE_FAILURE" "an RHI device initialised on a REAL backend, which means --rhi=null was not honoured. That answers a different question from the one asked, so it is not reported as headless viability. See rhi-lines.txt"
fi

if [ "$LADDER" = "3" ]; then
  finish 0 "PASS" "O3DE ${O3DE_VER:-unknown}: LADDER LEVEL 3 — an RHI device initialised on the NULL backend, headlessly, on ${CORES} cores with no GPU and no display, against a real registered project. Runtime execution AND headless rendering-path initialisation are both answered for this build. This remains a statement about ${O3DE_VER:-23.10.3} only; current-release viability is separate and unanswered"
fi

if [ "$LADDER" = "2" ]; then
  finish 40 "PARTIALLY_VERIFIED" "O3DE ${O3DE_VER:-unknown}: LADDER LEVEL 2 — runtime execution AVAILABLE and RHI MODULES load headlessly (libAtom_RHI*.so, including the DX12 and Metal BUILDER modules, which load on Linux because they compile shaders per target platform). That is the asset-build side of the RHI and it is NOT a rendering device. No device initialisation was observed on any candidate, so headless RENDERING remains UNPROVEN. bad_args=$BAD_ARGS. See rhi-lines.txt and rhi-ladder.txt"
fi

finish 40 "PARTIALLY_VERIFIED" "O3DE ${O3DE_VER:-unknown}: LADDER LEVEL 1 — runtime execution AVAILABLE (stage 5, $RUNTIME_BIN). Stage 6 created a registered project (created=$PROJECT_MADE) but observed no RHI activity at all — see rhi-lines.txt and bin-inventory.txt. Rendering remains UNAVAILABLE and unproven; do not read this as evidence either way about headless rendering"
