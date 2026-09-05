# 02 — THE IMMUTABLE LAWS

Seventeen laws. Every one of them is a *never*. They bind designers, engineers,
content agents, and procedural generators equally.

---

## LAW 1 — THE LAW OF MISUNDERSTANDING

> The player is allowed to misunderstand the universe.
> The universe must never simplify itself merely because the player has
> misunderstood it.

The world does not detect confusion and lower itself to meet it. It does not
add a hint after three failures. It does not disable a consequence because the
player did not see it coming. It keeps running.

## LAW 2 — NEVER SHOW THE CEILING

The player must never be shown the boundary of the game's possibility space.
No feature list, no roadmap, no "coming soon," no achievement referencing an
undiscovered system, no store page enumerating layers the player has not
reached.

## LAW 3 — ABSENCE MUST BE GENUINE

No greyed-out tabs. No empty weapon wheel. No locked skill-tree branch. No
placeholder menu category. No inventory slot for a thing that does not exist
yet. No settings toggle for an undiscovered camera.

If a system has not been discovered, its category is not in the UI at all.

The absence of a feature must be indistinguishable from the feature never
having been planned.

## LAW 4 — VISIBILITY AND SOLIDITY ARE INDEPENDENT

Collision never derives from visibility. An object may be invisible,
half-absorbed by darkness, barely legible, revealed, or floodlit, and its
physical state is unchanged throughout.

The forbidden shortcut is `blue = intangible, amber = solid`. That is a
different, smaller game.

The player must learn: **invisible does not mean nonexistent.**

## LAW 5 — THE ENGINE HAS NO SEPARATE SYSTEMS

There is no `ULightingSystem`, `UBuildingSystem`, `UDestructionSystem`, or
`UColorSystem` that owns a domain and talks to its peers through special-case
events.

There are world objects with composable components, and there are subsystems
that read those components. The "lighting game" and the "physics game" are
emergent descriptions of what the player did, not modules in the codebase.

See `05-WORLD-SUBSTRATE.md`. This law is the technical form of the lie, and
it is the one law that cannot be retrofitted later.

## LAW 6 — THE WORLD NEVER ANNOUNCES ITS OWN CONNECTIONS

Forbidden, in any form, forever:

- `NEW SYNERGY DISCOVERED`
- `LIGHT + MATERIAL SYSTEM UNLOCKED`
- `PHYSICS INTERACTION BONUS`
- `THIRD PERSON UNLOCKED`
- tutorial diagrams explaining relationships between systems
- a codex entry that appears the moment a relationship is first triggered

The player notices, or the player does not. Both outcomes are correct and the
game treats them identically.

## LAW 7 — THE WORLD DOES NOT RESET

There is no New Game+. There is no "start over" that wipes the world. Major
narrative arcs conclude; the world continues. The player's structures,
destruction, moved objects, altered sectors, and created routes persist across
every arc.

The only thing that can return the world toward its beginning is an in-universe
physical event the player discovers and causes. See `16`.

## LAW 8 — GAMEPLAY CORRECTNESS NEVER DEPENDS ON THE RENDERER

Unreal's renderer makes the world beautiful. A deterministic C++ optical
simulation makes it playable. A puzzle must resolve identically on the lowest
supported mobile tier and on a desktop-class machine with every advanced
feature enabled.

Lumen and hardware ray tracing are never load-bearing. Lumen on mobile is
experimental and limited to certain high-end Android Vulkan SM5 devices at
substantial cost; it may be an option on a high tier, never a requirement.

## LAW 9 — THE FOUR QUESTIONS

Every major mechanic proposed for Smoke & Mirrors must pass this test before
it is built:

1. **Can the player enjoy this independently?** Must be YES.
2. **Does it interact naturally with the rest of the world?** Must be YES.
3. **Can those interactions produce unexpected consequences?** Should be YES.
4. **Does it need a tutorial to explicitly explain every interaction?** Must
   be NO.

A mechanic failing 1 is a chore. Failing 2 is a minigame. Failing 3 is
decoration. Failing 4 is redesigned, not documented.

## LAW 10 — THE FREEDOM MUST BE REAL

The lie only works because the separation is genuinely playable. A player must
be able to spend an entire session doing nothing but arranging light, or
building, or destroying, or walking, and have that be a legitimate and
rewarding way to play.

The game never punishes a player for treating a system as standalone. Their
misunderstanding is part of the experience, not an error state.

## LAW 11 — DARKNESS, SILENCE AND EMPTY SPACE ARE CONTENT

Negative space is not missing content. Silence is not missing audio. Darkness
is not missing light. They are the medium the revelations are carved out of,
and they are budgeted, designed, and defended like any other asset.

Do not fill a scene with neon because it looks empty in an editor viewport.

## LAW 12 — DISCOVERY MAY BE MISSED

Any given player may finish without ever understanding why something happened.
No system may be designed on the assumption that the player noticed a previous
system. Every layer must be independently survivable.

## LAW 13 — NEVER PUNISH EXPERIMENTATION

If the player tries something strange — stacking glass, building an absurd
reflection chain, moving an object somewhere unintended, throwing a light
source, constructing something ridiculous — the game's instinct is:

> **"What can we make happen?"**

Never:

> "That's outside the intended puzzle solution."

A mechanic that only accepts the designed solution is a mechanic that has
converted a sandbox into a corridor. Freedom (Law 10) is meaningless if using it
produces a failure state.

This does not mean consequences are removed. A collapse is a consequence, not a
punishment. The distinction: a consequence is the world being consistent; a
punishment is the world telling the player they played wrong.

## LAW 14 — THE ANCHOR RULE

When the project owner specifies something for a particular part of the game — a
color, a beat, a sequence, a name, a rule — it is an **anchor**. It is not
reinterpreted, replaced, relocated, or "improved" unless the owner asks for
that.

This binds every agent and every contributor, and it binds hardest when a later
decision *appears* to supersede an earlier one. Establishing `#081052` as the
Act 0 ambient did **not** supersede `#4000FF`; it only corrected where `#4000FF`
appears. The earlier anchor kept its role.

The correct move when a new decision seems to conflict with an anchor:

1. Assume both are true and the scope differs.
2. Find the scope that makes both correct.
3. Record it. Only if that is genuinely impossible, ask.

Never resolve the conflict silently by discarding the older anchor.

**Anchors are not obsolete because we discovered more.** An established color
does not stop existing because the palette grew; it becomes part of the
history and vocabulary of the world. The same is true of every other anchor.

> The owner's rules are the anchors. Creativity fills the space between and
> beyond them.

## LAW 15 — INDEPENDENT AND WORLD-AFFECTING

> Every system added from this point forward must be capable of existing
> independently while remaining capable of affecting the entire world.

Both halves are required and they are in tension on purpose.

- **Independent** — a player can isolate it and treat it as its own game
  (Law 10). Fails this, and it is a chore attached to something else.
- **World-affecting** — its consequences propagate through the substrate to
  every other domain (Law 5). Fails this, and it is a minigame, and the lie
  becomes a real separation.

This is the strictest form of the Four Questions (Law 9) and it is the test that
decides whether a proposed feature belongs in Smoke & Mirrors at all.

## LAW 16 — THE LYRA COMPLETENESS PRINCIPLE

> Smoke & Mirrors begins from the complete Lyra Starter Game experience and
> architecture. Systems are not removed merely because Smoke & Mirrors does not
> expose them initially. Lyra functionality may remain dormant, be extended, be
> progressively replaced, or become the implementation substrate for Smoke &
> Mirrors capabilities. Visible Lyra identity is progressively replaced by
> Smoke & Mirrors identity without sacrificing the completeness of the
> underlying game framework.

We are not building a small prototype that borrows Lyra pieces. We start with a
complete game and transform it until the player eventually realises the game
they thought they were playing was only the first layer.

**If Lyra already solved something, we inherit the solution.** A system may sit
dormant for forty hours — that is not waste, it is precisely what this game
requires.

### Retained is not activated

This law does not conflict with Laws 2 and 3, because Lyra's own architecture
separates the two concepts. A Game Feature plugin shipping as
`EnabledByDefault: false` / `ExplicitlyLoaded: true` is compiled, complete and
present while contributing no actors, no input, and no UI until an Experience
names it.

    Retained ≠ activated.

An inactive Game Feature is genuinely absent from the player's game and
completely present in ours. The absence the player experiences is real (Law 3),
and no ceiling is visible (Law 2), while nothing has been amputated.

**Where the two would genuinely conflict — a shipped build whose front end
displays game modes, an inventory, or a weapon HUD before the player has taken a
step in the dark — Laws 2 and 3 win.** Completeness governs what we keep, never
what the player is shown.

The complete Lyra chassis coming up playable is a **development state**, not a
shipped one. Owner-confirmed. Act 0 remains the shipped opening.

The developer, as sole player during development, sees Lyra deliberately — it is
the confirmation that the base is real and complete. By alpha, no Lyra identity
reaches a player. Lyra Starter Game exists to be built on top of; using it that
way is its intended use, not a shortcut.

The operational form of this law is the **Lyra Baseline Verification Rule**
(D7): the complete Lyra Starter Game is the development starting state, never a
player-facing shipping state, and its purpose is to provide a known-good
substrate — not to define what players are shown.

## LAW 17 — NOTHING IS COMPLETED

> Progression is not the completion of worlds. Progression is the accumulation
> of access, knowledge, capability, consequence and memory within a world that
> persists.

A mission can be completed. A discovery can happen. A structure can be
destroyed. A route can be escaped. A mystery can be understood.

**The place cannot be completed.** Places, consequences, memories, artifacts,
relationships and possibilities remain. The player can return, alter them, build
on them, destroy them, memorialise them, or leave them alone.

Forbidden, in data and in code:

- a `completed` flag on any place, region, sector, space or world
- a phase, chapter or level identifier that gates whether a place is simulated
- unloading a region from the canonical world model because the player moved on
- content that becomes unreachable because progression advanced
- a "return to previous area" feature — returning is not a feature, it is the
  default condition of every place

### The complex is an anchor, not a phase

The brutalist complex remains a persistent, physically meaningful location for
the entire life of the world. On reaching the outer world it becomes safehouse,
headquarters, workshop, storage, experimentation space and return point. It is
never deleted, never unloaded from the canonical world model, never replaced,
and never rendered obsolete merely because the player discovered a larger world.

### The player authors meaning; the world never names it

A player arranges objects and decides that arrangement is a shrine. Another
player walks past the same location and sees nothing. Both are correct.

Never `You have created a shrine.` Never a landmark notification, never an
achievement for a player-authored arrangement, never a UI that classifies what
a player made. The world simulates it exactly as it simulates anything else.

### The player does not begin knowing there is an outside

No objective, marker, hint or line of dialogue points at escape. The complex
must be rich enough to be a whole world for a player who never leaves it, and
one player may find a way out in hour three while another spends four hundred
hours inside. Both are correct. When someone does emerge, the world changes
around them — no title card, no act announcement. The revelation is theirs.

This law is the reason the substrate generates **the conditions for history**
rather than terrain:

    WORLD → SPACE → MATERIAL → OBJECT → INTERACTION → PLAYER ACTION
      → CONSEQUENCE → PERSISTENCE → MEMORY / MEANING → WORLD CHANGES
      → FUTURE INTERACTIONS

A wall is never `Wall(position, material)`. It becomes wall + damage + paint +
lighting + objects placed nearby + player history + environmental changes +
other actors' reactions — and none of those states is a completed phase.

Machine-readable form: `/data/substrate/history-model.json`.

---

## Amendment procedure

A law changes only by editing this file in a dedicated commit whose message
begins `constitution:` and states what broke that required the change.
Implementation convenience is never sufficient cause.
