import { deflection } from '../../wind';
// Each clump shares an outer wash and a contrasting inner skirt or cup.
const washes = {
    fuchsia: [
        ['#972d56', '#f4526f', '#ffc0b8', '#512e76', '#a56dd3'],
        ['#a33962', '#f17896', '#fff1dc', '#964979', '#ffdbef'],
        ['#ac3345', '#fa684f', '#ffcca4', '#771e63', '#cf4981']
    ],
};

// Paint a single botanical part on a little square centred on its hinge.
// Even the smallest bud carries the same fine pencil lines as the big bells.
function paintPart({ range }, path, vein, shade, body, rim) {
    const image = document.createElement('canvas');
    image.width = image.height = 96;
    const ctx = image.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 48, 48);
    ctx.lineJoin = 'round';
    const wash = ctx.createRadialGradient(-3, 12, 0, 0, 9, 14);
    wash.addColorStop(0, rim);
    wash.addColorStop(0.54, body);
    wash.addColorStop(1, shade);
    const outline = new Path2D(path);
    ctx.fillStyle = wash;
    ctx.fill(outline);
    ctx.lineWidth = 1;
    ctx.strokeStyle = shade;
    ctx.stroke(outline);
    ctx.strokeStyle = rim;
    ctx.stroke(new Path2D(vein));
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 190; i++) {
        ctx.fillStyle = i % 2 ? '#fffbc838' : '#59294421';
        ctx.fillRect(range(-12, 12), range(0, 21), range(0.4, 1.5), range(0.4, 1.5));
    }
    return image;
}

function part(ctx, image, angle, width, length) {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(width, length);
    ctx.drawImage(image, -24, -24, 48, 48);
    ctx.restore();
}

// The closed red sepals part and curl back as the pleated skirt fills.
function fuchsia(brush, [ink, red, light, shade, purple]) {
    const tube = paintPart(brush, 'M0 0Q3 0 2 5L4 13Q0 16 -4 13L-2 5Q-3 0 0 0',
        'M-1 5L-2 11', ink, red, light);
    const sepal = paintPart(brush, 'M-1 -2C-8 6 -5 11 3 19Q0 13 3 9Q6 3 1 -2Z',
        'M0 1Q-3 7 1 13', ink, red, light);
    const skirt = paintPart(brush, 'M0 0C-9 3 -3 9 -10 14Q-7 19 -3 17Q1 21 5 17Q9 18 11 14C5 13 10 5 0 0Z',
        'M-1 4Q-1 11 -5 15M2 7L2 16M5 11L7 14', shade, purple, '#fff1ef');
    return (ctx, open, flare) => {
        part(ctx, tube, 0, 1, 1);
        ctx.translate(0, 12);
        if (open > 0) {
            for (let i = -2; i <= 2; i++) {
                const x = i * 2.8 * open;
                const y = (27 - Math.abs(i) * 2.8) * open;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(x, y * 0.6, x, y);
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = ink;
                ctx.stroke();
                ctx.fillStyle = '#ffcb61';
                ctx.fillRect(x - 1, y - 0.5, 2, 2);
            }
            part(ctx, skirt, 0, open, Math.sqrt(open));
        }
        for (const side of [-1, 1]) part(ctx, sepal, -side * flare * open, side, 1);
        part(ctx, sepal, 0.12, 0.68, 0.94 - open * 0.48);
    };
}

export function fuchsiaBell(brush, tip, size) {
    const { custom, range, pick } = brush;
    const flower = fuchsia(brush, pick(washes.fuchsia));
    brush.nectar({ x: tip.x, y: tip.y + size * 0.49 });
    const angle = range(-0.29, 0.29);
    const aspect = range(1.36, 1.65);
    const duration = Math.min(1 - tip.at, range(0.27, 0.39));
    custom((ctx, t) => {
        if (t <= tip.at) return;
        const age = Math.min(1, (t - tip.at) / duration);
        const open = Math.max(0, (age - 0.31) / 0.69);
        const scale = size / 40 * Math.sin(age * Math.PI / 2);
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(angle * (1.34 - age * 0.34) - 0.32 * deflection(ctx, angle));
        ctx.scale(scale, scale);
        flower(ctx, open * open * (3 - 2 * open), aspect);
        ctx.restore();
    });
}
