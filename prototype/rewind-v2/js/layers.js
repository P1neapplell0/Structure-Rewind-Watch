// 2D 图层。art0：光圈叶片+怀表（普通混合）；art1：发光粒子（叠加）；ui：清晰字幕/字幕条（不受后处理影响）
const WS = 1.05, WCY = CY + 22;

function octagon(c, cx, cy, r, rot) {
    for (let i = 0; i < 8; i++) { const a = rot + i * TAU / 8 + TAU / 16; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath();
}

function drawShutter(c, ws) {
    const r = ws.apert; if (r >= 1100) return;
    const rot = -ws.t * .22, hold = ws.closed ? 1 : smooth(ramp(ws.t, 4.5, 5.0)) * (1 - smooth(ramp(ws.t, ws.open0, ws.open0 + .3)));
    c.save();
    const clipPath = () => { c.beginPath(); c.rect(0, 0, W, H); if (r > 3) octagon(c, CX, WCY, r, rot); };
    clipPath(); c.fillStyle = '#010206'; c.fill('evenodd');
    if (hold > .003) {
        const g = c.createRadialGradient(CX, WCY, 20, CX, WCY, 760);
        g.addColorStop(0, 'rgb(17,34,70)'); g.addColorStop(.45, 'rgb(7,13,30)'); g.addColorStop(1, 'rgb(2,4,9)');
        c.globalAlpha = hold; clipPath(); c.fillStyle = g; c.fill('evenodd'); c.globalAlpha = 1;
    }
    if (r > 3) {
        c.lineWidth = 1; c.strokeStyle = 'rgba(255,224,160,.16)';
        for (let i = 0; i < 8; i++) {                      // 叶片接缝：沿相邻顶点的连线向外延长
            const a0 = rot + i * TAU / 8 + TAU / 16, a1 = a0 + TAU / 8;
            const x0 = CX + Math.cos(a0) * r, y0 = WCY + Math.sin(a0) * r, x1 = CX + Math.cos(a1) * r, y1 = WCY + Math.sin(a1) * r;
            const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
            c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 - dx / l * 1500, y0 - dy / l * 1500); c.stroke();
        }
        c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,226,160,' + clamp(r / 120) * .9 + ')';
        c.shadowColor = 'rgba(255,200,100,.9)'; c.shadowBlur = 18; c.beginPath(); octagon(c, CX, WCY, r, rot); c.stroke();
    }
    c.restore();
}

function drawWatch(c, ws) {
    const k = ws.watch; if (k.a <= .003) return;
    c.save(); c.translate(CX + k.shake, WCY); const s = WS * k.scale; c.scale(s, s);
    const t = ws.t, ang = k.hand, ghost = ws.rewind ? .6 : 1;
    c.globalAlpha = k.a;
    const halo = c.createRadialGradient(0, 0, WR * .9, 0, 0, WR * 2);
    halo.addColorStop(0, 'rgba(255,205,120,.24)'); halo.addColorStop(1, 'rgba(255,205,120,0)');
    c.fillStyle = halo; c.fillRect(-WR * 2, -WR * 2, WR * 4, WR * 4);
    drawCase(c, t, 0);
    drawFace(c, t, k.face, ang * 1.7);
    drawMovement(c, ang * Math.PI / 180 * .35, k.osc, 1 - k.face);
    c.globalAlpha = k.a * (ws.rewind ? lerp(.55, .95, ws.closing) : .96);
    drawChapter(c, t, ws.post.flash);
    c.globalAlpha = k.a;
    const spd = clamp(Math.abs(handRotation(Math.min(t, ws.fin)) - handRotation(Math.max(0, Math.min(t, ws.fin) - .05))) / .05, 0, 900);
    const trail = ws.t < ws.fin ? clamp(spd / 100, 0, 8) * 1.6 : 0;
    for (let i = 10; i >= 1; i--) {
        c.globalAlpha = k.a * .07 * (1 - i / 11);
        drawHand(c, ang + i * trail, WR * .76, 7, '#fff0c6', 0);
        drawHand(c, ang / 12 + i * trail * .15, WR * .5, 8.5, '#e8c57a', 0);
    }
    c.globalAlpha = k.a;
    drawHand(c, ang / 12, WR * .5, 8.5, '#e8c57a', .4 * ws.post.flash);
    drawHand(c, ang, WR * .76, 7, '#fff0c6', .4 + ws.post.flash);
    c.save(); c.rotate(ang * 1.7 * Math.PI / 180); c.strokeStyle = '#ff9d5c'; c.lineWidth = 1.6; c.shadowColor = 'rgba(255,140,60,.9)'; c.shadowBlur = 8;
    c.beginPath(); c.moveTo(0, 38); c.lineTo(0, -WR * .84); c.stroke(); c.restore();
    const hub = c.createRadialGradient(-2, -2, 1, 0, 0, 12); hub.addColorStop(0, '#fff'); hub.addColorStop(.5, '#e8c57a'); hub.addColorStop(1, '#6b4a18');
    c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fillStyle = hub; c.fill();
    drawGlass(c, ws.crack, t);
    c.restore();
}

function drawArt0(c, ws) {
    c.clearRect(0, 0, W, H);
    drawShutter(c, ws);
    drawWatch(c, ws);
}

const DUST = Array.from({ length: 220 }, (_, i) => ({ x: hash(i) * W, y: hash(i + 9) * H, v: 160 + hash(i + 3) * 520, l: 8 + hash(i + 5) * 40, a: .25 + hash(i + 8) * .6, c: hash(i + 2) }));

function drawArt1(c, ws) {
    c.clearRect(0, 0, W, H);
    const t = ws.t, rewindK = ws.rewindK;
    c.lineCap = 'round';
    if (ws.rewind && rewindK > .01) {
        for (const d of DUST) {
            const sp = d.v * (.3 + rewindK * 1.9), y = H + 60 - (((H - d.y) + t * sp) % (H + 120));
            const g = d.c > .85 ? '170,215,255' : '255,214,140';
            c.strokeStyle = 'rgba(' + g + ',' + d.a * rewindK * .55 + ')'; c.lineWidth = 1.2 + d.a;
            c.beginPath(); c.moveTo(d.x, y); c.lineTo(d.x, y + d.l * (.4 + rewindK * 1.8)); c.stroke();
        }
    }
    const holdA = t >= WIND - .3 ? smooth(ramp(t, WIND - .3, WIND + .5)) * (1 - smooth(ramp(t, ws.open0 + .1, ws.open0 + .7))) : 0;
    if (holdA > .01) {
        for (let i = 0; i < 90; i++) {                    // 倒流的沙：向上飘升
            const sp = 25 + hash(i + 1) * 60, x = (hash(i) * W + Math.sin(t * .6 + i) * 18), y = H - (((hash(i + 4) * H) + t * sp) % H);
            c.fillStyle = 'rgba(255,215,140,' + holdA * (.2 + .5 * Math.pow(Math.sin(t * 1.7 + i), 2)) + ')'; c.fillRect(x, y, 1.8 + hash(i + 6) * 1.2, 1.8 + hash(i + 6) * 1.2);
        }
        for (let k = 0; k < 3; k++) {                     // 每秒一圈的脉冲环
            const x = ((t + k / 3) % 1), r = (WR * 1.15 + x * 380) * WS;
            c.strokeStyle = 'rgba(255,215,140,' + holdA * (1 - x) * (1 - x) * .28 + ')'; c.lineWidth = 2;
            c.beginPath(); c.arc(CX, WCY, r, 0, TAU); c.stroke();
        }
    }
    const e = t - ws.lock;
    if (e > 0 && e < 2.2) {
        const R = rng(5);
        if (ws.ok) {
            const x = easeOut(e / 1.1);
            c.strokeStyle = 'rgba(255,230,170,' + (1 - e / 2.2) * (1 - x) * .9 + ')'; c.lineWidth = 6 * (1 - x) + 1;
            c.beginPath(); c.arc(CX, WCY, WR * WS + x * 640, 0, TAU); c.stroke();
            for (let i = 0; i < 160; i++) {
                const a = R() * TAU, v = 140 + R() * 560, l = e * v, life = .9 + R() * 1.1, f = clamp(1 - e / life);
                c.fillStyle = 'rgba(255,' + (200 + R() * 40 | 0) + ',' + (110 + R() * 60 | 0) + ',' + f * f + ')';
                c.fillRect(CX + Math.cos(a) * (WR * WS + l * .8), WCY + Math.sin(a) * (WR * WS + l * .8) - e * e * -30, 2.2, 2.2);
            }
        } else {
            for (let i = 0; i < 150; i++) {              // 沙漏下落
                const dl = R() * .7, x = clamp((e - dl) / 1.4); if (x <= 0 || x >= 1) continue;
                const px = CX + (R() - .5) * WR * 1.6, py = WCY + 40 + 560 * x * x;
                c.fillStyle = 'rgba(200,215,245,' + (1 - x) * .8 + ')'; c.fillRect(px + Math.sin(x * 8 + i) * 4, py, 2, 2 + x * 9);
            }
        }
    }
}
