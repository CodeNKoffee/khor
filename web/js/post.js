// Camera finish: bloom for bright lights, filmic tone mapping, then a gentle lens + sensor look
// (vignette, slight colour fringing at the edges, fine grain) so it reads as a photo, not a render.
import * as THREE from '../vendor/three.module.min.js';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '../vendor/jsm/postprocessing/ShaderPass.js';

const LensShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    dim: { value: 1 },
    grain: { value: 0.035 },
    resolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float time, dim, grain;
    uniform vec2 resolution;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      vec2 shift = c * r2 * 0.006;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + shift).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - shift).b;
      // gentle grade: a touch of warmth in highlights, cooler shadows
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, col * vec3(1.03, 1.0, 0.96), smoothstep(0.4, 1.0, l));
      col = mix(col, col * vec3(0.97, 1.0, 1.04), 1.0 - smoothstep(0.0, 0.35, l));
      col *= 1.0 - r2 * 0.55;               // vignette
      float n = hash(vUv * resolution + fract(time) * 97.0) - 0.5;
      col += n * grain * (1.0 - l * 0.6);   // sensor grain, stronger in shadows
      gl_FragColor = vec4(col * dim, 1.0);
    }`,
};

export function createPost(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.32, 0.55, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const lens = new ShaderPass(LensShader);
  composer.addPass(lens);

  return {
    composer,
    bloom,
    lens,
    setSize(w, h, pr) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      lens.uniforms.resolution.value.set(w * pr, h * pr);
    },
    render(t, dim) {
      lens.uniforms.time.value = t;
      lens.uniforms.dim.value = dim;
      composer.render();
    },
  };
}
