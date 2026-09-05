# AI STUDIO PREVIEW RUNTIME

**This is not Unreal Engine. It is not the game.**

A browser-playable test harness for iterating on Smoke & Mirrors interaction
concepts without waiting on a multi-gigabyte Android cook.

    Unreal / Lyra  ──▶  Android APK  ──▶  phone     AUTHORITATIVE
    Preview harness ──▶ browser                      TEST SURFACE ONLY

## What it is for

Fast iteration on: the Act 0 progression loop, visibility rules,
invisible-but-solid collision, switch interaction, light falloff and colour
response, and world-state persistence.

## What it is NOT

- Not Unreal Engine running in a browser. That is impossible; UE5 has no web
  target (Epic removed HTML5 export in 4.24).
- Not the canonical implementation. Behaviour disagreements are resolved by the
  Unreal build, always.
- Not a performance or rendering reference. Nothing here predicts how the game
  looks or runs on a phone.

## Mirrored, not invented

The harness loads the project's canonical data at runtime:

    /data/palette.json        colours, semantics, the blue escalation
    /data/act0-beats.json     the beat sequence and the 12–18 m pacing gate

Changing `palette.json` changes the preview. That is deliberate — the preview
follows the spec rather than drifting from it.

## Honest abstractions

Where a browser cannot faithfully represent a mechanic, the smallest honest
substitute is used and named here:

| Unreal | Preview | Boundary |
| --- | --- | --- |
| Deterministic C++ optical simulation with recursion, materials, spectral response | Per-column inverse-square falloff, additive colour mixing | No reflection, refraction, scatter or absorption. Demonstrates *reveal*, not optics. |
| Chaos physics, full 3D collision | 2D circle-vs-grid collision on a fixed plane | No gravity, no rigid bodies, no stacking. Collision is independent of visibility, which is the point (Law 4). |
| Full 3D rendering, Lumen-capable | Grid raycaster, vertical columns | Axis-aligned walls only. No verticality, no ceilings, no arbitrary geometry. |
| Seed + delta world persistence | `localStorage` snapshot | Single-player, single-device, no authorship tracking. |
| Enhanced Input, device-aware glyphs | Keyboard + touch, CommonUI-style contextual prompt | Demonstrates the contextual-prompt pattern, not the real input stack. |

**Law 4 is faithfully represented.** Collision never consults lighting. Walls
are solid in total darkness. That mechanic is real here.

## Running it

    npm run dev        # http://localhost:3000

AI Studio serves it from the repository root automatically.

## Regression test

    npm run dev                  # one shell
    npm run test:preview         # another (needs playwright)

Verifies the Act 0 beat sequence, the 12–18 m distance pacing gate, Law 4
(a wall receiving zero light is still solid), and that world state survives a
reload. It found a real temporal-dead-zone bug on the restore path the first
time it ran, which is the harness earning its keep.

## Controls

| | Desktop | Touch |
| --- | --- | --- |
| Move | `W A S D` / arrows | left-half virtual joystick |
| Look | mouse drag, or `Q`/`E` | right-half drag |
| Interact | `E` / `Space` | contextual button |
| Reset world | `R` | on-screen |
