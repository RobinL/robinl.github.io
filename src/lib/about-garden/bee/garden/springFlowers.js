import { clump, dab, ease, paintedPart, trace, unfold, variety, wash } from './flowerArt.js';

function narcissus(brush) {
    const [ink, shadow, yellow, sun, throat, orange, lip] = variety(brush, [
        ['#ae925e', '#d6cda0', '#fffbe8', '#fffefb', '#a24f0f', '#f7bd21', '#fff9a3'],
        ['#a38c4c', '#dfca85', '#fff5be', '#fffff2', '#bb3c12', '#ff7810', '#ffce40'],
        ['#a7843e', '#e5b660', '#fff491', '#fffbde', '#ac3822', '#ff8047', '#ffbc6d'],
        ['#b28022', '#e6a822', '#ffe85a', '#fff9af', '#ad4812', '#ff9e17', '#fff559']
    ]);
    const petal = paintedPart(brush, 26, 36, ctx => {
        const silk = wash(ctx, -11, 1, 10, 6, shadow, yellow, sun, yellow, shadow);
        trace(ctx, 'M0 17C-4 12 -13 7 -11 -2Q-10 -8 -2 -13L-1 -17Q4 -14 8 -8C15 2 8 9 0 17Z',
            silk, ink, 1.04);
        trace(ctx, 'M-1 15Q-3 2 -1 -12M-3 7Q-8 0 -7 -5M3 9Q8 1 7 -7M1 9L3 -8', null, ink + '80', 0.81);
        trace(ctx, 'M0 11L-1 -10M-8 -6Q-1 -13 -1 -15', null, sun, 1.52);
    });
    // The tube projects towards the viewer. Its near edge has a second,
    // irregular scalloped rim, with the anthers tucked well inside.
    const tube = paintedPart(brush, 34, 34, ctx => {
        trace(ctx, 'M-15 -6C-6 -9 2 -6 14 -15L16 14Q1 9 -15 6Z',
            wash(ctx, 0, -13, 0, 14, orange, lip, orange, throat), throat, 1.35);
        trace(ctx, 'M-12 0Q1 0 15 -3M-11 -4Q2 -4 13 -9', null, lip, 1.4);
        trace(ctx, 'M-11 4Q-1 2 14 8M-10 1L9 2', null, throat + '90');
    });
    const mouth = paintedPart(brush, 38, 38, (ctx, range) => {
        trace(ctx, 'M-16 2Q-20 -3 -14 -7Q-16 -13 -9 -13Q-6 -19 0 -15Q6 -19 9 -13Q17 -13 15 -6Q20 -2 16 3Q17 9 12 10Q11 17 4 14Q0 19 -5 15Q-11 18 -13 11Q-20 8 -16 2Z',
            wash(ctx, 0, -15, 0, 16, lip, orange, throat, orange, lip), throat, 1.35);
        const inside = ctx.createRadialGradient(-4, 1, 1, -2, 1, 14);
        inside.addColorStop(0, '#783116');
        inside.addColorStop(0.64, throat);
        inside.addColorStop(1, orange);
        trace(ctx, 'M-13 -2Q-12 -9 -7 -10Q0 -14 5 -11Q10 -13 13 -5Q16 2 9 7Q9 13 4 11Q-3 14 -10 9Q-14 5 -13 -2Z',
            inside, lip, 1.85);
        for (let i = 0; i < 7; i++) {
            const a = i * 2.4;
            const x = 6.3 * Math.sin(a) - 2, y = 5 * Math.cos(a);
            dab(ctx, x, y, range(1.2, 1.9), 2.4, i % 2 ? '#ffd453' : '#fffa98', a);
        }
        trace(ctx, 'M-14 -7L-10 -11M-4 -14L0 -13M9 -10L13 -9M9 12L5 14M-7 14L-10 11',
            null, '#fff5ad', 1.23);
    });
    const sheath = paintedPart(brush, 16, 34, ctx => {
        trace(ctx, 'M-2 15C-7 3 -6 -4 6 -16Q0 -7 3 6L0 16Z',
            wash(ctx, -6, 2, 3, -1, '#8d7b44', '#ede1ae', '#c89754'), '#807440');
        trace(ctx, 'M-1 11Q-4 -4 4 -12', null, '#fff3cb');
    });
    return { petal, tube, mouth, sheath };
}

function trumpet(brush, parts, point, side, d, tilt) {
    const { range } = brush;
    // A foreshortened cup has a wide mouth. A flower in profile
    // carries its pollen right out beyond the star of pale petals.
    const reach = 6 + (1 - tilt) * 32;
    const lean = side * range(-0.44, 0.21);
    const twist = range(-0.27, 0.27);
    const petals = Array.from({ length: 6 }, (_, i) => {
        const a = i * Math.PI / 3 + twist;
        const x = Math.sin(a) * tilt - 0.22 * (1 - tilt), y = -Math.cos(a);
        return { angle: Math.atan2(x, -y), length: Math.hypot(x, y) * range(31, 35),
            width: (i % 2 ? 25 : 28) * (0.49 + tilt * 0.51) };
    });
    brush.nectar({ x: point.x + side * reach * Math.cos(lean) * d / 64,
        y: point.y + side * reach * Math.sin(lean) * d / 64 });
    unfold(brush, point, d, lean, (ctx, age) => {
        ctx.scale(side, 1);
        for (const i of [0, 2, 4, 1, 3, 5]) {
            const p = petals[i];
            const spread = ease((age - (i % 2 ? 0.24 : 0.09)) / 0.59);
            const width = p.width * (0.3 + spread * 0.7);
            ctx.save();
            ctx.rotate(0.7 * (1 - spread) + p.angle * spread);
            parts.petal(ctx, -width / 2, -p.length * 0.95, width, p.length);
            ctx.restore();
        }
        const flare = ease((age - 0.35) / 0.59);
        if (!flare) return;
        const length = reach * Math.sqrt(flare);
        parts.tube(ctx, -3, -17 * flare, length + 5, 34 * flare);
        const w = 34 * tilt * flare;
        parts.mouth(ctx, length - w / 2, -16 * flare, w, 32 * flare);
    });
}

export function daffodil(brush, width, height, x, y) {
    const { range, shoot } = brush;
    const parts = narcissus(brush);
    const count = Math.max(1, Math.min(5, Math.round(width / Math.max(27, height * 0.31))));
    return clump(brush, width, height, x, y, count, (base, peak, h, space, side) => {
        const d = Math.min(58, space * 1.08, h * range(0.34, 0.42));
        const angle = range(0.48, 0.98);
        const neck = { x: peak.x - side * d * 0.35, y: peak.y + d * 0.49 };
        const tip = { x: peak.x - side * d * 0.07, y: neck.y + d * range(-0.05, 0.13) };
        for (let i = -2; i <= 2; i++) {
            brush.stamp('leaf-sword', base, h * range(0.37, 0.75), {
                angle: i * range(0.14, 0.31), width: h * range(0.064, 0.097), folded: true,
                unfold: i * 0.117, duration: 0.45
            });
        }
        const stem = shoot(base, { x: neck.x, y: base.y - h * 0.56 }, neck, Math.max(1.5, h * 0.026), 0.46);
        const end = shoot(stem(1), { x: neck.x + side * d * 0.13, y: neck.y - d * 0.036 },
            tip, Math.max(1.25, d * 0.083), 0.086);
        unfold(brush, stem(1), d, -side * 0.5, ctx => parts.sheath(ctx, -5, -22, 10, 24), 0.17);
        trumpet(brush, parts, end(1), side, d, angle);
        return tip;
    });
}

// Two velvet upper petals, a pair of whiskered cheeks and one broad
// ruffled lip. The three lower petals form a continuous inky face.
function viola(brush) {
    const [ink, hood, rim, cheek, face, light] = variety(brush, [
        ['#25164e', '#3d378d', '#9388e4', '#764fc3', '#dab3ff', '#fff0fb'],
        ['#2e1756', '#683999', '#c091dc', '#b29be5', '#fff8d6', '#fffdf2'],
        ['#45183d', '#7e2f70', '#cb6fa4', '#dc81a6', '#ffd3bc', '#fff6ee'],
        ['#31184a', '#4a2876', '#a166ca', '#f3a621', '#ffe354', '#fff9c3'],
        ['#40162c', '#8f2041', '#e0595d', '#e37628', '#ffcc4c', '#fff6ac']
    ]);
    const ear = paintedPart(brush, 42, 38, ctx => {
        trace(ctx, 'M0 18C-13 9 -23 -5 -15 -12Q-12 -18 -5 -16Q0 -20 7 -16Q16 -18 18 -8C20 3 13 13 0 18Z',
            wash(ctx, 2, -17, -1, 13, rim, hood, ink), ink, 1.25);
        trace(ctx, 'M-9 7Q-16 -1 -14 -9M7 6L12 -7M-2 6Q-7 -2 -6 -12M0 4L3 -11', null, ink + '88');
        trace(ctx, 'M-15 -8Q-14 -14 -6 -14M1 -15L6 -14M9 -14L14 -12', null, light + 'bf', 1.27);
    });
    function lower(bottom) {
        return paintedPart(brush, 46, 38, ctx => {
            const colour = bottom ? face : cheek;
            const outline = 'M0 17C-12 12 -23 4 -21 -6Q-20 -13 -15 -13Q-12 -19 -6 -16Q1 -12 8 -16Q13 -18 16 -13Q23 -10 21 -2C20 6 11 15 0 17Z';
            trace(ctx, outline, wash(ctx, 5, -16, -4, 14, light, colour, face, '#ffdc60'), ink + 'd9', 1.14);
            trace(ctx, 'M-19 -5Q-17 -10 -13 -11M-8 -13L-4 -12M9 -14Q13 -13 14 -10M16 0L17 -6',
                null, light, 1.5);
            trace(ctx, 'M0 16C-4 9 -16 7 -10 1Q-12 -4 -6 -4L-4 -2Q-1 -10 4 -5Q7 -2 10 -2Q15 4 0 16Z',
                wash(ctx, 0, -8, 0, 14, hood, ink, ink), ink, 0.87);
            trace(ctx, 'M0 13L-13 -6M-1 12Q-9 6 -16 4M0 12L-4 -9M1 12Q3 2 6 -10M0 14Q9 1 15 -7M3 11L17 2',
                null, ink, 1.21);
            trace(ctx, 'M-1 17L-7 5L-1 9L1 4L2 10L7 6L1 17Z', bottom ? '#ffd64a' : light);
        });
    }
    return { ear, wing: lower(false), lip: lower(true), ink };
}

function pansyFace(brush, parts, point, d, angle) {
    const tilt = brush.range(0.81, 1.02);
    const ears = brush.range(0.48, 0.74);
    brush.nectar(point);
    unfold(brush, point, d, angle, (ctx, age) => {
        const open = ease((age - 0.14) / 0.6);
        const cheeks = ease((age - 0.26) / 0.59);
        ctx.scale(1, tilt);
        for (const sign of [-1, 1]) {
            ctx.save();
            ctx.rotate(sign * open * ears);
            ctx.scale(0.29 + open * 0.71, 1);
            parts.ear(ctx, -20, -34, 40, 36);
            ctx.restore();
        }
        for (const sign of [-1, 1]) {
            ctx.save();
            ctx.rotate(sign * (0.17 + cheeks * 1.32));
            ctx.scale(0.19 + cheeks * 0.81, 1);
            parts.wing(ctx, -18, -31, 36, 34);
            ctx.restore();
        }
        const spread = ease((age - 0.35) / 0.55);
        if (!spread) return;
        ctx.scale(-1, -spread);
        parts.lip(ctx, -24, -29, 48, 31);
        dab(ctx, 0, 0, 4.6, 3.7, parts.ink);
        dab(ctx, 0, 0, 3.6, 2.8, '#ffc427');
        dab(ctx, 0.95, -0.82, 1.8, 1.28, '#fffcca');
    });
}

export function pansy(brush, width, height, x, y) {
    const { leaf, shoot, range } = brush;
    const parts = viola(brush);
    const count = Math.max(1, Math.min(4, Math.round(width / Math.max(29, height * 0.35))));
    return clump(brush, width, height, x, y, count, (base, peak, h, space, side) => {
        const d = Math.min(58, space * 1.08, h * range(0.42, 0.53));
        const tip = { x: peak.x, y: peak.y + d * 0.53 };
        const bend = { x: base.x - side * d * 0.39, y: base.y - h * 0.59 };
        const stem = shoot(base, bend, tip, Math.max(1.45, h * 0.019), 0.49);
        for (const dir of [-1, 1]) {
            leaf('rose', stem(0.08), d * range(0.59, 0.89), dir * range(0.92, 1.54));
        }
        for (let i = 0; i < 5; i++) {
            const dir = i % 2 ? -side : side;
            const p = stem(0.1 + i * 0.108);
            const end = { x: p.x + dir * d * range(0.09, 0.29), y: p.y - d * range(0.08, 0.25) };
            const joint = shoot(p, { x: end.x, y: p.y }, end, 1.2, 0.13);
            leaf(i === 2 ? 'heart' : 'round', joint(1), d * (i === 2 ? 0.68 : range(0.77, 1.22)), dir * range(0.46, 1.51));
        }
        if (count === 1 || (count === 2 && h !== height)) {
            const reach = Math.min(width * 0.39, d * 0.8);
            const end = { x: tip.x - side * reach, y: base.y - h * 0.51 };
            const fork = shoot(stem(0.36), { x: end.x, y: end.y + d * 0.46 }, end, 1.5, 0.42);
            leaf('round', fork(0.47), d * 0.86, side * -0.75);
            pansyFace(brush, parts, fork(1), d * 0.75, -side * 0.34);
        }
        pansyFace(brush, parts, stem(1), d, side * range(0.07, 0.34));
        return tip;
    });
}
