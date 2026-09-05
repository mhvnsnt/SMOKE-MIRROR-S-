# UE / LYRA IMPLEMENTATION MAP

**Status: NOT COMPILED.** There is no UE 5.3 build machine in this session, so
nothing under `Plugins/SmokeAndMirrorsSubstrate/` has been through a compiler.
It is shipped as a **disabled plugin** (`EnabledByDefault: false`,
`ExplicitlyLoaded: true`) so it cannot affect the Lyra build until someone
enables it deliberately. Treat every file there as a reviewed contract, not as
working code.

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

## What has to happen on a machine with UE 5.3

In order:

1. `Lyra.uproject` → enable `SmokeAndMirrorsSubstrate` → generate project files
   → compile. Expect the usual first-pass fixes; nothing here has seen a
   compiler.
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
