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
