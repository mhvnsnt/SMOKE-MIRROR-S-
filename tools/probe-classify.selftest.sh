#!/usr/bin/env bash
# Proves each classification pattern fires on the output it is meant to catch
# AND stays silent on the output it must not catch. A pattern that never fires
# is not a safety net, and a pattern that fires on everything is worse than
# none — both were real failures in this probe's history.
set -uo pipefail
cd "$(dirname "$0")/.."
. tools/probe-patterns.sh

F=tools/fixtures/o3de
fail=0; checks=0

expect() { # <fixture> <pattern-name> <pattern> <should-match: yes|no>
  local file="$F/$1" name="$2" pat="$3" want="$4"
  checks=$((checks + 1))
  if grep -qiE "$pat" "$file" 2>/dev/null; then got=yes; else got=no; fi
  if [ "$got" = "$want" ]; then
    printf '  ok    %-22s %-14s on %s\n' "$name" "matches=$got" "$1"
  else
    printf '  FAIL  %-22s expected %s got %s on %s\n' "$name" "$want" "$got" "$1"
    fail=$((fail + 1))
  fi
}

echo "classifier self-test — patterns vs real captured O3DE output"
echo

# The runtime row: framework output is the engine talking.
expect runtime-no-project.txt P_FRAMEWORK    "$P_FRAMEWORK"    yes
expect rhi-modules.txt        P_FRAMEWORK    "$P_FRAMEWORK"    yes
# ... and a bare path echo must NOT satisfy it. This is the false green that
# passed the first PASS through a gate weaker than its evidence.
echo "bash: /snap/o3de/17/23.10.3/bin/o3de: cannot execute binary file" > /tmp/pathecho.txt
checks=$((checks + 1))
if grep -qE "$P_FRAMEWORK" /tmp/pathecho.txt; then
  printf '  FAIL  %-22s a bare path echo satisfied the framework gate\n' P_FRAMEWORK; fail=$((fail + 1))
else
  printf '  ok    %-22s %-14s on a bare path echo\n' P_FRAMEWORK "matches=no"
fi

# Qt aborts are a harness result, and must not be confused with the renderer.
expect qt-abort.txt           P_QT           "$P_QT"           yes
expect qt-abort.txt           P_RHI_REFUSED  "$P_RHI_REFUSED"  no
expect qt-abort.txt           P_RHI_DEVICE   "$P_RHI_DEVICE"   no
expect rhi-modules.txt        P_QT           "$P_QT"           no

# Modules vs device — the distinction the whole stage turns on.
expect rhi-modules.txt        P_RHI_MODULES  "$P_RHI_MODULES"  yes
expect rhi-modules.txt        P_RHI_DEVICE   "$P_RHI_DEVICE"   no
expect runtime-no-project.txt P_RHI_MODULES  "$P_RHI_MODULES"  no
expect device-init.txt        P_RHI_DEVICE   "$P_RHI_DEVICE"   yes

# Our own bad arguments must be caught as a harness defect, not an engine one.
expect aztest-bad-args.txt    P_BAD_ARGS     "$P_BAD_ARGS"     yes
expect aztest-bad-args.txt    P_RHI_REFUSED  "$P_RHI_REFUSED"  no
expect aztest-bad-args.txt    P_RHI_DEVICE   "$P_RHI_DEVICE"   no
expect rhi-modules.txt        P_BAD_ARGS     "$P_BAD_ARGS"     no

# A missing service is its own diagnosis and must not be read as an RHI refusal
# or as a GPU verdict. This is the distinction the xvfb experiment turns on.
expect module-activation-fail.txt P_MODULE_ACTIVATION "$P_MODULE_ACTIVATION" yes
expect module-activation-fail.txt P_RHI_REFUSED       "$P_RHI_REFUSED"       no
expect module-activation-fail.txt P_RHI_DEVICE        "$P_RHI_DEVICE"        no
expect module-activation-fail.txt P_FRAMEWORK         "$P_FRAMEWORK"         yes
expect rhi-modules.txt            P_MODULE_ACTIVATION "$P_MODULE_ACTIVATION" no
expect qt-abort.txt               P_MODULE_ACTIVATION "$P_MODULE_ACTIVATION" no

# The refutation fixture: a real window system present, same missing service.
# It must still classify as a module-activation failure and must NOT be read as
# an RHI refusal — if it ever did, the probe would report a GPU verdict for a
# component-dependency problem.
expect xvfb-still-fails.txt P_MODULE_ACTIVATION "$P_MODULE_ACTIVATION" yes
expect xvfb-still-fails.txt P_RHI_REFUSED       "$P_RHI_REFUSED"       no
expect xvfb-still-fails.txt P_RHI_DEVICE        "$P_RHI_DEVICE"        no
expect xvfb-still-fails.txt P_QT                "$P_QT"                no

# Nothing here is a runner-size problem, and claiming so would hide the truth.
for f in qt-abort.txt rhi-modules.txt runtime-no-project.txt aztest-bad-args.txt; do
  expect "$f" P_RUNNER "$P_RUNNER" no
done

echo
if [ "$fail" -eq 0 ]; then
  echo "  $checks check(s), all patterns behave as claimed"
  exit 0
fi
echo "  $checks check(s), $fail FAILED"
exit 1
