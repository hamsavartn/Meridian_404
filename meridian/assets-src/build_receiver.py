import os
import math
import bpy
import bmesh
from mathutils import Vector

# Reset default scene cleanly
bpy.ops.wm.read_factory_settings(use_empty=True)

scene = bpy.context.scene
root_collection = scene.collection


def make_collection(name):
    col = bpy.data.collections.new(name)
    root_collection.children.link(col)
    return col


def make_material(name, base_color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if alpha < 1.0:
            bsdf.inputs["Alpha"].default_value = alpha
            mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else mat.blend_method
        if emission is not None:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


# Official FILE 04-A Haunted solid-state PBR palette
MAT_STEEL_CRINKLE = make_material("SteelBlackoutCrinkle", (0.045, 0.018, 0.025), metallic=0.55, roughness=0.68)
MAT_BRUSHED_PANEL = make_material("AnodizedFaceplate", (0.095, 0.038, 0.052), metallic=0.72, roughness=0.38)
MAT_BRUSHED_ALUM = make_material("BrushedAluminiumTrim", (0.48, 0.42, 0.39), metallic=0.88, roughness=0.28)
MAT_BRASS_SHIELD = make_material("BrassShieldTin", (0.52, 0.38, 0.24), metallic=0.86, roughness=0.26)
MAT_COPPER_COIL = make_material("CopperInductorWinding", (0.76, 0.35, 0.16), metallic=0.92, roughness=0.22)
MAT_PCB_SUBSTRATE = make_material("FR4SolderMaskGreen", (0.032, 0.145, 0.075), metallic=0.12, roughness=0.45)
MAT_PCB_GOLD = make_material("PCBGoldTrace", (0.82, 0.65, 0.28), metallic=0.92, roughness=0.22)
MAT_CERAMIC_COMP = make_material("CeramicDiskCap", (0.68, 0.48, 0.28), metallic=0.05, roughness=0.42)
MAT_RUBBER_KNOB = make_material("AgedRubberControl", (0.04, 0.028, 0.032), metallic=0.05, roughness=0.76)
MAT_SPEAKER_CLOTH = make_material("SpeakerWovenGrille", (0.055, 0.025, 0.03), metallic=0.0, roughness=0.92)
MAT_DIAL_GLASS = make_material("DialGlassPlate", (0.88, 0.80, 0.71), metallic=0.05, roughness=0.14, alpha=0.34)
MAT_DIAL_BACKPLANE = make_material("DialBackplateScale", (0.14, 0.06, 0.08), metallic=0.1, roughness=0.45, emission=(0.94, 0.90, 0.84), emission_strength=0.35)
MAT_S_METER_FACE = make_material("SMeterCard", (0.88, 0.83, 0.74), metallic=0.0, roughness=0.55, emission=(0.95, 0.90, 0.84), emission_strength=0.25)
MAT_RED_RECORD_INK = make_material("RecordingInkLED", (1.0, 0.25, 0.28), metallic=0.1, roughness=0.2, emission=(1.0, 0.36, 0.38), emission_strength=1.5)
MAT_PHOSPHOR_GREEN = make_material("TuningPhosphorGlow", (0.45, 1.0, 0.38), metallic=0.1, roughness=0.2, emission=(0.61, 1.0, 0.48), emission_strength=1.4)
MAT_BONE_LETTER = make_material("BoneStationLettering", (0.94, 0.90, 0.84), metallic=0.15, roughness=0.38)
MAT_FERRITE_DARK = make_material("FerriteCoreDark", (0.06, 0.05, 0.055), metallic=0.28, roughness=0.58)
MAT_CHROME_FASTENER = make_material("FastenerChrome", (0.65, 0.62, 0.59), metallic=0.95, roughness=0.2)


def add_box(col, name, loc, size, mat, bevel_width=0.012):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel_width > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_width, segments=1, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_cylinder(col, name, loc, radius, depth, mat, rot=(0, 0, 0), segs=24, bevel_w=0.004):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=depth)
    if bevel_w > 0:
        caps = [e for e in bm.edges if len(e.link_faces) == 2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        if caps:
            bmesh.ops.bevel(bm, geom=caps, offset=bevel_w, segments=1, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_torus_coil(col, name, loc, major_r, minor_r, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major_r, minor_radius=minor_r, major_segments=28, minor_segments=12, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)
    return obj


def add_cable(col, name, pts, radius, mat):
    curve_data = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(pts) - 1)
    for idx, p in enumerate(pts):
        spline.points[idx].co = (*p, 1.0)
    spline.use_endpoint_u = True
    obj = bpy.data.objects.new(name, curve_data)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


# Parent subassembly empties matching 10 Anatomy Exploded Stages cleanly
subassembly_names = [
    "asm_01_outer_housing",
    "asm_02_faceplate_dial",
    "asm_03_tuning_mechanism",
    "asm_04_antenna_preselector",
    "asm_05_rf_frontend",
    "asm_06_mixer_lo",
    "asm_07_if_filters",
    "asm_08_detector_bfo_agc",
    "asm_09_audio_speaker",
    "asm_10_power_supply_harness",
]

asms = {}
for sname in subassembly_names:
    col = make_collection(sname)
    empty = bpy.data.objects.new(sname, None)
    empty.empty_display_type = "PLAIN_AXES"
    col.objects.link(empty)
    asms[sname] = (col, empty)


def bind(col_name, obj):
    _, parent = asms[col_name]
    obj.parent = parent
    return obj


# ------------------------------------------------------------
# Coordinate Convention in Blender (Z-up, export applies glTF +Y up):
# X = width [-2.8 .. +2.8], Y = depth [-1.45 rear .. +1.45 front], Z = height [-1.05 .. +1.05]
# Wait: Blender glTF exporter defaults to Y-up conversion so:
# Blender (X, Y, Z) -> Three.js (X, Z, -Y)!! Wait: verify sign!
# Standard glTF +Y up conversion rotates -90deg about X: (x, y, z) -> (x, z, -y).
# So Blender +Z becomes Three.js +Y (up), Blender -Y becomes Three.js +Z (front facing camera)!!
# Let's build Front panel at Blender Y = -1.35 (which is Three.js +Z forward!),
# Rear panel at Blender Y = +1.35 (Three.js -Z rear!),
# Top panel at Blender Z = +1.0 (Three.js +Y up!).
# ------------------------------------------------------------

# 1. ASM_01 — OUTER CABINET, TOP LOUVERS, HEATSINKS, FEET, HANDLES
c1 = "asm_01_outer_housing"
# Bottom chassis tray
bind(c1, add_box(asms[c1][0], "CabinetBasePlate", (0, 0.0, -0.96), (5.6, 2.55, 0.09), MAT_STEEL_CRINKLE, 0.012))
# Top removable ventilated lid cover
bind(c1, add_box(asms[c1][0], "CabinetTopCover", (0, 0.02, 0.96), (5.6, 2.58, 0.09), MAT_STEEL_CRINKLE, 0.015))
# Top louver fins (cut visual grooves)
for lx in [-1.6, -1.1, -0.6, -0.1, 0.4, 0.9, 1.4]:
    bind(c1, add_box(asms[c1][0], f"TopLouver_{lx:.1f}", (lx, 0.25, 1.01), (0.34, 0.95, 0.022), MAT_BRUSHED_PANEL, 0.004))
# Side cheeks
bind(c1, add_box(asms[c1][0], "CabinetSideLeft", (-2.76, 0.02, 0.0), (0.09, 2.58, 1.88), MAT_STEEL_CRINKLE, 0.01))
bind(c1, add_box(asms[c1][0], "CabinetSideRight", (2.76, 0.02, 0.0), (0.09, 2.58, 1.88), MAT_STEEL_CRINKLE, 0.01))
# Side rack handles (front-left and front-right)
for sx in [-2.68, 2.68]:
    bind(c1, add_box(asms[c1][0], f"RackHandleStemTop_{sx}", (sx, -1.46, 0.62), (0.08, 0.28, 0.09), MAT_BRUSHED_ALUM, 0.01))
    bind(c1, add_box(asms[c1][0], f"RackHandleStemBot_{sx}", (sx, -1.46, -0.62), (0.08, 0.28, 0.09), MAT_BRUSHED_ALUM, 0.01))
    bind(c1, add_box(asms[c1][0], f"RackHandleGrip_{sx}", (sx, -1.58, 0.0), (0.09, 0.09, 1.32), MAT_RUBBER_KNOB, 0.015))
# 4 Rubberized machined cabinet feet
for fx, fy in [(-2.35, -0.95), (2.35, -0.95), (-2.35, 0.98), (2.35, 0.98)]:
    bind(c1, add_cylinder(asms[c1][0], f"Foot_{fx}_{fy}", (fx, fy, -1.07), 0.16, 0.14, MAT_RUBBER_KNOB))
# Rear backplate + extruded heatsink fins
bind(c1, add_box(asms[c1][0], "RearPanelPlate", (0, 1.28, 0.0), (5.52, 0.06, 1.84), MAT_BRUSHED_PANEL, 0.008))
for hx in [1.55, 1.72, 1.89, 2.06, 2.23, 2.40]:
    bind(c1, add_box(asms[c1][0], f"RearHeatsinkFin_{hx:.2f}", (hx, 1.41, 0.05), (0.045, 0.24, 1.28), MAT_BRUSHED_ALUM, 0.005))

# 2. ASM_02 — FRONT FACEPLATE, ILLUMINATED GLASS DIAL, SCALE POINTER, S-METER, KNOBS & SPEAKERS GRILLE
c2 = "asm_02_faceplate_dial"
bind(c2, add_box(asms[c2][0], "FrontFaceplate", (0, -1.27, 0.0), (5.54, 0.11, 1.86), MAT_BRUSHED_PANEL, 0.015))
# Chamfered outer bezel frame strip
bind(c2, add_box(asms[c2][0], "FaceplateRimTop", (0, -1.32, 0.91), (5.58, 0.06, 0.06), MAT_BRUSHED_ALUM, 0.008))
bind(c2, add_box(asms[c2][0], "FaceplateRimBot", (0, -1.32, -0.91), (5.58, 0.06, 0.06), MAT_BRUSHED_ALUM, 0.008))

# Central large analog backlit tuning window (hollow bezel frame behind backlit scale, glass cover in front)
bind(c2, add_box(asms[c2][0], "DialBezelFrameTop", (-0.1, -1.34, 0.79), (2.78, 0.05, 0.06), MAT_BRASS_SHIELD, 0.008))
bind(c2, add_box(asms[c2][0], "DialBezelFrameBot", (-0.1, -1.34, -0.11), (2.78, 0.05, 0.06), MAT_BRASS_SHIELD, 0.008))
bind(c2, add_box(asms[c2][0], "DialBezelFrameLeft", (-1.46, -1.34, 0.34), (0.06, 0.05, 0.90), MAT_BRASS_SHIELD, 0.008))
bind(c2, add_box(asms[c2][0], "DialBezelFrameRight", (1.26, -1.34, 0.34), (0.06, 0.05, 0.90), MAT_BRASS_SHIELD, 0.008))
bind(c2, add_box(asms[c2][0], "DialBackplaneScale", (-0.1, -1.332, 0.34), (2.60, 0.015, 0.78), MAT_DIAL_BACKPLANE, 0.0))
# Etched glass tick bars on scale (clearly ahead of backplane)
for idx in range(25):
    tx = -1.30 + (idx / 24.0) * 2.40
    th = 0.22 if idx % 4 == 0 else 0.11
    bind(c2, add_box(asms[c2][0], f"DialScaleTick_{idx}", (tx, -1.346, 0.30), (0.015, 0.012, th), MAT_BONE_LETTER, 0.0))
# Worn frequency notch marker at mid-band
bind(c2, add_box(asms[c2][0], "WornNotchMarker", (-0.08, -1.350, 0.56), (0.045, 0.014, 0.12), MAT_RED_RECORD_INK, 0.0))
# Protective outer clear dial glass
bind(c2, add_box(asms[c2][0], "DialGlassCover", (-0.1, -1.375, 0.34), (2.64, 0.012, 0.82), MAT_DIAL_GLASS, 0.0))
# Moving mechanical scale pointer (animated node: dyn_scale_pointer)
bind(c2, add_box(asms[c2][0], "dyn_scale_pointer", (-0.1, -1.358, 0.34), (0.032, 0.018, 0.70), MAT_RED_RECORD_INK, 0.003))

# Left S-Meter Module (hollow backing + legible face + bottom-pivoted needle)
bind(c2, add_box(asms[c2][0], "SMeterBezel", (-2.02, -1.335, 0.42), (0.86, 0.04, 0.64), MAT_RUBBER_KNOB, 0.01))
bind(c2, add_box(asms[c2][0], "SMeterFace", (-2.02, -1.360, 0.42), (0.76, 0.014, 0.54), MAT_S_METER_FACE, 0.0))
# Animated S-Meter bottom-pivoted needle
s_pivot = bpy.data.objects.new("dyn_s_meter_needle", None)
s_pivot.location = (-2.02, -1.374, 0.22)
asms[c2][0].objects.link(s_pivot)
bind(c2, s_pivot)
s_blade = add_box(asms[c2][0], "SMeterNeedleBlade", (-2.02, -1.374, 0.39), (0.018, 0.012, 0.34), MAT_RED_RECORD_INK, 0.0)
s_blade.location = (0, 0, 0.17)
s_blade.parent = s_pivot

# Jewelled Recording Indicator Lamp & Phosphor Lock Indicator
bind(c2, add_cylinder(asms[c2][0], "LedRecordCollar", (-2.26, -1.34, -0.10), 0.085, 0.06, MAT_BRUSHED_ALUM, (math.pi / 2, 0, 0)))
bind(c2, add_cylinder(asms[c2][0], "dyn_record_led", (-2.26, -1.385, -0.10), 0.062, 0.045, MAT_RED_RECORD_INK, (math.pi / 2, 0, 0)))
bind(c2, add_cylinder(asms[c2][0], "LedLockCollar", (-1.78, -1.34, -0.10), 0.085, 0.06, MAT_BRUSHED_ALUM, (math.pi / 2, 0, 0)))
bind(c2, add_cylinder(asms[c2][0], "dyn_lock_led", (-1.78, -1.385, -0.10), 0.062, 0.045, MAT_PHOSPHOR_GREEN, (math.pi / 2, 0, 0)))

# Right Perforated Speaker Grille on Faceplate + Headphone Jack
bind(c2, add_box(asms[c2][0], "FrontSpeakerGrille", (1.98, -1.335, 0.36), (0.98, 0.035, 0.88), MAT_SPEAKER_CLOTH, 0.008))
for gx in [-0.32, -0.16, 0.0, 0.16, 0.32]:
    bind(c2, add_box(asms[c2][0], f"SpeakerSlats_{gx:.2f}", (1.98 + gx, -1.362, 0.36), (0.025, 0.015, 0.80), MAT_BRUSHED_ALUM, 0.0))
bind(c2, add_cylinder(asms[c2][0], "PhonesJackRing", (-2.28, -1.35, -0.58), 0.075, 0.05, MAT_CHROME_FASTENER, (math.pi / 2, 0, 0)))

# Mechanical Knobs (Main Tuning Flywheel + RF Gain + AF Gain + Band + Mode + Fine BFO)
bind(c2, add_cylinder(asms[c2][0], "dyn_main_flywheel", (1.98, -1.42, -0.44), 0.34, 0.22, MAT_RUBBER_KNOB, (math.pi / 2, 0, 0), segs=36, bevel_w=0.012))
bind(c2, add_cylinder(asms[c2][0], "FlywheelTrimRing", (1.98, -1.535, -0.44), 0.25, 0.02, MAT_BRUSHED_ALUM, (math.pi / 2, 0, 0), segs=32))
bind(c2, add_cylinder(asms[c2][0], "dyn_fine_vernier_knob", (1.16, -1.40, -0.48), 0.17, 0.18, MAT_BRUSHED_ALUM, (math.pi / 2, 0, 0)))
for idx, kx in enumerate([-1.32, -0.78, -0.24, 0.32]):
    bind(c2, add_cylinder(asms[c2][0], f"ControlKnob_{idx}", (kx, -1.39, -0.52), 0.14, 0.16, MAT_RUBBER_KNOB, (math.pi / 2, 0, 0)))
    bind(c2, add_box(asms[c2][0], f"KnobPointer_{idx}", (kx, -1.475, -0.46), (0.024, 0.02, 0.11), MAT_BONE_LETTER, 0.0))
# Front toggle switches (Power, AGC, NB)
for sx in [-1.72, -1.52]:
    bind(c2, add_cylinder(asms[c2][0], f"ToggleBase_{sx}", (sx, -1.34, -0.55), 0.045, 0.04, MAT_CHROME_FASTENER, (math.pi / 2, 0, 0)))
    bind(c2, add_cylinder(asms[c2][0], f"ToggleBat_{sx}", (sx, -1.41, -0.51), 0.018, 0.14, MAT_CHROME_FASTENER, (1.1, 0, 0)))
# Corner machined bezel screws
for sx, sz in [(-2.62, 0.80), (2.62, 0.80), (-2.62, -0.80), (2.62, -0.80)]:
    bind(c2, add_cylinder(asms[c2][0], f"FaceScrew_{sx}_{sz}", (sx, -1.345, sz), 0.045, 0.03, MAT_CHROME_FASTENER, (math.pi / 2, 0, 0)))

# 3. ASM_03 — TUNING CAPACITOR, REDUCTION GEARING & DIAL CORD DRIVE
c3 = "asm_03_tuning_mechanism"
bind(c3, add_box(asms[c3][0], "TuningCapFrame", (0.28, -0.68, -0.18), (0.76, 0.66, 0.08), MAT_BRASS_SHIELD, 0.008))
# Fixed stator vanes
for i in range(8):
    vx = -0.02 + i * 0.075
    bind(c3, add_box(asms[c3][0], f"CapStatorPlate_{i}", (vx, -0.78, 0.04), (0.016, 0.28, 0.34), MAT_BRUSHED_ALUM, 0.002))
# Rotating variable capacitor shaft + interleaved rotor vanes (animated node: dyn_var_cap_rotor)
rotor_hub = bpy.data.objects.new("dyn_var_cap_rotor", None)
rotor_hub.location = (0.28, -0.56, 0.04)
asms[c3][0].objects.link(rotor_hub)
bind(c3, rotor_hub)
shaft = add_cylinder(asms[c3][0], "RotorShaft", (0.0, 0.0, 0.0), 0.032, 0.72, MAT_CHROME_FASTENER, (0, math.pi / 2, 0))
shaft.parent = rotor_hub
for i in range(8):
    vx = -0.30 + i * 0.075 + 0.035
    vane = add_cylinder(asms[c3][0], f"RotorBlade_{i}", (vx, 0.0, 0.0), 0.16, 0.014, MAT_BRASS_SHIELD, (0, math.pi / 2, 0), segs=18)
    vane.parent = rotor_hub
# Planetary brass reduction gears
bind(c3, add_cylinder(asms[c3][0], "ReductionGearBig", (0.28, -1.04, 0.04), 0.22, 0.05, MAT_BRASS_SHIELD, (math.pi / 2, 0, 0), segs=28))
bind(c3, add_cylinder(asms[c3][0], "ReductionGearPinion", (1.98, -1.04, -0.44), 0.12, 0.05, MAT_CHROME_FASTENER, (math.pi / 2, 0, 0), segs=20))

# 4. ASM_04 — ANTENNA INPUT PORT, ESD & PRESELECTOR BOARD
c4 = "asm_04_antenna_preselector"
bind(c4, add_cylinder(asms[c4][0], "SO239CoaxPort", (-2.18, 1.38, 0.44), 0.11, 0.22, MAT_CHROME_FASTENER, (math.pi / 2, 0, 0)))
bind(c4, add_cylinder(asms[c4][0], "BNCMonitorPort", (-1.84, 1.37, 0.44), 0.065, 0.18, MAT_CHROME_FASTENER, (math.pi / 2, 0, 0)))
bind(c4, add_cylinder(asms[c4][0], "GroundThumbscrew", (-2.44, 1.36, 0.44), 0.06, 0.14, MAT_BRASS_SHIELD, (math.pi / 2, 0, 0)))
bind(c4, add_box(asms[c4][0], "PreselectorPCB", (-1.88, 0.72, 0.34), (0.98, 0.92, 0.05), MAT_PCB_SUBSTRATE, 0.005))
bind(c4, add_torus_coil(asms[c4][0], "BalunToroidCoil", (-2.05, 0.92, 0.48), 0.13, 0.045, MAT_COPPER_COIL, (0.3, 0.2, 0.0)))
for px in [-1.62, -1.85]:
    bind(c4, add_box(asms[c4][0], f"PreselectorHelicalCan_{px:.2f}", (px, 0.52, 0.48), (0.18, 0.18, 0.24), MAT_BRUSHED_ALUM, 0.006))

# 5. ASM_05 — SOLID-STATE RF FRONT-END AMPLIFIER SHIELD & JFET BOARD
c5 = "asm_05_rf_frontend"
bind(c5, add_box(asms[c5][0], "RFShieldBoxBase", (-1.28, -0.18, -0.20), (1.18, 1.05, 0.06), MAT_PCB_SUBSTRATE, 0.005))
bind(c5, add_box(asms[c5][0], "RFBrassShieldWall", (-1.28, -0.18, -0.02), (1.14, 1.01, 0.32), MAT_BRASS_SHIELD, 0.008))
for tx in [-1.58, -1.32, -1.04]:
    bind(c5, add_cylinder(asms[c5][0], f"JFETTransistorCan_{tx:.2f}", (tx, -0.35, 0.18), 0.055, 0.12, MAT_CHROME_FASTENER))
    bind(c5, add_cylinder(asms[c5][0], f"CeramicBypass_{tx:.2f}", (tx, 0.05, 0.16), 0.05, 0.025, MAT_CERAMIC_COMP, (math.pi / 2, 0, 0)))
bind(c5, add_box(asms[c5][0], "RFLNAHeatStrip", (-1.28, -0.18, 0.20), (0.88, 0.06, 0.02), MAT_PCB_GOLD, 0.0))

# 6. ASM_06 — LOCAL OSCILLATOR PLL SYNTHESIZER & DIODE-RING MIXER
c6 = "asm_06_mixer_lo"
bind(c6, add_box(asms[c6][0], "MixerLOPCB", (-0.08, 0.22, -0.24), (1.08, 0.92, 0.05), MAT_PCB_SUBSTRATE, 0.005))
bind(c6, add_box(asms[c6][0], "PLLVCOShieldCan", (-0.34, 0.28, -0.04), (0.44, 0.44, 0.34), MAT_BRUSHED_ALUM, 0.008))
bind(c6, add_cylinder(asms[c6][0], "QuartzCrystalHC49", (-0.32, -0.08, -0.06), 0.06, 0.20, MAT_CHROME_FASTENER))
bind(c6, add_torus_coil(asms[c6][0], "DiodeRingMixerToroid", (0.22, 0.28, -0.10), 0.12, 0.042, MAT_COPPER_COIL, (0.4, 0, 0.2)))
bind(c6, add_torus_coil(asms[c6][0], "MixerBalunCore2", (0.22, -0.02, -0.12), 0.10, 0.036, MAT_FERRITE_DARK, (0.0, 0.5, 0.0)))

# 7. ASM_07 — 10.7 MHz / 455 kHz IF CRYSTAL FILTER BANK & TRANSFORMER STRIP
c7 = "asm_07_if_filters"
bind(c7, add_box(asms[c7][0], "IFStripPCB", (1.02, -0.08, -0.24), (0.96, 1.05, 0.05), MAT_PCB_SUBSTRATE, 0.005))
for idx, fy in enumerate([-0.38, -0.16, 0.06, 0.28]):
    bind(c7, add_box(asms[c7][0], f"IFCrystalsFilterCan_{idx}", (0.82, fy, -0.04), (0.22, 0.16, 0.34), MAT_BRUSHED_ALUM, 0.006))
    bind(c7, add_box(asms[c7][0], f"IFTunedCan455kHz_{idx}", (1.22, fy, -0.06), (0.18, 0.18, 0.26), MAT_BRASS_SHIELD, 0.004))
    bind(c7, add_cylinder(asms[c7][0], f"IFFerriteSlug_{idx}", (1.22, fy, 0.09), 0.038, 0.03, MAT_FERRITE_DARK))

# 8. ASM_08 — PRODUCT DETECTOR, BFO & AGC BOARD
c8 = "asm_08_detector_bfo_agc"
bind(c8, add_box(asms[c8][0], "DetectorBFOPCB", (0.98, 0.72, -0.24), (0.98, 0.62, 0.05), MAT_PCB_SUBSTRATE, 0.005))
bind(c8, add_box(asms[c8][0], "BFOCanCoil", (0.76, 0.72, -0.04), (0.24, 0.24, 0.30), MAT_BRASS_SHIELD, 0.005))
for cx in [1.08, 1.24, 1.38]:
    bind(c8, add_cylinder(asms[c8][0], f"AGCElectrolyticCap_{cx:.2f}", (cx, 0.72, -0.06), 0.065, 0.24, MAT_STEEL_CRINKLE))
    bind(c8, add_cylinder(asms[c8][0], f"AGCElectrolyticCapTop_{cx:.2f}", (cx, 0.72, 0.065), 0.055, 0.015, MAT_BRUSHED_ALUM))

# 9. ASM_09 — CLASS-AB SOLID-STATE AUDIO AMPLIFIER & INTERNAL SPEAKER ASSEMBLY
c9 = "asm_09_audio_speaker"
bind(c9, add_box(asms[c9][0], "AudioAmpPCB", (1.98, 0.64, -0.22), (0.84, 0.88, 0.05), MAT_PCB_SUBSTRATE, 0.005))
bind(c9, add_box(asms[c9][0], "AudioOutputHeatsink", (2.14, 0.94, 0.02), (0.58, 0.14, 0.38), MAT_BRUSHED_ALUM, 0.004))
# Internal round permanent-magnet loudspeaker behind front grille
bind(c9, add_cylinder(asms[c9][0], "SpeakerBasketCone", (1.98, -0.96, 0.36), 0.42, 0.18, MAT_SPEAKER_CLOTH, (math.pi / 2, 0, 0), segs=28))
bind(c9, add_cylinder(asms[c9][0], "SpeakerFerriteMagnet", (1.98, -0.78, 0.36), 0.22, 0.16, MAT_FERRITE_DARK, (math.pi / 2, 0, 0), segs=24))
bind(c9, add_cylinder(asms[c9][0], "SpeakerDustCap", (1.98, -1.05, 0.36), 0.11, 0.04, MAT_RUBBER_KNOB, (math.pi / 2, 0, 0), segs=20))

# 10. ASM_10 — LINEAR MAINS TRANSFORMER, RECTIFIER & SHIELDED INTERCONNECT HARNESS
c10 = "asm_10_power_supply_harness"
bind(c10, add_box(asms[c10][0], "PSUPowerPCB", (-1.92, -0.18, -0.68), (0.98, 1.32, 0.05), MAT_PCB_SUBSTRATE, 0.005))
bind(c10, add_box(asms[c10][0], "PowerTransformerCore", (-2.02, 0.22, -0.34), (0.64, 0.64, 0.62), MAT_STEEL_CRINKLE, 0.014))
bind(c10, add_box(asms[c10][0], "TransformerCopperBobbin", (-2.02, 0.22, -0.34), (0.48, 0.72, 0.42), MAT_COPPER_COIL, 0.01))
bind(c10, add_cylinder(asms[c10][0], "MainFilterCap1", (-1.66, -0.45, -0.42), 0.13, 0.44, MAT_BRUSHED_ALUM))
bind(c10, add_cylinder(asms[c10][0], "MainFilterCap2", (-1.98, -0.45, -0.42), 0.13, 0.44, MAT_BRUSHED_ALUM))
# Coaxial & bus cables linking subassemblies
bind(c10, add_cable(asms[c10][0], "CoaxRFJumpCable", [(-1.88, 0.42, 0.36), (-1.55, 0.22, 0.30), (-1.28, 0.05, 0.10)], 0.025, MAT_BRUSHED_ALUM))
bind(c10, add_cable(asms[c10][0], "MainPowerBusHarness", [(-1.62, -0.25, -0.64), (-0.4, -0.32, -0.68), (1.05, -0.20, -0.64), (1.85, 0.25, -0.58)], 0.030, MAT_RED_RECORD_INK))

# Save clean .blend source file AND export optimized glTF/GLB
blend_path = os.path.abspath("meridian/assets-src/meridian-receiver-07a.blend")
glb_path = os.path.abspath("meridian/public/models/meridian-receiver-07a.glb")

bpy.ops.wm.save_as_mainfile(filepath=blend_path)
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format="GLB",
    use_selection=False,
    export_materials="EXPORT",
    export_apply=True,
)
print("BLENDER_BUILD_OK:", blend_path, glb_path, "SIZE_KB:", round(os.path.getsize(glb_path) / 1024.0, 1))
