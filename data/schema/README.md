# /data/schema — CANONICAL DEFINITIONS

**Definitions live here. Content does not.**

| Layer | Location | What it holds |
| --- | --- | --- |
| Definitions | `/data/schema/` | JSON Schemas. What a thing may be. |
| Models & registries | `/data/substrate/` | The open registries of kinds, operators, conditions, moves, domains. |
| Instances & presets | `/data/` | Actual palettes, archetypes, rules, examples. |

## The one property every schema here has

**They are open by construction.**

Identifiers for universe concepts — colour kinds, material ids, geometry forms,
shape moves, light distributions, domains — are **free strings**, never enums.
Known values are validated strictly; **unknown values validate successfully**
and are resolved by whatever resolver is registered for them.

That is the whole point. A future agent adds a colour, a material, a shape, a
light, a species, a society, or an entire domain **by adding data**. No schema
change. No renderer change. No enum. No new C++ class.

Forbidden, permanently:

    EColorType   EMaterialType   EShapeType   ELightType   ECreatureType
    EWorldDomain   a tech-level integer   a master palette

## Guard constants

Several schemas contain fields pinned with `const`. They are not documentation —
they make a design-law violation a **schema error** instead of a code-review
finding:

| Field | Pinned | Law |
| --- | --- | --- |
| `geometry.collision.derived_from_visibility` | `false` | 4 |
| `perception.affects_collision` / `affects_existence` | `false` | 4 |
| `space.revelation.was_always_present` / `was_always_solid` | `true` | 4 |
| `optics.determinism.*` | `true` | 8 |
| `physics.budget.deferred_is_cancelled` | `false` | 1 |
| `persistence.reset_permitted` | `false` | 7 |
| `world.anchor.persistent` / `in_canonical_model` | `true` | the anchor invariant |
| `world.anchor.deprecated` / `replaced_by` | `false` / `null` | the anchor invariant |
| `world.domains[].present_from_first_frame` | `true` | the universe does not acquire domains |
| `generator.on_failure` | `"reseed"` | 10 |
| `culture.anti_stereotype.*` | `true` | 24 |
| `culture.technology.tech_level` | forbidden | 24 |
| `biology.no_real_group_mapping` | `true` | 24 |
| `ecology.spawner_forbidden` | `true` | 15 |

## Files

    color.schema.json          a colour specification, any registered kind
    material.schema.json       a point in the property space + a condition stack
    geometry.schema.json       a geometry node: form + params + ops + transform
    shape-grammar.schema.json  a derivation: seed + moves, never coordinates
    light.schema.json          a composition, never one of three coloured lights
    space.schema.json          volumes, boundaries, apertures, four edge sets
    optics.schema.json         the deterministic gameplay layer (Law 8)
    perception.schema.json     legibility per observer (Law 4)
    physics.schema.json        physical + structural, one resolution
    persistence.schema.json    the world delta (Law 7)
    generator.schema.json      what a generator is asked for and bound by
    world-state.schema.json          the anchor invariant, scale ladder, domain states
    biology.schema.json        a species generated from conditions
    ecology.schema.json        climate, biome space, resource network
    culture.schema.json        a society generated from conditions + history

`../schemas/asset-metadata.schema.json` predates this directory and still
governs the procedural asset library. It has not been moved or changed.

## The test that matters

Not "does the JSON parse." The extensibility test in `tests/substrate.test.mjs`:

> Can a previously unknown colour, material and geometry combination be
> introduced using **only** schema data, without changing the renderer or the
> gameplay code?

If that ever stops passing, this directory has become a ceiling.
