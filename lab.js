// ═════════════════════════ 전향력 실험실 — 회전 원판과 지구 ═════════════════════════
// 길이: 원판 반지름 0.5 m, 화면 1 m = S(10) 단위. 평면 좌표는 [x, z], 각은 위에서 보아 반시계가 +.
const S = 10, RM = 0.5, RD = RM * S, D2R = Math.PI / 180, TAU = 2 * Math.PI;
const P = { dir: 1, T: 6, v: 0.6, path: "c2e", psi: 90, beta: 25, src: "hand", slow: 0.5 };
const omega = () => (P.dir * TAU) / P.T;
const rot2 = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const v3 = (x, y, z) => new V(x, y, z);
const deg = (r) => (r * 180) / Math.PI;
const fx = (x, n = 2) => x.toFixed(n);
const INKS = ["#1f4fd8", "#d8342a", "#12995a", "#8a3fd1", "#e0851a", "#0f8f9c", "#c2327f", "#5a6b12"];
let capHtml = "";
function setCap(h) { capHtml = h; $("cap").innerHTML = h; }
const st1 = (n, d) => [{ t0: 0, n, d }];

// 출발 위치와 속도(관성계, m·m/s). th = 지금 원판이 돈 각, Om = 각속도
function launchState(th, Om, o = {}) {
  const path = o.path ?? P.path, src = o.src ?? P.src, sp = o.v ?? P.v;
  const ps = (o.psi ?? P.psi) * D2R + (src === "disc" ? th : 0);
  let r0, aim;
  if (path === "c2e") { r0 = [0, 0]; aim = ps; }
  else { r0 = [0.96 * RM * Math.cos(ps), 0.96 * RM * Math.sin(ps)]; aim = ps + Math.PI + (path === "free" ? (o.beta ?? P.beta) * D2R : 0); }
  const d = [Math.cos(aim), Math.sin(aim)], v = [d[0] * sp, d[1] * sp];
  if (src === "disc") { v[0] += -Om * r0[1]; v[1] += Om * r0[0]; }   // 원판 위 발사대는 원판의 속도(Ω×r)를 함께 갖는다
  return { r0, v, d, aim };
}
function exitTime(r0, v) { const a = v[0] * v[0] + v[1] * v[1], b = 2 * (r0[0] * v[0] + r0[1] * v[1]), c = r0[0] * r0[0] + r0[1] * r0[1] - RM * RM; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); }
const sgnAng = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);   // a 에서 b 까지(반시계 +)

// ───────── 재료·텍스처(탭을 바꿔도 다시 쓴다) ─────────
const TEX = {};
function paperTex() {
  if (TEX.paper) return TEX.paper;
  const n = 1024, dt = new B.DynamicTexture("paper", { width: n, height: n }, scene, true), g = dt.getContext(), c = n / 2;
  g.fillStyle = "#f3efe4"; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,105,80,${0.02 + 0.03 * Math.random()})`; g.fillRect(Math.random() * n, Math.random() * n, 2, 2); }
  g.strokeStyle = "rgba(70,90,120,.35)"; g.lineWidth = 1.5;
  for (let k = 1; k <= 5; k++) { g.beginPath(); g.arc(c, c, (c * k) / 5 - 2, 0, TAU); g.stroke(); }
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; g.beginPath(); g.moveTo(c, c); g.lineTo(c + (c - 4) * Math.cos(a), c + (c - 4) * Math.sin(a)); g.stroke(); }
  g.strokeStyle = "#c0392b"; g.lineWidth = 5; g.beginPath(); g.moveTo(c + c * 0.82, c); g.lineTo(c + c - 6, c); g.stroke();
  g.fillStyle = "#c0392b"; g.beginPath(); g.moveTo(c + c * 0.8, c); g.lineTo(c + c * 0.88, c - 16); g.lineTo(c + c * 0.88, c + 16); g.fill();
  g.fillStyle = "#333"; g.beginPath(); g.arc(c, c, 6, 0, TAU); g.fill();
  dt.update(); return (TEX.paper = dt);
}
function floorTex() {
  if (TEX.floor) return TEX.floor;
  const n = 512, dt = new B.DynamicTexture("floor", { width: n, height: n }, scene, true), g = dt.getContext();
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#4d5d73" : "#7388a3"; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = "rgba(20,30,45,.5)"; g.strokeRect(i * 64, j * 64, 64, 64); }
  dt.update(); return (TEX.floor = dt);
}
function texMat(name, tex, e = 0.25, sp = 0.1) {
  if (mats[name]) return mats[name];
  const m = new B.StandardMaterial(name, scene); m.diffuseTexture = tex; m.emissiveColor = new C3(e, e, e); m.specularColor = new C3(sp, sp, sp); m.backFaceCulling = false;
  return (mats[name] = m);
}
function paperMat() { if (mats.paperM) return mats.paperM; const m = new B.StandardMaterial("paperM", scene); m.disableLighting = true; m.emissiveColor = C3.Black(); m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); m.emissiveTexture = paperTex(); m.emissiveTexture.level = 0.93; m.backFaceCulling = false; return (mats.paperM = m); }
function inkMat() { if (mats.ink) return mats.ink; const m = new B.StandardMaterial("ink", scene); m.diffuseColor = C3.White(); m.emissiveColor = new C3(0.25, 0.25, 0.25); m.specularColor = new C3(0.25, 0.25, 0.25); m.specularPower = 80; return (mats.ink = m); }
function steelMat() { if (mats.steel) return mats.steel; const m = new B.StandardMaterial("steel", scene); m.diffuseColor = new C3(0.62, 0.66, 0.72); m.emissiveColor = new C3(0.12, 0.13, 0.15); m.specularColor = new C3(1, 1, 1); m.specularPower = 90; return (mats.steel = m); }

class Pool {   // 잉크 점(얇은 인스턴스). 원판 좌표에 찍혀 원판과 함께 돈다
  constructor(n, parent, ball) {
    const m = ball ? sphereM(8) : cylM(10); this.d = new Dyn(m, n, "#ffffff", null, inkMat()); m.parent = parent; this.n = n; this.i = 0; this.dirty = true; this.p = new V();
  }
  add(x, y, z, sx, sy, col) { const i = this.i % this.n; this.p.set(x, y, z); this.d.set(i, this.p, null, sx, sy, sx); this.d.setCol(i, col); this.i++; this.dirty = true; return i; }
  put(i, x, y, z, sx, sy, col) { this.p.set(x, y, z); this.d.set(i, this.p, null, sx, sy, sx); if (col) this.d.setCol(i, col); this.dirty = true; }
  hide(i) { this.d.hide(i); this.dirty = true; }
  clear() { this.d.mat.fill(0); this.i = 0; this.dirty = true; }
  flush() { if (this.dirty) { this.d.flush(true); this.dirty = false; } }
}
class Arrow {   // 벡터 화살표: set(시작점, 벡터)
  constructor(hex, parent, thick = 0.09) {
    this.n = new B.TransformNode("arw", scene); this.n.parent = parent; this.n.rotationQuaternion = new B.Quaternion();
    const mat = M(hex, { e: 0.32, s: 0.02 });
    this.sh = B.MeshBuilder.CreateCylinder("as", { height: 1, diameter: thick, tessellation: 10 }, scene); this.sh.parent = this.n; this.sh.material = mat; this.sh.isPickable = false;
    this.hd = B.MeshBuilder.CreateCylinder("ah", { height: thick * 3.4, diameterTop: 0, diameterBottom: thick * 2.8, tessellation: 12 }, scene); this.hd.parent = this.n; this.hd.material = mat; this.hd.isPickable = false;
    this.hl = thick * 3.4; this.tip = new V();
  }
  set(p, d) {
    const len = d.length(); if (len < 0.05) { this.n.setEnabled(false); return; }
    this.n.setEnabled(true); this.n.position.copyFrom(p); upTo(d, this.n.rotationQuaternion);
    const sl = Math.max(len - this.hl, 0.01); this.sh.scaling.y = sl; this.sh.position.y = sl / 2; this.hd.position.y = sl + this.hl / 2;
    this.tip.copyFrom(p).addInPlace(d);
  }
  off() { this.n.setEnabled(false); }
}

// ───────── 회전 원판 장치 ─────────
class Rig {
  constructor(x, frame, o = {}) {
    this.frame = frame; this.th = 0; this.trials = []; this.nTrial = 0;
    this.root = new B.TransformNode("rig", scene); this.root.position.x = x;
    this.disc = new B.TransformNode("disc", scene); this.disc.parent = this.root;
    this.lab = new B.TransformNode("labN", scene); this.lab.parent = this.root;
    // 원판
    const body = B.MeshBuilder.CreateCylinder("db", { height: 0.3, diameter: 2 * RD + 0.24, tessellation: 96 }, scene); body.parent = this.disc; body.position.y = -0.16; body.material = M("#39424f", { e: 0.25, s: 0.6 }); body.isPickable = false;
    const top = B.MeshBuilder.CreateDisc("dt", { radius: RD, tessellation: 96, sideOrientation: B.Mesh.DOUBLESIDE }, scene); top.parent = this.disc; top.rotation.x = Math.PI / 2; top.position.y = 0; top.material = paperMat(); top.isPickable = false;
    const hub = B.MeshBuilder.CreateCylinder("hub", { height: 0.5, diameter: 1.3, tessellation: 32 }, scene); hub.parent = this.root; hub.position.y = -0.56; hub.material = M("#8a95a5", { e: 0.2, s: 0.8 }); hub.isPickable = false;
    const col = B.MeshBuilder.CreateCylinder("col", { height: 2.2, diameter: 0.6, tessellation: 24 }, scene); col.parent = this.root; col.position.y = -1.9; col.material = M("#5b6676", { e: 0.2, s: 0.7 }); col.isPickable = false;
    const base = B.MeshBuilder.CreateCylinder("base", { height: 0.3, diameterTop: 3.6, diameterBottom: 4.4, tessellation: 40 }, scene); base.parent = this.root; base.position.y = -3.05; base.material = M("#2c343f", { e: 0.2, s: 0.5 }); base.isPickable = false;
    // 실험실 기준 기둥 네 개(관성계에 고정)
    this.posts = [];
    ["#ff6b6b", "#ffd24a", "#66e09a", "#7cc4ff"].forEach((c, k) => {
      const a = (k * Math.PI) / 2 + Math.PI / 4, r = RD + 1.9;
      const p = B.MeshBuilder.CreateCylinder("post", { height: 3.6, diameter: 0.18 }, scene); p.parent = this.lab; p.position.set(r * Math.cos(a), -1.4, r * Math.sin(a)); p.material = M("#aeb8c6", { e: 0.2 }); p.isPickable = false;
      const b = B.MeshBuilder.CreateSphere("pb", { diameter: 0.5, segments: 12 }, scene); b.parent = this.lab; b.position.set(r * Math.cos(a), 0.5, r * Math.sin(a)); b.material = M(c, { e: 0.6 }); b.isPickable = false;
      this.posts.push(b);
    });
    this.ink = new Pool(o.ink ?? 9000, this.disc); this.guide = new Pool(260, this.disc);
    // 실험실 표적 깃발(관성계에서 구슬이 닿을 곳)
    this.flag = new B.TransformNode("flag", scene); this.flag.parent = this.lab;
    const fp = B.MeshBuilder.CreateCylinder("fp", { height: 1.5, diameter: 0.07 }, scene); fp.parent = this.flag; fp.position.y = 0.75; fp.material = M("#e8edf4", { e: 0.3 }); fp.isPickable = false;
    const fc = B.MeshBuilder.CreateBox("fc", { width: 0.7, height: 0.42, depth: 0.03 }, scene); fc.parent = this.flag; fc.position.set(0.35, 1.28, 0); fc.material = M("#3fa7ff", { e: 0.7 }); fc.isPickable = false;
    this.flag.setEnabled(false);
    // 경사로(구슬을 굴려 내보내는 곳)
    this.ramp = new B.TransformNode("ramp", scene); this.ramp.rotationQuaternion = null;
    const ch = B.MeshBuilder.CreateBox("ch", { width: 1.5, height: 0.07, depth: 0.42 }, scene); ch.parent = this.ramp; ch.position.set(-0.78, 0.47, 0); ch.rotation.z = -0.36; ch.material = M("#c9a26b", { e: 0.25, s: 0.2 }); ch.isPickable = false;
    for (const sz of [-0.23, 0.23]) { const w = B.MeshBuilder.CreateBox("cw", { width: 1.5, height: 0.2, depth: 0.04 }, scene); w.parent = this.ramp; w.position.set(-0.78, 0.55, sz); w.rotation.z = -0.36; w.material = M("#b08850", { e: 0.25 }); w.isPickable = false; }
    const leg = B.MeshBuilder.CreateBox("lg", { width: 0.08, height: 0.78, depth: 0.4 }, scene); leg.parent = this.ramp; leg.position.set(-1.42, 0.37, 0); leg.material = M("#8d6c3f", { e: 0.25 }); leg.isPickable = false;
    this.setTh(0);
  }
  setTh(th) { this.th = th; if (this.frame === "lab") this.disc.rotation.y = -th; else this.lab.rotation.y = th; }
  toView(p) { return this.frame === "lab" ? p : rot2(p, -this.th); }   // 관성계 좌표(m) → 이 장치가 보여 주는 좌표
  placeRamp(o = {}) {   // 지금 조건의 출발점에 경사로를 둔다
    const src = o.src ?? P.src, L = launchState(0, 0, { ...o, src: "hand" });
    this.ramp.parent = src === "disc" ? this.disc : this.lab;
    this.ramp.position.set(L.r0[0] * S, 0, L.r0[1] * S); this.ramp.rotation.y = -L.aim;
  }
  dashGuide(q0, dq) {   // 원판 위 겨눔선(회색 점선): 원판이 돌지 않았다면 구슬이 갔을 길
    this.guide.clear(); const te = exitTime(q0, dq);
    for (let s = 0.012, k = 0; s < te; s += 0.012, k++) if (k % 3 !== 2) this.guide.add((q0[0] + dq[0] * s) * S, 0.012, (q0[1] + dq[1] * s) * S, 0.06, 0.01, [0.33, 0.33, 0.38]);
  }
  launch(Om, o = {}) {
    const L = launchState(this.th, Om, o), col = rgbOf(INKS[(o.ci ?? this.nTrial) % INKS.length]); this.nTrial++;
    const ball = B.MeshBuilder.CreateSphere("ball", { diameter: 0.34, segments: 16 }, scene); ball.parent = this.root; ball.material = steelMat(); ball.isPickable = false;
    const q0 = rot2(L.r0, -this.th), vd = rot2([L.v[0] + Om * L.r0[1], L.v[1] - Om * L.r0[0]], -this.th);   // 회전계에서 본 처음 속도 v′ = v − Ω×r
    const tr = { r0: L.r0, v: L.v, Om, tau: 0, col, ball, q0, vd, th0: this.th, last: null, done: false, single: !!o.single };
    if (o.single) {
      const d0 = rot2(L.d, -this.th); this.dashGuide(q0, d0);
      const te = exitTime(L.r0, L.v), e = [L.r0[0] + L.v[0] * te, L.r0[1] + L.v[1] * te], k = 1.07;
      this.flag.position.set(e[0] * S * k, 0, e[1] * S * k); this.flag.setEnabled(true);
    }
    this.trials.push(tr); this.place(tr); return tr;
  }
  place(tr) { const p = [tr.r0[0] + tr.v[0] * tr.tau, tr.r0[1] + tr.v[1] * tr.tau], q = this.toView(p); tr.ball.position.set(q[0] * S, 0.17, q[1] * S); }
  step(dt, Om) {
    const n = Math.max(1, Math.ceil(dt / 0.0012)), h = dt / n;
    for (let k = 0; k < n; k++) {
      this.th += Om * h;
      for (const tr of this.trials) {
        if (tr.done) continue; tr.tau += h;
        const p = [tr.r0[0] + tr.v[0] * tr.tau, tr.r0[1] + tr.v[1] * tr.tau];
        if (p[0] * p[0] + p[1] * p[1] >= RM * RM) {
          tr.done = true; const q = rot2(p, -this.th);
          tr.delta = sgnAng(tr.vd, [q[0] - tr.q0[0], q[1] - tr.q0[1]]); tr.turn = this.th - tr.th0; tr.qe = q; tr.ball.dispose();
          if (this.onDone) this.onDone(tr); continue;
        }
        const q = rot2(p, -this.th);
        if (!tr.last || Math.hypot(q[0] - tr.last[0], q[1] - tr.last[1]) >= 0.0032) { this.ink.add(q[0] * S, 0.014, q[1] * S, 0.085 * (0.8 + 0.4 * rnd()), 0.012, tr.col); tr.last = q; }
      }
    }
    this.setTh(this.th); for (const tr of this.trials) if (!tr.done) this.place(tr);
    this.trials = this.trials.filter((t) => !t.done); this.ink.flush(); this.guide.flush();
  }
  wipe() { this.ink.clear(); this.guide.clear(); this.flag.setEnabled(false); for (const t of this.trials) t.ball.dispose(); this.trials = []; this.nTrial = 0; this.ink.flush(); this.guide.flush(); }
}
function buildFloor(y = -3.2) {
  const f = B.MeshBuilder.CreateGround("floor", { width: 140, height: 140 }, scene); f.position.y = y; const m = texMat("floorM", floorTex(), 0.18, 0.05); m.diffuseTexture.uScale = m.diffuseTexture.vScale = 6; f.material = m; f.isPickable = false; return f;
}
// 조작판 조각
const row = (id, label, min, max, step, val) => `<div class="row"><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}o"></output></div>`;
const optRow = (id, label, items, cur) => `<div class="opts" id="${id}"><span class="lab">${label}</span>${items.map(([k, n]) => `<button type="button" data-k="${k}" class="${String(k) === String(cur) ? "on" : ""}">${n}</button>`).join("")}</div>`;
function bindOpts(id, fn) { const el = $(id); if (!el) return; el.querySelectorAll("button").forEach((b) => (b.onclick = () => { el.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); fn(b.dataset.k); })); }
function bindRow(id, fmt, fn) { const el = $(id), o = $(id + "o"); if (!el) return; const f = () => (o.textContent = fmt(+el.value)); el.oninput = () => { fn(+el.value); f(); }; f(); }
const lg = (a) => `<div class="legend">${a.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>`;
const fmtT = (T) => `${fx(T, 1)} s (Ω = ${fx(TAU / T, 2)} rad/s)`;
const dirName = () => (P.dir > 0 ? "반시계" : P.dir < 0 ? "시계" : "정지");
const sideName = (d) => (Math.abs(d) < 0.01 ? "휘지 않음" : d < 0 ? "오른쪽" : "왼쪽");
const dirOpts = () => optRow("oDir", "회전 방향", [[1, "반시계 (북반구)"], [0, "정지"], [-1, "시계 (남반구)"]], P.dir);
const pathOpts = () => optRow("oPath", "굴리는 길", [["c2e", "중심 → 가장자리"], ["e2c", "가장자리 → 중심"], ["free", "비껴서"]], P.path);

// ═════════════════════════ ① 원판 실험 ═════════════════════════
let R1 = null, view1 = "lab", last1 = null;
function buildExp() {
  camera.fov = 0.8;
  $("hint").textContent = "왼쪽 드래그: 회전 · 휠: 확대 · 오른쪽 드래그: 이동 · 조건을 바꾸고 ‘굴리기’를 누르세요";
  buildFloor(); R1 = new Rig(0, "lab"); R1.placeRamp(); view1 = "lab"; last1 = null;
  R1.onDone = (tr) => { if (!tr.single) return; last1 = tr; show1(); };
  tag("실험실에 고정된 기둥", () => (showTags ? R1.posts[1].getAbsolutePosition().add(v3(0, 0.6, 0)) : null), "dim");
  tag("실험실 표적", () => (R1.flag.isEnabled() ? R1.flag.getAbsolutePosition().add(v3(0, 1.9, 0)) : null), "hot");
  setCap(`<span class="st">회전 원판 위에서 구슬 굴리기</span>잉크 묻힌 구슬은 실험실에서 보면 <b>똑바로</b> 굴러간다. 그동안 원판이 돌기 때문에 원판 위 잉크 자국은 <b>휜다</b>.`);
}
function show1() {
  const tr = last1; if (!tr || !$("r1a")) return;
  $("r1a").textContent = fx(tr.tau, 2) + " s"; $("r1b").textContent = fx(Math.abs(deg(tr.turn)), 0) + "°"; $("r1c").textContent = sideName(tr.delta) + (Math.abs(tr.delta) < 0.01 ? "" : " " + fx(Math.abs(deg(tr.delta)), 0) + "°");
  setCap(Math.abs(tr.delta) < 0.01
    ? `<span class="st">원판이 돌지 않으면</span>잉크 자국은 겨눈 대로 <b>곧은 선</b>이다. 구슬에 옆으로 미는 힘이 없기 때문이다.`
    : `<span class="st">자국이 진행 방향의 ${sideName(tr.delta)}으로 휘었다</span>실험실에서 보면 구슬은 곧게 굴러 <b>파란 깃발</b>에 닿았다. 그 ${fx(tr.tau, 2)}초 동안 원판이 ${dirName()} 방향으로 ${fx(Math.abs(deg(tr.turn)), 0)}° 돌아서, 원판 위 자국은 회색 겨눔선에서 벗어났다.`);
}
function go1(multi) {
  const Om = omega();
  if (multi) { for (let k = 0; k < 8; k++) R1.launch(Om, { psi: P.psi + k * 45, ci: k }); setCap(`<span class="st">여덟 방향으로 한꺼번에</span>어느 방향으로 굴려도 자국은 진행 방향의 <b>${P.dir > 0 ? "오른쪽" : P.dir < 0 ? "왼쪽" : "곧은 쪽"}</b>으로 ${P.dir ? "휜다" : "간다"}. ${P.dir > 0 ? "북반구" : P.dir < 0 ? "남반구" : "회전이 없는 경우"}와 같다.`); }
  else R1.launch(Om, { single: true });
}
function updExp(t, dt) {
  if (!R1) return; const sdt = dt * P.slow, Om = omega();
  R1.step(sdt, Om); if (view1 === "rot") camera.alpha += Om * sdt;
}
function panelExp() {
  return `<section class="card"><h2>회전 원판 실험</h2>
    <p>지름 1 m인 회전 원판에 종이를 깔고, 잉크 묻힌 쇠구슬을 굴린다. 구슬과 원판 사이의 마찰은 없다고 본다. 그러면 구슬에는 옆으로 미는 힘이 없어서 <b>실험실에서 보면 등속 직선 운동</b>을 한다.</p>
    ${lg([["#8a8f99", "회색 점선: 겨눔선(원판이 안 돌 때의 길)"], ["#3fa7ff", "파란 깃발: 실험실 표적"]])}</section>
  <section class="card"><h3>조건 고르기</h3>
    ${dirOpts()}${row("sT", "회전 주기", 2, 12, 0.5, P.T)}${row("sV", "구슬 속력", 0.2, 1.5, 0.05, P.v)}
    ${pathOpts()}${row("sPsi", "굴리는 방향", 0, 350, 10, P.psi)}<div id="betaRow" style="display:${P.path === "free" ? "" : "none"}">${row("sBeta", "비껴 겨눔", -60, 60, 5, P.beta)}</div>
    ${optRow("oSrc", "굴리는 곳", [["hand", "실험실에서 손으로"], ["disc", "원판 위 발사대"]], P.src)}
    ${optRow("oSlow", "빠르기", [[1, "실제"], [0.5, "½"], [0.25, "¼"]], P.slow)}
    <div class="go"><button type="button" class="main" id="bGo">● 굴리기</button><button type="button" id="bGo8">8방향 한꺼번에</button><button type="button" id="bWipe">자국 지우기</button></div></section>
  <section class="card"><h3>보는 자리</h3>
    ${optRow("oView", "시점", [["lab", "실험실 (관성계)"], ["rot", "원판과 함께 (회전계)"]], view1)}
    ${optRow("oCam", "카메라", [["side", "비스듬히"], ["top", "위에서"]], "side")}
    <p class="note">‘원판과 함께’를 고르면 카메라가 원판과 같이 돈다. 원판은 멈춘 듯 보이고 실험실(바닥·기둥)이 반대로 돈다. 이때 구슬은 휘어 굴러가는 것으로 보인다.</p></section>
  <section class="card"><h3>방금 굴린 결과</h3><div class="stats"><div><small>원판을 지난 시간</small><b id="r1a">–</b></div><div><small>그동안 원판이 돈 각</small><b id="r1b">–</b></div><div><small>자국이 휜 쪽</small><b id="r1c">–</b></div></div>
    <p class="note">휜 각은 원판 위에서 본 처음 진행 방향과, 출발점에서 도착점을 이은 방향 사이의 각이다.</p></section>
  <section class="card"><h3>알아낼 것</h3><ul>
    <li>원판이 <b>반시계</b>로 돌면 자국은 진행 방향의 <b>오른쪽</b>으로, <b>시계</b>로 돌면 <b>왼쪽</b>으로 휜다. 굴리는 방향을 바꿔도 같다.</li>
    <li>원판이 빨리 돌수록, 구슬이 느릴수록 많이 휜다.</li>
    <li>구슬을 휘게 한 실제 힘은 없다. 도는 원판 위에서 보기 때문에 생기는 <b>겉보기 힘</b>이며, 이 가운데 진행 방향에 수직인 것이 <b>전향력</b>이다.</li>
    <li>북극 위에서 내려다본 지구는 반시계로 도는 원판과 같다.</li></ul></section>`;
}
function bindExp() {
  bindOpts("oDir", (k) => (P.dir = +k)); bindRow("sT", fmtT, (x) => (P.T = x)); bindRow("sV", (x) => fx(x, 2) + " m/s", (x) => (P.v = x));
  bindOpts("oPath", (k) => { P.path = k; $("betaRow").style.display = k === "free" ? "" : "none"; R1.placeRamp(); });
  bindRow("sPsi", (x) => x + "°", (x) => { P.psi = x; R1.placeRamp(); }); bindRow("sBeta", (x) => (x > 0 ? "왼쪽 " : x < 0 ? "오른쪽 " : "") + Math.abs(x) + "°", (x) => { P.beta = x; R1.placeRamp(); });
  bindOpts("oSrc", (k) => { P.src = k; R1.placeRamp(); }); bindOpts("oSlow", (k) => (P.slow = +k));
  bindOpts("oView", (k) => (view1 = k)); bindOpts("oCam", (k) => camTo(V.Zero(), k === "top" ? 19 : 21, camera.alpha, k === "top" ? 0.02 : 0.95));
  $("bGo").onclick = () => go1(false); $("bGo8").onclick = () => go1(true); $("bWipe").onclick = () => { R1.wipe(); last1 = null; ["r1a", "r1b", "r1c"].forEach((k) => ($(k).textContent = "–")); };
}

// ═════════════════════════ ② 두 시점과 겉보기 힘 ═════════════════════════
const SLOW2 = 0.25; let RA = null, RB = null, F2 = null, A2 = null, lastTau2 = -1;
function calc2() {
  const Om = omega(), L = launchState(0, Om), tEnd = exitTime(L.r0, L.v), n = 420, smp = [];
  for (let i = 0; i <= n; i++) { const tau = (tEnd * i) / n, p = [L.r0[0] + L.v[0] * tau, L.r0[1] + L.v[1] * tau]; smp.push({ tau, q: rot2(p, -Om * tau) }); }
  F2 = { Om, L, tEnd, smp }; lastTau2 = -1;
  // 회전계에서의 값: v′ = v − Ω×r (을 −Ωτ 돌림), 전향 가속도 −2Ω×v′, 원심 가속도 Ω²r
  F2.at = (tau) => {
    const p = [L.r0[0] + L.v[0] * tau, L.r0[1] + L.v[1] * tau], q = rot2(p, -Om * tau), vp = rot2([L.v[0] + Om * p[1], L.v[1] - Om * p[0]], -Om * tau);
    return { p, q, vp, cor: [2 * Om * vp[1], -2 * Om * vp[0]], cf: [Om * Om * q[0], Om * Om * q[1]] };
  };
  let mx = 0.2; for (let i = 0; i <= 40; i++) { const s = F2.at((tEnd * i) / 40); mx = Math.max(mx, Math.hypot(...s.cor), Math.hypot(...s.cf)); }
  F2.amax = mx; F2.aScale = 3.0 / mx; F2.vScale = 2.6 / Math.max(P.v, Math.hypot(...F2.at(tEnd).vp), Math.hypot(...F2.at(0).vp));
  if (RA) for (const R of [RA, RB]) { R.placeRamp(); R.ink.clear(); R.dashGuide(L.r0, L.d); R.guide.flush(); const e = [L.r0[0] + L.v[0] * tEnd, L.r0[1] + L.v[1] * tEnd]; R.flag.position.set(e[0] * S * 1.07, 0, e[1] * S * 1.07); R.flag.setEnabled(true); }
}
function restart2() { calc2(); TL.dur = TABS.frames.dur; TL.t = 0; setPlay(true); lastT = -1; }
function buildFrames() {
  camera.fov = 0.42;
  $("hint").textContent = "왼쪽 드래그: 회전 · 휠: 확대 · 스페이스: 재생/멈춤 · 시간 막대를 끌어 한 순간을 살펴보세요";
  RA = new Rig(-6.6, "lab", { ink: 500 }); RB = new Rig(6.6, "disc", { ink: 500 });
  const mk = (R) => { const b = B.MeshBuilder.CreateSphere("ball", { diameter: 0.36, segments: 16 }, scene); b.parent = R.root; b.material = steelMat(); b.isPickable = false; return b; };
  A2 = { ba: mk(RA), bb: mk(RB), va: new Arrow("#ffffff", RA.root, 0.11), vb: new Arrow("#ffffff", RB.root, 0.11), cor: new Arrow("#ff8a3c", RB.root, 0.15), cf: new Arrow("#b58cff", RB.root, 0.15) };
  calc2();
  const wp = (R, v) => R.root.position.add(v);
  tag("실험실에서 본 모습 (관성계)", () => wp(RA, v3(0, 0, RD + 2.6)), "big"); tag("원판 위에서 본 모습 (회전계)", () => wp(RB, v3(0, 0, RD + 2.6)), "big");
  const tp = (R, a) => (a.n.isEnabled() ? R.root.position.add(a.tip).addInPlace(a.tip.subtract(a.n.position).normalize().scaleInPlace(0.95)) : null);
  tag("속도 v", () => tp(RA, A2.va), "val"); tag("속도 v′", () => tp(RB, A2.vb), "val");
  tag("전향력", () => tp(RB, A2.cor), "cor"); tag("원심력", () => tp(RB, A2.cf), "cf");
}
function updFrames(t) {
  if (!F2 || !RA) return; const tau = Math.min(t * SLOW2, F2.tEnd), Om = F2.Om;
  RA.setTh(Om * tau); RB.setTh(Om * tau);
  if (tau !== lastTau2) {
    lastTau2 = tau;
    for (const R of [RA, RB]) { F2.smp.forEach((s, i) => { if (s.tau <= tau && i > 0) R.ink.put(i, s.q[0] * S, 0.014, s.q[1] * S, 0.085, 0.012, INKC2); else R.ink.hide(i); }); R.ink.flush(); }
  }
  const s = F2.at(tau), y = 0.42, vs = F2.vScale, as = F2.aScale;
  A2.ba.position.set(s.p[0] * S, 0.18, s.p[1] * S); A2.bb.position.set(s.q[0] * S, 0.18, s.q[1] * S);
  A2.va.set(v3(s.p[0] * S, y, s.p[1] * S), v3(F2.L.v[0] * vs, 0, F2.L.v[1] * vs)); A2.vb.set(v3(s.q[0] * S, y, s.q[1] * S), v3(s.vp[0] * vs, 0, s.vp[1] * vs));
  A2.cor.set(v3(s.q[0] * S, y, s.q[1] * S), v3(s.cor[0] * as, 0, s.cor[1] * as)); A2.cf.set(v3(s.q[0] * S, y, s.q[1] * S), v3(s.cf[0] * as, 0, s.cf[1] * as));
}
const INKC2 = rgbOf(INKS[0]);
function ui2(t) {
  if (!F2 || !$("s2a")) return; const tau = Math.min(t * SLOW2, F2.tEnd), s = F2.at(tau), vp = Math.hypot(...s.vp), ac = Math.hypot(...s.cor), af = Math.hypot(...s.cf), Om = Math.abs(F2.Om);
  $("s2a").textContent = fx(vp, 2) + " m/s"; $("s2b").textContent = fx(ac, 2) + " m/s²"; $("s2c").textContent = fx(af, 2) + " m/s²"; $("s2d").textContent = Om < 1e-6 ? "∞" : fx((vp / (2 * Om)) * 100, 0) + " cm";
}
function graph2(t) {
  const cv = $("graph"); if (!cv || !F2) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  const ym = Math.max(1, Math.ceil(F2.amax * 1.15)), te = F2.tEnd, yt = [0, ym / 2, ym].map((y) => [y, fx(y, ym <= 2 ? 1 : 0)]);
  const a = axes(g, W, H, 78, W - 24, 46, H - 86, 0, te, 0, ym, [0, te / 2, te].map((x) => [x, fx(x, 2)]), yt, "구슬을 굴린 뒤 시간 (s)");
  curve(g, (x) => Math.hypot(...F2.at(x).cor), 0, te, a.X, a.Y, "#ff8a3c"); curve(g, (x) => Math.hypot(...F2.at(x).cf), 0, te, a.X, a.Y, "#b58cff");
  nowLine(g, a, Math.min(t * SLOW2, te), 46, H - 86);
  g.font = "22px 'Noto Sans KR', sans-serif"; g.fillStyle = "#ff8a3c"; g.fillText("전향 가속도 2Ωv′", 90, 30); g.fillStyle = "#b58cff"; g.fillText("원심 가속도 Ω²r", 330, 30); g.fillStyle = "#7c8ea4"; g.fillText("(m/s²)", 560, 30);
}
function cap2(t) {
  if (!F2) return ""; const tau = t * SLOW2;
  if (P.dir === 0) return `<span class="st">원판이 돌지 않을 때</span>두 시점에서 본 모습이 같다. 겉보기 힘이 없고 자국은 곧다.`;
  if (tau < F2.tEnd * 0.3) return `<span class="st">같은 구슬, 두 시점</span>왼쪽은 실험실에 선 사람, 오른쪽은 원판에 올라탄 사람이 본 모습이다. 왼쪽에서 구슬은 <b>힘을 받지 않고 곧게</b> 간다.`;
  if (tau < F2.tEnd * 0.7) return `<span class="st">회전계에서는 겉보기 힘이 나타난다</span><b style="color:#ff8a3c">전향력</b>은 속도 v′에 항상 수직이고 ${P.dir > 0 ? "오른쪽" : "왼쪽"}을 향한다. <b style="color:#b58cff">원심력</b>은 중심에서 바깥쪽을 향하고 멀수록 크다.`;
  return `<span class="st">자국은 두 겉보기 힘이 함께 만든 것</span>전향력은 방향만 바꾸고, 원심력은 바깥으로 밀어 속력을 키운다. 두 원판에 남은 잉크 자국은 <b>똑같다</b>. 보는 자리만 다르다.`;
}
function panelFrames() {
  return `<section class="card"><h2>두 시점 비교와 겉보기 힘</h2>
    <p>같은 실험을 두 자리에서 본다. 실제보다 <b>4배 느리게</b> 보여 준다. 오른쪽 화살표는 회전계에서 운동을 설명하려고 넣는 <b>겉보기 힘</b>(질량 1 kg당)이다.</p>
    ${lg([["#ffffff", "속도"], ["#ff8a3c", "전향력 −2Ω×v′"], ["#b58cff", "원심력 Ω²r"]])}</section>
  <section class="card"><h3>조건 고르기</h3>${dirOpts()}${row("sT", "회전 주기", 2, 12, 0.5, P.T)}${row("sV", "구슬 속력", 0.2, 1.5, 0.05, P.v)}
    ${pathOpts()}${row("sPsi", "굴리는 방향", 0, 350, 10, P.psi)}<div id="betaRow" style="display:${P.path === "free" ? "" : "none"}">${row("sBeta", "비껴 겨눔", -60, 60, 5, P.beta)}</div>
    ${optRow("oSrc", "굴리는 곳", [["hand", "실험실에서 손으로"], ["disc", "원판 위 발사대"]], P.src)}</section>
  <section class="card"><h3>지금 회전계에서의 값</h3><div class="stats two"><div><small>원판 위에서 본 속력 v′</small><b id="s2a">–</b></div><div><small>관성 원 반지름 v′/2Ω</small><b id="s2d">–</b></div><div><small>전향 가속도 2Ωv′</small><b id="s2b">–</b></div><div><small>원심 가속도 Ω²r</small><b id="s2c">–</b></div></div>
    <canvas id="graph" class="gr" width="760" height="400" style="margin-top:10px"></canvas></section>
  <section class="card"><h3>정확히 알아 두기</h3><ul>
    <li><b>전향력</b>의 크기는 2Ωv′로 <b>각속도와 속력에 비례</b>한다. 방향은 항상 진행 방향에 수직이라 <b>속력은 바꾸지 못하고 방향만</b> 바꾼다.</li>
    <li>전향력만 받는다면 구슬은 반지름 v′/2Ω인 원(관성 원)을 그린다. 빠를수록 원이 커서 덜 휘어 보인다.</li>
    <li>원판 실험의 자국에는 <b>원심력의 효과도 함께</b> 들어 있다. 그래서 자국은 원이 아니라 바깥으로 풀리는 소용돌이 모양이다.</li>
    <li>지구에서는 원심력이 중력과 합쳐져 지면에 수직인 ‘무게’가 된다(지구가 적도 쪽이 부푼 타원체인 까닭). 그래서 수평으로 움직이는 공기와 바닷물에는 <b>전향력만</b> 남는다.</li>
    <li>실험실에서 손으로 가장자리에서 굴리면, 원판 위에서는 구슬이 처음부터 비스듬히 출발한 것으로 보인다(v′ = v − Ω×r).</li></ul></section>`;
}
function bindFrames() {
  bindOpts("oDir", (k) => { P.dir = +k; restart2(); }); bindRow("sT", fmtT, (x) => { P.T = x; restart2(); }); bindRow("sV", (x) => fx(x, 2) + " m/s", (x) => { P.v = x; restart2(); });
  bindOpts("oPath", (k) => { P.path = k; $("betaRow").style.display = k === "free" ? "" : "none"; restart2(); });
  bindRow("sPsi", (x) => x + "°", (x) => { P.psi = x; restart2(); }); bindRow("sBeta", (x) => (x > 0 ? "왼쪽 " : x < 0 ? "오른쪽 " : "") + Math.abs(x) + "°", (x) => { P.beta = x; restart2(); });
  bindOpts("oSrc", (k) => { P.src = k; restart2(); });
}

// ═════════════════════════ ③ 지구에서의 전향력 ═════════════════════════
const RE = 5, A_E = 6.371e6, OM_E = 7.2921e-5, LON0 = 127;
const E3 = { lat: 37, brg: 0, sp: 300, view: "ground", wind: false };
let G3 = null;
function gp(lat, lon, r = RE) { const f = lat * D2R, l = lon * D2R; return new V(r * Math.cos(f) * Math.sin(l), r * Math.sin(f), -r * Math.cos(f) * Math.cos(l)); }
// 자전하는 지구 표면에서 수평 힘을 받지 않는 물체(전향력만 작용): 구면 위 운동 방정식을 RK4 로 적분
function traj(lat0, lon0, brg, sp, hours, Om = OM_E) {
  let s = [lat0 * D2R, lon0 * D2R, sp * Math.sin(brg * D2R), sp * Math.cos(brg * D2R)]; const h = 30, out = [{ t: 0, lat: lat0, lon: lon0 }];
  const f = (q) => { const tn = Math.tan(q[0]), fc = 2 * Om * Math.sin(q[0]); return [q[3] / A_E, q[2] / (A_E * Math.cos(q[0])), fc * q[3] + (q[2] * q[3] * tn) / A_E, -fc * q[2] - (q[2] * q[2] * tn) / A_E]; };
  const ax = (a, b, k) => a.map((x, i) => x + b[i] * k);
  for (let t = h, n = 1; t <= hours * 3600; t += h, n++) {
    const k1 = f(s), k2 = f(ax(s, k1, h / 2)), k3 = f(ax(s, k2, h / 2)), k4 = f(ax(s, k3, h)); s = s.map((x, i) => x + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (Math.abs(s[0]) > 86 * D2R) break;
    if (n % 3 === 0) out.push({ t: t / 3600, lat: deg(s[0]), lon: deg(s[1]) });
  }
  return out;
}
function buildGlobe() {
  const nLa = 72, nLo = 144, pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= nLa; i++) for (let j = 0; j <= nLo; j++) { const lat = -90 + (180 * i) / nLa, lon = -180 + (360 * j) / nLo, p = gp(lat, lon); pos.push(p.x, p.y, p.z); nor.push(p.x / RE, p.y / RE, p.z / RE); uv.push(j / nLo, i / nLa); }
  for (let i = 0; i < nLa; i++) for (let j = 0; j < nLo; j++) { const a = i * (nLo + 1) + j, b = a + 1, c = a + nLo + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const m = new B.Mesh("globe", scene), vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = idx; vd.applyToMesh(m);
  if (!mats.earth) { const mt = new B.StandardMaterial("earth", scene); mt.diffuseTexture = new B.Texture("textures/4k_earth_daymap.jpg", scene); mt.emissiveColor = new C3(0.3, 0.3, 0.3); mt.specularColor = new C3(0.12, 0.12, 0.14); mt.backFaceCulling = false; mats.earth = mt; }
  m.material = mats.earth; m.isPickable = false; return m;
}
function latRing(lat, hex, rad, parent, r = RE + 0.02) { const path = []; for (let j = 0; j <= 120; j++) path.push(gp(lat, -180 + 3 * j, r)); const m = B.MeshBuilder.CreateTube("lr", { path, radius: rad, tessellation: 6 }, scene); m.material = M(hex, { e: 0.35, s: 0.05 }); m.parent = parent; m.isPickable = false; return m; }
function windArrows(parent) {
  const n = new B.TransformNode("winds", scene); n.parent = parent;
  const bands = [[27, 6, -26, "#ff9a2e", 6], [-27, -6, -26, "#ff9a2e", 6], [33, 57, 30, "#35d0f0", 6], [-33, -57, 30, "#35d0f0", 6], [84, 64, -34, "#b07cff", 4], [-84, -64, -34, "#b07cff", 4]];
  for (const [a, b, dl, hex, cnt] of bands) for (let k = 0; k < cnt; k++) {
    const l0 = (360 * k) / cnt + (Math.abs(a) > 60 ? 20 : 0), path = [], st = [];
    for (let i = 0; i <= 16; i++) { const s = i / 16; path.push(gp(lerp(a, b, s), l0 + dl * s * s, RE + 0.07)); st.push(gp(lerp(a, b, s), l0, RE + 0.04)); }
    const tb = B.MeshBuilder.CreateTube("w", { path, radius: 0.036, tessellation: 8 }, scene); tb.material = M(hex, { e: 0.3, s: 0.05 }); tb.parent = n; tb.isPickable = false;
    const e = path[16], d = e.subtract(path[15]).normalize(), hd = B.MeshBuilder.CreateCylinder("wh", { height: 0.3, diameterTop: 0, diameterBottom: 0.2, tessellation: 10 }, scene);
    hd.material = M(hex, { e: 0.3, s: 0.05 }); hd.parent = n; hd.position = e.add(d.scale(0.12)); hd.rotationQuaternion = upTo(d, new B.Quaternion()); hd.isPickable = false;
    const ln = B.MeshBuilder.CreateLines("wd", { points: st }, scene); ln.color = new C3(1, 1, 1); ln.alpha = 0.8; ln.parent = n; ln.isPickable = false;
  }
  return n;
}
function buildEarth() {
  camera.fov = 0.8;
  $("hint").textContent = "왼쪽 드래그: 지구 돌려 보기 · 휠: 확대 · 위도·방향·속력을 고르고 ‘발사’를 누르세요";
  const g = new B.TransformNode("earth", scene); const mesh = buildGlobe(); mesh.parent = g;
  latRing(0, "#ffffff", 0.02, g); for (const la of [30, 60, -30, -60]) latRing(la, "#9fb4cc", 0.012, g);
  const ax = B.MeshBuilder.CreateCylinder("axis", { height: 12.4, diameter: 0.07 }, scene); ax.material = M("#e8edf4", { e: 0.6 }); ax.parent = g; ax.isPickable = false;
  G3 = { g, dots: new Pool(7000, g, true), ghost: new Pool(1500, g, true), trials: [], clock: 0, spin: 0, nTr: 0, ring: null, winds: windArrows(g) };
  G3.winds.setEnabled(E3.wind);
  // 그 위도의 지면(작은 원판)과 지면이 도는 빠르기
  const pad = new B.TransformNode("pad", scene); pad.parent = g; pad.rotationQuaternion = new B.Quaternion();
  const pd = B.MeshBuilder.CreateCylinder("pd", { height: 0.03, diameter: 1.25, tessellation: 48 }, scene); pd.parent = pad; pd.material = M("#f3efe4", { a: 0.78, e: 0.4 }); pd.isPickable = false;
  const nd = new B.TransformNode("nd", scene); nd.parent = pad;
  const bar = B.MeshBuilder.CreateBox("bar", { width: 1.1, height: 0.04, depth: 0.06 }, scene); bar.parent = nd; bar.position.y = 0.04; bar.material = M("#c0392b", { e: 0.7 }); bar.isPickable = false;
  const tip = B.MeshBuilder.CreateCylinder("tp", { height: 0.3, diameterTop: 0, diameterBottom: 0.24, tessellation: 3 }, scene); tip.parent = nd; tip.position.set(0.58, 0.04, 0); tip.rotation.z = -Math.PI / 2; tip.material = M("#c0392b", { e: 0.7 }); tip.isPickable = false;
  G3.pad = pad; G3.needle = nd; G3.padAng = 0;
  const wv = (lat, lon, r) => V.TransformCoordinates(gp(lat, lon, r), g.getWorldMatrix());
  const vis = (p) => (V.Dot(p, camera.position.subtract(camera.target)) > 0.5 ? p : null);
  tag("북극", () => vis(wv(90, 0, RE + 0.9)), "dim"); tag("남극", () => vis(wv(-90, 0, RE + 0.9)), "dim");
  tag("적도 (전향력 0)", () => vis(wv(0, LON0 - 42, RE + 0.25)), "dim");
  tag("이 위도의 지면", () => vis(wv(E3.lat, LON0 + 38, RE + 0.75)), "hot");
  for (const sg of [1, -1]) { tag(sg > 0 ? "북동 무역풍" : "남동 무역풍", () => (E3.wind ? vis(wv(sg * 16, LON0 - 30, RE + 0.4)) : null), "cor"); tag("편서풍", () => (E3.wind ? vis(wv(sg * 46, LON0 - 22, RE + 0.4)) : null), "hot"); tag("극동풍", () => (E3.wind ? vis(wv(sg * 74, LON0 - 30, RE + 0.4)) : null), "cf"); }
  setLat3(); setCap(`<span class="st">지구는 위도마다 다른 빠르기로 도는 원판이다</span>북반구의 지면은 <b>반시계</b>로, 남반구의 지면은 <b>시계</b>로 돈다. 그래서 움직이는 물체는 북반구에서 오른쪽, 남반구에서 왼쪽으로 휜다.`);
}
function setLat3() {
  if (!G3) return; if (G3.ring) G3.ring.dispose(); G3.ring = latRing(E3.lat, "#ffd24a", 0.035, G3.g, RE + 0.03);
  const p = gp(E3.lat, LON0 + 38, RE + 0.12); G3.pad.position.copyFrom(p); upTo(p, G3.pad.rotationQuaternion);
  ui3();
}
function ui3() {
  if (!$("e3a")) return; const f = 2 * OM_E * Math.sin(E3.lat * D2R), af = Math.abs(f);
  $("e3a").textContent = (f < 0 ? "−" : "") + fx(af * 1e4, 2) + " ×10⁻⁴ /s"; $("e3b").textContent = af < 1e-7 ? "∞" : Math.round(E3.sp / af / 1000).toLocaleString() + " km";
  $("e3c").textContent = af < 1e-7 ? "돌지 않음" : fx(23.93 / Math.abs(Math.sin(E3.lat * D2R)), 1) + " 시간"; $("e3d").textContent = E3.lat > 0 ? "오른쪽 (북반구)" : E3.lat < 0 ? "왼쪽 (남반구)" : "휘지 않음 (적도)";
  graph3();
}
function graph3() {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  const a = axes(g, W, H, 78, W - 24, 46, H - 86, -90, 90, -1.5, 1.5, [[-90, "90°S"], [-60, "60°S"], [-30, "30°S"], [0, "적도"], [30, "30°N"], [60, "60°N"], [90, "90°N"]], [-1.46, -0.73, 0, 0.73, 1.46], "위도", 0);
  curve(g, (x) => 2 * OM_E * Math.sin(x * D2R) * 1e4, -90, 90, a.X, a.Y, "#ffd24a");
  const fy = 2 * OM_E * Math.sin(E3.lat * D2R) * 1e4; g.fillStyle = "#fff"; g.beginPath(); g.arc(a.X(E3.lat), a.Y(fy), 9, 0, TAU); g.fill();
  g.font = "22px 'Noto Sans KR', sans-serif"; g.fillStyle = "#ffd24a"; g.fillText("전향 인자 f = 2Ω sin φ  (×10⁻⁴ /s)", 90, 30);
}
function fire3(multi) {
  const lats = multi ? [60, 30, 0, -30, -60] : [E3.lat];
  if (!multi) G3.ghost.clear();
  lats.forEach((la, k) => {
    const pts = traj(la, LON0, E3.brg, E3.sp, 10), col = rgbOf(["#ff5a4a", "#ffd24a", "#66e09a", "#7fe7ff", "#ff8ad0", "#ffffff"][(G3.nTr++) % 6]);
    const ball = B.MeshBuilder.CreateSphere("mb", { diameter: 0.24, segments: 10 }, scene); ball.parent = G3.g; ball.material = M("#ffffff", { e: 0.9 }); ball.isPickable = false;
    G3.trials.push({ pts, col, i: 0, t0: G3.clock, ball });
    traj(la, LON0, E3.brg, E3.sp, 10, 0).forEach((q, i) => { if (i % 4 === 0) { const p = gp(q.lat, q.lon, RE + 0.035); G3.ghost.add(p.x, p.y, p.z, 0.05, 0.05, [0.75, 0.78, 0.82]); } });
  });
  G3.ghost.flush();
  const side = (la) => (la > 0 ? "오른쪽" : la < 0 ? "왼쪽" : "");
  setCap(multi ? `<span class="st">다섯 위도에서 같은 방향으로</span>북반구에서는 <b>오른쪽</b>, 남반구에서는 <b>왼쪽</b>으로 휜다. 고위도일수록 많이 휘고, 적도에서 떠난 물체는 거의 휘지 않는다. 회색 점은 지구가 자전하지 않을 때의 길이다.`
    : `<span class="st">위도 ${Math.abs(E3.lat)}°${E3.lat >= 0 ? "N" : "S"}에서 초속 ${E3.sp} m로 발사</span>${E3.lat === 0 ? "적도에서는 전향력이 0이라 처음에는 거의 휘지 않는다." : `지면에서 보면 진행 방향의 <b>${side(E3.lat)}</b>으로 휜다.`} 화면의 1초는 1시간이다. 회색 점은 지구가 자전하지 않을 때의 길이다.`);
}
function updEarth(t, dt) {
  if (!G3) return; G3.clock += dt;   // 1초 = 1시간
  if (E3.view === "space") G3.spin += (dt * TAU) / 23.93;
  G3.g.rotation.y = LON0 * D2R - G3.spin;
  G3.padAng += dt * 3600 * OM_E * Math.sin(E3.lat * D2R); G3.needle.rotation.y = -G3.padAng;
  for (const tr of G3.trials) {
    const el = G3.clock - tr.t0;
    while (tr.i < tr.pts.length && tr.pts[tr.i].t <= el) { const q = tr.pts[tr.i], p = gp(q.lat, q.lon, RE + 0.05); G3.dots.add(p.x, p.y, p.z, 0.075, 0.075, tr.col); tr.ball.position.copyFrom(p); tr.i++; }
    if (tr.i >= tr.pts.length && !tr.end) { tr.end = true; tr.ball.dispose(); }
  }
  G3.trials = G3.trials.filter((x) => !x.end); G3.dots.flush();
}
function panelEarth() {
  return `<section class="card"><h2>지구에서의 전향력</h2>
    <p>북극 위에서 보면 지구는 <b>반시계</b>로 도는 원판이다. 다른 위도에서는 지면이 <b>Ω sin φ</b>의 빠르기로 돈다(빨간 바늘). 그래서 전향력은 위도에 따라 달라진다.</p>
    ${lg([["#ffd24a", "고른 위도"], ["#c5cad2", "회색 점: 자전이 없을 때의 길"]])}</section>
  <section class="card"><h3>물체를 쏘아 보기</h3>
    ${row("sLat", "출발 위도", -80, 80, 1, E3.lat)}${optRow("oBrg", "쏘는 방향", [[0, "북"], [90, "동"], [180, "남"], [270, "서"]], E3.brg)}${row("sSp", "속력", 100, 1000, 50, E3.sp)}
    <div class="go"><button type="button" class="main" id="bFire">● 발사</button><button type="button" id="bFire5">다섯 위도에서 한꺼번에</button><button type="button" id="bClr">지우기</button></div>
    <p class="note">공기 저항과 수평 방향의 다른 힘이 없는 물체를 10시간 동안 따라간다. 휘는 모습이 지구 크기에서 보이도록 포탄보다 빠른 속력을 쓴다. 화면의 1초는 1시간이다.</p></section>
  <section class="card"><h3>보는 자리</h3>
    ${optRow("oEv", "시점", [["ground", "지구와 함께 (지상)"], ["space", "우주에서 (자전이 보임)"]], E3.view)}
    ${optRow("oEc", "카메라", [["n", "북극 위"], ["k", "우리나라 앞"], ["e", "적도 앞"], ["s", "남극 위"]], "k")}
    ${optRow("oWind", "지표 바람", [[0, "끄기"], [1, "대기 대순환의 바람"]], E3.wind ? 1 : 0)}
    <p class="note">바람 화살표에서 흰 가는 선은 기압 차만 있을 때 불 방향(고압대 → 저압대), 색 화살표는 전향력으로 휜 실제 바람이다.</p></section>
  <section class="card"><h3>이 위도에서</h3><div class="stats two"><div><small>전향 인자 f</small><b id="e3a">–</b></div><div><small>휘는 쪽</small><b id="e3d">–</b></div><div><small>관성 원 반지름 v/|f|</small><b id="e3b">–</b></div><div><small>지면이 한 바퀴 도는 시간</small><b id="e3c">–</b></div></div>
    <canvas id="graph" class="gr" width="760" height="380" style="margin-top:10px"></canvas></section>
  <section class="card"><h3>알아 두기</h3><ul>
    <li>질량 m, 속력 v인 물체가 받는 전향력의 크기는 <b>2mvΩ sin φ</b>이다. <b>고위도일수록, 빠를수록</b> 크고 <b>적도에서는 0</b>이다.</li>
    <li>북반구에서는 진행 방향의 <b>오른쪽 직각</b>, 남반구에서는 <b>왼쪽 직각</b>으로 작용한다. 방향만 바꾸고 속력은 바꾸지 않는다.</li>
    <li>30° 부근 고압대에서 적도로 부는 바람은 휘어서 <b>무역풍</b>(북동·남동 무역풍)이 되고, 60° 쪽으로 부는 바람은 휘어서 <b>편서풍</b>이 된다.</li>
    <li>자전 주기가 하루로 길어서 전향력은 약하다. 세면대 물처럼 작고 빠른 운동에서는 드러나지 않고, 바람·해류·태풍처럼 크고 오래 가는 운동에서 중요하다.</li></ul></section>`;
}
function bindEarth() {
  bindRow("sLat", (x) => (x === 0 ? "적도 0°" : Math.abs(x) + "°" + (x > 0 ? "N" : "S")), (x) => { E3.lat = x; setLat3(); });
  bindOpts("oBrg", (k) => (E3.brg = +k)); bindRow("sSp", (x) => x + " m/s", (x) => { E3.sp = x; ui3(); });
  $("bFire").onclick = () => fire3(false); $("bFire5").onclick = () => fire3(true);
  $("bClr").onclick = () => { G3.dots.clear(); G3.ghost.clear(); G3.ghost.flush(); G3.trials.forEach((t) => t.ball.dispose()); G3.trials = []; G3.nTr = 0; };
  bindOpts("oEv", (k) => { E3.view = k; if (k === "ground") G3.spin = 0; });
  bindOpts("oEc", (k) => { const c = { n: [15, -Math.PI / 2, 0.06], k: [15, -Math.PI / 2, 1.0], e: [15, -Math.PI / 2, Math.PI / 2], s: [15, -Math.PI / 2, Math.PI - 0.06] }[k]; camTo(V.Zero(), c[0], c[1], c[2]); });
  bindOpts("oWind", (k) => { E3.wind = k === "1"; G3.winds.setEnabled(E3.wind); });
  ui3();
}

// ═════════════════════════ ④ 측정해 보기 ═════════════════════════
let R4 = null, REC = [], Q4 = [], mode4 = "om", last4 = null;
function buildMeas() {
  camera.fov = 0.8;
  $("hint").textContent = "원판에 붙은 카메라로 본 화면입니다 · 조건을 바꾸며 ‘굴려서 기록’을 누르면 표와 그래프에 쌓입니다";
  R4 = new Rig(0, "disc", { ink: 6000 }); R4.placeRamp({ path: "c2e", psi: 90, src: "hand" }); Q4 = []; last4 = null;
  R4.onDone = (tr) => {
    const Om = Math.abs(tr.Om), sp = Math.hypot(...tr.v), d = Math.abs(deg(tr.delta));
    REC.push({ T: Om ? TAU / Om : 0, Om, v: sp, tau: tr.tau, d, th: deg((Om * RM) / sp), dir: Math.sign(tr.Om), ci: tr.ci });
    last4 = { q: tr.qe, d, side: sideName(tr.delta) }; table4(); graph4();
    setCap(`<span class="st">휜 각 δ = ${fx(d, 1)}° (${sideName(tr.delta)})</span>구슬이 중심에서 가장자리까지 가는 ${fx(tr.tau, 2)}초 동안 원판이 돈 각과 같다. δ = Ω × (R ÷ v) = ${fx(Om, 2)} × ${fx(RM / sp, 2)} = ${fx(Om * RM / sp, 2)} rad`);
  };
  tag("", () => (last4 ? v3(last4.q[0] * S * 1.16, 0.3, last4.q[1] * S * 1.16) : null), "hot").el.id = "t4";
  tag("겨눈 방향", () => v3(0, 0.3, RD + 0.9), "dim");
  setCap(`<span class="st">얼마나 휘는지 재어 보기</span>구슬을 중심에서 위쪽(회색 점선)으로 굴린다. 가장자리에 닿은 곳이 겨눈 방향에서 벗어난 각 <b>δ</b>를 잰다.`);
}
function fire4(o = {}) { R4.setTh(0); const Om = o.Om ?? omega(), tr = R4.launch(Om, { path: "c2e", psi: 90, src: "hand", v: o.v ?? P.v, single: true, ci: REC.length }); tr.ci = REC.length; R4.flag.setEnabled(false); }
function updMeas(t, dt) {
  if (!R4) return; R4.step(dt * P.slow, R4.trials.length ? R4.trials[0].Om : omega());
  if (!R4.trials.length && Q4.length) fire4(Q4.shift());
  const el = $("t4"); if (el && last4) el.textContent = `δ = ${fx(last4.d, 1)}°`;
}
function table4() {
  const el = $("rec"); if (!el) return;
  el.innerHTML = `<tr><th>#</th><th>주기 T (s)</th><th>Ω (rad/s)</th><th>v (m/s)</th><th>시간 (s)</th><th>잰 δ (°)</th><th>ΩR/v (°)</th></tr>` +
    (REC.length ? REC.map((r, i) => `<tr><td style="color:${INKS[r.ci % INKS.length]};font-weight:700">${i + 1}</td><td>${r.Om ? fx(r.T, 1) : "정지"}</td><td>${fx(r.Om, 2)}</td><td>${fx(r.v, 2)}</td><td>${fx(r.tau, 2)}</td><td><b>${fx(r.d, 1)}</b></td><td>${fx(r.th, 1)}</td></tr>`).slice(-9).join("") : `<tr><td colspan="7" style="text-align:center">아직 기록이 없습니다.</td></tr>`);
}
function graph4() {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  const om = mode4 === "om", x1 = om ? 3.5 : 5.5, Om = Math.abs(omega()), ymax = Math.max(120, ...REC.map((r) => r.d * 1.1));
  const yt = ymax <= 120 ? [0, 30, 60, 90, 120] : [0, 60, 120, 180, 240, 300].filter((y) => y <= ymax * 1.05);
  const a = axes(g, W, H, 78, W - 24, 46, H - 86, 0, x1, 0, yt[yt.length - 1], om ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5], yt, om ? "원판의 각속도 Ω (rad/s)" : "속력의 역수 1/v (s/m)");
  const k = om ? deg(RM / P.v) : deg(Om * RM); g.save(); g.beginPath(); g.rect(78, 46, W - 102, H - 132); g.clip(); g.setLineDash([10, 8]); curve(g, (x) => k * x, 0, x1, a.X, a.Y, "#7fe7ff", 3, 2); g.setLineDash([]);
  for (const r of REC) { const same = om ? Math.abs(r.v - P.v) < 0.011 : Math.abs(r.Om - Om) < 0.011; g.globalAlpha = same ? 1 : 0.3; g.fillStyle = INKS[r.ci % INKS.length]; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(a.X(om ? r.Om : 1 / r.v), a.Y(r.d), 10, 0, TAU); g.fill(); g.stroke(); }
  g.restore(); g.globalAlpha = 1; g.font = "22px 'Noto Sans KR', sans-serif"; g.fillStyle = "#eef4fb"; g.fillText("휜 각 δ (°)", 90, 30); g.fillStyle = "#7fe7ff"; g.fillText(om ? `점선: δ = ΩR/v  (v = ${fx(P.v, 2)} m/s)` : `점선: δ = ΩR/v  (Ω = ${fx(Om, 2)} rad/s)`, 250, 30);
}
function panelMeas() {
  return `<section class="card"><h2>측정해 보기</h2>
    <p>구슬을 <b>중심에서 가장자리로</b> 굴리고, 자국이 겨눈 방향에서 벗어난 각 δ를 잰다. 한 번에 한 가지 조건만 바꾸어 여러 번 굴려 보자. 잉크가 번지지 않으니 몇 번이든 할 수 있다.</p></section>
  <section class="card"><h3>조건 고르기</h3>${optRow("oDir", "회전 방향", [[1, "반시계"], [0, "정지"], [-1, "시계"]], P.dir)}${row("sT", "회전 주기", 2, 12, 0.5, P.T)}${row("sV", "구슬 속력", 0.2, 1.5, 0.05, P.v)}
    ${optRow("oSlow", "빠르기", [[1, "실제"], [0.5, "½"], [0.25, "¼"]], P.slow)}
    <div class="go"><button type="button" class="main" id="bRec">● 굴려서 기록</button><button type="button" id="bAuto">자동으로 6번</button><button type="button" id="bRst">기록 지우기</button></div></section>
  <section class="card"><h3>그래프</h3>${optRow("oMode", "가로축", [["om", "각속도 Ω (속력 일정)"], ["v", "1/v (각속도 일정)"]], mode4)}
    <canvas id="graph" class="gr" width="760" height="460" style="margin-top:8px"></canvas>
    <p class="note">지금 고른 조건과 같은 값으로 잰 점은 진하게, 다른 값으로 잰 점은 흐리게 그린다. ‘자동으로 6번’은 가로축의 양만 바꿔 가며 여섯 번 굴린다.</p></section>
  <section class="card"><h3>기록</h3><table class="cmp rec" id="rec"></table></section>
  <section class="card"><h3>결과 해석</h3><ul>
    <li>δ는 <b>각속도 Ω에 비례</b>하고 <b>속력 v에 반비례</b>한다: δ = ΩR/v (R = 0.5 m). 구슬이 원판을 지나는 시간 R/v 동안 원판이 돈 각이다.</li>
    <li>원판이 반대로 돌면 휘는 쪽만 반대가 되고 크기는 같다.</li>
    <li>지구에서도 같다. 자전 각속도의 연직 성분 Ω sin φ가 클수록(고위도), 그리고 느리게 오래 움직일수록 많이 휜다.</li></ul></section>`;
}
function bindMeas() {
  bindOpts("oDir", (k) => { P.dir = +k; graph4(); }); bindRow("sT", fmtT, (x) => { P.T = x; graph4(); }); bindRow("sV", (x) => fx(x, 2) + " m/s", (x) => { P.v = x; graph4(); });
  bindOpts("oSlow", (k) => (P.slow = +k)); bindOpts("oMode", (k) => { mode4 = k; graph4(); });
  $("bRec").onclick = () => { if (!R4.trials.length) fire4(); else Q4.push({ Om: omega(), v: P.v }); };
  $("bAuto").onclick = () => { const d = P.dir || 1; if (mode4 === "om") [12, 8, 6, 4, 3, 2.5].forEach((T) => Q4.push({ Om: (d * TAU) / T, v: P.v })); else [1.5, 1.0, 0.7, 0.5, 0.35, 0.25].forEach((v) => Q4.push({ Om: (d * TAU) / P.T, v })); };
  $("bRst").onclick = () => { REC = []; Q4 = []; last4 = null; R4.wipe(); table4(); graph4(); };
  table4(); graph4();
}

const TABS = {
  exp: { name: "① 원판 실험", unit: "", noTL: true, noGlow: true, dur: 1, stages: st1("회전 원판 실험", ""), cam: [V.Zero(), 21, -Math.PI / 2, 0.95], build: buildExp, update: updExp, panel: panelExp, bind: bindExp, cap: () => capHtml },
  frames: { name: "② 두 시점과 겉보기 힘", unit: "s", loop: true, noGlow: true, get dur() { return F2 ? F2.tEnd / SLOW2 + 1.6 : 6; }, stages: st1("두 시점", ""), cam: [v3(0, 0, 0.4), 58, -Math.PI / 2, 0.32], build: buildFrames, update: updFrames, panel: panelFrames, bind: bindFrames, cap: cap2, ui: ui2, graph: graph2 },
  earth: { name: "③ 지구에서의 전향력", unit: "", noTL: true, noGlow: true, dur: 1, stages: st1("지구", ""), cam: [V.Zero(), 15, -Math.PI / 2, 1.0], build: buildEarth, update: updEarth, panel: panelEarth, bind: bindEarth, cap: () => capHtml },
  meas: { name: "④ 측정해 보기", unit: "", noTL: true, noGlow: true, dur: 1, stages: st1("측정", ""), cam: [V.Zero(), 19, -Math.PI / 2, 0.02], build: buildMeas, update: updMeas, panel: panelMeas, bind: bindMeas, cap: () => capHtml },
};
