# PLANNED SOURCE TREE

> **Reshaped by D1a / Law 16.** The project *is* the complete Lyra Starter Game,
> renamed. Smoke & Mirrors is added as a Game Feature plugin plus additive
> components on the core module — it does not replace Lyra's tree. See
> `LYRA-RECONSTRUCTION-AUDIT.md`.

    <RenamedLyraProject>/
    ├── Source/<Game>/            ← the full Lyra runtime + editor modules, kept
    ├── Plugins/                  ← all 13 Lyra plugins, kept
    ├── Plugins/GameFeatures/
    │   ├── ShooterCore/              ← registered, INACTIVE (legacy/transition)
    │   ├── ShooterMaps/              ← registered, INACTIVE
    │   ├── TopDownArena/             ← registered, INACTIVE
    │   ├── ShooterExplorer/          ← registered, INACTIVE
    │   ├── ShooterTests/             ← kept, used
    │   ├── SmokeAndMirrors_Core/     ← NEW — substrate + shared systems
    │   ├── SmokeAndMirrors_Act0/     ← NEW — the shipped opening
    │   ├── SmokeAndMirrors_Optics/   ← later
    │   ├── SmokeAndMirrors_Act1/     ← later
    │   └── SmokeAndMirrors_.../      ← future acts, continuation states
    ├── Config/                   ← full Lyra config incl. Android, kept
    └── Content/                  ← full Lyra content, progressively re-skinned

**Experiences** decide what is active. Feature plugins decide what *exists*:

    Development_LyraBaseline    → ShooterCore + ShooterMaps   (M0 only, never shipped)
    SmokeAndMirrors_Act0        → Core + Act0                 (the shipped V1)
    SmokeAndMirrors_Act1        → Core + Act1 + Optics
    SmokeAndMirrors_ActN        → progressively more

A World Continuation State is a new Experience, never a branch or a reset (D6).
Full map: `data/game-feature-map.json`.

The layout below describes the **SmokeMirrors** feature plugin and the additive
components, not a replacement project. Names are the intended shape; the
project/module rename happens once, early (audit step 2).

    Plugins/GameFeatures/SmokeAndMirrors_Core/
    │
    ├── Source/
    │   └── SmokeAndMirrorsCoreRuntime/
    │
    │       ├── Core/
    │       │   ├── SAMGameMode
    │       │   ├── SAMGameState
    │       │   └── PersistentWorldSubsystem
    │       │
    │       ├── Substrate/                    ← the seven components (05)
    │       │   ├── PhysicalBodyComponent
    │       │   ├── MaterialPropertiesComponent
    │       │   ├── OpticalPropertiesComponent
    │       │   ├── GeometryComponent
    │       │   ├── StructuralPropertiesComponent
    │       │   ├── PersistenceStateComponent
    │       │   └── InteractionCapabilityComponent
    │       │
    │       ├── Optics/
    │       │   ├── LightEmitter
    │       │   ├── OpticalRaySubsystem       ← deterministic, not Lumen (08)
    │       │   ├── OpticalInteractionComponent
    │       │   ├── PhotonReceptor
    │       │   ├── OpticalMaterialProfile
    │       │   └── WavelengthMath
    │       │
    │       ├── Procedural/
    │       │   ├── OpticsGridManager
    │       │   ├── RuntimeGLBLoader
    │       │   ├── GeometryAnalyzer
    │       │   └── ProceduralContractGenerator
    │       │
    │       ├── World/
    │       │   ├── PersistentActorSystem
    │       │   ├── EnvironmentStateSubsystem
    │       │   ├── DynamicZoneSystem
    │       │   ├── StructuralResolutionSubsystem
    │       │   └── SmokeMirrorsWorldDirector  ← proposals only (17)
    │       │
    │       ├── Contracts/
    │       │   ├── ContractSubsystem
    │       │   ├── BlindNavigationContract
    │       │   ├── TargetIsolationContract
    │       │   └── HeistContract
    │       │
    │       └── Player/
    │           ├── SAMCharacter
    │           ├── InteractionComponent
    │           ├── PhysicsManipulationComponent
    │           ├── LightInteractionComponent
    │           └── CameraComponent            ← modular, one mode exposed (08)
    │
    └── Content/
        ├── Materials/
        ├── Optics/
        ├── ProceduralAssets/
        └── Environments/

## Notes

- **No Bannon namespace, dependency, or shared character assumption anywhere.**
- Smoke & Mirrors is split across Game Feature plugins so an Experience can
  enable exactly what an act should expose and nothing else. That single fact is
  what makes the opening's emptiness genuine rather than stripped-out (Law 16).
- The `Development_LyraBaseline` experience keeps a known-good Lyra baseline
  reachable for regression comparison — and must be excluded from, or
  unreachable in, any player build.
- `CameraMode_FirstPerson` extends Lyra's existing `ULyraCameraMode` stack; it
  does not replace the camera system.
- The nine substrate components attach through `ModularGameplay`, already a
  Lyra dependency — additive, no Lyra class modified.
- `Substrate/` is built in full during V1 even though V1 exposes a fraction of
  it. This is the one thing that cannot be retrofitted (`constitution/05`).
- `OpticalRaySubsystem` is deterministic C++ and is the authority on gameplay.
  The renderer is never consulted for a gameplay answer.
- `SmokeMirrorsWorldDirector` produces proposals. It never narrates, guarantees,
  or rescues.
- Every third-party plugin sits behind a wrapper so it can be replaced without
  touching gameplay code.

## V1 build order

Superseded by the audit's dependency order — transplant everything unchanged and
get a green build **first**, before any Smoke & Mirrors code exists:

1. Transplant Lyra whole; green build on the self-hosted runner; launch to the
   front end
2. Rename project/module; replace `EpicSampleNameHash`
3. Add `SmokeAndMirrors_Core` + `_Act0` and the Act 0 Experience; enable nothing
   else; confirm the HUD comes up empty
4. `CameraMode_FirstPerson`; grant only it
5. The nine substrate components via `ModularGameplay`
6. Act 0 map + the emergent-joystick touch layout
7. Re-skin the front end; remove Lyra branding before any player build

`Procedural/` and `Contracts/` are not V1.
