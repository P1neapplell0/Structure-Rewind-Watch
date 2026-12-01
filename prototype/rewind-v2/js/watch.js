// 怀表矢量绘制（Canvas 2D）。坐标原点在表心，半径 R=190。
const WR = 190, ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const GOLD_STOPS = [[0, '#fff1c4'], [.2, '#d9a850'], [.42, '#8a6020'], [.6, '#f2cf84'], [.8, '#9a6e28'], [1, '#fff0bf']];

function goldConic(c, a0 = 0) {
    const g = c.createConicGradient(a0, 0, 0);
    GOLD_STOPS.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
}

function ringPath(c, r0, r1) { c.beginPath(); c.arc(0, 0, r1, 0, TAU); c.arc(0, 0, r0, 0, TAU, true); }

function gearPath(c, r, teeth, hub, spokes) {
    c.beginPath();
    const root = r * .87, step = TAU / teeth;
    for (let i = 0; i < teeth; i++) {
        const a = i * step;
        c.lineTo(Math.cos(a - step * .33) * root, Math.sin(a - step * .33) * root);
        c.lineTo(Math.cos(a - step * .2) * r, Math.sin(a - step * .2) * r);
        c.lineTo(Math.cos(a + step * .2) * r, Math.sin(a + step * .2) * r);
        c.lineTo(Math.cos(a + step * .33) * root, Math.sin(a + step * .33) * root);
    }
    c.closePath();
    const ri = r * .62;
    for (let i = 0; i < spokes; i++) {
        const a0 = i * TAU / spokes + .12, a1 = (i + 1) * TAU / spokes - .12;
        c.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
        c.arc(0, 0, ri, a0, a1);
        c.lineTo(Math.cos(a1) * hub * 1.5, Math.sin(a1) * hub * 1.5);
        c.arc(0, 0, hub * 1.5, a1, a0, true);
        c.closePath();
    }
}

function drawGear(c, x, y, r, teeth, rot, glow) {
    c.save(); c.translate(x, y); c.rotate(rot);
    const g = c.createRadialGradient(-r * .3, -r * .3, 2, 0, 0, r);
    g.addColorStop(0, '#f3d587'); g.addColorStop(.7, '#b98a3a'); g.addColorStop(1, '#6b4a18');
    gearPath(c, r, teeth, r * .14, 5); c.fillStyle = g; c.fill('evenodd');
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,238,190,.75)'; c.stroke();
    c.beginPath(); c.arc(0, 0, r * .12, 0, TAU); c.fillStyle = '#2a1c08'; c.fill();
    c.beginPath(); c.arc(0, 0, r * .06, 0, TAU); c.fillStyle = '#ffe9ad'; c.fill();
    c.restore();
}

function drawBalance(c, x, y, osc, t) {
    c.save(); c.translate(x, y); c.rotate(osc);
    c.lineWidth = 5; c.strokeStyle = '#d9ab55'; c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.stroke();
    c.lineWidth = 1.2; c.strokeStyle = '#fff0bf'; c.beginPath(); c.arc(0, 0, 38.5, 0, TAU); c.stroke();
    c.lineWidth = 3; c.strokeStyle = '#c99a48';
    c.beginPath(); c.moveTo(-36, 0); c.lineTo(36, 0); c.moveTo(0, -36); c.lineTo(0, 36); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.fillStyle = '#ffe3a0'; c.beginPath(); c.arc(Math.cos(a) * 36, Math.sin(a) * 36, 2.6, 0, TAU); c.fill(); }
    c.lineWidth = 1; c.strokeStyle = 'rgba(255,225,150,.8)'; c.beginPath();
    const pulse = 1 + Math.sin(osc * 1.0) * .12;
    for (let a = 0; a < 6 * TAU; a += .2) { const r = 4 + a * 1.0 * pulse; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.stroke(); c.restore();
}

function drawMovement(c, gearA, osc, alpha) {
    if (alpha <= .003) return;
    c.save(); c.globalAlpha = alpha;
    c.beginPath(); c.arc(0, 0, WR * .88, 0, TAU); c.fillStyle = '#080a12'; c.fill();
    c.save(); c.clip();
    const a = gearA;
    drawGear(c, -28, 24, 98, 40, a, 0);
    drawGear(c, 80, -68, 54, 22, -a * 40 / 22 + .07, 0);
    drawGear(c, 98, 28, 40, 17, a * 40 / 17 - .12, 0);
    drawGear(c, -92, -78, 30, 13, -a * 40 / 13 + .2, 0);
    drawBalance(c, -58, 95, osc, 0);
    c.restore();
    for (const [x, y] of [[-150, 40], [150, 60], [20, -150], [-30, 160], [120, -110]]) {
        c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fillStyle = '#7a1f2a'; c.fill();
        c.lineWidth = 1.4; c.strokeStyle = '#f3d587'; c.stroke();
    }
    c.restore();
}

function drawFace(c, t, alpha, secAngle) {
    if (alpha <= .003) return;
    c.save(); c.globalAlpha = alpha;
    const g = c.createRadialGradient(-40, -60, 10, 0, 0, WR * .86);
    g.addColorStop(0, '#1d2c52'); g.addColorStop(.7, '#101a35'); g.addColorStop(1, '#0a1124');
    c.beginPath(); c.arc(0, 0, WR * .86, 0, TAU); c.fillStyle = g; c.fill();
    c.lineWidth = .8; c.strokeStyle = 'rgba(214,174,98,.16)';
    for (let k = 0; k < 14; k++) {                         // 玑镂纹：偏心正弦圆环
        c.beginPath();
        for (let a = 0; a <= TAU + .05; a += .05) { const r = 18 + k * 10.5 + Math.sin(a * 12 + k * .5) * 2.4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        c.stroke();
    }
    c.save(); c.translate(0, 80);
    c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.fillStyle = '#0a1225'; c.fill();
    c.lineWidth = 1; c.strokeStyle = 'rgba(240,205,130,.7)'; c.stroke();
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60; c.beginPath(); c.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); c.lineTo(Math.cos(a) * (i % 5 ? 34 : 29), Math.sin(a) * (i % 5 ? 34 : 29)); c.stroke(); }
    c.rotate(secAngle * Math.PI / 180); c.strokeStyle = '#ffe3a3'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -28); c.stroke(); c.restore();
    c.restore();
}

function drawChapter(c, t, numeralGlow) {
    ringPath(c, WR * .8, WR * .95); c.fillStyle = '#e9dcc0'; c.fill();
    ringPath(c, WR * .8, WR * .95); const gg = c.createLinearGradient(0, -WR, 0, WR);
    gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(.5, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = gg; c.fill();
    c.strokeStyle = '#3a2a10'; c.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
        const a = (i * 6 - 90) * Math.PI / 180, big = i % 5 === 0;
        c.lineWidth = big ? 2.2 : .9;
        c.beginPath(); c.moveTo(Math.cos(a) * WR * (big ? .812 : .92), Math.sin(a) * WR * (big ? .812 : .92));
        c.lineTo(Math.cos(a) * WR * .945, Math.sin(a) * WR * .945); c.stroke();
    }
    c.font = '700 22px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
        const a = (i * 30 - 90) * Math.PI / 180, x = Math.cos(a) * WR * .7, y = Math.sin(a) * WR * .7;
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2 + (i > 3 && i < 9 ? Math.PI : 0));
        c.fillStyle = numeralGlow > .01 ? mixHex(0xf3d78f, 0xffffff, numeralGlow) : '#f3d78f';
        c.shadowColor = 'rgba(255,200,100,' + (.9 * numeralGlow) + ')'; c.shadowBlur = 16 * numeralGlow;
        c.fillText(ROMAN[i], 0, 0); c.restore();
    }
}

function handShape(c, len, w, tail, ring) {
    c.beginPath(); c.moveTo(0, tail); c.lineTo(w, tail * .3); c.lineTo(w * .5, -len * .55); c.lineTo(0, -len); c.lineTo(-w * .5, -len * .55); c.lineTo(-w, tail * .3); c.closePath();
    if (ring) { c.moveTo(ring, -len * .62); c.arc(0, -len * .62, ring, 0, TAU, true); }
}

function drawHand(c, ang, len, w, col, glow) {
    c.save(); c.rotate(ang * Math.PI / 180);
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
    handShape(c, len, w, 22, w * .55); c.fillStyle = col; c.fill('evenodd');
    c.shadowBlur = 0; c.shadowOffsetY = 0; c.lineWidth = 1; c.strokeStyle = 'rgba(255,248,225,.85)'; c.stroke();
    if (glow > .01) { c.shadowColor = 'rgba(255,215,130,.9)'; c.shadowBlur = 24 * glow; c.stroke(); }
    c.restore();
}

function drawCase(c, t, crown) {
    c.save();
    c.fillStyle = goldConic(c, -.6);
    ringPath(c, WR * .95, WR * 1.1); c.fill();
    ringPath(c, WR * .95, WR * 1.1); c.lineWidth = 1.4; c.strokeStyle = 'rgba(70,40,5,.55)'; c.stroke();
    ringPath(c, WR * 1.03, WR * 1.035); c.fillStyle = 'rgba(70,40,5,.5)'; c.fill();
    c.fillStyle = goldConic(c, .8);
    c.fillRect(-15, -WR * 1.1 - 20 + crown, 30, 24); c.fillRect(-20, -WR * 1.1 - 32 + crown, 40, 14);
    for (let i = -3; i <= 3; i++) { c.fillStyle = 'rgba(60,35,5,.6)'; c.fillRect(i * 5.2 - .8, -WR * 1.1 - 32 + crown, 1.6, 14); }
    c.translate(0, -WR * 1.1 - 62 + crown);
    ringPath(c, 20, 31); c.fillStyle = goldConic(c, 2); c.fill();
    ringPath(c, 20, 31); c.lineWidth = 1; c.strokeStyle = 'rgba(70,40,5,.6)'; c.stroke();
    c.restore();
}

function drawGlass(c, crack, t) {
    c.save(); c.beginPath(); c.arc(0, 0, WR * .95, 0, TAU); c.clip();
    const g = c.createLinearGradient(-WR, -WR, WR * .4, WR * .5);
    g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(.35, 'rgba(255,255,255,.04)'); g.addColorStop(.36, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-WR, -WR, WR * 2, WR * 2);
    c.beginPath(); c.arc(0, 0, WR * .9, Math.PI * 1.05, Math.PI * 1.45); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineCap = 'round'; c.stroke();
    if (crack > .001) {
        const R = rng(99), ox = 52, oy = -38;
        c.strokeStyle = 'rgba(235,245,255,.92)'; c.shadowColor = 'rgba(150,200,255,.9)'; c.shadowBlur = 8; c.lineCap = 'butt';
        for (let i = 0; i < 11; i++) {
            const a = i / 11 * TAU + R() * .4, len = (90 + R() * 180) * easeOut(crack), seg = 7;
            let x = ox, y = oy, ang = a; c.lineWidth = 2.2 - i * .1; c.beginPath(); c.moveTo(x, y);
            for (let k = 0; k < seg; k++) { ang += (R() - .5) * .7; x += Math.cos(ang) * len / seg; y += Math.sin(ang) * len / seg; c.lineTo(x, y); }
            c.stroke();
        }
        c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); for (let i = 0; i <= 11; i++) { const a = i / 11 * TAU; c.lineTo(ox + Math.cos(a) * k * 28 * easeOut(crack) * (1 + R() * .3), oy + Math.sin(a) * k * 28 * easeOut(crack) * (1 + R() * .3)); } c.stroke(); }
    }
    c.restore();
}
