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
