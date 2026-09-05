# 01 — IDENTITY

## Project type

A native Unreal Engine 5 3D game, mobile-first.

- Android is the first shipping target
- Controller support is a first-class input method, not an accessibility bolt-on
- Touch is a first-class input method, not a compatibility fallback
- Scalable graphics profiles, low tier upward
- PC/console-class presentation supported later, never assumed
- Native C++ for systems; Blueprints for content composition and iteration
- Procedural and systemic world generation over hand-placed everything
- Persistent world state

Engine baseline: the Lyra source in this account is UE **5.3**. Any plugin,
renderer feature, or third-party dependency must be verified against the
engine version actually selected for production before integration. Do not
assume 5.4+ features.

## Independence

This project is completely independent from Bannon.

Do not import Bannon gameplay, characters, active ragdoll systems, combat
assumptions, narrative assumptions, or project architecture.

Technology may be shared *later*, in one direction, and only after a Smoke &
Mirrors system has proven itself here: lighting, environmental systems,
procedural systems, materials, entrances, world-generation concepts, and
open-source components are the eligible categories. Nothing else.

## What the player thinks they bought

A dark, quiet, atmospheric first-person exploration game.

That is a true description of Version 1. It is not a placeholder, a vertical
slice, or a tutorial for a larger game that arrives later. It is a complete,
polished, finishable product that stands on its own.

## What the project actually is

A single simulated world that the player learns to describe in more and more
ways over time. The categories the player invents — "the light part," "the
physics part," "the building part" — are the player's, not the world's.

## The loop that belongs to this game

    YOU CANNOT SEE
        ↓
    YOU REVEAL
        ↓
    YOU UNDERSTAND
        ↓
    YOU PHYSICALLY MANIPULATE
        ↓
    THE ENVIRONMENT CHANGES
        ↓
    YOU CANNOT SEE AGAIN

The Perception-Physics Loop. It is not borrowed from any other project and it is
the thing every system must ultimately serve.

## What this project is not

- Not a game with a feature roadmap visible in its UI
- Not a game that resets
- Not a game that congratulates the player for noticing something
- Not a collection of minigames sharing a launcher
- Not a game whose puzzles depend on a specific GPU's ray tracing behavior
