// UNREAL HEADER LINT
//
// There is no UE 5.3 toolchain in this session, so this cannot replace a
// compiler. What it CAN do is catch the class of error that Unreal Header Tool
// rejects before UBT ever runs — the errors that otherwise consume the first
// two or three compile cycles on a machine that is expensive to get hold of.
//
// Every rule below corresponds to a documented UHT/UBT requirement, not to a
// style preference.
//
//   node tools/ue-header-lint.mjs

import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const ROOT = 'Plugins/SmokeAndMirrorsSubstrate/Source/SmokeAndMirrorsSubstrate';
const findings = [];
const add = (file, rule, msg) => findings.push({ file, rule, msg });

function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(h|cpp)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(ROOT);
const headers = files.filter((f) => f.endsWith('.h'));

// What each header provides, so transitive includes can be resolved.
const provides = new Map();
for (const f of headers) provides.set(basename(f), readFileSync(f, 'utf8'));

function transitiveText(file, seen = new Set()) {
  const name = basename(file);
  if (seen.has(name)) return '';
  seen.add(name);
  const src = provides.get(name) ?? readFileSync(file, 'utf8');
  let all = src;
  for (const m of src.matchAll(/#include\s+"([^"]+)"/g)) {
    const inc = basename(m[1]);
    if (provides.has(inc)) all += transitiveText(inc, seen);
  }
  return all;
}

for (const file of headers) {
  const src = readFileSync(file, 'utf8');
  const name = basename(file, '.h');
  const lines = src.split('\n');
  const reflected = /\b(UCLASS|USTRUCT|UENUM|UINTERFACE|UDELEGATE)\s*\(/.test(src)
    || /DECLARE_DYNAMIC/.test(src);

  // 1. Any header declaring a reflected type MUST include its .generated.h.
  if (reflected && !src.includes(`#include "${name}.generated.h"`)) {
    add(file, 'generated-h-missing',
      `declares reflected types but never includes "${name}.generated.h" — UHT will not generate a body`);
  }

  // 2. The .generated.h include must be LAST. UHT requires it after every
  //    other include; anything after it is a hard error.
  if (src.includes('.generated.h')) {
    const incs = [...src.matchAll(/#include\s+["<]([^">]+)[">]/g)];
    const genIdx = incs.findIndex((m) => m[1].endsWith('.generated.h'));
    if (genIdx !== -1 && genIdx !== incs.length - 1) {
      add(file, 'generated-h-not-last',
        `"${incs[genIdx][1]}" is followed by ${incs.length - 1 - genIdx} further include(s)`);
    }
  }

  // 3. Every UCLASS/USTRUCT/UINTERFACE must be followed by GENERATED_BODY().
  for (const kind of ['UCLASS', 'USTRUCT', 'UINTERFACE']) {
    const re = new RegExp(`^\\s*${kind}\\s*\\(`, 'gm');
    for (const m of src.matchAll(re)) {
      const after = src.slice(m.index, m.index + 600);
      if (!/GENERATED_(BODY|UCLASS_BODY|USTRUCT_BODY|IINTERFACE_BODY)\s*\(\s*\)/.test(after)) {
        const line = src.slice(0, m.index).split('\n').length;
        add(file, 'generated-body-missing', `${kind} at line ${line} has no GENERATED_BODY()`);
      }
    }
  }

  // 4. A UFUNCTION may not return a reference. UHT rejects it outright.
  for (const m of src.matchAll(/UFUNCTION\s*\([^)]*\)\s*\n\s*(?:static\s+)?([A-Za-z_][\w:<>, ]*&)\s+\w+\s*\(/g)) {
    const line = src.slice(0, m.index).split('\n').length;
    add(file, 'ufunction-returns-reference',
      `UFUNCTION at line ${line} returns "${m[1].trim()}" — UHT rejects reference returns`);
  }

  // 5. Types used but not reachable through any include. UE headers are not
  //    self-including; relying on a transitive path that happens to work today
  //    is how a header breaks when an unrelated include is reordered.
  const reachable = transitiveText(file);
  const NEEDS = [
    ['UBlueprintFunctionLibrary', 'Kismet/BlueprintFunctionLibrary.h'],
    ['UStaticMeshComponent', 'Components/StaticMeshComponent.h'],
    ['USpotLightComponent', 'Components/SpotLightComponent.h'],
    ['UBoxComponent', 'Components/BoxComponent.h'],
    ['FRandomStream', 'Math/RandomStream.h'],
    ['AActor', 'GameFramework/Actor.h'],
  ];
  for (const [type, header] of NEEDS) {
    const used = new RegExp(`\\b${type}\\b`).test(src);
    const included = reachable.includes(`#include "${header}"`);
    if (used && !included) {
      add(file, 'include-missing', `uses ${type} but "${header}" is not reachable from this header`);
    }
  }

  // 6. A UCLASS deriving from UObject needs UObject/Object.h. CoreMinimal.h
  //    provides ObjectMacros, not Object.
  if (/class\s+\w*\s*U\w+\s*:\s*public\s+UObject\b/.test(src)
      && !reachable.includes('#include "UObject/Object.h"')) {
    add(file, 'include-missing', 'declares a UObject subclass but "UObject/Object.h" is not reachable');
  }

  // 7. Reflected classes exported from a module need the API macro.
  for (const m of src.matchAll(/^\s*(?:UCLASS|USTRUCT)\s*\([^)]*\)\s*\n\s*(class|struct)\s+(\w+)/gm)) {
    if (m[2] !== 'SMOKEANDMIRRORSSUBSTRATE_API') {
      const line = src.slice(0, m.index).split('\n').length;
      add(file, 'api-macro-missing',
        `${m[1]} at line ${line} has no SMOKEANDMIRRORSSUBSTRATE_API — it will not link from another module`);
    }
  }

  // 8. #pragma once.
  if (!src.includes('#pragma once')) add(file, 'pragma-once-missing', 'no #pragma once');

  // 9. THE PROJECT'S OWN RULE (constitution/22): no UENUM may describe a
  //    universe concept. Open by construction is enforced here too, not only
  //    in data/schema.
  for (const m of src.matchAll(/^\s*UENUM\s*\(/gm)) {
    const line = src.slice(0, m.index).split('\n').length;
    add(file, 'uenum-forbidden',
      `UENUM at line ${line} — every universe identifier is an FName resolved through a registry`);
  }
}

// 10. Module rules must match the .uplugin module name.
const uplugin = JSON.parse(readFileSync('Plugins/SmokeAndMirrorsSubstrate/SmokeAndMirrorsSubstrate.uplugin', 'utf8'));
const buildCs = files.find((f) => f.endsWith('.Build.cs'))
  || readdirSync(ROOT).find((f) => f.endsWith('.Build.cs'));
const buildSrc = readFileSync(join(ROOT, 'SmokeAndMirrorsSubstrate.Build.cs'), 'utf8');
for (const mod of uplugin.Modules) {
  if (!buildSrc.includes(`class ${mod.Name} : ModuleRules`)) {
    add('SmokeAndMirrorsSubstrate.Build.cs', 'module-name-mismatch',
      `.uplugin declares module "${mod.Name}" but no matching ModuleRules class was found`);
  }
}

// ------------------------------------------------------------------ report

const byRule = {};
for (const f of findings) (byRule[f.rule] ||= []).push(f);

console.log(`\nUnreal header lint — ${headers.length} headers, ${findings.length} finding(s)\n`);
for (const [rule, list] of Object.entries(byRule)) {
  console.log(`  ${rule}  (${list.length})`);
  for (const f of list) console.log(`    ${f.file}\n      ${f.msg}`);
  console.log('');
}
if (!findings.length) console.log('  clean — every checked UHT requirement is satisfied\n');
process.exit(findings.length ? 1 : 0);
