// 模拟游戏画面：沙漠神殿。restored=false 为残破状态（回溯前），true 为复原状态
function drawWorld(restored) {
    for (let y = 0; y < 170; y += 3) {
        const k = y / 170;
        fill(0, y, W, 3, mix(0x5aa6e8, 0xbfe0f5, k), 1);
    }
    fill(372, 34, 22, 22, 0xfff6c8, 1);
    for (const [cx, cy, w] of [[70, 50, 56], [210, 28, 70], [320, 66, 48]]) {
        fill(cx, cy, w, 9, 0xffffff, .85);
        fill(cx + 8, cy - 7, w - 20, 8, 0xffffff, .85);
    }
    for (let x = 0; x < W; x += 16) {
        for (let y = 176; y < H; y += 16) {
            const grass = y === 176;
            const shade = (hash(x * .31 + y * .17) - .5) * 14;
            fill(x, y, 16, 16, grass ? mix(0xe6d49a, 0xd9c585, hash(x)) : mix(0xcdb877, 0xbba463, hash(x + y)), 1);
            fill(x, y + 15, 16, 1, 0x000000, .12 + shade / 400);
        }
    }
    const cx = 240, base = 176, rows = 7;
    for (let j = 0; j < rows; j++) {
        const half = rows - j;
        for (let i = -half + 1; i < half; i++) {
            const keep = restored || j === 0 || hash(i * 7.3 + j * 13.1) < .6;
            if (!keep) continue;
            const stripe = j === 2 ? 0xc8702f : j === 4 ? 0x3f6fb5 : (i + j) & 1 ? 0xd9c48a : 0xcdb67a;
            const x = cx + i * 16 - 8, y = base - (j + 1) * 16;
            fill(x, y, 16, 16, stripe, 1);
            fill(x, y, 16, 1, 0xffffff, .18);
            fill(x, y + 15, 16, 1, 0x000000, .18);
        }
    }
    if (restored) {
        fill(cx - 8, base - 32, 16, 32, 0x1b1209, 1);
        fill(cx - 24, base - 16, 8, 16, 0x1b1209, 1);
    } else {
        for (let k = 0; k < 14; k++) {
            const rx = 120 + hash(k * 3.1) * 240, ry = base - 6 - hash(k * 5.7) * 6;
            fill(rx, ry, 6 + hash(k) * 8, 6 + hash(k + 9) * 6, 0xbba463, 1);
        }
    }
}

function mix(a, b, k) {
    k = clamp01(k);
    const c = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
    return (c(16) << 16) | (c(8) << 8) | c(0);
}
