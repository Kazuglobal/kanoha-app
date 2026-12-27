import * as THREE from "three";

/** 布、髪、肌、小物で同じライトを使い、つやの広さと色を変える。 */
export const Finish = {
  cotton: 0, skin: 1, face: 2, hair: 3, satin: 4, enamel: 5, metal: 6, stitch: 7, accent: 8,
} as const;

export type Swatch = { color: string; finish: number };
export type Paint = string | Swatch;
export const skinTone = (color: string): Swatch => ({ color, finish: Finish.skin });
export const hairTone = (color: string): Swatch => ({ color, finish: Finish.hair });
export const gloss = (color: string): Swatch => ({ color, finish: Finish.enamel });
export const satin = (color: string): Swatch => ({ color, finish: Finish.satin });
export const metal = (color: string): Swatch => ({ color, finish: Finish.metal });
export const accent: Swatch = { color: "#ffffff", finish: Finish.accent };

const vertexShader = /* glsl */ `
  attribute float finish;
  uniform vec2 expression;
  varying vec3 vNormal;
  varying vec3 vTint;
  varying vec2 vUv;
  varying float vFinish;

  void main() {
    vTint = color;
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    vFinish = finish;
    vec3 p = position;
    if (abs(finish - 2.) < .4) {
      // 顔のメッシュの下あごを音に合わせて下げ、笑うとほおを少し持ち上げる。
      float front = smoothstep(-.49, .35, p.z);
      float jaw = smoothstep(.25, .76, -p.y) * front;
      float cheek = smoothstep(.17, .43, abs(p.x)) * (1. - smoothstep(.07, .34, abs(p.y + .31))) * front;
      p.y += .024 * expression.y * cheek - .046 * expression.x * jaw;
      p.z += .022 * expression.y * cheek - .014 * expression.x * jaw;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D faceMap;
  uniform vec3 charm;
  uniform float highlight;
  varying vec3 vNormal;
  varying vec3 vTint;
  varying float vFinish;
  varying vec2 vUv;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 tint = vTint;
    bool face = abs(vFinish - 2.) < .4;
    bool skin = face || abs(vFinish - 1.) < .4;
    bool hair = abs(vFinish - 3.) < .4;
    bool metal = abs(vFinish - 6.) < .4;
    bool polished = abs(vFinish - 5.) < .4;
    bool satin = abs(vFinish - 4.) < .4 || vFinish > 7.5;
    if (face) tint = texture2D(faceMap, vUv).rgb;
    if (vFinish > 7.5) tint *= charm;

    // 左上の窓、右後ろの輪郭光、足元からの暖かな照り返し。
    vec3 key = normalize(vec3(-.53,.79,.74));
    float sun = dot(n,key);
    float light = smoothstep(-.72, .86, sun);
    float edge = pow(1.-clamp(n.z,0.,1.), 2.2);
    float back = pow(max(dot(n,normalize(vec3(.85,.52,-.12))),0.), 3.);
    float up = smoothstep(-.8,.82,n.y);
    vec3 shadow = skin ? vec3(.83,.59,.64) : vec3(.565,.523,.67);
    vec3 col = tint * mix(shadow,vec3(1.015,.994,.965), light);
    col += mix(vec3(.082,.041,.042),vec3(.049,.052,.086),up) * (.82-light*.69);
    col += (1.-up)*vec3(.067,.016,.009)*(1.-light);
    float ndh = max(0.,dot(n, normalize(key+vec3(0.,0.,1.))));
    float shine = pow(ndh,skin ? 16. : 24.);
    col += shine * (skin ? .038 : .055) * vec3(1.,.80,.72);

    if (hair) {
      // 同じ毛束の中でも根元を暗く、窓が映り込む帯に細い筋を残す。
      float band = 1.-smoothstep(.03,.26,abs(n.y + n.x*.08 - .43));
      float strand = .88+.12*sin(vUv.x*104.+sin(vUv.y*6.2)*.75);
      col *= mix(.91,1.02,up) * (.94+.06*strand);
      col += vec3(1.,.80,.71)*(.114*band*light*strand + .046*pow(ndh,48.)) * (1.-tint*.64);
      col += vec3(.043,.023,.052)*max(0.,n.y);
    } else if (metal) {
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float window=smoothstep(.13,.22,r.y);
      float glint=pow(max(dot(r,normalize(vec3(-.6,.65,.62))),0.),8.);
      col=col*(.79+window*.39) + vec3(.31,.19,.12)*pow(max(0.,1.-abs(r.y-.09)),18.)
        + vec3(1.,.96,.79)*(.68*glint+.16*edge);
    } else if (polished || satin) {
      col += vec3(1.,.95,.9)*pow(ndh,polished?84.:40.)*(polished?.42:.16);
    }
    vec3 rim=vec3(1.,.82,.58)*(.59*back+.21*edge*up);
    col += rim*(.9-.46*tint);
    if (metal || vFinish > 7.5) col += vec3(.347,.235,.18)*highlight*(.36+.64*ndh);
    col += vec3(.06,.055,.12)*edge*(1.-up);
    if (face) {
      // 白目・瞳・口の色を陰で濁らせない。
      float ink=1.-smoothstep(.20,.44,max(tint.r,max(tint.g,tint.b)));
      col=mix(col,tint,.68*ink+.56*smoothstep(.83,1.,tint.b));
    }
    // ふわりの髪や白いシャツの光も、白飛びせず淡い色を残す。
    float peak = max(col.r,max(col.g,col.b));
    if (peak > .897) col *= (.897+.113*(1.-exp(-8.85*(peak-.897))))/peak;
    gl_FragColor = sRGBTransferEOTF(vec4(clamp(col,0.,1.),1.));
    #include <colorspace_fragment>
  }
`;

export function figurineMaterial() {
  return new THREE.ShaderMaterial({
    vertexColors: true, vertexShader, fragmentShader,
    uniforms: {
      faceMap: { value: null }, charm: { value: new THREE.Color() }, highlight: { value: 0 },
      expression: { value: new THREE.Vector2() },
    },
  });
}

/** 同じ関節に固定したパーツを１回で描く。動く関節の境界をまたいでまとめない。 */
export function fuseParts(parent: THREE.Object3D, material: THREE.ShaderMaterial) {
  const parts: THREE.Mesh[] = [];
  for (const child of parent.children) {
    if (child instanceof THREE.Mesh && child.userData.paint) parts.push(child);
    else if (child.children.length) fuseParts(child, material);
  }
  if (!parts.length) return;
  const total = parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
  const points = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const colors = new Uint8Array(total * 3);
  const surfaces = new Uint8Array(total);
  const uv = new Float32Array(total * 2);
  const indices: number[] = [];
  const vertex = new THREE.Vector3();
  const normal = new THREE.Matrix3();
  const tint = new THREE.Color();
  let offset = 0;
  for (const mesh of parts) {
    const paint: Paint = mesh.userData.paint;
    const finish = typeof paint === "string" ? Finish.cotton : paint.finish;
    tint.set(typeof paint === "string" ? paint : paint.color).convertLinearToSRGB();
    mesh.updateMatrix();
    normal.getNormalMatrix(mesh.matrix);
    const geo = mesh.geometry;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const attrs = geo.attributes;
    const count = attrs.position.count;
    for (let i = 0; i < count; i++) {
      const j = offset + i;
      vertex.fromBufferAttribute(attrs.position, i).applyMatrix4(mesh.matrix).toArray(points, j * 3);
      vertex.fromBufferAttribute(attrs.normal, i).applyNormalMatrix(normal).toArray(normals, j * 3);
      const shade = attrs.shade?.getX(i) ?? 1;
      colors[j * 3] = Math.min(255, Math.round(tint.r * 255 * shade));
      colors[j * 3 + 1] = Math.min(255, Math.round(tint.g * 255 * shade));
      colors[j * 3 + 2] = Math.min(255, Math.round(tint.b * 255 * shade));
      surfaces[j] = finish;
      uv[j * 2] = attrs.uv?.getX(i) ?? 0;
      uv[j * 2 + 1] = attrs.uv?.getY(i) ?? 0;
    }
    for (let i = 0; i < (geo.index?.count ?? count); i++) indices.push(offset + (geo.index?.getX(i) ?? i));
    offset += count;
  }
  const batch = new THREE.BufferGeometry();
  batch.setAttribute("position", new THREE.BufferAttribute(points, 3));
  batch.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  batch.setAttribute("color", new THREE.BufferAttribute(colors, 3, true));
  batch.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  batch.setAttribute("finish", new THREE.BufferAttribute(surfaces, 1));
  batch.setIndex(indices);
  parent.remove(...parts);
  parent.add(new THREE.Mesh(batch, material));
}
