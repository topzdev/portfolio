import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, ShaderMaterial, SkinnedMesh, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
  type Material, type Object3D,
} from "three";

/* His own flight armour: glossy red plates over a graphite suit, with gold and small blue lights. The model stands with its arms out, and all sizes here are in metres as it stands. */
const [RED, GOLD, SUIT, LIGHT] = ["#a50d16", "#e0a53c", "#22262c", "#bfe6ff"];

/** What is a plate on each piece of his clothes, per pixel, so that it bends with him. `lay` puts a plate over what is there: how far a spot is inside it, and what it is made of. `cut` is a box with cut corners. `p` is where the spot is, on his left. */
const PIECES: Record<string, string> = {
  cloth_black: /* glsl */ `
    if (p.x > 0.2 && p.y > 1.36) {
      lay(box(p.x, 0.17, 0.268), RED);
      lay(box(p.x + p.z * 0.25, 0.274, 0.33), RED);
      lay(box(p.x + p.z * 0.25, 0.336, 0.42), RED);
      lay(box(p.x, 0.388, 0.42), GOLD);
    } else {
      float y = p.y - p.x * 0.45;
      if (p.z < 0.0) lay(p.y - 1.2, RED);
      lay(min(box(y, 1.02, 1.1), p.x - 0.07), RED);
      lay(min(box(y, 1.105, 1.225), p.x - 0.084), RED);
      if (p.z > 0.0) {
        for (int row = 0; row < 3; row++) { float top = 1.262 - float(row) * 0.06; lay(min(box(p.y - p.x * 0.3, top - 0.056, top), (0.078 - float(row) * 0.008 - p.x) * 0.9), RED); }
        lay(min(min(p.y - 1.272 - p.x * 0.22, 1.6 - p.y), 0.23 - p.x), RED);
        lay(cut(p.xy, vec2(0.128, 1.462), vec2(0.017, 0.05), 0.5), GOLD);
        lay(cut(p.xy, vec2(0.132, 1.268), vec2(0.046, 0.021), 0.35), GOLD);
        lay(cut(p.xy, vec2(0.118, 1.263), vec2(0.015, 0.0085), 0.35), BLUE);
        lay(min(1.062 - p.y, 0.05 + (p.y - 0.9) * 0.12 - p.x), RED);
        lay(cut(p.xy, vec2(0.094, 1.0), vec2(0.021, 0.072), -0.28), GOLD);
        lay(cut(p.xy, vec2(0.097, 1.012), vec2(0.008, 0.017), -0.28), BLUE);
      }
      lay(min(1.02 - p.y, p.x - 0.135), RED);
    }`,
  skin: /* glsl */ `
    lay(box(p.x, 0.515, 0.722), RED);
    if (p.y > 1.52) lay(cut(p.xz, vec2(0.625, -0.02), vec2(0.082, 0.016), 0.06), GOLD);
    if (p.z > 0.0) lay(cut(p.xy, vec2(0.625, 1.508), vec2(0.082, 0.015), 0.06), GOLD);
    if (p.x > 0.728) { tall = 0.25; lay(p.x - 0.734, RED); }`,
  cloth_dark: /* glsl */ `
    float round = atan(p.x - 0.1, p.z - 0.02) * 0.085; // the way round his leg, 0 at its front
    lay(min(box(p.y, 0.605 + max(0.0, 0.1 - p.x) * 1.2, 0.88), max(p.z - 0.02, p.x - 0.13)), RED);
    lay(cut(vec2(round, p.y), vec2(0.096, 0.755), vec2(0.021, 0.1), 0.12), GOLD);
    lay(cut(vec2(round, p.y), vec2(0.093, 0.79), vec2(0.0085, 0.018), 0.12), BLUE);
    lay(box(p.y, 0.135, 0.455 - abs(round) * 0.25), RED);
    lay(min(box(p.y, 0.16, 0.4 - abs(round) * 0.5), 0.034 - abs(round)), RED);
    lay(min(box(p.y, 0.44 + abs(round) * 0.4, 0.59 - abs(round) * 0.4), p.z + 0.02), RED);`,
  leather: "lay(0.02, RED); lay(cut(p.xz, vec2(0.155, 0.12), vec2(0.05, 0.012), 0.0), GOLD);",
  rubber: "lay(-1.0, RED);",
  lace: "lay(0.02, RED);",
};

/** The topz logo, for his chest. */
const drawLogo = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 576;
  const pen = canvas.getContext("2d")!;
  pen.setTransform(0.5, 0, 0, 0.5, 144, 144); // room for its glow
  for (const path of ["M111 68h109v183h76v73h-76v53a20 20 0 0 0 20 20h60v109h-80a109 109 0 0 1-109-109v-73H38v-73h73z", "M306 118h110v110H306z", "M306 251h117l109 119q9 9 0 18L423 506H306l118-127z"]) pen.fill(new Path2D(path));
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
};

const paint = (color: string, more = {}) => new MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08, ...more });

/** Returns what puts it on him for picture `i`, after his pose is set and before it is drawn, or takes it off again (null). */
export function createArmor(me: Object3D) {
  const logo = drawLogo();
  const plated = (piece: string) => {
    const made = paint("#ffffff");
    made.defines = { ...made.defines, [`PIECE_${piece.toUpperCase()}`]: "" };
    made.onBeforeCompile = (shader) => {
      shader.uniforms.logo = { value: logo };
      const plates = /* glsl */ `
        varying vec3 vRest;
        #define RED 0.0
        #define GOLD 1.0
        #define BLUE 2.0
        float d, kind, tall;
        float box(float at, float from, float to) { return min(at - from, to - at); }
        float cut(vec2 at, vec2 middle, vec2 size, float turn) {
          at = abs(mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (at - middle));
          return min(min(size.x - at.x, size.y - at.y), (size.x + size.y - min(size.x, size.y) * 0.8 - at.x - at.y) * 0.7);
        }
        // On both sides of its edge the plates go down into a groove.
        void lay(float inside, float what) {
          if (inside > -0.002) { d = inside; kind = what; }
          else d = min(d, -inside - 0.004);
        }
        void plates(vec3 at) {
          vec3 p = vec3(abs(at.x), at.yz);
          d = -0.02; kind = RED; tall = 1.0;
          ${PIECES[piece]}
        }
        float height(vec3 at) { plates(at); return smoothstep(-0.001, 0.006, d) * 0.008 * tall; }`;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${plates}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vRest = (bindMatrix * vec4(position, 1.0)).xyz;
          transformed += normalize(normal) * height(vRest);`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D logo;\n${plates}`)
        .replace("#include <color_fragment>", /* glsl */ `
          plates(vRest);
          float inside = d, metal = kind;
          float edge = min(fwidth(inside), 0.0012) + 0.0002;
          float on = smoothstep(-edge, edge, inside);
          vec3 color = metal == GOLD ? vec3(0.72, 0.34, 0.05) : metal == BLUE ? vec3(0.0, 0.05, 0.35) : vec3(0.31, 0.004, 0.01);
          diffuseColor.rgb = mix(vec3(0.016, 0.019, 0.025), color, on);
          diffuseColor.rgb *= 1.0 - 0.8 * smoothstep(0.0035, 0.0012, abs(inside + 0.0008));
          float lit = 0.0, halo = 0.0;
          #ifdef PIECE_CLOTH_BLACK
            vec2 spot = (vRest.xy - vec2(0.0, 1.385)) / 0.28 + 0.5;
            if (vRest.z > 0.0 && spot == clamp(spot, 0.0, 1.0)) { lit = texture2D(logo, spot).a; halo = texture2D(logo, spot, 5.0).a; }
          #endif`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.75, 0.32, on);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= on;")
        .replace("#include <emissivemap_fragment>", /* glsl */ `
          totalEmissiveRadiance += vec3(0.0, 0.16, 0.9) * on * float(metal == BLUE);
          totalEmissiveRadiance += mix(vec3(0.03, 0.14, 0.3) * halo, vec3(0.75, 1.15, 1.5), lit);`)
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= on;")
        .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
          {
            plates(vRest);
            float high = smoothstep(-0.002, 0.014, d) * 0.004 * tall; // gentler than the plates are, or it shows as dots
            vec3 right = dFdx(-vViewPosition), up = dFdy(-vViewPosition);
            vec3 a = cross(up, normal), b = cross(normal, right);
            float all = dot(right, a);
            normal = normalize(abs(all) * normal - sign(all) * (dFdx(high) * a + dFdy(high) * b));
          }`)
        .replace("#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = normal;");
    };
    return made;
  };
  const skins: { skin: SkinnedMesh; own: Material; plated: Material }[] = [];
  me.traverse((part) => {
    if (part instanceof SkinnedMesh && PIECES[(part.material as Material).name]) skins.push({ skin: part, own: part.material as Material, plated: plated((part.material as Material).name) });
  });
  const { skeleton } = skins[0].skin;

  const [red, gold, dark, light] = [paint(RED, { metalness: 0.2, specularIntensity: 0.4, clearcoat: 0.15, side: DoubleSide }), paint(GOLD, { side: DoubleSide }), paint(SUIT, { roughness: 0.6, metalness: 0, clearcoat: 0, side: DoubleSide }), new MeshBasicMaterial({ color: LIGHT, toneMapped: false })];
  const parts: Object3D[] = [];
  /** A group that hangs on a bone, in which that bone is where the model has it. */
  const on = (bone: string, ...meshes: Mesh[]) => {
    const index = skeleton.bones.findIndex(({ name }) => name === bone);
    const group = new Group().add(...meshes);
    skeleton.boneInverses[index].decompose(group.position, group.quaternion, group.scale);
    skeleton.bones[index].add(group);
    parts.push(group);
    return group;
  };
  type Spot = [x: number, y: number, z: number];
  const mesh = (shape: BufferGeometry, material: Material, at: Spot = [0, 0, 0], size: Spot = [1, 1, 1], turn: Spot = [0, 0, 0]) => {
    const made = new Mesh(shape, material);
    made.position.set(...at);
    made.scale.set(...size);
    made.rotation.set(...turn);
    made.castShadow = made.receiveShadow = true;
    return made;
  };

  /* The helmet: an egg round his hair, open from his forehead down to under his chin. */
  const [MIDDLE, WIDE, HIGH, LOW, DEEP] = [1.765, 0.174, 0.21, 0.235, 0.19];
  const BOTTOM = 1.585;
  /** A spot on the egg, `x` and `y` of the way to its side and its top, `more` times as big. */
  const egg = (x: number, y: number, more = 1): Vector3 => {
    const up = (y - MIDDLE) / (y > MIDDLE ? HIGH : LOW);
    return new Vector3(x * more, MIDDLE + (y - MIDDLE) * more, DEEP * more * Math.sqrt(Math.max(0, 1 - up * up - (x / WIDE) ** 2)));
  };
  /** Half the width of the opening at a height: straight sides and a round top. */
  const [SIDE, BROW, ROUND] = [0.128, 1.838, 0.07];
  const half = (y: number) => SIDE - ROUND + Math.sqrt(Math.max(0, ROUND ** 2 - Math.max(0, y - BROW + ROUND) ** 2));
  const shell = new SphereGeometry(1, 128, 96);
  {
    const { position } = shell.attributes;
    for (let k = 0; k < position.count; k++) {
      const y = position.getY(k);
      position.setXYZ(k, position.getX(k) * WIDE, MIDDLE + y * (y > 0 ? HIGH : LOW), position.getZ(k) * DEEP);
    }
    // Without the opening and the neck. The rim covers the steps that this leaves.
    const corners = Array.from(shell.index!.array);
    const open = (k: number) => position.getY(k) < BOTTOM || (position.getZ(k) > 0 && position.getY(k) < BROW && Math.abs(position.getX(k)) < half(position.getY(k)));
    shell.setIndex(corners.filter((_, k) => { const from = k - (k % 3); return ![0, 1, 2].every((n) => open(corners[from + n])); }));
    shell.computeVertexNormals();
  }
  const rim = [-1, 1].flatMap((side) => {
    const way = Array.from({ length: 30 }, (_, k) => { const y = BOTTOM + (BROW - BOTTOM) * Math.sin((k / 29) * Math.PI / 2); return egg(side * half(y), y, 1.005); });
    return side < 0 ? way : way.reverse();
  });
  /** The faceplate: what is missing in the egg, but for the chin, flipped up over his forehead. */
  const plateShape = (from: number, to: number, share: number, more: number) => {
    const [at, index, columns, rows] = [[] as number[], [] as number[], 24, 20];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) {
      const y = from + ((to - from) * r) / rows;
      const chin = Math.min(1, 0.55 + (y - 1.62) * 5);
      at.push(...egg((c / columns * 2 - 1) * half(y) * share * chin, y, more).toArray());
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) { const k = r * (columns + 1) + c; index.push(k, k + 1, k + columns + 1, k + 1, k + columns + 2, k + columns + 1); }
    const shape = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(at, 3)).setIndex(index);
    shape.computeVertexNormals();
    return shape.translate(0, -MIDDLE, 0);
  };
  const visor = new Group().add(mesh(plateShape(1.62, BROW, 0.9, 1.17), gold), mesh(plateShape(1.62, BROW, 0.94, 1.145), dark));
  visor.position.y = MIDDLE;
  visor.rotation.x = -0.92;
  const helmet = on("head",
    mesh(shell, red),
    mesh(new TubeGeometry(new CatmullRomCurve3(rim), 120, 0.0075, 10), gold),
    ...[-1, 1].flatMap((side) => [
      mesh(new CylinderGeometry(0.044, 0.05, 0.03, 40), red, [side * 0.178, MIDDLE - 0.005, 0], [1, 1, 1], [0, 0, side * -Math.PI / 2]),
      mesh(new CylinderGeometry(0.02, 0.02, 0.036, 32), light, [side * 0.18, MIDDLE - 0.005, 0], [1, 1, 1], [0, 0, Math.PI / 2]),
    ]),
  );
  helmet.add(visor);
  helmet.traverse((part) => { part.castShadow = false; }); // his face stays bright

  on("neck", mesh(new CylinderGeometry(0.078, 0.1, 0.1, 48, 1, true), dark, [0, 1.535, 0.0]));
  on("upperChest", mesh(new TorusGeometry(0.098, 0.014, 16, 48), red, [0, 1.503, 0.004], [1.05, 1, 1], [Math.PI / 2 + 0.2, 0, 0]));

  /* The glow: a flat flame that faces the visitor. */
  const flames = [["L", 0.2], ["R", 0.7]].map(([end, phase]) => {
    const flame = new Mesh(new PlaneGeometry(1, 1).translate(0, -0.5, 0), new ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide,
      uniforms: { power: { value: 1 } },
      vertexShader: "varying vec2 at; void main() { at = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 at;
        uniform float power;
        void main() {
          float wide = mix(0.55, 0.12, at.y);
          float body = exp(-pow(at.x / wide, 2.0) * 1.6) * smoothstep(1.0, 0.25, at.y);
          float core = exp(-pow(at.x / (wide * 0.5), 2.0) * 1.6) * smoothstep(0.75, 0.0, at.y);
          gl_FragColor = vec4(mix(vec3(0.05, 0.55, 0.95), vec3(0.93, 0.98, 1.0), core), body * 0.92 * power * smoothstep(1.0, 0.8, abs(at.x)));
        }`,
    }));
    flame.visible = false;
    flame.renderOrder = 5;
    return { flame, end: end as string, phase: phase as number };
  });

  return (i: number | null) => {
    for (const { skin, own, plated } of skins) skin.material = i === null ? own : plated;
    for (const part of parts) part.visible = i !== null;
    for (const { flame, end, phase } of flames) {
      const power = i === null ? 0 : [0, 0.45, 0.9][i] ?? 1;
      flame.visible = power > 0;
      if (!flame.visible) continue;
      me.parent!.add(flame);
      me.updateMatrixWorld(true);
      const [foot, toes] = ["foot", "toes"].map((bone) => me.getObjectByName(`${bone}${end}`)!.getWorldPosition(new Vector3()));
      const beat = i! < 3 ? 0 : Math.sin(((i! - 3) / 8) * Math.PI * 4 + phase * 9);
      // From behind the sole, and never past the bottom of the picture.
      flame.position.copy(toes).lerp(foot, 0.35).setZ(foot.z - 0.05);
      flame.scale.set(0.19, Math.min(flame.position.y + 0.035, 0.3 + beat * 0.03), 1);
      (flame.material as ShaderMaterial).uniforms.power.value = power;
    }
  };
}
