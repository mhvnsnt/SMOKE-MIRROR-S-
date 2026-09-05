# LYRA INTEGRATION

> **This document's port/reject strategy is SUPERSEDED by D1a / Law 16.**
> Smoke & Mirrors now starts from the *complete* Lyra Starter Game. The
> authoritative source analysis is
> [`LYRA-RECONSTRUCTION-AUDIT.md`](LYRA-RECONSTRUCTION-AUDIT.md); the
> disposition table below survives as *eventual migration intent*, not as a
> transplant filter. Nothing listed "do not take" is deleted — it is deferred,
> intact and dormant.

## What Lyra actually is, here

Verified in this session against `mhvnsnt/Lyra`:

- `Lyra.uproject`, `EngineAssociation` **5.3**
- C++ modules: `LyraGame` (Runtime), `LyraEditor` (Editor)
- Targets: Client, Editor, Game, GameEOS, Server
- `Source/LyraGame` subsystems present: AbilitySystem, Animation, Audio,
  Camera, Character, Cosmetics, Development, Equipment, Feedback, GameFeatures,
  GameModes, Hotfix, Input, Interaction, Inventory, and more
- Plugins: ActorPalette, AsyncMixin, CommonGame, CommonLoadingScreen,
  CommonUser, GameFeatures, GameSettings, GameSubtitles, GameplayMessageRouter,
  LyraExampleContent, LyraExtTool, ModularGameplayActors, PocketWorlds,
  UIExtension
- Config for Android, iOS, Windows, Mac, Linux is present

It is a real, complete Unreal project. It is a legitimate 3D foundation.

## Eventual migration intent

*(Superseded as a transplant filter — read as KEEP/EXTEND/DEFER instead. The
full matrix is in the audit and in `data/lyra-migration-matrix.json`.)*

| Lyra area | Disposition |
| --- | --- |
| Project structure, build targets, platform config | **Take** |
| Enhanced Input setup, device handling | **Take as reference**, wrap in our own layer |
| CommonUI / CommonGame / GameSettings | **Take** — real menus are utility (`constitution/13`) |
| GameFeatures / Modular Gameplay | **Evaluate** — plugin-per-layer maps well onto continuation states |
| Camera system | **Take as reference** for the modular camera interface |
| Audio, loading screen, subtitles | **Take** |
| AbilitySystem (GAS) | **Defer.** Do not build V1 on it. Revisit only if Phase 6 entities need it |
| Equipment, Inventory, Cosmetics, Weapons | **Do not take.** V1 has no inventory, no equipment, no weapons (Law 3) |
| Lyra example content, character art, maps | **Do not take.** Wrong game, wrong tone |
| Shooter game modes, teams, scoring | **Do not take** |

## The renaming problem

Lyra's module, class prefix, and content paths are Lyra's. A Smoke & Mirrors
project that still says `LyraGame` everywhere will bleed Lyra's assumptions
into every future decision.

Decide early, once, and irreversibly: either rename the module and content root
to Smoke & Mirrors at the start, or start a clean project and port the
infrastructure listed above. Do not defer this — renaming a UE module after a
year of content is a multi-week hazard.

**SUPERSEDED — D1a: full Lyra Starter Game as the chassis.** The rename problem
below is still real and still must be solved once, early: see step 2 of the
audit's dependency order. `EpicSampleNameHash` (`451731683`) is replaced at the
same time.

**DECIDED — D2: engine pinned at UE 5.3.** It matches the Lyra source, avoids an
engine migration running concurrently with everything else, and is a locked
production dependency — not something an agent changes casually. A deliberate
upgrade comes later, once the foundational systems have automated tests and
compatibility checks.

## The pre-existing scaffolding in this repo

`app/applet` already contains:

- `.github/workflows/unreal-builder.yml` — self-hosted `[self-hosted, unreal]`
  runner, invokes `RunUAT BuildCookRun` for Android/iOS/Win64
- `.github/workflows/agent-orchestrator.yml` — issue/comment-driven Python
  agent with GCP OIDC workload identity
- `.github/agent/{core,tools}.py`, `infra/gcp/terraform`
- `scripts/bootstrap-unreal-runner.ps1`

This is preserved. Two notes:

1. `unreal-builder.yml` hardcodes `LyraStarterGame.uproject`. It will need the
   real project filename once the UE project lands. Do not change it before the
   project name is decided — changing it twice is worse than changing it once.
2. The Node/Vite shell at the repo root (`server.js`, `index.html`,
   `vite.config.ts`, `metadata.json`) is AI Studio scaffolding, not the game. It
   is left in place. See `REPO-LAYOUT.md` for where the UE project goes relative
   to it.

## Do not

- Do not import Bannon anything (`constitution/01`)
- Do not build a web version of Smoke & Mirrors. The game is a native UE5
  mobile game. A browser mockup would be a fourth thing to maintain and would
  teach us nothing about the thing that matters — how darkness reads on a phone
