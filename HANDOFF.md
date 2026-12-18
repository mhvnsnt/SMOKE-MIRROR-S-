# HANDOFF — SMOKE-MIRROR-S-

**Last updated: 2026-11-22 (America/New_York).**
**Repo:** `mhvnsnt/SMOKE-MIRROR-S-` (PRIVATE), default branch `main`.
**Purpose of this file:** any agent that picks up work here reads this FIRST, then the linked docs. It states what we've done, where we're at, and what we're working toward — so the owner can say "go to this repo, pick up the work" and you just know. Update this file in the same PR whenever the state changes (add, don't delete).

## 1. What this repo is

SMOKE & MIRRORS — a native Unreal Engine 5 game. Mobile-first, Android first, controller and touch both first-class. "Turn on the lights..." — darkness → movement → green switch → discovery. That is what Version 1 is: a complete, finishable, atmospheric first-person exploration game.

The one sentence (README): "The player is allowed to misunderstand the universe. The universe must never simplify itself merely because the player has misunderstood it."

The world is made of nine things, not nine features: LIGHT + COLOR + MATTER + MATERIAL + GEOMETRY + PHYSICS + SPACE + PERCEPTION + PERSISTENCE. The player believes these are separate playable systems and can play them that way for hours. The freedom is real. The separation is the illusion.

It is completely independent from Bannon — no shared character, controller, ragdoll, namespace, dependency, or architecture. Any future relationship is one-way, optional, at module level, and later.

## 2. Where we're at

### DONE
- **Show bible + constitution (2026-09 → 2026-10-09):** `docs/constitution/` (00–21, the master constitution + 15 immutable laws), `docs/production/DECISIONS.md` (locked owner decisions), `docs/production/ROADMAP.md`, `docs/production/DEVELOPMENT-MILESTONES.md` (M0–M6 + identity burn-down), `docs/production/LYRA-RECONSTRUCTION-AUDIT.md`. Merged as PR #3 (show-bible owner answers).
- **Sale-status owner rule (2026-10-14):** PR #4.
- **No-data-loss rules (2026-10-14):** merged as PR #5.
- **Working method statement (2026-10-27):** last commit on main (`b1786ce`). Last push 2026-10-27.
- **Chassis in place:** the complete Lyra Starter Game (UE 5.3) is the base — `Lyra.uproject`, `Config/`, `Content/`, `Source/`, `Plugins/`, `Build/`. Engine pinned at UE 5.3 — not an agent's call to change.

### IN PROGRESS
- **Open PR #6 (2026-10-17, unmerged):** "ANTI-CLOBBER LAWS (owner 2026-10-17 — the DXMMII 54k-file wipe)", branch `anti-clobber-laws`. Stale law-doc PR. Not mine to merge — owner decision.
- **Next action (per README, not yet done):** `docs/production/M0-TRANSPLANT-PROCEDURE.md` — how the Lyra transplant is actually done. M0 is the next milestone: prove the entire chassis first, then transform it. No lane is running it right now.

### BLOCKED
- Nothing hard-blocked. The game is paused, not stuck — no lane is assigned to M0 right now.

## 3. What we're working toward

Version 1: a complete, finishable atmospheric first-person exploration game on mobile — darkness → movement → green switch → discovery. Build order is M0–M6 in `docs/production/DEVELOPMENT-MILESTONES.md`: M0 proves the Lyra chassis, then the game is layered on top of it. Nothing is amputated because V1 does not expose it — a plugin shipping `EnabledByDefault: false` is compiled and complete while contributing no actors, no input, no UI. **Retained is not activated.** During development the developer sees Lyra (deliberately, as confirmation the base is real); by alpha, no Lyra identity reaches a player.

Non-negotiables (README): collision never derives from visibility; the renderer never decides a gameplay outcome (Lumen is never load-bearing); no greyed-out future; the world does not reset (no New Game+, only World Continuation State); the world never announces its own connections; never show the player the possibility ceiling; no fixed master palette (established colors are anchors, never replaced — only added to).

## 4. Standing rules that apply here

- **Branch → PR → merge, always.** Never push to main directly. Add-only, zero-conflict PRs, no force pushes.
- **Checkpoint-and-save law:** CHECKPOINT.md first, update after every step; the repo is the save; resume, never restart.
- **No-temp-storage law:** nothing in /tmp or any wipeable location, ever. Everything goes straight into the repo or a durable folder the second it exists.
- **Real-source-only:** the game is built from the actual Lyra chassis and real UE systems, wired up fully. No hand-tooled lookalikes.
- **Design decisions live in `docs/constitution/` or they are not decisions.** Never put a decision in a code comment, commit message, or chat log.
- **Locked owner decisions (`docs/production/DECISIONS.md`) may not be changed by an agent.** Superseded decisions (`docs/production/SUPERSEDED-DECISIONS.md`) are already reversed — do not resurrect them.
- **Engine pinned at UE 5.3.** Not an agent's call to change.
- **Every proposed mechanic must pass the four questions** (enjoyable alone? interacts naturally? unexpected consequences? no tutorial needed for every interaction?) before it is built.
- **Never kill in-progress work.** Never delete game files or other lanes' work without the standing verification rules.

## 5. Key files and paths

| What | Where |
|---|---|
| Read before writing any code | `docs/constitution/00-INDEX.md`, `02-IMMUTABLE-LAWS.md`, `04-ACT-0.md`, `05-WORLD-SUBSTRATE.md` |
| Locked owner decisions | `docs/production/DECISIONS.md` |
| Next action (M0 transplant) | `docs/production/M0-TRANSPLANT-PROCEDURE.md` |
| Roadmap + milestones | `docs/production/ROADMAP.md`, `docs/production/DEVELOPMENT-MILESTONES.md` |
| Lyra chassis audit | `docs/production/LYRA-RECONSTRUCTION-AUDIT.md` |
| Decisions already reversed | `docs/production/SUPERSEDED-DECISIONS.md` |
| Engine project | `Lyra.uproject`, `Config/`, `Content/`, `Source/`, `Plugins/`, `Build/` |
| Machine-readable extracts | `data/` |
| Agent orchestrator / CI | `app/applet/` |

## 6. Open decisions needing the owner

- **Open PR #6 (anti-clobber laws):** merge, close, or leave? His call.
- **When does M0 start?** The transplant procedure is written; starting it is his call, not a lane's.

## 7. How to pick up

1. Read this HANDOFF.md first, then `README.md` and `docs/constitution/00-INDEX.md`.
2. Read `docs/production/DECISIONS.md` before touching anything — locked decisions are not yours to change.
3. The next action is M0 in `docs/production/M0-TRANSPLANT-PROCEDURE.md` — start there only when he says to.
4. Land work branch → PR → merge, add-only.
5. Update this HANDOFF.md in the same PR when the state changes. Verify with your own eyes before claiming anything done.

<!-- STANDING-RULES-2026-12-16 -->
## Standing rules (owner, 2026-12-16 — correct by default, never make him repeat these)

- 2D IS 2D, 3D IS 3D LAW (user, 2026-12-16): across all show/cartoon/anime repos, 2D and 3D versions stay separate unless he merges them. Some shows are 2D-only, some 3D-only, some (e.g. Cape Jones) have both. 2D means real 2D animation: drawings, Grease Pencil rigs, generated images/frames and video made the 2D way. 3D means real 3D models/rigs animated the 3D way. Never present 3D from a flat angle or 2.5D as the 2D version, and never present 2D/2.5D as the 3D version. Higgsfield/Kling 4.5/Wan/GPT-6.3 Astra (reel 2026-12-16) get researched, pulled in and wired into all show/cartoon/anime repos under this law: generated video is a 2D-route tool (panels/frames to shots, Grease Pencil cleanup/rigs) and, for 3D shows, previz/reference/inserts only; final 3D stays real 3D rigs in Godot/Blender.

- FINISH FIRST LAW (user, 2026-12-16, all games/shows/everything): agents keep building pipelines, tests, inventories and fixes around the work instead of finishing anything; an animator/studio would have finished Episode 1 by now, AI is supposed to help not hinder, and he has nothing finished to show. From now on every project drives ONE locked-scope finished thing first (rough cut episode, playable match/build) with draft-first proof he can watch/play, polish after. No new pipeline/inventory/perfection lane may jump ahead of the finishable deliverable; reports lead with the finished/watchable/playable thing or exactly what blocks it.

- READY BEFORE CREDITS (user, 2026-12-16): never spend generation credits/money until everything is ready first (script locked, model sheets, start/end frames, prompts, voice, edit timeline) and shown to him; jumping the gun and spending to do it wrong is the failure he keeps catching. Prefer free top-level routes that do as good or better (open weights, daily free tiers) before paid credits.

- ACCOUNTS/TOOLS WIRED INTO REPOS (user, 2026-12-16): everything that can go into show/game work (tools, accounts he authorises, credit routes, top industry-standard method) gets wired directly inside the repos as a non-secret registry/pipeline pack, so he never has to repeat "go get this, go use this, find the best way" to agents again. He has Google AI Pro Flow credits, including a second Google account Marquise Whitaker Gmail account with way more Flow/Veo credits; Higgsfield free account holds 10 welcome credits untouched. No passwords/credential values in repos, ever; saved logins stay in Secure Vault, agent clicks Google/account/Continue.

- CORRECT BY DEFAULT (user, 2026-12-16): work should be done so correct that all he has to do is come in with new ideas. He should not still be repeating something said three months ago a hundred times a day. Every standing rule is applied without being re-asked, checked against the repos/memory/registry before acting and before reporting; if he has to repeat a rule, that is an agent failure to record and fix permanently, not a new instruction.

Tools/accounts registry: docs/higgsfield-anime-pipeline/TOOLS_AND_ACCOUNTS.md in show repos (Flow Pro primary incl. Marquise Whitaker Gmail Pro pool, Higgsfield free 10cr held). Anti-slop: locked model sheets, storyboard start/end frames, Frames-to-Video + Ingredients, one action per short shot, draft-select-retake, Grease Pencil cleanup, edit/sound/captions; never one-prompt text-to-video as finished shot.
<!-- /STANDING-RULES-2026-12-16 -->

## 2026-12-18 — promo look round

The game now has a written look (`data/look-spec.json`, `docs/look/LOOK-SPEC.md`), a look gate
that the frames cannot fall below (`tools/look/gate_look.mjs`, in CI and the still-works list),
the promo's rooms and light in the browser build (`src/look/`), a seven-shot attract loop with
no text on screen (`?mode=cinematic`), and an Unreal level builder that reads the same spec
(`tools/ue/build_look_level.py`, not yet run in Unreal). Full handoff for this round, next steps
and the Spawn game list: [`docs/HANDOFF_2026-12-18-promo-look.md`](docs/HANDOFF_2026-12-18-promo-look.md).
