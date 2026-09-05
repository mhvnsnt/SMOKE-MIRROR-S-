# LOCKED PRODUCTION DECISIONS

Decisions made by the project owner. **Locked** means an agent may not change
it, work around it, or "improve" it. Changing one requires the owner to say so
explicitly, in a commit that records what broke.

| # | Decision | Status |
| --- | --- | --- |
| D1 | ~~Clean project; port selected Lyra infrastructure~~ | **SUPERSEDED by D1a** |
| D1a | Full Lyra Starter Game as the chassis; Smoke & Mirrors layers on top | LOCKED |
| D2 | Pin UE 5.3 | LOCKED |
| D3 | No fixed master palette; Act 0 palette is provisional; established colors are anchors | LOCKED |
| D4 | Asset loading is plugin-agnostic; glTFRuntime unverified | LOCKED |
| D5 | Substrate is 9 object components + 10 world domains | LOCKED |
| D6 | Continuation is a discovery layer, not an architectural branch | LOCKED |
| D7 | Lyra Baseline Verification Rule | LOCKED |
| D8 | `Lyra.uproject` at the repository root | LOCKED |
| D9 | Mobile size targets; reduce by cook exclusion, never by deleting systems | LOCKED |
| D10 | Distribution: small base package, optional downloadable/generated content, never arbitrary asset streaming | LOCKED |
| D11 | Verification hierarchy; `main` is canonical; every environment identifies the build by commit SHA | LOCKED |
| D12 | Capability boundary between the Unreal runtime and the preview harness | LOCKED |
| D13 | Agent-first operations — automate rather than instruct | LOCKED |
| D14 | **No drift until the game is done** — highest-priority behavioural rule | LOCKED |

---

## D1 — SUPERSEDED BY D1a

*Original decision, retained for the record (Law 14 — anchors are not deleted):*

> Smoke & Mirrors is not a renamed Lyra project. Lyra stays a
> source/reference/infrastructure repository. Port Enhanced Input, CommonUI,
> GameSettings, platform abstraction, persistence, mobile config and CI; do not
> inherit the shooter assumptions.

**Reversed by the owner.** Reason: filtering Lyra down to selected
infrastructure means spending months rebuilding menus, settings, input,
character frameworks and inventory architecture before there is a game at all —
and it discards solved engineering for no gain. The port/reject lists below
survive as the *eventual* migration intent, not as a transplant filter.

## D1a — Full Lyra Starter Game as the chassis

**Start from the complete Lyra Starter Game and layer Smoke & Mirrors on top.**
Nothing is amputated because Smoke & Mirrors does not need it on day one.

    LYRA STARTER GAME  (complete: framework, experiences, front end, menus,
    settings, input, characters, cameras, animation, abilities, equipment,
    inventory, weapons, AI, multiplayer, maps, audio, VFX, platform support)
            ↓
    SMOKE & MIRRORS  (world object substrate: light, colour, matter, material,
    geometry, physics, space, perception, persistence, time*, entity*)

Constitutional form: **Law 16**. Full source audit:
`LYRA-RECONSTRUCTION-AUDIT.md`. Machine-readable matrix:
`data/lyra-migration-matrix.json`.

The audit's headline finding is that Lyra's Experience + Game Feature system
**already implements the Great Systems Lie** — a registered-but-inactive Game
Feature is complete in the codebase and genuinely absent from the player's
game. We inherit the mechanism rather than building it.

Migration proceeds by `KEEP → EXTEND → RE-SKIN → REPLACE → DEFER`, and nothing
is marked REMOVE.

### What was originally listed to port *(now: what we extend first)*

**Highest-value inherited systems:**

- Enhanced Input
- CommonUI
- GameSettings / configuration patterns
- platform abstraction
- save / persistence infrastructure where appropriate
- proven UE mobile configuration
- useful build / CI infrastructure

**Deferred — kept intact and dormant, never built upon in V1:**

- weapon-centric gameplay
- shooter inventory architecture
- unnecessary GAS dependencies
- shooter equipment assumptions
- combat-first player architecture

These are not removed. `GameplayAbilities` in particular is a *public*
dependency of the entire `LyraGame` module — "defer GAS" means do not build
Smoke & Mirrors gameplay on it, never delete it.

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

## D7 — The Lyra Baseline Verification Rule

Owner's phrasing, verbatim and binding:

> The complete Lyra Starter Game is the development starting state, not a
> player-facing shipping state. The developer must first verify the transplanted
> Lyra Starter Game as a complete, clean, playable mobile/gamepad experience
> before Smoke & Mirrors transformation begins. Once verified, development
> proceeds by progressively transforming that complete chassis into Smoke &
> Mirrors. The final game must not retain Lyra's player-facing identity. The
> purpose of the Lyra baseline is to provide a known-good, complete substrate
> from which Smoke & Mirrors is built, not to define what Smoke & Mirrors
> players are shown.

**This alters nothing about Act 0.** Act 0 remains darkness → movement →
invisible solid world → `#081052` → green switch → discovery. `#4000FF` keeps
its established Act I scope. The Lyra menu/weapon/gameplay experience exists
only so the developer can verify the chassis before transforming it. Once the
Smoke & Mirrors experience is entered, the curtain is gone.

Operational form: `DEVELOPMENT-MILESTONES.md` (M0–M6).
Constitutional companion: **Law 16**.

## D8 — The UE project lives at the repository root

    SMOKE-MIRROR-S-/
    ├── Lyra.uproject        ← renamed at M1
    ├── Config/
    ├── Content/
    ├── Plugins/
    ├── Source/
    ├── docs/
    ├── data/
    ├── .gitattributes
    └── .gitignore

Matches every UE convention and Lyra's own assumptions. The existing Node
scaffolding coexists. At M1 the `.uproject`, module and target names, and CI
references all change together.

`.gitignore` and `.gitattributes` were written depth-agnostic and verified
against both placements, so this was a convenience call rather than a technical
constraint — but it is now settled.

## D9 — Mobile size

    50–100 MB     aggressive target for the cooked Android build
    ~300 MB       acceptable ceiling
    2.2 GB        the development substrate — NOT a mobile package target

**Repository size and cooked APK size are different measurements.** The build
shrinks by *not cooking* content, never by deleting systems.

Measured: the entire architecture the Completeness Principle protects —
`Source/` at 3.0 MB, `Config/` at 312 KB, the twelve core plugins at ~1.9 MB —
is roughly **5 MB**. Keeping all of it is free. The 2.2 GB is demonstration
content.

Never deleted to save space: GAS, Equipment, Inventory, CommonUI, CommonGame,
CommonUser, Enhanced Input, Game Features, Experiences, camera, character,
animation, audio, Niagara, save/settings, session and platform infrastructure.

Order: M0 → weight audit → cook exclusion → **cook and measure** → only then
consider deletion. No size promise before a real Act 0 cook exists.

Detail: `MOBILE-SIZE-STRATEGY.md`, `LYRA-CONTENT-WEIGHT-AUDIT.md`,
`data/content-tiers.json`.

## D10 — Distribution model

Development reach and shipped payload are separate concerns. Development keeps
the complete substrate; the phone gets what the active Experience references.

Layers, in order of preference: Git + LFS → cloud object storage for optional
dev content → IoStore/pak/DLC-style content for the shipped game → compression.

**Hard line: no runtime streaming of arbitrary Unreal assets from the internet.**
It trades a smaller number for latency, offline play, reliability, packaging,
platform certification and gameplay. Engine and game architecture stay local;
initial playable content stays local; additional content is downloaded or
generated in deliberate, bounded units.

Procedural generation compresses legitimately — but is never adopted *because*
it compresses. See `constitution/10`.

Detail: `MOBILE-SIZE-STRATEGY.md`.

## D11 — Verification hierarchy and canonical source

### The four roles

    GitHub SMOKE-MIRROR-S-      canonical source of truth
    AI Studio                   synced development environment
    Claude / self-hosted runner  build and test authority
    Android phone                final real-device verification

### The hierarchy

| Level | What it proves |
| --- | --- |
| **1 — Source sync** | every environment reports the same commit SHA |
| **2 — Editor/runtime preview** | environments can open and run that revision |
| **3 — Packaged build** | the self-hosted runner produced an Android APK from it |
| **4 — Real device** | the phone installs *that exact APK* and it plays |

**A higher level overrules a lower one.** If AI Studio says "works" and the
Android package crashes, **Android wins**. An editor preview and a real device
build are not equivalent and must never be treated as interchangeable.

### One game, one commit

`main` is the integration branch. Both environments pull from it. **Do not
create divergent copies of the project.**

Every environment identifies the project by **commit SHA** before previewing or
building. The workflow emits `build-manifest.env` for exactly this:

    BUILD_COMMIT · BUILD_REF · BUILD_RUN · BUILD_TIME
    PROJECT · ENGINE · PLATFORM · COOK_FLAVOR · APK · APK_SIZE

This exists to prevent the failure where AI Studio previews commit A, the runner
builds commit B, the phone has commit C, and everyone believes they are testing
the same game.

### Branch model — deliberately minimal for now

    main      canonical Smoke & Mirrors
    dev/*     individual development work
    build/*   validated build candidates

**Do not over-engineer this yet.** Get to the first APK. Structure comes after
there is something to structure.

## D12 — Capability boundary: Unreal vs Preview

The AI Studio preview harness is a **test surface**, never the game.

**Authoritative in Unreal, and the preview may never override:** physics,
collision implementation, rendering, animation, GAS, all Lyra systems, mobile
performance, audio, the final runtime — anything a player experiences. On any
disagreement, Unreal is correct.

**Preview-authoritative, for iteration speed only:** interaction flow, state
machines, act progression, palette and data interpretation, visibility
concepts, pacing, test scenarios. This means *fastest place to discover a
design is wrong*, never *defines the answer*.

**The shared spec is `/data/*.json`.** Both runtimes read the same files. A
design value both need lives there — never duplicated into JavaScript, never
hardcoded in C++. If the preview stops fetching a file and inlines its values,
the architecture has failed.

**Never brighten the design to make the preview easier to see.** Canonical
`#081052` darkness stays; legibility is solved in the preview's presentation
layer. The debug handle may expose and manipulate runtime state but may never
alter `/data/*.json` or silently change a gameplay rule.

Detail: `CAPABILITY-BOUNDARY.md`. Abstraction table:
`app/preview/README.md`.

## D13 — Agent-first operations

> Never instruct the user to perform a sequence of technical administration,
> diagnostic, configuration, installation or verification commands when that
> sequence can be encoded into a script, workflow, agent or automated check.

Humans supply authorization, credentials, unavoidable physical access, and
judgement calls. Agents do the resulting technical work.

Human action is requested only where an execution channel or authorization
genuinely does not exist — and when it is, it is reduced to the smallest
possible operation, with all detection, setup, validation and execution inside
that operation. Making the user interpret intermediate output is prohibited
unless the output is itself a decision input.

Unnecessary manual operational instructions are **an implementation defect**.

Detail: `AGENT-FIRST-OPERATIONS.md`.

## D14 — No drift until the game is done

**Higher priority than any "improve the architecture" instinct.**

Work the current task and its direct blockers only. Settled decisions stay
settled; a better theoretical alternative is not a reason to reopen one. No
unsolicited proposals of Horde, cloud fleets, new CI, migrations, refactors or
speculative optimization unless the user asks, the task is genuinely blocked by
it, or the current approach has objectively failed.

When something fails: identify it, fix it, re-run, continue. Do not redesign the
surrounding system because a failure created an opportunity.

Useful-but-unrelated observations get one line — *"Future item noted: X. Not
required for the current milestone. Continuing with Y."* — then work continues
on Y.

Only the user authorizes drift. Active until the milestone is declared complete.

> Build the game. Fix what blocks the game. Test the game. Ship the game.
> Do not go looking for another problem to solve.

Detail: `NO-DRIFT.md`.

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

---

## D15 — THE LIFE AND CULTURE DOMAINS ARE DESIGNED, AT OWNER DIRECTION

**Decided.** `BIOLOGY`, `SPECIES`, `CLIMATE`, `ECOLOGY`, `CULTURE`, `SOCIETY`,
`LANGUAGE`, `TECHNOLOGY`, `FACTION`, `RELATIONSHIPS` and `HISTORY` are modelled
now, dormant until the outer world.

`05-WORLD-SUBSTRATE.md` records `Entity` as *deliberately not designed* —
reserved room, on the grounds that designing it early would convert the game's
best future surprises into today's checklist. The owner has now specified its
content directly, and Law 14 makes the owner's specification the anchor.

The scope that makes both true: the **reserved slot stays open** for categories
nobody has thought of, the registry that holds it is not a finite enum, and
`Time` remains dormant and undesigned. What was designed is what the owner
specified, and no more.

The reason it is designed now rather than later: the schema must be *capable of
representing* the outer world from the beginning so nothing has to be torn out
when it arrives. Content is not being built. `23-WORLD-LAYERS.md` and
`24-LIFE-AND-CULTURE.md` are the design; the generators are dormant.

## D16 — OPEN BY CONSTRUCTION IS A TEST, NOT A POLICY

**Decided.** The prohibition on finite universe enums is enforced by
`tests/substrate.test.mjs` and by a CI job, not by review.

A closed `enum` anywhere in `/data/schema/` fails the build. Identifiers for
universe concepts are free strings resolved through registries. The
open-construction test generates identifiers at run time, asserts they exist
nowhere in the repository, drives them through generation → runtime →
interaction → persistence → reload, and then verifies by sha256 that no schema
file and no substrate module changed.

Consequence, applied immediately: `data/schemas/asset-metadata.schema.json`
predates this decision and contained a closed eight-value optical-profile enum.
That was exactly the ceiling the decision forbids, so it was opened. The known
values survive as documented examples. Nothing was deleted.

## D17 — GENERATED DATA IS REGENERABLE OR IT IS NOT CANONICAL

**Decided.** `data/palette-derived.json` and `data/palette-families.json` are
**outputs**. CI regenerates both and fails if the result differs by a byte.

They may not be hand-edited. To change a colour, change the anchor, the
relation, or the parameter — never the output. This is what keeps the 96
derived colours a *sample of a family* rather than quietly becoming the master
palette that D3 forbids.

## D18 — OPEN: THE ENGINE FORK IS 5.8.2 AND THE PROJECT IS PINNED TO 5.3

**Not decided. Owner's call.**

`mhvnsnt/UnrealEngine` has a single branch, `release`, at engine version
**5.8.2**. There are no tags and no 5.3 branch. D2 pins the project at 5.3 and
`Lyra.uproject` declares `EngineAssociation: "5.3"`, which CI asserts on every
push. The available engine source therefore cannot build the project as pinned.

Two resolutions, both owner-only:

1. **Push a 5.3 branch to the fork** — needs the Epic-linked account. This
   session's token is a repo-scoped installation token with no OAuth scopes; it
   gets 403 on `EpicGames/UnrealEngine` and on `ghcr.io/epicgames`. D2 stands.
2. **Amend D2 to 5.8** — a constitutional-grade change. Lyra's 5.3 assumptions,
   the mobile renderer notes in `constitution/11`, and every compatibility claim
   in `OPEN-SOURCE-SURVEY.md` were written against 5.3 and would need redoing.

`unreal-builder.yml` detects the mismatch and refuses rather than building
against the wrong engine. Silently building against 5.8 would look like success,
which is the worst available outcome.

Recorded here rather than resolved, because reinterpreting a pinned owner
decision to unblock myself is exactly what Law 14 forbids.
