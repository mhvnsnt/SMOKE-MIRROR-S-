# DETERMINISM AND PHYSICS — a correction to the open-source survey

**Verified 2026-09-06.** This revises a recommendation in
`OPEN-SOURCE-SURVEY.md`, which assigned physics to UE-native Chaos. That was
wrong against Law 8, and the error was mine.

## The requirement

Law 8, unchanged:

> A puzzle must resolve identically on the lowest supported mobile tier and on
> a desktop-class machine with every advanced feature enabled.

Physics is gameplay here, not decoration. Structural collapse produces new
geometry (`09`); carried objects, thrown light sources and unstable stacks all
decide outcomes. So the physics that touches gameplay is bound by Law 8 exactly
as the optics simulation is.

## What I got wrong

`OPEN-SOURCE-SURVEY.md` recorded physics as **UE-NATIVE (Chaos) + ours**, on
the reasoning that the engine already has it and Law 8 was satisfied by keeping
our own structural layer on top.

**Chaos does not provide cross-platform determinism.** A stable result in one
editor session is not a guarantee; determinism can only be claimed for an exact
engine build, settings, timestep, recorded inputs, packaged configuration,
target platforms and tolerances that someone has actually measured and
repeated.

That is not a foundation for a law that says *identically on the lowest
supported mobile tier and on a desktop*.

## What the mature external options actually offer

This section was rewritten after measuring the candidates instead of
describing them. The Jolt numbers below come from its own repository and from
a build executed here; nothing in this section is quoted from a summary.

### Jolt — measured, not described

Clone and history (`jrouwe/JoltPhysics`, read 2026-09-06):

| | |
| --- | --- |
| Licence | MIT (verified in `LICENSE`, not from a badge) |
| First commit | 2021-08-12 |
| Last commit | 2026-09-05 — the day before this reading |
| Commits | 1728 total, 281 in the last 12 months, 55 in the last 3 |
| Authors | 90 all-time, 25 active in the last 12 months |
| Releases | 16 tags, v3.0.0 (2023-04) through v5.6.0 (2026-07), every 3–6 months |
| Unit tests | 71 files, 644 `TEST_CASE`s |

`CROSS_PLATFORM_DETERMINISTIC` is a real CMake option (`Build/CMakeLists.txt:21`,
default OFF). Turning it on sets `/fp:precise` instead of `/fp:fast` on MSVC and
`-ffp-contract=off` elsewhere — FMA contraction is the thing being suppressed,
because a fused multiply-add and a separate multiply-then-add do not give the
same bits. Eight source files under `Jolt/` branch on
`JPH_CROSS_PLATFORM_DETERMINISTIC`.

**The part that decides it.** Jolt has a dedicated CI workflow,
`.github/workflows/determinism_check.yml`, that is not a build check. Five
scene hashes are literal constants at the top of the file:

    CONVEX_VS_MESH_HASH: '0x918f27cacae9752b'
    HIGH_SPEED_HASH:     '0x58d8d892536f4021'
    RAGDOLL_HASH:        '0x3be6ea76c07a2ac8'
    PYRAMID_HASH:        '0x74d0118836ac0892'
    CHARACTER_VIRTUAL_HASH: '0xc1d4e05b164b1221'

Seventeen jobs then assert **the same constants** — not each platform against
itself, one number for all of them:

    Linux Clang · Linux Clang double · Linux Clang AVX512 · Linux GCC
    MSVC · MSVC 32-bit · macOS · macOS double
    ARM Clang · ARM Clang 32-bit · ARM GCC
    RISC-V GCC · RISC-V Clang RVV · PowerPC LE GCC · LoongArch GCC
    Emscripten WASM32 · Emscripten WASM64

That is the exact architecture of the test I said we would have to build
ourselves: one expected state digest, asserted identically everywhere. It
already exists, it runs on every push to master, and it covers more
architectures than we ship to.

**Executed here, not read.** Built at v5.6.0-31-gd1c1b4d, Distribution,
`-DCROSS_PLATFORM_DETERMINISTIC=ON`, x86-64 Linux, clang 18.1.3:

    UnitTests           584 test cases, 514,356 assertions, 0 failed
    ConvexVsMesh        0x918f27cacae9752b   MATCH
    HighSpeed           0x58d8d892536f4021   MATCH
    Ragdoll             0x3be6ea76c07a2ac8   MATCH
    Pyramid             0x74d0118836ac0892   MATCH
    CharacterVirtual    0xc1d4e05b164b1221   MATCH

Five for five, on different hardware, in a different container, at a different
time from the CI run that published those constants.

**Be precise about what that proves.** It proves the option works as
documented and reproduces upstream's published constants outside upstream's
own CI. It does **not** prove cross-platform determinism *by me* — I read the
seventeen-job matrix, I ran one platform of it, and that platform uses the
same compiler family as their `linux_clang` job. The cross-platform claim
rests on their matrix, which is evidence I inspected rather than evidence I
produced.

### What Jolt says is NOT deterministic

Recorded because it is load-bearing for how we would use it, and because a
library that enumerates its own exceptions is more trustworthy than one that
does not (`Docs/Architecture.md`, "Deterministic Simulation"):

- **Broadphase queries** are not deterministic — the broad phase is modified
  from multiple threads and bounding boxes stay widened until a later
  maintenance update. Determinstic use requires a custom `CollisionCollector`
  that re-tests against `Body::GetWorldSpaceBounds` and orders results.
- **Listener callbacks** (`ContactListener`, `PhysicsStepListener`,
  `BodyActivationListener`, `SoftBodyContactListener`) arrive from multiple
  threads in non-deterministic order. Logic spanning callbacks must store and
  sort.
- **`PhysicsSystem::GetActiveBodies`** returns a non-deterministic order.
- API calls that modify the simulation must occur in *exactly* the same order.

Every one of those is a constraint on our code, not a defect in theirs, and
each has the same shape as the constraints `06-OPTICS.md` already imposes:
fixed iteration order, fixed-step accumulation, seeded scatter. Jolt also
ships a self-check — a `Check Determinism` mode that records state, rewinds
and re-steps every frame to catch violations. That is a tool we would use
during integration, not just a claim.

### Rapier

Not yet measured to the same standard. Recorded as a candidate, not a
comparison: Rust, Apache-2.0, `enhanced-determinism` feature documented as
bit-level across IEEE 754-2008 platforms. Rust is the friction — it does not
drop into a C++ engine the way Jolt does. It is worth measuring only if Jolt
fails on integration grounds.

## Why this matters beyond physics

It generalises. For every capability where Law 8 applies, the question is not
"does the engine have one" but "does it guarantee the same answer everywhere".
The engine's version is usually the faster, prettier, non-authoritative one, and
ours or a deterministic library is the authority. That is already the shape of
`06`. Physics is the second instance, not a special case.
