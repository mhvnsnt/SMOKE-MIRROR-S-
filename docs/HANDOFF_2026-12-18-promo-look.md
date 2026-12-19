# Handoff — the promo look round (Dec 18, 2026)

Read this, then [`docs/look/LOOK-SPEC.md`](look/LOOK-SPEC.md) and [`docs/look/DEVLOG.md`](look/DEVLOG.md).

## What this round did
Brought the game toward the look of the Smoke & Mirrors promo (cut in
mhvnsnt/TRIPPEDD-Production-studios-, `production/TRIPPEDD_EP01/breaks/promos/smoke-and-mirrors.json`).
Marq's words are logged verbatim in the dev log.

- `data/look-spec.json` — the look as data, the seven cinematic shots, the gate thresholds.
- `src/look/` — light shafts, haze, dust, reflections, wet floor, four new rooms, grade, attract loop.
- `tools/look/capture.mjs` — stills and a clip from the game's own renderer.
- `tools/look/gate_look.mjs` — the look gate; `--self-test` proves the promo plates pass it.
- `tools/ue/build_look_level.py` — builds `L_SM_PromoLook` + `LS_SM_Attract` in UE 5.3 from the same spec. **Never run yet.**
- Proof frames: `docs/look/proof/` (stills, contact sheet, clip).

## How to see it
`npm install && npm run dev`, then open `http://127.0.0.1:5173/?mode=cinematic` (attract loop,
no text on screen) or the plain URL to play (title → menu → walk; the switch wakes the corridor).
Add `&shot=N` (0–6) to hold one shot.

## Next steps, in order
1. Run `tools/ue/build_look_level.py` once in UE 5.3 on Marq's machine or the self-hosted
   `[self-hosted, unreal]` runner; screenshot `LS_SM_Attract`; tune light intensities and the
   exposure bias marked `tune on first run`; run the look gate on those frames.
2. Chrome cluster: it still reads darker and flatter than plate 07. Raise the blade hit on its
   near planes (this is the one gap the gate does not yet measure).
3. Raise gate thresholds once the Unreal frames are in (only upward, only while the plates pass).
4. Phone check of the browser build at full frame rate (the proof frames were rendered in
   software with no GPU).

## Spawn / Savi games for this repo
Checked the master table (https://github.com/mhvnsnt/m-spawn/blob/main/SPAWN_GAMES.md) on
Dec 18, 2026: **no Spawn game is mapped to Smoke & Mirrors yet.** Game 2
(https://www.spawn.co/@mhvnsnt/game-2, identity still to confirm) is the only unmapped one.
When a Spawn game for this repo starts, put its code under `spawn/` here and add its links
to this list. Muse's Spawn handle and the copy procedure are in
[`HANDOFF_2026-12-14.md`](HANDOFF_2026-12-14.md).

## Round 2 (same day)
Done: walk mode widened and tested end to end (`src/look/walkable.js`, `tests/walk.test.mjs`,
`tools/look/walk.mjs`); chrome cluster placed at plate 07 scale with two-temperature
reflections; Unreal script checked name by name against `mhvnsnt/UnrealEngine` source
([`look/UNREAL-CHECK.md`](look/UNREAL-CHECK.md)), one fog bug fixed. Proof:
[`look/proof/round-2/`](look/proof/round-2/). Dev log: [`look/DEVLOG.md`](look/DEVLOG.md).

Next steps now, in order:
1. Step 1 above still stands (first real Unreal run). Note the engine fork's `release`
   branch is 5.8.2 while the project is pinned to 5.3.
2. Cluster shape: change the `chrome_cluster` derivation in
   `data/substrate/shape-language.json` toward plate 07's crossed, leaning prisms and floating
   shards (more lean, two diagonal members, two suspended shards). It must still pass its
   own gates.
3. Port cluster placement to the Unreal script (export the derived nodes to JSON first).
4. Spawn / Savi games: unchanged, none mapped to this repo (checked Dec 18).

## Round 3 (same day)
Done: chrome cluster reshaped toward plate 07 in the grammar (crossed leaning prisms,
floating shards); lattice passage lit; walls never go black up close; light panels ease off
at arm's length; a walk frame gate (`tools/look/gate_walk.mjs`, no all-black or all-clipped
frame) in CI and still-works; the Unreal script now builds the same cluster from
`data/generated/chrome-cluster-ue.json`. Proof: [`look/proof/round-3/`](look/proof/round-3/).

Next steps now, in order:
1. First real Unreal run (unchanged). Engine fork `release` is 5.8.2, project pinned to 5.3.
2. Cluster: plate 07's prisms are long and thin with bright edges; the browser's read as
   chunkier. Thinner prisms and an edge-light pass on the chrome material are next.
3. Lyra: bring the walk into a Lyra experience (pawn, input, camera) once Unreal runs.
4. Spawn / Savi games: unchanged, none mapped to this repo (checked Dec 18).
