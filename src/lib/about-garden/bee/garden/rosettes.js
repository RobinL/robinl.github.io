import { deflection } from '../../wind';
// Each petal has a hinge on the disc. Viewed obliquely, petals on the
// near side dip towards us and the far ones rise behind the bud.
const clamp = n => Math.min(1, Math.max(0, n));

function rays(type, art, range) {
    const sunflower = type === 'sunflower';
    const disk = sunflower ? range(0.39, 0.51) : range(0.24, 0.32);
    const count = Math.floor(sunflower ? range(13, 19) : range(12, 22));
    const petals = [];
    for (let ring = 0; ring < (sunflower ? 2 : 1); ring++) {
        const root = disk * 0.36;
        const length = 0.52 - root - ring * 0.06;
        for (let i = 0; i < count; i++) {
            const angle = (i + ring * 0.5 + range(-0.09, 0.09)) * 2 * Math.PI / count;
            const image = art('bloom-' + type + '-petal-' + Math.floor(range(1, 4)));
            const height = length * range(0.86, 1.05);
            const width = height * (sunflower ? range(0.39, 0.53) : range(0.21, 0.32));
            petals.push({ image, angle, root, height, width, ring });
        }
    }
    return { petals, centre: art('bloom-' + type + '-centre'), disk };
}

export function rosette(type, point, size, lean, art, echo, range) {
    const { petals, centre, disk } = type === 'echo' ? echo : rays(type, art, range);
    const tilt = type === 'echo' ? range(0.83, 1) : range(0.57, 0.94);
    const elevation = Math.sqrt(1 - tilt * tilt);
    const start = point.at;
    const duration = Math.min(1 - start, size > 24 ? 0.43 : 0.32);
    const layers = petals.map(p => {
        const depth = Math.sin(p.angle);
        return { ...p, depth, lateral: Math.cos(p.angle),
            delay: 0.1 * p.ring + (depth + 1) * 0.08 + range(0, 0.075) };
    }).sort((a, b) => a.ring - b.ring || a.depth - b.depth);

    // The florets mature from the rim inward, following two interleaved
    // families of spirals. Leave the darker painted seeds showing through.
    const pollen = [];
    if (type === 'sunflower') {
        const n = Math.round(size * 1.6);
        for (let i = 0; i < n; i++) {
            const r = disk * 0.44 * Math.sqrt(1 - i / n);
            pollen.push({ x: r * Math.cos(i * 2.39996), y: r * Math.sin(i * 2.39996),
                colour: i < n * 0.4 ? '#ffd667db' : '#f5a74199' });
        }
    }

    return (ctx, t) => {
        if (t <= start) return;
        const age = clamp((t - start) / duration);
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(lean * age + 0.13 * deflection(ctx, lean));
        ctx.scale(size, size);
        // The green sepals cup the bud, then spread beneath the rays.
        const bud = Math.sin(Math.min(1, age * 1.5) * Math.PI);
        if (age < 2 / 3) {
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(side * 0.047 * bud, -0.06 * bud, 0.066 * bud, 0.136 * bud,
                    side * (age * 3 - 0.33), 0, Math.PI * 2);
                ctx.fillStyle = side === 1 ? '#62803d' : '#90a34e';
                ctx.fill();
            }
        }
        for (const petal of layers) {
            const p = clamp((age - petal.delay) / (1 - petal.delay));
            if (!p) continue;
            const open = p * p * (3 - 2 * p) * Math.PI / 2;
            const spread = Math.sin(open);
            const dx = petal.lateral * spread;
            const dy = petal.depth * tilt * spread - elevation * Math.cos(open);
            const length = petal.height * Math.hypot(dx, dy) * Math.min(1, p * 3);
            const width = petal.width * Math.sin(p * Math.PI / 2);
            ctx.save();
            ctx.translate(dx * petal.root, petal.depth * tilt * spread * petal.root);
            ctx.rotate(Math.atan2(dx, -dy));
            ctx.drawImage(petal.image, -width / 2, -length, width, length);
            ctx.restore();
        }
        const d = disk * Math.sin(clamp((age - 0.24) / 0.6) * Math.PI / 2);
        ctx.scale(1, tilt);
        if (d > 0) ctx.drawImage(centre, -d / 2, -d / 2, d, d);
        for (let i = 0; i < pollen.length * clamp((age - 0.83) / 0.17); i++) {
            const { x, y, colour } = pollen[i];
            ctx.fillStyle = colour;
            ctx.fillRect(x - 0.011, y - 0.011, 0.022, 0.022);
        }
        ctx.restore();
    };
}
