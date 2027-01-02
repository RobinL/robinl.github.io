import { deflection } from '../../wind';
import { wildflowers } from './wildflowers.js';
import { rosette } from './rosettes.js';
import { daffodil, pansy } from './springFlowers.js';

// Preserve pencil lines and paper grain when shifting the hue of a petal or canopy.
export function colourWash(image, colour, strength, wash, width = image.width, height = image.height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, width, height);
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = strength;
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    if (wash) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, width, height);
    }
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(image, 0, 0, width, height);
    return canvas;
}

const colours = {
    'head-rose': ['#a42d62', '#f79145'],
    'head-foxglove': ['#9147c9', '#fa7366'],
    'head-tulip': ['#e13352', '#ffb300'],
    'head-iris': ['#325edd', '#a448bd'],
    'head-bluebell': ['#4299dc', '#9367bc'],
    'head-poppy': ['#d11843', '#ff9428'],
    'head-allium': ['#4c58bf', '#bd3775']
};

// The heart painting has its stalk at the pointed tip. Keep the blade,
// turn its tip outwards and join the stalk at the notch between the lobes.
// Prepare once for either the full painting or the small About page tile.
const heartLeaves = new WeakMap();
function heartLeaf(image) {
    if (heartLeaves.has(image)) return heartLeaves.get(image);
    const { width, height } = image;
    const leaf = document.createElement('canvas');
    leaf.width = width;
    leaf.height = height;
    const ctx = leaf.getContext('2d');
    ctx.lineWidth = width * 0.045;
    ctx.strokeStyle = '#778338';
    ctx.beginPath();
    ctx.moveTo(width / 2, height);
    ctx.quadraticCurveTo(width * 0.53, height * 0.84, width / 2, height * 0.64);
    ctx.stroke();
    const blade = height * 0.86;
    ctx.translate(0, blade);
    ctx.scale(1, -1);
    ctx.drawImage(image, 0, 0, width, blade, 0, 0, width, blade);
    heartLeaves.set(image, leaf);
    return leaf;
}

// Every point on a shoot carries its arrival time. Side branches, leaves and
// flowers start there only after the growing tip has reached the joint.
export function makeBrush(random, art, tint, echo) {
    const strokes = [];
    const pivots = [];
    // Record the actual pivot at design time. A hanging flower and the
    // cane beside it can be moving in opposite directions at landing.
    const flowers = [], buds = [];
    const nectar = ({ x, y }) => flowers.push({ x, y, stem: pivots.length - 1 });
    const later = grow => buds.push({ grow, stem: pivots.length - 1 });
    const tinted = new Map();
    const range = (a, b) => a + (b - a) * random();
    const pick = values => values[Math.floor(random() * values.length)];
    const progress = (t, start, end) => Math.min(1, (t - start) / (end - start));

    function shoot(from, bend, tip, width, duration, woody = false) {
        const start = from.at ?? 0;
        const end = Math.min(0.92, start + duration);
        // Fine twigs need to survive phone scaling. Limit the extra weight
        // on taller stems, particularly sunflowers and foxgloves.
        if (!woody && width > 1.5) width = 1.5 + (width - 1.5) * 0.39;
        const point = t => {
            const u = 1 - t;
            return {
                x: u * u * from.x + 2 * u * t * bend.x + t * t * tip.x,
                y: u * u * from.y + 2 * u * t * bend.y + t * t * tip.y,
                at: start + (end - start) * t
            };
        };
        strokes.push((ctx, t) => {
            if (t <= start) return;
            const p = progress(t, start, end);
            const { x, y } = point(p);
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.quadraticCurveTo(from.x + (bend.x - from.x) * p, from.y + (bend.y - from.y) * p, x, y);
            ctx.strokeStyle = woody ? '#60452f' : '#4f6239';
            const thickness = width * (0.5 + 0.5 * Math.sqrt(p));
            ctx.lineWidth = thickness;
            ctx.stroke();
            if (width > 1.8) {
                ctx.strokeStyle = woody ? '#a77548' : '#86934f';
                ctx.lineWidth = thickness * 0.49;
                ctx.stroke();
            }
        });
        return point;
    }

    function stamp(key, point, height, options = {}) {
        if (colours[key] && Math.abs(tint) > 0.14 && !tinted.has(key)) {
            tinted.set(key, colourWash(art(key), colours[key][tint < 0 ? 0 : 1], Math.abs(tint) * 0.85));
        }
        const image = key === 'leaf-heart' ? heartLeaf(art(key)) : tinted.get(key) ?? art(key);
        const { at = 0, x, y } = point;
        const { width = height * image.width / image.height, angle = 0, flip = random() < 0.5,
            anchorX = 0.5, anchorY = 1, duration = 0.28, unfold = 0, folded = false } = options;
        const end = Math.min(1, at + duration);
        const flex = key.includes('leaf') ? 0.32 : key.startsWith('bloom-') ? 0.065 : 0.17;
        strokes.push((ctx, t) => {
            if (t <= at) return;
            const p = progress(t, at, end);
            const scale = Math.sin(p * Math.PI / 2);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle - unfold * (1 - p) + flex * deflection(ctx, angle));
            // A rolled leaf or a closed bud lengthens before it spreads.
            const spread = folded ? scale * (0.22 + 0.78 * p * (2 - p)) : scale;
            ctx.scale(flip ? -spread : spread, scale);
            ctx.drawImage(image, -width * anchorX, -height * anchorY, width, height);
            ctx.restore();
        });
    }

    function leaf(type, point, height, angle) {
        if (type === 'round') height *= 0.56;
        stamp('leaf-' + type, point, height, { angle, unfold: angle * 0.7, folded: true, duration: 0.26 });
    }

    function head(type, point, size, angle = 0) {
        if (size >= 12) nectar(point);
        if (type === 'echo' || type === 'sunflower' || (type === 'daisy' && size >= 17)) {
            strokes.push(rosette(type, point, size, angle, art, echo, range));
            return;
        }
        stamp('head-' + type, point, size, { angle, anchorY: type === 'tulip' ? 0.94 : 0.66,
            unfold: range(-0.42, 0.42), folded: true, duration: 0.35 });
    }

    function paint(ctx, t, lines = strokes) {
        ctx.lineCap = ctx.lineJoin = 'round';
        for (const stroke of lines) stroke(ctx, t);
    }

    // Keep the stem, all of its branches and the attached petals together.
    // A negative length marks a hanging cluster with its hinge at the top.
    function pivot(root, length) {
        pivots.push({ x: root.x, y: root.y, length, start: strokes.length });
    }

    function takeStems() {
        const parts = [];
        for (const { x, y, length, start } of pivots.reverse()) {
            const lines = strokes.splice(start);
            parts.push({ x, y, length, paint: (ctx, t) => paint(ctx, t, lines) });
        }
        pivots.length = 0;
        return parts.reverse();
    }
    // Custom strokes share the same draw order and clock as the painted parts.
    // Sample all variation while designing the plant, never while drawing it.
    const custom = draw => strokes.push(draw);
    return { shoot, stamp, leaf, head, paint: (ctx, t) => paint(ctx, t), pivot, takeStems, custom, range, pick, random, tint,
        flowers, buds, nectar, later };
}

// Lengths are relative to a mature stem. Basal leaves fan out from the crown
// on bulbs, while taller species have leaves spaced along their stems.
const forms = {
    sunflower: { leaf: 'heart', size: 0.35, width: 0.028 },
    poppy:     { leaf: 'oak',   size: 0.23, width: 0.014 },
    tulip:     { leaf: 'lance', size: 0.31, width: 0.028, basal: true },
    iris:      { leaf: 'sword', size: 0.27, width: 0.022, basal: true },
    allium:    { leaf: 'sword', size: 0.23, width: 0.014, basal: true },
    bluebell:  { leaf: 'sword', size: 0.15, width: 0.015, basal: true },
    foxglove:  { leaf: 'lance', size: 0.18, width: 0.023 },
    daisy:     { leaf: 'fern',  size: 0.19, width: 0.011 },
    rose:      { leaf: 'sprig', size: 0.26, width: 0.023 },
    echo:      { leaf: 'rose',  size: 0.34, width: 0.021 }
};

function hangingBells(brush, base, tip, height, size, sign) {
    const { shoot, stamp, range } = brush;
    const elbow = { x: tip.x - sign * height * 0.21, y: tip.y };
    const cane = shoot(base, { x: base.x, y: tip.y + height * 0.17 }, elbow, height * 0.018, 0.39);
    const arc = shoot(cane(1), { x: tip.x, y: tip.y - height * 0.22 },
        { x: tip.x + sign * height * 0.22, y: tip.y + height * 0.12 }, 2, 0.3);
    for (let i = 0; i < 5; i++) {
        const p = arc(i * 0.22 + 0.09);
        const stem = shoot(p, { x: p.x + 3, y: p.y + 1 }, { x: p.x + sign * 3, y: p.y + range(4, 11) }, 1.4, 0.06);
        if (i === 1) brush.nectar({ x: stem(1).x + sign * size * 0.48, y: stem(1).y + size * 0.82 });
        stamp('head-bluebell', stem(1), size * (1.22 - i * 0.1),
            { anchorY: 0.05, anchorX: 0.1, flip: sign < 0, angle: sign * range(0.16, 0.54) });
    }
}

function foxglove(brush, cane, size) {
    const { stamp, leaf, range } = brush;
    brush.nectar(cane(0.72));
    for (let i = 0; i < 12; i++) {
        const p = cane(0.37 + i * 0.055);
        const sign = i % 2 ? 1 : -1;
        const d = size * (1.14 - i * 0.069);
        leaf('lance', p, d * 0.56, sign * 1.2);
        stamp('head-foxglove', { ...p, at: p.at + 0.1 }, d,
            { anchorX: 0.16, anchorY: 0.035, angle: sign * range(-0.71, -0.3), flip: sign < 0 });
    }
}

// Split flower sprays at two different nodes, with the buds opening last.
function branches(brush, cane, type, height, size, sign) {
    const { shoot, leaf, head, range } = brush;
    for (let i = 0; i < 2; i++) {
        const side = i ? sign : -sign;
        const p = cane(range(0.32, 0.49) + i * 0.16);
        const tip = { x: p.x + side * height * range(0.12, 0.24), y: p.y - height * range(0.18, 0.29) };
        const fork = shoot(p, { x: tip.x, y: p.y - height * 0.08 }, tip, Math.max(1.2, height * 0.014), 0.31);
        leaf(forms[type].leaf, fork(0.5), height * 0.14, side * 1.1);
        head(type, fork(1), size * range(0.5, 0.78), side * 0.3);
    }
}


function sideShoot(brush, type, point, height, diameter, side) {
    const base = { x: point.x, y: point.y };
    const length = Math.min(77, height * 0.42);
    const tip = { x: point.x + side * length * 0.68, y: point.y - length * 0.69 };
    brush.leaf('lance', point, 14, side * 0.57);
    brush.later(next => {
        const fork = next.shoot(base, { x: tip.x, y: base.y - length * 0.18 }, tip,
            Math.max(1.5, height * 0.014), 0.53);
        for (const sign of [side, -side]) {
            next.leaf(forms[type].leaf, fork(sign === side ? 0.38 : 0.61), length * 0.42, sign * 1.1);
        }
        next.head(type, fork(1), diameter * 0.81, side * 0.24);
    });
}

export function flowerGroup(brush, type, width, height, x = 0, y = 0) {
    if (type === 'daffodil') return daffodil(brush, width, height, x, y);
    if (type === 'pansy') return pansy(brush, width, height, x, y);
    if (['lupin', 'queenAnne', 'delphinium', 'bleedingHeart'].includes(type)) {
        return wildflowers(brush, type, width, height, x, y);
    }
    const { shoot, head, leaf, range, pick } = brush;
    const form = forms[type];
    const size = Math.min(67, height * form.size);
    const count = Math.min(5, Math.max(2, Math.round(width / Math.max(size * 1.03, height * 0.24))));
    const wind = range(-0.13, 0.13) * height;
    const tall = Math.floor(range(0, count));
    const tips = [];
    let highest;
    for (let i = 0; i < count; i++) {
        const dx = width * ((i + range(0.19, 0.81)) / count - 0.5);
        // Stagger the crowns. Select a clear patch of sky for each open
        // flower while retaining one dominant stem in the group.
        let h = i === tall ? height : height * range(0.6, 0.87);
        for (let retry = 0; retry < 5 && i !== tall; retry++) {
            if (tips.every(p => Math.hypot(dx - p.dx, h - p.h) > size * 0.94)) break;
            h = height * range(0.54, 0.91);
        }
        tips.push({ dx, h });
        const d = size * range(0.81, 1.06) * Math.sqrt(h / height);
        const sign = dx > 0 ? 1 : -1;
        const base = { x: x + dx * range(0.37, 0.84), y, at: range(0, 0.19) };
        brush.pivot(base, h);
        const tip = { x: x + dx + wind, y: y - h + d * 0.58 };
        if (!highest || highest.y > tip.y) highest = tip;
        if (form.basal) {
            for (let j = -2; j <= 2; j++) {
                leaf(form.leaf, base, h * range(0.42, 0.81), j * range(0.18, 0.42));
            }
        }
        if (type === 'bluebell') {
            hangingBells(brush, base, tip, h, d, sign);
            continue;
        }
        const bend = { x: (tip.x + base.x) / 2 + range(-0.16, 0.16) * h, y: y - h * 0.47 };
        const cane = shoot(base, bend, tip, Math.max(1.25, h * form.width), range(0.48, 0.59));
        if (i === tall && ['echo', 'rose', 'sunflower', 'daisy', 'poppy'].includes(type)) {
            sideShoot(brush, type, cane(0.62), h, d, sign);
        }
        if (!form.basal) {
            const n = type === 'foxglove' ? 5 : pick([4, 5, 6, 7]);
            for (let j = 0; j < n; j++) {
                const t = 0.1 + j / n * (type === 'foxglove' ? 0.39 : 0.73);
                leaf(form.leaf, cane(t), h * range(0.21, 0.34) * (1 - t * 0.5),
                    (j % 2 ? -1 : 1) * range(0.62, 1.42));
            }
        }
        if (type === 'foxglove') {
            foxglove(brush, cane, d);
        } else {
            if (['rose', 'daisy', 'poppy'].includes(type) && (i === tall || range(0, 1) < 0.33)) {
                branches(brush, cane, type, h, d, sign);
            }
            head(type, cane(1), d, (tip.x - bend.x) / h + range(-0.27, 0.27));
        }
    }
    return highest;
}
