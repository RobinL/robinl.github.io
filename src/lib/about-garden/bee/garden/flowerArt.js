import { deflection } from '../../wind';
import { gardenRandom } from './planting.js';

// Paint a small part once per plant, using its own seed. All its flowers
// share the wash and the grain. A planting plan needs no canvas until
// the first time it is actually painted.
export function paintedPart(brush, width, height, draw) {
    const seed = Math.floor(brush.random() * 4294967296);
    let image;
    function paint() {
        const random = gardenRandom(seed);
        const range = (a, b) => a + random() * (b - a);
        image = document.createElement('canvas');
        image.width = width * 2;
        image.height = height * 2;
        const ctx = image.getContext('2d');
        ctx.setTransform(2, 0, 0, 2, width, height);
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.save();
        draw(ctx, range);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-atop';
        // Let a little of the warm paper show through the darkest pencil.
        ctx.fillStyle = '#f6e4b813';
        ctx.fillRect(-width / 2, -height / 2, width, height);
        // Batch the grain into just two compositing operations.
        const flecks = Math.min(92, width * height * 0.11);
        for (const colour of ['#fff6d553', '#481c3c25']) {
            ctx.fillStyle = colour;
            ctx.beginPath();
            for (let i = 0; i < flecks; i++) {
                ctx.rect(width * (random() - 0.5), height * (random() - 0.5),
                    range(0.4, 1.8), range(0.5, 1.6));
            }
            ctx.fill();
        }
    }
    return (ctx, x, y, w = width, h = height) => {
        if (!image) paint();
        ctx.drawImage(image, x, y, w, h);
    };
}

// Palettes run cool to warm. A warm landscape makes its sunny varieties
// more frequent while preserving the occasional cool counterpoint.
export function variety(brush, choices) {
    const u = brush.random();
    const warmth = Math.max(-0.9, Math.min(0.9, brush.tint ?? 0));
    return choices[Math.floor((u + warmth * u * (1 - u)) * choices.length)];
}

export function wash(ctx, x, y, u, v, ...colours) {
    const paint = ctx.createLinearGradient(x, y, u, v);
    colours.forEach((colour, i) => paint.addColorStop(i / (colours.length - 1), colour));
    return paint;
}

export function trace(ctx, shape, colour, ink, width = 0.9) {
    const path = new Path2D(shape);
    if (colour) {
        ctx.fillStyle = colour;
        ctx.fill(path);
    }
    if (ink) {
        ctx.lineWidth = width;
        ctx.strokeStyle = ink;
        ctx.stroke(path);
    }
}

export function dab(ctx, x, y, w, h, colour, angle = 0) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, 2 * Math.PI);
    ctx.fill();
}

export function ease(t) {
    const p = Math.max(0, Math.min(1, t));
    return p * p * (3 - 2 * p);
}

// Each head has a 64-unit working diameter. The bud first swells at
// the end of its own stem. Individual petals can then hinge away from it.
export function unfold(brush, point, diameter, angle, paint, duration = 0.37) {
    const span = Math.min(duration, 1 - point.at);
    brush.custom((ctx, t) => {
        if (t <= point.at) return;
        const age = Math.min(1, (t - point.at) / span);
        const scale = ease(age * 1.34) * diameter / 64;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(angle * (1.27 - age * 0.27) + 0.16 * deflection(ctx, angle));
        ctx.scale(scale, scale);
        paint(ctx, age);
        ctx.restore();
    });
}

// Younger stems sit a little nearer the viewer. Design and draw them
// last, with their own pivots, so each bends from the right point in a breeze.
export function clump(brush, width, height, x, y, count, draw) {
    const { range, pick } = brush;
    const spacing = width / count;
    const tall = Math.floor(range(0, count));
    const lean = range(-0.11, 0.11) * spacing;
    const stems = Array.from({ length: count }, (_, i) => {
        const dx = (i - count * 0.5 + range(0.39, 0.61)) * spacing;
        const h = i === tall ? height : height * range(0.61, 0.88);
        const base = { x: x + dx * range(0.39, 0.76), y, at: range(0, 0.13) };
        const peak = { x: x + dx + lean, y: y - h };
        const side = Math.abs(dx) < spacing * 0.28 ? pick([-1, 1]) : Math.sign(dx);
        return { base, peak, side, h };
    });
    let perch;
    for (const { base, peak, side, h } of stems.sort((a, b) => b.h - a.h)) {
        brush.pivot(base, h);
        const tip = draw(base, peak, h, spacing, side);
        if (!perch) perch = tip;
    }
    return perch;
}
