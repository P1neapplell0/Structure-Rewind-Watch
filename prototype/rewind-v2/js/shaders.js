const GLSL = {};

GLSL.voxelVS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV;
layout(location=3) in vec3 iPos; layout(location=4) in vec3 iScale; layout(location=5) in vec3 iCol;
layout(location=6) in vec3 iRot; // x: yaw, y: roll, z: glow
uniform mat4 uVP, uLVP;
out vec3 vN, vCol, vW; out vec2 vUV; out vec4 vLS; out float vGlow;
void main(){
  vec3 p = aP * iScale, n = aN;
  float cy = cos(iRot.x), sy = sin(iRot.x), cz = cos(iRot.y), sz = sin(iRot.y);
  p = vec3(p.x*cz - p.y*sz, p.x*sz + p.y*cz, p.z); n = vec3(n.x*cz - n.y*sz, n.x*sz + n.y*cz, n.z);
  p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy); n = vec3(n.x*cy + n.z*sy, n.y, -n.x*sy + n.z*cy);
  vec3 w = p + iPos;
  vW = w; vN = n; vCol = iCol / 255.; vUV = aUV; vGlow = iRot.z;
  vLS = uLVP * vec4(w + n * .04, 1.);
  gl_Position = uVP * vec4(w, 1.);
}`;

GLSL.voxelFS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vCol, vW; in vec2 vUV; in vec4 vLS; in float vGlow;
uniform sampler2DShadow uShadow;
uniform vec3 uLDir, uLCol, uAmb, uFog, uCam; uniform float uFogK, uCloud;
out vec4 o;
void main(){
  vec3 n = normalize(vN), col = vCol;
  float seam = min(min(vUV.x, 1.-vUV.x), min(vUV.y, 1.-vUV.y));
  col *= mix(.8, 1., smoothstep(0., .05, seam)) * mix(1., 1., uCloud);
  float sh = 1.;
  if (uCloud < .5) {
    vec3 ls = vLS.xyz / vLS.w * .5 + .5; sh = 0.;
    vec2 ts = vec2(1.) / vec2(textureSize(uShadow, 0));
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) sh += texture(uShadow, vec3(ls.xy + vec2(x, y) * ts, ls.z - .0012));
    sh /= 9.; if (ls.x < 0. || ls.x > 1. || ls.y < 0. || ls.y > 1.) sh = 1.;
  }
  float hemi = .62 + .38 * (n.y * .5 + .5);
  float dif = max(dot(n, uLDir), 0.);
  vec3 lit = uAmb * hemi + uLCol * dif * sh;
  if (uCloud > .5) lit = uAmb * 1.5 + uLCol * .35;
  vec3 c = col * lit + vec3(1., .82, .45) * vGlow * .9;
  float fog = 1. - exp(-length(vW - uCam) * uFogK);
  o = vec4(mix(c, uFog, fog), 1.);
}`;

GLSL.shadowVS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=3) in vec3 iPos; layout(location=4) in vec3 iScale; layout(location=6) in vec3 iRot;
uniform mat4 uLVP;
void main(){
  vec3 p = aP * iScale;
  float cy = cos(iRot.x), sy = sin(iRot.x), cz = cos(iRot.y), sz = sin(iRot.y);
  p = vec3(p.x*cz - p.y*sz, p.x*sz + p.y*cz, p.z); p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy);
  gl_Position = uLVP * vec4(p + iPos, 1.);
}`;
GLSL.shadowFS = `#version 300 es
precision mediump float; void main(){}`;

GLSL.quadVS = `#version 300 es
layout(location=0) in vec2 aP; out vec2 vUV;
void main(){ vUV = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }`;

GLSL.skyFS = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform vec3 uR, uU, uF, uSun, uMoon, uTop, uBot, uSunCol; uniform float uTanY, uAsp, uNight;
float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 body(vec3 r, vec3 d, float size, vec3 col, float halo){
  float s = dot(r, d); if (s < 0.) return vec3(0.);
  vec3 sr = normalize(cross(vec3(0., 1., 0.), d)), su = cross(d, sr);
  float sq = 1. - smoothstep(size * .92, size, max(abs(dot(r, sr)), abs(dot(r, su))));
  return col * sq + col * (exp(-(1. - s) * 38.) * .45 + exp(-(1. - s) * 7.) * .22) * halo;
}
void main(){
  vec2 q = vUV * 2. - 1.;
  vec3 r = normalize(uF + q.x * uAsp * uTanY * uR + q.y * uTanY * uU);
  float hh = clamp(r.y, 0., 1.);
  vec3 c = mix(uBot, uTop, pow(hh, .55));
  c = mix(c, uBot, smoothstep(.0, -.12, r.y));
  c += uSunCol * exp(-(1. - max(dot(r, uSun), 0.)) * 5.) * .22 * smoothstep(-.05, .2, uSun.y + .05);
  c += body(r, uSun, .06, uSunCol * 1.15, 1.) * smoothstep(-.12, .02, uSun.y);
  c += body(r, uMoon, .045, vec3(.86, .92, 1.) * .9, .45) * smoothstep(-.12, .0, uMoon.y);
  vec3 g = floor(r * 170.);
  float st = step(.9962, h3(g)) * uNight * smoothstep(.02, .25, r.y) * (.5 + .5 * h3(g + 3.));
  o = vec4(c + vec3(st), 1.);
}`;
