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

**glTFRuntime** is the leading candidate for runtime `.glb` loading. Its project
documents runtime glTF loading, asynchronous loading, runtime collision,
material support, and Android/iOS support. Verify the plugin's supported engine
versions against the production engine version (Lyra here is 5.3) before
integrating, and confirm licence compatibility. See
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
