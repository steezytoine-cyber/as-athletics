// Turns the Blender exports into light web files: geometry in .glb, textures as .webp beside it
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS, KHRMeshQuantization } from "@gltf-transform/extensions"; import { weld, dedup, prune, quantize } from "@gltf-transform/functions"; import sharp from "sharp"; import { statSync } from "node:fs";
const [src, out, ...names] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const n of names) {
  const d = await io.read(`${src}/${n}.glb`), m = d.getRoot().listMaterials()[0], size = n === "barbell" ? 1024 : 2048;
  const save = async (t, k, q) => { await sharp(Buffer.from(t.getImage())).resize(size, size).webp({ quality: q, smartSubsample: true }).toFile(`${out}/${n}-${k}.webp`); };
  await save(m.getBaseColorTexture(), "color", 82); await save(m.getMetallicRoughnessTexture(), "orm", 78); await save(m.getNormalTexture(), "normal", 86);
  m.setBaseColorTexture(null).setMetallicRoughnessTexture(null).setNormalTexture(null).setOcclusionTexture(null);
  d.createExtension(KHRMeshQuantization); await d.transform(dedup(), weld(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 13 }), prune({ keepAttributes: true }));
  await io.write(`${out}/${n}.glb`, d); console.log(n, ["", "-color", "-orm", "-normal"].map((k) => `${k || "geometry"} ${Math.round(statSync(`${out}/${n}${k}${k ? ".webp" : ".glb"}`).size / 1024)}KB`).join("  "));
}
