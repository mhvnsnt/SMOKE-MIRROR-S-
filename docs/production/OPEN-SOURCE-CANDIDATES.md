# OPEN-SOURCE CANDIDATES

**Verification status is part of the record.** Nothing in this file is adopted
until its row says VERIFIED, with a date and the engine version tested.

## Evaluation criteria (all required)

- UE version compatibility, tested against our production engine version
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
| Must verify | supported engine versions vs. our production version; licence; Android performance on low tier; behaviour under our procedural spawn volume |
| Wrapper | required — nothing outside the asset pipeline may reference it directly |

This is the strongest known candidate for the procedural asset pipeline
described in `constitution/10`. Verify before committing architecture to it.

### Everything else — gaps to survey

Surveyed only after the constitution is frozen and existing repos are
inventoried. Capabilities still needing a decision:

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
