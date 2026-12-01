// 体素世界数据（1/2）：沙丘地形。g: 0 地面 / 1 神殿 / 2 云
const WORLD = { items: [], ground: new Map(), N: 26 };
const addBlock = (h, c, o = {}) => WORLD.items.push({ h, c, g: 0, fly: 0, delay: 0, seed: 0, s: [1, 1, 1], ...o });

function noise2(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, s = t => t * t * (3 - 2 * t);
    const h = (a, b) => hash(a * 57 + b * 131);
    return lerp(lerp(h(xi, zi), h(xi + 1, zi), s(xf)), lerp(h(xi, zi + 1), h(xi + 1, zi + 1), s(xf)), s(zf));
}

function duneHeight(x, z) {
    const d = Math.max(Math.abs(x), Math.abs(z)), k = smooth((d - 12) / 8);
    return Math.max(0, Math.round(k * (3.6 * noise2(x * .09 + 3, z * .09) + 1.4 * noise2(x * .23, z * .23 + 7) - .5)));
}

function sandColor(x, z, y, depth) {
    const v = hash(x * 3.1 + z * 7.7 + y * 1.3), b = depth > 0 ? .8 : 1;
    return [(226 + v * 14 - 7) * b, (203 + v * 12 - 6) * b, (143 + v * 14 - 7) * b];
}

function buildTerrain() {
    const N = WORLD.N, key = (x, z) => x + ',' + z;
    for (let x = -N; x <= N; x++) for (let z = -N; z <= N; z++) WORLD.ground.set(key(x, z), duneHeight(x, z));
    for (let x = -N; x <= N; x++) for (let z = -N; z <= N; z++) {
        const top = WORLD.ground.get(key(x, z));
        const low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => WORLD.ground.get(key(x + a, z + b)) ?? top));
        for (let y = top; y >= Math.min(top, low + 1); y--) addBlock([x, y, z], sandColor(x, z, y, top - y));
    }
}
