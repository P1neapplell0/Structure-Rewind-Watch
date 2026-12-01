#version 150
in vec2 uv; out vec4 o;
uniform sampler2D uScene, uPrev;
uniform float uAsp, uTime, uCA, uBlur, uTear, uTrail, uTrailZoom, uRipR, uRipA, uWarp;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  vec2 uv = uv, p = (uv - .5) * vec2(uAsp, 1.);
  float d = length(p);
  float ring = exp(-pow(abs(d - uRipR) / .05, 2.));
  uv += normalize(p + 1e-5) / vec2(uAsp, 1.) * ring * uRipA * sin((d - uRipR) * 70.);
  uv = .5 + (uv - .5) * (1. - uWarp * smoothstep(.0, .9, d));
  float band = floor(uv.y * 42. + floor(uTime * 16.) * 3.7);
  if (h1(band) > .86) uv.x += (h1(band + 1.) - .5) * uTear;
  vec2 dir = (vec2(.5) - uv) * uBlur;
  vec3 c = vec3(0.); float w = 0.;
  for (int i = 0; i < 12; i++) {
    float t = float(i) / 12.;
    vec2 q = uv + dir * t, off = (q - .5) * uCA;
    c += vec3(texture(uScene, q + off).r, texture(uScene, q).g, texture(uScene, q - off).b); w += 1.;
  }
  c /= w;
  vec3 prev = texture(uPrev, (uv - .5) * uTrailZoom + .5).rgb * uTrail;
  c = max(c, prev);
  o = vec4(c, 1.);
}
