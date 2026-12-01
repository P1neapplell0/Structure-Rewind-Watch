// 导演：时间 t(秒) + 参数 → 一帧的全部画面参数。全部是 t 的纯函数，可任意拖动进度条。
// 约束：服务端 WINDUP_TICKS=100，5 秒内不会开始放置；等待时长 restore 不确定，收到完成消息后立刻收尾。
const WIND = 5.0, CLOSE0 = 4.15, RM = 1150, A_END = 2.2, SUN_TURN = A_DUSK - A_END + TAU;   // 日月倒转约 1 个昼夜，成功后停在午后

function handRotation(sec) {                              // 与现版 RewindTimeline.rotation 相同
    const w = Math.min(sec, 5);
    return -w * 90 - w * w * 75 - Math.max(0, sec - 5) * 840;
}

function landing(fin) {                                   // 成功：指针从恒速匀减速，停在下一个 12 点
    const th = handRotation(fin), D = Math.floor((th - 200) / 360) * 360 - th;
    return { th, D, dur: 2 * Math.abs(D) / 840 };
}

// 钟盘指针角度（度，负为逆时针）。失败时急停并反向弹回一点
function handAngle(t, fin, ok) {
    if (t < fin) return handRotation(t);
    const e = t - fin, ld = landing(fin);
    if (!ok) return ld.th - 840 * e * Math.exp(-7 * e) * .22 + 4 * Math.sin(e * 70) * Math.exp(-5 * e);
    if (e < ld.dur) { const x = e / ld.dur; return ld.th + ld.D * (1 - (1 - x) * (1 - x)); }
    const k = e - ld.dur;
    return ld.th + ld.D + 5 * Math.exp(-8 * k) * Math.sin(k * 34);
}

function timeline(t, P) {
    const fin = WIND + P.restore, ok = P.outcome === 'success', lock = fin + (ok ? landing(fin).dur : .35), open0 = lock + .1;
    const openDur = ok ? 1.25 : 1.7, total = open0 + openDur + (ok ? 1.7 : 1.9);
    const rewind = t < WIND, eOpen = t - open0, so = ramp(t, open0, open0 + openDur);
    const sweep = smooth(ramp(t, .7, 4.9));
    const sunA = rewind ? A_DUSK - SUN_TURN * sweep : (ok ? A_END : A_DUSK);
    const prog = rewind ? .93 * smooth(ramp(t, 1.0, 4.9)) : (ok ? 1 : 0);
    const lift = rewind ? smooth(ramp(t, .7, 2.2)) * (1 - smooth(ramp(t, 4.4, 5.0)) * .5) : 0;
    const wave = ok && eOpen > 0 ? eOpen * 30 : -99;
    const phi = rewind ? .62 - 2.0 * smooth(ramp(t, .5, 4.9)) : -1.38 - .03 * Math.max(0, eOpen);
    const settle = smooth(ramp(eOpen, 0, 3.2));
    const rad = rewind ? lerp(36, 56, smooth(ramp(t, .3, 4.9))) : lerp(58, 51, settle);
    const hgt = rewind ? lerp(13, 25, smooth(ramp(t, .3, 4.9))) : lerp(26, 21, settle);
    const cam = { eye: [Math.sin(phi) * rad, hgt, Math.cos(phi) * rad], target: [0, 5.2 + 11 * smooth(ramp(t, .6, 2.8)) * (1 - smooth(ramp(t, 3.6, 4.9))), 0], fov: lerp(50, 62, smooth(ramp(t, 3.6, 4.9))) * (rewind ? 1 : 1) * Math.PI / 180 };
    if (!rewind) cam.fov = lerp(62, 52, easeOut(eOpen / 2.4)) * Math.PI / 180;

    let apert = RM;
    if (t >= CLOSE0 && t < open0) apert = RM * (1 - easeInOut(ramp(t, CLOSE0, WIND)));
    else if (t >= open0) apert = RM * Math.pow(easeInOut(so), 1.35);
    const closed = apert < 6;

    const watch = {
        a: smooth(ramp(t, .12, .9)) * (1 - smooth(ramp(t, open0 + (ok ? .1 : .5), open0 + (ok ? .85 : 1.2)))),
        scale: lerp(.62, 1, easeBack(ramp(t, .12, 1.25))) * lerp(1, .93, easeInOut(ramp(t, CLOSE0, WIND))) * (ok ? 1 + .45 * easeInOut(ramp(t, open0, open0 + 1.0)) : 1 - .1 * smooth(ramp(t, open0 + .3, open0 + 1.2))),
        face: rewind ? lerp(.3, .97, easeInOut(ramp(t, CLOSE0 - .2, WIND))) : 1 - .8 * smooth(ramp(t, WIND, WIND + 1.0)),
        hand: handAngle(t, fin, ok), osc: Math.sin(t * 9) * 1.1 * (ok ? 1 : 1 - smooth(ramp(t, fin, fin + .3))),
        shake: !ok && t > lock && t < lock + .6 ? Math.sin(t * 90) * 4 * (1 - (t - lock) / .6) : 0,
    };
    const ui = smooth(ramp(t, .15, .9)) * (1 - smooth(ramp(t, 4.25, 4.8)));
    const counter = Math.round(3412 * (1 - easeInOut(ramp(t, 1.0, 4.4))));

    const mech = 1;
    const crack = ok ? 0 : ramp(t, lock - .05, lock + .35);

    const rippleR = rewind ? ((t * 1.35) % 1) * .95 : 0;
    const rewindK = smooth(ramp(t, .5, 1.4)) * (1 - smooth(ramp(t, 4.2, 4.9)));
    const closing = ramp(t, CLOSE0, WIND) * (rewind ? 1 : 0);
    const afterGlow = ok ? Math.exp(-Math.max(0, eOpen) * 2.2) : 0;
    const flashT = Math.exp(-t * 7) * .7;
    const lockFlash = t >= lock ? Math.exp(-(t - lock) * (ok ? 5 : 9)) * (ok ? .55 : .4) : 0;
    const revealGrey = ok ? 0 : (1 - smooth(ramp(eOpen, .3, 2.4)));
    const revealGrade = ok ? 1 - smooth(ramp(eOpen, 0, 1.0)) : revealGrey;

    const post = {
        ca: rewind ? .004 + .016 * rewindK + .03 * closing * closing : .014 * Math.exp(-Math.max(0, eOpen) * 2.5) * (ok ? 1 : .3),
        blur: rewind ? .015 + .075 * rewindK + .1 * closing * closing : (closed ? 0 : .06 * Math.exp(-Math.max(0, eOpen) * 3) * (ok ? 1 : .35)),
        tear: rewind ? .03 * smooth(ramp(t, 1.4, 3.8)) * (hash(Math.floor(t * 12)) > .55 ? 1 : .2) : 0,
        trail: rewind && t > .6 ? .72 * smooth(ramp(t, .6, 1.6)) * (1 - closing) : 0, trailZoom: .992,
        ripR: rewind ? rippleR : 0, ripA: rewind ? .012 * rewindK * (1 - rippleR) : 0,
        warp: .85 * closing * closing * closing,
        bloom: .38 + .5 * lockFlash + .45 * afterGlow + (ok ? .1 : 0) * (t > open0 ? 1 : 0),
        shaft: rewind ? .22 * (1 - closing) : (ok ? .18 * Math.exp(-Math.max(0, eOpen) * .8) : 0),
        desat: rewind ? .4 * smooth(ramp(t, .12, 1.0)) * (1 - closing * .4) : revealGrade * .7,
        tintAmt: rewind ? .45 * smooth(ramp(t, .12, 1.0)) : revealGrade * (ok ? .35 : .65),
        tint: rewind ? [.72, .88, 1.15] : (ok ? [1.12, .98, .78] : [.7, .82, 1.1]),
        vig: rewind ? .35 + .3 * smooth(ramp(t, .2, 1.8)) : .4,
        grain: .045, scan: rewind ? .05 * rewindK : 0,
        flash: Math.min(1, flashT + lockFlash * .6), flashCol: ok || t < lock ? [1, .93, .72] : [.85, .9, 1],
        exposure: rewind ? 1 : 1 + (ok ? .45 * Math.exp(-Math.max(0, eOpen) * 2.4) : 0),
    };
    const cloudShift = -34 * (rewind ? sweep : (ok ? 1 : 0));
    return { cloudShift, t, fin, ok, lock, open0, total, rewind, sweep, sunA, prog, lift, wave, cam, apert, closed, watch, ui, counter, mech, crack, post, closing, rewindK, eOpen, so, afterGlow };
}

// 方块实例的位置/旋转/发光。ws 为 timeline() 的结果。
function blockState(b, ws, time) {
    if (b.g === 2) return { p: [b.h[0] + ws.cloudShift, b.h[1], b.h[2]] };
    const base = b.h;
    let o = { p: base, glow: 0 };
    if (b.fly) {
        const x = clamp((ws.prog - b.delay) / .4), u = x * x * (3 - 2 * x), sw = Math.sin(Math.PI * u), sd = b.seed, L = ws.lift, s = b.start;
        const hover = L * (1 - u) * (1.5 + sd * 5), sway = L * (1 - u);
        const k = (sd - .5) * 12, ang = (sw * 1.4 + L * .5 * (1 - u)) * k;
        o = {
            p: [lerp(s[0], base[0], u) + sway * Math.sin(time * 1.2 + sd * 40) * .5 + sw * (sd - .5) * 8,
                lerp(s[1], base[1], u) + hover + sw * (4 + sd * 8),
                lerp(s[2], base[2], u) + sway * Math.cos(time * 1 + sd * 31) * .5 + sw * (hash(sd * 7.3) - .5) * 8],
            yaw: ang, roll: ang * .6, glow: sw * .85 + sway * .25,
        };
    }
    if (ws.wave > -50) {
        const d = Math.hypot(base[0], base[2]), w = Math.exp(-Math.pow((d - ws.wave) / 5, 2));
        o.glow = Math.max(o.glow, w * .85); o.p = [o.p[0], o.p[1] + w * .35, o.p[2]];
    }
    return o;
}
