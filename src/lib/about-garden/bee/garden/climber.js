export function raceme({ shoot, stamp, head, range }, origin, length, type) {
    const dx = range(-9, 9);
    const line = shoot(origin, { x: origin.x + dx, y: origin.y + length * 0.54 },
        { x: origin.x + dx * 0.56, y: origin.y + length }, 1.5, 0.21);
    const count = Math.ceil(length / 4.4);
    for (let i = 0; i < count; i++) {
        const t = (i + 1) / count;
        const p = line(t);
        const sign = i % 2 === 0 ? -1 : 1;
        const size = range(11, 16) * (1.1 - t * 0.64);
        if (type === 'wisteria') {
            stamp('head-bluebell', p, size, { flip: sign < 0, anchorX: 0.1, anchorY: 0.1,
                angle: sign * (t - 0.6), duration: 0.14 });
        } else {
            head('daisy', { ...p, x: p.x + sign * size * 0.33 }, size * 0.84);
        }
    }
}

// Follow the stems out from the root. Each leaf, tendril and bloom inherits
// its node's arrival time so that even a hanging spray opens from the base.
function tendril({ custom, range }, p, angle) {
    const length = range(13, 24);
    const turns = range(1.2, 1.85);
    const curl = range(4, 7);
    const path = new Path2D();
    path.moveTo(0, 0);
    path.quadraticCurveTo(2, -length * 0.6, length, -curl);
    for (let i = 1; i <= 30; i++) {
        const a = turns * i / 30 * Math.PI * 2;
        const r = curl * (1 - 0.88 * i / 30);
        path.lineTo(length + Math.sin(a) * r, -Math.cos(a) * r);
    }
    custom((ctx, t) => {
        if (t <= p.at) return;
        const scale = Math.min(1, (t - p.at) / 0.24);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.scale(scale, scale);
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = '#576f34';
        ctx.stroke(path);
        ctx.restore();
    });
}

// Open six to eight pointed petals in two staggered whorls.
function clematis({ stamp, range, pick }, p, size, colour) {
    const count = pick([6, 6, 7, 8]);
    const phase = range(0, Math.PI);
    const tilt = range(0.64, 1);
    for (const layer of [0, 1]) {
        for (let i = layer; i < count; i += 2) {
            const angle = phase + (i + range(-0.07, 0.07)) * Math.PI * 2 / count;
            const h = size * range(0.48, 0.55) * (1 - (1 - tilt) * Math.cos(angle) ** 2);
            const key = layer && colour === 1 && tilt > 0.85 ? 3 : colour;
            stamp('bloom-clematis-petal-' + key, { ...p, at: p.at + layer * 0.04 }, h,
                { angle, width: size * 0.31, unfold: range(-0.9, 0.9), duration: 0.15 });
        }
    }
    stamp('bloom-clematis-centre', { ...p, at: p.at + 0.08 }, size * 0.35 * tilt,
        { width: size * 0.35, anchorY: 0.5, duration: 0.12 });
}

// Pea flowers have an upright, fan-shaped standard, two folded wings and a
// pale keel. The small flowers and buds at the tip of the spray open last.
function sweetPeas({ stamp, range, shoot }, p, size, colour, side, hanging) {
    const y = p.y + (hanging ? 1 : -1) * size * 0.92;
    const stem = shoot(p, { x: p.x, y }, { x: p.x + size * side * 0.35, y }, 1.2, 0.1);
    for (let i = 0; i < 3; i++) {
        const sign = i % 2 ? -side : side;
        const root = stem(0.21 + i * 0.39);
        const h = size * (0.56 - i * 0.102);
        const tip = shoot(root, { x: root.x + sign * h * 0.45, y: root.y },
            { x: root.x + sign * h * 0.53, y: root.y - h * 0.24 }, 1, 0.035)(1);
        const angle = sign * range(0.48, 1.06);
        stamp('bloom-' + (colour === 1 ? 'ranunculus' : 'cosmos') + '-petal-' + colour, tip, h,
            { angle, width: h * 1.12, unfold: angle, duration: 0.14 });
        for (const s of [-1, 1]) {
            stamp('bloom-' + (colour === 2 ? 'ranunculus' : 'geranium') + '-petal-' + colour, tip, h * 0.77,
                { angle: angle + s * 0.86, width: h * 0.53, unfold: s * 0.8, duration: 0.15 });
        }
        stamp('bloom-anemone-petal-3', tip, h * 0.51, { angle: angle + sign * 0.28, width: h * 0.28 });
    }
}

// Space the flowers across the whole vine, including crossing shoots.
function dress(brush, branches, species) {
    const { pick, range, random, tint, leaf, head } = brush;
    const pea = species === 'sweetPea';
    const rose = species === 'rose';
    const hanging = species === 'wisteria';
    const colour = tint > 0.38 ? 2 : pick([1, 3]);
    const foliage = pea ? 'lance' : rose ? 'rose' : 'sprig';
    const clusters = [];
    for (const { curve, length } of branches) {
        const n = Math.ceil(length / (pea ? 14 : 17));
        for (let i = 0; i < n; i++) {
            const t = (i + range(0.55, 0.97)) / n;
            const p = curve(t);
            const prev = curve(t - 0.05);
            const direction = Math.atan2(p.x - prev.x, prev.y - p.y);
            const side = i % 2 ? -1 : 1;
            const d = range(19, 32) * (1 - t * 0.28);
            leaf(foliage, p, d, direction + side * range(0.48, 1.36));
            leaf(foliage, p, d * 0.81, direction - side * range(0.73, 1.63));
            if (!rose && !hanging && random() < 0.29) {
                tendril(brush, p, direction - Math.PI / 2 - side * range(0.54, 1.4));
            }
            if (random() < 0.32) continue;
            const gap = hanging ? 26 : pea ? 34 : rose ? 39 : 53;
            if (clusters.some(q => hanging ? Math.abs(p.x - q.x) < gap
                : Math.hypot(p.x - q.x, p.y - q.y) < gap)) continue;
            clusters.push({ ...p, at: p.at + 0.04, side });
        }
    }
    for (const p of clusters) {
        if (hanging) {
            // Shorten pendants along the low curve to keep them above the prose.
            const length = Math.min(range(36, 75), 84 - p.y);
            raceme(brush, p, length, 'wisteria');
            brush.nectar({ x: p.x, y: p.y + length * 0.42 });
        } else if (rose) {
            head('rose', p, range(17, 35), range(-0.54, 0.54));
        } else {
            brush.nectar(p);
            if (pea) sweetPeas(brush, p, range(20, 29), colour, p.side, p.side > 0 && p.y < 20);
            else clematis(brush, p, range(25, 42), colour);
        }
    }
}

// A shallow, climbing S from behind the portrait, with a shorter trailing stem.
export function garland(brush, width, species) {
    const { shoot, range } = brush;
    const rise = range(14, 28);
    const start = shoot({ x: 0, y: 22 }, { x: width * 0.33, y: 62 },
        { x: width * 0.59, y: 4 }, 2, 0.33);
    const end = shoot(start(1), { x: width * 0.84, y: -rise - 17 },
        { x: width, y: -rise }, 1.5, 0.27);
    const trail = shoot(start(0.54), { x: width * 0.67, y: 60 },
        { x: width * 0.79, y: 25 }, 1.3, 0.33);
    const branches = [{ curve: start, length: width * 0.6 },
        { curve: end, length: width * 0.44 }, { curve: trail, length: width * 0.5 }];
    for (let i = 1; i < 5; i++) {
        const node = i < 3 ? start(i / 3) : end((i - 3) / 2);
        const size = range(15, 27);
        const curve = shoot(node, { x: node.x + 12, y: node.y - size },
            { x: node.x + 41, y: node.y - size }, 1.2, 0.15);
        branches.push({ curve, length: 50 });
    }
    dress(brush, branches, species);
    tendril(brush, end(1), -0.32);
}
