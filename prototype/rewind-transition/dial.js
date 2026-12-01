// 钟盘（沿用现版金白配色与罗马数字），在 ctx 当前变换的原点绘制。grey 0..1 表示失败时褪色。
const NUMERALS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const GOLD = 0xf5d58a, PALE = 0xfff4d8;

function rotation(seconds) {                       // 与 RewindTimeline.rotation 一致
    const w = Math.min(seconds, 5);
    return -w * 90 - w * w * 75 - Math.max(0, seconds - 5) * 840;
}

function hand(angle, length, th, rgb, a) {
    ctx.save();
    ctx.rotate(angle * Math.PI / 180);
    line(0, 10, 0, -length + 8, th, rgb, a);
    line(-4, -length + 10, 0, -length, 1, rgb, a);
    line(4, -length + 10, 0, -length, 1, rgb, a);
    line(-4, -length + 10, 4, -length + 10, .7, rgb, a);
    ctx.restore();
}

function disc(cx, cy, r, rgb, a) {
    for (let y = -r; y < r; y += 2) {
        const half = Math.sqrt(Math.max(0, r * r - (y + 1) * (y + 1)));
        fill(cx - half, cy + y, half * 2, 2, rgb, a);
    }
}

// o: {time, minute, hour, alpha, grey, pulse(0..1), sweep(0..1)}
function drawDial(o) {
    const a = o.alpha, g = o.grey || 0, c = rgb => mix(rgb, 0xa9b5c9, g * .85);
    if (a <= 0.003) return;
    for (let i = 12; i > 0; i--) arc(106 + i * 1.5, 0, 360, 2, c(GOLD), a * (.012 + .02 * (o.pulse || 0)));
    arc(108, 0, 360, 1, c(0xffe8b0), a);
    arc(101, 0, 360, .7, c(0xd6af62), a * .6);
    arc(76, 0, 360, .6, c(0xd6af62), a * .45);
    for (let i = 0; i < 4; i++) {
        arc(119, -o.time * 16 + i * 90, 55, 1.2, c(0xe6c57e), a * .7);
        arc(128, o.time * 9 + i * 90, 28, .7, c(0xd4eaff), a * .35);
    }
    for (let i = 0; i < 60; i++) {
        const ang = (i * 6 - 90) * Math.PI / 180, big = i % 5 === 0, inner = big ? 91 : 97;
        line(Math.cos(ang) * inner, Math.sin(ang) * inner, Math.cos(ang) * 102, Math.sin(ang) * 102,
            big ? 1.5 : .7, c(0xffe3a3), a * (big ? 1 : .55));
    }
    for (let i = 0; i < 12; i++) {
        const ang = (i * 30 - 90) * Math.PI / 180;
        text(NUMERALS[i], Math.cos(ang) * 84, Math.sin(ang) * 84, 9, c(0xfbe7bf), a);
    }
    if (o.sweep > 0) {                              // 等待期的不定进度光弧，逆时针扫过
        const head = -o.time * 150;
        for (let k = 0; k < 24; k++) arc(113, head + k * 3.5, 4, 2.2, c(0xfff0c8), a * o.sweep * Math.pow(1 - k / 24, 2) * .9);
    }
    for (let k = 7; k >= 1; k--) hand(o.minute + k * 8, 69, 1.2, c(0xf1d69d), a * .035);
    hand(o.minute, 69, 2, c(PALE), a);
    hand(o.hour, 46, 3, c(0xe8c67b), a);
    arc(5, 0, 360, 2, c(0xffffff), a);
}
