// 体素世界数据（2/2）：沙漠神殿（带损毁）、仙人掌、云。
// 被毁坏的方块 fly=1：废墟状态散落在地面，回溯时沿弧线飞回 home。
function buildTemple() {
    const R = rng(7), seen = new Set(), list = [], rubble = new Map();
    const SAND = [222, 206, 152], CUT = [208, 191, 136], ORANGE = [192, 100, 54], BLUE = [58, 98, 162], DARK = [26, 20, 14];
    const tone = (c, x, y, z) => { const v = (hash(x * 5.3 + y * 2.1 + z * 7.7) - .5) * 14; return c.map(k => k + v); };
    const put = (x, y, z, col, tower) => {
        const id = x + ',' + y + ',' + z;
        if (seen.has(id)) return; seen.add(id); list.push({ x, y, z, col: tone(col, x, y, z), tower });
    };
    const LAYERS = 10;
    for (let j = 0; j < LAYERS; j++) {
        const hs = 10 - j, y = j + 1;
        for (let x = -hs; x <= hs; x++) for (let z = -hs; z <= hs; z++) {
            const edge = Math.abs(x) === hs || Math.abs(z) === hs;
            if (!edge && j < LAYERS - 1) continue;
            if (z === hs && Math.abs(x) <= 1 && y <= 3) continue;
            let col = (x + z + y) & 1 ? SAND : CUT;
            if (j === 2 || j === 6) col = ORANGE;
            if (j === 4 && (x + z) % 4 === 0) col = BLUE;
            put(x, y, z, col, false);
        }
    }
    for (let y = 1; y <= 3; y++) for (let x = -1; x <= 1; x++) put(x, y, 9, DARK, false);
    for (const [sx, sz] of [[-7, -7], [7, -7], [-7, 7], [7, 7]])
        for (let y = 4; y <= 10; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
            const edge = dx || dz;
            if (y < 10 && !edge) continue;
            put(sx + dx, y, sz + dz, y === 10 ? ORANGE : y === 8 ? BLUE : (y & 1 ? SAND : CUT), true);
        }
    for (const b of list) {
        const crater = Math.hypot(b.x - 4, b.y - 6, b.z - 7) < 4.4 || Math.hypot(b.x + 6, b.y - 8, b.z + 3) < 3.6;
        const door = b.col === DARK || (Math.abs(b.x) <= 2 && b.z >= 9 && b.y <= 4);
        const p = .04 + .5 * Math.pow(Math.max(0, b.y - 1) / 10, 1.3) + (b.tower ? .22 : 0);
        const ruined = !door && (crater || R() < p);
        if (!ruined) { addBlock([b.x, b.y, b.z], b.col, { g: 1 }); continue; }
        const a = R() * TAU, d = 13 + R() * 9, sx = Math.round(Math.cos(a) * d), sz = Math.round(Math.sin(a) * d);
        const top = WORLD.ground.get(sx + ',' + sz) ?? 0, k = sx + ',' + sz;
        const stack = rubble.get(k) || 0; rubble.set(k, stack + 1);
        addBlock([b.x, b.y, b.z], b.col, { g: 1, fly: 1, start: [sx, top + 1 + stack, sz],
            delay: clamp(.02 + (b.y - 1) / 11 * .48 + R() * .1, 0, .58), seed: R() });
    }
    for (const [x, z, h] of [[-16, 9, 3], [15, -12, 2], [-12, -17, 3], [19, 8, 2], [-20, -4, 2], [9, 17, 3]]) {
        const base = WORLD.ground.get(x + ',' + z) ?? 0;
        for (let i = 1; i <= h; i++) addBlock([x, base + i, z], tone([58, 128, 62], x, i, z), { g: 3 });
    }
    for (let i = 0; i < 18; i++) {
        const cx = (R() - .5) * 120, cz = (R() - .5) * 120, cy = 34 + R() * 10;
        for (let j = 0; j < 4 + Math.floor(R() * 6); j++)
            addBlock([cx + (R() - .5) * 9, cy, cz + (R() - .5) * 5], [252, 252, 255], { g: 2, s: [2 + R() * 3, 1.3, 2 + R() * 2.5] });
    }
}
buildTerrain(); buildTemple();
