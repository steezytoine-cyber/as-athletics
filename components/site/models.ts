import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
declare global { interface Window { __AS_GEO?: Record<string, string>; __AS_TEX?: Record<string, string>; __AS_BASE?: string } }
export type Piece = { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };
export const assetBase = () => (typeof window !== "undefined" && window.__AS_BASE) || "/";
async function geo(name: string) {
  let buf: ArrayBuffer; const inl = window.__AS_GEO?.[name];
  if (inl) { const s = atob(inl), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); buf = u.buffer; }
  else { const r = await fetch(`${assetBase()}models/${name}.glb`); if (!r.ok) throw new Error(name); buf = await r.arrayBuffer(); }
  const g = await new GLTFLoader().parseAsync(buf, ""); let out: THREE.BufferGeometry | null = null; g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !out) out = dequantize(m); });
  return out!;
}
function dequantize(m: THREE.Mesh) { // bake the quantisation matrix into plain floats
  const src = m.geometry.attributes.position, p = new Float32Array(src.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3);
  m.geometry.setAttribute("position", new THREE.BufferAttribute(p, 3)); m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); return m.geometry;
}
const tex = (f: string, srgb: boolean) => new Promise<THREE.Texture>((ok, no) => {
  const inl = window.__AS_TEX?.[f], img = new Image(); // the review build carries its textures inline: a sandboxed page may not read image files into WebGL
  img.onload = () => { const t = new THREE.Texture(img); t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; ok(t); };
  img.onerror = () => no(new Error(`texture ${f}`)); img.src = inl ? `data:image/webp;base64,${inl}` : `${assetBase()}models/${f}.webp`;
});
export async function loadAll(names: string[], tick: (p: number) => void) {
  let n = 0; const total = names.length * 4, t = <T,>(p: Promise<T>) => p.then((v) => { tick(++n / total); return v; });
  const out: Record<string, Piece> = {};
  await Promise.all(names.map(async (k) => {
    const [geometry, map, orm, normalMap] = await Promise.all([t(geo(k)), t(tex(`${k}-color`, true)), t(tex(`${k}-orm`, false)), t(tex(`${k}-normal`, false))]);
    out[k] = { geometry, material: new THREE.MeshStandardMaterial({ map, normalMap, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1.25 }) };
  }));
  return out;
}
