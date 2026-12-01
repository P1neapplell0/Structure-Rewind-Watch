// 清晰文字层（DOM 画布，不经过后处理）：标题、倍速读数、结构天数、时间标尺、结果文字
function glowText(c, str, x, y, size, gap, a, glow, col = '#fff1d0') {
    if (a <= .003) return;
    c.save(); c.shadowColor = 'rgba(255,196,96,' + .85 * glow + ')'; c.shadowBlur = 22 * glow;
    textRow(c, str, x, y, size, gap, col, i => a * smooth(ramp(a, 0, 1)));
    c.restore();
}

function drawRuler(c, ws, a) {
    if (a <= .003) return;
    const y = 694, off = -ws.watch.hand * 1.1, half = 430;
    c.save(); c.lineCap = 'butt';
    for (let i = -half / 10 - 2; i <= half / 10 + 2; i++) {
        const base = Math.floor(off / 10), idx = base + i, x = CX + (idx * 10 - off);
        const dx = Math.abs(x - CX) / half; if (dx > 1) continue;
        const major = idx % 10 === 0, mid = idx % 5 === 0, f = Math.pow(1 - dx, .9);
        c.strokeStyle = 'rgba(255,226,170,' + a * f * (major ? .95 : mid ? .6 : .32) + ')'; c.lineWidth = major ? 1.6 : 1;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - (major ? 16 : mid ? 11 : 6)); c.stroke();
    }
    c.fillStyle = 'rgba(255,240,200,' + a + ')'; c.shadowColor = 'rgba(255,200,100,.9)'; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(CX, y + 4); c.lineTo(CX - 7, y + 15); c.lineTo(CX + 7, y + 15); c.closePath(); c.fill();
    c.restore();
}

function drawUI(c, ws) {
    c.setTransform(PX, 0, 0, PX, 0, 0); c.clearRect(0, 0, W, H);
    const t = ws.t, a = ws.ui, mid = t < ws.lock;
    if (a > .003) {
        const sub = 'rgba(255,230,185,';
        c.fillStyle = sub + a * .85 + ')'; c.font = '13px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('结构已存在', CX, 616);
        if (ws.counter > 0) {
            c.font = '36px ' + SERIF; c.fillStyle = 'rgba(255,241,208,' + a + ')';
            c.shadowColor = 'rgba(255,196,96,.7)'; c.shadowBlur = 16; c.fillText(ws.counter.toLocaleString('en-US') + ' 日', CX, 650); c.shadowBlur = 0;
        } else {
            c.font = '36px ' + SERIF; c.fillStyle = 'rgba(255,230,160,' + a + ')'; c.shadowColor = 'rgba(255,196,96,.9)'; c.shadowBlur = 22;
            c.fillText('生成之初', CX, 650); c.shadowBlur = 0;
        }
        drawRuler(c, ws, a);
    }
    const tt = ramp(t, .85, 1.7), tf = 1 - smooth(ramp(t, 4.25, 4.8));
    if (tt > 0 && tf > 0) {
        glowText(c, '时光回溯', CX, 52, 38, 26, smooth(tt) * tf, .7);
        const w = 190 * easeOut(ramp(t, 1.3, 2.1)) * tf;
        const lg = c.createLinearGradient(CX - w, 0, CX + w, 0);
        lg.addColorStop(0, 'rgba(255,214,140,0)'); lg.addColorStop(.5, 'rgba(255,230,170,' + .75 * tf + ')'); lg.addColorStop(1, 'rgba(255,214,140,0)');
        c.fillStyle = lg; c.fillRect(CX - w, 82, w * 2, 1.4);
    }
    const spd = Math.abs(handAngle(t, ws.fin, ws.ok) - handAngle(Math.max(0, t - .04), ws.fin, ws.ok)) / .04 / 4.5;
    const ra = smooth(ramp(t, .9, 1.5)) * (1 - smooth(ramp(t, ws.lock - .1, ws.lock + .25)));
    if (ra > .003) {
        c.save(); c.textAlign = 'left'; c.font = '600 22px ' + SERIF; c.fillStyle = 'rgba(255,226,165,' + ra * (.75 + .25 * Math.sin(t * 7)) + ')';
        c.shadowColor = 'rgba(255,190,90,.8)'; c.shadowBlur = 12; c.fillText('◀◀  ×' + Math.max(1, Math.round(spd)), 60, 52); c.restore();
    }
    const wa = smooth(ramp(t, WIND + .5, WIND + 1.3)) * (1 - smooth(ramp(t, ws.lock - .15, ws.lock + .15)));
    if (wa > .003) {
        const dots = '.'.repeat(1 + Math.floor(t * 2.2) % 3);
        glowText(c, '正在重塑往昔', CX - 6, 650, 24, 14, wa, .5);
        c.save(); c.font = '24px ' + SERIF; c.textAlign = 'left'; c.fillStyle = 'rgba(255,241,208,' + wa + ')'; c.fillText(dots, CX + 6 * 38 + 4 - 6, 654); c.restore();
    }
    const ra2 = smooth(ramp(t, ws.open0 + .55, ws.open0 + 1.3)) * (1 - smooth(ramp(t, ws.total - 1.0, ws.total - .25)));
    if (ra2 > .003) {
        const str = ws.ok ? '万象归初' : '时间重新流动';
        glowText(c, str, CX, 626, ws.ok ? 50 : 40, ws.ok ? 30 : 20, ra2, ws.ok ? .9 : .2, ws.ok ? '#fff6dc' : '#dfe8ff');
        const w = (ws.ok ? 170 : 130) * easeOut(ra2);
        const lg = c.createLinearGradient(CX - w, 0, CX + w, 0), col = ws.ok ? '255,226,160' : '190,210,255';
        lg.addColorStop(0, 'rgba(' + col + ',0)'); lg.addColorStop(.5, 'rgba(' + col + ',.8)'); lg.addColorStop(1, 'rgba(' + col + ',0)');
        c.fillStyle = lg; c.fillRect(CX - w, 664, w * 2, 1.4);
    }
}
