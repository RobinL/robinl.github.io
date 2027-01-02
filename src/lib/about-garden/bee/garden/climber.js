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
