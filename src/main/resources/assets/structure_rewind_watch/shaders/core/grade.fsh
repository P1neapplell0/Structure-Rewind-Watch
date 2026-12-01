#version 150
in vec2 uv; out vec4 o;
uniform float uRelease; uniform sampler2D uC; uniform vec2 uRes, uSun;
uniform float uAsp, uTime, uBloom, uShaft, uDesat, uTintAmt, uVig, uGrain, uScan, uFlash, uExposure;
uniform vec3 uTint, uFlashCol;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 bright(vec2 q){ vec3 c = texture(uC, q).rgb; float l = dot(c, vec3(.3, .59, .11)); return c * smoothstep(.92, 1.38, l); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 uv = uv;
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
  o = vec4(mix(max(c, 0.), texture(uC, uv).rgb, uRelease), 1.);
}
