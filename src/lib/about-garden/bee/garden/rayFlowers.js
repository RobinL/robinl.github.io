// Project each ray of a flower separately. These are the letter flowers'
// painted petals seen at an angle, with the outer rays opening first.
function corolla(brush, family, point, size, lean, palette) {
    brush.nectar(point);
    const { stamp, range, pick, custom } = brush;
    const dahlia = family === 'dahlia';
    const cone = family === 'coneflower';
    const tilt = cone ? range(0.24, 0.49) : range(0.55, 0.96);
    const spin = range(-0.4, 0.4);
    const rings = dahlia ? [16, 13, 10, 7] : cone ? [15] : [pick([7, 8, 9])];
    for (const [ring, count] of rings.entries()) {
        const length = (0.43 - 0.086 * ring) * size;
        const rays = Array.from({ length: count }, (_, i) => {
            const angle = (i + ring * 0.41) * Math.PI * 2 / count + spin + range(-0.052, 0.052);
            return { dx: Math.sin(angle), depth: -Math.cos(angle) };
        });
        // Front petals overlap their neighbours on the far side of the disc.
        for (const { dx, depth } of rays.sort((a, b) => a.depth - b.depth)) {
            const dy = tilt * depth + (cone ? 0.61 : 0);
            const spread = Math.hypot(dx, dy);
            const angle = Math.atan2(dx, -dy) + lean;
            const at = point.at + ring * 0.041 + range(0, 0.067);
            const height = length * Math.max(0.27, spread) * range(0.87, 1.1);
            const width = length * (cone ? 0.31 : dahlia ? 0.57 : 0.92) * range(0.88, 1.06);
            const colour = pick(palette);
            stamp('bloom-' + colour, { ...point, at }, height, {
                width, angle, anchorY: 1.09, unfold: angle * 0.67, duration: 0.19
            });
        }
    }
    const disk = (dahlia ? 0.17 : cone ? 0.36 : 0.29) * size;
    const at = point.at + 0.14;
    const centre = cone ? 'coreopsis' : family;
    stamp('bloom-' + centre + '-centre', { ...point, at }, disk * (cone ? 0.84 : tilt), {
        width: disk, anchorY: cone ? 0.84 : 0.5, angle: lean, duration: 0.18
    });
    if (!cone) return;
    // Pinpricks of pollen catch the light on the raised cone.
    const seeds = Array.from({ length: 18 }, (_, i) => ({
        x: Math.sin(i * 2.4) * Math.sqrt(i) * 0.104, y: Math.cos(i * 2.4) * Math.sqrt(i) * 0.082 - 0.34
    }));
    custom((ctx, t) => {
        if (t <= at + 0.08) return;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(lean);
        ctx.fillStyle = '#feba49';
        const d = disk * Math.min(1, (t - at - 0.08) / 0.18);
        for (const seed of seeds) ctx.fillRect(seed.x * d, seed.y * d, d * 0.086, d * 0.09);
        ctx.restore();
    });
}

// Competing side shoots bend outwards into free light. Each may end in an
// unopened bud. The first fork is always the tallest and goes to full bloom.
export function rayFlowers(brush, type, width, height, x, y) {
    const { shoot, range, pick, leaf, stamp, tint } = brush;
    const dahlia = type === 'dahlia';
    const cosmos = type === 'cosmos';
    const colours = dahlia ? ['dahlia', 'clematis', 'zinnia'] :
        cosmos ? ['cosmos', 'anemone', 'flax'] : ['cosmos', 'coreopsis', 'geranium'];
    const family = pick(colours);
    const colour = tint < -0.35 ? 1 : tint > 0.35 ? 3 : 2;
    const palette = [colour, colour, pick([1, 2, 3])].map(i => family + '-petal-' + i);
    const foliage = dahlia ? 'rose' : cosmos ? 'fern' : 'lance';
    const lean = range(-0.16, 0.16);
    const headSize = Math.min(height * (dahlia ? 0.37 : cosmos ? 0.23 : 0.33), width * 0.6, 77);
    const base = { x, y };
    brush.pivot(base, height);
    const reach = Math.min(width * 0.47, height * 0.44);
    const ends = [];
    function shootTo(root, dx, h, size, bud) {
        const top = { x: x + dx, y: y - h + size * 0.48 };
        const bend = { x: root.x * 0.42 + top.x * 0.58 + height * range(-0.1, 0.1),
            y: root.y * 0.39 + top.y * 0.61 };
        const weight = (cosmos ? 0.011 : 0.019) * height;
        const stem = shoot(root, bend, top, Math.max(1, weight * (root === base ? 1 : 0.7)), root === base ? 0.48 : 0.32);
        const nodes = root === base ? 5 : 3;
        for (let j = 0; j < nodes; j++) {
            const p = stem(0.12 + j * 0.66 / nodes);
            const length = (root.y - top.y) * range(0.24, 0.38) * (1 - j / nodes * 0.56);
            const sign = j % 2 ? 1 : -1;
            leaf(foliage, p, length, sign * range(0.61, 1.36));
            if (!cosmos) leaf(foliage, p, length * 0.72, -sign * range(0.65, 1.25));
        }
        const tip = stem(1);
        const angle = dx / height * 0.65 + range(-0.29, 0.29);
        if (bud) {
            // The folded outer petal stays on the stem as the disc opens.
            brush.later(next => corolla(next, type, { ...tip, at: 0.1 }, size * 1.14, angle, palette));
            stamp('bloom-' + palette[0], tip, size * 0.41, { width: size * 0.26, angle });
            for (const side of [-1, 1]) leaf('lance', tip, size * 0.28, angle + side * 0.32);
        } else {
            ends.push({ tip, size, angle });
        }
        return stem;
    }
    const leader = shootTo(base, lean * width, height, headSize, false);
    const tiers = cosmos && width > 85 ? 2 : 1;
    for (let tier = 0; tier < tiers; tier++) {
        for (const sign of [-1, 1]) {
            const node = range(0.09, 0.22) + tier * 0.23;
            const h = height * (range(0.51, 0.68) + tier * 0.14);
            const dx = sign * reach * (tier ? 0.71 : range(0.84, 1.02));
            const stem = shootTo(leader(node), dx, h, headSize * range(0.64, 0.88), range(0, 1) < 0.12);
            if (!tier && height > 96) {
                shootTo(stem(0.58), dx * range(0.77, 1.3), height * 0.84, headSize * 0.59, true);
            }
        }
    }
    for (const { tip, size, angle } of ends) corolla(brush, type, tip, size, angle, palette);
    return leader(1);
}
