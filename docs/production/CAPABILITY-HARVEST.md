# CAPABILITY HARVEST

**Harvest capabilities, not dependencies.** Inventory first; extract the strongest
existing implementation of a thing we need; adapt it. Do not transplant a
repository because it exists, and do not inherit its assumptions.

Surveyed 2026-09-06 across the owner's repositories. `Bannon` excluded per
issue #1.

---

## 1. `M.-Engine-` — capability vocabulary — **ADOPT**

`UNREAL_WORKER_CAPABILITY_SPEC.md` (2026-09-01) had already reached the
conclusion this session spent a day re-deriving:

> Unreal is licence-gated and ~100 GB. It cannot live on the phone, and it
> cannot live in a container. Any "Unreal integration" that claims otherwise is
> a class that compiles, is never called, and cannot be tested.

Federation mode `REMOTE_WORKER`, on the owner's machine — the same structural
finding as this repo's `[self-hosted, unreal]` dead end.

**The extractable capability is its verification discipline**, not its code:

| Situation | State |
| --- | --- |
| No worker reachable | `UNAVAILABLE` |
| Worker up, **no engine** | `PARTIALLY_VERIFIED` |
| Worker up, engine version verified | `AVAILABLE` |

> "Collapsing rows 2 and 3 into one green light is how a capability display
> stops being worth reading."

That is exactly what this repo's first two O3DE probes did. The rule becomes
universal here:

> **Presence is not capability. Successful execution is capability.**

Also adopted: **probed, never configured**; evidence required for every state
above a gap; allowlisted named operations where **no endpoint accepts a command
string**; path confinement, timeouts and evidence-on-failure.

**Status:** vocabulary adopted into `tools/probe-o3de.sh`. No code taken.

---

## 2. `Physics-sandbox-playground-` — **THE STRONGEST FIND**

A working React/TypeScript sandbox with a genuinely good architecture for our
problem.

### 2a. The backend adapter seam — **ADAPT**

    src/physics/backend/
      PhysicsBackend.ts          the interface
      PhysicsBackendManager.ts   the swap point
      JoltBackendAdapter.ts      implementation
      RapierBackendAdapter.ts    implementation

Two live backends behind one interface, already running. This is the same shape
as `ISMProceduralAssetProvider` (D4) but proven rather than declared, and it is
the pattern the engine question needs: Three.js, O3DE and UE become adapters
rather than forks.

**Caveat, and it must be fixed on adoption:** `PhysicsBackend.ts` imports
`THREE` and types its interface in `THREE.Vector3` / `THREE.Quaternion`. That
couples the seam to a renderer, which is precisely what `src/substrate/` does
not do. Adapt with plain float arrays.

### 2b. `SimulationProject` interchange — **ADAPT**

    src/interop/schema/SimulationProject.ts
    src/interop/schema/SimulationProjectSerializer.ts
    src/interop/runner/SimulationProjectRunner.ts
    public/benchmark_cross_runtime.simproj
    public/benchmark_cross_runtime_ue5.simproj

A canonical, serialisable project format with a runner — directly analogous to
`/data`, and already used to compare **Web (Rapier/Jolt) against Unreal
(Chaos)** with an explicit `fixedTimeStep` of 1/60, `maxSubSteps: 4`, declared
coordinate system and unit scale.

That is Law 8's requirement — identical outcome across runtimes — already
prototyped. It is the single most reusable thing found.

### 2c. `src/tests/RegressionGate.ts` — **ADAPT**

Gate discipline matching this repo's generator gates.

---

## 3. `NightSkyEngine` (GGPO rollback) — **EXTRACT ONE IDEA**

Not an engine to adopt — a UE fighting-game engine with GGPO netcode. But
rollback needs bit-exact state save and restore, which is Law 8's problem
wearing a different hat:

    save_game_state(unsigned char** buffer, int* len, int* checksum, int frame)
    load_game_state(unsigned char* buffer, int len)

**The idea worth taking is the per-step CHECKSUM.** GGPO uses it to detect
desync between peers and name the frame where they diverged. Applied here it
turns "the substrate should be deterministic" into "these two runtimes agree,
and here is the step at which they stopped."

That extends `tools/cpp-parity/` from 26 colour cases to a whole-state
comparison, and gives the cross-runtime benchmark of 2b a pass/fail signal
rather than an eyeball.

**Do not inherit:** its UE assumptions, its `Battle` model, or GGPO itself.

---

## 4. `Dream-Infinite-World` — **LOW VALUE**

An AI Studio scaffold. `dreamDirector.ts` is 42 lines, `godotExport.ts` is 57.
The Godot export is a precedent that someone has exported from this stack
before, and nothing more. Nothing to harvest.

---

## 5. `Funnel-and-rod-...-biomechanics-simulator-` — **NOT YET INSPECTED**

Named in issue #1. Not attached at time of writing.

---

## What this changes

The engine question is smaller than it looked. Between `src/substrate/`
(engine-neutral, 1,576 lines, imports no renderer), `SMColorMath.h` (196 lines,
zero engine symbols, compiler-verified) and the backend-adapter pattern above,
the thing that must be rewritten per engine is an adapter — not the game.

That is the argument for moving quickly once an engine proves it can execute,
and for not protecting the UE wrapper on the grounds that it exists.
