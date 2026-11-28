// Shader patch for anything below the waterline: sunlight caustics, colour absorption with depth
// (reds vanish first, as in real seawater) and a faint refraction wobble.
import * as THREE from '../vendor/three.module.min.js';

export const UW = {
  uTime: { value: 0 },
  uDeep: { value: new THREE.Color(0x0a4a52) },
  uSun: { value: 1 },
  uNight: { value: 0 }, // soft moon and promenade light, so the sea life stays visible after dark
};

const VERT_HEAD = /* glsl */`
varying vec3 vUW;
uniform float uTime;
`;

const VERT_BODY = /* glsl */`
#include <project_vertex>
#ifdef USE_INSTANCING
  vUW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
  vUW = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
float uwD = clamp(-vUW.y, 0.0, 8.0);
gl_Position.xy += vec2(sin(vUW.z * 1.7 + uTime * 1.9), cos(vUW.x * 1.3 + uTime * 1.6)) * 0.0016 * uwD * gl_Position.w;
`;

const FRAG_HEAD = /* glsl */`
varying vec3 vUW;
uniform float uTime;
uniform vec3 uDeep;
uniform float uSun;
uniform float uNight;
float uwCaustic(vec2 p, float t) {
  vec2 q = p * 0.42;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    q += vec2(sin(q.y * 1.7 + t * 0.55), cos(q.x * 1.35 - t * 0.47)) * 0.65;
    c += abs(sin(q.x + q.y));
  }
  return pow(max(0.0, 1.0 - c / 3.0 * 1.12), 5.0) * 4.0;
}
`;

const FRAG_BODY = /* glsl */`
float uwDepth = max(-vUW.y, 0.0);
if (uwDepth > 0.0) {
  float cst = uwCaustic(vUW.xz, uTime) * exp(-uwDepth * 0.16) * uSun;
  gl_FragColor.rgb *= 1.0 + cst;
  vec3 absorb = vec3(1.0) - exp(-uwDepth * vec3(0.42, 0.10, 0.075));
  gl_FragColor.rgb += diffuseColor.rgb * uNight * vec3(0.55, 0.72, 1.0) * exp(-uwDepth * 0.1);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uDeep * (0.08 + 0.92 * uSun), clamp(absorb * 0.9, 0.0, 1.0));
}
#include <tonemapping_fragment>
`;

/** Patch a built-in material (Standard / Physical / Lambert) so it renders as if underwater. */
export function underwater(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = UW.uTime;
    shader.uniforms.uDeep = UW.uDeep;
    shader.uniforms.uSun = UW.uSun;
    shader.uniforms.uNight = UW.uNight;
    shader.vertexShader = VERT_HEAD + shader.vertexShader.replace('#include <project_vertex>', VERT_BODY);
    shader.fragmentShader = FRAG_HEAD + shader.fragmentShader.replace('#include <tonemapping_fragment>', FRAG_BODY);
    if (material.userData.patchVertex) shader.vertexShader = material.userData.patchVertex(shader.vertexShader, shader);
  };
  material.customProgramCacheKey = () => 'uw' + (material.userData.patchKey || '');
  return material;
}
