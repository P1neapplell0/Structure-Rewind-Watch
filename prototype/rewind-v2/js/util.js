// 逻辑画布 1280x720，内部渲染分辨率为逻辑尺寸的 PX 倍
const W = 1280, H = 720, TAU = Math.PI * 2, CX = W / 2, CY = H / 2, PX = 1.25;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; };
const easeBack = x => { x = clamp(x); return 1 + 2.9 * Math.pow(x - 1, 3) + 1.9 * Math.pow(x - 1, 2); };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SERIF = '"Songti SC","STSong","Noto Serif SC","Source Han Serif SC",serif';

function mixHex(a, b, k) {
    const f = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
    return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')';
}

// 逐字排版（不依赖 letterSpacing），alphaOf(i) 给出每个字的透明度并带轻微上浮
function textRow(c, str, x, y, size, gap, fill, alphaOf) {
    c.font = size + 'px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'middle';
    const step = size + gap, x0 = x - (str.length - 1) * step / 2;
    for (let i = 0; i < str.length; i++) {
        const a = alphaOf ? alphaOf(i) : 1;
        if (a <= .003) continue;
        c.globalAlpha = a; c.fillStyle = fill;
        c.fillText(str[i], x0 + i * step, y + (1 - a) * 10);
    }
    c.globalAlpha = 1;
}
