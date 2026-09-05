# LOCKED PRODUCTION DECISIONS

Decisions made by the project owner. **Locked** means an agent may not change
it, work around it, or "improve" it. Changing one requires the owner to say so
explicitly, in a commit that records what broke.

| # | Decision | Status |
| --- | --- | --- |
| D1 | Clean project; port selected Lyra infrastructure | LOCKED |
| D2 | Pin UE 5.3 | LOCKED |
| D3 | No fixed master palette; Act 0 palette is provisional; established colors are anchors | LOCKED |
| D4 | Asset loading is plugin-agnostic; glTFRuntime unverified | LOCKED |
| D5 | Substrate is 9 object components + 10 world domains | LOCKED |
| D6 | Continuation is a discovery layer, not an architectural branch | LOCKED |

---

## D1 — Clean project, port selected Lyra infrastructure

Smoke & Mirrors is **not** a renamed Lyra project. Lyra stays a
source/reference/infrastructure repository.

**Port — steal the boring, solved engineering:**

- Enhanced Input
- CommonUI
- GameSettings / configuration patterns
- platform abstraction
- save / persistence infrastructure where appropriate
- proven UE mobile configuration
- useful build / CI infrastructure

**Do not inherit — shooter assumptions carried in because they were already there:**

- weapon-centric gameplay
- shooter inventory architecture
- unnecessary GAS dependencies
- shooter equipment assumptions
- combat-first player architecture

This keeps the project independent while still taking what is genuinely solved.

## D2 — Pin UE 5.3

The Lyra source here is 5.3, so the first vertical slice starts there rather
than introducing an engine migration simultaneously with everything else.

**The engine version is a locked production dependency, not something an agent
changes casually.** A deliberate upgrade happens later, after the foundational
systems have automated tests and compatibility checks.

## D3 — No fixed master palette

The Act 0 colors are **PROVISIONAL**, and they are an *opening visual
vocabulary*, not the game's palette.

    Act 0     #081052   deep, nearly-hidden blue — barely perceptible environment
      ↓
    Act I     #4000FF   the stronger blue atmospheric identity (ESTABLISHED)
      ↓
    Later     #FF8A00   and the other established colors become part of a much
                        larger optical / colour universe

**`#4000FF` was never superseded.** Only its placement in Act 0 was corrected.
It remains exactly where it was established, as the Act I atmospheric identity.

Colors are **data, not scattered literals**:

    Palette
     ├── Ambient.DeepBlue
     ├── Discovery.NeonGreen
     ├── Warm.Amber
     ├── Optical.Target.*
     └── Procedural.*

The game can then grow into an enormous color space without touching the
renderer. See `constitution/07-COLOR.md` and `data/palette.json`.

## D4 — Plugin-agnostic asset loading

glTFRuntime stays **CANDIDATE — NOT VERIFIED** until its supported engine
versions and licence are checked against UE 5.3.

Regardless of the outcome, the loading layer is abstracted:

    IProceduralAssetProvider
            ↓
        Asset System
            ↓
     ┌──────────────────┐
     │ glTFRuntime      │
     │ future loader    │
     │ native UE        │
     └──────────────────┘

We are not architecturally married to one plugin.

## D5 — The substrate is broader than seven

See `constitution/05-WORLD-SUBSTRATE.md`. Nine object components, ten world
domains, with TIME and ENTITY dormant.

## D6 — Continuation is a discovery layer

No architectural reset. No branch into separate "NG+" games. No assumption that
there is a final numbered layer. See `constitution/15`.

---

## The governing rule from this point forward

> **Every system added from this point forward must be capable of existing
> independently while remaining capable of affecting the entire world.**

That single sentence is what lets a player play for 40+ hours, believe they
have figured it out, reach what looks like New Game+, and discover it was never
a new game at all.

## The production philosophy

- Build the smallest visible game.
- Build the largest invisible foundation.
- Reveal capabilities slowly.
- Never invalidate earlier gameplay.
- Never require the player to understand the underlying system.
- Never reset the world simply because a new progression layer appears.
- Never hard-code the future narrative into today's mechanics.
