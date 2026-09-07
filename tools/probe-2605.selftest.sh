#!/usr/bin/env bash
# Proves the 2605 probe's MACHINERY works before it is trusted with six hours
# of runner time. The termination rule especially: a rule that only executes
# once, at hour five, in a job nobody can re-run cheaply, is a rule nobody has
# ever seen work.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0; checks=0
ck() { checks=$((checks+1)); if [ "$2" = "$3" ]; then printf '  ok    %s\n' "$1";
       else printf '  FAIL  %s (want %s, got %s)\n' "$1" "$3" "$2"; fail=1; fi; }

echo "2605 probe self-test"
echo

# ── the termination rule actually terminates ───────────────────────────────
# A budget already spent must end the run with RUNNER_LIMITATION, not warn.
out=$(ART_DIR=/tmp/st1 BUDGET_S=0 bash -c '
  PROBE_LIB_ONLY=1 . tools/probe-o3de-2605.sh
  unset PROBE_LIB_ONLY
  trap on_exit EXIT
  budget "a checkpoint that must never start"
  echo "REACHED CODE AFTER THE BUDGET CHECK"' 2>&1)
rc=$?
ck "an exhausted budget exits 20 RUNNER_LIMITATION" "$rc" "20"
case "$out" in *"REACHED CODE AFTER"*) ck "budget() does not fall through" "fell-through" "stopped";;
                *) ck "budget() does not fall through" "stopped" "stopped";; esac
case "$out" in *"is NOT retried"*) ck "the verdict states the no-retry rule" yes yes;;
                *) ck "the verdict states the no-retry rule" no yes;; esac
case "$out" in *"not a failure to measure"*) ck "a negative result is framed as a result" yes yes;;
                *) ck "a negative result is framed as a result" no yes;; esac
ck "verdict.txt was written" "$(grep -c '^result=RUNNER_LIMITATION' /tmp/st1/verdict.txt 2>/dev/null || echo 0)" "1"

# ── a budget with room does NOT terminate ──────────────────────────────────
out=$(ART_DIR=/tmp/st2 BUDGET_S=99999 bash -c '
  PROBE_LIB_ONLY=1 . tools/probe-o3de-2605.sh
  unset PROBE_LIB_ONLY
  budget "a checkpoint that should start"
  echo "PROCEEDED"' 2>&1)
case "$out" in *PROCEEDED*) ck "a budget with room proceeds" yes yes;;
                *) ck "a budget with room proceeds" no yes;; esac

# ── disk is a hard envelope too ────────────────────────────────────────────
out=$(ART_DIR=/tmp/st3 BUDGET_S=99999 bash -c '
  PROBE_LIB_ONLY=1 . tools/probe-o3de-2605.sh
  unset PROBE_LIB_ONLY
  trap on_exit EXIT
  disk 999999 "an impossible amount"' 2>&1); rc=$?
ck "an impossible disk demand exits 20" "$rc" "20"
case "$out" in *"binding constraint"*) ck "the disk verdict names the constraint" yes yes;;
                *) ck "the disk verdict names the constraint" no yes;; esac

# ── the capability table is written as decisions are made ──────────────────
ART_DIR=/tmp/st4 BUDGET_S=99999 bash -c '
  PROBE_LIB_ONLY=1 . tools/probe-o3de-2605.sh
  unset PROBE_LIB_ONLY
  cap acquire AVAILABLE "evidence"
  cap build PARTIALLY_VERIFIED "partial"' >/dev/null 2>&1
ck "every capability starts UNAVAILABLE" \
   "$(grep -c '=UNAVAILABLE' /tmp/st4/capabilities.env 2>/dev/null || echo 0)" "4"
ck "a decided capability is updated in place" \
   "$(grep -c '^acquire=AVAILABLE' /tmp/st4/capabilities.env 2>/dev/null || echo 0)" "1"
ck "no duplicate rows after an update" \
   "$(grep -c '^acquire=' /tmp/st4/capabilities.env 2>/dev/null || echo 0)" "1"
ck "PARTIALLY_VERIFIED is a distinct state" \
   "$(grep -c '^build=PARTIALLY_VERIFIED' /tmp/st4/capabilities.env 2>/dev/null || echo 0)" "1"
ck "the capability log is append-only with timings" \
   "$(wc -l < /tmp/st4/capability-log.txt 2>/dev/null || echo 0)" "2"

# ── a silent death still produces a classified verdict ─────────────────────
ART_DIR=/tmp/st5 BUDGET_S=99999 bash -c '
  PROBE_LIB_ONLY=1 . tools/probe-o3de-2605.sh
  unset PROBE_LIB_ONLY
  trap on_exit EXIT
  echo "$THIS_IS_NOT_SET"' >/dev/null 2>&1
ck "an abort writes PROBE_FAILURE, not silence" \
   "$(grep -c '^result=PROBE_FAILURE' /tmp/st5/verdict.txt 2>/dev/null || echo 0)" "1"
case "$(cat /tmp/st5/verdict.txt 2>/dev/null)" in
  *"NOT a result about O3DE"*) ck "the abort verdict disclaims being an engine result" yes yes;;
  *) ck "the abort verdict disclaims being an engine result" no yes;; esac

# ── structural: exactly one PASS, and it is gated on a device ──────────────
p=tools/probe-o3de-2605.sh
ck "exactly one PASS path" "$(grep -cE 'finish 0 "PASS"' $p)" "1"
grep -B4 'finish 0 "PASS"' $p | grep -qE 'RHI_DEVICE.*=.*1' \
  && ck "PASS is gated on an observed device" yes yes \
  || ck "PASS is gated on an observed device" no yes
ck "no bare exit 0" "$(grep -cE '^\s*exit 0\s*$' $p || true)" "0"
grep -q 'THE TERMINATION RULE' $p && ck "the termination rule is stated in the script" yes yes \
  || ck "the termination rule is stated in the script" no yes

rm -rf /tmp/st1 /tmp/st2 /tmp/st3 /tmp/st4 /tmp/st5
echo
[ "$fail" -eq 0 ] && { echo "  $checks check(s), the machinery behaves as claimed"; exit 0; }
echo "  $checks check(s), FAILURES above"; exit 1
