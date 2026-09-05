# 21 — THE REVELATION CURVE

## The core principle

> Every time the player believes they have reached the edge of the game, the
> game reveals that they have only reached the edge of their **current
> understanding**.

The surprises cannot all be visible from the beginning. If a category has not
been discovered, the player must not know the category exists (Law 3).

## The curve

| Hours | The player believes | Reality |
| --- | --- | --- |
| 0 | "I don't know where I am." | correct |
| 10 | "This is a psychological exploration game." | true and incomplete |
| 30 | "This is much bigger than I thought." | first cracks |
| 40+ | "I have completed it." | ~10% of the possibility space has appeared |
| CS 1 | "I definitely did not complete it." | — |
| CS 2 | "I didn't know this was possible." | — |
| CS 3 | "What kind of game is this?" | — |
| CS 4 | "I no longer know what the boundaries are." | — |

*(CS = World Continuation State, see `15`. Never "New Game+".)*

## The 30–40 hour crack

The first cracks appear gradually, never at once, and never as an announcement.

Perhaps the camera moves differently. Perhaps a wall can be altered. Perhaps an
object turns out not to be a puzzle object. Perhaps something moves that does
not behave like physics.

**The game does not explain the significance.** The player discovers only:

> Something is changing.

By the end of a first long playthrough, roughly **10% of the total possibility
space has appeared** — and the player may still believe that was the game.

## Continuation states quadruple the surprise

Each continuation state is not "more content." It is content of a *kind* the
player did not know the game was capable of containing.

- **CS 1** — the world simply continues. Things that were impossible before
  become possible, not because they were unlocked but because the player now has
  knowledge, tools, persistent world modifications, changed environmental
  states, and access to different narrative conditions. A previously irrelevant
  surface reacts differently. An unreachable region becomes reachable. Something
  built in the first world state has consequences.
- **CS 2** — expanded camera control, advanced traversal, deeper construction,
  environmental destruction, unusual tools, larger world-scale events. The
  player now thinks *"okay, THIS is what the game really is."* Wrong again.
- **CS 3** — things that appeared to be environmental objects turn out to be
  something else. Things that appeared to be tools have other uses. Inhabitants,
  conflict, new narratives, consequences from previous world states.
- **CS 4** — categories of possibility not named in this document.

## The unknown-unknown layer

This is the most important architectural concept in the whole design.

There are **known mechanics the player has not discovered yet**. There must also
be room for **categories neither the player nor the current design has exposed**.

The architecture must not assume:

    Game = Light + Mirrors + Color + Physics + Combat

It must instead support:

    Game Universe
        ↓
    World Rules
        ↓
    Systems can emerge
        ↓
    New interaction categories can be added

### Expansion dimensions

Each of these can produce future systems that are not part of V1's visible
experience:

    LIGHT · COLOR · MATERIAL · GEOMETRY · SPACE
    PHYSICS · TIME · PERCEPTION · ENTITY · WORLD STATE

Note **TIME** and **ENTITY** — dimensions deliberately left almost entirely
unexploited in early states. They are the room reserved for surprises that have
not been designed yet.

**Do not define the final surprise list now.** Defining every future mechanic
today turns the project into a giant checklist and forfeits the thing that makes
it work. The first game produces real evidence — what players experiment with,
what the physics supports, which interactions are fun, what feels mysterious —
and later layers grow from what actually worked.

## The UI is evidence of understanding

The interface must not secretly contain all systems from day one.

For the first forty hours it is close to nothing. Then a player discovers
something, and a minimal visual language slowly develops around it — never
`INVENTORY UNLOCKED`, but a relationship becoming legible.

**By CS 2, two players can have visibly different interfaces because they have
discovered different things.** The UI itself becomes a record of what this
particular player knows.

## The rule to keep above all others

> **Never show the player the ceiling.**

Not the visual ceiling. The **possibility ceiling.**

The player must never be able to open a menu and learn:

- "there are exactly 12 weapons"
- "there are exactly 8 biomes"
- "there are exactly 4 camera modes"
- "there are exactly 30 materials"

The moment a complete list is visible, the illusion of infinite discovery
weakens and cannot be restored.

> The universe reveals categories only when the player's experience makes them
> meaningful.

## Why the opening must stay tiny

The opening is small *because* the later revelation must be enormous. The player
starts with a joystick. Then a green switch. Then light. Then geometry. Then the
realization geometry can be manipulated. Then, forty hours later, that the game
was never limited to light puzzles. Then another layer. Then another.

By CS 4 the player should not be surprised by *more content*. They should be
surprised that:

> The game contains entire types of experience I did not know it was capable of
> having.

Not an infinitely long checklist of mechanics — a universe whose apparent rules
and available forms of play keep expanding as the player lives in it.
