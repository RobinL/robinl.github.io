import { variantFor } from '../variations.js';

// Interpolate through the forks so a daughter branch always starts on
// the parent. The same samples carry the grain, taper and growth clock.
function through(a, b, c, d, t) {
    return b + t * 0.5 * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) - a + d)));
}

export function cherrySkeleton(random, variant) {
    const range = (a, b) => a + (b - a) * random();
    const wood = [], sprays = [];
    const root = { x: range(632, 662), y: 496, at: 0 };
    const lean = range(-24, 26);
    const bend = range(-23, 21);
    const drop = range(-12, 28);
    const tilt = range(-0.09, 0.13);
    const fullness = range(0.85, 1.09);
    const habit = variantFor('blossom', random, variant);
    const spread = habit === 'vase' ? range(0.71, 0.84) : range(0.91, 1.04);
    const weight = habit === 'vase' ? range(-93, -52) : habit === 'weeping' ? range(24, 54) : 0;
    // Shift neighbouring branches together. Some crowns are quite
    // upright, others slope down to the left or hang low over the lawn.
    function shape(x, y, r) {
        const f = Math.max(0, Math.min(1, (490 - y) / 123));
        const arm = (x - 620) / 340;
        const px = x + f * (lean + range(-10, 10) + (spread - 1) * (x - 620))
            + bend * Math.exp(-(((y - 363) / 58) ** 2));
        // The further out a fruiting spur sits, the more its parent bends.
        // Lift the lower arms on a vase-shaped tree, leaving the top airy.
        const height = Math.min(1, Math.max(0, (y - 140) / 167));
        const py = y + f * (range(-8, 8) + Math.max(0, (310 - y) / 179) * drop + (x - 550) * tilt
            + weight * arm * arm * height);
        return [px, py, r];
    }
    function limb(from, radius, knots, speed = 965, local = false) {
        const controls = [[from.x, from.y, radius], ...knots.map(knot => {
            const [x, y, r] = local ? knot : shape(...knot);
            const px = Math.max(264, Math.min(1010, x));
            const top = Math.max(114, Math.min(230, 114 + (px - 707) * 1.12));
            return [px, Math.max(top, y), r];
        })];
        const points = [];
        let at = from.at;
        for (let i = 1; i < controls.length; i++) {
            const a = controls[Math.max(0, i - 2)], b = controls[i - 1], c = controls[i];
            const d = controls[i + 1] ?? c;
            const n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
            for (let j = i === 1 ? 0 : 1; j <= n; j++) {
                const value = k => through(a[k], b[k], c[k], d[k], j / n);
                const jitter = j === 0 || j === n ? 0 : range(-0.85, 0.85);
                const x = value(0) + jitter, y = value(1) - jitter;
                const prev = points.at(-1);
                if (prev) at += Math.hypot(x - prev.x, y - prev.y) / speed;
                points.push({ x, y, at, r: value(2) * range(0.94, 1.06) });
            }
        }
        for (let i = 0; i < points.length; i++) {
            const a = points[Math.max(0, i - 2)], b = points[Math.min(points.length - 1, i + 2)];
            const f = points[i].r / Math.max(0.1, Math.hypot(b.x - a.x, b.y - a.y));
            points[i].dx = (a.y - b.y) * f;
            points[i].dy = (b.x - a.x) * f;
        }
        wood.push(points);
        return t => points[Math.round(t * (points.length - 1))];
    }

    // Old cherries carry their weight on a few large spreading limbs.
    // Give the left arm the sky, and sweep the right below the shed.
    const trunk = limb(root, 36, [[639, 463, 24], [609, 425, 21], [590, 383, 24], [609, 335, 17]], 630);
    for (const side of [-1, 1]) {
        const x = root.x, base = trunk(range(0.12, 0.26));
        limb(base, 15, [[x + side * 33, 484, 10], [x + side * 72, 492, 5],
            [x + side * range(98, 132), 503, 0.7]], 650);
        limb(base, 11, [[x + side * 9, 498, 8], [x + side * range(23, 51), 517, 0.9]], 480);
    }
    const left = limb(trunk(0.61), 18, [[547, 346, 15], [515, 299, 12], [444, 279, 10],
        [404, 243, 8], [336, 251, 4], [284, 296, 1]]);
    const right = limb(trunk(0.83), 17, [[649, 356, 15], [712, 337, 13], [774, 277, 9],
        [841, 271, 7], [909, 293, 5], [966, 322, 1]]);
    const high = limb(trunk(0.88), 15, [[622, 288, 12], [589, 248, 10], [581, 193, 7],
        [613, 155, 4], [665, 131, 1]]);
    const upperLeft = limb(left(0.28), 10, [[503, 235, 7], [488, 202, 6], [425, 164, 4], [366, 164, 1]]);
    const upperRight = limb(right(0.33), 10, [[725, 274, 7], [687, 224, 5], [708, 180, 1]]);
    const west = limb(left(0.15), 9, [[492, 342, 6], [450, 330, 5], [387, 352, 1]]);
    const east = limb(right(0.37), 8, [[790, 327, 6], [852, 349, 4], [913, 375, 1]]);

    // Each spur forks again. The tips are the centres of the little
    // canopies. Leave a window over the nest and around the feeder.
    function spray(parent, fraction, x, y, width, hanging = false) {
        const p = parent(fraction);
        const size = width * fullness * range(0.84, 1.06);
        const tip = shape(x, y, 0.5);
        const bow = Math.min(range(9, 24), Math.abs(tip[0] - p.x) * 0.31);
        const mid = [p.x * 0.39 + tip[0] * 0.61, (p.y + tip[1]) / 2 - bow, 2.2];
        const q = limb(p, range(2.8, 5.7), [mid, tip], 965, true);
        sprays.push({ ...q(1), size, hanging });
        for (const side of [-1, 1]) {
            const u = q(range(0.38, 0.77));
            const ex = u.x + side * size * range(0.33, 0.61);
            const ey = Math.max(124, u.y + (hanging ? 1 : -1) * size * range(0.26, 0.59));
            const twig = limb(u, 1.8, [[ex, ey, 0.45]], 965, true);
            sprays.push({ ...twig(1), size: size * range(0.48, 0.81), hanging: hanging && random() < 0.48 });
        }
    }
    spray(left, 0.92, 308, 267, 82);
    spray(left, 0.75, 345, 203, 88);
    spray(left, 0.55, 428, 245, 73);
    spray(upperLeft, 0.71, 400, 142, 81);
    spray(upperLeft, 0.45, 500, 157, 93);
    spray(upperLeft, 0.28, 519, 221, 64);
    spray(high, 0.69, 573, 134, 90);
    spray(high, 0.89, 663, 142, 75);
    spray(high, 0.36, 638, 210, 72);
    if (random() < 0.6) spray(high, 0.42, 563, 238, 62, true);
    spray(upperRight, 0.73, 734, 203, 68);
    spray(upperRight, 0.32, 770, 241, 74);
    spray(right, 0.56, 868, 258, 70);
    spray(right, 0.85, 958, 296, 77);
    spray(left, 0.87, 299, 343, 53, habit !== 'vase');
    spray(west, 0.77, 404, 365, 65, habit !== 'vase');
    spray(west, 0.46, 468, 319, 60);
    spray(east, 0.61, 871, 368, 55, habit !== 'vase');
    spray(east, 0.38, 791, 349, 57);
    spray(right, 0.92, 970, 365, 55, habit !== 'vase');
    if (habit === 'vase') {
        spray(high, 0.59, range(503, 541), 134, 76);
        spray(upperRight, 0.84, range(703, 752), 140, 71);
        spray(upperLeft, 0.64, range(308, 360), 163, 69);
    } else if (habit === 'weeping') {
        for (const p of sprays) {
            if (p.y > 204 && Math.abs(p.x - 637) > 136 && random() < 0.54) p.hanging = true;
        }
    }
    // Even an unusually long arm must leave time for its last flowers.
    // Compress the wood and spur clocks together to preserve every joint.
    const latest = Math.max(...sprays.map(p => p.at));
    if (latest > 0.8) {
        const rate = 0.8 / latest;
        for (const branch of wood) for (const p of branch) p.at *= rate;
        for (const p of sprays) p.at *= rate;
    }
    return { root, wood, sprays, nest: right(0.2), habit };
}

// Trace the edges of one ribbon of bark. While the tip is running out
// along the limb, the older wood behind it broadens and fills in.
function outline(points, age, margin = 0) {
    const path = new Path2D();
    for (const side of [-1, 1]) {
        for (let i = 0; i < points.length; i++) {
            const p = points[side === -1 ? i : points.length - 1 - i];
            if (age < p.at) continue;
            const width = age == null ? side : side * Math.min(1 + margin, (age - p.at) * 18);
            path.lineTo(p.x + p.dx * width, p.y + p.dy * width);
        }
    }
    path.closePath();
    return path;
}

// Cache pencil work on each branch once. Only the growing tip needs
// to be clipped each frame, and only until it reaches its full girth.
function bark(points, random) {
    const r = Math.ceil(Math.max(...points.map(p => p.r))) + 3;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const x = Math.floor(Math.min(...xs)) - r, y = Math.floor(Math.min(...ys)) - r;
    const image = document.createElement('canvas');
    image.width = Math.ceil(Math.max(...xs)) + r - x;
    image.height = Math.ceil(Math.max(...ys)) + r - y;
    const ctx = image.getContext('2d');
    ctx.translate(-x, -y);
    ctx.lineJoin = ctx.lineCap = 'round';
    const shape = outline(points);
    ctx.strokeStyle = '#673f36';
    ctx.lineWidth = Math.min(r * 0.24, 2.5);
    ctx.stroke(shape);
    ctx.fillStyle = '#925f4c';
    ctx.fill(shape);
    ctx.save();
    ctx.clip(shape);

    // The side looking up and left catches the sun.
    const mid = points[Math.floor(points.length / 2)];
    const side = mid.dx * 0.73 + mid.dy > 0 ? 1 : -1;
    for (const [edge, colour] of [[-0.21, '#bf8968'], [-0.74, '#deb383'], [0.28, '#795042'], [0.8, '#5e403d']]) {
        ctx.beginPath();
        const outside = Math.sign(edge) * 1.12 * side;
        for (const p of points) ctx.lineTo(p.x + p.dx * outside, p.y + p.dy * outside);
        for (let i = points.length - 1; i >= 0; i--) {
            const p = points[i];
            const f = (edge + 0.14 * Math.sin(i * 0.45 + edge * 7) + (random() - 0.5) * 0.14) * side;
            ctx.lineTo(p.x + p.dx * f, p.y + p.dy * f);
        }
        ctx.fillStyle = colour;
        ctx.fill();
    }
    for (let i = 0; i < r * 1.7; i++) {
        const offset = random() * 2 - 1, phase = random() * 6;
        const start = Math.floor(random() * points.length);
        const count = 3 + Math.floor(random() * 19);
        ctx.beginPath();
        for (let j = start; j < start + count && j < points.length; j++) {
            const p = points[j];
            const u = offset + Math.sin(phase + j * 0.52) * 0.12;
            ctx.lineTo(p.x + p.dx * u, p.y + p.dy * u);
        }
        ctx.lineWidth = 0.4 + random() * 1.75;
        ctx.strokeStyle = i % 3 ? '#492b3163' : '#ffe2a781';
        ctx.stroke();
    }
    // Horizontal lenticels and broken flecks of lichen.
    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.r < 2) continue;
        for (let j = 0; j < p.r * 2.4; j++) {
            const u = random() * 2 - 1;
            const px = p.x + p.dx * u + random() * 5, py = p.y + p.dy * u + random() * 5;
            ctx.fillStyle = j % 2 ? '#fff3d043' : '#3a22264b';
            ctx.fillRect(px, py, random() * 2.1, random() * 2.1);
            if (j) continue;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - 0.43 * p.dx, py - 0.43 * p.dy);
            ctx.lineWidth = 0.8;
            ctx.strokeStyle = i % 3 ? '#4d3036a3' : '#ffeabea5';
            ctx.stroke();
            if (random() < 0.73) continue;
            for (let k = 0; k < 8; k++) {
                ctx.fillStyle = k % 2 ? '#8d9b456e' : '#e3d98187';
                ctx.beginPath();
                ctx.arc(px + random() * 9, py + random() * 8, random() * 2.4, 0, 2 * Math.PI);
                ctx.fill();
            }
        }
    }
    if (r > 24) {
        // Rings of exposed grain around an old broken spur.
        const p = points[Math.round(points.length * 0.45)];
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.dy, p.dx));
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.ellipse(1 + i * 0.26, 0, 11 - 1.65 * i, 18 - 2.74 * i, 0.14 - i * 0.05, 0, Math.PI * 2);
            ctx.fillStyle = ['#6e3e30cc', '#ac7452', '#dbac76', '#733b2eee', '#442630'][i];
            ctx.fill();
        }
    }
    ctx.restore();
    if (points[0].at) {
        // Lose the cut end in the parent's wood. The long streaks of
        // grain then run through the crotch instead of ending at a seam.
        const p = points[0], q = points[Math.min(Math.ceil(p.r / 3), points.length - 1)];
        const wash = ctx.createLinearGradient(p.x, p.y, q.x, q.y);
        wash.addColorStop(0, '#000');
        wash.addColorStop(1, '#0000');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = wash;
        ctx.fillRect(x, y, image.width, image.height);
    }
    return { image, points, x, y };
}

export function paintWood(wood, random) {
    const limbs = [], twigs = [];
    for (const points of wood) {
        if (points[0].r < 6) twigs.push({ points, shape: outline(points) });
        else limbs.push(bark(points, random));
    }
    return (ctx, t) => {
        for (const { image, points, x, y } of limbs) {
            if (t <= points[0].at) continue;
            const growing = t < points.at(-1).at + 0.086;
            if (growing) {
                ctx.save();
                ctx.clip(outline(points, t, 0.45));
            }
            ctx.drawImage(image, x, y);
            if (growing) ctx.restore();
        }
        // Fine twigs just need an ink edge and one wash. Batch them
        // instead of allocating a separate bark painting for each one.
        const tips = new Path2D();
        for (const { points, shape } of twigs) {
            if (t <= points[0].at) continue;
            if (t >= points.at(-1).at + 0.06) tips.addPath(shape);
            else tips.addPath(outline(points, t));
        }
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.08;
        ctx.strokeStyle = '#674132';
        ctx.fillStyle = '#996853';
        ctx.stroke(tips);
        ctx.fill(tips);
        ctx.restore();
    };
}
