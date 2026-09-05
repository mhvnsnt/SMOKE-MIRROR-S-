# 06 — OPTICS

Two layers, synchronized, never merged.

## Layer 1 — Visual optics (the renderer)

Unreal handles illumination, reflections, emissive surfaces, shadows,
atmospherics, materials, translucency, and high-end enhancements. It makes the
world beautiful and it is allowed to differ across device tiers.

**It is never the authority on gameplay.** (Law 8)

## Layer 2 — Gameplay optics (deterministic C++)

A deterministic simulation that produces identical results on every device.

    LightEmitter
      ↓
    Gameplay Ray / Beam Query
      ↓
    Optical Surface  (UOpticalPropertiesComponent)
      ↓
    Optical Interaction
      ↓
    New Gameplay Ray(s)
      ↓
    Photon Receptor  or  Environmental Effect

### Required state per ray

origin, direction, color, energy, intensity, wavelength representation, range,
beam width, hit point, hit normal, material optical properties, reflected
energy, transmitted energy, absorbed energy, scatter, recursion depth.

### Determinism requirements

- Fixed iteration order, no dependence on actor iteration order or hash order
- Fixed-step accumulation; no dependence on frame rate or delta time
- Explicit recursion depth cap, identical on all tiers
- No float behavior that varies by platform in a way that crosses a gameplay
  threshold; snap thresholds with an epsilon budget
- Seeded, reproducible scatter

A puzzle must resolve the same way on the lowest supported Android tier and on
a desktop-class machine with every advanced feature enabled. If it does not,
the puzzle is broken, not the device.

## Optical material profiles

Implemented as a reusable `UOpticalInteractionComponent` / optical profile
asset. Initial categories:

| Profile | Character |
| --- | --- |
| `Matte` | absorbs and diffuses; the default of the world |
| `Mirror` | near-total specular redirection |
| `Chrome` | specular with tint and roughness variation |
| `ColoredGlass` | selective transmission; changes light that passes through |
| `Prism` | separates a beam by wavelength representation |
| `Absorber` | consumes energy; produces darkness deliberately |
| `Phosphor` | stores energy and re-emits over time |
| `Void` | consumes without response; reserved, used sparingly |

Each profile carries: spectral response, reflectivity, transmission, roughness,
absorption, refraction approximation, scattering, energy retention, structural
strength, mass, fragility.

Note that structural strength, mass and fragility live here *and* in the
physical/structural components. They are the same object described twice on
purpose — the optical profile is how the world's optics layer sees a thing that
is also a physical thing. Keep them synchronized through shared source data,
never by copying values by hand.

## The link rule

The gameplay optical profile and the visual material are **linked by data, not
dependent on each other**. A single source asset defines both. Either may be
swapped for a device tier or an art pass without changing the other's behavior.

## What the player learns, and when

Version 1 exposes only: a light can be carried, aimed, and it reveals things.
The prism, phosphor, and void profiles exist in the substrate and may appear as
environmental detail long before the player has any idea they are interactive.

That is intended. Law 12 applies: the player may never notice.
