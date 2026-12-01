// 新版过渡时间线（秒）。服务端 WINDUP_TICKS=100 即 5s 内不会开始恢复，所以 5s 前必须完全黑屏。
const WIND = 5.0, CLOSED = 4.6, END = 2.0;
const CX = W / 2, CY = H / 2 - 12, S = .82, R0 = Math.hypot(W, H) / 2 + 20;

// 成功时指针从当前角速度匀减速到下一个 12 点位置，D 取 (-560°, -200°]，耗时 0.48–1.33s
function landDelta(fin) {
    const th = rotation(fin);
    return Math.floor((th - 200) / 360) * 360 - th;
}
function landTime(fin) { return 2 * Math.abs(landDelta(fin)) / 840; }

function handAngles(t, fin, ok) {
    if (t < fin) return { m: rotation(t), h: rotation(t) / 5 - 65 };
    const e = t - fin, th = rotation(fin), w0 = (rotation(fin + .01) - th) / .01;
    if (!ok) {                                      // 失败：自然减速，不对齐
        const Td = .6, x = clamp01(e / Td), m = th + w0 * Td * (x - x * x / 2);
        return { m, h: m / 5 - 65 };
    }
    const D = landDelta(fin), Td = landTime(fin), x = clamp01(e / Td);   // 成功：减速并停在 12 点
    const m = th + D * (1 - (1 - x) * (1 - x)), hEnd = (th + D) / 5 - 65;
    return { m, h: m / 5 - 65 + (Math.round(hEnd / 360) * 360 - hEnd) * smooth(x) };
}

function worldFx(t, I) {
    fill(0, 0, W, H, 0x16284a, .42 * I);
    for (let y = 0; y < H; y += 4) fill(0, y, W, 1, 0x000000, .09 * I);
    const ramp = smooth((t - .6) / 1.5) * I;
    for (let k = 0; k < 10; k++) {                  // 向上滚动的时间撕裂条
        if (Math.sin(t * 13 + k * 2.3) < -.35) continue;
        const speed = 40 + hash(k) * 120, h = 2 + hash(k + 40) * 8;
        const y = ((hash(k + 20) * H - t * speed * (1 + t * .4)) % H + H) % H;
        fill(0, y, W, h, k % 2 ? 0xffd98a : 0x9cc8ff, (.05 + .1 * hash(k + 60)) * ramp);
    }
    vignette(I);
}

function frameNew(t) {
    const fin = WIND + P.restore, e = t >= fin ? t - fin : -1, ok = P.outcome === 'success';
    const eo = e < 0 ? -1 : Math.max(0, e - (ok ? landTime(fin) : 0));   // 收束动画的起点：成功时为指针停稳的瞬间
    const grey = e >= 0 && !ok ? smooth(e / .6) : 0;
    drawWorld(ok && t >= fin);
    const I = e < 0 ? smooth((t - .25) / 2.2) : 1 - smooth(eo / 1.3);
    worldFx(t, I);
    if (t < .45) fill(0, 0, W, H, 0xfff2cf, .4 * Math.pow(1 - t / .45, 2));
    if (t < .8) arc(easeOut3(t / .8) * 260, 0, 360, 2.5, 0xcfe6ff, Math.pow(1 - t / .8, 1.5) * .7);

    let r = R0;
    if (e < 0 && t >= .6) r = R0 * Math.pow(1 - smooth((t - .6) / (CLOSED - .6)), 1.7);
    if (e >= 0) r = ok && eo <= 0 ? 0 : R0 * easeOut3((eo - .25) / 1.35);
    ctx.save(); ctx.translate(CX, CY);
    if (r < R0 - 1) {
        ctx.translate(-CX, -CY); irisBlack(CX, CY, r); ctx.translate(CX, CY);
        const ra = .9 * clamp01(r / 50) * (e >= 0 ? 1 - smooth((eo - .25) / 1.35) : 1);
        arc(r, 0, 360, 2, mix(0xffe3a3, 0xa9b5c9, grey), ra);
        arc(r + 3, 0, 360, 1, 0xffe3a3, ra * .35);
        for (let k = 0; k < 36; k++) {              // 光圈边缘的钟刻度，逆时针转动
            const ang = (k * 10 - t * 30) * Math.PI / 180;
            line(Math.cos(ang) * (r + 4), Math.sin(ang) * (r + 4), Math.cos(ang) * (r + 10), Math.sin(ang) * (r + 10), 1, 0xffe3a3, ra * .55);
        }
    }
    const inflow = e < 0 ? smooth((t - .5) / 1.5) * (1 - smooth((t - 4.1) / .9)) : 0;
    sandInflow(t, inflow, 0, 0);
    const orbit = e < 0 ? smooth((t - 3.8) / 1.2) : 1 - smooth(eo / .5);
    sandOrbit(t, orbit, 0, 0, S);

    let ds = S * (.6 + .4 * easeOutBack(t / .9)), da = smooth(t / .5);
    if (e >= 0) {
        const x = ok ? smooth((eo - .1) / .8) : smooth((e - .5) / .9);
        ds = S * (ok ? 1 + .3 * x : 1 - .15 * x); da = 1 - x;
        if (ok) { disc(0, 0, 100 * S, 0xffe3a3, .45 * clamp01(1 - eo / .5)); }
        else if (e < .4) ctx.translate(Math.sin(e * 60) * 2 * (1 - e / .4), 0);
    }
    disc(0, 0, 112 * ds, 0x04060e, .55 * da * (e < 0 ? smooth((t - 1) / 2) : 1));
    const ang = handAngles(t, fin, ok);
    ctx.save(); ctx.scale(ds, ds);
    drawDial({ time: t, minute: ang.m, hour: ang.h, alpha: da, grey, pulse: e < 0 && t < 4.7 ? Math.pow(1 - (t * 3) % 1, 3) : 0,
        sweep: e < 0 ? smooth((t - 3.6) / 1.2) : 0 });
    ctx.restore();
    if (e >= 0 && ok && eo >= 0) { const x = clamp01(eo / .8); arc(90 * S + x * 250, 0, 360, 3 - 2 * x, 0xffe3a3, Math.pow(1 - x, 1.5) * .9); sandBurst(eo, 0, 0, S); }
    if (e >= 0 && !ok) sandFall(e, 0, 0, S);
    ctx.restore();
    drawTexts(t, e < 0 ? e : eo, fin, ok);
}

function drawTexts(t, e, fin, ok) {
    const chars = ['时', '光', '回', '溯'], y = 248, shadow = (s, x, yy, sz, a) => { text(s, x + 1, yy + 1, sz, 0x000000, a * .7); text(s, x, yy, sz, 0xffeac4, a); };
    if (e < 0) {
        const fade = 1 - smooth((t - 4.3) / .5);
        chars.forEach((c, i) => {
            const a = smooth((t - .6 - .28 * i) / .6) * fade;
            shadow(c, CX + (i - 1.5) * 24, y + (1 - smooth((t - .6 - .28 * i) / .6)) * 6, 15, a);
        });
        const a = smooth((t - 4.7) / .6);
        shadow('正在重塑往昔', CX - 10, y, 12, a);
        for (let k = 0; k < 3; k++) shadow('.', CX + 32 + k * 6, y + 3, 14, a * (.2 + .8 * Math.pow(Math.sin(t * 4 - k * 1.2), 2)));
        return;
    }
    const a = smooth((e - .35) / .4) * (1 - smooth((e - 1.5) / .5));
    shadow(ok ? '万象归初' : '时间重新流动', CX, 232 + (1 - smooth((e - .35) / .4)) * 6, 15, a);
}
