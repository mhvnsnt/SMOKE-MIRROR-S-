# 10 — PROCEDURAL GENERATION

## The formula

    AUTHORED STRUCTURE
    + PROCEDURAL VARIATION
    + SYSTEMIC INTERACTION
    + PERSISTENT PLAYER CHANGE

Major locations require identity. **Procedural generation must not erase
authorship.** A generator that can produce the game's most memorable space by
accident is a generator that has been given too much responsibility.

## Forbidden

    Random object at random position.

## Required

    Room Seed
      ↓
    Spatial Archetype
      ↓
    Geometry Rules
      ↓
    Traversal Constraints
      ↓
    Optical Archetypes
      ↓
    Material Relationships
      ↓
    Event Possibilities
      ↓
    VALID WORLD

Controlled unpredictability, not noise.

## Validation gates

A generated space is rejected unless it passes all of:

- traversal possibility (the player can get in, through, and out)
- performance budget for the target tier
- collision validity (no unreachable pockets, no unintended interpenetration)
- optical possibility (any intended reveal is physically achievable)
- player spawn safety
- event compatibility (the space can host the events assigned to it)

Failed generation retries with a new seed. It never ships a broken room and
never "fixes" one by deleting the constraint.

## Runtime asset pipeline

    Asset Library
      ↓
    Metadata
      ↓
    Optical Archetype
      ↓
    Generation Rules
      ↓
    Runtime Loading
      ↓
    Spawned Physical Actor

### The loading layer is plugin-agnostic

We are not architecturally married to any one plugin:

    IProceduralAssetProvider
            ↓
        Asset System
            ↓
     ┌──────────────────┐
     │ glTFRuntime      │
     │ future loader    │
     │ native UE        │
     └──────────────────┘

Gameplay and generation talk to the interface. Swapping the implementation must
never reach past the asset system.

**glTFRuntime** is the leading candidate implementation for runtime `.glb`
loading. Its project
documents runtime glTF loading, asynchronous loading, runtime collision,
material support, and Android/iOS support. Verify the plugin's supported engine
versions against the pinned production engine version — **UE 5.3** (D2) —
before integrating, and confirm licence compatibility. Status remains
**CANDIDATE — NOT VERIFIED**. See
`/docs/production/OPEN-SOURCE-CANDIDATES.md`.

## Asset metadata

Every procedural asset carries metadata. Schema in
`/data/schemas/asset-metadata.schema.json`.

Required fields: asset ID, category, optical profile, material family, mass,
collision type, fragility, scale limits, physics eligibility, environment
compatibility, generation tags.

Examples:

    Broken_Prism_17
      tags: Procedural, Refractive, Fragile, PhysicsEnabled

    Chrome_Shard_04
      tags: Reflective, Heavy, Sharp, MirrorCandidate

Note that `MirrorCandidate` is a *generation* tag, not a gameplay unlock. It
tells the generator this object can serve as a redirector. It never tells the
player anything.

## Generation is not a compression strategy

Procedural generation legitimately compresses: `seed + rules + generators`
instead of a hundred thousand stored variants — the same shape as the
persistence model (`14`), which is not a coincidence.

**But never proceduralise something merely to make a number smaller.** If an
asset needs to be authored explicitly for quality, it is authored explicitly and
stored. Generation is a design choice that happens to compress, never a
compression strategy that happens to affect design.

The tell: if the argument for generating something is package size rather than
variety, emergence, or surprise, it is the wrong argument.

## Reference material becomes data

Concept images and mood references are not training data and are not consulted
at runtime. They are **extracted into constraints**:

    IMAGE REFERENCE
      ↓
    Deep liminal blue
    Sparse brutalist geometry
    High negative space
    Single warm focal illumination
    Chrome reflective planes
      ↓
    /data/environment-archetypes.json

The generator reads JSON. It never has to remember a conversation.
