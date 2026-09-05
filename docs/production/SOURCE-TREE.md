# PLANNED SOURCE TREE

The Unreal project. Names are the intended shape; the module and content root
naming decision is in `LYRA-INTEGRATION.md` and must be made **once, early**.

    SmokeAndMirrors/
    │
    ├── Source/
    │   └── SmokeAndMirrors/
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
    ├── Plugins/
    │   └── glTFRuntime/                       ← candidate, pending verification
    │
    └── Content/
        ├── Materials/
        ├── Optics/
        ├── ProceduralAssets/
        └── Environments/

## Notes

- **No Bannon namespace, dependency, or shared character assumption anywhere.**
- `Substrate/` is built in full during V1 even though V1 exposes a fraction of
  it. This is the one thing that cannot be retrofitted (`constitution/05`).
- `OpticalRaySubsystem` is deterministic C++ and is the authority on gameplay.
  The renderer is never consulted for a gameplay answer.
- `SmokeMirrorsWorldDirector` produces proposals. It never narrates, guarantees,
  or rescues.
- Every third-party plugin sits behind a wrapper so it can be replaced without
  touching gameplay code.

## V1 build order

1. `Player/` + `Core/` + input layer — walk in the dark on a real phone
2. Act 0 level, hand-authored, no generation
3. `Substrate/` components, exercised even where unexposed
4. `Optics/` deterministic simulation — the carried amber emitter
5. `World/PersistentActorSystem` — the switch state survives an app kill
6. Polish Act 0 until it is extraordinary

`Procedural/` and `Contracts/` are not V1.
