// Prepares the runner model in src/assets/runner.glb.
//
// The source is the mannequin from Quaternius's Universal Animation
// Library (standard, free edition), which is CC0:
//   https://quaternius.com/packs/universalanimationlibrary.html
// A glTF copy of the same release is mirrored at
//   https://github.com/J-Ponzo/gltf-universal-animation-library
//   (glTF/AnimationLibrary_Godot_Standard.gltf + .bin)
//
// It keeps six of the forty-six clips, drops the finger animation and
// any channel that only repeats the rest pose, recolours the two
// materials to the page's palette, and quantises and meshopt-compresses
// the result: 3.9 MB in, 220 KB out.
//
// The tools are not dependencies of the site, so install them in a
// scratch folder and run the script from there:
//
//   npm i @gltf-transform/core@4 @gltf-transform/functions@4 \
//         @gltf-transform/extensions@4 meshoptimizer
//   node prepare-figure.mjs <AnimationLibrary_Godot_Standard.gltf> <runner.glb>

import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, resample, quantize, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

const [, , input, output] = process.argv;
const KEEP = new Set([
  "Idle_Loop",
  "Jog_Fwd_Loop",
  "Walk_Loop",
  "Crouch_Fwd_Loop",
  "Jump_Loop",
  "Jump_Land",
]);

const srgbToLinear = (c) =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const hex = (h) =>
  [1, 3, 5].map((i) => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255));

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
const root = doc.getRoot();

for (const anim of root.listAnimations()) {
  if (KEEP.has(anim.getName())) continue;
  // Disposing an animation leaves its samplers, and their accessors, alive.
  for (const ch of anim.listChannels()) ch.dispose();
  for (const s of anim.listSamplers()) s.dispose();
  anim.dispose();
}

// At 80px tall the fingers are a pixel or two, so their 30 bones are
// left in a loose rest pose and their channels go. A channel that only
// ever repeats the bone's rest value goes too.
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-4);
let dropped = 0;
for (const anim of root.listAnimations()) {
  for (const ch of anim.listChannels()) {
    const node = ch.getTargetNode();
    const path = ch.getTargetPath();
    const name = node?.getName() ?? "";
    const finger = /f_|thumb/.test(name);
    let constantAtRest = false;
    if (!finger && node && (path === "scale" || path === "translation")) {
      const out = ch.getSampler().getOutput();
      const rest = path === "scale" ? node.getScale() : node.getTranslation();
      constantAtRest = true;
      const el = [];
      for (let i = 0; i < out.getCount(); i++) {
        if (!near(out.getElement(i, el), rest)) {
          constantAtRest = false;
          break;
        }
      }
    }
    if (finger || constantAtRest) {
      ch.getSampler().dispose();
      ch.dispose();
      dropped++;
    }
  }
}
console.log("dropped channels:", dropped);

// The fingers' rest pose is flat. Curl them a little so the hands read
// as relaxed fists in the run rather than open paddles.
for (const node of root.listNodes()) {
  const name = node.getName();
  if (!/f_|thumb/.test(name) || /thumb\.01/.test(name)) continue;
  const [x, y, z, w] = node.getRotation();
  // Rotate about the bone's local X axis by ~50°.
  const a = (50 * Math.PI) / 180 / 2;
  const qx = Math.sin(a), qw = Math.cos(a);
  node.setRotation([
    w * qx + x * qw,
    y * qw + z * qx,
    z * qw - y * qx,
    w * qw - x * qx,
  ]);
}

// The palette: a bone body that sits just under the text colour, so the
// figure never competes with the words, and amber joints, the page's one
// accent.
for (const mat of root.listMaterials()) {
  const name = mat.getName();
  const rgb = name === "M_Joints" ? hex("#D98A3C") : hex("#E6DDCD");
  mat.setBaseColorFactor([...rgb, 1]);
  mat.setRoughnessFactor(name === "M_Joints" ? 0.42 : 0.62);
  mat.setMetallicFactor(0);
  mat.setDoubleSided(false);
}

// No textures, so the UVs are dead weight.
for (const mesh of root.listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    prim.setAttribute("TEXCOORD_0", null);
    prim.setAttribute("TEXCOORD_1", null);
  }
}

// Accessors left behind by the dropped clips and channels.
const sweep = () => {
  let n = 0;
  for (const acc of root.listAccessors()) {
    if (acc.listParents().every((p) => p.propertyType === "Root")) {
      acc.dispose();
      n++;
    }
  }
  return n;
};
console.log("orphans:", sweep());

await doc.transform(resample({ tolerance: 5e-4 }), dedup());
console.log("orphans after resample:", sweep());
await doc.transform(prune());
console.log("accessors:", root.listAccessors().length);
await doc.transform(
  quantize(),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);

await io.write(output, doc);
console.log(
  "clips:",
  root.listAnimations().map((a) => a.getName()).join(", "),
);
