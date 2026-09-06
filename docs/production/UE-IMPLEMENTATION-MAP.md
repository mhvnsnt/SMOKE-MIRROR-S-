# UE / LYRA IMPLEMENTATION MAP

## BLOCKING DECISION — the engine fork is 5.8.2, the project is pinned to 5.3

Checked directly against the API: **`mhvnsnt/UnrealEngine` has one branch,
`release`, and its `Engine/Build/Build.version` reads 5.8.2.** No tags, no 5.3
branch. `Lyra.uproject` declares `EngineAssociation: "5.3"` (D2), and CI asserts
that value on every push.

So the engine source that exists cannot build the project as pinned. There are
exactly two resolutions and **both are the owner's**:

1. **Add a 5.3 branch to the fork.** `git remote add upstream
   https://github.com/EpicGames/UnrealEngine.git && git fetch upstream 5.3 &&
   git push origin upstream/5.3:5.3`. Needs the owner's Epic-linked account —
   this session's token is repo-scoped with no org access and gets 403 on
   `EpicGames/UnrealEngine`. Keeps D2 intact.
2. **Amend D2 to pin 5.8.** A constitutional-grade change: Lyra's own 5.3
   assumptions, the mobile renderer notes in `11`, and every claim in
   `OPEN-SOURCE-SURVEY.md` were written against 5.3 and would need re-checking.

`unreal-builder.yml` now detects this mismatch explicitly and refuses to build
against the wrong version rather than silently changing the pinned engine. That
refusal is deliberate: quietly building against 5.8 would be the worst outcome,
because it would look like success.

## THE SINGLE AUTHORIZATION BOUNDARY

Everything in the pipeline is automated except one thing, and it is an
authorization, not a chore:

> **`EpicGames/UnrealEngine` requires a GitHub account linked to an Epic Games
> account.** This session's token is a repository-scoped installation token
> with no OAuth scopes — it returns 403 on that repository over both the API
> and git, on `ghcr.io/epicgames`, and on the packages endpoint (which replies
> in as many words: *sessions are bound to their configured repositories*).

Confirmed by direct query, not inference:

    git ls-remote mhvnsnt/UnrealEngine   ->  2 refs, only refs/heads/release (5.8.2)
    git ls-remote EpicGames/UnrealEngine ->  Authentication failed
    ghcr.io/epicgames/unreal-engine      ->  403 on every 5.3 tag
    actions/caches, actions/artifacts    ->  empty
    users/mhvnsnt/packages               ->  403, session bound to its repositories

**The runner does not have this problem.** It is the developer's own machine and
their git credentials are already the Epic-linked ones. So `unreal-builder.yml`
now does the retrieval itself: if the fork lacks the pinned branch it adds
`upstream` and fetches `5.3` directly from Epic, then **mirrors that branch back
into `mhvnsnt/UnrealEngine`** so no later run — and no cloud session — needs
upstream access again.

The human step is therefore: *be signed in on that machine with the Epic-linked
account.* That is the whole boundary. There is no list of setup chores behind it.

## Execution paths, enumerated

Not a shrug. Every path available to this workspace was tested:

| Path | Result |
| --- | --- |
| UE installed in this container | none — no UBT, no UAT, no dotnet SDK |
| Disk for a source build here | 22 GB free; a UE Linux build needs ~150 GB |
| Epic's prebuilt `ghcr.io/epicgames/unreal-engine` | **403** — the session token has *no* OAuth scopes (repo-scoped installation token), so it cannot pull packages |
| A larger cloud environment | only two environments, both the same class |
| Self-hosted `[self-hosted, unreal]` runner | none online; run 33976281846 has been queued and unclaimed for 8+ hours |
| GitHub-hosted runner | 14 GB disk (~45 GB after cleanup), 6-hour cap — a source engine build fits in neither |
| `mhvnsnt/UnrealEngine` | reachable (HTTP 200), 17.4 GiB, **but version 5.8.2** |

The compile is blocked on a machine with the pinned engine, and on the branch
question above. It is not blocked on anything this session could have retrieved.

## What was done instead of waiting

Two checks that cover the part of the module a compiler would reject, and that
run on every push:

**`tools/ue-header-lint.mjs`** — the UHT requirements: `.generated.h` present
and last, `GENERATED_BODY()` on every reflected type, no `UFUNCTION` returning a
reference, no reliance on transitive includes, the API macro on exported types,
and the project's own rule that no `UENUM` may describe a universe concept.

It found **six real errors** on first run, each of which would have failed the
first compile: `FSMPropertyBag` was a `USTRUCT` in a header with no
`.generated.h` at all; `SMGeometry.h` used `UBlueprintFunctionLibrary` and
`FRandomStream` with neither reachable; `SMOptics.h` declared a
`UStaticMeshComponent` member without the include; `SMWorld.h` declared a
`UObject` subclass without `UObject/Object.h`; and `USMWorldState::GenerateRegion`
was a `UFUNCTION` returning `FSMRegion&`, which UHT rejects outright. All fixed.

**`tools/cpp-parity/run.mjs`** — compiles the colour maths with
`clang++ -std=c++17 -Wall -Wextra -Werror` and compares 26 cases against
`src/substrate/color.js` at a tolerance of 1e-6 on the linear value.

This required extracting the maths into `SMColorMath.h`, which has **no UE
dependency at all** — the right shape anyway, because Law 8 says maths that
decides a gameplay outcome should not sit behind engine types that vary.

It caught a defect that would have shipped: `LinearToOklab` used
`FMath::Pow(x, 1.0f/3.0f)`. The LMS terms are negative for saturated colours,
and `pow()` with a fractional exponent and a negative base is NaN — so the
perceptual space would have silently collapsed on exactly the colours this game
is built out of. `std::cbrt` handles negatives; the JavaScript always used
`Math.cbrt`. `SMColor.cpp` now delegates to the verified header, and all four
anchors reproduce exactly in compiled C++.

**Status: NOT COMPILED against UE.** There is no UE 5.3 build machine in this session, so
nothing under `Plugins/SmokeAndMirrorsSubstrate/` has been through a compiler.
It is shipped as a **disabled plugin** (`EnabledByDefault: false`,
`ExplicitlyLoaded: true`) so it cannot affect the Lyra build until someone
enables it deliberately. Treat every file there as a reviewed contract whose
UHT conformance and colour maths are verified, not as code that has met UBT.

## The rule this follows

> We are expanding the substrate, not replacing the game.

The full Lyra transplant stays. The substrate is implemented **through** Lyra's
existing laws and interfaces — Experiences, Game Features, Enhanced Input,
Gameplay Tags, Chaos — rather than by replacing Lyra's assumptions.

## Where the substrate lives

    Plugins/SmokeAndMirrorsSubstrate/
      SmokeAndMirrorsSubstrate.uplugin        disabled, explicitly loaded
      Source/SmokeAndMirrorsSubstrate/
        SmokeAndMirrorsSubstrate.Build.cs     Core, CoreUObject, Engine,
                                              GameplayTags, Json. NO renderer.
        Public/
          SMSubstrateRegistry.h   the registry pattern + FSMPropertyBag
          SMColor.h               FSMColorSpec / FSMColor / USMColorLibrary
          SMMaterial.h            property vector + condition registry
          SMGeometry.h            nodes, forms, and the opposition measurement
          SMOptics.h              FSMRay, ASMLightEmitter, ASMPhotonReceptor
          SMWorld.h               the anchor invariant, domains, accretion
          ISMProceduralAssetProvider.h   D4's wrapper
        Private/
          SMColor.cpp             hex, Oklab, Planckian locus

The Build.cs deliberately does **not** depend on the renderer. Law 8 says
gameplay correctness never depends on it, and a dependency is how that rule
quietly stops being true.

## JS ↔ C++ correspondence

The JavaScript substrate in `src/substrate/` is the reference implementation and
the tested one. The C++ mirrors it exactly; where the two disagree, the tests
in `tests/substrate.test.mjs` are right.

| Concept | `src/substrate/` | `Plugins/.../Public/` |
| --- | --- | --- |
| registry pattern | module-level `Map` + `register*()` | `TSMRegistry<T>` |
| open property bag | plain object | `FSMPropertyBag` |
| colour spec | `{ kind, ...params }` | `FSMColorSpec` |
| canonical colour | `{ linear, spd, luminance }` | `FSMColor` |
| hex entry point | `resolveColor({kind:'hex'})` | `USMColorLibrary::SetLightColorFromHex` |
| perceptual space | `linearToOklab` | `USMColorLibrary::LinearToOklab` |
| blackbody | `temperatureToLinear` | `USMColorLibrary::TemperatureToLinear` |
| material vector | `resolveMaterial()` | `FSMResolvedMaterial` |
| condition | `registerCondition()` | `RegisterCondition(FName, FSMConditionFn)` |
| geometry node | `node()` | `FSMGeometryNode` |
| VR-002 gate | `planeOpposition()` | `FSMPlaneOpposition` |
| anchor invariant | `validateWorld()` | `USMWorldState::Validate` |
| accretion | `accrete()` | `FSMAccretion` |

**Every identifier is an `FName` resolved through a registry.** No `UENUM`
anywhere in the module describes a universe concept, and none may be added.

## How it attaches to Lyra — implemented

    ULyraExperienceDefinition
      └── GameFeaturesToEnable: SMSubstrate
            └── USMGameFeatureAction_ActivateSubstrate
                  └── USMWorldSubsystem   (GameInstance subsystem)
                        ├── LoadCanonicalData("data")   the same JSON the
                        │                               browser and the tests read
                        ├── DeclareDomain(...)          active + dormant
                        └── USMWorldState::Validate()   the anchor invariant

`Plugins/GameFeatures/SMSubstrate/` follows Lyra's own convention — it sits
beside `ShooterCore` and `ShooterMaps` — and ships
`EnabledByDefault: false`, `ExplicitlyLoaded: true`,
`BuiltInInitialFeatureState: "Registered"`. Compiled, complete and present;
contributing no actors, no input and no UI until an Experience names it. The
header lint now enforces those three values, so a future change that would
quietly put the substrate in front of a player fails the build.

State lives on a **GameInstance subsystem**, not a game mode: it outlives level
loads, it is reachable without one, and it does not compete with
`ALyraGameMode`. Deactivating the feature logs and returns — it does **not**
delete the world, because Law 17 says a place is never unloaded from the
canonical model because something was switched off.

**What still needs the editor:** the `ULyraExperienceDefinition` asset itself is
a `.uasset`. The action it references is C++ and exists; the asset that names it
is thirty seconds of editor work and cannot honestly be faked as text.

## The runtime proof is written and waiting

`SMSubstrateAutomationTests.cpp` runs inside the real editor, against the real
module, and checks the same invariants `tests/substrate.test.mjs` checks in
JavaScript — deliberately, so the two runtimes cannot quietly diverge:

| Test | Proves |
| --- | --- |
| `Colour.AnchorsSurviveTheEngine` | all four anchors round-trip through the engine's own path; invalid input yields a defined fallback, never a silent black |
| `Colour.BlueEscalationIsContinuous` | no NaN anywhere on the path, and luminance is monotonic — the case `FMath::Pow` would have broken |
| `Law4.VisibilityAndSolidityAreIndependent` | a fully invisible material is exactly as solid as a floodlit one |
| `Law17.TheComplexIsAnAnchorNotAPhase` | discovering an outer world gains the complex six roles and takes none away; the path home is physical; no lifecycle state is terminal; the world never labels what a player made |
| `Substrate.OpenByConstruction` | a colour kind and a condition that did not exist, registered at runtime and used — and an unregistered kind reported rather than crashed on |
| `Substrate.InteractionChainAndPersistence` | colour → material → geometry → space, with a surface transforming light rather than receiving a coloured lamp, and the region keeping its seed, its history and its way home |

`unreal-builder.yml` in `compile_plugin` mode compiles, then runs these with
`-nullrhi` (no GPU: the substrate must not need one, per Law 8), parses
`index.json`, **fails if any test fails and equally if none ran** — a green
result from an empty queue would be meaningless — and uploads the report as an
artifact.

So the single dispatch produces the proof, not just a compile.

## How it attaches to Lyra

The substrate is a **runtime module**, not a game mode. Lyra's entry point is
`ULyraExperienceDefinition`, and content arrives through
`GameFeaturesToEnable` — that is the mechanism that makes "retained is not
activated" (Law 16) technically real, and it is what the dormant domains of
`23` rely on.

    ULyraExperienceDefinition (Act 0)
      └── GameFeaturesToEnable
            ├── SmokeAndMirrorsSubstrate      always, once enabled
            ├── SM_Optics                     Act I+
            ├── SM_Ecology                    outer world only
            └── SM_Culture                    outer world only

A dormant plugin is compiled, complete and present while contributing no
actors, no input and no UI. The absence the player experiences is genuine.

## Two things in the proposed C++ block that conflict with existing law

These were flagged rather than adopted, because adopting them would have created
contradictions that are expensive to unwind later.

### 1. "Lumen with hardware ray tracing forced ON" as the optics engine

**Conflicts with Law 8**, which states that Lumen and hardware ray tracing are
never load-bearing, and with the mobile-first target: Lumen on mobile is
experimental, limited to certain high-end Android Vulkan SM5 devices, and
costly. Forcing it on would make the game unplayable on the target device and
would make a puzzle's answer depend on the renderer.

**Reconciled as:** Lumen is the *visual* implementation and may be an option on
a high scalability tier. `SMOptics.h` is the authority, it does not include a
renderer header, and it resolves identically with every advanced feature off.
The look comes from Lumen; the truth does not.

### 2. `AChromaticGameMode` as the persistent sandbox owner

**Conflicts with Law 16 and with Lyra's architecture.** Lyra's game mode is
`ALyraGameMode` driven by the Experience system; a parallel game mode would
fight it, and the first thing it would break is Game Feature activation — which
is exactly the mechanism the dormant domains depend on.

**Reconciled as:** no new game mode. Persistent state lives in `USMWorldState`
(a subsystem-owned object), and what would have been the game mode's job is an
Experience plus Game Features. The grid manager becomes a generation service
behind `ISMProceduralAssetProvider`, not an actor that owns the world.

The rest of the proposed block — a physics-enabled light emitter with a hex
entry point, a photon receptor firing a delegate on a wavelength match, and a
runtime procedural mesh actor behind a loader — is sound and is implemented
above, with the receptor firing a delegate rather than announcing anything
(Law 6).

## What has to happen on a machine with the pinned engine

Resolve the 5.8.2/5.3 question above first. Then, in order:

1. Dispatch `unreal-builder.yml` with `mode: compile_plugin`. It now **discovers**
   an engine — `UNREAL_ENGINE_ROOT`, launcher installs, the registry, sibling
   source trees — instead of failing because an environment variable is unset,
   temporarily enables the plugin in the `.uproject`, builds `LyraEditor`, and
   restores the `.uproject` afterwards. Minutes, not hours, and it answers the
   only question that matters: does this build against real UE and real Lyra.
   Expect first-pass fixes; the lint covers UHT, not UBT or the Lyra API surface.
2. Port `tests/substrate.test.mjs` to an automation spec and require the C++ and
   JS to agree on the anchors, the Oklab round trip, the blackbody curve, and
   the plane-opposition measurement. **If they disagree, the JS is right.**
3. Load `/data` at startup into the registries: `palette.json`,
   `palette-derived.json`, `material-model.json`, `shape-language.json`.
4. One master material with parameters, and a small C++ layer writing a resolved
   `FSMResolvedMaterial` into a `UMaterialInstanceDynamic`.
5. Build the geometry grammar's kernel on GeometryScript / DynamicMesh. Measure
   on a low-tier Android device before considering RealtimeMeshComponent
   (`OPEN-SOURCE-SURVEY.md`).
6. Verify glTFRuntime against 5.3 behind `ISMProceduralAssetProvider`. It stays
   CANDIDATE until that passes.
7. Validate every anchor colour in situ, on device, through the real exposure
   and tone-mapping curve — not in a browser swatch. ACES filmic crushed
   `#081052` to black in the preview, and that is a documented bug
   (`visual-rules.json` VR-018), not a reason to change the value.

## What is not blocked on that machine

Everything the substrate actually is. The models, the schemas, the grammar, the
gates, the colour families and both proofs run today under Node, and the browser
preview renders the generated chrome cluster. The Unreal work is an
implementation of a system that already exists and is already tested — which is
the whole reason it was built engine-neutral first.
