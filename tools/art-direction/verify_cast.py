"""Run under Blender against the editable Mai scene exported by build_ember_glb.py."""
import bpy
from math import isfinite

objects = bpy.data.objects
scene = bpy.context.scene
rig = objects["CharRig"]
clips = {t.name for t in rig.animation_data.nla_tracks}
assert {"IdleHold", "FanCards", "PlayCard", "DrawCard", "StealCard", "StealReact",
        "PeekCards", "BlastReact"} <= clips
assert {"Head", "Chest", "FanSocket_L", "CardSocket_R"} <= set(rig.data.bones.keys())
assert len([o for o in objects if o.name.startswith("TurnBlade")]) == 8
assert len([o for o in objects if o.name.startswith("Style4_")]) >= 13
for obj in objects:
    if not obj.name.startswith("Style"):
        continue
    if not obj.name.startswith("Style4_"):
        assert obj.hide_render and obj.hide_viewport, obj.name
        continue
    assert not obj.hide_render and not obj.hide_viewport, obj.name
    assert any(m.type == "ARMATURE" and m.object == rig for m in obj.modifiers), obj.name
    bone = "Chest" if obj.name in ("Style4_Chain", "Style4_Pendant") else "Head"
    group = obj.vertex_groups[bone]
    assert all(abs(group.weight(v.index)-1)<1e-5 for v in obj.data.vertices), obj.name
for f in range(1,74):
    scene.frame_set(f)
    assert objects["AshMask"].hide_render == (f<17)
    assert objects["CharHead"].hide_render == (f>=17)
    for bone in ("Head","Chest","Hand.L","Hand.R"):
        assert all(isfinite(x) for row in rig.pose.bones[bone].matrix for x in row)
print("MAI_OK | 73 frames | rigid bindings | clean/ash | 8 arrow blades")
