# SCOPE: TWO CATEGORIES

Everything in the project belongs to exactly one of these. Only the first is
ever visible.

## PUBLIC GAME SCOPE — what Version 1 visibly is

- Atmospheric
- First-person
- Exploration
- Light
- Physics
- Discovery

This is what marketing describes, what the store page says, what the player
believes they bought, and what a review would accurately summarize. It is a
true and complete description of a finished game.

## UNIVERSE POSSIBILITY SPACE — what the architecture may eventually support

- Cameras
- Traversal
- Construction
- Destruction
- Procedural worlds
- Entities
- Combat
- Mass events
- Reality transformation
- Unknown future systems

Nothing in this list appears in the UI, the store page, the settings menu, the
achievements, the patch notes, or the trailer until a player has reached it.

## The test

Take any artifact leaving the studio — a build, a screenshot, a menu, a tweet,
an achievement list, a controls diagram — and ask:

> Does this reveal the existence of anything in the possibility space?

If yes, it does not ship in that form.

---

## The smallest visible game, the largest invisible foundation

**What the player gets in V1:**

    darkness → movement → fumbling → something physical is there
      → green glow → switch → controller interaction → light → revelation

That is it.

**What exists underneath it, unknown to the player:**

- [ ] the persistent world
- [ ] physical objects
- [ ] material properties
- [ ] optical properties
- [ ] spatial relationships
- [ ] procedural generation
- [ ] save-state architecture
- [ ] world-state persistence
- [ ] event infrastructure
- [ ] input abstraction
- [ ] camera abstraction
- [ ] character capability architecture
- [ ] interaction architecture
- [ ] audio propagation architecture
- [ ] environment response architecture
- [ ] future construction / destruction hooks
- [ ] future color systems
- [ ] future optical simulation

The player knows about none of it. **That is the trick**, and it is why the
substrate is Phase 1 work rather than Phase 2 work.

## V1 definition of done

- [ ] Act 0 plays start to finish on a low-tier Android device
- [ ] Touch and controller both feel native, not ported
- [ ] The invisible-but-solid geometry lesson lands without text
- [ ] The green switch moment has a designed, unrepeatable sound signature
- [ ] The amber reveal produces the intended emotional beat on hardware, outdoors
- [ ] No UI element references anything undiscovered
- [ ] All nine substrate components exist and are exercised, even where unexposed
- [ ] The ten world domains are modelled; TIME and ENTITY dormant but admitted
- [ ] No gameplay code names a hex literal; all colour resolves through the palette namespace
- [ ] Asset loading goes through `IProceduralAssetProvider`, not a plugin type
- [ ] Deterministic optics produces identical outcomes across all tiers
- [ ] Persistence survives a session, an app kill, and a version bump
- [ ] A player can finish and be satisfied without suspecting a larger game
