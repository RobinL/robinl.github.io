export function cornflower(brush, point, d, lean) {
    brush.nectar(point);
    const colour = brush.pick([1, 2, 3]);
    const { range, pick, stamp, custom } = brush;
    const time = 1 - point.at;
    const tilt = range(0.52, 0.88);
    const phase = range(-0.64, 0.64);
    const count = pick([9, 10, 11, 12]);
    const rays = Array.from({ length: count }, (_, i) => {
        const angle = phase + (i + range(-0.045, 0.045)) * 2 * Math.PI / count;
        return { x: Math.sin(angle), y: -Math.cos(angle) };
    });
    for (const { x, y } of rays.sort((a, b) => a.y - b.y)) {
        const angle = Math.atan2(x, -y * tilt) + lean;
        const h = d * Math.hypot(x, y * tilt) * range(0.46, 0.53);
        const width = d * (range(0.21, 0.29));
        const petal = 'cornflower-petal-' + pick([1, colour, colour]);
        const at = point.at + time * ((y + 1) * 0.088 + range(0, 0.08));
        stamp('bloom-' + petal, { ...point, at }, h, {
            angle, width, unfold: angle - lean, folded: true, duration: time * 0.72
        });
    }
    const centre = 'cornflower';
    const disk = d * (0.48);
    stamp('bloom-' + centre + '-centre', { ...point, at: point.at + time * 0.35 }, disk * tilt,
        { anchorY: 0.5, angle: lean, width: disk, duration: time * 0.44 });

    // Little pollen-tipped filaments extend after the outer petals part.
    const filaments = Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.39996;
        const r = range(0.11, 0.19);
        return { x: r * Math.sin(a), y: r * Math.cos(a) * tilt - (0.08) };
    });
    custom((ctx, t) => {
        const open = Math.min(1, ((t - point.at) / time - 0.52) / 0.48);
        if (open <= 0) return;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(lean);
        ctx.scale(d * open, d * open);
        ctx.lineWidth = 0.017;
        ctx.strokeStyle = '#403570';
        ctx.fillStyle = '#f3dcff';
        for (const { x, y } of filaments) {
            ctx.beginPath();
            ctx.moveTo(x * 0.38, y * 0.38);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y, 0.02, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.restore();
    });
}
