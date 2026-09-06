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

// Every module we author. A Game Feature module is exactly as subject to UHT
// as the runtime module is, and its API macro differs — so it has to be linted
// with its own module name rather than assumed to match.
// Relocatable so tools/ue-header-lint.selftest.mjs can lint a scratch copy with
// deliberate defects injected. A checker that cannot be shown to fail is worth
// as little as a test suite that exits 0 on failure.
const PREFIX = process.env.SM_LINT_ROOT ? process.env.SM_LINT_ROOT.replace(/\/$/, '') + '/' : '';
const MODULES = [
  { root: PREFIX + 'Plugins/SmokeAndMirrorsSubstrate/Source/SmokeAndMirrorsSubstrate',
    uplugin: PREFIX + 'Plugins/SmokeAndMirrorsSubstrate/SmokeAndMirrorsSubstrate.uplugin',
    api: 'SMOKEANDMIRRORSSUBSTRATE_API' },
  { root: PREFIX + 'Plugins/SmokeAndMirrorsSubstrate/Source/SmokeAndMirrorsSubstrateTests',
    uplugin: PREFIX + 'Plugins/SmokeAndMirrorsSubstrate/SmokeAndMirrorsSubstrate.uplugin',
    api: 'SMOKEANDMIRRORSSUBSTRATETESTS_API', allowMinimalApi: true },
  { root: PREFIX + 'Plugins/GameFeatures/SMSubstrate/Source/SMSubstrateRuntime',
    uplugin: PREFIX + 'Plugins/GameFeatures/SMSubstrate/SMSubstrate.uplugin',
    // MinimalAPI classes export only their UClass, which is correct for a
    // Game Feature action: nothing links against it directly.
    api: 'SMSUBSTRATERUNTIME_API', allowMinimalApi: true },
];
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

const files = MODULES.flatMap((m) => walk(m.root));
const headers = files.filter((f) => f.endsWith('.h'));
// Longest match, and on a path BOUNDARY. `.../SmokeAndMirrorsSubstrate` is a
// prefix of `.../SmokeAndMirrorsSubstrateTests`, so a plain startsWith reports
// the wrong module's API macro — which is a confusing finding, not a real one.
const moduleOf = (f) => MODULES
  .filter((m) => f === m.root || f.startsWith(m.root + '/'))
  .sort((a, b) => b.root.length - a.root.length)[0];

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
    ['UGameFeatureAction', 'GameFeatureAction.h'],
    ['UGameInstanceSubsystem', 'Subsystems/GameInstanceSubsystem.h'],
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
  const mod = moduleOf(file);
  for (const m of src.matchAll(/^\s*(UCLASS|USTRUCT)\s*\(([^)]*)\)\s*\n\s*(class|struct)\s+(\w+)/gm)) {
    const [, kind, specifiers, decl, first] = m;
    // MinimalAPI exports the UClass without exporting every member. It is the
    // right choice for a type nothing links against, and it is not a mistake.
    const minimal = /\bMinimalAPI\b/.test(specifiers) && mod?.allowMinimalApi;
    if (first !== mod?.api && !minimal) {
      const line = src.slice(0, m.index).split('\n').length;
      add(file, 'api-macro-missing',
        `${decl} at line ${line} has neither ${mod?.api} nor MinimalAPI — it will not link from another module`);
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

// 9b. A DECLARATION WITH NO DEFINITION.
//     UHT will not catch this and neither will a header review: it surfaces as
//     an unresolved-external link error after the whole module has compiled,
//     which is the most expensive moment to find it. It has already bitten this
//     module twice.
for (const m of MODULES) {
  const modFiles = walk(m.root);
  const cpp = modFiles.filter((f) => f.endsWith('.cpp')).map((f) => readFileSync(f, 'utf8')).join('\n');

  for (const file of modFiles.filter((f) => f.endsWith('.h'))) {
    const src = readFileSync(file, 'utf8');
    // Track which class each declaration belongs to.
    let current = null;
    for (const line of src.split('\n')) {
      const cls = line.match(/^\s*(?:class|struct)\s+(?:\w+_API\s+)?(\w+)\s*(?::|$)/);
      if (cls) { current = cls[1]; continue; }
      if (!current) continue;

      // A member declaration: a RETURN TYPE, then a name, then parentheses,
      // ending in ';' with no inline body. Requiring the return type is what
      // stops a statement inside a body — checkf(...); — from being read as a
      // declaration, which was this rule's first false positive.
      const withType = line.match(/^\s*(?:static\s+|virtual\s+|explicit\s+|inline\s+)*[A-Za-z_][\w:<>,&*\s]*?[\w>&*]\s+(\w+)\s*\([^;{]*\)\s*(?:const\s*)?(?:override\s*)?;\s*$/);
      // Constructors and destructors have no return type, and a missing body
      // for either is the same link error.
      const ctor = line.match(new RegExp(`^\\s*(?:explicit\\s+)?(~?${current})\\s*\\([^;{]*\\)\\s*;\\s*$`));
      const decl = withType || ctor;
      if (!decl) continue;
      const name = decl[1];

      // Not a definition problem: pure virtuals, defaults, deletes, inline
      // bodies, typedefs, and the reflection macros.
      if (/=\s*(0|default|delete)/.test(line)) continue;
      if (/\b(GENERATED_BODY|UPROPERTY|DECLARE_|IMPLEMENT_|friend|typedef|using)\b/.test(line)) continue;
      const escaped = name.replace('~', '\\~');
      const defined = new RegExp(`\\b${current}::${escaped}\\s*\\(`).test(cpp)
        // An inline body elsewhere in the same header also counts.
        || new RegExp(`\\b${escaped}\\s*\\([^;]*\\)[^;]*\\{`).test(src);

      if (!defined) {
        add(file, 'declared-but-not-defined',
          `${current}::${name}() is declared with no definition in this module — unresolved external at link time`);
      }
    }
  }
}

// 9c. MODULE LAYERING.
//     A Runtime module that pulls in editor-only code does not package, and it
//     drags tooling into the shipped game. Law 8 wants the substrate free of
//     anything it does not need to be correct on the lowest tier.
const EDITOR_ONLY = ['UnrealEd', 'AssetRegistry', 'AssetTools', 'EditorSubsystem',
                     'LevelEditor', 'Kismet', 'BlueprintGraph', 'ToolMenus', 'EditorStyle'];
for (const m of MODULES) {
  const own = basename(m.root);
  const buildPath = join(m.root, `${own}.Build.cs`);
  let buildSrc = '';
  try { buildSrc = readFileSync(buildPath, 'utf8'); } catch { continue; }

  const uplugin = JSON.parse(readFileSync(m.uplugin, 'utf8'));
  const decl = uplugin.Modules.find((d) => d.Name === own);
  const type = decl?.Type ?? 'Runtime';
  const editorish = ['Editor', 'DeveloperTool', 'UncookedOnly', 'EditorNoCommandlet'].includes(type);

  const used = EDITOR_ONLY.filter((dep) => new RegExp(`"${dep}"`).test(buildSrc));

  if (!editorish && used.length) {
    add(buildPath, 'runtime-module-layering',
      `module "${own}" is Type "${type}" but depends on editor-only module(s): ${used.join(', ')}. ` +
      `A Runtime module that pulls in editor code will not package.`);
  }
  if (editorish && !used.length && /Tests?$/.test(own)) {
    // Not fatal in principle, but for THIS project an editor test module that
    // needs no editor code is a sign the tests stopped exercising the editor.
    add(buildPath, 'editor-module-layering',
      `module "${own}" is Type "${type}" but uses no editor module — is it still testing the editor path?`);
  }
  // The reverse direction: the substrate must never be made to depend on the
  // game. Lyra should not have to know the substrate exists for it to build.
  if (/"LyraGame"/.test(buildSrc)) {
    add(buildPath, 'inverted-layering',
      `module "${own}" depends on LyraGame. The substrate must not depend on the game — ` +
      `look Lyra's types up by path instead, as SMCreateExperienceCommandlet does.`);
  }
}

// 10. Every module a .uplugin declares must have matching ModuleRules, and a
//     Game Feature must ship in the dormant state Law 16 depends on.
for (const m of MODULES) {
  const uplugin = JSON.parse(readFileSync(m.uplugin, 'utf8'));
  // Only the module this root actually contains. A .uplugin may declare
  // several modules living in sibling directories, and checking each root
  // against all of them reports every sibling as missing.
  const own = basename(m.root);
  for (const decl of uplugin.Modules.filter((d) => d.Name === own)) {
    const buildPath = join(m.root, `${decl.Name}.Build.cs`);
    let buildSrc = '';
    try { buildSrc = readFileSync(buildPath, 'utf8'); }
    catch { add(m.uplugin, 'module-rules-missing', `no ${decl.Name}.Build.cs for declared module "${decl.Name}"`); continue; }
    if (!buildSrc.includes(`class ${decl.Name} : ModuleRules`)) {
      add(buildPath, 'module-name-mismatch',
        `.uplugin declares module "${decl.Name}" but no matching ModuleRules class was found`);
    }
  }
  // LAW 16 — retained is not activated. A plugin that ships enabled would put
  // actors and UI in front of a player who has taken no step in the dark.
  if (uplugin.EnabledByDefault !== false) {
    add(m.uplugin, 'law-16-enabled-by-default', 'EnabledByDefault must be false — retained is not activated');
  }
  if (uplugin.ExplicitlyLoaded !== true) {
    add(m.uplugin, 'law-16-not-explicitly-loaded', 'ExplicitlyLoaded must be true');
  }
  if (uplugin.Modules.some((d) => d.Type === 'Runtime') && m.uplugin.includes('GameFeatures')
      && uplugin.BuiltInInitialFeatureState !== 'Registered') {
    add(m.uplugin, 'game-feature-state',
      'a Game Feature must ship BuiltInInitialFeatureState: "Registered"');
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
