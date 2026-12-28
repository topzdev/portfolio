// Shrinks the models the 3D desk downloads. Nothing is lost but the finest steps of the head's colours. Run after a sculpt script:
//   bun add --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   node scripts/pack-models.mjs public/desk/head.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
for (const file of process.argv.slice(2)) {
  const model = await io.read(file);
  // His head's colours in 8 bits, stored as sRGB so the dark hair keeps its steps. buildMe.ts turns them back.
  if (file.endsWith("head.glb")) for (const mesh of model.getRoot().listMeshes()) for (const primitive of mesh.listPrimitives()) {
    const colour = primitive.getAttribute("COLOR_0");
    if (colour.getArray() instanceof Uint8Array) continue;
    const packed = new Uint8Array(colour.getCount() * colour.getElementSize()), one = [];
    for (let i = 0; i < colour.getCount(); i++) colour.getElement(i, one).forEach((value, k) => {
      const encoded = k === 3 ? value : value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
      packed[i * one.length + k] = Math.round(encoded * 255);
    });
    colour.setArray(packed).setNormalized(true);
  }
  await model.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  model.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(file, model);
}
