# Dev log — bringing the game to the promo's look

Newest at the bottom. Owner's words are kept verbatim. Add entries; never rewrite old ones.

---

## 2026-12-18 — the ask

Marq, in the TRIPPEDD chat, after the Smoke & Mirrors promo was cut (verbatim):

> Yeah, that smoke and mirrors promo was really good. Now we just need to start building that... start getting the game to have the vibe of this promo. Like, cause we have a lot of stuff already built there. It's more of a prototype, but we can start taking it. We can really go put Unreal Engine and Lyra into it to build it more of what it's supposed to be, because we have access to all that stuff in my repos. Like, I have all that stuff. I've been permitted and allowed to use all of it.

The work was handed to Claude in the Smoke & Mirrors channel with these standing directions
from Marq: keep the game shown as atmosphere (ads, cutscenes, real-time renders, no controls
on screen); show stills and video rendered in the game's own engine; merge every round into
main; give a percentage per area and what's left; write the process into the repo and add a
gate it cannot fall below.

## 2026-12-18 — where things were

Searched: every repo on Marq's GitHub account (about 200) for smoke, mirror, lyra, unreal.

- **The prototype is this repo**, `mhvnsnt/SMOKE-MIRROR-S-`: the Lyra Starter Game for UE 5.3
  is already transplanted at the root (`Lyra.uproject`, `Content/` as Git LFS, `Plugins/`,
  `Source/`), plus the browser build (React Three Fiber) used as the preview and test surface
  (D12), plus the substrate (palette, materials, shape grammar) in `data/`.
- **Lyra** also lives in `mhvnsnt/Lyra` (public fork); **Unreal Engine** source in
  `mhvnsnt/UnrealEngine` (private fork). Neither needed copying: Lyra is already in this repo,
  and the engine is the pinned UE 5.3 (D2).
- The promo lives in `mhvnsnt/TRIPPEDD-Production-studios-`
  (`production/TRIPPEDD_EP01/breaks/promos/smoke-and-mirrors.json`), built from seven cropped
  plates, now copied into `docs/reference/images/cropped/` so the gate can test against them.

## 2026-12-18 — round 1

Before: the browser build was very dark, a few big black shapes, one amber rake, a WASD hint
and joystick on screen (`docs/reference/dev-log/10-react-amber-rake-current.png`).

What was built (process written up in [`LOOK-SPEC.md`](LOOK-SPEC.md)):

1. `data/look-spec.json` — the look as data: tokens, lighting rules, materials, fog, grade,
   camera, seven cinematic shots (one per plate), and the gate thresholds.
2. `src/look/` — visible light shafts and blades, haze, dust, light pools, an environment
   probe for chrome, a wet reflective floor, four new rooms (fixture corridor, rings hall,
   lattice, threshold) and the chamber's light, a colour grade, and a seven-shot attract loop.
3. Title and cinematic now show no control text. The joystick only appears after a touch.
4. `tools/look/capture.mjs` and `tools/look/gate_look.mjs` — frames are captured from the
   game's own renderer and must pass the gate; the promo plates must pass it too.
5. `tools/ue/build_look_level.py` — the same look for Unreal, read from the same JSON.
   Written, not yet run (no engine in the agent's container).

What was learned:

- The reference images 01–06 in `docs/reference/images/` are full phone screenshots; the
  picture is only the middle band. Gating against them measured the phone UI. The cropped
  plates are the real target.
- A square "box" blade draws as a hard plank. An elliptic cross-section lets the
  view-facing falloff soften its edges.
- A near-mirror chrome material reflecting a black probe reads as black. The probe has to
  hold the room's cold violet so chrome faces away from the blade keep the blue.
- Glow cards on walls read as blobs past a low strength; keep wall washes tall, thin, faint.

Proof frames for this round: [`proof/`](proof/).

## 2026-12-18 — round 2

No new words from Marq this round. The round was asked for by the project's coordinator
(its words, not Marq's): "bring the chrome cluster up to plate 07 and widen the walk-mode
rooms so you can actually step into them, then test walking, not only the attract loop.
Then keep pushing on Unreal and Lyra as far as you can from here, for example by checking
the script's syntax or any headless UE route your repos have. Merge every round, add
proof to the proof folder, and give a percent for each area."

What was built:

1. **Walk mode.** `src/look/walkable.js` holds the floor plan as data: chamber, doorway,
   fixture corridor, four side rooms off it (z -24 and -33, both sides), rings hall, lattice,
   threshold, door and the burn. `?mode=walk` starts straight in the game. The old inline
   `walkable()` in `Act0.jsx` is gone; the player now reads this file.
2. **Walk tests.** `tests/walk.test.mjs` (CI, no browser) proves every room is reachable
   from the spawn, the walls hold, the burn door can be reached, and the cluster's collision
   box covers the cluster as placed. `tools/look/walk.mjs` drives the real game in a headless
   browser with the keyboard: switch, round the cluster, into both side rooms, across the
   rings hall to both slits, through the lattice, up the threshold, into the burn, then
   pushes into three walls. Result this round: every leg reached, every wall held.
3. **Chrome cluster.** Three findings, three fixes:
   - The shape grammar's cluster is about 13 m tall at scale 1 and ran through the 10 m
     ceiling, so the camera only ever saw slabs. It is now placed from
     `look-spec.json -> shapes.cluster_placement` at 0.45 (about 4.4 m), under the skylight
     with air above it, like plate 07. The derived shape itself is unchanged.
   - `sample.chrome` is `#2A2D36` with reflectivity 0.9. As a metal, base colour is
     reflectance, so it rendered as a 3% mirror (black glass). `Generated.jsx` now takes the
     hue from base_color and the strength from reflectivity for metals.
   - The reflection probe was a coloured room, so faces read as flat royal blue. It is now a
     dark room with a violet skylight overhead, a hot amber blade on the left with a broad
     dim amber wash under it, a tighter rake on the right, and a dim violet wall behind the
     viewer. Faces turned to the blade go amber, faces turned away hold the cold.
   - The cold shaft under the skylight was strong enough to hide the cluster; it is softer.
4. **Unreal.** `tools/ue/build_look_level.py` was checked name by name against the engine
   source in `mhvnsnt/UnrealEngine` (see [`UNREAL-CHECK.md`](UNREAL-CHECK.md)). One bug found
   and fixed: the fog's volumetric switch is `enable_volumetric_fog`, not `volumetric_fog`.
   Finding: that fork's `release` branch is UE **5.8.2**, while this project is pinned to
   **5.3** (D2). The script only uses calls that exist in both as far as the source shows,
   but it has still never run inside an editor.

What is not done:

- The cluster's shape is still stacked slabs, where plate 07 has crossed, leaning prisms
  and floating shards. That lives in the shape grammar (`data/substrate/shape-language.json`),
  not in the look layer.
- The Unreal script does not place the cluster yet (the grammar runs in JS only).

Proof frames for this round: [`proof/round-2/`](proof/round-2/).

## 2026-12-18 — round 3

No new words from Marq this round. The round was asked for by the project's coordinator
(its words, not Marq's): "Round 2 looks good. Go straight into round 3 with no stop: reshape
the chrome cluster to plate 07 (crossed prisms, floating shards), light the lattice passage,
give the Unreal script the cluster. Also from the walk sheet: frames 4 and 12 are a flat
blown-out yellow (walking into the door glow fills the whole screen), and frame 9 is pure
black. Cap the door-glow exposure up close and add both to the walk gate (no frame all
black, no frame all clipped). Same rules as before: verbatim dev log, push everything, merge
to main, proof into /mnt/project-files/smoke-and-mirrors-proof/round-3-2026-12-18/, % per
area."

What changed:

1. **Chrome cluster to plate 07.** The shape grammar gained two additive params on its
   `asymmetry` move: `sides` (leaning prisms on two opposite sides, not round a ring) and
   `cross` (they lean inward, so they cross). The `chrome_cluster` derivation now has 6
   leaning prisms at 28 to 40 degrees, 3 blades pitched up to 36 degrees, 5 floating shards
   above, around 1 core. It is accepted on its first attempt with every gate passing, and
   it still stands taller than it is wide (1.31), which the substrate tests require.
2. **Black frames.** Cause: walking face-first into an unlit wall gave a mean luma of 0.021.
   Concrete walls now carry a faint void-blue emissive through a noise map, so a wall up
   close shows the void, never black.
3. **Blown frames.** Two causes: the side-room back panels at arm's length, and the burn
   behind the door. Both are now `HotPanel`s that ease down as the walker closes in,
   measured to the panel's nearest point. The first round-3 walk still clipped 7 frames at
   the foot of the burn, because a 16 m panel was measured to its centre, about 6 m away;
   measuring to the nearest point fixed it.
4. **Walk gate.** `look-spec.json -> gate.walk_frame`: no frame under 0.03 mean luma, no
   frame with more than 35% of pixels clipped. `walk.mjs` checks every frame as it records;
   `tools/look/gate_walk.mjs` checks a recorded walk, and its self-test proves it refuses
   black frames, clipped frames, and round 2's walk (43 bad frames). In CI and still-works.
5. **Lattice passage.** Amber jamb left, cold jamb right, each with its own spill light,
   at the way out of the rings hall. Mirrored in the Unreal plan.
6. **Unreal gets the cluster.** `tools/look/export_cluster.mjs` writes the grammar's 15
   accepted nodes, placed and in Unreal's frame, to `data/generated/chrome-cluster-ue.json`.
   `build_look_level.py` spawns one chrome cube per node, rotated with
   `MakeRotationFromAxes` (checked in the engine source). A test and a CI `--check` keep the
   export equal to the grammar. Never run in an editor yet.

Proof frames for this round: [`proof/round-3/`](proof/round-3/).
