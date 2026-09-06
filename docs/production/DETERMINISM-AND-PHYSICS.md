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

Both of these are documented, verifiable capabilities rather than claims.

| | Jolt Physics | Rapier |
| --- | --- | --- |
| Language | C++ | Rust (JS/WASM bindings) |
| Licence | MIT | Apache-2.0 |
| Cross-platform determinism | `CROSS_PLATFORM_DETERMINISTIC` CMake option | `enhanced-determinism` feature |
| Cost | ~8% slower | documented as a slower configuration |
| Guarantee | deterministic regardless of the compiler used | bit-level across platforms complying with IEEE 754-2008 |

### The caveats, because neither is magic

- **Jolt** requires that the APIs modifying the simulation are called in
  *exactly* the same order, with bodies and constraints added, removed and
  modified in the same order, so the state at the start of a step is identical.
  It also documents avoiding certain standard-library functions in favour of
  its own platform-independent trigonometry, sorting and hashing — a real
  historical example being `std::push_heap` / `pop_heap` behaving differently on
  macOS when elements compare equal, which broke the cross-platform build.
- **Rapier** requires platforms that comply with IEEE 754-2008.

Both caveats are the same shape as the ones the optics simulation already
lives under (`06`): fixed iteration order, fixed-step accumulation, seeded
scatter. That is not a coincidence — it is what determinism costs.

## The revised recommendation

**Physics that touches gameplay should be a deterministic library behind our own
seam, not the host engine's built-in.**

    substrate (engine-neutral data + rules)
              │
        physics backend interface        ← ours, plain types
              │
      ┌───────┴───────┐
      ↓               ↓
    Jolt            Rapier
    (C++, MIT,      (Rust, Apache-2.0,
     shipped
     cross-platform  bit-level
     determinism)    cross-platform)

The host engine's own physics — Chaos, PhysX, whatever O3DE or Godot default to
— remains available for **non-gameplay** simulation: debris, cloth, cosmetic
destruction, anything whose outcome no puzzle depends on. That split is the same
one `06` already draws between the renderer's optics and the deterministic
gameplay optics, applied to matter instead of light.

**Jolt is the first candidate** on licence (MIT), language (C++, so it survives
whichever native engine wins), and an explicit shipped option rather than an
emergent property.

**Status: SURVEYED — NOT VERIFIED.** Nothing is adopted. Verification means
building it with the determinism option on and running the same scene on two
platforms to a matching state digest. That test does not exist yet.

## Why this matters beyond physics

It generalises. For every capability where Law 8 applies, the question is not
"does the engine have one" but "does it guarantee the same answer everywhere".
The engine's version is usually the faster, prettier, non-authoritative one, and
ours or a deterministic library is the authority. That is already the shape of
`06`. Physics is the second instance, not a special case.
