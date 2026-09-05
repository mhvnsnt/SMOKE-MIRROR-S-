# SUPERSEDED DECISIONS

This project's design history contains earlier positions that were later
corrected. They are recorded here so that no future agent, reading the full
conversation history or an old note, resurrects a decision that was already
reversed.

**If an instruction anywhere conflicts with this file, this file wins, and the
constitution wins over both.**

---

## 1. Collision toggling by illumination — REVERSED

**Superseded:** "The Collision Hook" — an object lit by the wrong wavelength
turns black and `SetActorEnableCollision(false)` fires, making it intangible;
correct illumination re-solidifies it.

**Now:** Collision is **permanently active**. Invisibility is purely optical.
The object remains a solid, blocking actor that you run face-first into.

**Why:** `blue = intangible, amber = solid` is a smaller, more mechanical game.
Solid-state invisibility makes perception unreliable while physical reality
stays absolute — far more suspenseful, and it is the game's thesis.

**Now law:** Law 4.

---

## 2. Lumen / hardware ray tracing as the gameplay optics simulator — REVERSED

**Superseded:** "Optics Engine: UE5 Lumen, hardware ray tracing forced ON to
calculate the physical light bounces and material absorption," with C++ puzzle
logic interpreting the renderer's ray paths.

**Now:** Two separate layers. Unreal renders; a deterministic C++ optical
simulation decides gameplay. Lumen is never load-bearing and is never mandatory.

**Why:** This is a mobile-first game. Lumen on mobile is documented by Epic as
experimental and limited to certain high-end Android Vulkan SM5 devices at
substantial cost. A puzzle whose solution depends on GPU settings is broken.

**Now law:** Law 8.

---

## 3. Bannon active-ragdoll protagonist and shared engine — REVERSED

**Superseded:** "The Bannon physics hook" — third-person active-ragdoll
character from the Bannon engine as the manipulation system.

**Now:** Smoke & Mirrors is a completely standalone project and codebase. No
Bannon character, controller, ragdoll, namespace, dependency, or architecture.
V1 is **first person**.

**Why:** This game may need entirely different physics-interaction solutions.
Inheriting technology because it exists elsewhere serves the other project, not
this one's suspense.

**Future relationship:** one-way and optional, later, at module level only —
extract a generic reusable component (lighting, environment reveal, procedural
atmosphere, entrance sequences) from Smoke & Mirrors into Bannon. Bannon never
needs to know Smoke & Mirrors exists.

---

## 4. The opening begins with a visible amber light — REVERSED

**Superseded:** The player wakes in blue darkness and finds the amber emitter as
the first beat.

**Now:** Act 0 comes first. Darkness → movement → fumbling → **green switch** →
delayed reveal → a distant amber glow the player cannot yet reach. The emitter
is acquired in Act I, after the player already understands what darkness means.

**Why:** The game teaches itself through the first minute instead of handing the
player its central tool immediately. It also gives the color palette a
progression: `#081052` → `#72FF18` → `#4000FF` → `#FF8A00`.

---

## 5. `#4000FF` as the opening ambient — REVERSED

**Superseded:** The opening room is lit in `#4000FF` Royal Blue.

**Now:** The opening is a barely perceptible near-UV blue (working candidate
`#081052`). `#4000FF` is the full identity blue and appears in Act I when the
world wakes.

**Why:** `#4000FF` is visually assertive. In the first room it announces a
confident, colorful, designed game — exactly what Act 0 must not do.

---

## 6. "New Game+" as a term — RETIRED

**Superseded:** New Game+, New Game++, etc.

**Now:** **World Continuation State** 0, 1, 2, 3, …

**Why:** "New Game+" implies `credits → reset → replay with your stuff`. This
game never resets. A term that smuggles the assumption in will eventually
produce a feature that honors it.

**Now law:** Law 7. See `constitution/15`.

---

## 7. Blue-light physiology claims — NOT USABLE

**Superseded:** Claims that `#4000FF` causes the iris to "snap" shut, that the
visual cortex "short-circuits" on pure 450 nm, and that amber "neutralizes a
cortisol spike."

**Now:** Not established physiology. Do not build design, marketing, or
accessibility policy on them.

**What survives:** high-saturation blue is genuinely harder to focus (chromatic
aberration), blue-only environments are fatiguing over long sessions, and a warm
anchor in a cold room is a well-established compositional technique. That is
enough — it is the chiaroscuro the whole game is built on.

**Rule:** keep the mythology in the fiction; keep unsourced physiology out of
build briefs. See `constitution/07`.

---

## 8. Clean project, filtered Lyra port — REVERSED (owner amendment, D1 → D1a)

**Superseded:** Build Smoke & Mirrors as its own UE project and port only
selected Lyra infrastructure — Enhanced Input, CommonUI, GameSettings, platform
abstraction, persistence, mobile config, CI — while leaving Lyra's shooter
architecture behind.

**Now:** Start from the **complete** Lyra Starter Game as the chassis and layer
Smoke & Mirrors on top. Nothing is amputated because Smoke & Mirrors does not
expose it on day one. See Law 16 and `DECISIONS.md` D1a.

**Why:** Filtering Lyra down means months rebuilding menus, settings, input,
character frameworks and inventory architecture before there is a game at all,
and throws away solved engineering for no gain. The source audit then found the
decisive argument: Lyra's Experience + Game Feature system already implements
the Great Systems Lie, so completeness and concealment are not in tension.

**Note on the reversal itself:** D1 was a locked decision. It changed because
the owner changed it, recorded here and in `DECISIONS.md` with the original text
retained. That is the Law 14 procedure working, not an exception to it.

---

## 9. Combat-forward or weapon-forward framing — NEVER ADOPTED

Recorded because it will keep suggesting itself: comparisons to GTA, Skyrim and
Borderlands apply to **freedom, discovery, world structure, emergent events and
replayability**. Never to combat.

The world *is* the weapon system: LIGHT + COLOR + MATERIAL + PHYSICS + SPACE.
Combat, if it ever arrives, emerges from the sandbox and never defines it.

See `constitution/18` and `constitution/20`.
