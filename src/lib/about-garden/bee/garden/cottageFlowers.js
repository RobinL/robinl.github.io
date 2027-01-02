// A hollyhock opens from the bottom of the spire upwards. The upper
// flowers are still folded into their little green cups.
function hollyhock(brush, base, tip, h, size, family) {
    const { shoot, range, leaf, stamp, pick } = brush;
    const bend = { x: base.x + h * range(-0.066, 0.066), y: base.y - h * 0.49 };
    const cane = shoot(base, bend, tip, Math.max(1.75, h * 0.024), 0.61);
    const sign = pick([-1, 1]);
    for (let i = 0; i < 6; i++) {
        const side = i % 2 ? sign : -sign;
        const node = cane(range(0.065, 0.102) + i * 0.092);
        const d = size * (1.03 - i * 0.11);
        const end = { x: node.x + side * d * range(0.34, 0.69), y: node.y - d * range(0.19, 0.63) };
        const joint = shoot(node, { x: node.x + side * d * 0.21, y: end.y }, end, d * 0.046, 0.125)(1);
        leaf('round', joint, d * range(1.45, 2.09), side * range(0.48, 1.61));
    }
    const count = Math.min(5, Math.round(h * 0.79 / size));
    let perch;
    for (let i = 0; i <= count; i++) {
        const u = i / count;
        const node = cane(range(0.441, 0.479) + u * 0.43);
        const side = i % 2 ? sign : -sign;
        const d = size * (1 - u * u * 0.46) * range(0.94, 1.06);
        const end = { x: node.x + side * d * range(0.27, 0.48), y: node.y - d * 0.21 };
        const joint = shoot(node, { x: end.x, y: node.y }, end, Math.max(1, d * 0.06), 0.075)(1);
        leaf('heart', node, d * range(0.51, 0.7), side * range(1.15, 1.79));
        perch = joint;
        if (i === 1 || i === count - 1) brush.nectar(joint);
        const tilt = range(-0.28, 0.28);
        for (let p = -2; p <= 2; p++) {
            const angle = tilt + p * 2 * Math.PI / 5;
            stamp('bloom-' + family + '-petal-' + pick([1, 2, 3]),
                { ...joint, at: joint.at + Math.abs(p) * 0.024 }, d * range(0.44, 0.51),
                { angle, width: d * 0.59, unfold: angle * 0.87, folded: true, duration: 0.24 });
        }
        const centre = { ...joint, at: joint.at + 0.114 };
        stamp('bloom-anemone-centre', centre, d * 0.33, { anchorY: 0.5, duration: 0.13 });
        stamp('bloom-dahlia-centre', { ...centre, at: centre.at + 0.041 }, d * 0.18,
            { angle: side * 0.72, anchorY: 0.77, duration: 0.13 });
    }
    for (let i = 0; i < 3; i++) {
        const node = cane(0.93 + i * 0.035);
        const d = size * (0.34 - i * 0.065);
        const angle = sign * (1 - i * 0.27) * (i % 2 ? 1 : -1);
        stamp('bloom-' + family + '-petal-1', node, d, { width: d * 0.72, angle, folded: true });
        for (const side of [-1, 1]) leaf('lance', node, d * 0.74, angle + side * 0.32);
    }
    return perch;
}


export function hollyhocks(brush, width, height, x, y) {
    const family = brush.pick(['cosmos', 'geranium', brush.tint > 0 ? 'poppy' : 'anemone']);
    const base = { x, y, at: brush.range(0, 0.09) };
    const size = Math.min(46, width * 0.58, height * 0.23);
    const tip = { x: x + width * brush.range(-0.15, 0.15), y: y - height + size * 0.23 };
    brush.pivot(base, height);
    return hollyhock(brush, base, tip, height, size, family);
}
