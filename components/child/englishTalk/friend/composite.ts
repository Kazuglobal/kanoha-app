import * as THREE from "three";
import type { FriendPose } from "./motion";
import { portraitPixels } from "./quality";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

const shadeShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D relief;
  uniform vec4 bounds;
  uniform float distanceScale;

  // 奥の面が少し暗くなるように、正射影の深度をモデルの距離に戻して比較する。
  float cover(float z, vec2 uv, vec2 delta) {
    float d = (z - texture2D(relief, uv + delta / bounds.zw).r) * distanceScale;
    float strength = smoothstep(.029 + .34 * length(delta), .082 + 1.23 * length(delta), d);
    return strength * (1. - smoothstep(.42, 1.04, d));
  }

  // 眼鏡のような細い立体の影を複製しない。となりの画素と探す向きを少しずつ変える。
  void main() {
    float z = texture2D(relief,vUv).r;
    if (z > .993) { gl_FragColor = vec4(0.); return; }
    float ao = 0.;
    float seed = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float phi = seed * 3.14159265;
    vec2 ray = vec2(cos(phi),sin(phi));
    vec2 delta = .029 * ray;
    for (int i=0; i<6; i++) {
      ao += cover(z,vUv,delta) + cover(z,vUv,-delta);
      delta = mat2(.557,1.202,-1.202,.557)*delta;
    }
    vec2 penumbra = ray * .024;
    float shade = cover(z,vUv,vec2(-.052,.112) - penumbra) +
                  cover(z,vUv,vec2(-.042,.056) + penumbra) +
                  cover(z,vUv,vec2(.029,.085) - penumbra.yx) +
                  cover(z,vUv,vec2(-.13,.203) + penumbra.yx * 1.8);
    gl_FragColor = vec4(.101 * ao + .135 * shade, 0., 0., 1.);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D room;
  uniform sampler2D figure;
  uniform sampler2D shadeMap;
  uniform vec4 stage;
  uniform vec4 bounds;
  uniform float size;
  uniform float altitude;
  uniform vec2 blur;
  uniform vec2 stepAndTurn;
  uniform float defocus;

  vec3 surface(vec2 uv, vec3 albedo) {
    float shade = texture2D(shadeMap,uv).r * 2.;
    shade += texture2D(shadeMap,uv+blur).r + texture2D(shadeMap,uv-blur).r;
    vec2 other = vec2(blur.x, -blur.y);
    shade += texture2D(shadeMap,uv+other).r + texture2D(shadeMap,uv-other).r;
    return albedo * exp(-vec3(.82,1.05,1.09) * (shade/6.));
  }

  float oval(vec2 p, vec2 r) {
    vec2 q = p / r;
    return exp(-dot(q,q));
  }
  float floorShadow(vec2 p) {
    float lift = clamp(altitude * 2.9,0.,1.);
    float castShadow = .245 * oval(p - vec2(.15,.058),vec2(.77,.108 + .043*lift));
    float center = .29 * oval(p - vec2(0.,.018),vec2(.49,.059 + .085*lift));
    vec2 offset = vec2(.193*cos(stepAndTurn.y),.041*sin(stepAndTurn.y));
    float toe = oval(p-offset,vec2(.166,.039))*clamp(1.-stepAndTurn.x*1.8,0.,1.);
    toe += oval(p+offset,vec2(.166,.039))*clamp(1.+stepAndTurn.x*1.8,0.,1.);
    return castShadow + (1.-lift) * (center + .47*toe);
  }

  void main() {
    vec2 p = (vUv*stage.xy-stage.zw) / size;
    vec2 uv = (p-bounds.xy) / bounds.zw;
    float distance = length((vUv-vec2(.45,.51))*vec2(.95,1.18));
    float level = max(0.,defocus + smoothstep(.06,.8,distance)*.84);
    vec3 world = textureLod(room,vUv,level).rgb;
    world *= 1. - .27*smoothstep(.3,.94,distance);
    if (p.y<.65 && abs(p.x)<2.) world *= 1.-vec3(.57,.79,.73)*floorShadow(p);
    if (min(uv.x,uv.y)>0. && max(uv.x,uv.y)<1.) {
      vec4 front = texture2D(figure,uv);
      if (front.a > .001) {
        vec3 color = surface(uv,front.rgb);
        world = world*(1.-front.a) + color;
      }
    }
    gl_FragColor = vec4(world,1.);
    #include <colorspace_fragment>
  }
`;

/** 人物の狭い範囲だけ深度を計算。背景はリサイズまで同じテクスチャを使う。 */
export function createPortrait(renderer: THREE.WebGLRenderer, room: THREE.Texture) {
  const stage = new THREE.Scene();
  const bounds = new THREE.Vector4(-1.904, -0.18, 3.808, 4.77);
  const camera = new THREE.OrthographicCamera(bounds.x, bounds.x + bounds.z, bounds.y + bounds.w, bounds.y, 0.2, 9.2);
  camera.position.z = 4.7;
  let full = 1, near = 1, dpr = 1;
  const samples = Math.min(4, renderer.capabilities.maxSamples);
  const film = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    samples,
  });
  const shade = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
    shadeMap: { value: shade.texture }, blur: { value: new THREE.Vector2() },
    room: { value: room }, figure: { value: film.texture }, relief: { value: film.depthTexture },
    bounds: { value: bounds }, stage: { value: new THREE.Vector4() }, size: { value: 1 }, altitude: { value: 0 },
    distanceScale: { value: camera.far - camera.near }, stepAndTurn: { value: new THREE.Vector2() },
    defocus: { value: 0 },
  };
  const shadePass = new THREE.ShaderMaterial({
    vertexShader, fragmentShader: shadeShader, depthTest: false, depthWrite: false,
    uniforms: { relief: uniforms.relief, bounds: uniforms.bounds, distanceScale: uniforms.distanceScale },
  });
  const finishPass = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finishPass);
  screen.frustumCulled = false;
  stage.add(screen);

  function prepare(scale: number, light: boolean) {
    const count = light ? 0 : samples;
    if (count !== film.samples) {
      // 先に古い設定で MSAA の領域を解放。画面と背景の解像度は変えない。
      film.dispose();
      film.samples = count;
    }
    const pixels = portraitPixels(scale, full, near, dpr, light);
    film.setSize(Math.round(pixels * bounds.z), Math.round(pixels * bounds.w));
    // 影を先に小さく描き、合成時にぼかす。拡大してもサンプル数を抑える。
    const density = Math.min(light ? 50 : 69, Math.max(32, pixels * 0.54));
    shade.setSize(Math.round(density * bounds.z), Math.round(density * bounds.w));
    uniforms.blur.value.set(0.88 / shade.width, 0.88 / shade.height);
  }

  return {
    resize(layout: { width: number; height: number; x: number; y: number; size: number; closeSize?: number }, ratio: number) {
      full = layout.size;
      near = layout.closeSize ?? full;
      dpr = ratio;
      uniforms.stage.value.set(layout.width, layout.height, layout.x, layout.y);
      uniforms.defocus.value = Math.min(1.3, 0.32 + 0.59 * Math.log2(Math.max(1, ratio)));
    },
    render(scene: THREE.Scene, pose: FriendPose, scale: number, feet: number, light: boolean) {
      prepare(scale, light);
      uniforms.stage.value.w = feet;
      uniforms.size.value = Math.max(scale, 0.01);
      uniforms.altitude.value = pose.hop;
      uniforms.stepAndTurn.value.set(pose.step, pose.twist);
      renderer.setRenderTarget(film);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      screen.material = shadePass;
      renderer.setRenderTarget(shade);
      renderer.render(stage, camera);
      screen.material = finishPass;
      renderer.setRenderTarget(null);
      renderer.render(stage, camera);
    },
    dispose() {
      shadePass.dispose();
      finishPass.dispose();
      shade.dispose();
      screen.geometry.dispose();
      film.dispose();
    },
  };
}
