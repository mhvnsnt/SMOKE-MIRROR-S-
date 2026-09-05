# 15 — WORLD CONTINUATION STATES

## Terminology, deliberately

Internally this is **never** called New Game+.

That term makes everyone — designers, engineers, and eventually players —
assume `credits → reset → replay with your stuff`. Smoke & Mirrors does not do
that, and a term that smuggles the assumption in will eventually produce a
feature that honors it.

The correct term is **World Continuation State**.

## It is a discovery layer, not an architecture

**The architecture does not reset, and it does not branch into separate "NG+"
games.** There is one world, and it keeps going.

What we colloquially call New Game+ is primarily a *player-discovery layer*:
the player reaches what appears to be the end of the known game, and the world
reveals another layer. They keep their world, their history, their consequences,
their discoveries. They can walk back to a place that existed forty hours
earlier and find it exactly as they left it — or changed by something that
happened while they were elsewhere.

    New Game++ is not a reset. It is:
    "You finally discovered that the previous game was incomplete."

Then again. And again. And again.

**There is no architectural assumption that a final numbered layer exists.**
Nothing in code may be written as though continuation state N is the last one,
and nothing may enumerate them.

## The structure

    ACT 0
      ↓
    THE DARKNESS
      ↓
    THE FIRST WORLD
      ↓
    40+ HOURS
      ↓
    MAJOR NARRATIVE ARC CONCLUDES
      ↓
    THE WORLD CONTINUES
      ↓
    NEW PHENOMENA APPEAR
      ↓
    ANOTHER ARC
      ↓
    THE WORLD CONTINUES
      ↓
    MORE DISCOVERY

No forced restart. No "start over." No wiped map. Your world stays your world.

Everything important persists: structures built, objects moved, sectors
changed, discoveries made, paths created, destruction caused, stories affected,
relationships, optical infrastructure.

> The story ended. The universe didn't.

## The states

    CONTINUATION STATE 0  — the first world, Act 0 onward
    CONTINUATION STATE 1  — first arc concluded; new conditions emerge
    CONTINUATION STATE 2  — previous actions have visible consequences; more of
                            reality becomes interactable
    CONTINUATION STATE 3  — entirely new categories of experience begin appearing
    CONTINUATION STATE N  — …

Each transition means the player reached a new layer of possibility **while
keeping everything before it**. The world grows around the player's history.

## What a transition is not

- not a menu prompt
- not a difficulty selection
- not a prestige
- not an announcement
- not a loading screen with a new title card

## What a transition is

Time passing in a world that noticed what the player did. A strange object
appears. A sector has changed. An event occurs that did not occur before.

The player keeps discovering. The game never says `SURPRISE! NEW GAME PLUS!`
because that is too game-like and breaks Law 6 twice.

## The player may finish and stop

A player who completes a major narrative arc and concludes *"I beat Smoke &
Mirrors"* is not contradicted. The game does not argue. It simply continues to
exist, and if they return, something has happened.

## Mass events are optional, always

A player who has spent years building their world must be able to preserve it.
Another player may ask *"what happens if I let this cascade continue?"*

Those are different playstyles and both are supported. Reality transformation
(`16`) is never required progression. Nothing gates continuation behind
destroying what the player made.
