# DEVELOPMENT MILESTONES AND THE IDENTITY BURN-DOWN

## The governing rule (D7)

> The complete Lyra Starter Game is the development starting state, not a
> player-facing shipping state. The developer must first verify the transplanted
> Lyra Starter Game as a complete, clean, playable mobile/gamepad experience
> before Smoke & Mirrors transformation begins. Once verified, development
> proceeds by progressively transforming that complete chassis into Smoke &
> Mirrors. The final game must not retain Lyra's player-facing identity. The
> purpose of the Lyra baseline is to provide a known-good, complete substrate
> from which Smoke & Mirrors is built, not to define what Smoke & Mirrors
> players are shown.

## Who sees what

    DEVELOPER (sole player during development)
        sees Lyra. Deliberately. As a confirmation that the base is real,
        complete, and works on a phone.

    PLAYER (alpha, beta, ship)
        never sees Lyra. Not the branding, not the front end, not Manny,
        not a weapon HUD, not the name.

Lyra Starter Game was built to be built on top of. Using it that way is the
intended use, not a shortcut. **We do not start from a small prototype — we
start from a complete game and transform it.**

By the time there is an alpha, Lyra is completely replaced visually and in
identity. What remains is the base we started from, which is invisible by
definition.

---

## M0 — LYRA CONFIRMED ON DEVICE

**The checkpoint that justifies the whole strategy.**

Transplant Lyra whole. Change nothing. Then the developer plays it — on an
actual Android phone, not in the editor.

Exact steps: [`M0-TRANSPLANT-PROCEDURE.md`](M0-TRANSPLANT-PROCEDURE.md).

    Enable LFS → transplant complete Lyra → green build
      → install on YOUR phone → you play/verify → M0 PASSED
      → only now: transformation begins

Done when the developer can say, having felt it:

- [ ] builds green on the self-hosted runner
- [ ] installs and launches on the phone
- [ ] front end works
- [ ] menus work
- [ ] settings work
- [ ] controls work
- [ ] touch works
- [ ] Xbox controller works
- [ ] switching between them changes the glyphs live
- [ ] gameplay works
- [ ] maps load
- [ ] character works
- [ ] weapons work
- [ ] abilities work
- [ ] UI works
- [ ] audio and VFX work
- [ ] save / settings behavior persists
- [ ] pause, respawn and return to front end work
- [ ] performance is acceptable on the target tier

And can say, out loud:

> "Yep. This is a complete, working Lyra Starter Game. This is the foundation
> we're transforming."

**That sentence is the deliverable of M0.**

**This milestone is a felt confirmation, not a build status.** Its purpose is
for the developer to know, first-hand, that the substrate under Smoke & Mirrors
is a complete working mobile game — so that everything after it is subtraction
of identity and addition of world, never a rebuild of fundamentals.

No Smoke & Mirrors code exists at M0. That is correct.

### Why not start from a small prototype

Starting from an empty UE project means rebuilding, in order: movement, camera,
menus, settings, save, controller support, mobile input, UI, inventory,
abilities, weapons, environments — months of infrastructure Lyra already
provides, complete and working.

    Prove the entire chassis first. Then transform it.

### The regression reference

M0 buys something that cannot be bought later: a **known-good baseline**.

When something breaks in month eight, the question stops being "was this ever
working?" and becomes:

> "This worked in the verified Lyra baseline. The regression happened during
> transformation X."

That is worth the transplant on its own.

## M1 — RENAME

Project, module, and content root become Smoke & Mirrors. `EpicSampleNameHash`
(`451731683`) removed. `unreal-builder.yml`'s `LyraStarterGame.uproject` path
updated — once, here, not before.

Done once, early, irreversibly. Renaming a UE module after a year of content is
a multi-week hazard.

## M2 — THE EMPTY EXPERIENCE

The `SmokeMirrors` Game Feature plugin exists. Its Experience enables it and
nothing else. ShooterCore, ShooterMaps, TopDownArena, ShooterExplorer stay
registered and inactive.

Done when: the game launches into the Smoke & Mirrors experience and **the HUD
comes up empty** — not stripped, not hidden. Empty because nothing active
contributes to it.

This is the first moment the lie is technically real.

## M3 — FIRST PERSON

`CameraMode_FirstPerson` extends the existing `ULyraCameraMode` stack. The
experience grants only it. Third person stays implemented and unreachable.

## M4 — THE SUBSTRATE

The nine components attach via `ModularGameplay`. Ten world domains modelled,
`Time` and `Entity` dormant. Exercised even where unexposed.

## M5 — ACT 0 PLAYABLE

The Act 0 map, the emergent joystick, the green switch, the K-CHUNK, the
silence, the CLANG, the delayed reveal, the distant amber.

Done when the three minutes feel extraordinary **on the phone, outdoors**.

## M6 — IDENTITY BURN-DOWN COMPLETE

**The alpha gate.** No Lyra identity reaches a player build.

---

## The identity burn-down checklist

Derived from the source audit. Every item must be Smoke & Mirrors, or absent,
before M6. Nothing here is optional at alpha.

### Naming and packaging
- [ ] project / `.uproject` name
- [ ] module names (`LyraGame`, `LyraEditor`)
- [ ] target names (`LyraClient`, `LyraServer`, `LyraGameEOS`, …)
- [ ] `EpicSampleNameHash` removed
- [ ] Android package name / app ID
- [ ] app icon, splash screens, store assets
- [ ] window title, `ProjectDisplayedTitle`

### Front end and UI
- [ ] `L_LyraFrontEnd` → Smoke & Mirrors front end *(flow kept, presentation replaced)*
- [ ] `Content/UI/FrontEnd`, `Menu`, `Foundation` styling
- [ ] `Content/UI/Credits` — Lyra credits
- [ ] `Content/Legal` — Lyra legal screens
- [ ] loading screens
- [ ] `Content/UI/Hud` layouts
- [ ] settings screen presentation *(registry kept)*

### Content
- [ ] `Content/Characters` — Manny / Quinn
- [ ] `Content/Weapons` art
- [ ] `Content/Audio` — Lyra music and UI sounds
- [ ] `Content/Effects` — Lyra-branded VFX
- [ ] `ShooterMaps` art *(deferred, but never shipped visible)*

### Verification
- [ ] a player build contains no string "Lyra" reachable by the player
- [ ] no Epic sample branding on any screen
- [ ] no game mode, inventory, or weapon HUD visible at any point in Act 0

**Retained-but-inactive Lyra code does not violate this.** The burn-down is
about what a player can *see, hear, or read* — not about what exists in the
codebase (Law 16: retained ≠ activated).

Epic copyright headers stay on files that remain substantially Epic's. That is
attribution, not identity, and it is required.

---

## The arc in one line

    M0  the developer confirms Lyra is a real, complete, working mobile game
    ↓
    M1–M5  Smoke & Mirrors is added; Lyra identity begins receding
    ↓
    M6  no player will ever know Lyra was here
