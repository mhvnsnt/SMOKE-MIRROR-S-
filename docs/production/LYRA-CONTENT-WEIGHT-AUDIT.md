# LYRA CONTENT WEIGHT / RETENTION AUDIT

**Sizes measured** from the Lyra checkout at UE 5.3.
**Classification is provisional. Execution is gated on M0.**

Nothing here is deleted or excluded until the baseline is verified — a broken
build after pruning is unattributable without a known-good state to compare
against.

One column cannot be filled from static inspection: **actually referenced by the
mobile cook**. That requires the reference chain from a real Act 0 cook, which
does not exist until after M0. Every "safe to remove" below is therefore a
*candidate*, not a verdict.

## Classes

`KEEP` · `REPLACE` (S&M content substitutes) · `DEV-ONLY` (never in a player
build) · `MOBILE-EXCLUDED` (not cooked for mobile, retained for PC/console) ·
`PC-CONSOLE-FUTURE` · `DELETE` (never referenced by any tier)

---

## Where the weight is

| Path | Size | Class | Mobile? | Replace with | Removable after M0 |
| --- | --- | --- | --- | --- | --- |
| `Content/Characters/Heroes/Mannequin` | **753 MB** | REPLACE | no | S&M character | candidate — highest single win |
| `Plugins/LyraExampleContent` (Megascans 200 MB + Materials 171 MB) | **372 MB** | MOBILE-EXCLUDED | no | S&M materials | candidate — showcase content |
| `Content/Weapons` | **302 MB** | REPLACE | no | discovered S&M tools | candidate |
| `Content/Audio` | **294 MB** | REPLACE | partial | S&M atmosphere | candidate, audit for shared cues |
| `Content/Effects` | **194 MB** | REPLACE | partial | S&M optical VFX | candidate, audit for shared Niagara |
| `Plugins/GameFeatures/ShooterMaps` (72 MB of it `__ExternalActors__`) | **104 MB** | MOBILE-EXCLUDED | no | S&M world | **free — inactive feature is not cooked** |
| `Content/UI` | **56 MB** | REPLACE | partial | S&M UI | keep foundation, replace art |
| `Plugins/GameFeatures/ShooterCore` | **23 MB** | MOBILE-EXCLUDED | no | S&M game features | **free — not cooked** |
| `Content/Localization` | **19 MB** | KEEP (trim) | partial | — | ship only supported cultures |
| `Plugins/GameFeatures/TopDownArena` | **12 MB** | DELETE | no | — | candidate — a different game entirely |
| `Content/Characters/Heroes/Mannequin_UE4` | **13 MB** | DELETE | no | — | legacy, unused |
| `Content/Tools` | 5.8 MB | DEV-ONLY | no | — | keep, never cook |
| `Plugins/GameFeatures/ShooterExplorer` | 1.8 MB | DEV-ONLY | no | — | **free — not cooked**; useful reference maps |
| `Plugins/GameFeatures/ShooterTests` | 1.7 MB | DEV-ONLY | no | — | keep — we should be using it |
| `Content/GameplayCueNotifies` | 736 KB | KEEP | yes | — | no |
| `Content/Environments` | 496 KB | REPLACE | yes | S&M environments | after Act 0 exists |
| `Content/System` (front end, transition map) | 460 KB | KEEP + RE-SKIN | yes | S&M front end | no — flow is load-bearing |
| `Content/GameplayEffects` | 156 KB | KEEP | yes | — | no |
| `Content/Input` | 108 KB | KEEP + EXTEND | yes | — | no — `IA_*` and `IMC_*` are the input foundation |
| `Content/Feedback` | 92 KB | KEEP | yes | — | no — Act 0's switch haptic lands here |
| `Content/ContextEffects` | 20 KB | KEEP | yes | — | no — footstep surface response |
| `Content/PhysicsMaterials` | 16 KB | KEEP | yes | — | no |
| `Content/Legal` | 16 KB | REPLACE | yes | S&M legal | before any player build |
| `Content/Editor` | 16 KB | DEV-ONLY | no | — | keep |

## The architecture, for contrast

| Path | Size | Class |
| --- | --- | --- |
| `Source/` (both modules, 26 subsystems) | **3.0 MB** | KEEP — all of it |
| `Config/` (all platform trees) | **312 KB** | KEEP |
| `Plugins/` core 12 (CommonGame, CommonUser, GameSettings, UIExtension, …) | **~1.9 MB** | KEEP — all of it |

**The entire foundation the Completeness Principle protects is roughly 5 MB.**
Deleting any of it to save space would be trading the project's future for
nothing.

---

## The five items that are 87% of the problem

    Mannequin           753 MB
    LyraExampleContent  372 MB
    Weapons             302 MB
    Audio               294 MB
    Effects             194 MB
    ─────────────────────────
                      1.92 GB   of a 2.2 GB working tree

All five are `REPLACE` or `MOBILE-EXCLUDED`. None is architecture. Handling
these five well is the entire size problem; everything else is rounding.

**But Manny/Quinn stay until Smoke & Mirrors has its own character.** They are
the M0 baseline and the placeholder pawn through M1–M4. Removing them early
means no playable character at all.

---

## Free wins requiring no deletion

Once the Smoke & Mirrors Experience stops enabling them, these are simply not
cooked:

    ShooterMaps     104 MB
    ShooterCore      23 MB
    TopDownArena     12 MB
    ShooterExplorer 1.8 MB
    ─────────────────────
                   ~141 MB

Retained on disk, absent from the build. Exactly the Law 16 mechanism.

---

## Cook configuration gaps found

- **`DirectoriesToNeverCook` is completely unset.** The largest unused lever.
- **Android texture format (ASTC/ETC2) is not configured** in `Config/Android/`.
- `DefaultDeviceProfiles.ini` already caps mobile texture groups at
  `MaxLODSize=1024` — good, leave it.
- Packaging is already well configured — pak files, IoStore, Oodle/Kraken
  compression, chunking, shared material shader code. Do not fiddle.

---

## Order of operations after M0

1. Stop enabling the shooter game features *(free, ~141 MB)*
2. Add `DirectoriesToNeverCook` for verified-unreferenced content
3. Configure Android texture format
4. **Cook a real Act 0 Android build and measure**
5. Only then consider deleting anything

Step 4 is the one that produces a number. Everything before it is preparation,
and everything after it should be driven by what the measurement says rather
than by what this table guesses.
