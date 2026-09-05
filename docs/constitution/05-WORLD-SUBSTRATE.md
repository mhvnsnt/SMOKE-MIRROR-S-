# 05 — THE WORLD SUBSTRATE

> The player sees separate systems. The engine must not.

This document is the technical form of the lie, and the single hardest thing
to retrofit. It is built in full during Version 1 even though Version 1 exposes
only a fraction of it.

## The anti-pattern

Forbidden architecture:

    ULightingSystem  ──event──▶ UBuildingSystem
          │                          │
        event                      event
          ▼                          ▼
    UPhysicsSystem   ◀──event──  UDestructionSystem

Domain-owning managers wired together by a growing pile of special-case events.
Every new interaction costs a new event. Emergence becomes impossible because
every consequence has to be explicitly authored by someone who anticipated it.

## The required pattern

World objects carry composable components. Subsystems read components. They do
not own domains.

    AWorldObject
      ├── UPhysicalBodyComponent
      ├── UMaterialPropertiesComponent
      ├── UOpticalPropertiesComponent
      ├── UGeometryComponent
      ├── UStructuralPropertiesComponent
      ├── UPersistenceStateComponent
      └── UInteractionCapabilityComponent

Any object may carry any subset. A chrome shard carries all seven, which is
precisely why it is simultaneously a physics object, a mirror, a piece of
geometry, a material, a color-responsive object, and a tool — without a single
line of code that says so.

## Component responsibilities

### UPhysicalBodyComponent
Mass, friction, restitution, center of mass, collision channels, sleep state,
carry/push/throw eligibility. Wraps Chaos; never bypasses it.

### UMaterialPropertiesComponent
Material family, density, hardness, thermal and energy response, structural
contribution, fracture behavior, and the link to the visual material instance.
Data, not a renderer object.

### UOpticalPropertiesComponent
The optical profile: spectral response, reflectivity, transmission, roughness,
absorption, refraction approximation, scattering, energy retention. Consumed by
the deterministic optics simulation (`06`), *linked to* but not *dependent on*
the visual material.

### UGeometryComponent
Runtime geometry identity: source asset, procedural parameters, bounds, LOD
policy, and whether this geometry is mutable (constructible, deformable,
destructible) or authored-fixed.

### UStructuralPropertiesComponent
Load bearing, connection graph to neighbors, stress accumulation, collapse
thresholds. The bridge between construction and destruction — which are the
same system read in two directions.

### UPersistenceStateComponent
Stable object identity across sessions, delta authorship (who changed this:
player, world event, generator), and serialization policy. See `14`.

### UInteractionCapabilityComponent
What the player may do with this object *right now*, expressed as capability
tags rather than a hardcoded verb list: `Observe`, `Move`, `Carry`, `Push`,
`Aim`, `Activate`, and future verbs. Capability tags are the extension point
that lets later continuation states add verbs without touching object classes.

## Subsystems read, they do not own

Permitted world subsystems (`UWorldSubsystem`), each of which reads components
and writes results back onto components:

| Subsystem | Reads | Writes |
| --- | --- | --- |
| Optical Propagation | Optical, Geometry, Physical | illumination + energy state |
| Structural Resolution | Structural, Physical, Material | stress, collapse events |
| Material Response | Material, Optical, energy state | material state transitions |
| Spatial Graph | Geometry, Physical | traversability, reachability |
| Persistence | Persistence (all) | the world delta |
| World Director | everything, read-only | proposals only (see `17`) |

No subsystem may hold a hard reference to another subsystem's internals. They
communicate through component state and the propagation chain, never through
bespoke events named after a pair of features.

## The scale ladder

Consequences propagate upward through the same rules at every scale:

    OBJECT → ROOM → SECTOR → REGION → WORLD

There is no separate "world event system." A world-scale event is the same
resolution running with a large enough set of participating objects. This is
what makes the eventual mass events (`16`) honest rather than scripted.

## The propagation chain, as code

    ACTION
      ↓  physics tick
    PHYSICAL CHANGE
      ↓  material response pass
    MATERIAL RESPONSE
      ↓  optical propagation pass
    OPTICAL RESPONSE
      ↓  spatial graph invalidation
    SPATIAL CHANGE
      ↓  perception update
    PERCEPTION CHANGE
      ↓  (player)
    PLAYER DECISION
      ↓  persistence delta write
    PERSISTENT WORLD CHANGE

The chain runs whether or not the player is looking at it. Budget it: passes
are tiered by distance and relevance, but a pass that is deferred is deferred,
never cancelled. The simulation quietly keeps calculating consequences outside
the player's attention — that is what makes the freedom real (Law 10).

## The acceptance test for this architecture

Ask: *could a player produce a consequence no one on the team explicitly
authored?*

If the answer is no, the substrate has been implemented as a system pile and
must be rebuilt.
