# 13 — UI AND MENUS

## The interface grows with the player's knowledge

The UI is a record of what this player has discovered. Two players at hour
thirty may have visibly different interfaces. That is correct.

## Act 0 UI, in full

- contextual bottom-screen text, used sparingly
- input glyphs for the active device
- a minimal interaction indicator

That is the entire list.

Absent, and genuinely absent (Law 3): minimap, quest log, XP bar, skill tree,
weapon wheel, inventory, compass, objective marker, health display.

## Menus

The pause and settings system is real software and must be complete even while
the game's systems are hidden:

- Resume
- Settings
- Audio
- Graphics
- Controls
- Accessibility
- Save management
- Quit / exit where applicable

These are utility, not content. They may exist in full from day one because
they describe the *application*, not the *world*.

The Controls screen lists only bindings that currently do something for this
player. Reserved controls (`08`) are not shown.

## The rule for adding a UI category

A new menu category may appear only after the player has encountered the thing
it describes. Never before. Not greyed out, not teased, not present-and-empty.

## Diegetic preference

Where a choice exists between a HUD element and an in-world signal, choose the
in-world signal. A game about perception should not resolve perception
questions with an overlay.
