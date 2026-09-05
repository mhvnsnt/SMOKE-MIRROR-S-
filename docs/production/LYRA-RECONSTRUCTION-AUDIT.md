# LYRA STARTER GAME — RECONSTRUCTION AUDIT

**Audit only. No code written. No locked decision changed by this document.**
Source: `mhvnsnt/Lyra` at the pinned UE **5.3** state.

This replaces the earlier plan to filter Lyra down to selected infrastructure.
Per the Lyra Completeness Principle (D1a / Law 16), Smoke & Mirrors begins from
the **complete** Lyra Starter Game and layers itself on top.

---

## THE HEADLINE FINDING

**Lyra already implements the Great Systems Lie. We do not have to build it.**

`ULyraExperienceDefinition` (`Source/LyraGame/GameModes/LyraExperienceDefinition.h`)
carries one field that changes the entire project plan:

    // List of Game Feature Plugins this experience wants to have active
    TArray<FString> GameFeaturesToEnable;

And every gameplay Game Feature plugin ships like this
(`Plugins/GameFeatures/ShooterCore/ShooterCore.uplugin`):

    "ExplicitlyLoaded": true,
    "EnabledByDefault": false,
    "BuiltInInitialFeatureState": "Registered"

**Registered, not active.** Compiled, present, complete — and contributing
nothing: no actors, no input mappings, no UI, no abilities, until an Experience
names it.

This resolves the one real tension in the new strategy. The Completeness
Principle says *keep everything*. Law 2 and Law 3 say *never show the ceiling,
absence must be genuine*. Both hold simultaneously, because in Lyra's
architecture:

> **Retained ≠ activated. A registered-but-inactive Game Feature is genuinely
> absent from the player's game while remaining completely present in ours.**

The Smoke & Mirrors Act 0 experience enables one game feature and nothing else.
ShooterCore, ShooterMaps, TopDownArena, ShooterExplorer and ShooterTests stay on
disk, compiled, dormant. Later World Continuation States are later Experiences
that enable more.

Lyra's own architecture is the delivery mechanism for the game's central design
idea. That is the strongest argument for the Completeness Principle we could
have found in the source.

---

## Q1 — What constitutes the complete Lyra Starter Game?

### Repository facts

| | |
| --- | --- |
| Size on disk | **3.7 GB** |
| Engine | **5.3** (`EngineAssociation`) |
| Git LFS | **Not in use** — every `*.uasset`/`*.umap` rule in `.gitattributes` is commented out. Content is real binaries, not pointers |
| `EpicSampleNameHash` | `451731683` present in `Lyra.uproject` |

### Modules (2)

| Module | Type | Path |
| --- | --- | --- |
| `LyraGame` | Runtime | `Source/LyraGame/` |
| `LyraEditor` | Editor | `Source/LyraEditor/` |

Targets: `LyraClient`, `LyraEditor`, `LyraGame`, `LyraGameEOS`, `LyraServer`.

### `LyraGame` subsystems (26 directories, by file count)

    UI 79 · AbilitySystem 51 · Settings 35 · System 27 · Teams 22
    GameModes 20 · Feedback 19 · GameFeatures 18 · Interaction 17
    Weapons 16 · Player 16 · Inventory 16 · Character 16 · Input 14
    Equipment 12 · Camera 12 · Cosmetics 11 · Messages 9 · Performance 6
    Hotfix 6 · Development 6 · Replays 4 · Audio 4 · Physics 3
    Tests 2 · Animation 2

### Project plugins (13, in `Plugins/`)

`AsyncMixin` · `CommonGame` · `CommonLoadingScreen` · `CommonUser` ·
`GameFeatures` · `GameSettings` · `GameSubtitles` · `GameplayMessageRouter` ·
`LyraExampleContent` · `LyraExtTool` · `ModularGameplayActors` ·
`PocketWorlds` · `UIExtension`

### Game Feature plugins (5, in `Plugins/GameFeatures/`)

| Plugin | Size | Has C++ | Contains |
| --- | --- | --- | --- |
| `ShooterCore` | 23 MB | `ShooterCoreRuntime` | the shooter gameplay: elimination, control point, accolades, bots, dash/emote/melee/respawn, gym map |
| `ShooterMaps` | 104 MB | — | Expanse, Convolution, FiringRange, frontend background |
| `TopDownArena` | 12 MB | `TopDownArenaRuntime` | the second game mode |
| `ShooterExplorer` | 1.8 MB | — | interaction + inventory test maps |
| `ShooterTests` | 1.7 MB | `ShooterTestsRuntime` | automated functional tests |

`ActorPalette` is listed in the `.uproject` but is **engine-side** in UE 5.3
(`Engine/Plugins/Experimental/`), not a project plugin. Not a gap.

### Content (3.7 GB)

    Characters 767M · Weapons 302M · Audio 294M · Effects 194M · UI 56M
    Localization 19M · Tools 5.8M · GameplayCueNotifies 736K
    Environments 496K · System 460K · GameplayEffects 156K · Input 108K
    Feedback 92K · ContextEffects 20K · PhysicsMaterials/Legal/Editor 16K

### Maps (16)

    Content/System/FrontEnd/Maps/L_LyraFrontEnd.umap        ← GameDefaultMap
    Content/System/DefaultEditorMap/L_DefaultEditorOverview.umap
    Content/System/TransitionMap.umap
    ShooterCore/Maps/L_ShooterGym
    ShooterMaps/Maps/L_Expanse, L_Expanse_Blockout,
                     L_Convolution_Blockout, L_FiringRange_WP,
                     L_ShooterFrontendBackground
    ShooterExplorer/Maps/L_InteractionTestMap, L_InventoryTestMap
    ShooterTests/Maps/L_ShooterTest_{AutoRun,DeviceProperties,FireWeapon}
    TopDownArena/Maps/L_TopDownArenaGym, L_TopDown_LocalMultiplayer

### Config

`Config/` with per-platform trees for **Android**, IOS, Linux, Mac, Windows,
plus `Custom/EOS/`. Engine-level wiring:

    GameEngine        = /Script/LyraGame.LyraGameEngine
    AssetManagerClass = /Script/LyraGame.LyraAssetManager
    GameInstanceClass = /Game/B_LyraGameInstance
    GameDefaultMap    = /Game/System/FrontEnd/Maps/L_LyraFrontEnd

---

## Q2 — What reproduces the intended playable experience?

Not "does it compile." The chain is:

    LyraGameEngine + LyraAssetManager
        ↓
    B_LyraGameInstance
        ↓
    L_LyraFrontEnd  (GameDefaultMap)
        ↓
    ULyraFrontendStateComponent — a ControlFlow of four steps:
        FlowStep_WaitForUserInitialization
        FlowStep_TryShowPressStartScreen
        FlowStep_TryJoinRequestedSession
        FlowStep_TryShowMainScreen
        ↓
    Main menu → ULyraUserFacingExperienceDefinition
        ↓
    Map travel → LyraGameMode / LyraGameState
        ↓
    ULyraExperienceManagerComponent loads the ULyraExperienceDefinition
        ↓
    GameFeaturesToEnable activates ShooterCore (+ maps)
        ↓
    Pawn spawns from DefaultPawnData → abilities/input/camera granted
        ↓
    HUD (LyraHUD + LyraHUDLayout + UIExtension) assembles
        ↓
    Gameplay → pause → respawn → return to front end

**Minimum set to reproduce it end to end:** both modules, all 13 project
plugins, `ShooterCore` + `ShooterMaps` (for a playable match), the `Content/System`
front-end tree, `Content/UI`, `Content/Input`, `Content/Characters`,
`Content/Weapons`, `Content/Audio`, and the full `Config/` tree.

`ShooterExplorer`, `ShooterTests` and `TopDownArena` are **not** required for
the core experience but are part of completeness and stay.

---

## Q3 — What remains completely intact initially?

**All of it.** Nothing is deleted, amputated, or stubbed in the initial
transplant. That is the Completeness Principle, and the audit found no system
whose removal would be safe or worth the cost.

The distinction that makes this safe is **activation**, not deletion.

---

## Q4 — Where does Smoke & Mirrors hook in?

Extension points, in order of importance. Every one already exists.

### H1 — Experience + Game Feature *(the primary hook)*

`ULyraExperienceDefinition.GameFeaturesToEnable`

Smoke & Mirrors ships as its own Game Feature plugin alongside ShooterCore. Its
Experience enables only itself. Everything else stays registered and dormant.

**This is where the lie lives.** No other hook matters as much.

### H2 — Camera modes

`Source/LyraGame/Camera/LyraCameraMode.h` is already an abstract camera-mode
stack; `LyraCameraMode_ThirdPerson` is one implementation. Constitution §08
requires a modular camera interface with one mode exposed.

**Lyra's camera architecture already matches the constitution.** We add
`CameraMode_FirstPerson` and the Act 0 experience grants only that. Third person
stays implemented and unreachable — which is exactly the L3-discovery design.

### H3 — Input, touch and glyphs *(audited together, as required)*

Lyra's mobile input is real and first-class, not a port afterthought:

| Class | Path | Does |
| --- | --- | --- |
| `ULyraSimulatedInputWidget` | `UI/LyraSimulatedInputWidget.h` | injects touch into the Enhanced Input subsystem as a real `UInputAction` |
| `ULyraTouchRegion` | `UI/LyraTouchRegion.h` | screen region → simulated input |
| `ULyraJoystickWidget` | `UI/LyraJoystickWidget.h` | virtual joystick |
| `ULyraInputConfig` / `ULyraInputComponent` | `Input/` | tag-driven action binding |
| `ULyraInputUserSettings` / `ULyraPlayerMappableKeyProfile` | `Input/` | per-user remapping, wired in `DefaultInput.ini` |
| `UCommonHardwareVisibilityBorder` | CommonUI | shows/hides by input method — **the device-switching mechanism** |
| `B_CommonInputData` | `Content/UI/` | the CommonUI glyph data asset (A/B/X/Y families) |

Config already sets `DefaultInputComponentClass=/Script/LyraGame.LyraInputComponent`,
`bFilterInputByPlatformUser=True`, and `bEnableInputMethodThrashingProtection`.

Assessed against constitution §08's requirement — *Xbox ↔ touch ↔ contextual
prompts ↔ correct glyphs ↔ device switching ↔ virtual joystick ↔ future
mappings, without the opening becoming a giant HUD*:

**Lyra satisfies the mechanism completely.** The gap is not capability, it is
*presentation*. Lyra's touch layout is a shooter HUD. Act 0 needs a joystick
that emerges from darkness and nothing else. That is a widget-layout and
opacity problem on top of a solved input stack — the exact "re-skin, don't
replace" case.

### H4 — HUD composition

`LyraHUDLayout` + `LyraTaggedWidget` + `UIExtension` compose the HUD from
extension points contributed by active game features. **An inactive feature
contributes no widgets.** Act 0's near-empty screen is the natural result of
activating almost nothing — not something we have to strip out.

### H5 — Settings

`LyraGameSettingRegistry` is already split per-page (Audio, Gamepad, Gameplay,
MouseAndKeyboard, PerfStats, Video) and includes
`LyraSettingValueDiscrete_MobileFPSType` and `LyraSettingAction_SafeZoneEditor`.
Constitution §13 requires real, complete menus in V1. **Already done.**

### H6 — World substrate

The nine components (constitution §05) attach to actors via `ModularGameplay` /
`ModularGameplayActors`, already a project dependency. They are additive; they
do not require modifying Lyra classes.

### H7 — Persistence

`LyraSettingsLocal` / `LyraSettingsShared` cover settings persistence. The
seed-plus-delta world persistence (§14) is **new work** — Lyra has no equivalent
and none was expected.

---

## Q5 — The migration matrix

`KEEP` architecture stays and is used · `EXTEND` add to it, don't fork ·
`RE-SKIN` keep the system, replace its presentation · `REPLACE` S&M substitutes
its own · `DEFER` intact and dormant, revisit at a later continuation state ·
`REMOVE ONLY WHEN SAFE` never removed before its dependents are gone

| Lyra system | Action | Notes |
| --- | --- | --- |
| GameEngine / AssetManager / GameInstance | KEEP | boot chain, unchanged |
| Experience + Game Feature framework | **KEEP — critical** | the lie's mechanism (H1) |
| GameMode / GameState / WorldSettings | KEEP | |
| ModularGameplay(+Actors) | KEEP | the substrate attaches here |
| Enhanced Input stack | KEEP | glyphs, remapping, device switching |
| Touch: SimulatedInput / TouchRegion / Joystick | **KEEP + RE-SKIN** | mechanism kept; Act 0 presentation replaced |
| CommonUI / CommonGame / CommonUser | KEEP | |
| GameSettings + LyraGameSettingRegistry | KEEP | real menus in V1, free |
| CommonLoadingScreen | KEEP | |
| GameplayMessageRouter | KEEP | good fit for propagation-chain signalling |
| UIExtension | KEEP | |
| PocketWorlds | KEEP | likely useful for reveal/presentation later |
| AsyncMixin / ControlFlows | KEEP | |
| Camera (`LyraCameraMode` stack) | **KEEP + EXTEND** | add first-person; third-person stays unreachable |
| Character / movement | EXTEND | first-person Act 0 pawn |
| Player controller / state / spawning | KEEP | |
| Front end (`L_LyraFrontEnd`, FrontendStateComponent) | **KEEP + RE-SKIN** | flow kept; **Lyra branding must not ship** |
| HUD (`LyraHUD`, `LyraHUDLayout`) | KEEP + RE-SKIN | empty by default once features are inactive |
| Weapons UI (reticle, hitmarker, circumference) | DEFER | dormant with ShooterCore |
| AbilitySystem / GAS | **DEFER — do not build V1 on it** | intact, unused by Act 0 |
| Equipment / Inventory | DEFER | later becomes the tool/material interface (§20) |
| Weapons | DEFER | later becomes discovered tools |
| Teams | DEFER | |
| Bots / AI | DEFER | until entities exist (§20) |
| Replication graph / online / EOS / Steam | DEFER | keep configured, unused by a solo Act 0 |
| Replays | DEFER | |
| Cosmetics | DEFER | |
| Audio (LyraAudio, modulation, spatialization) | KEEP + RE-SKIN | §12 needs the stack, not the sounds |
| Feedback (context effects, haptics) | KEEP | Act 0's switch haptic lands here |
| Performance / device profiles / scalability | **KEEP — critical** | §11's tiers; Android config already exists |
| Development / cheats / debug camera | KEEP | dev only |
| Hotfix / DataRegistry | KEEP | |
| ShooterCore | DEFER (registered, inactive) | |
| ShooterMaps | DEFER | source of blockout reference only |
| TopDownArena | DEFER | proof that a second experience swaps cleanly |
| ShooterExplorer | DEFER | its interaction/inventory maps are useful references |
| ShooterTests | KEEP | functional test harness we should be using |
| `Content/Characters` (Manny/Quinn) | RE-SKIN | placeholder until an S&M character exists |
| `Content/Weapons` art | DEFER | |
| Lyra branding, logos, legal, credits | **REPLACE BEFORE ANY PLAYER BUILD** | identity, and see licensing |
| `EpicSampleNameHash` | REPLACE | remove/replace when the project is renamed |

**Nothing is marked REMOVE.**

---

## Q6 — Dependency order

Traced from `LyraGame.Build.cs`. `LyraGame` publicly depends on 22 modules and
privately on 27, including `GameplayAbilities`, `GameFeatures`, `CommonUI`,
`CommonInput`, `GameSettings`, `CommonGame`, `CommonUser`, `EnhancedInput`,
`UIExtension`, `ReplicationGraph`, `Niagara`, `ControlFlows`.

**Consequence: GAS cannot simply be dropped.** `GameplayAbilities` is a *public*
dependency of the whole game module. "Defer GAS" means *do not build Smoke &
Mirrors gameplay on it* — not remove it. Attempting removal would cascade
through AbilitySystem (51 files), Equipment, Inventory, Weapons, Teams,
Character and Cosmetics.

Safe order of work:

    1. Transplant everything. Change nothing. Get a green build on the
       self-hosted runner and a launch to L_LyraFrontEnd.
    2. Rename the project/module and replace EpicSampleNameHash. Once, early.
    3. Add the SmokeMirrors game feature plugin + its Experience.
       Enable nothing else. Confirm the HUD comes up empty.
    4. Add CameraMode_FirstPerson; grant only it.
    5. Add the nine substrate components via ModularGameplay.
    6. Build the Act 0 map and the emergent-joystick touch layout.
    7. Re-skin the front end. Remove Lyra branding before any player build.

Never re-skin a visible system before the systems under it are stable — the
rule that stops one cosmetic change breaking five things beneath it.

---

## Licensing and attribution

`LICENSE` reads, in full:

> UE-Only Content - Licensed for Use Only with Unreal Engine-based Products
> For more information, please refer to
> <https://www.unrealengine.com/en-US/marketplace-guidelines>

Every source file carries `// Copyright Epic Games, Inc. All Rights Reserved.`

What this means for us:

- Smoke & Mirrors **is** an Unreal Engine-based product, so building on Lyra is
  within the terms as stated in the file.
- The content is **not open source** and may not be extracted into anything
  that is not a UE-based product. Rules out lifting Lyra assets into any
  non-UE tool or a web build.
- Epic copyright headers stay on files that remain substantially Epic's.
- Lyra branding, `EpicSampleNameHash`, Manny/Quinn and ShooterMaps art must be
  replaced before shipping — for identity reasons first, and because shipping
  a re-titled sample is not the intent of the sample licence.

**Action required:** confirm the above against the current Epic terms at the
linked page before a commercial release. This audit reports what the repository
states; it is not a legal opinion.

---

## What this audit did not do

- Did not write project code
- Did not change a locked decision (D1's reversal is an owner amendment,
  recorded in `DECISIONS.md`)
- Did not rename or reinterpret any anchor
- Did not compile anything — no UE toolchain in this environment; the
  self-hosted `[self-hosted, unreal]` runner is where a build is proven

## RESOLVED — "the player initially sees a complete conventional game"

**Owner-confirmed: this describes the DEVELOPMENT state, not shipped gameplay.**

The developer is the sole player during development. Seeing Lyra running is a
deliberate **confirmation milestone** — proof that the base is real, complete
and works on a phone — not a shipped experience. See
[`DEVELOPMENT-MILESTONES.md`](DEVELOPMENT-MILESTONES.md), M0.

    Development state   the full Lyra chassis is up and playable — step 1 of the
                        dependency order. Complete underneath from day one.

    Shipped V1          Act 0 alone. Darkness, movement, the green switch.
                        Nothing else reaches the player.

    By alpha            zero Lyra identity remains. The base is invisible by
                        definition. See the identity burn-down checklist.

No conflict with Law 2 or Law 3. Act 0 (`constitution/04`) is unchanged and
stays the shipped opening.

**Do not reopen this.** A future reading of the phase-3 language as a shipped
requirement would produce a different Act 0 and contradict two immutable laws.
It was considered and settled.
