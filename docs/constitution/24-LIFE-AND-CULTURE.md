# 24 — LIFE, ECOLOGY AND CULTURE

**Dormant until the outer world.** The schemas, generators and persistence
exist from the first frame; only activation changes (`23`).

This section governs `BIOLOGY`, `SPECIES`, `CLIMATE`, `ECOLOGY`, `CULTURE`,
`SOCIETY`, `LANGUAGE`, `TECHNOLOGY`, `FACTION`, `RELATIONSHIPS` and `HISTORY`.

`05-WORLD-SUBSTRATE.md` reserved `Entity` as deliberately undesigned. That
reservation stands for whatever nobody has thought of; what follows was given
content at the owner's explicit direction (D15). `Time` remains dormant and
undesigned.

---

## Conditions first, always

The arrow is the whole design. Reverse it and you have written a stereotype.

    CLIMATE + SUBSTRATE + LIGHT REGIME  →  available energy, and its form
    ENERGY FORM                         →  producers, and what can eat them
    NICHE VACANCY                       →  a body plan that can occupy it
    BODY PLAN + ENERGY BUDGET           →  morphology, locomotion, size
    LIGHT REGIME + PREDATION            →  sensory systems and coloration
    COMPETITION + PREDATION             →  behaviour, territory, sociality
    TIME                                →  lineage, divergence, relict traits
    CONTACT                             →  relationships, in both directions

A species **exists because the world produced the conditions for it**. There is
no bestiary, no `ECreatureType`, and no `Jaguar_BP`. Every trait must trace to a
pressure, and the trace is stored (`trait_traces`) so the claim is checkable. A
trait with no pressure behind it is decoration, and decoration is what makes a
generated bestiary feel generated.

The same is true of societies. A society is generated from **material
conditions, history and relationships** — subsistence, ecology, geography,
resources, contact, conflict, and its own past decisions.

## Coloration is optics, not art direction

A creature's surface is a **material** from `22`. Pigment is base colour plus
absorption. Structural colour is thin-film iridescence. Bioluminescence is an
emissive surface and a real source in the deterministic optics simulation.
Fluorescence is the phosphor profile, alive.

The neon of the outer world is therefore not a palette choice. It is what a
generated ecology under a generated light regime produced, and the player reads
it with exactly the vocabulary they learned in the dark.

A species' sensory model is a **receptor spec**. A creature whose vision peaks
outside the player's amber can be blind to the player's light and acutely aware
of something else. The player is never told this. They observe it, or they do
not (Law 12).

---

## THE ANTI-STEREOTYPE LAW

A generated society failing **any** clause is rejected. The clauses are never
relaxed, and there is no parameter that turns them off.

1. **NO REAL GROUP.** No real-world people, nation, ethnicity, language,
   religion or living culture is named, depicted, or mapped onto a generated
   society. The visual and ecological *register* of the outer world is inspired
   by ancient monumental architecture and dense rainforest; the peoples in it
   are fictional and generated.
2. **NO TRAIT BY IDENTITY.** No behavioural, moral, intellectual or aesthetic
   trait may be assigned because of what a society *is*. Every trait traces to a
   condition, a history or a choice.
3. **NO MONOLITHS.** A society is a distribution, not an opinion. Internal
   factions, dissent, generational and regional difference, and individuals who
   disagree with their own society are required, not optional.
4. **NO LADDER.** Technologies are adaptations to conditions, never rungs. A
   society without firearms is not behind one with them; it solved different
   problems with different materials. A tech-level integer is a forbidden
   property in the schema.
5. **NO NOBLE SAVAGE AND NO SAVAGE.** No society is morally purer, closer to
   nature, simpler, or more violent by construction. Politics, ambition,
   industry, art, cruelty and kindness are available to all of them in the same
   distributions.
6. **NO SCENERY.** Every society has projects of its own that proceed whether or
   not the player participates.
7. **AGENCY ON ALL SIDES.** In any contact or conflict every society generates
   strategy, adapts, negotiates, allies, resists, exploits and errs. No side is
   scripted to lose, to win, or to wait.

## Contact and colonisation are a world system

Not an endgame mission theme. Extraction, displacement, disease, coercion,
resistance, negotiation, alliance, adoption and hybridisation are **processes**
that run whether or not the player is present, and the player is not their
protagonist by default.

Industrial firearms and extractive machinery are a real and consequential
asymmetry **in specific dimensions** — range, logistics, industrial
reproduction. They are not a general superiority. Local knowledge, terrain,
ecology, alliance networks, agriculture, medicine, watercraft, metallurgy,
construction, and the ability to actually live in the environment are
counterweights the model represents with equal fidelity. There is no code path
where one society's technology makes its members better at being people.

Colonising powers are not monoliths either. Their factions disagree about
extraction, violence, law and profit, and those disagreements are real.

## The player's position

The player arrives as an outsider from a place nobody here has heard of. They
hold no default standing, no default language and no default moral authority.
Every relationship they get, they get by acting.

Forbidden: a saviour role, a faction-choice menu, a morality meter, a quest that
resolves colonisation, any UI that scores the player's conduct toward a society,
and any reputation scalar. The player is one more actor with directed,
historical, asymmetric relationships — never a slider (Law 6).

## Relationships are the substrate, not a table

Every relationship in the universe — species to species, species to society,
society to society, actor to place, player to anything — uses one shape:
directed, weighted, historical, asymmetric. A's edge to B is a separate record
from B's edge to A and the two may disagree. That disagreement is frequently the
content.

## Law alignment

- **Law 5** — there is no `UCultureSystem` and no `UEcologySystem`. Societies
  and species are components read by the same passes that read everything else.
- **Law 6** — no relationship change is ever announced.
- **Law 12** — a player may finish without understanding any of this.
- **Law 15** — each domain must be independently enjoyable *and* propagate into
  ecology, geography, materials, and the complex itself.
- **Law 17** — none of it completes.

Machine-readable form: `/data/substrate/biology-model.json`,
`/data/substrate/ecology-model.json`, `/data/substrate/culture-model.json`,
`/data/schema/biology.schema.json`, `/data/schema/ecology.schema.json`,
`/data/schema/culture.schema.json`, `/data/schema/relationship.schema.json`.
