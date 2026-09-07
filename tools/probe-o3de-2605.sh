#!/usr/bin/env bash
# O3DE 2605.0 SOURCE-BUILD PROBE — fail-fast, budgeted, terminating.
#
# This answers the ONE question the 23.10.3 line could not, and it carries both
# remaining O3DE rows:
#
#   Can the CURRENT O3DE release be built and executed inside the execution
#   envelope actually available to this project?
#
# What is already established, and is NOT re-litigated here:
#
#   23.10.3 acquisition            AVAILABLE   snap, 4.74 GB, 419s, no account
#   23.10.3 runtime execution      AVAILABLE   AzCore internals, 2 cores, no display
#   23.10.3 RHI modules load       AVAILABLE   libAtom_RHI*.so
#   23.10.3 RHI device headless    UNAVAILABLE ladder level 2; cause known
#   H1 (no window system)          REFUTED     identical failure under Xvfb
#   H2 (no GPU)                    UNSUPPORTED no RHI refusal was ever emitted
#   every snap channel             rev 17      no newer prebuilt route exists
#
# ── THE TERMINATION RULE ───────────────────────────────────────────────────
#
#   If O3DE 2605 cannot produce a reproducible runtime-capable build within a
#   single GitHub-hosted job, the current free infrastructure is insufficient
#   and THE O3DE LINE STOPS THERE.
#
#   No automatic retry. No "maybe another six hours". No escalating build
#   tricks whose only purpose is keeping the hypothesis alive.
#
# That rule is enforced here in code rather than stated in prose, because a
# rule that lives only in a document is a rule that gets argued with at 5h50m.
# BUDGET_S below is the whole of it: crossing it ends the run with a terminal
# verdict, whatever checkpoint is in flight.
#
# A negative result is a RESULT. "The open-source engine route was
# experimentally evaluated and current O3DE cannot be reached within the
# available execution envelope" answers issue #1. It is not a failure to
# measure, and it must not be reported as one.
#
# Exit codes, same vocabulary as the 23.10.3 probe:
#   0   PASS                 a 2605 build ran and reached the RHI experiment
#   10  HEADLESS_FAILURE     it ran and refused GPU-less operation
#   20  RUNNER_LIMITATION    time, disk or memory ran out — the envelope, measured
#   30  PROBE_FAILURE        a checkpoint could not be proven either way
#   40  PARTIALLY_VERIFIED   real progress, short of the gate
set -uo pipefail

ART="${ART_DIR:-/tmp/o3de-2605}"
mkdir -p "$ART"
. "$(dirname "$0")/probe-patterns.sh"

T0=$(date +%s)
# GitHub-hosted jobs are capped at 6h. Stop at 5h20m so the verdict, the
# capability table and the artifact upload are never the thing that gets cut
# off — a run that proves something and cannot say so has proved nothing.
BUDGET_S=${BUDGET_S:-19200}

elapsed()  { echo $(( $(date +%s) - T0 )); }
hms()      { printf '%dh%02dm%02ds' $(( $1/3600 )) $(( ($1%3600)/60 )) $(( $1%60 )); }
say()      { printf '\n== %s == [t+%s]\n' "$1" "$(hms "$(elapsed)")"; }
avail_gb() { echo $(( $(df --output=avail -k / | tail -1) / 1024 / 1024 )); }

# ── machine-readable capability table ──────────────────────────────────────
# One row per capability, written as it is decided rather than at the end, so a
# run killed mid-flight still leaves everything it had actually established.
: > "$ART/capabilities.env"
CAPS=(acquire configure build register runtime_test rhi_experiment)
for c in "${CAPS[@]}"; do echo "$c=UNAVAILABLE" >> "$ART/capabilities.env"; done

cap() { # <name> <UNAVAILABLE|PARTIALLY_VERIFIED|AVAILABLE> <evidence>
  local name="$1" state="$2" ev="${3:-}"
  local tmp; tmp=$(mktemp)
  grep -v "^$name=" "$ART/capabilities.env" > "$tmp" 2>/dev/null || true
  echo "$name=$state" >> "$tmp"
  sort "$tmp" > "$ART/capabilities.env"; rm -f "$tmp"
  printf '  CAPABILITY %-16s %-19s %s\n' "$name" "$state" "$ev"
  echo "$name|$state|$(elapsed)|$ev" >> "$ART/capability-log.txt"
}

PROBE_DONE=0
finish() {
  local rc="$1" label="$2" why="$3"
  PROBE_DONE=1
  local e; e=$(elapsed)
  say "verdict"
  df -h / | tail -1
  printf '\n  RESULT: %s\n  ELAPSED: %s of %s budget\n  WHY:    %s\n' \
    "$label" "$(hms "$e")" "$(hms "$BUDGET_S")" "$why"
  echo
  echo "  capability table:"
  sed 's/^/    /' "$ART/capabilities.env"
  {
    echo "result=$label"; echo "exit_code=$rc"
    echo "elapsed_s=$e"; echo "budget_s=$BUDGET_S"
    echo "reason=$why"
  } > "$ART/verdict.txt"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    { echo "### O3DE 2605 source probe: $label"
      echo; echo "$why"; echo
      echo '```'; cat "$ART/capabilities.env"; echo '```'
    } >> "$GITHUB_STEP_SUMMARY"
  fi
  exit "$rc"
}

# Fail-closed for the whole script, as the 23.10.3 probe learned the hard way:
# it once died with no verdict at all, which is indistinguishable from having
# proved nothing.
on_exit() {
  local rc=$?
  [ "$PROBE_DONE" = "1" ] && return
  echo; echo "  SCRIPT ABORTED (status $rc) before reaching a verdict"
  { echo "result=PROBE_FAILURE"; echo "exit_code=$rc"; echo "elapsed_s=$(elapsed)"
    echo "reason=the probe script aborted with status $rc before reaching any verdict. A defect in the probe, NOT a result about O3DE"
  } > "$ART/verdict.txt"
}
trap on_exit EXIT

# THE TERMINATION RULE, in code. Called before every expensive checkpoint.
budget() {
  local next="$1" e; e=$(elapsed)
  if [ "$e" -ge "$BUDGET_S" ]; then
    finish 20 "RUNNER_LIMITATION" "the budget of $(hms "$BUDGET_S") was exhausted before '$next' could start. Per the termination rule this run is NOT retried and the O3DE line stops here: current O3DE cannot be built and executed within the execution envelope available to this project. That is an answer to issue #1, not a failure to measure. See capabilities.env for everything that WAS established"
  fi
  echo "  [budget] $(hms "$e") used, $(hms $(( BUDGET_S - e ))) left before '$next'"
}

# Disk is the other hard envelope, and it is likelier to bind than time.
disk() {
  local need="$1" what="$2" have; have=$(avail_gb)
  echo "  [disk] ${have} GB free, ${need} GB wanted for $what"
  if [ "$have" -lt "$need" ]; then
    finish 20 "RUNNER_LIMITATION" "only ${have} GB free, ${need} GB needed for $what. Disk, not time, is the binding constraint on this runner. Termination rule applies: no retry, no cleanup escalation to keep the hypothesis alive"
  fi
}

# Sourcing hook for the self-test: define the machinery, run no checkpoints.
# The termination rule and the capability table are the parts most worth
# testing and the parts a six-hour run is the worst place to discover broken.
if [ -n "${PROBE_LIB_ONLY:-}" ]; then trap - EXIT; return 0 2>/dev/null || exit 0; fi

# ─────────────────────────────────────────────────── checkpoint 0 — capacity
say "checkpoint 0 — the envelope, measured before anything is spent"
CORES=$(nproc); RAM_GB=$(free -g | awk '/^Mem:/{print $2}')
echo "  cores=$CORES ram=${RAM_GB}GB"
df -h / | tail -1
# The 23.10.3 probe freed 23 GB this way; the same reclaim is needed here and
# more, since a source build is the largest thing this repo has ever attempted
# on free infrastructure.
sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc \
            /usr/local/share/boost /usr/share/swift "$AGENT_TOOLSDIRECTORY" 2>/dev/null || true
sudo apt-get clean 2>/dev/null || true
echo "  reclaimed; now $(avail_gb) GB free"
{ echo "cores=$CORES"; echo "ram_gb=$RAM_GB"; echo "disk_gb=$(avail_gb)"; } > "$ART/capacity.env"

# ──────────────────────────────────────────────────── checkpoint 1 — acquire
say "checkpoint 1 — acquire O3DE 2605.0 source"
budget "acquire"
disk 25 "the source tree plus a build directory"

REL="2605.0"
# Ask the GitHub API which asset actually exists rather than composing a URL
# and hoping. Composing URLs is what produced four 403s and a wrong conclusion
# about O3DE having an apt repository.
curl -sfL --max-time 120 "https://api.github.com/repos/o3de/o3de/releases/tags/$REL" \
  > "$ART/release.json" 2>/dev/null
if [ ! -s "$ART/release.json" ]; then
  finish 30 "PROBE_FAILURE" "the GitHub release metadata for $REL could not be fetched, so acquisition could not even be attempted. Nothing about O3DE follows from this"
fi
python3 - "$ART/release.json" "$ART/asset.txt" <<'PYX'
import json, sys
rel = json.load(open(sys.argv[1]))
best = None
for a in rel.get('assets', []):
    n = a['name']
    if n.endswith('.tar.gz') and 'lfs' in n:
        if best is None or a['size'] > best['size']:
            best = a
    print(f"  asset  {n:34s} {a['size']/1e9:5.2f} GB")
if best:
    open(sys.argv[2], 'w').write(f"{best['browser_download_url']}\n{best['size']}\n")
    print(f"  chosen {best['name']} ({best['size']/1e9:.2f} GB)")
else:
    print("  NO .tar.gz LFS ASSET FOUND")
PYX
if [ ! -s "$ART/asset.txt" ]; then
  finish 30 "PROBE_FAILURE" "release $REL exposes no git-lfs .tar.gz source asset, so the documented source route does not exist as expected. This is a finding about the release, and acquisition was never attempted"
fi
URL=$(head -1 "$ART/asset.txt"); WANT=$(sed -n 2p "$ART/asset.txt")

budget "download"
t=$(date +%s)
curl -fL --retry 2 --max-time 3600 -o "$ART/o3de-src.tar.gz" "$URL"
GOT=$(stat -c%s "$ART/o3de-src.tar.gz" 2>/dev/null || echo 0)
echo "  downloaded $((GOT/1024/1024)) MB in $(( $(date +%s) - t ))s (expected $((WANT/1024/1024)) MB)"
# A cached error page, a truncated transfer and a real archive all look alike
# to curl. Size against the API's own figure catches all three.
if [ "$GOT" -lt $(( WANT * 9 / 10 )) ]; then
  finish 30 "PROBE_FAILURE" "downloaded ${GOT} bytes but the release metadata says ${WANT}; a truncated transfer or an error page rather than the source archive"
fi
cap acquire AVAILABLE "$((GOT/1024/1024)) MB in $(( $(date +%s) - t ))s from the release asset"

budget "extract"
SRC="${RUNNER_TEMP:-/tmp}/o3de-src"
mkdir -p "$SRC"
tar xzf "$ART/o3de-src.tar.gz" -C "$SRC" --strip-components=1 2>"$ART/extract.err" || {
  tail -5 "$ART/extract.err" | sed 's/^/    /'
  finish 30 "PROBE_FAILURE" "the source archive downloaded intact but did not extract; see extract.err"
}
[ -f "$SRC/CMakeLists.txt" ] || finish 30 "PROBE_FAILURE" "extraction produced no CMakeLists.txt at the tree root, so this is not an O3DE source tree in the shape the build expects"
echo "  extracted to $SRC ($(du -sh "$SRC" 2>/dev/null | cut -f1)), $(avail_gb) GB free"

# ────────────────────────────────────────────────── checkpoint 2 — configure
say "checkpoint 2 — configure"
budget "configure"
disk 20 "the CMake build tree"

# Build dependencies, from O3DE's own documented Linux prerequisites.
sudo apt-get update -qq 2>/dev/null || true
sudo apt-get install -y -qq cmake ninja-build clang libglu1-mesa-dev \
  libxcb-xinerama0 libxcb-xinput0 libfontconfig1-dev libcurl4-openssl-dev \
  libsdl2-dev zlib1g-dev mesa-common-dev libunwind-dev libzstd-dev \
  > "$ART/deps.log" 2>&1 || echo "  (some dependencies failed; see deps.log)"
echo "  cmake $(cmake --version 2>/dev/null | head -1 | awk '{print $3}'), $(clang --version 2>/dev/null | head -1)"

BUILD="$SRC/build/linux"
t=$(date +%s)
# AutomatedTesting is O3DE's own in-tree project. Using it rather than a
# hand-made one keeps this a measurement of the ENGINE rather than of my
# ability to author a project, and it is the smallest tree that yields a
# GameLauncher — the binary the 23.10.3 line proved we need and could not get.
cmake -B "$BUILD" -S "$SRC" -G Ninja \
  -DLY_3RDPARTY_PATH="$SRC/3rdParty" \
  -DLY_PROJECTS=AutomatedTesting \
  -DCMAKE_BUILD_TYPE=profile \
  -DLY_UNITY_BUILD=ON \
  > "$ART/configure.log" 2>&1
CRC=$?
CT=$(( $(date +%s) - t ))
echo "  exit=$CRC in $(hms $CT)"
tail -15 "$ART/configure.log" | cut -c1-200 | sed 's/^/    | /'
if [ "$CRC" -ne 0 ]; then
  # Distinguish "we lack a prerequisite" from "O3DE cannot configure here".
  if grep -qiE 'could not find|missing.*required|no cmake_cxx_compiler|unable to find' "$ART/configure.log"; then
    finish 40 "PARTIALLY_VERIFIED" "acquisition AVAILABLE; configure failed on a missing prerequisite after $(hms $CT). See configure.log — this names a dependency gap on the runner image, which is a narrower finding than 'O3DE cannot be configured on free infrastructure' and must not be reported as the latter"
  fi
  finish 40 "PARTIALLY_VERIFIED" "acquisition AVAILABLE; CMake configure failed (exit $CRC) after $(hms $CT) for a reason that is not a missing prerequisite. See configure.log"
fi
cap configure AVAILABLE "cmake+ninja configured AutomatedTesting in $(hms $CT)"
echo "$CT" > "$ART/configure_seconds.txt"

# ────────────────────────────────────────────────────── checkpoint 3 — build
say "checkpoint 3 — build the smallest runtime-capable target set"
budget "build"
disk 30 "compiled objects and link output"

# DISCOVER the targets rather than assuming their names. Hardcoding
# "AutomatedTesting.GameLauncher" would be the same mistake that cost the
# 23.10.3 line four runs: --autotest-mode, offscreen:minimal and
# `AzTestRunner --project-path` were all plausible-looking strings invented
# instead of asked for. A wrong target name here would waste five hours and
# report nothing about O3DE.
ninja -C "$BUILD" -t targets all 2>/dev/null | cut -d: -f1 | sort -u > "$ART/all-targets.txt" || true
if [ ! -s "$ART/all-targets.txt" ]; then
  cmake --build "$BUILD" --target help 2>/dev/null | sed 's/^\.\.\. //' | sort -u > "$ART/all-targets.txt" || true
fi
echo "  $(wc -l < "$ART/all-targets.txt") build targets discovered"
grep -iE 'launcher|assetprocessorbatch' "$ART/all-targets.txt" 2>/dev/null | head -12 | sed 's/^/    /'

TARGETS=""
# A GameLauncher is the artefact the whole experiment turns on; take whichever
# one this tree actually defines.
L=$(grep -E '(^|/)[A-Za-z0-9_]+\.GameLauncher$' "$ART/all-targets.txt" 2>/dev/null | head -1)
[ -n "$L" ] && TARGETS="$(basename "$L")"
A=$(grep -E '(^|/)AssetProcessorBatch$' "$ART/all-targets.txt" 2>/dev/null | head -1)
[ -n "$A" ] && TARGETS="$TARGETS $(basename "$A")"

if [ -z "$TARGETS" ]; then
  head -40 "$ART/all-targets.txt" 2>/dev/null | sed 's/^/    /'
  finish 40 "PARTIALLY_VERIFIED" "acquisition and configure AVAILABLE, but the configured tree defines neither a *.GameLauncher nor AssetProcessorBatch target under the names this probe looks for. See all-targets.txt in the evidence for what it DOES define. This is a target-discovery gap in the probe, NOT an engine limit, and no build time was spent guessing"
fi
echo "  targets: $TARGETS"
echo "  starting with $(avail_gb) GB free, $(hms $(( BUDGET_S - $(elapsed) ))) of budget left"

t=$(date +%s)
# Bound the build by whatever budget remains, so an overrunning compile is
# caught by the termination rule rather than by the runner being killed.
REMAIN=$(( BUDGET_S - $(elapsed) - 600 ))
timeout "$REMAIN" cmake --build "$BUILD" --target $TARGETS -j "$CORES" \
  > "$ART/build.log" 2>&1
BRC=$?
BT=$(( $(date +%s) - t ))
echo "  exit=$BRC in $(hms $BT), $(avail_gb) GB free"
{ echo "build_seconds=$BT"; echo "build_exit=$BRC"; echo "disk_gb_after=$(avail_gb)"; } > "$ART/build.env"
tail -20 "$ART/build.log" | cut -c1-200 | sed 's/^/    | /'

if [ "$BRC" -eq 124 ]; then
  finish 20 "RUNNER_LIMITATION" "the build was still running when the budget ran out, after $(hms $BT) on $CORES cores. Per the termination rule it is NOT retried: current O3DE cannot be built within the execution envelope available to this project. Acquisition and configure are AVAILABLE and that stands — the binding constraint is compile time on a $CORES-core hosted runner, now measured rather than assumed"
fi
if grep -qiE 'no space left on device' "$ART/build.log"; then
  finish 20 "RUNNER_LIMITATION" "the build exhausted the disk after $(hms $BT). Disk, not time, is the binding constraint. Termination rule applies: no retry and no cleanup escalation to keep the hypothesis alive"
fi
if grep -qiE 'virtual memory exhausted|cannot allocate memory|Killed signal terminated' "$ART/build.log"; then
  finish 20 "RUNNER_LIMITATION" "the build exhausted memory on a ${RAM_GB} GB runner after $(hms $BT). The binding constraint is RAM"
fi
if [ "$BRC" -ne 0 ]; then
  grep -iE 'error:' "$ART/build.log" | head -10 | sed 's/^/    /'
  finish 40 "PARTIALLY_VERIFIED" "acquisition and configure AVAILABLE; the build failed (exit $BRC) after $(hms $BT) with compile or link errors rather than a resource limit. See build.log. This says the tree did not build here, NOT that the envelope is too small"
fi
cap build AVAILABLE "$TARGETS in $(hms $BT) on $CORES cores"

# ─────────────────────────────────────────────────── checkpoint 4 — register
say "checkpoint 4 — register the engine and locate what was built"
budget "register"

BINDIR=$(find -L "$BUILD" -maxdepth 4 -type d -name Default -path '*profile*' 2>/dev/null | head -1)
[ -n "$BINDIR" ] || BINDIR=$(dirname "$(find -L "$BUILD" -name 'AssetProcessorBatch' -type f 2>/dev/null | head -1)")
echo "  bin: ${BINDIR:-<not found>}"
if [ -z "$BINDIR" ] || [ ! -d "$BINDIR" ]; then
  finish 30 "PROBE_FAILURE" "the build reported success but no output directory containing the built binaries could be located; the probe cannot proceed and this is a probe defect"
fi
find -L "$BINDIR" -maxdepth 1 -type f -executable -printf '%f\n' 2>/dev/null \
  | sort > "$ART/bin-inventory.txt"
echo "  $(wc -l < "$ART/bin-inventory.txt") executables built"

# THE ARTEFACT THE 23.10.3 LINE COULD NOT OBTAIN. A prebuilt snap ships no
# launcher; that is what capped it at ladder level 2. Its presence or absence
# here is the single most important fact this run produces.
LAUNCHER=$(find -L "$BINDIR" -maxdepth 1 -name '*GameLauncher' -type f 2>/dev/null | head -1)
if [ -n "$LAUNCHER" ]; then
  echo "  LAUNCHER: $LAUNCHER"
  echo "  This is the binary the prebuilt snap does not ship, and the reason the"
  echo "  23.10.3 probe stopped at ladder level 2."
else
  echo "  no *GameLauncher was produced"
fi

if [ -x "$SRC/scripts/o3de.sh" ]; then
  timeout 300 "$SRC/scripts/o3de.sh" register --this-engine > "$ART/register.log" 2>&1
  echo "  register --this-engine: exit=$?"
  timeout 300 "$SRC/scripts/o3de.sh" register --project-path "$SRC/AutomatedTesting" \
    >> "$ART/register.log" 2>&1
  echo "  register project: exit=$?"
  cap register AVAILABLE "engine and AutomatedTesting registered via scripts/o3de.sh"
else
  cap register UNAVAILABLE "scripts/o3de.sh absent from the source tree"
fi

# ─────────────────────────────────────────────── checkpoint 5 — runtime test
say "checkpoint 5 — smallest headless runtime test"
budget "runtime test"
export QT_QPA_PLATFORM=minimal

APB="$BINDIR/AssetProcessorBatch"
if [ -x "$APB" ]; then
  timeout 1800 "$APB" --project-path "$SRC/AutomatedTesting" --rhi=null \
    > "$ART/runtime.out" 2>&1
  RRC=$?; RNB=$(stat -c%s "$ART/runtime.out" 2>/dev/null || echo 0)
  echo "  AssetProcessorBatch exit=$RRC, ${RNB} bytes"
  tail -8 "$ART/runtime.out" | cut -c1-200 | sed 's/^/    | /'
  if [ "$RNB" -gt 0 ] && grep -qE "$P_FRAMEWORK" "$ART/runtime.out"; then
    cap runtime_test AVAILABLE "AssetProcessorBatch reached framework initialisation, exit $RRC"
  else
    cap runtime_test UNAVAILABLE "no framework output from a binary this run built itself"
  fi
else
  cap runtime_test UNAVAILABLE "AssetProcessorBatch was not among the built binaries"
fi

# ────────────────────────────────────────── checkpoint 6 — the RHI experiment
say "checkpoint 6 — the RHI experiment, on a binary that can hold a device"
budget "rhi experiment"

if [ -z "$LAUNCHER" ]; then
  finish 40 "PARTIALLY_VERIFIED" "O3DE $REL was ACQUIRED, CONFIGURED and BUILT within budget on free infrastructure — which is the headline result and answers the 6-hour question affirmatively — but no *GameLauncher was produced by the chosen target set, so the RHI device experiment could not be run. That is a target-selection gap in this probe, NOT an engine limit, and it is the one thing to fix before re-running. See bin-inventory.txt"
fi

RHI_MODULES=0; RHI_DEVICE=0; RHI_NULL=0; RHI_REAL=0; RHI_REFUSED=0
timeout 900 "$LAUNCHER" --project-path "$SRC/AutomatedTesting" --rhi=null \
  --regset=/O3DE/Runtime/Graphics/Headless=true > "$ART/rhi.out" 2>&1
XRC=$?; XNB=$(stat -c%s "$ART/rhi.out" 2>/dev/null || echo 0)
echo "  launcher exit=$XRC, ${XNB} bytes"
grep -iE "$P_EVIDENCE" "$ART/rhi.out" 2>/dev/null | head -80 > "$ART/rhi-lines.txt" || true
if [ "$XRC" -ge 128 ]; then
  echo "  --- last 15 lines (exit $XRC = signal $((XRC - 128))) ---"
  tail -15 "$ART/rhi.out" | cut -c1-200 | sed 's/^/    | /'
else
  tail -10 "$ART/rhi.out" | cut -c1-200 | sed 's/^/    | /'
fi

grep -qE  "$P_RHI_MODULES" "$ART/rhi.out" && RHI_MODULES=1
grep -qiE "$P_RHI_DEVICE"  "$ART/rhi.out" && RHI_DEVICE=1
grep -qiE "$P_RHI_NULL"    "$ART/rhi.out" && RHI_NULL=1
grep -qiE "$P_RHI_REAL"    "$ART/rhi.out" && RHI_REAL=1
grep -qiE "$P_RHI_REFUSED" "$ART/rhi.out" && RHI_REFUSED=1
grep -qiE "$P_MODULE_ACTIVATION" "$ART/rhi.out" && MODACT=1 || MODACT=0
echo "  modules=$RHI_MODULES device=$RHI_DEVICE null=$RHI_NULL real=$RHI_REAL refused=$RHI_REFUSED module_activation_fail=$MODACT"
{ echo "modules=$RHI_MODULES"; echo "device=$RHI_DEVICE"; echo "null=$RHI_NULL"
  echo "real=$RHI_REAL"; echo "refused=$RHI_REFUSED"; echo "module_activation_fail=$MODACT"
} > "$ART/rhi-ladder.txt"

if [ "$RHI_REFUSED" = "1" ]; then
  cap rhi_experiment PARTIALLY_VERIFIED "device creation explicitly refused GPU-less operation"
  finish 10 "HEADLESS_FAILURE" "O3DE $REL builds and runs on free infrastructure, and its RHI then REFUSED GPU-less operation in a launcher built from source. This is the genuine engine answer the 23.10.3 line could never reach, because it never had a launcher. --rhi=null does not yield a usable rendering runtime here"
fi
if [ "$RHI_DEVICE" = "1" ] && [ "$RHI_REAL" = "1" ]; then
  cap rhi_experiment PARTIALLY_VERIFIED "a device came up on a real backend; --rhi=null was not honoured"
  finish 30 "PROBE_FAILURE" "a device initialised on a REAL backend, so --rhi=null was not honoured and this answers a different question from the one asked"
fi
if [ "$RHI_DEVICE" = "1" ] && [ "$RHI_NULL" = "1" ]; then
  cap rhi_experiment AVAILABLE "RHI device initialised on the null backend, headlessly"
  finish 0 "PASS" "O3DE $REL: acquired, configured, built, registered and EXECUTED on free hosted infrastructure in $(hms "$(elapsed)"), and an RHI device initialised on the NULL backend headlessly on $CORES cores with no GPU and no display. Every row issue #1 asked about is now answered for the CURRENT release. Adapter work is justified"
fi
cap rhi_experiment PARTIALLY_VERIFIED "launcher ran (exit $XRC) with no device initialisation observed"
finish 40 "PARTIALLY_VERIFIED" "O3DE $REL was acquired, configured and BUILT within budget on free infrastructure — the 6-hour question is answered affirmatively and that is the headline. A source-built launcher then ran (exit $XRC) without initialising an RHI device; module_activation_fail=$MODACT. Headless rendering on the current release remains UNPROVEN, now with a launcher rather than without one. See rhi-lines.txt"
