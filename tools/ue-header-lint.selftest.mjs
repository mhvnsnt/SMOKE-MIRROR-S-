// Proves the header lint can actually FAIL.
//
// This repository has already produced two checks that reported success while
// the thing they checked was broken: the Act 0 harness printed FAIL and exited
// 0, and the CI preview job tested against a server that had exited on startup.
// A linter is exactly the kind of tool that rots into a no-op, so its ability
// to detect each rule is itself a test.
//
//   node tools/ue-header-lint.selftest.mjs

import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const scratch = mkdtempSync(join(tmpdir(), 'sm-lint-'));
cpSync(join(root, 'Plugins'), join(scratch, 'Plugins'), { recursive: true });

const GF = join(scratch, 'Plugins/GameFeatures/SMSubstrate');
const SUB = join(scratch, 'Plugins/SmokeAndMirrorsSubstrate/Source/SmokeAndMirrorsSubstrate');
const TESTS = join(scratch, 'Plugins/SmokeAndMirrorsSubstrate/Source/SmokeAndMirrorsSubstrateTests');

// One deliberate defect per rule we rely on. If a rule stops firing, its entry
// here fails and names the rule that went quiet.
const DEFECTS = [
  { rule: 'generated-h-missing', apply: () => edit(`${SUB}/Public/SMWorldSubsystem.h`,
      (s) => s.replace('#include "SMWorldSubsystem.generated.h"\n', '')) },
  { rule: 'generated-h-not-last', apply: () => edit(`${SUB}/Public/SMColor.h`,
      (s) => s.replace('#include "SMColor.generated.h"', '#include "SMColor.generated.h"\n#include "Misc/Paths.h"')) },
  { rule: 'generated-body-missing', apply: () => edit(`${SUB}/Public/SMWorld.h`,
      (s) => s.replace('struct SMOKEANDMIRRORSSUBSTRATE_API FSMDomain\n{\n\tGENERATED_BODY()\n',
                       'struct SMOKEANDMIRRORSSUBSTRATE_API FSMDomain\n{\n')) },
  { rule: 'ufunction-returns-reference', apply: () => edit(`${SUB}/Public/SMWorld.h`,
      (s) => s.replace('\tFSMRegion GenerateRegion(', '\tFSMRegion& GenerateRegion(')) },
  { rule: 'include-missing', apply: () => edit(`${GF}/Source/SMSubstrateRuntime/Public/SMGameFeatureAction_ActivateSubstrate.h`,
      (s) => s.replace('#include "GameFeatureAction.h"\n', '')) },
  { rule: 'api-macro-missing', apply: () => edit(`${GF}/Source/SMSubstrateRuntime/Public/SMGameFeatureAction_ActivateSubstrate.h`,
      (s) => s.replace('UCLASS(MinimalAPI, DisplayName', 'UCLASS(DisplayName')) },
  { rule: 'uenum-forbidden', apply: () => edit(`${SUB}/Public/SMMaterial.h`,
      (s) => s.replace('/** One condition applied', 'UENUM()\nenum class EMaterialType : uint8 { Concrete, Chrome };\n\n/** One condition applied')) },
  { rule: 'pragma-once-missing', apply: () => edit(`${SUB}/Public/SMGeometry.h`,
      (s) => s.replace('#pragma once\n', '')) },
  { rule: 'law-16-enabled-by-default', apply: () => editJson(`${GF}/SMSubstrate.uplugin`,
      (d) => { d.EnabledByDefault = true; }) },
  { rule: 'law-16-not-explicitly-loaded', apply: () => editJson(`${GF}/SMSubstrate.uplugin`,
      (d) => { d.ExplicitlyLoaded = false; }) },
  { rule: 'game-feature-state', apply: () => editJson(`${GF}/SMSubstrate.uplugin`,
      (d) => { d.BuiltInInitialFeatureState = 'Active'; }) },
  // MODULE BOUNDARY REGRESSION.
  //
  //   .../SmokeAndMirrorsSubstrate
  // is a textual prefix of
  //   .../SmokeAndMirrorsSubstrateTests
  //
  // so a startsWith() comparison hands every file in the Tests module to the
  // Runtime module, and the linter then demands the wrong API macro. These two
  // cases inject the SAME defect in each module and assert the message names
  // that module's own macro — which only passes if ownership is decided on a
  // real path boundary, longest match first.
  { rule: 'api-macro-missing', label: 'module-boundary: Runtime file -> SMOKEANDMIRRORSSUBSTRATE_API',
    expect: 'SMOKEANDMIRRORSSUBSTRATE_API nor MinimalAPI',
    apply: () => edit(`${SUB}/Public/SMWorld.h`,
      (s) => s.replace('struct SMOKEANDMIRRORSSUBSTRATE_API FSMDomain', 'struct FSMDomain')) },
  { rule: 'api-macro-missing', label: 'module-boundary: Tests file -> SMOKEANDMIRRORSSUBSTRATETESTS_API',
    expect: 'SMOKEANDMIRRORSSUBSTRATETESTS_API nor MinimalAPI',
    apply: () => edit(`${TESTS}/Public/SMCreateExperienceCommandlet.h`,
      (s) => s.replace('UCLASS(MinimalAPI)', 'UCLASS()')) },

  // LAYERING.
  { rule: 'runtime-module-layering', apply: () => edit(`${SUB}/SmokeAndMirrorsSubstrate.Build.cs`,
      (s) => s.replace('"GameplayTags",', '"GameplayTags",\n\t\t\t"UnrealEd",')) },
  { rule: 'inverted-layering', apply: () => edit(`${SUB}/SmokeAndMirrorsSubstrate.Build.cs`,
      (s) => s.replace('"GameplayTags",', '"GameplayTags",\n\t\t\t"LyraGame",')) },

  { rule: 'declared-but-not-defined', apply: () => edit(`${SUB}/Private/SMOptics.cpp`,
      (s) => { const i = s.indexOf('FSMRay ASMLightEmitter::BuildGameplayRay');
               const j = s.indexOf('ASMPhotonReceptor::ASMPhotonReceptor');
               return s.slice(0, i) + s.slice(j); }) },
  { rule: 'module-name-mismatch', apply: () => edit(`${GF}/Source/SMSubstrateRuntime/SMSubstrateRuntime.Build.cs`,
      (s) => s.replace('class SMSubstrateRuntime : ModuleRules', 'class Renamed : ModuleRules')) },
];

const edit = (p, fn) => writeFileSync(p, fn(readFileSync(p, 'utf8')));
const editJson = (p, fn) => { const d = JSON.parse(readFileSync(p, 'utf8')); fn(d); writeFileSync(p, JSON.stringify(d, null, 2)); };

function lint() {
  try {
    execFileSync('node', [join(root, 'tools/ue-header-lint.mjs')],
      { env: { ...process.env, SM_LINT_ROOT: scratch }, encoding: 'utf8' });
    return { code: 0, out: '' };
  } catch (e) {
    return { code: e.status, out: (e.stdout || '') + (e.stderr || '') };
  }
}

let failed = 0;

// A clean tree must lint clean, or every result below is meaningless.
const baseline = lint();
if (baseline.code !== 0) {
  console.log('  FAIL  the pristine copy does not lint clean:\n' + baseline.out);
  failed++;
} else {
  console.log('  ok    pristine copy lints clean');
}

for (const { rule, apply, expect, label } of DEFECTS) {
  cpSync(join(root, 'Plugins'), join(scratch, 'Plugins'), { recursive: true, force: true });
  apply();
  const r = lint();
  const fired = r.code !== 0 && r.out.includes(rule);
  // `expect` asserts WHAT the rule said, not merely that it said something.
  // A rule that fires with the wrong module's name is still a broken rule.
  const right = !expect || r.out.includes(expect);
  const caught = fired && right;
  if (!caught) failed++;
  const why = !fired ? '  — the rule did not fire on a deliberate defect'
            : !right ? `  — fired, but did not report "${expect}"`
            : '';
  console.log(`  ${caught ? 'ok  ' : 'FAIL'}  ${label || rule}${why}`);
}

rmSync(scratch, { recursive: true, force: true });
console.log(`\n  ${DEFECTS.length} rule(s) exercised, ${failed} not firing\n`);
process.exit(failed ? 1 : 0);
