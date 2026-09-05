# PRODUCTION ROADMAP

The build order mirrors the order the player experiences and understands the
game. We do not build an enormous universe first and then try to hide it.

## One correction to the naive reading

Phase 2 is **not** sequential after Phase 1. It runs *inside* it.

The composable substrate (`constitution/05`) cannot be retrofitted. If V1 ships
with a bolted-on lighting system talking to a bolted-on physics system, every
later continuation state becomes special-case event plumbing and the lie stops
being technically real. Build the substrate fully in Phase 1; expose only the
sliver Act 0 needs.

---

## PHASE 1 — THE LIE

Build and perfect the game the player thinks they bought.

**Core**
- UE5 foundation, engine version fixed and recorded
- mobile-first rendering path
- first-person camera
- touch controls
- Xbox controller support
- interaction system

**Atmosphere**
- deep blue darkness
- liminal architecture
- spatial audio
- footsteps
- silence
- environmental sound

**First discovery**
- neon green switch
- contextual controller glyphs
- physical interaction
- first light transformation

**Core gameplay**
- invisible but solid geometry
- amber reveal light
- physical exploration
- environmental discovery

Exit criteria: a player finishes and says *"that was Smoke & Mirrors"* without
suspecting anything is behind it. Nothing in the build suggests a larger game.

---

## PHASE 2 — THE INVISIBLE FOUNDATION *(concurrent with Phase 1)*

Architect the extension points without exposing them.

    Camera Interface
      ├── FirstPersonCamera   ← exposed
      ├── ThirdPersonCamera   ← capability
      └── CinematicCamera     ← capability

    Interaction Interface
      ├── Observe             ← exposed
      ├── Move
      ├── Carry
      ├── Push
      └── future verbs

Also built and unexposed: the seven components, the deterministic optics
simulation, the structural resolution pass, the persistence delta format, the
spatial graph, and the asset metadata schema.

> The architecture knows the future is possible. The player does not.

---

## PHASE 3 — "THE END"

The first major expansion layer, corresponding to the player's endgame.

The world remains persistent. Nothing resets. New possibilities appear slowly:
more complex material interactions, larger sectors, unusual environmental
events, early camera discovery, deeper manipulation.

The player thinks: *"Oh. There was more after the ending."*

---

## PHASE 4 — CONTINUATION STATE 1

Now we deliberately build systems the original version never promised: broader
camera modes, deeper persistence, advanced traversal, new environmental
interactions, construction foundations, destruction foundations.

They arrive organically. Never `PATCH NOTES: THIRD PERSON HAS BEEN UNLOCKED.`
The player discovers: *"I can do this?"*

---

## PHASE 5 — CONTINUATION STATE 2

Larger categories of play:

    WORLD EXPLORATION
    + CONSTRUCTION
    + MATERIAL TRANSFORMATION
    + DESTRUCTION
    + PROCEDURAL WORLD EVENTS

Because V1 was built on the same substrate, this does not feel bolted on. It
feels like *the world was always capable of this*.

---

## PHASE 6 — CONTINUATION STATE 3 AND BEYOND

Only after the sandbox foundation is strong: entities, advanced AI, combat,
discovered tools and weapons, new narrative layers, civilizations, world-scale
phenomena.

**Do not commit prematurely to the exact form of these.** The first game
produces real evidence: what players experiment with, what the physics
supports, which material interactions are fun, what feels mysterious, what
produces emergence. Later layers grow from what actually worked.

---

## Why this is achievable

The full vision — open world, physics sandbox, optics simulation, procedural
generation, construction, destruction, combat, AI, narrative engine,
persistence, mobile rendering, controller support, infinite continuation — is a
multi-year AAA-scale problem if attempted at once.

Phase 1 is instead:

    FIRST-PERSON MOVEMENT
    + ATMOSPHERE
    + INPUT
    + INTERACTION
    + LIGHT
    + PHYSICS
    + PERSISTENCE

Ambitious, but an actual buildable vertical product. Each successful layer
finances, validates, and informs the next.

## Development and fiction are the same activity

Normally an expansion reads as *developers added features*. Done correctly,
here it reads as *the player discovered the universe contained another layer*.

The later universe does not need to be finished before the first darkness
exists. It only needs a foundation that does not prevent the universe from
growing later.
