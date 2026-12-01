// 后处理着色器：compose（扭曲/色散/时间残影反馈）→ final（泛光/光束/调色/暗角/颗粒）
GLSL.composeFS = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uScene, uPrev;
uniform float uAsp, uTime, uCA, uBlur, uTear, uTrail, uTrailZoom, uRipR, uRipA, uWarp;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  vec2 uv = vUV, p = (uv - .5) * vec2(uAsp, 1.);
  float d = length(p);
  float ring = exp(-pow((d - uRipR) / .05, 2.));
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
}`;

GLSL.finalFS = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uC; uniform vec2 uRes, uSun;
uniform float uAsp, uTime, uBloom, uShaft, uDesat, uTintAmt, uVig, uGrain, uScan, uFlash, uExposure;
uniform vec3 uTint, uFlashCol;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 bright(vec2 q){ vec3 c = texture(uC, q).rgb; float l = dot(c, vec3(.3, .59, .11)); return c * smoothstep(.95, 1.9, l); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 uv = vUV;
  vec3 c = texture(uC, uv).rgb;
  vec3 b = vec3(0.);
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.39996, r = sqrt(float(i) + .5) / 4.;
    b += bright(uv + vec2(cos(a), sin(a)) * r * .02 * vec2(1. / uAsp, 1.));
  }
  c += b / 16. * uBloom * 1.5;
  if (uShaft > .001) {
    vec3 s = vec3(0.); vec2 dl = (uSun - uv) / 28.; vec2 q = uv; float dec = 1.;
    for (int i = 0; i < 28; i++) { q += dl; s += bright(q) * dec; dec *= .95; }
    c += s / 28. * uShaft * vec3(1., .86, .6) * 1.6;
  }
  float l = dot(c, vec3(.3, .59, .11));
  c = mix(vec3(l), c, 1. - uDesat);
  c = mix(c, c * uTint * 1.25, uTintAmt);
  c = aces(c * uExposure * .92);
  c = mix(c, uFlashCol, uFlash);
  vec2 p = (uv - .5) * vec2(uAsp, 1.);
  c *= 1. - uVig * smoothstep(.35, 1.0, length(p) * 1.15);
  c += (h2(uv * uRes + fract(uTime) * 91.) - .5) * uGrain;
  c *= 1. - uScan * (.5 + .5 * sin(uv.y * uRes.y * 3.14159));
  o = vec4(max(c, 0.), 1.);
}`;
