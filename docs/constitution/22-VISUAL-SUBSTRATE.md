# 22 — THE VISUAL SUBSTRATE

> The goal is not a nicer room. The goal is a visual and world substrate
> capable of generating an effectively unbounded universe while preserving the
> specific authored identity of Smoke & Mirrors.

This section governs how colour, material, geometry, shape, light and space are
*represented*. `05-WORLD-SUBSTRATE.md` says the engine has no separate systems.
This says the engine also has no separate **vocabularies**.

## The one rule

**Open by construction.**

Every identifier for a universe concept — a colour kind, a material, a geometry
form, a shape move, a light distribution, a domain, a relationship — is a
**free string resolved through a registry**. Known values are validated
strictly. **Unknown values validate successfully** and are resolved by whatever
resolver is registered for them.

Forbidden, permanently, in data and in code:

    EColorType    EMaterialType   EShapeType    ELightType
    ECreatureType EDomainType     ERelationshipType
    a master palette   a tech-level integer   a finite biome list
    a switch statement over the identity of any of the above

The test of this rule is not that the documentation says so. It is
`tests/substrate.test.mjs`, which introduces a colour, a colour kind, a
material, a condition, a geometry form, a shape move, a light distribution, a
domain and a relationship **that do not exist anywhere in the repository**,
drives them through generation → runtime → interaction → persistence → reload,
and then verifies by sha256 that no schema file and no substrate module changed.

If that test ever stops passing, this section has been violated.

## Where things live

| Layer | Location | Holds |
| --- | --- | --- |
| Definitions | `/data/schema/` | JSON Schemas — the language of the universe |
| Registries | `/data/substrate/` | the open vocabularies and their rules |
| Instances | `/data/` | palettes, archetypes, extracted rules, examples |
| Runtime | `/src/substrate/` | engine-neutral resolvers and generators |
| Adapters | `/src/components/`, the UE plugin | thin consumers of resolved numbers |

`/data/schema/` defines the language. It never defines the contents.

## Colour

Colour is a **specification that resolves to an optical state**. It is never a
name, never an index, never an enum member.

    specification → canonical → role → interaction → perceived

The canonical form is a linear triple plus, where it matters, a spectral
distribution and its provenance. **Hex is the human-facing representation, not
the limit** — two colours that render to the same hex may carry different
spectral content and therefore behave differently against the same material.

`#081052`, `#72FF18`, `#4000FF` and `#FF8A00` are **anchors** (Law 14). The 96
colours in `/data/palette-derived.json` are one evaluation each of 24
colour-theory relations over those four anchors. The relations are executable
(`src/substrate/color-relations.js`), continuous, and closed under composition,
so the 96 are a **sample of a family**, not a chart.

> There is no maximum number of colours.

## Material

A material is a **point in a continuous property space plus a stack of
conditions**. "Chrome" is not Material #7; it is an instance whose numbers
happen to behave like chrome. Conditions — wetness, dust, scratches, corrosion,
fracture, heat, frost, soot, polish, paint, age, and whatever is registered
next — are functions over the property vector, so they compose in any order and
any combination. Named materials are **examples of parameter combinations**.

## Geometry and the shape language

Geometry is a vocabulary. Every named form declares its derivation from a
six-operation kernel (profile, extrude, sweep, revolve, loft, boolean), which is
the proof that the list is convenience rather than ceiling.

A composition is a **seed plus a sequence of moves** — repetition, interruption,
asymmetry, nesting, intersection, scale shift, negative space, occlusion,
alignment, misalignment, recursion, controlled randomness — never coordinates.

**The chrome cluster of `images/07` is one output of this grammar.** It was
eleven hand-placed boxes; it is now a derivation. Reseeding it produces a
different cluster that still passes the gates, and the same moves under
different constraints produce something else entirely. That is the difference
between absorbing a rule and preserving a screenshot.

## Light

A light is a **composition**: a distribution, a spectrum, a falloff, a medium, a
temporal profile, a physical host and — where a puzzle depends on it — a
deterministic gameplay-optics block. It is never one of three coloured point
lights. The most common light in this game is a **surface**, not a lamp.

## Optics stays separate

`06-OPTICS.md` is unchanged and unchallenged. The renderer makes the world
beautiful; the deterministic simulation makes it playable; **Lumen is never
load-bearing** (Law 8). A surface *transforms* light — reflection tinted by
metalness, transmission multiplied by an absorption spectrum, roughness
widening a beam — rather than receiving a coloured point light.

## Generation

    COLOUR × MATERIAL × GEOMETRY × LIGHT × SPACE × PERCEPTION × PHYSICS × PERSISTENCE

…and, once those domains are active, everything in `24`. Constrained by
physical plausibility, visual composition, structural coherence and these laws
— never by noise. A composition failing a gate is **reseeded**, never patched
by deleting the gate.

## Reference images

Reference images teach the generator **how to behave**. They are not training
data, are not consulted at runtime, and are **never converted into hardcoded
scene coordinates**. Their rules live in `/data/visual-rules.json` as
source · observation · rule · parameters · generator constraint ·
implementation status.

## Act 0 and engine authority

Act 0 remains a tiny window: near-dark blue atmosphere, grey structural
materials, one small unnatural green, chrome, directional amber, cold blue,
reflective floor, brutalist geometry, large negative space. **The generators
underneath are already capable of far more, and the player is never shown that**
(Law 2).

The browser preview is a **test and reference surface**. Do not spend this
project making Three.js impersonate Unreal. The authoritative runtime is
UE 5.3 / Lyra, and the substrate is designed around the universe rather than
around whatever the browser happens to support.
