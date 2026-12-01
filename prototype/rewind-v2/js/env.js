// 由“太阳角”a 推出天空、光照、雾色。太阳轨迹平面倾斜，从镜头前方的天空划过。
const SKY_AXIS = [0, .38, .92];
const A_DUSK = 2.74;                                    // 黄昏，约 21° 仰角（回溯起点与终点）
const mixV = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

function sunVec(a) { const s = [Math.cos(a), Math.sin(a) * .92, -Math.sin(a) * .38]; return s; }

function environment(a) {
    const sun = sunVec(a), moon = sun.map(v => -v), e = sun[1];
    const d = smooth((e + .12) / .5), g = Math.exp(-Math.pow((e - .04) / .22, 2));
    let top = mixV([.02, .03, .10], [.18, .42, .84], d); top = mixV(top, [.30, .22, .46], g * .5);
    let bot = mixV([.05, .06, .15], [.70, .83, .95], d); bot = mixV(bot, [1, .56, .26], g * .85);
    const sunCol = mixV([1, .5, .22], [1, .95, .82], smooth(e / .5));
    let amb = mixV([.2, .24, .42], [.44, .5, .62], d); amb = mixV(amb, [.62, .42, .32], g * .35);
    const useSun = e > -.02, dir = useSun ? sun : moon;
    const k = useSun ? smooth(e / .22) * .95 : smooth(moon[1] / .22) * .85;
    const lc = useSun ? sunCol : [.55, .68, 1.05];
    return { sun, moon, top, bot, sunCol, amb, ldir: dir, lcol: lc.map(v => v * k), night: 1 - smooth((e + .15) / .3), fogK: .0045 + .008 * (1 - d) };
}

function blendEnv(x, y, k) {
    if (k <= 0) return x; if (k >= 1) return y;
    const o = { sun: x.sun, moon: x.moon, ldir: x.ldir };
    for (const key of ['top', 'bot', 'sunCol', 'amb', 'lcol']) o[key] = mixV(x[key], y[key], k);
    o.night = lerp(x.night, y.night, k); o.fogK = lerp(x.fogK, y.fogK, k);
    return o;
}
