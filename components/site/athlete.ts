import * as THREE from "three";
// The statue: one mesh, three bodies (soft, trained, built), blended on the graphics card by `m` from 0 to 2.
// Built by blender/body.py and blender/export.py from the public-domain (CC0) MakeHuman base body. It is artwork, never a client.
type Grip = Record<"L" | "R", [number, number, number]>;
export type Athlete = { skin: THREE.Mesh; cloth: THREE.Mesh; u: { m: { value: number }; heat: { value: number }; gold: { value: number }; time: { value: number } }; grip: Record<"A" | "B" | "C", Grip> };
export async function loadAthlete(base: string): Promise<Athlete> {
  const inl = (window as unknown as { __AS_BIN?: string }).__AS_BIN; let buf: ArrayBuffer;
  if (inl) { const s = atob(inl), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); buf = b.buffer; }
  else { const r = await fetch(`${base}models/athlete.bin`); if (!r.ok) throw new Error("athlete"); buf = await r.arrayBuffer(); }
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { scale: number; grip: Athlete["grip"]; parts: { name: string; verts: number; index: number }[] };
  let o = 4 + n; const u = { m: { value: 0 }, heat: { value: 0 }, gold: { value: 0 }, time: { value: 0 } }, out: Record<string, THREE.Mesh> = {};
  const take = (bytes: number) => { const at = o; o += bytes + ((4 - (bytes % 4)) % 4); return at; };
  for (const p of head.parts) {
    const g = new THREE.BufferGeometry(), sc = head.scale;
    ["position", "pB", "pC"].forEach((k) => { const src = new Int16Array(buf, take(p.verts * 6), p.verts * 3), f = new Float32Array(src.length); for (let i = 0; i < f.length; i++) f[i] = (src[i] / 32767) * sc; g.setAttribute(k, new THREE.BufferAttribute(f, 3)); });
    ["normal", "nB", "nC"].forEach((k) => g.setAttribute(k, new THREE.BufferAttribute(new Int8Array(buf, take(p.verts * 4), p.verts * 4), 4, true)));
    g.setAttribute("ao", new THREE.BufferAttribute(new Uint8Array(buf, take(p.verts * 4), p.verts * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, take(p.index * 2), p.index), 1)); g.computeBoundingSphere();
    out[p.name] = new THREE.Mesh(g, material(p.name === "skin", u)); out[p.name].frustumCulled = false;
  }
  return { skin: out.skin, cloth: out.cloth, u, grip: head.grip };
}
const NOISE = /* glsl */ `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mix(mix(mix(h3(i).x,h3(i+vec3(1,0,0)).x,f.x),mix(h3(i+vec3(0,1,0)).x,h3(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(h3(i+vec3(0,0,1)).x,h3(i+vec3(1,0,1)).x,f.x),mix(h3(i+vec3(0,1,1)).x,h3(i+vec3(1,1,1)).x,f.x),f.y),f.z);return a;}
float crack(vec3 x){vec3 p=floor(x),f=fract(x);float a=8.,b=8.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(float(i),float(j),float(k));vec3 r=g+h3(p+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}`;
function material(skin: boolean, u: Athlete["u"]) {
  const m = new THREE.MeshStandardMaterial(skin ? { color: "#4a4540", metalness: 0.82, roughness: 0.42, envMapIntensity: 1.5 } : { color: "#101012", metalness: 0.05, roughness: 0.82, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uM: u.m, uHeat: u.heat, uGold: u.gold, uTime: u.time });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 pB; attribute vec3 pC; attribute vec4 nB; attribute vec4 nC; attribute vec4 ao; uniform float uM; varying vec3 vP; varying float vAo; varying float vGrow;`)
      .replace("#include <beginnormal_vertex>", `float k1=clamp(uM,0.,1.),k2=clamp(uM-1.,0.,1.); vec3 objectNormal=normalize(mix(mix(normal,nB.xyz,k1),nC.xyz,k2));`)
      .replace("#include <begin_vertex>", `vec3 transformed=mix(mix(position,pB,k1),pC,k2); vP=position; vAo=mix(ao.x,ao.y,clamp(uM*.5,0.,1.)); vGrow=length(pC-position);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vP; varying float vAo; varying float vGrow; uniform float uHeat; uniform float uGold; uniform float uTime; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float oc=mix(.18,1.,smoothstep(0.,.85,vAo)); ${skin ? `
float g1=vn(vP*2.2),g2=vn(vP*9.),g3=vn(vP*34.); vec3 wp=vP+.35*vec3(vn(vP*1.7),vn(vP*1.7+9.),vn(vP*1.7+17.));
float c1=crack(wp*.62),c2=crack(wp*1.7+5.); float reach=smoothstep(.0,.6,uHeat*1.35-.7*g1+.22*vGrow-.12);
float vein=(1.-smoothstep(.0,.045+.05*uHeat,c1))*reach+(1.-smoothstep(0.,.05,c2))*.45*reach*smoothstep(.45,.9,uHeat);
diffuseColor.rgb*=mix(.55,1.25,g1*.6+g2*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.19,.085),smoothstep(.62,.8,vn(vP*1.3+3.))*.4*(1.-uGold));
float seam=(1.-smoothstep(.0,.035,c1))*uGold; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.60,.10),seam);` : `float vein=0.,g2=vn(vP*60.),g3=g2,seam=0.; diffuseColor.rgb*=.8+.4*g2;`} diffuseColor.rgb*=oc;`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor=roughness*mix(.72,1.3,${skin ? "g2*.6+g3*.4" : "g2"}); roughnessFactor=mix(roughnessFactor,.24,seam);`)
      .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance+=vec3(1.9,.70,.05)*vein*uHeat*(1.05+.25*sin(uTime*5.+vP.y*2.));`)
      .replace("#include <aomap_fragment>", `reflectedLight.indirectSpecular*=oc; reflectedLight.indirectDiffuse*=oc;`);
    if (skin) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 q=vP*14.; float e=.08; float h0=vn(q)+.5*vn(q*2.6); vec3 gr=vec3(vn(q+vec3(e,0,0))+.5*vn((q+vec3(e,0,0))*2.6)-h0,vn(q+vec3(0,e,0))+.5*vn((q+vec3(0,e,0))*2.6)-h0,vn(q+vec3(0,0,e))+.5*vn((q+vec3(0,0,e))*2.6)-h0)/e; normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*.055); }`);
  };
  m.customProgramCacheKey = () => (skin ? "as-skin" : "as-cloth"); return m;
}
