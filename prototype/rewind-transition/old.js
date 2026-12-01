// 现版（RewindClient.renderOverlay）的 1:1 复刻，用作对照
function frameOld(t) {
    const fin = WIND + P.restore, ending = t >= fin ? t - fin : -1, ok = P.outcome === 'success';
    drawWorld(ok && t >= fin + 1.7 * .5);
    if (ending > 1.7) return;
    const fade = ending < 0 ? 1 : Math.max(0, 1 - ending / 1.7), opacity = fade * Math.min(1, t / .8);
    fill(0, 0, W, H, 0x02040b, Math.min(1, t / 4.4) * fade);
    for (let y = 0; y < H; y += 3) {
        const k = y / H;
        fill(0, y, W, 3, mix(0x202e48, 0x000000, k), opacity * (.45 + .3 * k));
    }
    const s = Math.min(W / 420, H / 330);
    ctx.save(); ctx.translate(W / 2, H / 2 - 12 * s); ctx.scale(s, s);
    for (let i = 12; i > 0; i--) arc(106 + i * 1.5, 0, 360, 2, GOLD, opacity * .012);
    arc(108, 0, 360, 1, 0xffe8b0, opacity);
    arc(101, 0, 360, .7, 0xd6af62, opacity * .6);
    arc(76, 0, 360, .6, 0xd6af62, opacity * .45);
    for (let i = 0; i < 4; i++) {
        arc(119, -t * 16 + i * 90, 55, 1.2, 0xe6c57e, opacity * .7);
        arc(128, t * 9 + i * 90, 28, .7, 0xd4eaff, opacity * .35);
    }
    for (let i = 0; i < 60; i++) {
        const a = (i * 6 - 90) * Math.PI / 180, big = i % 5 === 0, inner = big ? 91 : 97;
        line(Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * 102, Math.sin(a) * 102, big ? 1.5 : .7, 0xffe3a3, opacity * (big ? 1 : .55));
    }
    for (let i = 0; i < 12; i++) {
        const a = (i * 30 - 90) * Math.PI / 180;
        text(NUMERALS[i], Math.cos(a) * 84, Math.sin(a) * 84, 9, 0xfbe7bf, opacity);
    }
    const rot = rotation(t);
    for (let k = 7; k >= 1; k--) hand(rot + k * 8, 69, 1.2, 0xf1d69d, opacity * .035);
    hand(rot, 69, 2, 0xfff4d8, opacity);
    hand(rot / 5 - 65, 46, 3, 0xe8c67b, opacity);
    arc(5, 0, 360, 2, 0xffffff, opacity);
    for (let i = 0; i < 42; i++) {
        const a = i * 2.39996 - t * (.15 + i % 4 * .07), r = 135 + 30 * Math.sin(i * 12.7 + t * .6);
        const x = Math.cos(a) * r, y = Math.sin(a) * r, tw = .15 + .45 * Math.pow(Math.sin(t * 2 + i), 2);
        line(x - 1.5, y, x + 1.5, y, .7, 0xffe7ac, opacity * tw);
        line(x, y - 1.5, x, y + 1.5, .7, 0xffe7ac, opacity * tw);
    }
    const label = ending >= 0 ? (ok ? '万象归初' : '时间重新流动') : (t >= 5 ? '正在重塑往昔……' : '时 · 光 · 回 · 溯');
    text(label, 0, 145, 10, 0xffeac4, opacity);
    ctx.restore();
}
