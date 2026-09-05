# 05 — THE WORLD SUBSTRATE

> The player sees separate systems. The engine must not.

This is the technical form of the lie and the single hardest thing to retrofit.
It is built **in full during Version 1**, even though Version 1 exposes only a
fraction of it. This is Phase 1 work, not Phase 2 work.

## Two levels

The nine foundational words are **laws of the universe**, not classes:

    LIGHT + COLOR + MATTER + MATERIAL + GEOMETRY
      + PHYSICS + SPACE + PERCEPTION + PERSISTENCE

Underneath them sit **capability-oriented components** on objects, and
**domains** on the world. Those are the code.

## The anti-pattern

Forbidden:

    ULightingSystem  ──event──▶ UBuildingSystem
          │                          │
        event                      event
          ▼                          ▼
    UPhysicsSystem   ◀──event──  UDestructionSystem

Domain-owning managers wired together by a growing pile of special-case events.
Every new interaction costs a new event, and emergence becomes impossible
because every consequence must be explicitly authored by someone who
anticipated it.

## Object components — nine

    WorldObject
    │
    ├── Geometry
    ├── Material
    ├── OpticalProperties
    ├── PhysicalProperties
    ├── StructuralProperties
    ├── InteractionProperties
    ├── SpatialProperties
    ├── PersistenceState
    └── PerceptionState

Any object may carry any subset. A chrome shard carries all nine, which is
exactly why it is simultaneously a physics object, a mirror, a piece of
geometry, a material, a color-responsive object and a tool — without one line
of code saying so.

| Component | Owns |
| --- | --- |
| **Geometry** | source asset or procedural parameters, bounds, LOD policy, and whether this geometry is mutable (constructible, deformable, destructible) or authored-fixed |
| **Material** | material family, density, hardness, thermal and energy response, fracture behavior, link to the visual material instance. Data, not a renderer object |
| **OpticalProperties** | spectral response, reflectivity, transmission, roughness, absorption, refraction approximation, scattering, energy retention. Consumed by the deterministic optics simulation (`06`) |
| **PhysicalProperties** | mass, friction, restitution, centre of mass, collision channels, sleep state, carry/push/throw eligibility. Wraps Chaos; never bypasses it |
| **StructuralProperties** | load bearing, connection graph to neighbours, stress accumulation, collapse thresholds. The bridge between construction and destruction, which are one system read in two directions |
| **InteractionProperties** | capability tags rather than a hardcoded verb list — `Observe`, `Move`, `Carry`, `Push`, `Aim`, `Activate`, and verbs that do not exist yet. This is the extension point that lets later states add verbs without touching object classes |
| **SpatialProperties** | the object's relationship to space: occupancy, occlusion contribution, traversal effect, region membership, and what it does to the spatial graph when it moves |
| **PersistenceState** | stable identity across sessions, delta authorship (player / world event / generator), serialization policy. See `14` |
| **PerceptionState** | how legible this object currently is, to whom, and by what means — the record that makes "invisible but solid" a first-class property rather than a rendering accident (Law 4) |

## World domains — ten

    World
    │
    ├── Light
    ├── Color
    ├── Matter
    ├── Physics
    ├── Geometry
    ├── Space
    ├── Perception
    ├── Persistence
    ├── Time        ← DORMANT
    └── Entity      ← DORMANT

### On the two dormant domains

`Time` and `Entity` exist in the model and are **deliberately not designed**.

They are the reserved room for the categories the player is eventually supposed
to discover — and for categories we have not thought of. Designing them now
would convert the game's best future surprises into today's checklist.

The rule: the architecture must **admit** them without **assuming** them.
Nothing may be written that would have to be torn out for them to arrive, and
nothing may be written that presumes what they will be.

## Subsystems read; they do not own

| Subsystem | Reads | Writes |
| --- | --- | --- |
| Optical Propagation | Optical, Geometry, Physical | illumination + energy state |
| Structural Resolution | Structural, Physical, Material | stress, collapse events |
| Material Response | Material, Optical, energy state | material state transitions |
| Spatial Graph | Spatial, Geometry, Physical | traversability, reachability |
| Perception | PerceptionState, Optical, Spatial | legibility per observer |
| Persistence | PersistenceState (all) | the world delta |
| World Director | everything, read-only | proposals only (see `17`) |

No subsystem holds a hard reference to another subsystem's internals. They
communicate through component state and the propagation chain — never through
bespoke events named after a pair of features.

## The scale ladder

    OBJECT → ROOM → SECTOR → REGION → WORLD

The same rules at every scale. There is no separate "world event system"; a
world-scale event is the same resolution running with a large enough set of
participating objects. That is what makes the eventual mass events (`16`)
honest rather than scripted.

## The propagation chain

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

The chain runs whether or not the player is looking. Passes are tiered by
distance and relevance on mobile, but **a deferred pass is deferred, never
cancelled.** The simulation quietly keeps calculating consequences outside the
player's attention — that is what makes the freedom real (Law 10).

## Verbs are a vocabulary, not a list

    see · move · carry · push · pull · throw · reflect · filter · mix
    illuminate · hide · construct · cut · break · excavate · redirect
    connect · separate · transform · experiment · explore · …

We do not need to know every verb today. `InteractionProperties` must be
extensible enough that future verbs emerge from it rather than requiring a new
object hierarchy.

## Geometry is a vocabulary, not a catalogue

Not "50 predefined puzzle shapes." A procedural object is never `Rock #183`;
it is:

    GEOMETRY + MATERIAL + MASS + SURFACE + OPTICAL RESPONSE
      + STRUCTURAL RESPONSE + COLOR RESPONSE + SPATIAL CONTEXT + HISTORY

…and its behavior can change because the player changed something *around* it.

## The acceptance test

> Could a player produce a consequence no one on the team explicitly authored?

If no, the substrate has been implemented as a system pile and must be rebuilt.

## The second acceptance test

Every system, from now on, must satisfy Law 15:

> capable of existing independently, while remaining capable of affecting the
> entire world.
