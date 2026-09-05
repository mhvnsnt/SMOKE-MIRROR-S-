# 17 — THE WORLD DIRECTOR

## Purpose

`USmokeMirrorsWorldDirector` does not write a screenplay. It reads the world's
state and the constitution's rules and **proposes opportunities**.

    WORLD MEMORY
    + PLAYER HISTORY
    + DISCOVERED KNOWLEDGE
    + WORLD STATE
    + THEME CONSTITUTION
    + PROCEDURAL RULES
    + CONTENT LIBRARIES
        ↓
    WORLD DIRECTOR
        ↓
    EVENTS · DISCOVERIES · THREADS · WORLD CHANGES

## What it replaces

Not this:

> At hour 37, the player enters Room B and NPC 4 says X.

But this:

    Player understands light
    + Player has not discovered reflection
    + Player has spent significant time exploring
    + World sector contains reflective archetypes
        ↓
    Director MAY create a plausible
    "accidental reflection discovery" opportunity

The director creates the *conditions* for a discovery. Whether the discovery
happens is the player's business (Law 12).

## Hard constraints

1. **Propose, never narrate.** The director may place, alter, schedule, and
   weight. It may not explain, announce, hint, or mark.
2. **Never guarantee.** A proposed opportunity that the player walks past is
   not re-offered more insistently. It may simply be gone.
3. **Never rescue.** The director does not detect frustration and simplify
   (Law 1).
4. **Constitution-bounded.** Every proposal is validated against the immutable
   laws and the generation gates in `10` before it reaches the world.
5. **Read-only on world state.** It reads components; it writes only through
   the same generation and event paths any other author would use.
6. **Deterministic and inspectable.** Every proposal records its inputs so a
   designer can ask "why did this happen" and get an answer.

## The failure mode to design against

Left unconstrained, "procedural forever" degenerates into *random stuff
happens* — the exact opposite of a deliberate slow burn. The constitution is
what keeps the director's freedom from becoming noise.

Rule of thumb: if the director's output would still make sense with the game's
name removed, it is too generic and the constraints are too loose.

## Rules format

Director rules live in `/data/world-director-rules.json` as
condition → proposal weight entries. They are data, tunable without a rebuild,
and reviewable by a human who has never read the C++.

## Human authority

The director proposes. Certain questions have no objectively correct answer and
remain human calls:

- Is this discovery mysterious enough?
- Does this system appear too early?
- Does this feel like Smoke & Mirrors?
- Should this world event exist at all?

Those judgments are the project owner's, permanently. The pipeline generates
options; it does not get a vote on taste.
