# SMOKE & MIRRORS

A native Unreal Engine 5 game. Mobile-first, Android first, controller and touch
both first-class.

    darkness → movement → green switch → discovery

That is what Version 1 is. It is a complete, finishable, atmospheric
first-person exploration game, and it is true.

It is also not the whole thing.

---

## The one sentence

> The player is allowed to misunderstand the universe.
> The universe must never simplify itself merely because the player has
> misunderstood it.

## What the world is made of

    LIGHT + COLOR + MATTER + MATERIAL + GEOMETRY
      + PHYSICS + SPACE + PERCEPTION + PERSISTENCE

Nine words. Not nine features. Nine ways the player will eventually learn to
describe one universe.

The player will believe these are separate playable systems, and they will be
able to play them that way for hours. The freedom is real. **The separation is
the illusion.**

---

## Read this before writing any code

| Start here | |
| --- | --- |
| [`docs/constitution/00-INDEX.md`](docs/constitution/00-INDEX.md) | the master constitution |
| [`docs/constitution/02-IMMUTABLE-LAWS.md`](docs/constitution/02-IMMUTABLE-LAWS.md) | fifteen rules that cannot be broken |
| [`docs/constitution/04-ACT-0.md`](docs/constitution/04-ACT-0.md) | the first three minutes, beat by beat |
| [`docs/constitution/05-WORLD-SUBSTRATE.md`](docs/constitution/05-WORLD-SUBSTRATE.md) | the architecture that makes the lie technically real |
| [`docs/production/DECISIONS.md`](docs/production/DECISIONS.md) | **locked owner decisions — an agent may not change these** |
| [`docs/production/LYRA-RECONSTRUCTION-AUDIT.md`](docs/production/LYRA-RECONSTRUCTION-AUDIT.md) | the Lyra chassis: what we inherit and how |
| [`docs/production/DEVELOPMENT-MILESTONES.md`](docs/production/DEVELOPMENT-MILESTONES.md) | M0–M6 and the identity burn-down |
| [`docs/production/M0-TRANSPLANT-PROCEDURE.md`](docs/production/M0-TRANSPLANT-PROCEDURE.md) | **next action** — how the Lyra transplant is actually done |
| [`docs/production/MOBILE-SIZE-STRATEGY.md`](docs/production/MOBILE-SIZE-STRATEGY.md) | 50–100 MB target, three content tiers, the levers |
| [`docs/production/ROADMAP.md`](docs/production/ROADMAP.md) | build order |
| [`docs/production/SUPERSEDED-DECISIONS.md`](docs/production/SUPERSEDED-DECISIONS.md) | **decisions already reversed — do not resurrect them** |

## Layout

    docs/constitution/   design law, 00–21
    docs/production/     roadmap, scope, capability map, source tree, integration
    docs/reference/      visual references and the rules extracted from them
    data/                machine-readable extracts — what generators and agents read
    app/applet/          agent orchestrator, CI, terraform (existing)

Design decisions do not live in code comments, commit messages, or chat logs.
They live in `docs/constitution/` or they are not decisions.

## The four questions

Every proposed mechanic must pass before it is built:

1. Can the player enjoy this independently? — must be **yes**
2. Does it interact naturally with the rest of the world? — must be **yes**
3. Can those interactions produce unexpected consequences? — should be **yes**
4. Does it need a tutorial to explain every interaction? — must be **no**

## The governing rule

> Every system added from this point forward must be capable of existing
> independently while remaining capable of affecting the entire world.

Build the smallest visible game. Build the largest invisible foundation.

## Non-negotiables, in brief

- Collision never derives from visibility. Invisible does not mean nonexistent.
- The renderer never decides a gameplay outcome. Lumen is never load-bearing.
- No greyed-out future. If it isn't discovered, its category isn't in the UI.
- The world does not reset. There is no New Game+, only World Continuation State.
- The world never announces its own connections.
- Never show the player the possibility ceiling.
- There is no fixed master palette. Established colors are anchors and are never
  replaced — only added to.
- Engine is pinned at **UE 5.3**. Not an agent's call to change.

## The chassis

Smoke & Mirrors starts from the **complete** Lyra Starter Game (UE 5.3) and
layers itself on top. Nothing is amputated because V1 does not expose it.

Lyra's Experience + Game Feature system already implements this game's central
idea: a plugin shipping `EnabledByDefault: false` is compiled and complete while
contributing no actors, no input and no UI. **Retained is not activated.**

During development the developer sees Lyra — deliberately, as confirmation the
base is real (D7). By alpha, no Lyra identity reaches a player.

    Prove the entire chassis first. Then transform it.

## Independence

Completely independent from Bannon. No shared character, controller, ragdoll,
namespace, dependency, or architecture. Any future relationship is one-way,
optional, at module level, and later.
