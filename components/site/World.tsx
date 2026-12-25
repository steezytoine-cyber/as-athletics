"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode, type ChromaticAberrationEffect } from "postprocessing";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { AS_PATH } from "./content";
import { J, clamp, lerp, local, readScroll, ss } from "./journey";
import { assetBase, loadAll, type Piece } from "./models";
import { loadAthlete, type Athlete } from "./athlete";
import { clack, clink, rush, tap, thud } from "./sound";

const FLOOR = -2.7, Z = { foundation: -56, discipline: -80, strength: -104, performance: -130, figure: -158, sign: -198 };
const GOLD = new THREE.Color(1, 0.55, 0.045); // the logo gold, pushed deeper so it survives the glow

function markCurve() {
  const s = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${AS_PATH}"/></svg>`).paths[0].subPaths[0].getPoints(14);
  const path = new THREE.CurvePath<THREE.Vector3>(), p = s.map((q) => new THREE.Vector3((q.x - 590) / 716, -(q.y - 251.5) / 716, 0));
  if (p[0].distanceTo(p[p.length - 1]) > 1e-3) p.push(p[0].clone());
  for (let i = 1; i < p.length; i++) if (p[i].distanceTo(p[i - 1]) > 2e-3) path.add(new THREE.LineCurve3(p[i - 1], p[i]));
  return path as unknown as THREE.Curve<THREE.Vector3>;
}
function words(outline: boolean) { // the headline, set as an object in the room so the weight can pass through it
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1010; const g = c.getContext("2d")!;
  g.font = "italic 800 560px 'Barlow Condensed', Impact, sans-serif"; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round";
  const put = (w: string, y: number) => { const m = g.measureText(w).width, k = 1960 / m; g.save(); g.translate(34, y); g.scale(k, Math.min(k, 1.13)); if (outline) { g.lineWidth = 5; g.strokeStyle = "#F4CF4B"; g.strokeText(w, 0, 0); } else { g.fillStyle = "#e6dcc4"; g.fillText(w, 0, 0); } g.restore(); };
  put("ALWAYS", 470); put("STRIVING", 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const soft = () => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
const beam = () => { const c = document.createElement("canvas"); c.width = 128; c.height = 256; const g = c.getContext("2d")!, d = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const v = y / 255, w = 0.32 + v * 0.18, e = Math.max(0, 1 - Math.abs(x / 127 - 0.5) / w); d.data.set([255, 232, 176, 255 * e * e * Math.pow(1 - v, 1.7)], (y * 128 + x) * 4); } g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); };

function Hall({ high }: { high: boolean }) {
  const bars = useRef<THREE.InstancedMesh>(null), posts = useRef<THREE.InstancedMesh>(null), disks = useRef<THREE.InstancedMesh>(null), rings = useRef<THREE.InstancedMesh>(null), beams = useRef<THREE.Group>(null);
  const bt = useMemo(beam, []), sp = useMemo(soft, []), N = 25;
  useEffect(() => {
    const o = new THREE.Object3D(), set = (m: THREE.InstancedMesh | null, i: number, p: number[], s = [1, 1, 1], r = [0, 0, 0]) => { o.position.set(p[0], p[1], p[2]); o.scale.set(s[0], s[1], s[2]); o.rotation.set(r[0], r[1], r[2]); o.updateMatrix(); m!.setMatrixAt(i, o.matrix); };
    for (let i = 0; i < N; i++) set(bars.current, i, [0, 7.2, -14 - i * 8]);
    let k = 0; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const z = -12 - i * 8; set(posts.current, k++, [s * 9, 1.5, z], [0.32, 8.6, 0.32]); set(posts.current, k++, [s * 9, 1.5, z - 3.2], [0.32, 8.6, 0.32]); set(posts.current, k++, [s * 9, 5.6, z - 1.6], [0.32, 0.32, 3.2]); set(posts.current, k++, [s * 9, 0.4, z - 1.6], [0.2, 0.2, 3.4]); }
    k = 0; for (let i = 0; i < N; i++) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const r = 1.5 - j * 0.28, p = [s * (8.55 - j * 0.42), FLOOR + r, -13.6 - i * 8]; set(disks.current, k, p, [r, 0.34, r], [0, 0, Math.PI / 2 + s * 0.09]); set(rings.current, k++, [p[0] - s * 0.18, p[1], p[2]], [r * 0.9, r * 0.9, 1], [0, Math.PI / 2, 0]); }
    for (const m of [bars, posts, disks, rings]) { m.current!.instanceMatrix.needsUpdate = true; m.current!.frustumCulled = false; }
  }, []);
  return <group>
    <instancedMesh ref={bars} args={[undefined, undefined, N]}><boxGeometry args={[7.5, 0.07, 0.28]} /><meshBasicMaterial color={[3.4, 3, 2.3]} toneMapped={false} /></instancedMesh>
    <group ref={beams}>{Array.from({ length: N }, (_, i) => <mesh key={i} position={[0, 2.2, -14 - i * 8]}><planeGeometry args={[15, 10]} /><meshBasicMaterial map={bt} transparent opacity={0.085} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>)}</group>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 9.4, 3.3, -106]}><boxGeometry args={[0.05, 0.05, 198]} /><meshBasicMaterial color={[1.5, 0.74, 0.07]} toneMapped={false} /></mesh>)}
    {!high && Array.from({ length: N }, (_, i) => <mesh key={i} rotation-x={-Math.PI / 2} position={[0, FLOOR + 0.02, -9.5 - i * 8]}><planeGeometry args={[11, 5.5]} /><meshBasicMaterial map={sp} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} color="#ffe2a4" /></mesh>)}
    <instancedMesh ref={posts} args={[undefined, undefined, N * 8]}><boxGeometry /><meshStandardMaterial color="#35353a" metalness={0.85} roughness={0.34} envMapIntensity={2.4} /></instancedMesh>
    <instancedMesh ref={disks} args={[undefined, undefined, N * 6]}><cylinderGeometry args={[1, 1, 1, 40]} /><meshStandardMaterial color="#202023" metalness={0.35} roughness={0.42} envMapIntensity={2.2} /></instancedMesh>
    <instancedMesh ref={rings} args={[undefined, undefined, N * 6]}><torusGeometry args={[1, 0.022, 6, 48]} /><meshStandardMaterial color="#c9951f" metalness={1} roughness={0.3} /></instancedMesh>
    <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR, -105]}><planeGeometry args={[60, 260]} />
      {high ? <MeshReflectorMaterial resolution={512} blur={[260, 60]} mixBlur={0.9} mixStrength={42} mirror={0.7} depthScale={0.35} minDepthThreshold={0.3} maxDepthThreshold={1.3} color="#141416" metalness={0.55} roughness={0.72} />
        : <meshStandardMaterial color="#0b0b0c" metalness={0.65} roughness={0.36} />}</mesh>
  </group>;
}

function Dust({ n }: { n: number }) {
  const ref = useRef<THREE.Points>(null), t = useMemo(soft, []);
  const pos = useMemo(() => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(Math.random() - 0.5) * 18, Math.random() * 9 - 3, Math.random() * -34], i * 3); return a; }, [n]);
  useFrame(({ camera, clock }, dt) => {
    const p = ref.current!; const a = p.geometry.attributes.position as THREE.BufferAttribute, arr = a.array as Float32Array, cz = camera.position.z, k = clock.elapsedTime;
    for (let i = 0; i < n; i++) { const j = i * 3; arr[j + 1] += dt * (0.05 + (i % 7) * 0.012); arr[j] += Math.sin(k * 0.3 + i) * dt * 0.06; if (arr[j + 1] > 6) arr[j + 1] = -3; let d = arr[j + 2] - cz; if (d > 1) arr[j + 2] -= 34 * Math.ceil((d - 1) / 34); else if (d < -33) arr[j + 2] += 34 * Math.ceil((-33 - d) / 34); }
    a.needsUpdate = true;
  });
  return <points ref={ref} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><pointsMaterial map={t} size={0.075} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} color="#ffe6ad" /></points>;
}

function Journey({ kit, man, high }: { kit: Record<string, Piece>; man: Athlete; high: boolean }) {
  const { camera, size, viewport } = useThree(), wide = size.width / size.height > 1.05;
  const curve = useMemo(markCurve, []), tube = useMemo(() => new THREE.TubeGeometry(curve, 520, 0.0062, 6, true), [curve]);
  const fill = useMemo(() => words(false), []), line = useMemo(() => words(true), []), puff = useMemo(soft, []);
  const R = { hero: useRef<THREE.Group>(null), w1: useRef<THREE.Mesh>(null), w2: useRef<THREE.Mesh>(null), tunnel: useRef<THREE.Group>(null), db: useRef<THREE.Group>(null), plate: useRef<THREE.Group>(null), kb: useRef<THREE.Group>(null), burst: useRef<THREE.Points>(null), bar: useRef<THREE.Group>(null), loads: useRef<THREE.Group>(null), sign: useRef<THREE.Mesh>(null), key: useRef<THREE.SpotLight>(null), ca: useRef<ChromaticAberrationEffect>(null), man: useRef<THREE.Group>(null), dl: useRef<THREE.Group>(null), dr: useRef<THREE.Group>(null), glow: useRef<THREE.PointLight>(null), ember: useRef<THREE.Points>(null) };
  const st = useRef({ landed: false, lit: false, cast: 0, zone: -1, loads: 0, t0: -1, hit: -9, look: new THREE.Vector3(), prev: 0 }), offset = useMemo(() => new THREE.Vector2(), []);
  const burst = useMemo(() => { const a = new Float32Array(160 * 3); for (let i = 0; i < 160; i++) { const t = Math.random() * Math.PI * 2, s = 0.6 + Math.random(); a.set([Math.cos(t) * s, Math.random() * 0.6, Math.sin(t) * s], i * 3); } return a; }, []);
  const embers = useMemo(() => { const a = new Float32Array(150 * 3); for (let i = 0; i < 150; i++) a.set([(Math.random() - 0.5) * 4, Math.random() * 9, (Math.random() - 0.5) * 3], i * 3); return a; }, []);
  const target = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = clock.elapsedTime, s = st.current; if (s.t0 < 0) s.t0 = k; const intro = 1 - Math.pow(1 - clamp((k - s.t0) / 1.9), 4);
    readScroll(); J.frames++; const before = J.T; J.T = Math.abs(J.target - J.T) > 2.2 ? J.target : lerp(J.T, J.target, 1 - Math.exp(-dt * 9)); const v = (J.T - before) / Math.max(dt, 1e-3); J.vel = lerp(J.vel, Math.min(12, Math.abs(v)), 1 - Math.exp(-dtRaw * 7.7)); // by time, not by frame, so a slow phone settles just as fast
    J.sx = lerp(J.sx, J.px, 1 - Math.exp(-dt * 4)); J.sy = lerp(J.sy, J.py, 1 - Math.exp(-dt * 4)); J.shake *= Math.exp(-dt * 6); rush(J.vel * 0.16);
    const T = J.T, zone = Math.floor(T); if (zone !== s.zone) { if (s.zone >= 0) { clink(); tap(10); } s.zone = zone; }
    const h = local(0), d = local(1), f = local(2), di = local(3), st4 = local(4), pf = local(5), fg = local(6), ev = local(7), side = wide ? 1 : 0;

    // ---- camera
    let x = 0, y = 0.1, z = lerp(9.6, 7.6, ss(0, 1, h)), lx = 0, ly = 0, lz = 0, roll = 0;
    if (T > 1) { z = d < 0.3 ? lerp(7.6, 2.72, ss(0, 0.3, d)) : lerp(2.72, Z.foundation + 11, Math.pow(clamp((d - 0.3) / 0.7), 1.15)); lz = z - 10; roll = Math.sin(clamp((d - 0.25) / 0.75) * Math.PI) * 0.34; }
    const back = wide ? 9.2 : 13.2, dip = wide ? 0 : -1.75 * ss(2.1, 2.4, T) * (1 - ss(6.1, 6.4, T));
    const go = (p: number, from: number, to: number) => lerp(from, to, ss(0, 0.36, p));
    if (T > 2) { z = lerp(Z.foundation + 11, Z.foundation + back, ss(0, 0.5, f)); lz = z - 10; roll = 0; ly = dip; }
    if (T > 3) { z = go(di, Z.foundation + back, Z.discipline + back); x = Math.sin(ss(0, 0.36, di) * Math.PI) * -2.6; lx = x * 0.4; lz = z - 10; ly = dip; }
    if (T > 4) { z = go(st4, Z.discipline + back, Z.strength + back); x = Math.sin(ss(0, 0.36, st4) * Math.PI) * -2.8; y = lerp(0.1, -1.1, ss(0.2, 0.45, st4)); lx = x * 0.4; ly = lerp(0, 0.1, ss(0.2, 0.45, st4)) + dip * 1.25; lz = z - 10; }
    if (T > 5) { const a = ss(0, 0.4, pf), b = ss(0.4, 1, pf); z = lerp(Z.strength + back, Z.performance + (wide ? 5.6 : 8.4), a); x = lerp(0, wide ? 5 - b * 1.2 : 5.8, a); y = lerp(-1.1, 1.5, a); lx = lerp(0, wide ? -1.75 : 0.7, a); ly = lerp(0.1 + dip * 1.25, wide ? -0.35 : -1.5, a); lz = lerp(z - 10, Z.performance - 0.6, a); }
    if (T > 6) { // walk up to the statue, circle him low while he is forged
      const a = ss(0, 0.26, fg), o = ss(0.16, 0.96, fg), dist = wide ? lerp(14.6, 13.2, o) : lerp(20, 18.5, o), az = lerp(wide ? -0.5 : -0.2, 0.045, o), fx = side * 1.5; const cx = fx + Math.sin(az) * dist - side * 1.1, cz = Z.figure + Math.cos(az) * dist;
      x = lerp(wide ? 3.8 : 5.8, cx, a); z = lerp(Z.performance + (wide ? 5.6 : 8.4), cz, a); y = lerp(1.5, lerp(-0.9, 0.2, o), a); lx = lerp(wide ? -1.75 : 0.7, wide ? fx - 2.35 * Math.cos(az) : 0, a); ly = lerp(wide ? -0.35 : -1.5, wide ? 1.05 : -0.35, a); lz = lerp(Z.performance - 0.6, Z.figure + side * 2.35 * Math.sin(az), a); }
    if (T > 7) { const a = ss(0, 0.4, ev), b = Math.pow(clamp((ev - 0.42) / 0.58), 2.2), sx = x, sy = y, sz = z; const pass = wide ? -3.4 : -3.1; x = lerp(lerp(sx, pass, ss(0, 0.2, ev)), 0, ss(0.24, 0.5, ev)); y = lerp(sy, 1.1, a); z = lerp(sz, Z.sign + (wide ? 25 : 31), a); z = lerp(z, Z.sign + 0.6, b); lx = lerp(lx, 0, a); ly = lerp(ly, wide ? 1.3 : 0.6, a) + b * 0.4; lz = lerp(lz, Z.sign - 6, a); roll = b * -0.12; }
    const q = J.shake, loose = T > 1.2 && T < 2 ? 0.35 : 1;
    camera.position.set(x + J.sx * 0.55 * loose + (Math.random() - 0.5) * q, y - J.sy * 0.32 * loose + (Math.random() - 0.5) * q, z + (1 - intro) * 5);
    s.look.set(lx + J.sx * 0.12, ly, lz); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(s.look);

    // ---- hero weight: turns until the logo faces you, then you go through it
    const turn = ss(0.05, 0.92, h + d * 0.6), hero = R.hero.current!; hero.visible = z > 2.78 && T < 2;
    const hs = wide ? 1 : 0.62;
    hero.position.set(lerp(wide ? 1.05 : -0.12, 0, turn), lerp(wide ? -0.25 : -0.62, 0, turn) + Math.sin(k * 0.7) * 0.07 * (1 - turn), 0);
    hero.rotation.set(lerp(0.34, 0, turn) + J.sy * 0.1 * (1 - turn), lerp((wide ? -0.86 : -0.98) + Math.sin(k * 0.35) * 0.1, -Math.PI / 2, turn) + J.sx * 0.22 * (1 - turn) + (1 - intro) * 2.4, lerp(wide ? 0.2 : 0.42, 0, turn)); hero.scale.setScalar(lerp(hs, 1, turn));
    const gone = ss(0.25, 0.8, h), m1 = R.w1.current!.material as THREE.MeshBasicMaterial, m2 = R.w2.current!.material as THREE.MeshBasicMaterial; m1.opacity = intro * (1 - gone); m2.opacity = intro * 0.85 * (1 - gone); R.w1.current!.visible = R.w2.current!.visible = T < 1;
    const vw = 2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * 9.6 * (size.width / size.height), fit = (dist: number) => { const w = (vw * dist) / 9.6 * (wide ? 0.9 : 0.93), hh = (2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * dist) * (wide ? 0.8 : 0.4); return Math.min(w, hh * 2.03); };
    const ty = wide ? 0.28 : 1.15; const f1 = fit(12.2), f2 = f1 * 0.623, y1 = ty * 12.2 / 9.6; R.w1.current!.scale.set(f1, f1 / 2.03, 1); R.w1.current!.position.set(0, y1 + gone * 1.5, -2.6); R.w2.current!.scale.set(f2, f2 / 2.03, 1); R.w2.current!.position.set(0, 0.1 + (y1 - 0.1) * 0.623 + gone * 2.6, 2);

    // ---- through the logo
    R.tunnel.current!.visible = T > 0.9 && T < 2.15; R.tunnel.current!.children.forEach((c, i) => { c.rotation.z = (i - 4) * 0.045 * (1 - d * 0.6); });

    // ---- 1 foundation: the dumbbell rolls in the hand
    const db = R.db.current!; db.visible = T > 1.4 && T < 3.4; const out = ss(0, 0.34, di);
    db.position.set(side * 2.35 + out * 5, lerp(wide ? 0.1 : -0.55, 2.4, out) + Math.sin(k * 0.6) * 0.06, Z.foundation); db.rotation.set(0.25 + f * Math.PI * 1.7, lerp(-1.25, 0.55, ss(0, 1, f)) + J.sx * 0.2, 0.16); db.scale.setScalar(wide ? 1 : 0.62);

    // ---- 2 discipline: the plate rolls in, stops dead upright
    const pl = R.plate.current!, r = 1.79 * (wide ? 1.22 : 0.98), pin = 1 - Math.pow(1 - clamp((di - 0.08) / 0.5), 3), pout = ss(0, 0.32, st4), px = lerp(17, side * 2.05, pin) - pout * 13; pl.visible = T > 2.9 && T < 4.5;
    pl.scale.setScalar(r / 1.79); pl.position.set(px, FLOOR + r, Z.discipline); pl.rotation.set(0, 0, 0); pl.rotateY(-Math.PI / 2 + 0.34 * pin * (1 - pout) + J.sx * 0.18); pl.rotateX((px - side * 2.05) / r * -1);

    // ---- 3 strength: the kettlebell drops and the floor answers
    const kb = R.kb.current!, ks = wide ? 1.45 : 1.18, fall = clamp((st4 - 0.3) / 0.2), hgt = (1 - fall * fall) * 11; kb.visible = T > 3.95 && T < 5.45;
    kb.scale.setScalar(ks); kb.position.set(side * 1.9, FLOOR + 1.16 * ks + hgt, Z.strength); kb.rotation.set(0, 0.5 - ss(0.5, 1, st4) * 0.75 + J.sx * 0.15, (1 - fall) * 0.25);
    if (fall >= 1 && !s.landed && T < 5.4) { s.landed = true; s.hit = k; J.shake = 0.42; thud(); tap([30, 30, 60]); } else if (fall < 0.9) s.landed = false;
    const b = R.burst.current!, age = k - s.hit; b.visible = age < 1.6; if (b.visible) { b.position.set(kb.position.x, FLOOR + 0.05, Z.strength); const g = 1 + 3.4 * (1 - Math.exp(-age * 4)); b.scale.set(g, 1 + age * 1.5, g); (b.material as THREE.PointsMaterial).opacity = Math.max(0, 0.5 - age * 0.32); }

    // ---- 4 performance: five plates a side, one per beat of scroll
    const br = R.bar.current!; br.visible = T > 5.03 && T < 6.45; const n = clamp((pf - 0.34) / 0.56) * 5, full = Math.floor(n + 0.12); br.position.set(-6.4, -0.3 + ss(0.92, 1, pf) * 0.5, Z.performance);
    R.loads.current!.children.forEach((c) => { const { i, sd } = c.userData as { i: number; sd: number }, a = 1 - Math.pow(1 - clamp((n - i) / 0.85), 3), home = 5.62 + i * 0.5; c.visible = a > 0; c.position.x = sd * lerp(15, home, a); c.rotation.x = i * 0.9 + (1 - a) * 3; });
    if (full !== s.loads) { if (full > s.loads && T > 5) { clack(); tap(18); J.shake = Math.max(J.shake, 0.05); } s.loads = full; }

    // ---- 5 evolution: into the light
    const sg = R.sign.current!, sm = sg.material as THREE.MeshBasicMaterial, on = clamp((T - 6.8) / 0.16), fl = on >= 1 ? 1 : on <= 0.05 ? 0 : Math.sin(on * 57) + Math.sin(on * 25) > 0.1 ? 1 : 0.08; sg.visible = on > 0.02; if (on >= 1 && !s.lit) { s.lit = true; clack(); } else if (on < 0.5) s.lit = false; sm.color.copy(GOLD).multiplyScalar(lerp(1.75, 5, Math.pow(ev, 3)) * fl);

    // ---- the statue: soft iron, then heat, then built. m runs 0 to 2 with a small overshoot on each strike
    const mg = R.man.current!; mg.visible = T > 5.55 && T < 7.6; if (mg.visible) {
      const p1 = ss(0.3, 0.52, fg), p2 = ss(0.58, 0.82, fg), heat = Math.max(Math.sin(Math.PI * clamp((fg - 0.27) / 0.31)), Math.sin(Math.PI * clamp((fg - 0.54) / 0.36))), mm = T >= 7 ? 2 : p1 + p2; man.u.m.value = mm; man.u.heat.value = T >= 7 ? 0 : Math.max(0, heat); man.u.gold.value = T >= 7 ? 1 : p2; man.u.time.value = k;
      const hit = mm > 1.5 ? 2 : mm > 0.5 ? 1 : 0; if (hit !== s.cast) { if (hit > s.cast && T > 6) { clack(); thud(); tap([20, 20, 40]); J.shake = Math.max(J.shake, 0.16); } s.cast = hit; }
      const g0 = mm < 1 ? man.grip.A : man.grip.B, g1 = mm < 1 ? man.grip.B : man.grip.C, f0 = mm < 1 ? mm : mm - 1; [R.dl.current!, R.dr.current!].forEach((o, i) => { const a = g0[i ? "R" : "L"], b2 = g1[i ? "R" : "L"]; o.position.set(lerp(a[0], b2[0], f0), lerp(a[1], b2[1], f0), lerp(a[2], b2[2], f0)); });
      const lt = R.glow.current!; lt.intensity = man.u.heat.value * 38; lt.position.set(0, 4, 3.4);
      const em = R.ember.current!, ea = em.geometry.attributes.position as THREE.BufferAttribute, ar = ea.array as Float32Array; (em.material as THREE.PointsMaterial).opacity = man.u.heat.value; for (let i = 0; i < ar.length; i += 3) { ar[i + 1] += dt * (0.8 + (i % 11) * 0.16); ar[i] += Math.sin(k * 2 + i) * dt * 0.35; if (ar[i + 1] > 9) { ar[i + 1] = Math.random() * 1.5; ar[i] = (Math.random() - 0.5) * 4; ar[i + 2] = (Math.random() - 0.5) * 3; } } ea.needsUpdate = true;
    }

    // key light travels with you
    const kz = T < 1.6 ? 0 : T < 3.2 ? Z.foundation : T < 4.2 ? Z.discipline : T < 5.2 ? Z.strength : T < 6.12 ? Z.performance : Z.figure, kl = R.key.current!, kx = T < 1.6 ? 0.8 : T < 5.2 ? side * 2 : T < 6.12 ? 0 : side * 1.5; kl.position.set(kx - 4, 7, kz + 6.5); target.position.set(kx, -0.4, kz);
    if (R.ca.current) { const a = Math.min(0.0045, J.vel * 0.0011 + J.shake * 0.006); offset.set(a, a * 0.5); R.ca.current.offset = offset; }
  });

  const P = (k: string) => <mesh geometry={kit[k].geometry} material={kit[k].material} castShadow={high} />;
  return <>
    <fogExp2 attach="fog" args={["#050506", 0.034]} />
    <group ref={R.hero}>{P("dumbbell")}</group>
    <mesh ref={R.w1}><planeGeometry /><meshBasicMaterial map={fill} transparent fog={false} depthWrite={false} /></mesh>
    <mesh ref={R.w2} renderOrder={5}><planeGeometry /><meshBasicMaterial map={line} transparent fog={false} depthWrite={false} /></mesh>
    <group ref={R.tunnel}>{Array.from({ length: 11 }, (_, i) => <mesh key={i} geometry={tube} position={[0.1, 0.05, -1.5 - i * 4]} scale={5 + i * 0.55}><meshBasicMaterial color={[1.7, 0.82, 0.06]} toneMapped={false} /></mesh>)}</group>
    <group ref={R.db}>{P("dumbbell")}</group>
    <group ref={R.plate}>{P("plate")}</group>
    <group ref={R.kb}>{P("kettlebell")}</group>
    <points ref={R.burst} visible={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[burst, 3]} /></bufferGeometry><pointsMaterial map={puff} size={0.7} transparent depthWrite={false} color="#cbbf9f" opacity={0} /></points>
    <group ref={R.bar}>{P("barbell")}<group ref={R.loads}>{[1, -1].flatMap((sd) => [0, 1, 2, 3, 4].map((i) => <mesh key={`${sd}${i}`} userData={{ i, sd }} scale={[1, 1 - Math.max(0, i - 1) * 0.14, 1 - Math.max(0, i - 1) * 0.14]} geometry={kit.plate.geometry} material={kit.plate.material} />))}</group></group>
    <group ref={R.man} position={[wide ? 1.5 : 0, FLOOR + 0.42, Z.figure]}>
      <mesh position={[0, -0.21, 0]} receiveShadow><cylinderGeometry args={[2.7, 2.85, 0.42, 72]} /><meshStandardMaterial color="#17171a" metalness={0.7} roughness={0.42} /></mesh>
      <mesh position={[0, -0.03, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[2.7, 0.025, 8, 96]} /><meshBasicMaterial color={[1.5, 0.74, 0.07]} toneMapped={false} /></mesh>
      <group scale={0.4}><primitive object={man.skin} castShadow={high} /><primitive object={man.cloth} castShadow={high} />
        <group ref={R.dl}><mesh geometry={kit.dumbbell.geometry} material={kit.dumbbell.material} rotation={[0, -Math.PI / 2 + 0.12, 0]} scale={0.72} /></group><group ref={R.dr}><mesh geometry={kit.dumbbell.geometry} material={kit.dumbbell.material} rotation={[0, -Math.PI / 2 - 0.12, 0]} scale={0.72} /></group></group>
      <pointLight ref={R.glow} color="#ff9a2e" distance={14} intensity={0} /><points ref={R.ember} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[embers, 3]} /></bufferGeometry><pointsMaterial map={puff} size={0.1} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} color="#ffb04a" /></points>
    </group>
    <mesh ref={R.sign} geometry={tube} position={[0, 1.7, Z.sign]} scale={size.width / size.height > 1.05 ? 17 : 9.2}><meshBasicMaterial fog={false} toneMapped={false} /></mesh>
    <spotLight ref={R.key} target={target} color="#fff0d2" intensity={620} angle={0.55} penumbra={0.9} distance={26} castShadow={high} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} /><primitive object={target} />
    <Hall high={high} /><Dust n={high ? 520 : 240} />
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#020203"]} />
      <Lightformer intensity={7} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[9, 1.1, 1]} color="#fff3dc" />
      <Lightformer intensity={3.2} position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[1.2, 8, 1]} color="#ffd06a" />
      <Lightformer intensity={2.6} position={[6, 0, -2]} rotation-y={-Math.PI / 2} scale={[1, 8, 1]} color="#ffc04a" />
      <Lightformer intensity={1.5} position={[2.5, 2.4, 8]} rotation-y={Math.PI} scale={[8, 1.5, 1]} color="#ffeccb" />
      <Lightformer intensity={1.1} position={[-3, -2.5, 7]} rotation-y={Math.PI} scale={[5, 0.6, 1]} color="#ffc65a" />
      <Lightformer intensity={1.4} position={[-4, 5, 6]} rotation={[0.7, Math.PI * 0.85, 0]} scale={[3, 0.5, 1]} />
    </Environment>
    <EffectComposer multisampling={high ? 4 : 0}>
      <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.95} luminanceSmoothing={0.2} radius={0.72} />
      <ChromaticAberration ref={R.ca as never} offset={offset} radialModulation modulationOffset={0.25} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.16} />
      <Vignette offset={0.22} darkness={0.72} />
    </EffectComposer>
  </>;
}

export default function World({ onProgress, onReady, onFail }: { onProgress: (p: number) => void; onReady: () => void; onFail: () => void }) {
  const [kit, setKit] = useState<{ kit: Record<string, Piece>; man: Athlete } | null>(null), [live, setLive] = useState(true), [high] = useState(() => (window as unknown as { __HIGH?: boolean }).__HIGH ?? (matchMedia("(min-width: 900px) and (pointer: fine)").matches && (navigator.hardwareConcurrency || 4) >= 4));
  useEffect(() => {
    let dead = false;
    Promise.all([loadAll(["dumbbell", "plate", "kettlebell", "barbell"], onProgress), loadAthlete(assetBase()), document.fonts.load("italic 800 100px 'Barlow Condensed'").catch(() => null)]).then(([k, man]) => { if (!dead) { setKit({ kit: k, man }); requestAnimationFrame(() => setTimeout(onReady, 60)); } }).catch((e) => { console.warn(e); onFail(); });
    const end = document.getElementById("journey")!, io = new IntersectionObserver(([e]) => setLive(e.isIntersecting)); io.observe(end); return () => { dead = true; io.disconnect(); };
  }, [onProgress, onReady, onFail]);
  return <Canvas frameloop={live ? "always" : "never"} dpr={high ? [1, 1.75] : [1, 1.5]} shadows={high ? "percentage" : false} camera={{ fov: 35, near: 0.05, far: 120, position: [0, 0, 14] }} gl={{ antialias: false, powerPreference: "high-performance" }}>
    <color attach="background" args={["#050506"]} />{kit && <Journey kit={kit.kit} man={kit.man} high={high} />}
  </Canvas>;
}
