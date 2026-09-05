# CAPABILITY MAP

## The rule that prevents disaster

Forbidden:

    Search GitHub → find 50 repositories → copy everything into Lyra → hope

That produces dependency conflicts, duplicated systems, incompatible licences,
competing architectures, and a project nobody can maintain.

Required: for each capability, answer four questions **in order**, and stop at
the first yes.

1. Does Unreal already do this?
2. Do we already have an implementation in an existing repo?
3. Is there a mature, compatible, appropriately licensed open-source project?
4. Is a small native C++ implementation cheaper than any of the above?

Only then integrate.

## The map

    SMOKE & MIRRORS
        │
        ├── Core UE5 Runtime
        ├── First-Person Controller
        ├── Multi-Camera System (unexposed)
        ├── Mobile Input Layer
        ├── Controller Support
        ├── Optical Gameplay Simulation
        ├── Dynamic Lighting
        ├── Runtime Geometry Loading
        ├── Physics Interaction
        ├── Destruction
        ├── Construction
        ├── Procedural Generation
        ├── World Events
        ├── Persistence
        ├── Narrative / Event Framework
        └── Agentic Content Generation

## Current disposition

| Capability | Route | Notes |
| --- | --- | --- |
| Core UE5 runtime | Engine | **PINNED: UE 5.3 (D2)** — locked production dependency |
| First-person controller | Engine + own | Lyra's character/input is a reference, not a drop-in (D1) |
| Multi-camera | Own | Interface built V1, one implementation exposed |
| Mobile input | Engine (Enhanced Input) + own layer | Abstraction above bindings is ours |
| Controller support | Engine | Glyph selection layer is ours |
| Optical gameplay sim | **Own C++** | Must be deterministic; no third party qualifies |
| Dynamic lighting | Engine | Tier-scaled; never load-bearing |
| Runtime geometry loading | Own interface + third-party impl | `IProceduralAssetProvider` (D4); glTFRuntime is one candidate implementation, NOT VERIFIED |
| Physics interaction | Engine (Chaos) | Wrapped by `UPhysicalBodyComponent` |
| Destruction | Engine (Chaos) + own | Structural resolution is ours |
| Construction | Own | Same resolution as destruction, opposite direction |
| Procedural generation | Own + engine PCG evaluation | Validation gates are non-negotiable and ours |
| World events | Own | Emergent from scale ladder, not a bespoke system |
| Persistence | Own | Seed + delta; no engine equivalent |
| Narrative / event framework | Own | See `constitution/17` |
| Agentic content generation | Existing repo tooling | `app/applet` orchestrator already present |

## Integration standard

Every third-party integration must record, in this repo, before merge:

- exact version / commit pinned
- engine versions supported, verified not assumed
- licence and its compatibility with shipping
- mobile (Android) support status, verified on device
- maintenance signal (last release, open issue posture)
- the wrapper we place between it and our code
- the exit plan if it becomes unmaintained

No dependency is adopted without a wrapper. We must be able to replace any
third-party component without touching gameplay code.

## Order of work before writing new code

1. **Freeze the constitution.** ← done, this commit
2. **Inventory what already exists.** Existing repos may already contain input
   infrastructure, camera work, physics work, procedural components, agent
   orchestration, or persistence code. Reuse before importing.
3. **Build the capability map.** Fill the gaps with carefully selected
   open-source, evaluated as above.
4. **Build the first playable truth.** Act 0, on hardware.
5. **Build the substrate underneath it** without exposing it.
