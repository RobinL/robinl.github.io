import { deflection } from '../../wind';
const phase = (t, start, end) => Math.max(0, Math.min(1, (t - start) / (end - start)));

// A later flower can drop without setting fruit. Keep the first fruit
// at each position instead of asking a child to pick two overlapping
// centres. Work in plant coordinates so the breeze cannot change yield.
export function roomToSet(crop, x, y, gap) {
    return crop.every(f => Math.hypot(f.x - x, f.y - y) >= gap);
}

function blossom(image, x, y, h, angle) {
    return (ctx, t, start, close) => {
        if (t <= start || t >= close + 0.045) return;
        const open = phase(t, start, start + 0.063);
        const fall = phase(t, close, close + 0.045);
        const size = h * open * (1 - fall);
        const width = size * image.width / image.height * (0.3 + 0.7 * open);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + 1.7 * fall);
        ctx.drawImage(image, -width / 2, -size * 0.63, width, size);
        ctx.restore();
    };
}

function ripen(ctx, green, ripe, size, tint) {
    if (!size) return;
    const w = size * ripe.width / ripe.height;
    if (green && tint < 1) ctx.drawImage(green, -w / 2, -size / 2, w, size);
    if (tint > 0) {
        ctx.globalAlpha = tint;
        ctx.drawImage(ripe, -w / 2, -size / 2, w, size);
    }
}

// Build the shoot system before adding the fruit. The picking animation
// uses the same pedicel, angle and final size as the fruit on the bush.
export function bush({ species, cultivar = species, height, width, pickSide = 0 }, brush, art) {
    const { range, shoot, stamp, pick } = brush;
    const tomato = species === 'tomato';
    const aubergine = species === 'aubergine';
    const long = cultivar === 'roma-tomato' || cultivar === 'orange-pepper';
    const green = aubergine ? null : art(long ? 'young-' + cultivar : 'green-' + species);
    const ripe = art(cultivar);
    const bloom = art(species + '-flower');
    const flowers = [], fruits = [], picks = [];
    const scale = height / 160;
    if (tomato) {
        const tilt = range(-0.07, 0.07);
        brush.custom((ctx, t) => {
            if (t < 0.28) return;
            ctx.save();
            ctx.globalAlpha = phase(t, 0.28, 0.39);
            ctx.rotate(tilt);
            for (const [w, colour] of [[6, '#815d39'], [4, '#c9945c'], [1.5, '#f0c87d']]) {
                ctx.fillStyle = colour;
                ctx.fillRect(-w / 2 - 3, 1, w, -height);
            }
            ctx.restore();
        });
    }
    const trunk = shoot({ x: 0, y: 0, at: 0.07 }, { x: range(-17, 17), y: -height * 0.61 },
        { x: range(-13, 13), y: -height * 0.89 }, 4.5, 0.49);
    const side = pick([-1, 1]);
    function leaf(node, angle, size) {
        stamp(species + '-leaf', node, size, { angle, unfold: angle * 0.86,
            anchorX: tomato ? 0.5 : aubergine ? 0.385 : 0.43,
            duration: 0.19, folded: true, width: size * (tomato ? 0.76 : aubergine ? 0.7 : 0.5) });
    }
    // Lateral shoots fill out below the fruiting wood.
    for (const sign of [-1, 1]) {
        const start = trunk(range(0.13, 0.28));
        const stem = shoot(start, { x: sign * width * 0.19, y: -height * 0.22 },
            { x: sign * width * range(0.27, 0.35), y: -height * range(0.45, 0.81) }, 2.5, 0.31);
        for (let j = 0; j < 7; j++) {
            const a = j % 2 ? sign * range(0.52, 1.96) : -sign * range(0.2, 1.5);
            leaf(stem(0.14 + j * 0.14), a, height * range(0.21, 0.29));
        }
    }
    for (let i = 0; i < 7; i++) {
        const sign = i % 2 ? side : -side;
        const node = trunk(0.14 + i * 0.136);
        const dx = sign * width * range(0.16, 0.27) * (i === 6 ? 0.55 : 1);
        // Train the lowest fruiting branches upwards so even their
        // heaviest fruit hangs clear of the companion flowers.
        const lift = tomato && height < 120 ? 0.076 : 0;
        const rise = i === 1 ? 0.086 + lift : i === 2 ? 0.042 + lift / 2 : 0;
        const tip = { x: node.x + dx, y: node.y - height * (range(0.11, 0.17) + rise) };
        const branch = shoot(node, { x: tip.x - dx * 0.1, y: node.y - 1 }, tip, 2.5, 0.102);
        for (let j = 0; j < 3; j++) {
            const angle = j === 0 ? sign * 1.85 : j === 1 ? -sign * 0.41 : sign * range(0.41, 1.14);
            leaf(branch(0.36 + j * 0.32), angle, height * range(0.235, 0.31) * (i > 4 ? 0.63 : 1));
        }
        leaf(node, -sign * range(0.5, 1.5), height * range(0.17, 0.24));
        if (!i) continue;
        // Lower trusses set first. Later buds, green fruit and ripe fruit
        // can all be present on an indeterminate tomato at the same time.
        const at = 0.395 + i * 0.064 + range(-0.012, 0.014);
        const late = i > 4;
        const setting = !!green && i === 5;
        const count = tomato && !late ? (long ? 2 : pick([2, 3, 3, 3])) : 1;
        const origin = { ...branch(0.65), at };
        // Keep trusses on the narrow corner plants inside their beds.
        // Bend the truss back in at the tip, retaining the space between
        // individual tomatoes instead of clamping them all to one point.
        const reach = width * 0.29;
        const endX = Math.max(-reach, Math.min(reach, tip.x + sign * (tomato ? 21 : 7)));
        const axis = shoot(origin, { x: tip.x, y: tip.y - 7 },
            { x: endX, y: tip.y + (tomato ? 9 : 3) }, 1.9, 0.049);
        for (let j = 0; j < count; j++) {
            const base = axis((j + 1) / count);
            // Alternate the short stalks on either side of the truss.
            // The last tomato hangs below the gap between the first pair.
            const spread = j === 0 ? -10 : j === 1 ? 10 : -4;
            const x = count === 1 ? base.x - sign * 4
                : sign * Math.max(12, Math.min(width * 0.335, sign * base.x + spread * scale));
            const y = base.y + (j === 2 ? 17 : 5) * scale + range(-3, 3);
            const terminal = shoot(base, { x, y: base.y - 2 }, { x, y }, 1.6, 0.026)(1);
            const open = terminal.at + 0.047;
            const close = late && !setting ? 2 : open + 0.072 + j * 0.018;
            const length = tomato ? (long ? 38 : 28) - j * 3 : aubergine ? 50 : long ? 53 : 45;
            const h = length * scale * range(0.91, 1.13);
            const angle = -sign * (j === 1 ? 0.33 : range(-0.31, 0.19));
            const flower = blossom(bloom, x, terminal.y, (tomato ? 18 : 24) * scale, angle);
            flowers.push({ x, y: terminal.y, open, close });
            const cx = x - Math.sin(angle) * 0.44 * h;
            const cy = terminal.y + Math.cos(angle) * 0.44 * h;
            const set = !late && roomToSet(picks, cx, cy, scale * (tomato ? 13 : 18));
            const fruit = {
                x: cx, y: cy, key: cultivar, angle, height: h,
                draw(ctx, t) {
                    flower(ctx, t, terminal.at, close);
                    if (t <= close || (!set && !setting)) return;
                    const size = h * Math.sqrt(phase(t, close, setting ? close + 0.21 : Math.min(1, close + 0.128)));
                    const colour = setting ? 0 : green ? phase(t, Math.min(0.95, close + 0.129), Math.min(1, close + 0.162)) : 1;
                    ctx.save();
                    ctx.translate(x, terminal.y);
                    ctx.rotate(angle - 0.19 * deflection(ctx, angle));
                    ctx.translate(0, 0.44 * size);
                    ripen(ctx, green, ripe, size, colour);
                    ctx.restore();
                }
            };
            fruits.push(fruit);
            if (set) picks.push(fruit);
        }
    }
    const rank = fruit => fruit.y - pickSide * fruit.x * 0.6 - fruit.height * 0.5;
    picks.sort((a, b) => rank(a) - rank(b));
    const harvest = picks[0];
    return {
        flowers, harvest, picks,
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (const fruit of fruits) {
                if (fruit !== harvest && !picked?.has(fruit)) fruit.draw(ctx, t);
            }
            if (!picked?.has(harvest)) harvest.draw(ctx, t);
        }
    };
}
