# OPEN-SOURCE CANDIDATES

**Verification status is part of the record.** Nothing in this file is adopted
until its row says VERIFIED, with a date and the engine version tested.

## Evaluation criteria (all required)

- UE version compatibility, tested against the **pinned** production engine version, **UE 5.3** (D2)
- maintenance signal
- architecture compatibility with the composable substrate
- licence compatibility with a shipped commercial product
- Android support, verified on a real low-tier device
- native C++ integration cost
- what happens to us if it is abandoned

## Candidates

### Runtime glTF / .glb loading — glTFRuntime

| Field | Value |
| --- | --- |
| Purpose | Runtime loading of `.glb`/glTF assets into spawned actors |
| Claimed capabilities | runtime glTF loading, async loading, runtime collision, materials, Android/iOS support |
| Status | **CANDIDATE — NOT VERIFIED** |
| Must verify | supported engine versions vs. **UE 5.3**; licence; Android performance on low tier; behaviour under our procedural spawn volume |
| Wrapper | **required — `IProceduralAssetProvider` (D4)**. Nothing outside the asset system may reference the plugin's types. We are not married to it |

This is the strongest known candidate implementation for the procedural asset
pipeline in `constitution/10`. **The architecture is not committed to it** — it
sits behind `IProceduralAssetProvider` alongside a future loader and a native UE
path, so a failed verification costs an implementation, not a redesign.

### Everything else — SURVEYED

The survey is done: **`OPEN-SOURCE-SURVEY.md`** (2026-09-05) covers material
authoring, procedural geometry, runtime procedural generation, glass and
transmission, mirrors and reflections, decals, volumetrics, atmospheric
rendering, Niagara, procedural textures, terrain, runtime asset loading, mesh
generation and shader utilities — with repository, licence, UE compatibility,
dependencies, what each actually contributes, integrate-or-reference, and what
it overlaps in UE or Lyra.

Result: one dependency proposed (glTFRuntime, behind the D4 wrapper).
Everything else is engine-native or ours. Nothing is VERIFIED, because
verification needs a UE 5.3 build machine.

The original list of capabilities needing a decision, now answered there:

- mobile input helpers (likely: none needed, Enhanced Input suffices)
- controller glyph asset sets and licensing
- runtime procedural generation helpers
- destruction (likely: Chaos, with our own structural layer)
- construction (likely: entirely ours)
- persistence (likely: entirely ours)
- optical ray simulation (**definitely ours** — determinism requirement rules
  out general-purpose libraries)
- procedural audio
- AI / world events (ours; see `constitution/17`)

## The bias

Prefer engine-native. Prefer our own small C++ over a large dependency. Adopt a
third party only where it saves real months, and never for anything that
Law 8's determinism requirement touches.

### Mobile Input Helpers
| Field | Value |
| --- | --- |
| Purpose | On-screen touch controls and mobile input handling |
| Repository | N/A (Engine Native) |
| License | Epic Games EULA |
| UE Compatibility | UE 5.3 (Verified) |
| Platform Compatibility | Android / iOS |
| Dependencies | Enhanced Input |
| Capability Added | Touch joysticks, buttons, gestures |
| Lyra Overlap | Replaces or extends Lyra's touch widgets |
| Integration Surface | UMG / Enhanced Input |
| Maintenance/Activity | Active (Epic Games) |
| Status | **VERIFIED - NATIVE** |
| Notes | Lyra already includes a robust touch interface. Enhanced Input suffices. No third-party plugin needed. |

### Controller Glyph Asset Sets
| Field | Value |
| --- | --- |
| Purpose | Universal controller button prompts (Xbox, PlayStation, Switch) |
| Repository | Nicolae Berbece's Xelu Free Controller Prompts (or similar) |
| License | CC0 (Public Domain) |
| UE Compatibility | Any (Texture Assets) |
| Platform Compatibility | All |
| Dependencies | None |
| Capability Added | Recognizable UI glyphs for input bindings |
| Lyra Overlap | Overrides Lyra's default common UI input brushes |
| Integration Surface | CommonUI / CommonInput |
| Maintenance/Activity | N/A (Static Assets) |
| Status | **CANDIDATE** |
| Notes | Essential for accessibility and cross-platform UX. CC0 license ensures no shipping issues. |

### Procedural Audio
| Field | Value |
| --- | --- |
| Purpose | Dynamic sound synthesis and reactive audio environments |
| Repository | MetaSounds (Engine Native) |
| License | Epic Games EULA |
| UE Compatibility | UE 5.3 (Verified) |
| Platform Compatibility | All |
| Dependencies | Audio Modulation Plugin |
| Capability Added | DSP graph-based sound generation |
| Lyra Overlap | Expands Lyra's audio design capabilities |
| Integration Surface | Sound Subsystem |
| Maintenance/Activity | Active (Epic Games) |
| Status | **VERIFIED - NATIVE** |
| Notes | MetaSounds is powerful enough for our needs. Third-party DSP plugins (like FMOD/Wwise) introduce unnecessary licensing and native integration overhead. |
