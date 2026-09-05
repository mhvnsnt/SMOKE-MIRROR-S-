# 09 — MATTER AND PHYSICS

Physics is not a mode. It is a property of the world that is always running.

## Foundation

Unreal's native physics (Chaos). Objects carry meaningful properties where
appropriate: mass, friction, structural strength, breakability, optical
behavior, collision, material type.

## Verb vocabulary

Eventually available: push · pull · carry · drag · throw · stack · destabilize.

**Version 1 uses only what Act 0 needs** — which is close to nothing: the
carried amber emitter, and collisions with unseen geometry. The rest exists in
the substrate and is not exposed.

This is deliberate restraint, not scope reduction. A player who can stack
crates in the first ten minutes has been told the game is a physics sandbox,
and Law 2 is broken.

## Construction and destruction are one system

They are the same structural resolution read in two directions.

    Construction:  add mass → add connections → redistribute load → new geometry
    Destruction:   remove connections → redistribute load → exceed threshold → new geometry

Both end at *new geometry*, which invalidates the spatial graph, which changes
traversal, which changes access, which changes perception.

Do not build a `UDestructionSystem` and a separate `UConstructionSystem`
(Law 5). Build `UStructuralPropertiesComponent` and one resolution pass.

## Consequences travel

    OBJECT → ROOM → SECTOR → REGION → WORLD

A collapse changes energy flow. Changed energy flow destabilizes a region. A
destabilized region affects another system. This is not a scripted cascade
feature; it is the same resolution running at a larger participant count.

## Budget

Physical simulation is tiered by distance and relevance on mobile. Deferred is
not cancelled: an object outside the active tier accumulates its state and
resolves when it re-enters, or resolves coarsely in place. The world does not
stop being physical because the player looked away (Law 1).
