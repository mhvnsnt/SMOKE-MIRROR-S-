# MOBILE SIZE STRATEGY

## First, a correction that changes the whole problem

**Repository size and cooked APK size are different measurements, and reducing
one does not reduce the other.**

Measured from the Lyra checkout:

    3.7 GB total
      ├── 2.2 GB  working tree
      └── 1.6 GB  .git history

    Of that 2.2 GB working tree:
      ├── 1.6 GB   Content/
      ├── 514 MB   Plugins/
      ├── 3.0 MB   Source/          ← the entire architecture
      └── 312 KB   Config/

**The architecture costs 3 MB.** Everything the Completeness Principle protects
— GAS, Equipment, Inventory, CommonUI, Enhanced Input, Game Features,
Experiences, camera, character, animation, audio and save frameworks — is three
megabytes of C++. Keeping all of it is free.

The 2.2 GB is demonstration *content*, and content is excluded from a build by
**not cooking it**, not by deleting it.

## The target, stated correctly

    50–100 MB     aggressive target for the cooked Android build
    ~300 MB       acceptable ceiling
    2.2 GB        the development substrate — NOT a mobile package target

We measure the cooked output. We do not try to force the source repository to
100 MB, and we do not delete Lyra systems to chase a number.

**No promise on 50–100 MB until a real Act 0 cook is measured.** Act 0 is
favourable — darkness, sparse geometry, few textures, minimal audio — but UE's
engine baseline plus Lyra's frameworks has a floor, and shaders, ICU/localisation
data and the Android runtime are all non-negotiable weight.

---

## The free win nobody has to work for

An **inactive Game Feature's content is not cooked.**

Once the Smoke & Mirrors Experience stops enabling `ShooterCore`, `ShooterMaps`,
`TopDownArena` and `ShooterExplorer`, their content contributes approximately
nothing to the package — without a single file being deleted.

    ShooterMaps      104 MB  → not cooked
    ShooterCore       23 MB  → not cooked
    TopDownArena      12 MB  → not cooked
    ShooterExplorer  1.8 MB  → not cooked

That is ~141 MB removed from the build by *configuration*, and it is the same
mechanism that makes Act 0's HUD come up empty (Law 16). The architecture we
chose for the design reason turns out to be the architecture that solves the
size problem.

---

## The levers, in order of win size

### 1. Cook exclusion — the biggest and safest

Lyra ships **no `DirectoriesToNeverCook` entries at all.** This is the single
largest unused lever in the project.

    [/Script/UnrealEd.ProjectPackagingSettings]
    +DirectoriesToNeverCook=(Path="/Game/Characters/Heroes/Mannequin")
    +DirectoriesToNeverCook=(Path="/Game/Weapons")
    +DirectoriesToNeverCook=(Path="/LyraExampleContent")
    …

Reversible, per-platform, and touches no asset. Add entries only for content the
mobile Experiences genuinely do not reference — verified against the cook's
reference chain, not guessed.

### 2. Don't enable the game features (above)

Free. Already the plan.

### 3. Texture budget

`DefaultDeviceProfiles.ini` already caps mobile texture groups at
`MaxLODSize=1024`, which is sensible. Two things are **not** configured and
should be:

- Android texture format (ASTC vs ETC2) — absent from `Config/Android/`.
  ASTC is materially smaller on supported hardware.
- Per-group LOD bias for Smoke & Mirrors' own assets, which should be authored
  small rather than downsampled from large originals.

### 4. Audio compression

294 MB of Lyra audio, almost none of which survives to Smoke & Mirrors. Author
S&M audio at mobile-appropriate bitrates from the start; do not import
high-resolution masters and rely on cook-time compression.

### 5. Shader and platform stripping

`bShareMaterialShaderCode=True` is already set — good. Material permutation
count is the thing to watch: Smoke & Mirrors' optical materials could quietly
generate a large permutation matrix if authored carelessly.

### 6. Packaging

Already well configured in Lyra: `UsePakFile`, `bUseIoStore`, `bCompressed`
with Oodle/Kraken, `bGenerateChunks`. Distribution builds use compression level
7. Little to gain here; do not fiddle with it.

### 7. Localisation

19 MB of Lyra localisation. Ship only the cultures Smoke & Mirrors actually
supports.

**Deletion is the last lever, not the first**, and it is only for content that
will never be referenced again by any tier.

---

## Three content tiers

### DEV_FULL — the development environment

Everything. Lyra baseline, all Smoke & Mirrors systems, debug tools, test maps,
experimental features, high-resolution source assets, procedural authoring,
PC/console preparation, the `Development_LyraBaseline` experience.

This is allowed to be huge. It lives in the repository.

### MOBILE — the shipped Android game

Smoke & Mirrors framework, Act 0 and the currently released acts, mobile assets,
mobile materials, mobile VFX, mobile audio, the required UI, the required
character, required procedural assets.

Everything else is dormant or excluded from the cook.

### PC_CONSOLE — later

MOBILE plus higher-resolution assets, higher-quality materials, larger worlds,
more geometry, better lighting, advanced destruction, denser VFX, more audio,
larger procedural libraries, and platform-only systems.

**The architecture is designed for this tier from day one.** That is the reason
we are not gutting Lyra to hit a mobile number today — rebuilding GAS, Equipment
and Inventory in two years costs vastly more than carrying 3 MB of dormant C++.

---

## What we do NOT do

- Do not delete GAS, Equipment, Inventory, CommonUI, Enhanced Input, Game
  Features, Experiences, camera, character, animation, audio or save frameworks.
  They are 3 MB and they are the point.
- Do not delete content before M0. There is no known-good baseline to compare
  against, and a broken build after pruning is unattributable.
- Do not chase repository size. Chase cooked package size.
- Do not delete "random files until the folder looks smaller."

---

## Distribution model (D10)

Separate **what development can reach** from **what ships inside the APK**.

    SMOKE & MIRRORS
             │
      ┌──────┴──────┐
      │             │
    MOBILE       DEV/MASTER
    50–300 MB     2.2 GB+
      │             │
    Act 0        full Lyra + full S&M + test content
    S&M systems  + PC/console assets + future systems
    mobile assets
    required code

Because the architecture measured at ~5 MB, this is not a trade-off. Development
keeps the complete substrate; the phone gets the slice the active Experience
references.

### Layering, in order of preference

1. **Git + LFS** — the foundation. Already configured.
2. **Cloud object storage for optional dev content** — an agent working on
   optical materials should not have to pull every Lyra showcase environment.
   A content manifest fetches what a task needs.
3. **IoStore / pak / DLC-style content for the shipped game** — base APK carries
   S&M core plus Act 0; later worlds arrive as downloadable content.
4. **Compression** — real, but bounded. It shrinks what you *store and ship*; it
   does not shrink what Unreal *loads*.

### The hard line

**Do not stream arbitrary Unreal assets from the internet at runtime.**

That buys a smaller number and pays for it in latency, offline play,
reliability, packaging, platform certification, and gameplay. Engine and game
architecture stay local. Initial playable content stays local. Additional
content is downloaded or generated — deliberately, in bounded units.

### Procedural generation as compression

Smoke & Mirrors is unusually suited to the `.kkrieger` idea. Rather than storing

    10,000 rooms · 10,000 materials · 100,000 meshes · 1,000,000 texture variants

we store

    seed + rules + geometry generators + material generators
      + optical properties + world-state data

and generate the rest. This is the same seed-plus-delta shape as persistence
(`constitution/14`), which is not a coincidence — the world is already described
that way.

**But never proceduralise something merely to make a number smaller.** If an
asset needs to be authored explicitly for quality, it is authored explicitly and
stored. Procedural generation is a design choice that happens to compress; it is
not a compression strategy that happens to affect design.

---

## Sequence

    M0 passes
      ↓
    Content Weight / Retention Audit  (measured — see LYRA-CONTENT-WEIGHT-AUDIT.md)
      ↓
    Configure cook exclusion + texture format
      ↓
    Cook a real Act 0 Android build
      ↓
    MEASURE
      ↓
    Only then decide what, if anything, gets deleted
