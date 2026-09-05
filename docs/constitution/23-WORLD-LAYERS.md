# 23 — WORLD LAYERS AND THE ANCHOR

> You finally escaped the thing you thought was the entire universe.

This section is the world-scale form of Law 17 and of the lie. It expands
`ACT IV — THE COMPLEX OPENS` (`19`); it does not replace the act structure.

## The shape

    BRUTALIST / INDUSTRIAL / LIMINAL
      darkness · concrete · chrome · pipes · impossible geometry
      discovery → tools → optics → materials → destruction
      → spatial anomalies → increasingly large hidden spaces
              ↓
        THE PRISON BREAKS OPEN
              ↓
      the complex becomes SAFEHOUSE / HEADQUARTERS / BASE
              ↓
        PROCEDURAL OUTER WORLD
      biomes · jungles · rivers · mountains · ruins · settlements
      civilisations · wildlife · factions · unexplored regions
              ↓
        ENDGAME / WORLD CONTINUATION
      not "you beat the game" — the same reality, continued

Roughly 75–90% of a first arc, **descriptively**. Nothing gates on that number.

## Progression is a capability and revelation curve

Never a hardcoded biome level, an act number, a completion percentage, a quest
flag named after a layer, a menu selection, or elapsed play time. What changes
is what the player **knows, can do and can reach** (`20`, `21`, Law 17).

## THE COMPLEX IS AN ANCHOR, NOT A PHASE

The brutalist complex remains a persistent, physically meaningful location
throughout the game. On reaching the outer world it becomes safehouse,
headquarters, workshop, storage, experimentation space and return point.

**It is never deleted, never unloaded from the canonical world model, never
replaced, and never rendered obsolete merely because the player discovered a
larger world.**

- it stays fully traversable, fully simulated and fully persistent, forever
- every structure, route, optical network and alteration inside it survives
- it **gains** functions; it never loses them
- travel between it and the outer world is physical and bidirectional, never a
  menu
- it must remain a place the player has a reason to be in at 100%

What the player does outside changes what happens inside, and the reverse. That
is not a feature: it is the interaction graph running across a region boundary,
which is the scale ladder doing exactly what it was built for.

    object → local rooms → complex → hidden complex infrastructure
      → external regions → continental procedural world
      → multiple ecological and cultural systems → unknown larger domains

The last rung is **reserved room**. Nothing may assume it is empty, and nothing
may assume what fills it.

## The inside is a world before the player knows there is an outside

The player does not begin knowing they are trapped, or that escape exists. They
simply experience the world. No objective, marker, hint or line of dialogue
points at a boundary.

The complex must therefore be rich enough to be **a whole world for a player who
never leaves it** — a place where someone can make artwork on a wall, a shelter,
a shrine, barricades, weapons, cells, memorials, shortcuts, personal landmarks,
staged scenes, crimes, hidden things, rituals, messages, routines, somewhere
that feels safe, unexplained phenomena they decide are spirits, friends,
enemies, or simply a moment sitting somewhere.

**None of that is a quest objective, an unlockable system, or a build-menu
entry.** It is what a persistent environment plus composable components makes
possible. And the world never names it (Law 17, Law 6).

One player may find a way out in hour three, organically. Another may spend four
hundred hours inside and never suspect. **Both are correct.**

## Escape is discovered, never scripted

The conditions the simulation can produce — a light reaching somewhere it should
not, a material behaving strangely under a combination the player invented, a
corridor that is geometrically impossible, a sound from beyond a boundary, a
structure the player damaged revealing an opening, weather or growth arriving
from outside, an actor that did not come from inside — are **conditions**, not
triggers. Any of them may be missed forever (Law 12).

When someone does emerge: no title card, no act announcement, no achievement.
The world changes around them. The revelation is theirs.

And then they look back, and the place that felt like a prison is also home.

## The universe does not acquire domains

Every domain is present in the world model from the first frame. What changes is
the player's model of reality. A domain visible at 80% was there at 0%.

Dormancy is real and is implemented, not simulated: a Lyra Game Feature plugin
shipping `EnabledByDefault: false` / `ExplicitlyLoaded: true` is compiled,
complete and present while contributing no actors, no input and no UI
(Law 16 — retained is not activated). The absence the player experiences is
genuine (Law 3) and no ceiling is visible (Law 2).

Domain expansion is **additive**. If a later domain requires changing an early
rule, the later domain is modelled wrong.

## The outer world obeys the same law

Reaching the jungle does not replace the complexity of the first world; it
**adds** a world to the player's lived history. Complex → jungle → civilisation
→ ruins → mountains → another region → back to the complex, with every place
continuing to exist and to change while the player is elsewhere.

Machine-readable form: `/data/substrate/world-model.json`,
`/data/substrate/domain-registry.json`, `/data/substrate/history-model.json`,
`/data/schema/world-state.schema.json`, `/data/schema/domain.schema.json`.
