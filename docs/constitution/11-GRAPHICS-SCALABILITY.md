# 11 — GRAPHICS AND SCALABILITY

## Visual identity

- deep darkness
- liminal architecture
- brutalism
- industrial space
- enormous negative space
- sharp geometric form
- chrome
- matte concrete
- translucent materials
- isolated high-contrast light

The primary visual relationship of the entire game:

    COLD ATMOSPHERIC DARKNESS   versus   WARM REVELATION

Do not overfill scenes with neon. Darkness and negative space are content
(Law 11).

## Tiers

Defined in `/data/scalability-tiers.json`. Gameplay must remain valid and
identical in outcome across all of them (Law 8).

### Low
Efficient mobile lighting, simplified shadows, reduced effects, simplified
reflections, reduced geometry complexity. **This tier defines the game.** If
the reveal does not land here, the art is wrong.

### Medium
Enhanced shadows, improved post-processing, increased effects.

### High
Advanced mobile rendering features supported by target hardware.

### Experimental / Desktop-class
Optional advanced global illumination and/or ray tracing where platform support
is genuinely appropriate.

## The Lumen rule

The shipped baseline is **not** architected around mandatory Lumen or hardware
ray tracing.

Epic's current mobile documentation treats Lumen on mobile as experimental and
limited to certain high-end Android Vulkan SM5 devices, at substantial
performance cost. It may therefore appear only as a high-tier or
desktop-class option, never as a requirement, and never as the thing a puzzle's
correctness depends on.

## Performance posture

The mobile target is a phone in a pocket, warm, on battery, at moderate screen
brightness, possibly outdoors. Frame budget, thermal budget, and legibility
budget are all first-class constraints, and legibility is the one most often
lost — a scene that reads perfectly on a calibrated monitor can be a black
rectangle on a phone in daylight. Validate on hardware continuously, not at the
end.
