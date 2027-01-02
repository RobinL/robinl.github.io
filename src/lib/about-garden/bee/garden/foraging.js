export const pairedWings = kind =>
    ['butterfly', 'peacock', 'marbledWhite', 'swallowtail', 'gardenTiger', 'silverY'].includes(kind);
export const smooth = t => t * t * (3 - 2 * t);

// Ease off the first flower, bank into the flight, then brake above the
// destination before coming down to feed. A hoverfly stops mid-dart.
export function flight(kind, start, end, t, phase, side) {
    const flutter = pairedWings(kind);
    const dart = kind === 'hoverfly' || kind === 'dragonfly';
    const u = dart ? (t < 0.48 ? 0.6 * smooth(t / 0.48) : 0.6 + 0.4 * smooth(Math.max(0, (t - 0.61) / 0.39)))
        : smooth(Math.min(1, Math.max(0, (t - 0.05) / 0.87)));
    const air = smooth(Math.min(1, t * 5, (1 - t) * 4));
    const arc = Math.sin(Math.PI * t);
    const lift = side === 'bottom' ? 15 : flutter ? 47 : dart ? 23 : 32;
    const sway = Math.sin(phase + t * 8);
    const wave = flutter ? 9 * Math.sin(phase + t * 21) : 4 * sway;
    return {
        x: start.x + (end.x - start.x) * u + air * sway * (flutter ? 13 : 6),
        y: start.y + (end.y - start.y) * u - air * (lift * (0.56 + 0.44 * arc) + wave),
        air
    };
}
