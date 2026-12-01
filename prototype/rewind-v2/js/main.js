const P = { restore: 2.5, outcome: 'success' };
const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
let t = 0, playing = true, speed = 1, lastWall = performance.now(), lastT = -9, R = null;

const art0 = mkCanvas(Math.round(W * PX), Math.round(H * PX)), art1 = mkCanvas(Math.round(W * PX), Math.round(H * PX));
const c0 = art0.getContext('2d'), c1 = art1.getContext('2d');
const uiCv = $('ui'), cu = uiCv.getContext('2d');
const CLOUDS = WORLD.items.filter(b => b.g === 2).length;

function total() { return timeline(0, P).total; }

function frame() {
    const ws = timeline(t, P);
    c0.setTransform(PX, 0, 0, PX, 0, 0); c1.setTransform(PX, 0, 0, PX, 0, 0);
    drawArt0(c0, ws); drawArt1(c1, ws); drawUI(cu, ws);
    if (!R) return ws;
    R.uploadInstances(b => blockState(b, ws, t));
    R.uploadArt(0, art0); R.uploadArt(1, art1);
    const post = Object.assign({}, ws.post);
    if (q.has('nofx')) Object.assign(post, { ca: 0, blur: 0, tear: 0, warp: 0, ripA: 0, bloom: 0, shaft: 0, grain: 0 });
    if (Math.abs(t - lastT) > .2 || t < lastT) post.trail = 0;
    lastT = t;
    R.draw({
        env: environment(ws.sunA), cam: ws.cam, sceneVis: ws.apert > 2 ? 1 : 0, cloudCount: CLOUDS, time: t,
        art: [{ alpha: 1, gain: 1 }, { alpha: 1, gain: 2.2 }], post,
    });
    return ws;
}

function updateHud(ws) {
    const T = total();
    $('seek').value = Math.round(t / T * 1000);
    $('tl').textContent = t.toFixed(2) + 's / ' + T.toFixed(1) + 's';
    const marks = [['拨表', 0, 1.2], ['倒流', 1.2, 4.15], ['坠入', 4.15, WIND], ['重塑', WIND, ws.lock], ['归位', ws.lock, ws.open0 + .6], ['揭幕', ws.open0 + .6, T]];
    $('phases').innerHTML = marks.map(([n, a, b]) =>
        '<div class="ph' + (t >= a && t < b ? ' on' : '') + '" style="left:' + a / T * 100 + '%;width:' + (b - a) / T * 100 + '%"><b>' + n + '</b>' + a.toFixed(1) + '–' + b.toFixed(1) + 's</div>').join('');
}

function loop(now) {
    const dt = Math.min(.1, (now - lastWall) / 1000); lastWall = now;
    if (playing) { t += dt * speed; if (t > total() + .5) t = 0; }
    updateHud(frame()); requestAnimationFrame(loop);
}

function init() {
    try { R = new Renderer($('stage')); } catch (e) { $('err').textContent = '无法初始化 WebGL2：' + e.message; console.error(e); }
    uiCv.width = Math.round(W * PX); uiCv.height = Math.round(H * PX);
    $('play').onclick = () => { playing = !playing; $('play').textContent = playing ? '暂停' : '播放'; };
    $('restart').onclick = () => { t = 0; playing = true; $('play').textContent = '暂停'; };
    $('seek').oninput = e => { t = e.target.value / 1000 * total(); playing = false; $('play').textContent = '播放'; };
    $('outcome').onchange = e => { P.outcome = e.target.value; };
    $('restore').oninput = e => { P.restore = +e.target.value; $('restoreV').textContent = P.restore.toFixed(1) + 's'; };
    $('speed').onchange = e => { speed = +e.target.value; };
    if (q.has('restore')) { P.restore = +q.get('restore'); $('restore').value = P.restore; $('restoreV').textContent = P.restore.toFixed(1) + 's'; }
    if (q.get('outcome')) { P.outcome = q.get('outcome'); $('outcome').value = P.outcome; }
    if (q.has('t')) { t = +q.get('t'); playing = false; $('play').textContent = '播放'; }
    requestAnimationFrame(loop);
}
init();
