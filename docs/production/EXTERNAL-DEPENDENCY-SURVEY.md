# EXTERNAL DEPENDENCY SURVEY — measured, not described

**Read 2026-09-06.** Every number in this file was taken from the project's own
repository on that date. Nothing here is quoted from a summary, a badge, a
README claim or a recollection. Where I did not measure something, the row says
so instead of estimating it.

## The rule this file exists to correct

An earlier survey treated the owner's own repositories as harvest targets for
dependencies. That was wrong, and the correction is now the rule:

> **The owner's repositories are prototypes. They are source material — ideas,
> vocabulary, prior art, things already learned. They are never dependency
> candidates.**
>
> **Dependency candidates are mature projects that are not ours**, with their
> own maintainers, releases, users and test suites.

The failure mode this replaces was naming a repository as a harvest target
based on what its *filename* suggested it might contain, without opening it.
So the method is now fixed and its first step is not optional.

## Method — the standing ladder

This is not this survey's procedure. It is **the procedure for every major
subsystem**, and each rung must be climbed before the next is claimed.

    mature external implementation
              ↓
    inspect source + history + tests
              ↓
    build it
              ↓
    execute it
              ↓
    measure its actual capability
              ↓
    only then integrate

The rungs are ordered because each one has caught something the one above it
could not:

| Rung | What it catches that the rung above cannot |
| --- | --- |
| inspect | a dead project with a famous name — GGPO, untouched since 2019 |
| build | a documented option that does not exist, or does not do what it says |
| execute | a claim that holds only in the maintainer's CI |
| measure | a capability narrower than the claim it is filed under |
| integrate | our own constraints, which no upstream test covers |

**Presence is not capability; successful execution is capability.** A README,
a badge, a release page and a star count are all *presence*. So is a CMake
option that exists. Capability begins at the "execute" rung and is bounded by
what the "measure" rung actually observed — never by what the claim said.

Capability states, used throughout:

| State | Means |
| --- | --- |
| `UNAVAILABLE` | not attempted, or attempted and failed |
| `PARTIALLY_VERIFIED` | inspected, or executed in a narrower case than the claim |
| `AVAILABLE` | executed here, in the case being claimed |

The phrase *in the case being claimed* is doing real work. A capability
executed on one platform is `AVAILABLE` for that platform and
`PARTIALLY_VERIFIED` for the cross-platform claim built on top of it. A
capability executed on a stale release says nothing about the current one.
Splitting a claim into rows is always allowed and usually correct; collapsing
several claims into one flat verdict is what produces a false green.

## The capability-claim standard

This is the rule the ladder exists to serve, and it is project-wide rather than
specific to dependencies:

> **A subsystem may only claim a capability when an independent structural
> check can distinguish "the capability exists" from "nothing happened."**

"Independent" is the load-bearing word. The check must not be the same thing
that produces the result, or it will agree with it. Eleven defects in this
project were caught by such checks and **none** by re-reading the diff that
introduced them:

| The check | What it caught |
| --- | --- |
| a test requiring *sensitivity*, not merely stability | a state digest that hashed only a frame counter, passing every "identical" test while measuring nothing |
| a schema `const` guard | a boolean narrowing a deliberately open field into a two-value enum |
| a CI structural invariant written months earlier | a ladder quietly promoting its lower rungs to `PASS` |
| a self-test with deliberate defects injected | 17 lint rules, each proven to fire rather than assumed to |
| a second implementation compared at a tolerance | a `pow(x, 1/3)` NaN on saturated colours, invisible in one language alone |
| an experiment designed to be refutable | a hypothesis about window systems that was simply wrong |

The recurring defect these guard against has one shape: **a default that reads
as success.** `state.bodies ?? []` read a missing field as "no bodies".
`!!b.sleeping` read anything at all as one of two values. `set -e` read "grep
found nothing" as fatal. A probe read "no download link found" as a finished
answer. In every case the code produced a confident, well-formed, wrong result
instead of refusing.

So the countermeasure is not more tests over the same surface. It is **making
absence loud**: validators that throw on a shape they cannot read, schema
constants whose violation is a schema error, classifications that distinguish
`PARTIALLY_VERIFIED` from `AVAILABLE`, and verdicts that name what was *not*
exercised alongside what was.

## Measurements

All figures from `git` against a fresh clone, 2026-09-06.

| Project | Licence | Last commit | Commits | 12mo | 3mo | Authors 12mo | Latest release |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| JoltPhysics | MIT | 2026-09-05 | 1728 | 281 | 55 | 25 | v5.6.0 (2026-07-11) |
| bgfx | BSD-2-Clause | 2026-09-06 | 9483 | 541 | 216 | 44 | *untagged, rolling* |
| meshoptimizer | MIT | 2026-09-04 | 4186 | 681 | 193 | 5 | v1.2 (2026-06-29) |
| ozz-animation | MIT | 2026-08-01 | 1648 | 47 | 2 | **1** | 0.17.0 (2026-08-01) |
| recastnavigation | zlib | 2026-02-27 | 1184 | 52 | **0** | 5 | v1.6.0 (**2023**-05-21) |
| FastNoise2 | MIT | 2026-02-25 | 887 | 85 | **0** | 3 | v1.1.1 (2026-02-24) |
| ggpo | MIT | **2019-11-07** | 115 | **0** | **0** | **0** | *none* |

Every licence above is permissive and compatible with a shipped commercial
product. Licence is therefore not the discriminator here; maintenance is.

## What the numbers say, per domain

### Physics and deterministic simulation — Jolt

The only row that has been executed rather than read. Full detail, including
the seventeen-platform hash matrix and the five constants reproduced on this
machine, is in `DETERMINISM-AND-PHYSICS.md`.

Summary of state:

| Claim | State |
| --- | --- |
| builds and passes its suite with determinism on | `AVAILABLE` |
| reproduces its published state digests | `AVAILABLE` |
| deterministic *across* platforms | `PARTIALLY_VERIFIED` |
| deterministic *inside Smoke & Mirrors* | `UNAVAILABLE` |

Adoption evidence is unusually concrete: `Docs/ProjectsUsingJolt.md` lists 29
projects including Horizon Forbidden West, Death Stranding 2, Godot, Geekbench
7 and Dagor Engine. That is shipped-title adoption, not a stars count.

**Verdict: the strongest candidate in this survey, and still not adopted.**

### Rendering abstraction — bgfx

The healthiest maintenance signal measured: 541 commits in twelve months, 216
in three, 44 distinct authors, last commit the day of reading. BSD-2-Clause.
Deliberately untagged — it ships from master rather than cutting releases,
which is a maintenance *style*, not neglect, but it does mean there is no
version to pin against and that must be handled if it is ever adopted.

`PARTIALLY_VERIFIED` — metadata only. Not built, not executed, no shader
pipeline examined.

**Relevance is conditional.** bgfx matters only if rendering becomes ours
rather than a host engine's. While the engine question is open that is not a
decision to pre-empt, so this row is recorded and parked.

### Mesh and asset processing — meshoptimizer

Very active (681/12mo, 193/3mo), MIT, regular releases. The caveat the numbers
show is concentration: 5 authors in twelve months, and the history is
overwhelmingly one maintainer's. Bus factor is the risk here, not staleness.

`PARTIALLY_VERIFIED` — metadata only.

### Animation and IK — ozz-animation

MIT, and it is not abandoned — a release was cut on 2026-08-01. But **one
author in the last twelve months and two commits in the last three.** For a
runtime dependency in a shipped product that is a real exposure, and the
evaluation criteria already ask "what happens to us if it is abandoned".

`PARTIALLY_VERIFIED` — metadata only. **Flagged on bus factor.**

### Navigation — recastnavigation

zlib, 1184 commits, but **zero in the last three months** and the last tagged
release is **v1.6.0 from May 2023**. Two readings are available and the
measurement does not distinguish them: a mature library that is finished and
therefore quiet, or one that is drifting. Recast is genuinely old and widely
embedded, which favours the first reading — but that is inference, and it is
labelled as such rather than recorded as a finding.

`PARTIALLY_VERIFIED` — metadata only.

### Procedural noise — FastNoise2

MIT, 887 commits, zero in the last three months, 3 authors. Modest but real.

The more important point is architectural, not maintenance: **we already
generate noise, shape grammar and derivation ourselves**, and the substrate is
open by construction precisely so new generators arrive as data. Adding a
noise library would be adding a second way to do something we already do,
which Law 5 exists to prevent. This row is measured so the option is on the
record, not because a gap was found.

`PARTIALLY_VERIFIED` — metadata only. **No gap identified that it fills.**

### Rollback networking — GGPO is dead

This is the finding worth stating plainly, because GGPO is the name everyone
reaches for.

    last commit    2019-11-07
    commits 12mo   0
    commits total  115
    releases       none
    authors 12mo   0

Nearly seven years untouched, no tagged release, ever. It is the canonical
*reference* for rollback netcode and it remains readable, well-explained prior
art — its `save_game_state(buffer, len, checksum, frame)` shape is why
per-step checksums name the divergence frame, which is a lesson we have
already taken. But **the technique is the asset here; the library is not a
dependency candidate.**

Anyone who cites GGPO as an available dependency has not looked at it. That
includes me, earlier.

## What this survey does not cover

Stated so the gaps are not mistaken for clean results:

- **Rapier** — named in `DETERMINISM-AND-PHYSICS.md` as a second physics
  candidate, **not measured to this standard**. Its Rust toolchain is the
  friction, and measuring it is only worth doing if Jolt fails on integration.
- **Asset formats** (glTF, Assimp, OpenUSD) — not measured here.
  `OPEN-SOURCE-CANDIDATES.md` covers runtime glTF loading from the UE-plugin
  angle; the engine-neutral question is untouched.
- **Persistence and serialization** (FlatBuffers, Cap'n Proto, SQLite) — not
  measured.
- **Engines themselves** (O3DE, Godot, Bevy) — a separate live question,
  tracked by issue #1 and the probe, not by this file.
- **Every `PARTIALLY_VERIFIED` row above** is metadata only. None of those
  projects has been built or executed here. Only Jolt has.

## The standing constraint

Nothing in this file is adopted, and measurement is not permission. Each
candidate must still earn its place against the laws — a dependency that
duplicates something the substrate already does is a Law 5 violation no matter
how well maintained it is, and anything a puzzle depends on is bound by Law 8
whatever its README says.

The substrate stays engine-neutral and dependency-free at its core. That is
what makes this survey cheap to redo and any single adoption cheap to reverse.
