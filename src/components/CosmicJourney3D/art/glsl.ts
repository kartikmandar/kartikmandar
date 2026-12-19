// src/components/CosmicJourney3D/art/glsl.ts
// Shared GLSL snippets for the art kit.

/** Value noise + fbm. hash13 follows the "Hash without Sine" pattern (Dave Hoskins, MIT). */
export const NOISE_GLSL = /* glsl */ `
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash13(i);
  float b = hash13(i + vec3(1.0, 0.0, 0.0));
  float c = hash13(i + vec3(0.0, 1.0, 0.0));
  float d = hash13(i + vec3(1.0, 1.0, 0.0));
  float e = hash13(i + vec3(0.0, 0.0, 1.0));
  float g = hash13(i + vec3(1.0, 0.0, 1.0));
  float h = hash13(i + vec3(0.0, 1.0, 1.0));
  float k = hash13(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return v;
}
`

/** Instancing-aware position/normal transform for custom ShaderMaterials. */
export const INSTANCED_VERTEX_GLSL = /* glsl */ `
vec4 instancedPosition(vec3 p) {
  vec4 local = vec4(p, 1.0);
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
  #endif
  return local;
}
vec3 instancedNormal(vec3 n) {
  #ifdef USE_INSTANCING
    n = mat3(instanceMatrix) * n;
  #endif
  return n;
}
`

/** Resolved photosphere. Bounded shear keeps the lanes from aliasing after a long hold.
 * Filter out unresolved cells at the limb and as the camera pulls back. Requires NOISE_GLSL. */
export const PHOTOSPHERE_GLSL = /* glsl */ `
float photosphere(vec3 n, float time, float scale) {
  float a = 0.051 * time - n.y * n.y * 0.32 * sin(time * 0.045);
  vec2 xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * n.xz;
  vec3 q = vec3(xz.x, n.y, xz.y) * scale;
  float footprint = length(fwidth(q));
  float cells = fbm(q + vec3(0.0, time * 0.04, time * 0.025));
  float eddy = vnoise(q * 3.2 + cells * 1.8 - time * 0.055);
  float small = vnoise(q * 10.0 + 2.4 * eddy + vec3(time * 0.08, 0.0, 0.0));
  float lane = smoothstep(0.04, 0.23, abs(small - 0.48));
  float granules = mix(lane - 0.52, 0.0, smoothstep(0.035, 0.12, footprint));
  float faculae = smoothstep(0.53, 0.81, cells + 0.21 * (eddy - 0.5));
  return 0.64 + 0.66 * smoothstep(0.24, 0.73, cells) + 0.25 * faculae + 0.36 * granules;
}
`

/** Two overlapping parcels of gas. Each follows a circular orbit for a finite
 * lifetime, fading to zero before its shear resets. No polar texture seam. */
export const ORBITAL_GLSL = /* glsl */ `
float parcel(vec2 unit, float radius, float omega, float phase) {
  float angle = (fract(phase) - 0.5) * 7.0 * omega;
  vec2 q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * unit;
  float warp = vnoise(vec3(q * 3.0, radius * 6.0 + floor(phase) * 11.0));
  return fbm(vec3(q * 5.2 + warp, radius * 19.0 + 1.3 * warp));
}
float orbitalGas(vec2 p, float r, float omega, float clock) {
  float phase = clock / 7.0;
  float w = 0.5 - 0.5 * cos(6.2831853 * phase);
  float gas = mix(parcel(p/r, r, omega, phase + 0.5), parcel(p/r, r, omega, phase), w);
  return exp(3.1 * (gas - 0.5));
}
`
