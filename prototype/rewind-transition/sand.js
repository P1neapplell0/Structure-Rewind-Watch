// 沙粒：全部用 1~2 像素的 fill 方块，对应游戏内每帧约 400 次 g.fill
const SAND_COLORS = [0xf3d48a, 0xfff0c8, 0xe0b765, 0xbfe1ff];
const sandColor = i => SAND_COLORS[hash(i + 17) > .88 ? 3 : Math.floor(hash(i + 31) * 3)];
const grain = (x, y, size, rgb, a) => fill(x - size / 2, y - size / 2, size, size, rgb, a);

// 阶段 B：沙粒从屏幕外缘沿逆时针螺旋流向钟盘，速度随时间加快
function sandInflow(t, k, cx, cy) {
    if (k <= 0.003) return;
    const tau = t + .12 * t * t;
    for (let i = 0; i < 150; i++) {
        const period = 1.6 + hash(i + 50) * 1.8;
        const p = (hash(i + 9) + tau / period) % 1;
        const far = 165 + hash(i + 3) * 140;
        const ang0 = hash(i) * TAU;
        const size = hash(i + 70) > .8 ? 2 : 1.2;
        for (let tr = 0; tr < 4; tr++) {
            const q = p - tr * .014;
            if (q < 0) continue;
            const r = far + (72 - far) * Math.pow(q, 1.7);
            const ang = ang0 - Math.pow(q, 1.2) * 2.2;
            const a = Math.pow(Math.sin(q * Math.PI), .8) * k * (.35 + .65 * hash(i + 7)) * (1 - tr * .24);
            grain(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, size, sandColor(i), a);
        }
    }
}

// 阶段 C：沙粒围绕钟盘成三圈轨道旋转，交替方向
function sandOrbit(t, k, cx, cy, s) {
    if (k <= 0.003) return;
    for (let ring = 0; ring < 3; ring++) {
        const r = (118 + ring * 17) * s, dir = ring % 2 ? 1 : -1;
        for (let i = 0; i < 40; i++) {
            const id = ring * 40 + i;
            const ang = i / 40 * TAU + dir * t * (.35 + ring * .12) + hash(id) * .15;
            const tw = .25 + .75 * Math.pow(Math.sin(t * 2 + id), 2);
            grain(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * .98, hash(id + 5) > .85 ? 2 : 1.2, sandColor(id), k * tw * .8);
        }
    }
}

// 阶段 D 成功：沙粒从钟盘向外迸散并消散
function sandBurst(e, cx, cy, s) {
    if (e < 0 || e > 1.6) return;
    for (let i = 0; i < 160; i++) {
        const ang = hash(i + 200) * TAU, speed = 90 + hash(i + 201) * 230;
        const life = .9 + hash(i + 202) * .7;
        const x = e / life;
        if (x >= 1) continue;
        const r = 100 * s + speed * easeOut3(x) * life * .8;
        grain(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, hash(i + 203) > .8 ? 2 : 1.2, sandColor(i), (1 - x) * (1 - x) * .9);
    }
}

// 阶段 D 失败：沙粒从钟盘漏下，沿重力落向屏幕下方
function sandFall(e, cx, cy, s) {
    if (e < 0 || e > 1.9) return;
    for (let i = 0; i < 130; i++) {
        const delay = hash(i + 300) * .8, x = (e - delay) / 1.1;
        if (x <= 0 || x >= 1) continue;
        const gx = cx + (hash(i + 301) - .5) * 190 * s;
        const gy = cy + 40 * s + 420 * x * x;
        grain(gx + Math.sin(x * 6 + i) * 3, gy, hash(i + 303) > .8 ? 2 : 1.2, sandColor(i), (1 - x) * .85);
    }
}
