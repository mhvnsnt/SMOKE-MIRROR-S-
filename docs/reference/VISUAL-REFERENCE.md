# VISUAL REFERENCE — EXTRACTED RULES

Six reference images live in `images/`. They are **not** consulted at runtime
and they are not training data. Their rules are extracted here and into
`/data/environment-archetypes.json`, which is what the generator actually reads.

*(Some references are phone screenshots and include device chrome. Read the
image content, ignore the UI.)*

Build-process captures live in [`dev-log/`](dev-log/README.md) with what each
iteration taught us — including four rendering bugs worth never repeating.

---

## The governing principle across all six

> **The blue is the shadow, not the subject. The amber is the blade.**

This is digital chiaroscuro, and it is the visual math of the entire game:

1. **Blue behaves as atmosphere, not as a spotlight.** In conventional lighting,
   shadows are black or grey. Here the shadows are *alive* — blue floods the
   ambient volume and makes an empty room feel massive, heavy and infinite.
2. **Amber cuts through it.** The eye ignores the blue volume entirely and locks
   onto whatever the amber touches. Humans are wired to look at warmth, so a
   single amber shaft forces focus exactly where we want it.
3. **Geometry separates the two.** Planes facing the warm source glow; planes
   facing away reflect the cold. Massive perceived depth, almost no texture work.

Every reference below is a variation on those three sentences.

---

## 01 — Blue corridor, amber flanks
`images/01-blue-corridor-amber-flanks.png`

Symmetrical concrete corridor. The central axis is flooded cold blue; warm amber
spills in from side chambers at the left and right edges.

**Rules extracted**
- The corridor you occupy is cold. The warmth is *adjacent*, never where you are.
- Strong one-point perspective; the vanishing point holds the reveal.
- Amber enters as wedges from off-axis openings — it implies rooms you cannot see.
- Polished floor doubles every light source. The floor is a second luminaire.
- Near-zero texture detail. Form, temperature and perspective carry the image.

**Direct use:** the Act I corridors after the switch wakes the structure.

## 02 — Chrome rings, dual temperature
`images/02-chrome-rings-dual-temperature.png`

Interlocking chrome rings on a black field, one flank amber, one flank blue.

**Rules extracted**
- A single reflective object reads *both* temperatures simultaneously on
  opposing faces. This is `Chrome` in `06-OPTICS.md`, rendered literally.
- Curved specular geometry turns two lights into a dozen legible highlights.
- Black negative space around the object is most of the frame. Do not fill it.
- The object is the light show. It emits nothing.

**Direct use:** the optical archetype library; the first mirror/chrome shard the
player encounters; the "geometry itself creates the problem" principle.

## 03 — Amber runs into cold depth
`images/03-amber-runs-into-cold-depth.png`

Underground service corridor. Rows of amber fixtures run along both ceiling
edges toward a cold blue-white far end. Wet reflective floor.

**Rules extracted**
- Amber as **leading line**: repeated warm points pull the eye down the axis.
- The destination is cold. Warmth is the path, not the goal.
- Wet floor reflections effectively double the light count for free.
- Ceiling geometry vanishes into black — vertical extent is deliberately unknown.

**Direct use:** the moment after `CLANG` when fixtures begin waking in sequence.
This image is very close to the Act 0 delayed reveal.

## 04 — Cold volume, warm shaft
`images/04-cold-volume-warm-shaft.png`

A large blue-teal interior volume with a single warm amber shaft descending from
above through blocky architecture.

**Rules extracted**
- One warm source in an enormous cold volume is sufficient. One.
- The shaft defines the scale of the room better than any visible wall does.
- Blocky, low-detail massing reads correctly at low tier — this composition
  survives the `low` scalability profile intact.
- Water/reflective floor again carries the warm colour into the cold space.

**Direct use:** the low-tier composition test. If a scene reads like this on a
cheap Android phone, the art is correct.

## 05 — Lattice, split temperature
`images/05-lattice-split-temperature.png`

Multi-level industrial scaffolding lattice. Cold blue occupies the left half,
warm red-amber the right, meeting in the middle.

**Rules extracted**
- Complex repeating geometry becomes legible *only* through temperature split.
- Two opposing sources at opposite ends of a space let the player read depth by
  colour alone — navigation by temperature.
- Dense structure is permitted when the lighting does the separating work.
- The centre, where the two meet, is the most visually confusing region. Use
  that deliberately: it is where the player cannot trust what they see.

**Direct use:** The Blue Works region; long-distance reflection chains; spaces
where the player navigates by colour rather than by shape.

## 06 — Threshold, scale, figure
`images/06-threshold-scale-figure.png`

A monumental blue corridor with an enormous amber structure at the far end. A
single small luminous figure walks toward it.

**Rules extracted**
- The destination glows amber and is *architecturally enormous*. Scale is the
  emotional content.
- The figure is tiny. The player's relationship to this world is: very small,
  walking toward something very large.
- Cold blue flanks, warm centre — the inverse of reference 01. Both are valid;
  what is fixed is that they never occupy the same plane.
- The threshold reads as a doorway into a different rule set.

**Caution:** this is a third-person composition. It is a **mood** reference, not
a camera reference. V1 is first person (`08`). The feeling of smallness must be
achieved without stepping outside the player's eyes.

**Direct use:** the distant amber glow at the end of Act 0. That is this image.

---

---

## 07 — PRIMARY TARGET: chrome cluster, amber blade
`images/07-PRIMARY-TARGET-chrome-cluster-amber-blade.png`

**This is the plate everything is measured against.** A deep blue/violet
chamber; an intersecting cluster of chrome slabs and floating shards at centre;
a hard amber beam raking horizontally through it; a wet floor carrying the
streak back across the room; a cold shaft entering from a skylight above.

**Rules extracted**
- The chrome is the subject and it is *lit*, not silhouetted. Planes facing the
  beam blow out to near-white; planes facing away hold saturated blue. That
  opposition **across a single object** is the entire effect.
- The beam is a hard-edged shaft with visible volumetric falloff — not a soft
  wash. It reads as a solid blade of light crossing the frame.
- The floor is the second light source. Its reflection of the amber streak is
  most of the perceived depth.
- Geometry is angular and irregular: leaning verticals, crossing horizontals,
  suspended fragments. No boxes, no symmetry.
- Blue occupies the volume and the walls; amber occupies one axis through it.

**Status:** composition reproduced in the browser harness
(`dev-log/10-react-amber-rake-current.png`); the lit-metal quality is not yet
matched and is expected to come from Lumen in the UE build.

## 08 — Colour theory: #4000FF & #FF8A00
`images/08-color-theory-4000FF-FF8A00.png`

The pairing stated formally: royal violet-blue against deep amber, near-opposite
on the wheel. Maximum perceptual contrast; warm focus against cool ambient;
hides detail while guiding the eye. This is the documented basis for the
identity, not a post-hoc rationalisation.

## 09 — Blue and warm, control-room interior
`images/09-blue-warm-control-room.png`

A denser, more populated take on the same opposition. Useful later for
inhabited or machine-heavy spaces; **not** an Act 0 reference — far too much
emissive surface area for the opening.

---

## Consolidated constraints for the generator

| Constraint | Value |
| --- | --- |
| Cold and warm in the same plane | forbidden |
| Warm sources per composition | 1–2, never a field |
| Negative space | dominant; 0.6–0.85 of frame |
| Perspective | strong single-point where the space allows |
| Floor | reflective by default; treat as a second light source |
| Ceiling | vanishes into black; vertical extent unknown |
| Texture detail | minimal; form and temperature carry the image |
| Neon fill | forbidden |
| Where the player stands | the cold side |
| Where the player is going | the warm side |

## What these images are not

They are not concept art to be reproduced. They are evidence of a lighting
relationship. Any scene that satisfies the table above is on-model, whether or
not it resembles any of the six.
