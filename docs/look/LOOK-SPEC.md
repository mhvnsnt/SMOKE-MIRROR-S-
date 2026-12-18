# The Smoke & Mirrors look — spec, standard and how it is made

Locked baseline: **2026-12-18**. Machine-readable twin: [`data/look-spec.json`](../../data/look-spec.json)
(every number below is read from there; if this page and the JSON disagree, the JSON wins).

Source of the look: the Smoke & Mirrors promo cut in the TRIPPEDD repo
(`production/TRIPPEDD_EP01/breaks/promos/smoke-and-mirrors.json`, pushes over seven
reference plates) and the plates themselves, kept here in
[`docs/reference/images/cropped/`](../reference/images/cropped/) exactly as the promo used them.
The older rules in [`VISUAL-REFERENCE.md`](../reference/VISUAL-REFERENCE.md) still stand:
*the blue is the shadow, not the subject; the amber is the blade.*

## The look in one paragraph

Dark rooms that are never black: the dark is a deep blue (`#081052`). Light comes in two
temperatures and they never mix in the same place. Cold is broad and soft, from above and
from the far end of every axis; the destination is always cold (`#4000FF`, `#1E8CFF`). Warm is
few, hard and directional: blades, fixtures, side openings (`#FF8A00`, core `#FFC46B`).
Light is visible in the air. Floors are wet and act as a second light. Chrome shows both
temperatures on one object. The camera walks slowly forward at eye height and cuts hard.
No voices, no map, no words on screen: *keep walking.*

## Tokens (palette anchors are never replaced, Law 14)

| Role | Token | Hex |
| --- | --- | --- |
| void / black floor | `Ambient.DeepBlue` | `#081052` |
| cold volume | `Ambient.RoyalBlue` | `#4000FF` |
| the blade | `Warm.Amber` | `#FF8A00` |
| signal (switch only) | `Discovery.NeonGreen` | `#72FF18` |
| cold edge (added) | `Optical.Target.ColdCyan` | `#1E8CFF` |
| blade core (added) | `Optical.Target.BladeCore` | `#FFC46B` |

The two `Optical.Target.*` tokens are additions sampled from plates 01, 02 and 07.

## Presentation rule

The cinematic (attract loop) and the title show **no control text, no HUD, no prompts**.
Touch controls appear only after the first touch, and never name a key. The title is the
words *SMOKE & MIRRORS* and nothing else.

## How each piece is made (browser build, `src/look/`)

| Piece | File | How |
| --- | --- | --- |
| Tokens | `tokens.js` | resolves each look token through `data/palette.json` so anchors cannot drift |
| Light shafts and blades | `Volumetric.jsx` → `LightShaft` | open cylinder (round for cones, flattened ellipse for blades) aimed source→target; additive shader = view-facing falloff × fade along the beam × drifting 3D fbm smoke × fade near the camera |
| Haze | `Volumetric.jsx` → `SmokeSheet` | large additive planes with drifting fbm, faded at the edges and near the camera |
| Dust | `Volumetric.jsx` → `Dust` | seeded points that drift and twinkle, placed only inside light |
| Light pools | `Volumetric.jsx` → `GlowCard` | additive radial cards on floors and walls where a beam lands |
| Aimed lights | `AimedSpot.jsx` | spotlights with a real, mounted target (r3f ignores `target-position`) |
| Reflections | `Sets.jsx` → `LookReflections` | one baked environment probe: a cold violet room with amber and cyan light strips, so chrome reads amber on one side and blue on the other |
| Wet floor | `Sets.jsx` → `WetFloor` | `MeshReflectorMaterial`, blurred, strong at grazing angles |
| Corridor (plates 03, 01) | `Sets.jsx` → `FixtureCorridor` | amber fixtures every 2.5 m on both ceiling edges (instanced, HDR colour), side openings spilling amber, fixtures wake 80 ms apart away from the player |
| Rings hall (plate 02) | `Sets.jsx` → `RingsHall` | three nested chrome tori between an amber slit and a cyan slit |
| Lattice (plate 05) | `Sets.jsx` → `Lattice` | instanced steel beams, amber panel left, cyan panel right |
| Threshold (plate 06) | `Sets.jsx` → `Threshold` | tall walls with cyan neon edges, a door burning amber at the end |
| Chamber (plates 04, 07) | `Sets.jsx` → `ChamberAtmosphere` + the generated chrome cluster | royal skylight cone from above, amber blade raking across the cluster, lights where the blade lands |
| Grade | `LookPost.jsx` | bloom → `SMGrade` (exposure, ACES fitted, blue shadow tint, amber highlight tint, saturation, contrast, black floor lifted to `#081052`) → vignette → grain |
| Attract loop | `Cinematic.jsx` | seven shots from the spec, slow dolly, hard cuts; `?mode=cinematic` |
| Capture | `tools/look/capture.mjs` | `?mode=cinematic&shot=N&capture=1` freezes the clock; the tool steps time exactly and screenshots the game's canvas |

Unreal side (rendering authority, D12): [`tools/ue/build_look_level.py`](../../tools/ue/build_look_level.py)
builds `L_SM_PromoLook` and `LS_SM_Attract` from the same JSON: volumetric height fog (which
turns every light into a visible shaft for real), a PostProcessVolume carrying the grade,
chrome/concrete/wet-floor/emissive materials, the same rooms and lights, one camera cut per
shot. **Not yet run in Unreal**; see "Status" below.

## The gate (the floor the game may not fall below)

`node tools/look/gate_look.mjs <capture folder>` checks every frame:

| Check | Fails when |
| --- | --- |
| too dark / washed out | mean luma outside the spec's range |
| grey | mean chroma below the floor (catches grey untextured renders) |
| shadows not blue | too few of the darker pixels are blue-dominant |
| no amber blade | too few bright pixels are amber |
| no highlights / low contrast / flat | the frame has no light shapes in it |
| text on screen | the cinematic page shows any visible text |

`node tools/look/gate_look.mjs --self-test` runs the same checks on the promo plates; they
must all pass. The thresholds were calibrated on 2026-12-18 so that every plate passes.
**A threshold may only be raised, and only while the plates still pass.** The gate runs in
CI on the committed proof frames in [`proof/`](proof/), and on the still-works list.

To make new proof frames:

```
npm run dev &                                  # the game at http://127.0.0.1:5173
CHROME_PATH=<any chromium> node tools/look/capture.mjs --out out/look --stills --w 1280 --h 720
CHROME_PATH=<any chromium> node tools/look/capture.mjs --out out/look-clip --clip --fps 12 --seconds 2.5 --w 960 --h 540
node tools/look/gate_look.mjs out/look
```

In a container with no GPU, `@sparticuz/chromium` from npm gives a headless Chromium with
WebGL 2 through SwiftShader (that is how the 2026-12-18 frames were made, about 8 s a still
at 1280×720). On a machine with a GPU the same page runs live at frame rate.

## Status (2026-12-18)

- **Solid:** spec, tokens, gate and its self-test; browser build renders all seven shots with
  blue shadows, amber blades, chrome rings, wet floor, haze and grade; no on-screen text.
- **Needs verification on Marq's machine:** the Unreal level builder (written, never run);
  how the browser build feels at full frame rate on a real GPU and on a phone.
- **Will need maintenance:** light and grade numbers in the Unreal builder are first guesses
  (`tune on first run` in the code); the chrome cluster still reads darker than plate 07.

## Round 2 additions (2026-12-18)

- **Walkable rooms are data:** `src/look/walkable.js`. Change a room there and the player,
  the CI test (`tests/walk.test.mjs`) and the browser walk test (`tools/look/walk.mjs`)
  all follow. New rule: a room is not done until the walk test reaches it.
- **Cluster placement is data:** `look-spec.json -> shapes.cluster_placement`. The
  collision box must cover the placed cluster; the CI test checks it.
- **Metals:** base colour is the tint, reflectivity is the strength. Never render a metal's
  dark base_color as its reflectance.
- **Reflection probe:** dark room, light only where the plate has light. A coloured probe
  turns chrome into flat plastic.
- **Unreal:** see [`UNREAL-CHECK.md`](UNREAL-CHECK.md).
- **To see the walk:** `npm run dev`, open `/?mode=walk`; or
  `CHROME_PATH=… node tools/look/walk.mjs --out somewhere` for the recorded run.

## Round 3 additions (2026-12-18)

- **Cluster shape (plate 07):** the `chrome_cluster` derivation now builds crossed, leaning
  prisms and floating shards. Two additive grammar params do it: `asymmetry.sides` puts the
  leaning prisms on two opposite sides instead of around a ring, and `asymmetry.cross` leans
  them inward so they cross. Without those params the grammar behaves exactly as before.
  The derivation must still pass its own gates (negative space, plane opposition, collision,
  budget) and the test that the cluster stands taller than it is wide.
- **Walls are never black:** concrete walls carry a faint void-blue emissive through a
  low-frequency noise map (`concrete()` in `src/look/Sets.jsx`). Walking face-first into a
  wall must still show the void, never a black frame.
- **Hot panels ease off up close:** a light panel the player can walk up to (the burn, the
  side-room backs) is a `HotPanel`. It keeps its full strength from across a room and drops
  to a low value at arm's length, measured to its nearest point, not its centre.
- **Walk frame gate:** `look-spec.json -> gate.walk_frame`. No walk frame may have a mean
  luma under 0.03 (all black) or more than 35% of pixels with any channel at 250 or above
  (all clipped). `tools/look/walk.mjs` checks every frame as it records, and
  `tools/look/gate_walk.mjs` checks a recorded walk. Thresholds may only be tightened.
- **The lattice passage** is marked by an amber jamb on the left and a cold jamb on the
  right, each with its own spill light, so the way out of the rings hall reads at a glance.
- **Unreal gets the same cluster:** `tools/look/export_cluster.mjs` → 
  `data/generated/chrome-cluster-ue.json` → `tools/ue/build_look_level.py`. See
  [`UNREAL-CHECK.md`](UNREAL-CHECK.md).
