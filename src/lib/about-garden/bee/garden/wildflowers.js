import { deflection } from '../../wind';
// Shade, body and sunlit rim. A clump shares a family of washes.
const colours = {
    lupin: [
        ['#514670', '#8878c4', '#dfceed'], ['#783761', '#ce628e', '#ffd2cf'],
        ['#8f4c42', '#ef936f', '#fff1b9'], ['#815634', '#e7b557', '#fff7c7']
    ],
    delphinium: [
        ['#3b4483', '#628fcf', '#c8ecfa'], ['#41377d', '#7167c2', '#d9d0fb'],
        ['#613876', '#9966ba', '#f1d1f5']
    ],
    bleedingHeart: [
        ['#83395e', '#d6538a', '#ffd5e4'], ['#943347', '#ed666f', '#ffe1cb']
    ]
};

// Paint a handful of individual florets at double size. A spike can carry
// dozens of these, but the fine pencil work only needs to happen once.
function floret(brush, type, palette) {
    const { range, random } = brush;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 32, 32);
    const [shade, petal, rim] = palette;
    const wash = ctx.createRadialGradient(-4, -9, 0, 0, 0, 15);
    wash.addColorStop(0, rim);
    wash.addColorStop(range(0.45, 0.7), petal);
    wash.addColorStop(1, shade);
    function line(d, fill, edge = shade, width = 0.95) {
        const path = new Path2D(d);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(path);
        }
        ctx.strokeStyle = edge;
        ctx.lineWidth = width;
        ctx.stroke(path);
    }
    function dot(x, y, r, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
    }
    if (type === 'lupin') {
        // The tall standard, two wing petals and a pale patch above the keel.
        line('M-10 6C-7 -1 -8 -11 1 -12C10 -14 14 -4 7 2Q0 9 -10 6Z', wash);
        line('M-5 3Q2 -10 8 -6Q9 1 -5 3Z', '#fff3ce', rim);
        line('M-10 6Q-6 -3 8 1Q16 6 4 10Q-6 12 -10 6Z', petal);
        line('M-8 6Q-2 9 10 4M-4 4L3 5', null, rim);
    } else if (type === 'delphinium') {
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 0.4 + range(-0.1, 0.1));
            line('M0 1C-6 -4 -7 -14 -2 -13Q1 -16 3 -12C9 -13 6 -5 0 1Z', wash);
            line('M0 -2Q-3 -8 -2 -11M0 -2L3 -9', null, '#f3eeff78', 0.8);
        }
        dot(0, 0, 4.4, shade);
        for (let i = 0; i < 6; i++) dot(Math.sin(i) * 3, Math.cos(i) * 3, range(1.45, 2.6), '#fff9dd');
        dot(0, 0, 1.7, '#654235');
    } else if (type === 'bleedingHeart') {
        line('M0 1C-7 5 -3 12 0 15C5 10 5 4 0 1Z', '#fff8e7', '#b4787a');
        for (let i = 0; i < 2; i++) {
            ctx.scale(-1, 1);
            line('M0 -8C-3 -17 -15 -10 -11 -2C-10 2 -6 5 -10 9Q-4 9 0 0Z', wash);
            line('M-7 -9Q-11 -3 -6 1M-2 -7L-3 -1', null, rim);
        }
    } else {
        // An umbellet is itself a fan of little flowers on hair-fine stalks.
        for (let i = -3; i <= 3; i++) {
            const x = i * 3.5 + range(-0.55, 0.55);
            const y = i * i * 0.55 + range(-8, -4);
            line(`M0 9L${x} ${y}`, null, '#76824b', 1.5);
            dot(x, y, 4, '#b1a96b');
            for (let j = 0; j < 4; j++) dot(x + Math.sin(j * 1.57) * 2, y + Math.cos(j * 1.57) * 2, 2.6, '#fffdeb');
            dot(x, y, 1.3, '#dbac57');
        }
    }
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 130; i++) {
        dot(range(-14, 14), range(-14, 14), random(), i % 2 ? '#fffbe53b' : '#39273723');
    }
    return canvas;
}

function unfold(brush, images, point, size, angle, aspect = 1, anchor = 0) {
    const image = brush.pick(images);
    const start = Math.min(0.9, point.at + brush.range(0, 0.055));
    const duration = Math.min(1 - start, brush.range(0.16, 0.27));
    brush.custom((ctx, t) => {
        if (t <= start) return;
        const open = Math.sin(Math.min(1, (t - start) / duration) * Math.PI / 2);
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(angle * open + 0.21 * deflection(ctx, angle));
        ctx.scale(size * open * aspect / 32, size * open / 32);
        ctx.drawImage(image, -16, -16 - anchor, 32, 32);
        ctx.restore();
    });
}

function spike(brush, images, cane, height, lupin) {
    const { shoot, range, leaf } = brush;
    const size = Math.min(30, height * (lupin ? range(0.119, 0.141) : range(0.13, 0.17)));
    for (let i = 0; i < 4; i++) {
        const point = cane(0.09 + i * 0.1);
        const sign = i % 2 ? 1 : -1;
        const d = Math.min(27, height * range(0.11, 0.16));
        if (lupin) {
            const joint = shoot(point, { x: point.x + sign * d * 0.32, y: point.y - 2 },
                { x: point.x + sign * d * 0.6, y: point.y - d * 0.58 }, 1.25, 0.075)(1);
            for (let j = -3; j <= 3; j++) {
                leaf('lance', joint, d * (1 - Math.abs(j) * 0.11), sign * 0.8 + j * 0.46);
            }
        } else leaf('oak', point, d * 1.55, sign * range(0.68, 1.28));
    }
    const n = Math.round(height / size * (lupin ? 3.3 : 1.9));
    const start = range(0.4, 0.52);
    const turn = range(0, 6.28);
    for (let i = 0; i <= n; i++) {
        const p = i / n;
        const joint = cane(start + p * (1 - start));
        const side = Math.sin(i * 2.4 + turn);
        const d = size * (1 - p * p * 0.64) * range(0.89, 1.1);
        const dx = side * d * (lupin ? 0.41 : 0.54);
        const fork = shoot(joint, { x: joint.x + dx, y: joint.y },
            { x: joint.x + dx, y: joint.y - d * 0.16 }, 1.25, 0.05);
        const angle = lupin ? -side * 0.48 : range(-0.65, 0.65);
        if (i === Math.floor(n * 0.55)) brush.nectar(fork(1));
        unfold(brush, images, fork(1), d, angle, (side < 0 ? -1 : 1) * range(0.77, 1.1));
    }
}

function umbel(brush, images, centre, size) {
    const { shoot, range } = brush;
    const count = Math.round(range(8, 12));
    const slope = range(-0.24, 0.24);
    const depth = range(0.21, 0.46);
    const shape = range(1.5, 3.1);
    for (let i = 0; i <= count; i++) {
        const u = 2 * (i + range(-0.19, 0.19)) / count - 1;
        const dx = size * u;
        const dy = size * (Math.abs(u) ** shape * depth - 0.84 + slope * u + range(-0.11, 0.11));
        const ray = shoot(centre, { x: centre.x + dx * 0.37, y: centre.y + dy * 0.54 },
            { x: centre.x + dx, y: centre.y + dy }, 0.9, range(0.12, 0.19));
        if (i === Math.floor(count / 2)) brush.nectar(ray(1));
        unfold(brush, images, ray(1), size * range(0.45, 0.67), u * 0.64, 1, 9);
        if (i % 2 && size > 13) unfold(brush, images, ray(0.78), size * 0.34, u * 0.69, 1, 9);
    }
}

function hearts(brush, images, width, height, x, y) {
    const { pick, shoot, leaf, range } = brush;
    const sign = pick([-1, 1]);
    const reach = Math.min(width * 0.49 + 10, height * 0.63);
    let highest;
    for (let i = 0; i < (width < 48 ? 1 : 2); i++) {
        const side = i ? -sign : sign;
        const h = i ? height * range(0.61, 0.77) : height;
        const base = { x: x - side * reach * range(0, 0.26), y, at: i * 0.12 };
        brush.pivot(base, h);
        const elbow = { x: x - side * reach * range(0.51, 0.77), y: y - h * 0.82 };
        const stem = shoot(base, { x: x - side * reach * range(0.82, 1.08), y: y - h * 0.63 },
            elbow, Math.max(1.55, h * 0.015), 0.38);
        const fall = range(0.33, 0.61);
        const tip = { x: x + side * reach * (i ? range(0.52, 0.9) : 1), y: y - h * (1.2 - fall) };
        const arc = shoot(stem(1), { x, y: y - h * 1.2 }, tip, 1.8, 0.34);
        if (!i) highest = arc(0.38 / (0.38 + fall));
        const span = Math.abs(tip.x - elbow.x);
        const count = Math.max(4, Math.round(span / Math.min(20, h * 0.117)));
        for (let j = 0; j < 5; j++) {
            const node = stem(j * 0.13 + 0.12);
            const room = width / 2 + 23 - Math.abs(node.x - x);
            leaf('fern', node, Math.min(room, 42, h * range(0.21, 0.34)), (j % 2 ? 1 : -1) * range(0.62, 1.18));
        }
        for (let j = 0; j < count; j++) {
            const p = (j + range(0.4, 0.6)) / count;
            const from = arc(p);
            const d = span / count * (range(1.22, 1.37) - p ** 2 * 0.69);
            const point = shoot(from, { x: from.x + side * d * 0.23, y: from.y },
                { x: from.x + side * d * 0.14, y: from.y + d * range(0.28, 0.52) }, 1.2, 0.065)(1);
            unfold(brush, images, point, d, range(-0.23, 0.23), 1, -9);
            if (j === 1) brush.nectar({ x: point.x, y: point.y + d * 0.53 });
        }
    }
    return highest;
}

export function wildflowers(brush, type, width, height, x = 0, y = 0) {
    const { range, shoot, leaf, tint } = brush;
    const palette = colours[type] ?? [['#747641', '#fff1b2', '#fffde8']];
    const tone = (tint ?? 0) * 0.4 + range(0.31, 0.69);
    const colour = Math.max(0, Math.min(palette.length - 1, Math.floor(tone * palette.length)));
    const images = Array.from({ length: 3 }, () => floret(brush, type, palette[colour]));
    if (type === 'bleedingHeart') return hearts(brush, images, width, height, x, y);

    const lace = type === 'queenAnne';
    const count = Math.max(1, Math.min(5, Math.round(width / Math.max(29, height * (lace ? 0.36 : 0.24)))));
    const tall = Math.floor(range(0, count));
    const wind = range(-0.08, 0.08) * Math.min(185, height);
    const contrast = palette.length > 1 && count > 1 && brush.random() < 0.71
        ? [floret(brush, type, palette[(colour + 1) % palette.length])] : images;
    let highest;
    for (let i = 0; i < count; i++) {
        const dx = width * ((i + range(0.33, 0.67)) / count - 0.5);
        const h = height * (i === tall ? 1 : range(0.62, 0.89));
        const room = width / 2 + 27 - Math.abs(dx + wind);
        const d = Math.min(30, h * range(0.15, 0.22), room / 1.6);
        const base = { x: x + dx * range(0.36, 0.73), y, at: range(0, 0.12) };
        brush.pivot(base, h);
        const tip = { x: x + dx + wind, y: y - h + (lace ? d : 3) };
        const bend = { x: base.x + range(-0.06, 0.06) * h, y: y - h * 0.49 };
        const cane = shoot(base, bend, tip, Math.max(1.5, h * (lace ? 0.012 : 0.019)), 0.58);
        if (i === tall) highest = { x: tip.x, y: y - h };
        if (!lace) {
            spike(brush, i === tall || brush.random() < 0.4 ? images : contrast, cane, h, type === 'lupin');
            continue;
        }
        for (const side of [-1, 1]) {
            const joint = cane(range(0.36, 0.58));
            const reach = Math.min(d, (width / 2 + 26 - (joint.x - x) * side) / 2);
            leaf('fern', cane(range(0.09, 0.31)), d * 1.4, side * 0.62);
            leaf('fern', joint, reach * 1.22, side * 1.1);
            const fork = shoot(joint, { x: joint.x + reach * side, y: joint.y - d * 0.54 },
                { x: joint.x + reach * side, y: joint.y - d * 1.35 }, 1.15, 0.17);
            umbel(brush, images, fork(1), reach * range(0.43, 0.64));
        }
        umbel(brush, images, cane(1), d);
    }
    return highest;
}
