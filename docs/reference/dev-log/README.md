# DEV LOG — WHAT EACH ITERATION TAUGHT US

Chronological. Every image is a real capture from a running build, kept so the
next agent does not re-learn these the hard way.

**These are process, not target.** The target is
[`../images/07-PRIMARY-TARGET-chrome-cluster-amber-blade.png`](../images/07-PRIMARY-TARGET-chrome-cluster-amber-blade.png).

---

## Browser harness (canvas raycaster — superseded)

| | What it shows | Lesson |
| --- | --- | --- |
| `01-harness-first-render-too-dark.png` | Near-total black, a faint hint of wall | Ambient at 0.055 of `#081052` is *below* perceptible. Darkness must still resolve volume. |
| `02-harness-gate-fires-switch-visible.png` | Green spill from the left, beat advanced | The distance pacing gate works. Fires at ~12–14 m as specced. |
| `03-harness-switch-contained-glow.png` | Small green pool on one wall | **Correct switch reveal.** "The edge of a concrete wall, the switch housing" — nothing more. |
| `04-harness-switch-blowout-too-hot.png` | Entire frame flat green | Raising switch intensity to 1.6 / radius 9 destroys the surface underneath. Led to adding Reinhard tone mapping. |

## React + Three.js (current)

| | What it shows | Lesson |
| --- | --- | --- |
| `05-react-boot-screen.png` | Press-any-button entry | Frontend flow exists. |
| `06-react-lyra-style-frontend.png` | START EXPERIENCE / OPTIONS, gamepad hints | Lyra-*style*, not Lyra. Named honestly. |
| `07-react-switch-fills-screen-bug.png` | Screen-filling green rectangle | Collision let the player stand 0.2 m from the switch. Also: everything else is pure black — the `#000000` background bug. |
| `08-react-after-tonemap-fix.png` | Blue walls, pillar silhouette, small green beacon | **The tone-mapping fix.** r3f defaults to ACESFilmic, which crushes `#081052` (RGB 8,16,82) to black. Linear tone mapping preserved it. |
| `09-react-chrome-cluster-added.png` | Angular silhouette, blue skylight | Cluster reads. Amber missing — `target-position` is ignored by r3f and every light was aiming at the world origin. |
| `10-react-amber-rake-current.png` | Amber washing both flanks over reflective floor | Current state. Composition matches the reference; the chrome itself is still under-lit versus the target. |

---

## The four bugs worth never repeating

1. **`target-position` does nothing in r3f.** The default spotlight target sits
   at the world origin and is never added to the scene. Every "aimed" light
   silently aims at `0,0,0`. Mount a real target object and bind it.
2. **ACESFilmic tone mapping erases this game's entire colour range.** `#081052`
   renders as black. Use Linear.
3. **Fogging to `#000000`** puts a void a few units from the player's face.
   Fog to the ambient colour instead — darkness is atmosphere, not absence.
4. **All-or-nothing collision reads as invisible walls** even when the geometry
   is right. Test each axis separately so the player slides along a surface.

## The open gap

The chrome in `10` reads as silhouette. In the target plate the beam strikes
the facing planes hard enough to blow out while away-facing planes hold the
cold blue. That opposition across one object is the whole effect.

Per **D12**, the browser is not the rendering authority — Unreal with Lumen is.
These captures exist to give the UE implementation an exact composition to hit,
not to be polished further as an end in themselves.

## 2026-12-18 — the promo look round

The game was brought toward the Smoke & Mirrors promo. Frames, the clip and what was
learned are in [`docs/look/proof/`](../../look/proof/) and [`docs/look/DEVLOG.md`](../../look/DEVLOG.md);
how each piece is made and the look gate are in [`docs/look/LOOK-SPEC.md`](../../look/LOOK-SPEC.md).
`10-react-amber-rake-current.png` above is the "before" for that round.
