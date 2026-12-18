# Unreal check — `tools/ue/build_look_level.py` against the engine source

Status: **checked against source, never run in an editor.** No Unreal editor or self-hosted
runner is reachable from the agent's container, so nothing here proves the script runs.
What it proves is that every engine name the script uses exists in the source.

## Which engine

- This project is pinned to **UE 5.3** (D2, `HANDOFF.md`).
- `mhvnsnt/UnrealEngine`, branch `release` (default), `Engine/Build/Build.version`:
  **5.8.2**. The check below was made against that source, because it is the engine source
  in Marq's repos. Names that exist in 5.8 and were already public in 5.3 are listed as
  such only where that is established; everything else is "exists in 5.8".
- `unreal-builder.yml` builds on a self-hosted runner labelled `[self-hosted, unreal]`,
  started by hand (workflow_dispatch). It is the route to running this script for real.

## Names checked (Python name → C++ name, where found)

| Script uses | Engine source | Result |
|---|---|---|
| fog `enable_volumetric_fog` | `UExponentialHeightFogComponent::bEnableVolumetricFog` | **fixed** (was `volumetric_fog`) |
| fog `fog_density`, `fog_inscattering_luminance`, `volumetric_fog_scattering_distribution`, `volumetric_fog_albedo` | `FogDensity`, `FogInscatteringLuminance`, `VolumetricFogScatteringDistribution`, `VolumetricFogAlbedo` | found |
| post `unbound`, `settings` | `APostProcessVolume::bUnbound`, `Settings` | found |
| `override_auto_exposure_method`, `auto_exposure_method` (`AEM_MANUAL`), `override_auto_exposure_bias` | `bOverride_AutoExposureMethod`, `AutoExposureMethod`, `AEM_Manual`, `AutoExposureBias` | found |
| bloom, vignette, grain, colour gain shadows/highlights, saturation, contrast overrides | `bOverride_BloomIntensity` … `ColorContrast` | found |
| light `volumetric_scattering_intensity` | `ULightComponentBase::VolumetricScatteringIntensity` | found |
| spot `inner_cone_angle`, `outer_cone_angle`, `attenuation_radius` | `InnerConeAngle`, `OuterConeAngle`, `AttenuationRadius` | found |
| sequence `set_display_rate`, `set_playback_end`, `add_track`, `add_possessable`, `get_binding_id` | `UMovieSceneSequenceExtensions` (SequencerScripting plugin) | found |
| binding `add_track` | `UMovieSceneBindingExtensions::AddTrack` | found |
| camera cut `set_camera_binding_id` | `UMovieSceneCameraCutSection::SetCameraBindingID` | found |

Python names come from UE's reflection rule (drop the `b` prefix, `bOverride_X` →
`override_x`, CamelCase → snake_case). That rule is established; that each one resolves
in a running 5.3 editor is **needs verification on the machine**.

## How to run it for real

1. Open the project in UE 5.3 with the Python Editor Script Plugin on.
2. `py "tools/ue/build_look_level.py"` from the editor's Python console.
3. It builds `/Game/SmokeMirrors/Look/` materials, the lights, fog, grade volume and the
   `LS_SM_Attract` sequence, all tagged `SM_Look`, from `data/look-spec.json`.

`python3 tools/ue/build_look_level.py --plan` runs anywhere and prints what it would build.
