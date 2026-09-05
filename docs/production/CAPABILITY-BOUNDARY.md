# CAPABILITY BOUNDARY — UNREAL vs PREVIEW

Two runtimes consume one specification. This document says which one is
**authoritative for what**, so the browser harness can never quietly become the
replacement game.

                     GitHub (canonical source)
                              │
                    ┌─────────┴─────────┐
                    │                   │
              Unreal / Lyra      AI Studio Preview
                    │                   │
                    └────────┬──────────┘
                             │
                       /data/*.json
                    canonical S&M spec

## Authoritative in UNREAL — the preview may never override these

- physics
- the actual collision implementation
- rendering
- animation
- Gameplay Ability System
- every Lyra system
- mobile performance
- audio propagation
- the final gameplay runtime
- **anything a player will experience**

If the preview and the Unreal build disagree about any of these, **Unreal is
correct and the preview is wrong.** No exceptions, no negotiation.

## Preview-authoritative — for rapid iteration only

- interaction flow
- state machines
- act progression
- palette and data interpretation
- visibility *concepts* (not visibility rendering)
- pacing
- test scenarios

"Preview-authoritative" means: this is where it is *fastest to discover* that a
design is wrong. It never means the preview defines the answer. A pacing value
proven in the preview is still a proposal until the Unreal build runs it.

## The shared specification

Both runtimes read the same files. This is the mechanism that stops them
becoming two different games:

    /data/palette.json      colours, semantics, the blue escalation
    /data/act0-beats.json   beat sequence, the 12–18 m pacing gate

Growing over time: interaction definitions, optical and material rules, and
other data-driven systems.

**Rule:** a design value that both runtimes need lives in `/data`. Never
duplicate it into JavaScript and never hardcode it in C++. If the preview
stops fetching a file and inlines its values instead, the architecture has
failed and must be corrected.

## Rules for the preview harness

1. **Never claim to be Unreal.** The HUD says `PREVIEW RUNTIME — NOT UNREAL`.
2. **Never brighten the design to make the preview easier to see.** The
   canonical `#081052` darkness stays. Legibility problems are solved in the
   preview's *presentation* — exposure, tone mapping, a debug overlay — never
   by editing `palette.json`.
3. **Never disable darkness, collision, or visibility rules** for convenience.
4. **Fix errors at their source.** No global error suppression.
5. **Document every abstraction** in the boundary table in
   `app/preview/README.md` rather than letting an approximation pass as the
   real mechanic.
6. **The debug handle may expose and manipulate runtime state. It may never
   alter `/data/*.json` or silently change a gameplay rule.**

## What the preview genuinely represents

**Law 4 — collision independent of visibility.** Faithfully implemented, not
approximated. The regression test asserts a wall receiving `0.0000` light is
still solid.

Everything else in `app/preview/README.md`'s boundary table is an honest
approximation and is labelled as one.

## The development loop

    change /data or preview code
      → run Preview
      → interactively test at browser speed
      → commit
      → Unreal implementation catches up
      → Android build
      → phone
      → truth

The preview is the **fast loop**. The APK is the **truth test**. The verification
hierarchy in D11 is unchanged: a higher level overrules a lower one, and the
phone overrules everything.
