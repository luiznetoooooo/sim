extends Node3D
# Teste pequeno: um jogador, a bola, o chute e um goleiro. Gol na linha z = 0, ataque para -Z.
const G := 9.81
const R := 0.11
const GW := 3.66
const GH := 2.44
const V := [0.0, 1.35, 3.4, 4.8, 7.4]
const STRIDE := [1.0, 1.608, 2.6, 3.17, 4.4]
const LEAD := [0.34, 0.4, 0.45, 0.49, 0.6]

var pl: Node3D; var pt: AnimationTree
var gk: Node3D; var gt: AnimationTree
var ball: MeshInstance3D; var cam: Camera3D; var sun: DirectionalLight3D
var gsk: Skeleton3D; var hl := 0; var hr := 0; var net_mat: ShaderMaterial; var crowd_mat: ShaderMaterial; var ring: MeshInstance3D; var aim_m: MeshInstance3D
var ui: Control
var font: FontVariation
# jogador
var pos := Vector3(0, 0, 24); var vel := Vector3.ZERO; var yaw := PI; var phase := 0.0; var bd := 0.4
var has_ball := true; var kick := -1.0; var kick_pow := 0.0; var kick_aim := Vector3.ZERO; var charge := -1.0
# bola
var bp := Vector3(0, R, 23.5); var bv := Vector3.ZERO; var spin := Vector3.ZERO; var held := false
# goleiro
var kp := Vector3(0, 0, 0.8); var kv := Vector3.ZERO; var kyaw := 0.0; var kphase := 0.0
var dive := {}; var react := 0.0; var kstun := 0.0
# controle
var stick := Vector2.ZERO; var stick_id := -1; var stick_c := Vector2.ZERO; var sprint := false; var shoot_id := -1; var run_id := -1
var state := "jogo"; var st_t := 0.0; var goals := 0; var saves := 0; var shots := 0; var msg := ""; var party := 0.0
var cam_p := Vector3(0, 3, 31); var cam_l := Vector3(0, 1, 10); var light_mode := false; var fps := 60.0
var tally := {}; var rounds := 0
var auto := ""   # roteiro de teste

func _ready() -> void:
	font = FontVariation.new(); font.base_font = load("res://fonte.woff2"); var ts := TextServerManager.get_primary_interface(); font.variation_opentype = {ts.name_to_tag("wght"): 780, ts.name_to_tag("wdth"): 105}
	_world(); _stadium(); _goal()
	pl = _actor("res://jogador.glb"); pt = _tree(pl, false)
	gk = _actor("res://goleiro.glb"); gt = _tree(gk, true); gsk = gk.find_children("*", "Skeleton3D", true, false)[0]; hl = gsk.find_bone("handL"); hr = gsk.find_bone("handR")
	ball = MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = R; sm.height = R * 2; sm.radial_segments = 32; sm.rings = 16; ball.mesh = sm
	var bm := StandardMaterial3D.new(); bm.albedo_texture = _ball_tex(); bm.roughness = 0.45; ball.material_override = bm; add_child(ball)
	ring = _flat_ring(0.62, 0.055, Color(1, 0.83, 0.12)); add_child(ring)
	aim_m = _flat_ring(0.24, 0.04, Color(1, 0.83, 0.12)); add_child(aim_m); aim_m.visible = false
	cam = Camera3D.new(); cam.fov = 42; cam.far = 400; add_child(cam); cam.make_current()
	var layer := CanvasLayer.new(); add_child(layer); ui = Control.new(); ui.set_anchors_preset(Control.PRESET_FULL_RECT); ui.mouse_filter = Control.MOUSE_FILTER_IGNORE; layer.add_child(ui); ui.draw.connect(_draw_ui)
	if OS.has_feature("web"):
		var a = JavaScriptBridge.eval("window.TESTE||''", true); auto = str(a) if a != null else ""
	for a in OS.get_cmdline_user_args(): auto = a
	_quality(false); _reset()

func _actor(path: String) -> Node3D:
	var n: Node3D = load(path).instantiate(); add_child(n)
	for m in n.find_children("*", "MeshInstance3D", true, false): m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; m.extra_cull_margin = 2.0
	return n

func _tree(n: Node3D, keeper: bool) -> AnimationTree:
	var ap: AnimationPlayer = n.find_children("*", "AnimationPlayer", true, false)[0]
	for a in ap.get_animation_list():
		if a in ["idle", "walk", "jog", "jog2", "sprint", "side", "side_m", "back", "cele1", "cele2", "cele3", "ready"]: ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	var bt := AnimationNodeBlendTree.new()
	var bs := AnimationNodeBlendSpace1D.new(); bs.min_space = 0; bs.max_space = 7.4; bs.sync = true
	var names := ["idle", "walk", "jog", "jog2", "sprint"]
	for i in 5: bs.add_blend_point(_an("ready" if keeper and i == 0 else names[i]), V[i])
	bt.add_node("loco", bs); bt.add_node("ts", AnimationNodeTimeScale.new()); bt.connect_node("ts", 0, "loco")
	if keeper:
		var sd := AnimationNodeBlendSpace1D.new(); sd.min_space = -1; sd.max_space = 1; sd.sync = true
		sd.add_blend_point(_an("side_m"), -1); sd.add_blend_point(_an("ready"), 0); sd.add_blend_point(_an("side"), 1)
		bt.add_node("lado", sd); bt.add_node("ts2", AnimationNodeTimeScale.new()); bt.connect_node("ts2", 0, "lado")
		bt.add_node("mix", AnimationNodeBlend2.new()); bt.connect_node("mix", 0, "ts"); bt.connect_node("mix", 1, "ts2")
		bt.add_node("clip", _an("gk_mid")); bt.add_node("seek", AnimationNodeTimeSeek.new()); bt.connect_node("seek", 0, "clip")
		bt.add_node("d", AnimationNodeBlend2.new()); bt.connect_node("d", 0, "mix"); bt.connect_node("d", 1, "seek"); bt.connect_node("output", 0, "d")
	else:
		bt.add_node("clip", _an("shoot")); bt.add_node("seek", AnimationNodeTimeSeek.new()); bt.connect_node("seek", 0, "clip")
		bt.add_node("d", AnimationNodeBlend2.new()); bt.connect_node("d", 0, "ts"); bt.connect_node("d", 1, "seek"); bt.connect_node("output", 0, "d")
	var t := AnimationTree.new(); t.tree_root = bt; t.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	n.add_child(t); t.anim_player = t.get_path_to(ap); t.active = true
	return t

func _an(s: String) -> AnimationNodeAnimation:
	var a := AnimationNodeAnimation.new(); a.animation = s; return a

func _gait(tab: Array, v: float) -> float:
	var i := 0
	while i < 3 and v > V[i + 1]: i += 1
	return lerpf(tab[i], tab[i + 1], clampf((v - V[i]) / (V[i + 1] - V[i]), 0, 1))

# ---------------------------------------------------------------- laço
func _reset() -> void:
	state = "jogo"; st_t = 0; msg = ""; pos = Vector3(randf_range(-9, 9), 0, randf_range(23, 29)); vel = Vector3.ZERO; has_ball = true; held = false; kick = -1; charge = -1
	yaw = atan2(-pos.x, -pos.z); bp = pos + Vector3(sin(yaw), 0, cos(yaw)) * 0.5; bp.y = R; bv = Vector3.ZERO; spin = Vector3.ZERO; bd = 0.4
	kp = Vector3(0, 0, 0.8); kv = Vector3.ZERO; dive = {}; react = 0; kstun = 0; cam_p = pos + Vector3(0, 3, 7); cam_l = Vector3(0, 1, 4)

func _process(dt: float) -> void:
	fps = lerpf(fps, 1.0 / maxf(dt, 0.001), 0.06); dt = minf(dt, 0.05)
	if auto != "": _robot(dt)
	var n := int(ceil(dt / 0.009)); var h := dt / n
	st_t += dt
	for i in n: _player(h); _keeper(h); _ball(h)
	if state != "jogo" and st_t > (5.2 if state == "gol" else 2.4):
		if auto != "" and not OS.has_feature("web"):
			tally[msg] = tally.get(msg, 0) + 1; rounds += 1
			if rounds >= 60: print(auto, " ", tally); get_tree().quit()
		_reset()
	elif auto != "" and state == "jogo" and st_t > 14: tally["parado"] = tally.get("parado", 0) + 1; rounds += 1; _reset()
	party = move_toward(party, 1.0 if state == "gol" else 0.06, dt * (2.5 if state == "gol" else 0.5)); crowd_mat.set_shader_parameter("festa", party)
	net_mat.set_shader_parameter("amt", move_toward(net_mat.get_shader_parameter("amt"), 0.0, dt * 0.9))
	_animate(dt); _camera(dt); ui.queue_redraw()

func _wish() -> Vector3:
	return Vector3(stick.x, 0, stick.y)

func _player(h: float) -> void:
	var w := _wish(); var l := w.length(); var free := state == "jogo" or state == "perdeu"
	if state == "gol": # corre para a bandeirinha comemorando
		w = Vector3(signf(pos.x + 0.01), 0, 0.12).normalized(); l = 0.62 if st_t < 2.0 else 0.0
	elif not free: l = 0
	var top := (7.6 if sprint else 4.6) * (0.9 if has_ball else 1.0)
	var tv := Vector3.ZERO if l < 0.12 else w.normalized() * top * minf(1, 0.35 + l * 0.65)
	if kick >= 0: tv *= 0.45
	var dv := tv - vel; var acc := 13.0 if tv.dot(vel) < 0 or tv.length() < vel.length() else 8.5
	vel += dv.limit_length(acc * h); pos += vel * h
	pos.x = clampf(pos.x, -37, 37); pos.z = clampf(pos.z, -3.5, 50)
	# corpo contra corpo: ninguém atravessa o goleiro
	var s := pos - kp; s.y = 0; var d := s.length()
	if d < 0.62 and d > 0.001: var push := s / d * (0.62 - d); pos += push * 0.75; kp -= push * 0.25; vel -= s / d * minf(0, vel.dot(s / d))
	var face := yaw
	if kick >= 0: face = atan2(kick_aim.x - pos.x, kick_aim.z - pos.z)
	elif vel.length() > 0.4: face = atan2(vel.x, vel.z)
	yaw = lerp_angle(yaw, face, 1 - exp(-h * (16 if kick >= 0 else 11)))
	var v := vel.length(); phase = fposmod(phase + maxf(v / _gait(STRIDE, v), 0.3) * h, 1)
	if kick >= 0:
		var b := kick; kick += h
		if b < 0.42 and kick >= 0.42 and has_ball: _shoot()
		if kick > 0.86: kick = -1
	if state != "jogo": return
	if has_ball: _dribble(h)
	elif not held and bp.y < 0.7:
		var q := bp - pos; q.y = 0
		if q.length() < 0.75 and bv.length() < 13 and kick < 0: has_ball = true; bd = q.length()

func _dribble(h: float) -> void:
	var f := Vector3(sin(yaw), 0, cos(yaw)); var r := Vector3(-f.z, 0, f.x); var v := vel.length()
	var psi := fposmod(phase + 0.5, 1); var lead := 0.34 if v < 0.6 else _gait(LEAD, v) + (0.2 if sprint else 0.09) * sin(PI * pow(psi, 0.8))
	if kick >= 0: lead = 0.52
	bd += (lead - bd) * (1 - exp(-h * 20)); var t := pos + f * bd + r * 0.12; t.y = R
	var e := t - bp; e.y = 0
	if e.length() > 1.6: has_ball = false; return
	var w := 17.0; var a := (vel - Vector3(bv.x, 0, bv.z)) * 2 * w + e * w * w; bv += a.limit_length(110) * h; bv.y = 0; bp.y = R

func _start_shot() -> void:
	if not has_ball or kick >= 0: return
	kick = 0; kick_pow = clampf(charge, 0.12, 1); kick_aim = _aim(kick_pow)

# mira: analógico para a esquerda, canto esquerdo; solto, segue o corpo
func _aim(p: float) -> Vector3:
	var x := 0.0
	if absf(stick.x) > 0.18: x = signf(stick.x) * lerpf(1.2, 3.25, clampf((absf(stick.x) - 0.18) / 0.6, 0, 1))
	else: var f := Vector3(sin(yaw), 0, cos(yaw)); x = clampf(pos.x + f.x / maxf(0.2, -f.z) * pos.z, -2.6, 2.6) if f.z < -0.2 else 0.0
	return Vector3(x, 0.25 + pow(p, 1.5) * 2.35, 0)

func _shoot() -> void:
	has_ball = false; shots += 1
	var err := 0.16 + kick_pow * 0.42; var t := kick_aim + Vector3(randfn(0, err), randfn(0, err * 0.7), 0); t.y = maxf(t.y, R)
	var d := t - bp; var sp := 15.0 + kick_pow * 15.0; var flat := Vector2(d.x, d.z).length(); var tm := flat / sp * 1.05
	var curve := clampf(-stick.x, -1, 1) * 2.0
	bv = Vector3(d.x / tm, (t.y - bp.y + 0.5 * G * tm * tm) / tm, d.z / tm); bv.x += curve * tm * 0.5; spin = Vector3(0, -curve, 0); react = 0.15 + randf() * 0.08
	if bp.distance_to(kp) < 8.0 and randf() < 0.55: react = 0.02 # de perto ele se antecipa e fecha o canto; dive = {}

func _ball(h: float) -> void:
	if held: # presa entre as duas mãos do esqueleto
		var a: Vector3 = gk.global_transform * gsk.get_bone_global_pose(hl).origin; var b: Vector3 = gk.global_transform * gsk.get_bone_global_pose(hr).origin
		var mid := (a + b) * 0.5 + Vector3(sin(kyaw), 0, cos(kyaw)) * 0.09; mid.y = maxf(mid.y, R); bp = bp.lerp(mid, 1 - exp(-h * 26)); bv = Vector3.ZERO; return
	if not has_ball:
		bv.y -= G * h; bv -= bv * bv.length() * 0.0045 * h; bv.x += spin.y * h * -1.0
		if bp.y <= R + 0.005 and absf(bv.y) < 0.6: bv.y = 0; bp.y = R; var s := Vector2(bv.x, bv.z); s = s.move_toward(Vector2.ZERO, 1.6 * h); bv.x = s.x; bv.z = s.y
	var old := bp; bp += bv * h
	if bp.y < R: bp.y = R; if bv.y < 0: bv.y *= -0.58; bv.x *= 0.86; bv.z *= 0.86
	ball.rotate(Vector3(bv.z, 0, -bv.x).normalized() if Vector2(bv.x, bv.z).length() > 0.05 else Vector3.UP, Vector2(bv.x, bv.z).length() / R * h)
	_posts(); _touch_keeper()
	if bp.z < -R:
		var inside := absf(bp.x) < GW and bp.y < GH
		if state == "jogo":
			if old.z >= -R and inside: state = "gol"; msg = "GOL!"; st_t = 0; goals += 1; has_ball = false
			elif old.z >= -R: state = "fora"; msg = "Para fora"; st_t = 0; has_ball = false
		if inside or state == "gol": # rede
			if bp.z < -1.9 + bp.y * 0.35: net_mat.set_shader_parameter("hit", bp); net_mat.set_shader_parameter("amt", clampf(bv.length() / 28, 0.05, 1)); bp.z = -1.9 + bp.y * 0.35; bv *= -0.08; bv.y = minf(bv.y, 0)
			if absf(bp.x) > GW - R and state == "gol": bp.x = signf(bp.x) * (GW - R); bv.x *= -0.1
			if bp.y > GH - 0.15: bv.y = minf(bv.y, 0) * 0.5
	if state == "jogo" and not has_ball and not held and kick < 0 and (absf(bp.x) > 35 or bp.z > 50): state = "fora"; msg = "Para fora"; st_t = 0

func _posts() -> void:
	for x in [-GW - 0.06, GW + 0.06]:
		var q := Vector3(bp.x - x, 0, bp.z); if q.length() < R + 0.06 and bp.y < GH: _bounce(q.normalized(), q.normalized() * (R + 0.06) + Vector3(x, bp.y, 0))
	if absf(bp.x) < GW + 0.1: var q := Vector3(0, bp.y - GH - 0.06, bp.z); if q.length() < R + 0.06: _bounce(q.normalized(), q.normalized() * (R + 0.06) + Vector3(bp.x, GH + 0.06, 0))

func _bounce(n: Vector3, p: Vector3) -> void:
	bp = p; var d := bv.dot(n); if d < 0: bv -= n * d * 1.65; has_ball = false; if state == "jogo" and absf(d) > 5: msg = "Na trave!"

# ---------------------------------------------------------------- goleiro
func _keeper(h: float) -> void:
	kphase += h
	if not dive.is_empty():
		dive.t += h
		if dive.t < dive.at + 0.25: kp += dive.v * h
		if dive.t > dive.dur: dive = {}; kstun = 0.06
		return
	kv = kv.move_toward(Vector3.ZERO, 14 * h)
	if state != "jogo" or held: _face(bp if not held else Vector3(kp.x, 0, 20), h); return
	if kstun > 0: kstun -= h; return
	var flying := not has_ball and bv.z < -4 and bp.z > kp.z
	if flying:
		react -= h; _face(bp, h)
		if react <= 0:
			var t := (kp.z + 0.3 - bp.z) / bv.z; if t < 0.02: return
			t = maxf(t, 0.12)
			var x := bp.x + bv.x * t; var y := bp.y + bv.y * t - 0.5 * G * t * t
			if y < R: y = R + 0.15
			var go := absf(x) < GW + 0.9 and y < GH + 0.5
			if go:
				if absf(x - kp.x) > 0.3 and t > 0.55: kv.x = move_toward(kv.x, signf(x - kp.x) * 4.0, 16 * h); kp.x += kv.x * h
				elif t < 0.55: _dive(Vector3(x, clampf(y, 0.12, 2.5), kp.z), t)
		return
	# um contra um: fica sempre entre a bola e o gol, acompanha o drible e disputa a bola no pé
	var bl := Vector3(bp.x, 0, bp.z); var hv := Vector3(bv.x, 0, bv.z); var gap := bl - kp; gap.y = 0; var near := gap.length()
	var ah := bl + hv * 0.26; ah.z = maxf(ah.z, 0.0); var gp := Vector3(clampf(ah.x * 0.4, -2.3, 2.3), 0, 0); var di := ah - gp; var dd := maxf(di.length(), 0.01)
	var beaten := bp.z < kp.z + 0.15 and dd < 14 # já passou por ele: corre para a linha do gol
	var danger := dd < 17 and bp.z > -0.3 and bp.y < 1.2
	var rel := hv - kv; var cross := absf(rel.dot(Vector3(gap.z, 0, -gap.x).normalized())) if near > 0.01 else 0.0
	var loose := not has_ball or (bl - pos).length() > 0.62
	if danger and (near < 1.1 or (near < 1.75 and kick < 0 and (loose or beaten or cross > 3.0))):
		var er := 0.14 + clampf(cross - 2.0, 0, 5) * 0.1
		var hitp := bl + hv * 0.2 + Vector3(randfn(0, er), 0, randfn(0, er)); hitp.y = 0.18; _dive(hitp, 0.27, true); return # decide e não corrige mais: corte atrasado engana
	var out := clampf((22.0 - dd) / 8.0, 0, 1); var keep := lerpf(1.6, dd * 0.55, clampf((dd - 4.5) / 5.0, 0, 1)) if dd > 3 else 0.9
	if has_ball and vel.length() < 1.2 and near < 4.5: keep = 0.6 # parou na frente dele: ele vai buscar
	var tgt := gp + di / dd * maxf(dd - keep, 0.55); tgt.z = maxf(tgt.z, 0.45); tgt.x = clampf(tgt.x, -8.5, 8.5)
	if not beaten and dd > 5: tgt = tgt.lerp(gp + di / dd * 1.4, 1 - out)
	var wv := ((tgt - kp) * 6.0).limit_length(lerpf(3.4, 6.3, out)); kv += (wv - kv).limit_length(24 * h); kp += kv * h; _face(bp, h)

func _face(p: Vector3, h: float) -> void:
	kyaw = lerp_angle(kyaw, atan2(p.x - kp.x, p.z - kp.z), 1 - exp(-h * 10))

func _dive(t: Vector3, at: float, smother := false) -> void:
	at = clampf(at, 0.12, 0.55); var ax := Vector3(cos(kyaw), 0, -sin(kyaw)); var d := t - kp; d.y = 0; var s := d.dot(ax); var e := absf(s); var c := ""; var reach := 0.0
	if smother: c = "gk_low" if e > 0.35 else "gk_clow"; reach = minf(e, 1.0)
	elif e < 0.35: c = "gk_clow" if t.y < 0.7 else ("gk_cmid" if t.y < 1.7 else "gk_chigh"); reach = e
	elif e < 0.8: c = "gk_side"; reach = 0.55
	else: c = "gk_low" if t.y < 0.65 else ("gk_mid" if t.y < 1.45 else "gk_high"); reach = 1.25 * clampf(at / 0.36, 0.35, 1)
	if s < 0 and c in ["gk_low", "gk_mid", "gk_high", "gk_side"]: c += "_m"
	var mv := ax * signf(s) * maxf(0, e - reach); if smother: mv = d - ax * s * minf(1, reach / maxf(e, 0.01))
	(gt.tree_root as AnimationNodeBlendTree).get_node("clip").animation = c
	dive = {t = 0.0, at = at, y = t.y, e = signf(s) * reach, v = (mv / at).limit_length(4.9 if not smother else 6.0), dur = at + (0.62 if smother else (1.15 if e > 0.5 else 0.7)), hit = false, sm = smother}

func _touch_keeper() -> void:
	if held or state != "jogo": return
	var c := kp + Vector3(0, 0.95, 0); var hit := false; var n := Vector3.ZERO
	if not dive.is_empty() and not dive.hit and dive.t > dive.at - 0.1 and dive.t < dive.at + (0.34 if dive.sm else 0.13):
		var sdv := Vector3(cos(kyaw), 0, -sin(kyaw)) * float(dive.e); var fw := Vector3(sin(kyaw), 0, cos(kyaw)) * 0.2
		var a := kp + fw + Vector3(0, minf(0.9, float(dive.y) + 0.1), 0); var hand := kp + fw + sdv + Vector3(0, float(dive.y), 0) # corpo inteiro, do tronco às mãos
		var cl := Geometry3D.get_closest_point_to_segment(bp, a, hand); var rad := 0.36 if dive.sm else 0.42
		if cl.distance_to(bp) < rad: hit = true; n = (bp - cl + Vector3(0, 0.12, 0.35)).normalized()
	var fl := Vector3(bp.x - c.x, 0, bp.z - c.z)
	if not hit and fl.length() < 0.42 and bp.y < 1.85 and dive.is_empty(): hit = true; n = fl.normalized()
	if not hit: return
	var sp := bv.length(); if not dive.is_empty(): dive.hit = true
	var was := has_ball; has_ball = false
	if sp < 17 or (sp < 23 and absf(float(dive.get("e", 0))) < 0.5): held = true; saves += 1; msg = "Roubou no pé!" if was else "Defendeu!"; state = "perdeu"; st_t = 0
	else: bv = bv.bounce(n) * 0.35 + n * 3.5; bv.y = absf(bv.y) * 0.6 + 1.5; bv.z = maxf(bv.z, 1.5); saves += 1; msg = "Espalmou!"; react = 0.3

# ---------------------------------------------------------------- desenho
func _animate(dt: float) -> void:
	pl.position = pos; pl.rotation.y = yaw; gk.position = kp; gk.rotation.y = kyaw; ball.position = bp
	var v := vel.length(); pt.set("parameters/loco/blend_position", v); pt.set("parameters/ts/scale", maxf(v / _gait(STRIDE, v), 0.3))
	var w: float = pt.get("parameters/d/blend_amount"); var tg := 0.0; var cn: AnimationNodeAnimation = (pt.tree_root as AnimationNodeBlendTree).get_node("clip")
	if kick >= 0:
		if cn.animation != "shoot": cn.animation = "shoot"
		tg = 1.0 if kick < 0.72 else 0.0; pt.set("parameters/seek/seek_request", clampf(kick * 0.555 / 0.42, 0, 1))
	elif state == "gol" and st_t > 0.5:
		var c: String = ["cele1", "cele2", "cele3"][goals % 3]; if cn.animation != c: cn.animation = c
		tg = 1.0 if st_t > 2.0 else 0.0; pt.set("parameters/seek/seek_request", fposmod(st_t * 0.8, 1))
	pt.set("parameters/d/blend_amount", move_toward(w, tg, dt * (9 if tg > w else 5))); pt.advance(dt)
	# goleiro
	var f := Vector3(sin(kyaw), 0, cos(kyaw)); var ax := Vector3(cos(kyaw), 0, -sin(kyaw)); var lat := kv.dot(ax); var fr := absf(kv.dot(f)); var kvl := kv.length()
	gt.set("parameters/loco/blend_position", fr); gt.set("parameters/ts/scale", maxf(fr / _gait(STRIDE, fr), 0.3)); gt.set("parameters/lado/blend_position", clampf(lat / 1.6, -1, 1)); gt.set("parameters/ts2/scale", maxf(absf(lat) / 1.6, 0.4)); gt.set("parameters/mix/blend_amount", clampf(absf(lat) / maxf(kvl, 0.3), 0, 1))
	var dw: float = gt.get("parameters/d/blend_amount"); var dg := 0.0
	if not dive.is_empty():
		var t: float = dive.t; var at: float = dive.at; dg = 1.0 if t < dive.dur - 0.12 else 0.0
		gt.set("parameters/seek/seek_request", 0.4 * pow(t / at, 0.85) if t < at else (0.4 + 0.2 * (t - at) / 0.24 if t < at + 0.24 else minf(0.6 + 0.4 * (t - at - 0.24) / maxf(0.1, float(dive.dur) - at - 0.24), 1)))
	elif held: # em pé, abraçando a bola
		var gc: AnimationNodeAnimation = (gt.tree_root as AnimationNodeBlendTree).get_node("clip"); if gc.animation != "gk_cmid": gc.animation = "gk_cmid"
		dg = 1.0; gt.set("parameters/seek/seek_request", 0.62)
	gt.set("parameters/d/blend_amount", move_toward(dw, dg, dt * (14 if dg > dw else 6))); gt.advance(dt)
	ring.position = pos + Vector3(0, 0.02, 0); ring.visible = state == "jogo"
	aim_m.visible = charge >= 0 and has_ball
	if aim_m.visible: aim_m.position = _aim(clampf(charge, 0.12, 1)) + Vector3(0, 0, 0.05); aim_m.rotation.x = PI / 2
	if charge >= 0: charge = minf(charge + dt * 1.25, 1)

func _camera(dt: float) -> void:
	var a := get_viewport().get_visible_rect().size; cam.keep_aspect = Camera3D.KEEP_WIDTH if a.x < a.y else Camera3D.KEEP_HEIGHT; cam.fov = 48.0 if a.x < a.y else 42.0
	var p: Vector3; var l: Vector3
	if state == "gol" and st_t > 0.9:
		var an := yaw + 0.5 - (st_t - 0.9) * 0.22; p = pos + Vector3(sin(an), 0, cos(an)) * lerpf(5.2, 3.4, clampf((st_t - 1) / 3, 0, 1)) + Vector3(0, 1.25, 0); l = pos + Vector3(0, 1.15, 0)
		if st_t - dt <= 0.9: cam_p = p; cam_l = l
	else:
		var foc := bp if has_ball else bp.lerp(pos, 0.45); var back := (Vector3(pos.x, 0, pos.z) - Vector3(0, 0, -6)).normalized()
		p = Vector3(foc.x, 0, foc.z) + back * 6.6 + Vector3(0, 2.7, 0); if not has_ball: p = Vector3(pos.x, 0, pos.z) + back * 6.6 + Vector3(0, 2.7, 0)
		l = Vector3(foc.x, 0.9, foc.z) - back * 4.5
	var k := 1 - exp(-dt * 6); cam_p = cam_p.lerp(p, k); cam_l = cam_l.lerp(l, 1 - exp(-dt * 8)); cam.look_at_from_position(cam_p, cam_l)
	sun.position = pos

# ---------------------------------------------------------------- controles
func _lay() -> Dictionary:
	var s := ui.size; var u := clampf(minf(s.x, s.y) / 730.0, 0.6, 1.4); if s.y > s.x: u = clampf(s.x / 560.0, 0.6, 1.4)
	return {u = u, s = s, st = Vector2(165 * u, s.y - 165 * u), sh = Vector2(s.x - 125 * u, s.y - 130 * u), ru = Vector2(s.x - 285 * u, s.y - 95 * u), q = Rect2(s.x - 215 * u, 18 * u, 195 * u, 48 * u), re = Rect2(s.x - 215 * u, 76 * u, 195 * u, 48 * u)}

func _input(e: InputEvent) -> void:
	var L := _lay()
	if e is InputEventScreenTouch:
		if e.pressed:
			if L.q.has_point(e.position): _quality(not light_mode)
			elif L.re.has_point(e.position): _reset()
			elif e.position.distance_to(L.sh) < 80 * L.u: shoot_id = e.index; charge = 0 if has_ball and kick < 0 else -1
			elif e.position.distance_to(L.ru) < 62 * L.u: run_id = e.index; sprint = true
			elif e.position.x < L.s.x * 0.5: stick_id = e.index; stick_c = e.position; stick = Vector2.ZERO
		else:
			if e.index == shoot_id: shoot_id = -1; if charge >= 0: _start_shot(); charge = -1
			if e.index == run_id: run_id = -1; sprint = false
			if e.index == stick_id: stick_id = -1; stick = Vector2.ZERO
	elif e is InputEventScreenDrag and e.index == stick_id: stick = ((e.position - stick_c) / (70 * L.u)).limit_length(1)
	elif e is InputEventKey and not e.echo:
		var k := e as InputEventKey
		if k.physical_keycode == KEY_K: if k.pressed: charge = 0 if has_ball and kick < 0 else -1
		if k.physical_keycode == KEY_K and not k.pressed and charge >= 0: _start_shot(); charge = -1
		if k.physical_keycode == KEY_SHIFT: sprint = k.pressed
		stick = Vector2(int(Input.is_physical_key_pressed(KEY_D)) - int(Input.is_physical_key_pressed(KEY_A)), int(Input.is_physical_key_pressed(KEY_S)) - int(Input.is_physical_key_pressed(KEY_W))).limit_length(1)

func _text(p: Vector2, t: String, sz: float, c: Color, center := false) -> void:
	var z := int(sz); var w := font.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, z).x; var q := p - Vector2(w / 2 if center else 0.0, 0)
	ui.draw_string(font, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, z, c)

func _draw_ui() -> void:
	var L := _lay(); var u: float = L.u; var dk := Color(0.02, 0.18, 0.1, 0.86); var ye := Color(1, 0.83, 0.12); var wh := Color(0.95, 0.97, 0.93)
	ui.draw_rect(Rect2(18 * u, 18 * u, 330 * u, 94 * u), dk); _text(Vector2(34, 60) * u, "Gols %d" % goals, 28 * u, ye); _text(Vector2(165, 60) * u, "Chutes %d" % shots, 24 * u, wh)
	_text(Vector2(34, 96) * u, "%d quadros por segundo" % int(round(fps)), 18 * u, wh)
	for b in [[L.q, "Gráfico: leve" if light_mode else "Gráfico: alto"], [L.re, "Recomeçar"]]: ui.draw_rect(b[0], dk); _text(b[0].get_center() + Vector2(0, 7 * u), b[1], 19 * u, wh, true)
	var c: Vector2 = stick_c if stick_id >= 0 else L.st; ui.draw_circle(c, 78 * u, Color(0, 0.1, 0.05, 0.35)); ui.draw_arc(c, 78 * u, 0, TAU, 64, Color(1, 1, 1, 0.45), 2 * u, true); ui.draw_circle(c + stick * 60 * u, 34 * u, Color(1, 1, 1, 0.6))
	ui.draw_circle(L.sh, 74 * u, ye if charge < 0 else Color(1, 0.93, 0.5)); _text(L.sh + Vector2(0, 9 * u), "Chute", 26 * u, Color(0.03, 0.2, 0.1), true)
	if charge >= 0: ui.draw_arc(L.sh, 84 * u, -PI / 2, -PI / 2 + TAU * charge, 64, wh, 9 * u, true)
	ui.draw_circle(L.ru, 54 * u, dk if not sprint else Color(0.1, 0.45, 0.25, 0.95)); ui.draw_arc(L.ru, 54 * u, 0, TAU, 64, Color(1, 1, 1, 0.4), 2 * u, true); _text(L.ru + Vector2(0, 7 * u), "Corrida", 19 * u, wh, true)
	if msg != "" and st_t < 2.6: _text(Vector2(L.s.x / 2, L.s.y * 0.27), msg, (86 if msg == "GOL!" else 52) * u, ye, true)

func _quality(light: bool) -> void:
	light_mode = light; var v := get_viewport(); v.msaa_3d = Viewport.MSAA_DISABLED if light else Viewport.MSAA_2X; v.scaling_3d_scale = 0.6 if light else 0.85; sun.shadow_enabled = not light

func _robot(_dt: float) -> void: # só no teste
	if state != "jogo": stick = Vector2.ZERO; charge = -1; return
	var g := Vector3(0, 0, -1) - pos; stick = Vector2(g.x, g.z).normalized(); sprint = true
	if auto == "finta" and pos.distance_to(kp) < 5.0: # corta para o lado do goleiro e entra
		var sd := 1.0 if (rounds % 2 == 0) else -1.0; stick = Vector2(sd * 0.95, -0.35) if pos.distance_to(kp) < 3.6 and pos.z > kp.z - 0.3 else stick
	var nk := pos.distance_to(kp); var sd2 := 1.0 if (rounds % 2 == 0) else -1.0
	if auto == "lento": sprint = false
	if auto == "lado": # abre longe e contorna
		sprint = true; var tx := Vector3(sd2 * 8.5, 0, 7) if pos.z > 8 else Vector3(sd2 * 2.6, 0, -1); var gg := tx - pos; stick = Vector2(gg.x, gg.z).normalized()
	if auto == "para": # freia na frente dele, espera e sai para o lado
		sprint = nk > 6; if nk < 4.2 and st_t < 6.5: stick = Vector2.ZERO
		elif nk < 4.5 and pos.z > kp.z + 0.1: stick = Vector2(sd2, -0.5).normalized()
	if auto == "zig": sprint = true; stick = Vector2(sin(st_t * 5.0) * 0.9, -0.6).normalized() if pos.z > 1.5 else stick
	if auto == "contorna" and nk < 6.0 and pos.z > kp.z - 0.2: sprint = true; var away := (pos - kp).normalized(); var tan := Vector3(away.z, 0, -away.x) * sd2; var mv := (tan * (1.0 if nk < 3.2 else 0.5) + Vector3(0, 0, -0.6)); stick = Vector2(mv.x, mv.z).normalized()
	if auto in ["dribla", "corta"]: # corta tarde e bate quando o goleiro cai
		sprint = nk > 5; if nk < (3.4 if auto == "dribla" else 2.7) and pos.z > kp.z: stick = Vector2(sd2, -0.25).normalized(); sprint = true
		if has_ball and kick < 0 and not dive.is_empty() and charge < 0: charge = 0
		if charge > 0.15 and has_ball and kick < 0: stick = Vector2(-sd2 * 0.25, -1).normalized(); _start_shot(); charge = -1
	if auto in ["chute", "perto", "fraco"] and has_ball and kick < 0:
		if charge < 0 and pos.z < (17 if auto != "perto" else 11): charge = 0
		elif charge > (0.5 if auto != "fraco" else 0.2): stick = Vector2(-0.9 if shots % 2 else 0.9, -0.4); _start_shot(); charge = -1

# ---------------------------------------------------------------- cenário
func _mat(c: Color, r := 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = r; return m

func _box(s: Vector3, p: Vector3, m: Material, shadow := false) -> MeshInstance3D:
	var i := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = s; i.mesh = b; i.position = p; i.material_override = m; i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(i); return i

func _world() -> void:
	sun = DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-46, 32, 0); sun.light_color = Color(1, 0.95, 0.86); sun.light_energy = 1.1; sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; sun.directional_shadow_max_distance = 42; sun.shadow_bias = 0.03; sun.shadow_normal_bias = 1.0; add_child(sun)
	var e := Environment.new(); var sk := ProceduralSkyMaterial.new(); sk.sky_top_color = Color(0.17, 0.38, 0.72); sk.sky_horizon_color = Color(0.70, 0.80, 0.90); sk.ground_horizon_color = Color(0.5, 0.56, 0.5); sk.ground_bottom_color = Color(0.2, 0.28, 0.16); sk.energy_multiplier = 1.0
	e.background_mode = Environment.BG_SKY; e.sky = Sky.new(); e.sky.sky_material = sk; e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; e.ambient_light_energy = 1.15; e.tonemap_mode = Environment.TONE_MAPPER_ACES; e.tonemap_exposure = 0.62; e.tonemap_white = 5.0
	e.glow_enabled = false
	var w := WorldEnvironment.new(); w.environment = e; add_child(w)
	var g := MeshInstance3D.new(); var p := PlaneMesh.new(); p.size = Vector2(160, 170); g.mesh = p; g.position = Vector3(0, 0, 45); var m := ShaderMaterial.new(); m.shader = load("res://grama.gdshader"); m.set_shader_parameter("tex", load("res://stadium_grass.webp")); g.material_override = m; g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(g)

func _goal() -> void:
	var m := _mat(Color(0.95, 0.95, 0.95), 0.35)
	for x in [-GW - 0.06, GW + 0.06]:
		var c := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 0.06; cy.bottom_radius = 0.06; cy.height = GH + 0.12; c.mesh = cy; c.position = Vector3(x, GH / 2 + 0.06, 0); c.material_override = m; add_child(c)
	var t := MeshInstance3D.new(); var ty := CylinderMesh.new(); ty.top_radius = 0.06; ty.bottom_radius = 0.06; ty.height = GW * 2 + 0.24; t.mesh = ty; t.rotation.z = PI / 2; t.position = Vector3(0, GH + 0.06, 0); t.material_override = m; add_child(t)
	net_mat = ShaderMaterial.new(); net_mat.shader = load("res://rede.gdshader"); net_mat.set_shader_parameter("amt", 0.0); net_mat.set_shader_parameter("hit", Vector3.ZERO)
	var top := -1.05
	_net(Vector3(-GW, 0, -2), Vector3(GW, 0, -2), Vector3(-GW, GH, top), Vector3(GW, GH, top), 48, 18)
	_net(Vector3(-GW, GH, top), Vector3(GW, GH, top), Vector3(-GW, GH, 0), Vector3(GW, GH, 0), 48, 7)
	for x in [-GW, GW]: _net(Vector3(x, 0, 0), Vector3(x, 0, -2), Vector3(x, GH, 0), Vector3(x, GH, top), 14, 18)

func _net(a: Vector3, b: Vector3, c: Vector3, d: Vector3, nx: int, ny: int) -> void:
	var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in ny + 1:
		for i in nx + 1: var x := float(i) / nx; var y := float(j) / ny; s.set_uv(Vector2(i, j)); s.set_normal(Vector3.BACK); s.add_vertex(a.lerp(b, x).lerp(c.lerp(d, x), y))
	for j in ny:
		for i in nx: var k := j * (nx + 1) + i; for q in [k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1]: s.add_index(q)
	var m := MeshInstance3D.new(); m.mesh = s.commit(); m.material_override = net_mat; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m)

func _stadium() -> void:
	var con := _mat(Color(0.40, 0.42, 0.44), 0.95); var seat := _mat(Color(0.05, 0.28, 0.16), 0.9); var rng := RandomNumberGenerator.new(); rng.seed = 5
	var pts: Array[Transform3D] = []; var cd: Array[Color] = []; var cc: Array[Color] = []; var shirts := [Color(0.05, 0.42, 0.2), Color(0.98, 0.82, 0.12), Color(0.95, 0.95, 0.95), Color(0.07, 0.5, 0.26), Color(0.1, 0.12, 0.13)]
	# três lances: atrás do gol, esquerda e direita
	for st in [[Vector3(0, 0, -11), 0.0, 96.0], [Vector3(-46, 0, 34), PI / 2, 92.0], [Vector3(46, 0, 34), -PI / 2, 92.0]]:
		var bs := Basis(Vector3.UP, st[1]); var o: Vector3 = st[0]; var ln: float = st[2]
		for r in 26:
			var y := 1.5 + r * 0.46 + (2.4 if r > 12 else 0.0); var z := -r * 0.82 - (1.6 if r > 12 else 0.0)
			var b := _box(Vector3(ln, 0.46 + (y if r in [0, 13] else 0.6), 0.84), Vector3.ZERO, con if r % 13 == 0 else seat); b.transform = Transform3D(bs, o + bs * Vector3(0, y - 0.46 - (y / 2 if r in [0, 13] else 0.3) + 0.23, z))
			var x := -ln / 2 + 0.5
			while x < ln / 2:
				x += 0.56
				if fposmod(x + 50, 16) < 1.3 or rng.randf() > 0.93: continue
				var h := rng.randf_range(0.95, 1.05); pts.append(Transform3D(bs.scaled(Vector3(1.02, 2.04, 1) * h), o + bs * Vector3(x + rng.randf_range(-0.08, 0.08), y + 0.92, z + 0.05)))
				cd.append(Color(rng.randf(), [2.0, 2.0, 3.0, 4.0, 0.0, 7.0][rng.randi() % 6], rng.randf(), 0)); cc.append(shirts[rng.randi() % 5] if rng.randf() < 0.8 else Color(rng.randf(), rng.randf(), rng.randf()))
		var roof := _box(Vector3(ln + 4, 0.5, 20), Vector3.ZERO, _mat(Color(0.86, 0.88, 0.9), 0.6)); roof.transform = Transform3D(bs * Basis(Vector3.RIGHT, -0.09), o + bs * Vector3(0, 20.5, -14))
		var wall := _box(Vector3(ln + 4, 22, 0.6), Vector3.ZERO, con); wall.transform = Transform3D(bs, o + bs * Vector3(0, 10, -24))
		var names := [["BANCO LUMIVO", Color(0.26, 0.10, 0.55)], ["ZUMBRA", Color(0.06, 0.06, 0.07)], ["FIBRALUX", Color(0.02, 0.35, 0.62)], ["CAFÉ BRAVILHO", Color(0.45, 0.16, 0.06)], ["VOAVIA", Color(0.05, 0.22, 0.6)], ["PNEUS RODAGÁS", Color(0.9, 0.62, 0.05)]]
		for i in int(ln / 8): var nm: Array = names[i % 6]; var bo := Vector3(-ln / 2 + 4 + i * 8, 0.48, 4.6); var bb := _box(Vector3(7.94, 0.95, 0.12), Vector3.ZERO, _mat(nm[1], 0.5)); bb.transform = Transform3D(bs, o + bs * bo); var lb := Label3D.new(); lb.text = nm[0]; lb.font = font; lb.font_size = 96; lb.outline_size = 0; lb.pixel_size = 0.0062; lb.shaded = false; add_child(lb); lb.transform = Transform3D(bs, o + bs * (bo + Vector3(0, 0, 0.08)))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; var q := QuadMesh.new(); q.size = Vector2.ONE; mm.mesh = q; mm.instance_count = pts.size()
	for i in pts.size(): mm.set_instance_transform(i, pts[i]); mm.set_instance_color(i, cc[i]); mm.set_instance_custom_data(i, cd[i])
	crowd_mat = ShaderMaterial.new(); crowd_mat.shader = load("res://torcida.gdshader"); crowd_mat.set_shader_parameter("tex", load("res://stadium_crowdColor.webp")); crowd_mat.set_shader_parameter("mask", load("res://stadium_crowdMask.webp"))
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = crowd_mat; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(mi)

func _flat_ring(r: float, w: float, c: Color) -> MeshInstance3D:
	var i := MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = r - w; t.outer_radius = r + w; t.rings = 48; t.ring_segments = 6; i.mesh = t; var m := _mat(c); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; i.material_override = m; i.scale = Vector3(1, 0.12, 1); i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return i

func _ball_tex() -> ImageTexture: # gomos escuros nos 12 vértices do icosaedro
	var W := 256; var im := Image.create(W, W / 2, true, Image.FORMAT_RGB8); var g := (1 + sqrt(5)) / 2; var vs: Array[Vector3] = []
	for a in [-1.0, 1.0]:
		for b in [-g, g]: vs.append(Vector3(0, a, b).normalized()); vs.append(Vector3(a, b, 0).normalized()); vs.append(Vector3(b, 0, a).normalized())
	for y in W / 2:
		for x in W:
			var th := PI * (y + 0.5) / (W / 2); var ph := TAU * (x + 0.5) / W; var d := Vector3(sin(th) * sin(ph), cos(th), sin(th) * cos(ph)); var m1 := -1.0; var m2 := -1.0
			for v in vs:
				var k := d.dot(v)
				if k > m1:
					m2 = m1; m1 = k
				elif k > m2: m2 = k
			var c := Color(0.94, 0.94, 0.93)
			if m1 > 0.93: c = Color(0.05, 0.06, 0.07)
			elif m1 - m2 < 0.018: c = Color(0.5, 0.5, 0.5)
			im.set_pixel(x, y, c)
	im.generate_mipmaps(); return ImageTexture.create_from_image(im)
