# 14 — PERSISTENCE

## The rule

The world does not reset after major story arcs. The world continues.

## What is saved

- player state
- important transforms
- destroyed structures
- created structures
- object ownership
- material changes
- optical configurations, where significant
- world event state
- discovered knowledge
- narrative state
- procedural seeds
- generated world deltas

## Architecture

Do not serialize a duplicate of the world.

    BASELINE WORLD SEED
    + PERSISTENT DELTA
    ─────────────────────
    = CURRENT WORLD

More precisely:

    Generated Baseline
    + Player Modifications
    + World Event Modifications
    ────────────────────────────
      Current World

The baseline is reproducible from its seed. Only divergence is stored.

## Requirements

- **Stable identity.** Every persistable object has an ID that survives
  regeneration of its baseline. `UPersistenceStateComponent` owns this.
- **Delta authorship.** Every delta records whether it came from the player, a
  world event, or the generator. This is what makes it possible to distinguish
  "the player built this" from "the world did this" decades of play later.
- **Forward compatibility.** The save format must survive the addition of
  systems that do not exist yet. Version every record; never assume the reader
  knows every field.
- **Growth bounds.** A player who plays for a thousand hours must not produce an
  unbounded save. Compact resolved deltas into new baselines where a region has
  reached a stable state, preserving authorship metadata.
- **No silent loss.** If a delta cannot be restored, say so. Never quietly drop
  a player's structure (Law 1 applies to the save system too).

## Discovered knowledge is state

What the player has *understood* is saved alongside what they have *changed*,
because the UI, the glyph set, the available verbs, and the World Director's
proposals all read from it.

Knowledge is recorded as capability and encounter facts, never as a checklist
presented to the player.
