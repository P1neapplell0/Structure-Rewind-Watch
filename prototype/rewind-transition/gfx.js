// 仅使用 Minecraft GuiGraphics 能做到的图元：fill / 旋转矩形线段 / 分段圆弧 / 文字
const W = 480, H = 270, TAU = Math.PI * 2;      // 逻辑 GUI 尺寸（实际画布按 2 倍显示）
let ctx = null;
function setCtx(c) { ctx = c; }

const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut3 = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn3 = x => Math.pow(clamp01(x), 3);
const easeOutBack = x => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function col(rgb, a) { return `rgba(${(rgb >> 16) & 255},${(rgb >> 8) & 255},${rgb & 255},${clamp01(a)})`; }

function fill(x, y, w, h, rgb, a) {
    if (a <= 0.003 || w <= 0 || h <= 0) return;
    ctx.fillStyle = col(rgb, a);
    ctx.fillRect(x, y, w, h);
}

function line(x1, y1, x2, y2, th, rgb, a) {
    if (a <= 0.003) return;
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    ctx.fillStyle = col(rgb, a);
    ctx.fillRect(0, -th / 2, Math.hypot(x2 - x1, y2 - y1) + 0.4, th);
    ctx.restore();
}

// 角度制，0° 指向右侧，顺时针为正（屏幕坐标）
function arc(r, startDeg, sweepDeg, th, rgb, a) {
    if (a <= 0.003 || r <= 0) return;
    for (let d = 0; d < sweepDeg; d += 3) {
        const p = (startDeg + d) * Math.PI / 180, q = (startDeg + Math.min(d + 3, sweepDeg)) * Math.PI / 180;
        line(Math.cos(p) * r, Math.sin(p) * r, Math.cos(q) * r, Math.sin(q) * r, th, rgb, a);
    }
}

function text(str, x, y, size, rgb, a) {
    if (a <= 0.003) return;
    ctx.font = `${size}px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = col(rgb, a);
    ctx.fillText(str, x, y);
}

// 矩形渐变暗角：由外向内的若干层空心矩形框
function vignette(strength) {
    if (strength <= 0.003) return;
    const steps = 22, step = 5;
    for (let i = 0; i < steps; i++) {
        const a = strength * Math.pow(1 - i / steps, 2.2) * 0.2;
        const o = i * step;
        fill(o, o, W - 2 * o, step, 0x02040b, a);
        fill(o, H - o - step, W - 2 * o, step, 0x02040b, a);
        fill(o, o + step, step, H - 2 * o - 2 * step, 0x02040b, a);
        fill(W - o - step, o + step, step, H - 2 * o - 2 * step, 0x02040b, a);
    }
}

// 圆形光圈：圆外全黑，每 2 像素一行做左右两段填充
function irisBlack(cx, cy, r) {
    const rgb = 0x02040b;
    if (r <= 0) { fill(0, 0, W, H, rgb, 1); return; }
    for (let y = 0; y < H; y += 2) {
        const dy = y + 1 - cy;
        if (Math.abs(dy) >= r) { fill(0, y, W, 2, rgb, 1); continue; }
        const half = Math.sqrt(r * r - dy * dy);
        fill(0, y, Math.max(0, cx - half), 2, rgb, 1);
        fill(cx + half, y, W - cx - half, 2, rgb, 1);
    }
}
