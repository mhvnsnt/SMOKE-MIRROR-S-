# OPEN-SOURCE SURVEY — VISUAL AND WORLD SUBSTRATE

**Surveyed 2026-09-05.** Nothing here is adopted. Adoption requires a row
reading VERIFIED with a date and the engine version actually tested, and this
session has no UE 5.3 build machine, so **every row below is SURVEYED, not
VERIFIED.** Saying otherwise would be the useful-sounding lie that costs a
build cycle later.

## The bias, restated

> Use Unreal Engine and Lyra capabilities first. Integrate open source only
> where it materially expands the system. Prefer our own small C++ over a large
> dependency. Never adopt anything that Law 8's determinism requirement touches.

Most rows below therefore resolve to **UE-NATIVE**. That is the correct outcome
of a survey, not a failure to find libraries.

## Evaluation criteria (all required before VERIFIED)

UE 5.3 compatibility tested · licence compatible with a shipped commercial
product · Android support on a real low-tier device · maintenance signal ·
architecture compatible with the composable substrate · native C++ integration
cost · what happens to us if it is abandoned.

---

## 1. Runtime asset loading

| Field | Value |
| --- | --- |
| Candidate | **glTFRuntime** — `github.com/rdeioris/glTFRuntime` |
| Licence | MIT |
| Claimed engine support | UE 4.25 through UE 5.x (project states 5.7 support) |
| Contributes | runtime `.glb`/glTF loading: static and skeletal meshes, animations, materials, textures, runtime collision, async loading, Android/iOS |
| Overlaps UE/Lyra? | **No.** UE's Interchange/glTF importers are editor-time. Runtime glTF is a genuine gap. |
| Decision | **INTEGRATE, behind a wrapper.** `IProceduralAssetProvider` (D4). Nothing outside the asset system may reference the plugin's types. |
| Status | CANDIDATE — NOT VERIFIED |
| Must verify | 5.3 build; licence review of the shipped form; Android low-tier performance under our spawn volume |

This is the single strongest third-party candidate in the survey and the only
one where the argument is clearly worth a dependency.

## 2. Runtime mesh generation

| Field | Value |
| --- | --- |
| First choice | **UE-NATIVE: GeometryScript + DynamicMeshComponent** (engine, since 5.0) |
| Candidate | **RealtimeMeshComponent** — `github.com/TriAxis-Games/RealtimeMeshComponent`, Core edition MIT |
| Contributes | a high-performance replacement for ProceduralMeshComponent/DynamicMeshComponent: stream-based mesh data, copy-on-write render proxy, built for procedural worlds |
| Overlaps UE/Lyra? | **Yes, substantially.** GeometryScript already covers the six kernel operations of `22` (profile, extrude, sweep, revolve, loft, boolean). |
| Decision | **REFERENCE, revisit on measurement.** Build the grammar on GeometryScript. If profiling on a low-tier Android device shows the dynamic-mesh path is the bottleneck, RMC is the drop-in to evaluate — not before. |
| Status | SURVEYED |

The geometry grammar emits an abstract node list. Which component draws it is an
adapter concern, which is exactly why this decision can be deferred safely.

## 3. Materials

| Field | Value |
| --- | --- |
| Decision | **UE-NATIVE + OURS.** No third-party material library. |
| Why | `material-model.json` is a property vector plus a condition stack. What UE needs from it is one master material with parameters and a small C++ layer that writes a resolved vector into a `UMaterialInstanceDynamic`. A library of 500 pretty materials is the opposite of the design. |
| Surveyed and rejected for the substrate | MaterialVault (MIT, editor browser/organiser), UTC_ShaderLibrary (master-material authoring helpers). Both are **editor productivity tools**. Neither participates in the runtime substrate; adopt later if an artist wants them, as tooling, not architecture. |

## 4. Procedural texture / noise

| Field | Value |
| --- | --- |
| First choice | **UE-NATIVE** material-graph noise, plus our own seeded noise in C++ where gameplay depends on it |
| Candidate | **UnrealFastNoise2** (wraps FastNoise2) — modular Blueprint-exposed noise |
| Decision | **REFERENCE.** Anything a gameplay outcome depends on must be our own seeded, cross-platform-identical implementation (Law 8). A third-party noise library that changes its output between versions or platforms would silently break a puzzle. |
| Status | SURVEYED |

Note also `SyMbolzz/Noise-Texture-Generator-UE5` for offline texture baking. Not
a runtime dependency.

## 5. Glass, transmission, mirrors, reflections

| Field | Value |
| --- | --- |
| Decision | **UE-NATIVE, with a hard mobile caveat, plus OURS for anything gameplay-bearing** |
| Engine provides | Lumen reflections; Reflection Captures; Screen Space Reflections; Planar Reflections; **Pixel Projected Reflection for mobile** (since 4.26 — requires MobileHDR and `r.Mobile.PixelProjectedReflectionQuality > 0`); the Thin Translucent and Single Layer Water shading models |
| Mobile caveat | Mobile Deferred shading runs on Android Vulkan and GLES but GLES needs vendor extensions (Mali/PowerVR PLS, Adreno framebuffer_fetch), and Mali on Vulkan imposes strict colour/input attachment limits that Mobile Deferred adopts by default. The desktop renderer on Android Vulkan is **experimental**. |
| Ours | the deterministic optics simulation of `06`. Reflection, refraction, absorption, scattering and filtering that a puzzle depends on are **never** read from the renderer. |
| Third party | none justified. Nothing open source solves mirrors better than the engine, and nothing may solve them for gameplay. |

## 6. Volumetrics and atmospherics

| Field | Value |
| --- | --- |
| Decision | **UE-NATIVE** |
| Engine provides | Volumetric Fog; Exponential Height Fog; Sky Atmosphere; Volumetric Clouds; Sparse Volume Textures. UE 5.3's mobile renderer supports fog volumes. |
| Why it matters here | VR-003: the amber blade needs a hard-edged shaft with visible volumetric falloff. That is a light-function plus volumetric fog problem, not a plugin problem. |
| Third party | none. Marketplace "simple volumetric fog" assets are art content, not systems, and several are not open source. |

## 7. Decals

| Field | Value |
| --- | --- |
| Decision | **UE-NATIVE**, driven by our accretion record |
| Why | Law 17's accretion chain — damage, marks, paint, wear — maps onto deferred decals and mesh decals directly. What is ours is the **persistence and authorship** of each mark, not the rendering of it. |
| Mobile caveat | deferred decals need the mobile deferred path or mesh decals as the fallback; verify per tier. |

## 8. Niagara / VFX

| Field | Value |
| --- | --- |
| Decision | **UE-NATIVE** |
| Why | Niagara is already the most capable system available and Lyra ships configured examples. Bioluminescence, spores, dust, water and debris are Niagara plus our material vectors. |
| Third party | none justified. |

## 9. Terrain and environment generation

| Field | Value |
| --- | --- |
| Decision | **UE-NATIVE (PCG + Landscape) + OURS** |
| Engine provides | the PCG framework (5.2+), Landscape, World Partition, Level Instances |
| Ours | the composition model of `22`, the gates of `10`, the ecology and culture generation of `24`. PCG is a *scattering and rule-graph* system; it is not a model of why a species or a society exists. |
| Boundary | PCG may execute placement. It may never own the constraints. |
| Status | SURVEYED — PCG's runtime-generation maturity on mobile at UE 5.3 is the specific thing to test |

## 10. Optical ray simulation

| Field | Value |
| --- | --- |
| Decision | **DEFINITELY OURS.** Not open to survey. |
| Why | Law 8 requires bit-comparable results on the lowest Android tier and a desktop machine. No general-purpose ray library guarantees that, and adopting one would make the determinism requirement someone else's release schedule. |
| Note | The frequently cited reference (a ray-traced mirror puzzle game built on Vulkan) is useful as **evidence the mechanic works**. Its framework is not portable into this architecture and is not needed: the gameplay layer is a few hundred lines of deterministic C++, and the beauty comes from Lumen. |

## 11. Destruction and construction

> **SUPERSEDED in part — see `DETERMINISM-AND-PHYSICS.md` (2026-09-06).**
> This row assigned gameplay physics to Chaos. Chaos does not provide
> cross-platform determinism, which Law 8 requires of anything a puzzle
> depends on. Gameplay physics should sit behind our own seam on a
> deterministic library (Jolt first candidate); the engine's own physics keeps
> the non-gameplay work.

| Field | Value |
| --- | --- |
| Decision | ~~**UE-NATIVE (Chaos) + OURS**~~ → **DETERMINISTIC LIBRARY BEHIND OUR SEAM + OURS** |
| Ours | `UStructuralPropertiesComponent` and **one** resolution pass. Construction and destruction are the same resolution read in two directions (`09`); building a separate destruction plugin would violate Law 5 on day one. |

## 12. Persistence, world events, AI, audio, input

| Capability | Decision |
| --- | --- |
| Persistence | **OURS.** Law 7 and Law 17 have no off-the-shelf equivalent. |
| World events / director | **OURS** (`17`). Proposals only, never scripts. |
| Mobile input | **UE-NATIVE.** Enhanced Input suffices; Lyra already configures it. |
| Controller glyphs | deferred. Licensing of glyph sets is the only real question and it is not blocking. |
| Procedural audio | deferred to MetaSounds (engine-native) when audio work begins. |

---

## Summary

| Capability | Decision |
| --- | --- |
| Runtime glTF loading | **INTEGRATE** glTFRuntime behind `IProceduralAssetProvider` |
| Runtime mesh generation | UE-NATIVE (GeometryScript); RealtimeMeshComponent held in reserve |
| Materials | UE-NATIVE + ours |
| Noise / procedural texture | UE-NATIVE + ours; third-party noise referenced only |
| Glass, mirrors, reflections | UE-NATIVE for looks, **ours** for gameplay |
| Volumetrics, atmospherics | UE-NATIVE |
| Decals | UE-NATIVE, driven by our accretion record |
| Niagara / VFX | UE-NATIVE |
| Terrain / environment | UE-NATIVE PCG for placement, **ours** for constraints |
| Optical ray simulation | **OURS**, not surveyable |
| Destruction / construction | deterministic library behind our seam + our single structural pass (revised) |
| Persistence, events, input, audio | ours / UE-NATIVE |

**One dependency is proposed. Everything else is the engine we already have or
the code the design requires us to own.** That is the honest result: the
substrate's value is in the model, and the model is not something anyone has
published.

## Sources

- glTFRuntime — https://github.com/rdeioris/glTFRuntime
- RealtimeMeshComponent — https://github.com/TriAxis-Games/RealtimeMeshComponent
- UE 5.3 release notes — https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5.3-release-notes
- Mobile rendering and shading modes — https://dev.epicgames.com/documentation/unreal-engine/mobile-rendering-and-shading-modes-for-unreal-engine
- Mobile deferred shading — https://dev.epicgames.com/documentation/unreal-engine/using-the-mobile-deferred-shading-mode-in-unreal-engine
- Volumetric fog — https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-fog-in-unreal-engine
- Geometry Script FAQ — http://www.gradientspace.com/tutorials/2022/12/19/geometry-script-faq
- UTC_ShaderLibrary — https://github.com/UniversalToolCompiler/UTC_ShaderLibrary
- Noise Texture Generator UE5 — https://github.com/SyMbolzz/Noise-Texture-Generator-UE5
