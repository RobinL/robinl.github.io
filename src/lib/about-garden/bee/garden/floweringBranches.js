import { dab, ease, paintedPart, trace, unfold, variety, wash } from './flowerArt.js';

function passion(brush) {
    const [ink, colour, edge] = variety(brush, [
        ['#2e3a85', '#4d83d5', '#e0fcfa'],
        ['#352179', '#6155cc', '#ded6ff'],
        ['#493379', '#a271cc', '#ffe9f9']
    ]);
    const petal = paintedPart(brush, 22, 38, ctx => {
        trace(ctx, 'M0 18Q-8 2 -8 -8Q-7 -13 -1 -18C9 -14 11 0 0 18Z',
            wash(ctx, -8, 0, 9, 0, colour, edge, '#fffceb', edge, colour), ink + 'de');
        trace(ctx, 'M1 9Q-3 -4 -1 -16M-2 8Q-6 -1 -6 -11M2 8Q6 -5 4 -10', null, colour + 'ab', 0.86);
    });
    const fringe = paintedPart(brush, 50, 50, (ctx, range) => {
        dab(ctx, 0, 0, 15.5, 15.5, ink);
        for (let i = 0; i < 41; i++) {
            ctx.rotate(Math.PI * 2 / 41);
            const end = range(-23, -18.5), bend = range(-1.3, 1.3);
            ctx.beginPath();
            ctx.moveTo(0, -11);
            ctx.bezierCurveTo(-3, -15, 3, end + 3, bend, end);
            ctx.strokeStyle = i % 3 ? ink : colour;
            ctx.lineWidth = range(1.4, 2);
            ctx.stroke();
            ctx.strokeStyle = '#fff9ee';
            ctx.lineWidth = 1.95;
            ctx.beginPath();
            ctx.moveTo(0, -8);
            ctx.lineTo(-0.86, range(-15, -12.5));
            ctx.stroke();
            dab(ctx, bend, end, 0.8, 1.09, colour);
        }
        dab(ctx, 0, 0, 10, 10, ink);
        dab(ctx, 0, 0, 6.6, 6.6, '#f9dc80');
    });
    const stamens = paintedPart(brush, 32, 32, ctx => {
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 0.4);
            trace(ctx, 'M0 0L1 -11', null, '#a6c94f', 2.6);
            dab(ctx, 0, -10, 5.1, 2.3, '#695025', 0.38);
            dab(ctx, 0, -10.4, 4.2, 1.64, '#ffdf57', 0.38);
        }
        dab(ctx, 0, 0, 5.1, 4.9, '#458148');
        dab(ctx, -1, -1, 3.5, 3.6, '#d3e571');
        for (let i = 0; i < 3; i++) {
            ctx.rotate(2 * Math.PI / 3);
            trace(ctx, 'M0 0L0 -6', null, '#6a3854', 1.7);
            dab(ctx, 0, -5.6, 2.2, 1.5, '#7c3157', -0.26);
        }
    });
    return { petal, colour, edge, fringe, stamens };
}

export function passionflower(brush, tip, diameter, angle) {
    const parts = passion(brush);
    const { range } = brush;
    const tilt = range(0.76, 1);
    const spin = range(-0.6, 0.6);
    const count = 10;
    const petals = Array.from({ length: count }, (_, i) => {
        const a = spin + (i + range(-0.057, 0.057)) * Math.PI * 2 / count;
        const x = Math.sin(a), y = -Math.cos(a) * tilt;
        const length = Math.hypot(x, y) * range(31, 36);
        const width = (i % 2 ? 1 : 0.8) * range(18.4, 23);
        return { y, angle: Math.atan2(x, -y), length, width, flip: i % 2 ? -1 : 1 };
    }).sort((a, b) => a.y - b.y);
    brush.nectar(tip);
    unfold(brush, tip, diameter, angle, (ctx, age) => {
        for (const p of petals) {
            const open = ease((age - 0.17 - p.y * 0.092) / 0.7);
            const width = p.width * (0.34 + open * 0.66);
            const length = p.length * (0.74 + open * 0.26);
            ctx.save();
            ctx.rotate(p.angle * open);
            ctx.scale(p.flip, 1);
            parts.petal(ctx, -width / 2, -length * 0.94, width, length);
            ctx.restore();
        }
        const wheel = 52 * ease((age - 0.46) / 0.44);
        if (wheel && parts.fringe) {
            parts.fringe(ctx, -wheel / 2, -wheel * tilt / 2, wheel, wheel * tilt);
        }
        const spread = 0.87 * ease((age - 0.55) / 0.45);
        if (!spread) return;
        ctx.scale(spread, spread);
        parts.stamens(ctx, -16, -17);
    }, 0.4);
}
