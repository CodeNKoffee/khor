// Reflective sea surface. The planar-mirror technique is adapted from three.js examples/objects/Water.js
// (MIT, Slayvin / Jonas Wagner); the shading is rewritten for a clear, shallow Gulf look:
// you see the sand and fish close by, and the skyline mirrored further out.
import * as THREE from '../vendor/three.module.min.js';

const vertexShader = /* glsl */`
uniform mat4 textureMatrix;
varying vec4 mirrorCoord;
varying vec3 worldPos;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  worldPos = wp.xyz;
  mirrorCoord = textureMatrix * wp;
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}`;

const fragmentShader = /* glsl */`
uniform sampler2D mirrorSampler;
uniform sampler2D normalSampler;
uniform float time;
uniform vec3 sunColor;
uniform vec3 sunDirection;
uniform vec3 eye;
uniform vec3 shallowColor;
uniform vec3 deepColor;
uniform float daylight;
uniform float choppiness;
uniform vec4 ripples[8];
varying vec4 mirrorCoord;
varying vec3 worldPos;
#include <common>
#include <logdepthbuf_pars_fragment>

vec3 sampleN(vec2 uv) { return texture2D(normalSampler, uv).rgb * 2.0 - 1.0; }

vec2 rippleGrad(vec2 p) {
  vec2 g = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 r = ripples[i];
    float age = time - r.z;
    if (age < 0.0 || age > 5.0) continue;
    vec2 d = p - r.xy;
    float dist = length(d) + 0.001;
    float front = age * 1.7;
    float env = exp(-pow((dist - front) * 1.3, 2.0)) * (1.0 - age / 5.0) * r.w / (1.0 + dist * 0.5);
    g += d / dist * cos(dist * 7.5 - age * 11.0) * env;
  }
  return g;
}

void main() {
  #include <logdepthbuf_fragment>
  vec2 p = worldPos.xz;
  vec3 t = sampleN(p / 6.5 + vec2(time / 29.0, time / 41.0))
         + sampleN(p / 10.5 - vec2(time / 39.0, -time / 33.0))
         + sampleN(p / 41.0 + vec2(time / 97.0, time / 83.0)) * 1.3
         + sampleN(p / 2.1 + vec2(-time / 11.0, time / 15.0)) * 0.45;
  vec3 toEye = eye - worldPos;
  float dist = length(toEye);
  vec3 e = toEye / dist;
  float chop = choppiness * smoothstep(4.0, 40.0, dist + 6.0) / (1.0 + dist * 0.0015);
  vec3 n = normalize(vec3(t.x * chop, t.z, t.y * chop));
  vec2 rg = rippleGrad(p);
  n = normalize(n + vec3(rg.x, 0.0, rg.y) * 0.9);

  float cosT = max(dot(e, n), 0.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);

  vec2 distortion = n.xz * (0.0015 + 4.0 / (dist + 40.0)) * 0.6;
  vec3 reflection = texture2D(mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion).rgb;

  vec3 h = normalize(sunDirection + e);
  float spec = pow(max(dot(n, h), 0.0), 700.0) * 14.0 + pow(max(dot(n, h), 0.0), 90.0) * 0.25;

  float depthMix = smoothstep(6.0, 160.0, dist);
  vec3 body = mix(shallowColor, deepColor, depthMix) * (0.06 + 0.94 * daylight);
  // light scattered up from the sandy bottom where the water is shallow and you look down into it
  body *= 0.75 + 0.5 * cosT * (1.0 - depthMix);

  vec3 color = mix(body, reflection, fresnel) + sunColor * spec * daylight;
  float alpha = mix(0.22, 1.0, fresnel);
  alpha = max(alpha, smoothstep(30.0, 180.0, dist));
  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Sea extends THREE.Mesh {
  constructor(normalMap, { size = 30000 } = {}) {
    const geometry = new THREE.PlaneGeometry(size, size);
    geometry.rotateX(-Math.PI / 2);
    super(geometry);

    this.renderTarget = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType });
    this.textureMatrix = new THREE.Matrix4();
    this.mirrorCamera = new THREE.PerspectiveCamera();
    this.ripples = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -100, 0));
    this.rippleIndex = 0;

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        mirrorSampler: { value: this.renderTarget.texture },
        normalSampler: { value: normalMap },
        textureMatrix: { value: this.textureMatrix },
        time: { value: 0 },
        sunColor: { value: new THREE.Color(1, 0.95, 0.85) },
        sunDirection: { value: new THREE.Vector3(0, 1, 0) },
        eye: { value: new THREE.Vector3() },
        shallowColor: { value: new THREE.Color(0x2b968f) },
        deepColor: { value: new THREE.Color(0x0b3f4f) },
        daylight: { value: 1 },
        choppiness: { value: 1.4 },
        ripples: { value: this.ripples },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    });
    this.renderOrder = 10;
    this.frustumCulled = false;

    const mirrorPlane = new THREE.Plane(), normal = new THREE.Vector3(0, 1, 0);
    const mirrorPos = new THREE.Vector3(), camPos = new THREE.Vector3(), rot = new THREE.Matrix4();
    const lookAt = new THREE.Vector3(), clipPlane = new THREE.Vector4(), view = new THREE.Vector3();
    const target = new THREE.Vector3(), q = new THREE.Vector4();
    const mirrorCamera = this.mirrorCamera, textureMatrix = this.textureMatrix, rt = this.renderTarget;

    this.onBeforeRender = (renderer, scene, camera) => {
      mirrorPos.setFromMatrixPosition(this.matrixWorld);
      camPos.setFromMatrixPosition(camera.matrixWorld);
      view.subVectors(mirrorPos, camPos);
      if (view.dot(normal) > 0) return;
      view.reflect(normal).negate().add(mirrorPos);
      rot.extractRotation(camera.matrixWorld);
      lookAt.set(0, 0, -1).applyMatrix4(rot).add(camPos);
      target.subVectors(mirrorPos, lookAt).reflect(normal).negate().add(mirrorPos);
      mirrorCamera.position.copy(view);
      mirrorCamera.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
      mirrorCamera.lookAt(target);
      mirrorCamera.far = camera.far;
      mirrorCamera.updateMatrixWorld();
      mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);

      textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      textureMatrix.multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);

      mirrorPlane.setFromNormalAndCoplanarPoint(normal, mirrorPos).applyMatrix4(mirrorCamera.matrixWorldInverse);
      clipPlane.set(mirrorPlane.normal.x, mirrorPlane.normal.y, mirrorPlane.normal.z, mirrorPlane.constant);
      const pm = mirrorCamera.projectionMatrix.elements;
      q.x = (Math.sign(clipPlane.x) + pm[8]) / pm[0];
      q.y = (Math.sign(clipPlane.y) + pm[9]) / pm[5];
      q.z = -1;
      q.w = (1 + pm[10]) / pm[14];
      clipPlane.multiplyScalar(2 / clipPlane.dot(q));
      pm[2] = clipPlane.x; pm[6] = clipPlane.y; pm[10] = clipPlane.z + 1; pm[14] = clipPlane.w;

      this.material.uniforms.eye.value.copy(camPos);
      const current = renderer.getRenderTarget();
      this.visible = false;
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      if (renderer.autoClear === false) renderer.clear();
      renderer.render(scene, mirrorCamera);
      this.visible = true;
      renderer.setRenderTarget(current);
    };
  }

  setSize(w, h) {
    this.renderTarget.setSize(Math.max(256, Math.round(w)), Math.max(256, Math.round(h)));
  }

  addRipple(x, z, strength, time) {
    this.ripples[this.rippleIndex].set(x, z, time, strength);
    this.rippleIndex = (this.rippleIndex + 1) % this.ripples.length;
  }
}
