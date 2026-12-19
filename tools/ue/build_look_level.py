"""Build the promo-look level in Unreal Engine 5.3 from data/look-spec.json.

STATUS: written 2026-12-18 without an Unreal Editor to run it in (no engine
binary or GPU in the agent's container). It is UNVERIFIED until it has run once
on Marq's machine or the self-hosted [self-hosted, unreal] runner. Treat every
API call below as needs-verification.

What it makes (all under /Game/SmokeMirrors/Look/):
  L_SM_PromoLook            the level: chamber, fixture corridor, rings hall,
                            lattice, threshold, same layout as the browser build
  M_SM_Chrome / M_SM_Concrete / M_SM_WetFloor / M_SM_Emissive (+ instances)
  LS_SM_Attract             a Level Sequence with one CineCamera cut per shot in
                            look-spec.cinematic.shots (hard cuts, slow dolly)
  ExponentialHeightFog with volumetric fog, PostProcessVolume carrying the grade,
  spot/point/rect lights at the same places as the browser build.

Run it (Windows, from the repo root):
  "<UE_5.3>/Engine/Binaries/Win64/UnrealEditor-Cmd.exe" "%CD%/Lyra.uproject" ^
      -run=pythonscript -script="%CD%/tools/ue/build_look_level.py"
or inside the editor: Tools > Execute Python Script.
Requires the Python Editor Script Plugin (enabled in Lyra by default).

Without Unreal (CI, any machine):  python3 tools/ue/build_look_level.py --plan
prints what would be built from the spec, so the spec and this script cannot
drift apart silently. That --plan run is on the still-works list.

Per D12, Unreal is the rendering authority; this level is where Lumen, real
volumetric fog and screen-space/ray-traced reflections take over from the
browser approximations (additive shader shafts, reflector floor, env probe).
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
SPEC = json.load(open(os.path.join(ROOT, "data", "look-spec.json")))
PALETTE = json.load(open(os.path.join(ROOT, "data", "palette.json")))
# The chrome cluster, exported from the browser's shape grammar by
# tools/look/export_cluster.mjs, already in Unreal's frame. One cluster for both.
CLUSTER = json.load(open(os.path.join(ROOT, "data", "generated", "chrome-cluster-ue.json")))

PKG = "/Game/SmokeMirrors/Look"
UU = 100.0  # 1 m in Unreal units (cm)


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def token(name):
    return SPEC["tokens"][name]["hex"]


def ue_loc(p):
    """three.js (x right, y up, z toward camera) metres -> UE (X fwd, Y right, Z up) cm.
    Browser -Z (into the corridor) becomes UE +X."""
    x, y, z = p
    return (-z * UU, x * UU, y * UU)


# ---------------------------------------------------------------- the plan
# One list of placements shared by --plan and the real build.

def plan():
    items = []
    add = items.append
    # floor and the chamber/corridor shells (boxes: centre, size in metres)
    add(("box", "Floor", (0, -0.05, -50), (34, 0.1, 110), "wetfloor"))
    for side in (-1, 1):
        add(("box", f"ChamberWall_{side}", (side * 14.6, 5, -8), (0.3, 10, 29), "concrete"))
        add(("box", f"CorridorWall_{side}", (side * 6.1, 3, -29), (0.3, 6, 23), "concrete"))
        add(("box", f"RingsWall_{side}", (side * 9.5, 4.5, -50), (0.3, 9, 20), "concrete"))
        add(("box", f"ThresholdWall_{side}", (side * 6.3, 7, -85), (0.3, 14, 20), "concrete"))
        add(("box", f"ThresholdNeon_{side}", (side * 6.1, 7, -85), (0.06, 14, 0.08), "emissive_cold_edge"))
    add(("box", "ChamberCeiling", (0, 10, -8), (29, 0.3, 29), "concrete"))
    add(("box", "Skylight", (0, 9.94, -8), (7, 0.12, 5), "emissive_cold_volume"))
    add(("box", "DoorWall", (0, 7, -94.5), (12.6, 14, 0.4), "concrete"))
    add(("box", "DoorBurn", (0, 2.5, -97), (4.2, 5, 0.2), "emissive_blade_core"))
    # corridor fixtures, every 2.5 m on both ceiling edges
    z = -17.5
    while z > -40:
        for side in (-1, 1):
            add(("box", f"Fixture_{side}_{abs(z):.1f}", (side * 4.9, 5.85, z), (0.5, 0.08, 1.2), "emissive_blade"))
        z -= 2.5
    # chrome rings: 24 short segments per ring (Unreal BasicShapes has no torus)
    for r_i, radius in enumerate((2.1, 1.7, 1.3)):
        for k in range(24):
            a = k / 24 * math.tau
            add(("ringseg", f"Ring{r_i}_{k}", (math.cos(a) * radius, 4.6 + math.sin(a) * radius, -50), (0.12, 0.55, 0.12), "chrome", math.degrees(a)))
    # the chrome cluster: one cube per grammar node (location cm, scale, axes)
    for i, n in enumerate(CLUSTER["nodes"]):
        add(("node", f"Cluster_{n['role']}_{i}", n["location_cm"], n["scale"], n["material"], (n["forward"], n["right"], n["up"])))
    # lattice beams
    for i in range(6):
        for j in range(4):
            add(("box", f"Lattice_{i}_{j}", (-5 + i * 2, 1 + j * 2.2, -67), (0.12, 0.12, 14), "steel"))
    # lights: (kind, name, pos, aim, colour token, intensity, extra)
    add(("spot", "Skylight_Spot", (0, 9.6, -8), (0, 0, -8), "cold_volume", 95, 0.62))
    add(("spot", "Blade_Left", (-13.5, 3.6, -6), (4, 2.6, -9), "blade", 170, 0.22))
    add(("spot", "Blade_Right", (12.5, 2.6, -3.5), (-2, 3.2, -9), "blade", 85, 0.18))
    add(("spot", "Rings_Amber", (-8.5, 7.5, -46), (0, 4.6, -50), "blade", 120, 0.35))
    add(("spot", "Door_Spill", (0, 3, -94), (0, 0, -80), "blade", 140, 0.5))
    add(("point", "Corridor_Cold", (0, 4, -42), None, "cold_edge", 8, 16))
    # lattice passage entrance (round 3): warm jamb left, cold jamb right, each with its spill
    add(("box", "LatticeJamb_Amber", (-6.55, 4, -59.45), (0.12, 8, 0.12), "emissive_blade"))
    add(("box", "LatticeJamb_Cold", (6.55, 4, -59.45), (0.12, 8, 0.12), "emissive_cold_edge"))
    add(("point", "LatticeJamb_Amber_Spill", (-5.2, 3, -58.2), None, "blade", 8, 9))
    add(("point", "LatticeJamb_Cold_Spill", (5.2, 3, -58.2), None, "cold_edge", 9, 9))
    add(("point", "Lattice_Amber", (-4, 4, -70), None, "blade", 10, 12))
    add(("point", "Lattice_Cold", (4, 4, -70), None, "cold_edge", 10, 12))
    return items


def print_plan():
    items = plan()
    kinds = {}
    for it in items:
        kinds[it[0]] = kinds.get(it[0], 0) + 1
    g = SPEC["grade"]
    print("LOOK LEVEL PLAN from data/look-spec.json v%s" % SPEC["version"])
    print("  placements:", ", ".join(f"{k} x{v}" for k, v in sorted(kinds.items())))
    print("  tokens:", ", ".join(f"{k}={v['hex']}" for k, v in SPEC["tokens"].items() if isinstance(v, dict)))
    print("  fog exp2 density awake %.3f, colour %s" % (SPEC["atmosphere"]["fog"]["density_awake"], token("void")))
    print("  grade exposure %.2f, bloom %.2f, vignette %.2f, grain %.3f" % (g["exposure"], g["bloom"]["intensity"], g["vignette"]["darkness"], g["grain"]))
    roles = {}
    for n in CLUSTER["nodes"]:
        roles[n["role"]] = roles.get(n["role"], 0) + 1
    print("  chrome cluster: %d nodes from %s seed %s (%s)" % (CLUSTER["count"], CLUSTER["derivation"], CLUSTER["seed"], ", ".join(f"{k} x{v}" for k, v in sorted(roles.items()))))
    assert CLUSTER["count"] == kinds.get("node", 0), "plan and cluster export disagree"
    for n in CLUSTER["nodes"]:
        f, r, u = n["forward"], n["right"], n["up"]
        dot = lambda a, b: sum(x * y for x, y in zip(a, b))
        assert abs(dot(f, r)) < 1e-3 and abs(dot(f, u)) < 1e-3 and abs(dot(r, u)) < 1e-3, "cluster axes not orthogonal"
    print("  cinematic shots:", len(SPEC["cinematic"]["shots"]), "->", ", ".join(s["id"] for s in SPEC["cinematic"]["shots"]))
    assert len(SPEC["cinematic"]["shots"]) >= 7, "the attract loop needs all seven plates"
    print("PLAN OK")


# ---------------------------------------------------------------- Unreal

def build():
    import unreal  # noqa: only exists inside the editor

    eal = unreal.EditorAssetLibrary
    mel = unreal.MaterialEditingLibrary
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)

    level_path = PKG + "/L_SM_PromoLook"
    if not eal.does_asset_exist(level_path):
        les.new_level(level_path)
    les.load_level(level_path)

    def lin(h, mul=1.0):
        r, g, b = (srgb_to_linear(c) for c in hex_rgb(h))
        return unreal.LinearColor(r * mul, g * mul, b * mul, 1.0)

    def material(name, base, metal, rough, emissive=None, emissive_mul=0.0):
        path = f"{PKG}/{name}"
        if eal.does_asset_exist(path):
            return eal.load_asset(path)
        m = tools.create_asset(name, PKG, unreal.Material, unreal.MaterialFactoryNew())
        c = mel.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -400, 0)
        c.set_editor_property("constant", lin(base))
        mel.connect_material_property(c, "", unreal.MaterialProperty.MP_BASE_COLOR)
        for prop, val, y in ((unreal.MaterialProperty.MP_METALLIC, metal, 150), (unreal.MaterialProperty.MP_ROUGHNESS, rough, 250)):
            s = mel.create_material_expression(m, unreal.MaterialExpressionConstant, -400, y)
            s.set_editor_property("r", val)
            mel.connect_material_property(s, "", prop)
        if emissive:
            e = mel.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -400, 350)
            e.set_editor_property("constant", lin(emissive, emissive_mul))
            mel.connect_material_property(e, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
        mel.recompile_material(m)
        eal.save_asset(path)
        return m

    mats = {
        "concrete": material("M_SM_Concrete", "#16171c", 0.0, 0.85),
        "steel": material("M_SM_Steel", "#2a2d36", 0.9, 0.35),
        "chrome": material("M_SM_Chrome", "#c9ccd6", 1.0, 0.06),
        "wetfloor": material("M_SM_WetFloor", "#0b0c11", 0.6, 0.12),
    }
    for t in ("blade", "blade_core", "cold_edge", "cold_volume"):
        mats["emissive_" + t] = material("M_SM_Emissive_" + t, "#000000", 0.0, 1.0, token(t), 20.0)

    cube = eal.load_asset("/Engine/BasicShapes/Cube")
    tagged = []

    def spawn_box(name, centre, size, mat, roll=0.0):
        a = eas.spawn_actor_from_object(cube, unreal.Vector(*ue_loc(centre)), unreal.Rotator(roll, 0, 0))
        sx, sy, sz = size  # metres, three.js axes; cube is 100 cm
        a.set_actor_scale3d(unreal.Vector(sz, sx, sy))
        a.set_actor_label("SM_" + name)
        a.static_mesh_component.set_material(0, mats[mat])
        a.tags = ["SM_Look"]
        tagged.append(a)

    def look_rot(frm, to):
        f, t = unreal.Vector(*ue_loc(frm)), unreal.Vector(*ue_loc(to))
        return unreal.MathLibrary.find_look_at_rotation(f, t)

    # clear what an earlier run of this script made, nothing else
    for a in eas.get_all_level_actors():
        if "SM_Look" in [str(t) for t in a.tags]:
            eas.destroy_actor(a)

    for it in plan():
        kind = it[0]
        if kind == "box":
            spawn_box(it[1], it[2], it[3], it[4])
        elif kind == "ringseg":
            spawn_box(it[1], it[2], it[3], it[4], roll=it[5])
        elif kind == "node":
            # already in UE space: location in cm, scale per cube axis, rotation from axes
            _, name, loc, scl, mat, (fwd, rgt, up) = it
            rot = unreal.MathLibrary.make_rotation_from_axes(unreal.Vector(*fwd), unreal.Vector(*rgt), unreal.Vector(*up))
            a = eas.spawn_actor_from_object(cube, unreal.Vector(*loc), rot)
            a.set_actor_scale3d(unreal.Vector(*scl))
            a.set_actor_label("SM_" + name)
            a.static_mesh_component.set_material(0, mats[mat])
            a.tags = ["SM_Look"]
            tagged.append(a)
        elif kind in ("spot", "point"):
            _, name, pos, aim, tok, intensity, extra = it
            cls = unreal.SpotLight if kind == "spot" else unreal.PointLight
            a = eas.spawn_actor_from_class(cls, unreal.Vector(*ue_loc(pos)), look_rot(pos, aim) if aim else unreal.Rotator())
            comp = a.get_component_by_class(unreal.LocalLightComponent)
            comp.set_light_color(lin(token(tok)))
            comp.set_intensity(intensity * 40.0)  # browser candela-ish -> UE; tune on first run
            comp.set_editor_property("volumetric_scattering_intensity", 4.0)  # the visible shaft
            if kind == "spot":
                comp.set_editor_property("outer_cone_angle", math.degrees(extra))
                comp.set_editor_property("inner_cone_angle", math.degrees(extra) * 0.4)
            else:
                comp.set_editor_property("attenuation_radius", extra * UU)
            a.set_actor_label("SM_" + name)
            a.tags = ["SM_Look"]

    # atmosphere: volumetric fog is what turns every light above into a shaft
    fog = eas.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, 0))
    fc = fog.component
    fc.set_editor_property("fog_density", SPEC["atmosphere"]["fog"]["density_awake"])
    fc.set_editor_property("fog_inscattering_luminance", lin(token("void")))
    fc.set_editor_property("enable_volumetric_fog", True)
    fc.set_editor_property("volumetric_fog_scattering_distribution", 0.6)
    fc.set_editor_property("volumetric_fog_albedo", unreal.Color(200, 205, 255, 255))
    fog.set_actor_label("SM_Fog"); fog.tags = ["SM_Look"]

    # the grade, mapped from look-spec.grade
    g = SPEC["grade"]
    ppv = eas.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 0))
    ppv.set_editor_property("unbound", True)
    s = ppv.settings
    s.set_editor_property("override_auto_exposure_method", True)
    s.set_editor_property("auto_exposure_method", unreal.AutoExposureMethod.AEM_MANUAL)
    s.set_editor_property("override_auto_exposure_bias", True)
    s.set_editor_property("auto_exposure_bias", math.log2(g["exposure"]) + 10.0)  # tune on first run
    s.set_editor_property("override_bloom_intensity", True)
    s.set_editor_property("bloom_intensity", g["bloom"]["intensity"])
    s.set_editor_property("override_bloom_threshold", True)
    s.set_editor_property("bloom_threshold", g["bloom"]["threshold"])
    s.set_editor_property("override_vignette_intensity", True)
    s.set_editor_property("vignette_intensity", g["vignette"]["darkness"])
    s.set_editor_property("override_film_grain_intensity", True)
    s.set_editor_property("film_grain_intensity", g["grain"] * 4)
    sh = hex_rgb(token("cold_volume"))
    s.set_editor_property("override_color_gain_shadows", True)
    s.set_editor_property("color_gain_shadows", unreal.Vector4(*(1 + (c - 0.5) * g["shadow_tint_strength"] for c in sh), 1.0))
    hi = hex_rgb(token("blade"))
    s.set_editor_property("override_color_gain_highlights", True)
    s.set_editor_property("color_gain_highlights", unreal.Vector4(*(1 + (c - 0.5) * g["highlight_tint_strength"] for c in hi), 1.0))
    s.set_editor_property("override_color_saturation", True)
    s.set_editor_property("color_saturation", unreal.Vector4(g["saturation"], g["saturation"], g["saturation"], 1.0))
    s.set_editor_property("override_color_contrast", True)
    s.set_editor_property("color_contrast", unreal.Vector4(g["contrast"], g["contrast"], g["contrast"], 1.0))
    ppv.set_actor_label("SM_Grade"); ppv.tags = ["SM_Look"]

    # attract loop: one camera cut per shot
    seq_path = PKG + "/LS_SM_Attract"
    seq = eal.load_asset(seq_path) if eal.does_asset_exist(seq_path) else tools.create_asset(
        "LS_SM_Attract", PKG, unreal.LevelSequence, unreal.LevelSequenceFactoryNew())
    fps = 24
    seq.set_display_rate(unreal.FrameRate(fps, 1))
    total = sum(s_["d"] for s_ in SPEC["cinematic"]["shots"])
    seq.set_playback_end(int(total * fps))
    cuts = seq.add_track(unreal.MovieSceneCameraCutTrack)
    t = 0.0
    for shot in SPEC["cinematic"]["shots"]:
        cam = eas.spawn_actor_from_class(unreal.CineCameraActor, unreal.Vector(*ue_loc(shot["from"])), look_rot(shot["from"], shot["look_from"]))
        cam.set_actor_label("SM_Cam_" + shot["id"]); cam.tags = ["SM_Look"]
        cam.get_cine_camera_component().set_editor_property("field_of_view", SPEC["camera"]["fov"])
        binding = seq.add_possessable(cam)
        tr = binding.add_track(unreal.MovieScene3DTransformTrack)
        sec = tr.add_section(); sec.set_range(int(t * fps), int((t + shot["d"]) * fps))
        ch = sec.get_all_channels()
        for frame, p, l in ((int(t * fps), shot["from"], shot["look_from"]), (int((t + shot["d"]) * fps) - 1, shot["to"], shot["look_to"])):
            loc, rot = ue_loc(p), look_rot(p, l)
            for i, v in enumerate((loc[0], loc[1], loc[2], rot.roll, rot.pitch, rot.yaw)):
                ch[i].add_key(unreal.FrameNumber(frame), v)
        cs = cuts.add_section(); cs.set_range(int(t * fps), int((t + shot["d"]) * fps))
        cs.set_camera_binding_id(seq.get_binding_id(binding))
        t += shot["d"]
    eal.save_asset(seq_path)
    les.save_current_level()
    unreal.log("Smoke & Mirrors look level built: %d placements, %d shots" % (len(plan()), len(SPEC["cinematic"]["shots"])))


if __name__ == "__main__":
    if "--plan" in sys.argv:
        print_plan()
    else:
        try:
            import unreal  # noqa: F401
        except ImportError:
            print("Not inside Unreal; printing the plan instead.")
            print_plan()
        else:
            build()
