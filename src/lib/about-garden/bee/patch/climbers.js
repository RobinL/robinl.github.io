import { deflection } from '../../wind';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { roomToSet } from './fruit.js';

const progress = (t, start, duration) => Math.max(0, Math.min(1, (t - start) / duration));

function line(ctx, from, to, colour, width) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
}

// The same pole coordinates locate the joints, twine and climbing stems.
// Runners get a wigwam or a row of poles on a ridge. Peas and cucumbers
// can find purchase on either a square or diamond net.
export function frame({ range }, bean, width, height) {
    const lean = width * range(-0.04, 0.04);
    const ridge = bean && range(0, 1) < 0.48;
    const spread = width * (bean ? range(0.23, 0.26) : range(0.2, 0.226));
    const poles = [-1, 0, 1].map(side => {
        const foot = side * spread;
        const tip = bean && !ridge ? lean - foot * 0.086 : lean + foot * range(0.78, 0.96);
        const length = bean ? height : height * range(0.94, 1);
        return u => ({ x: foot + u * (tip - foot), y: -length * u });
    });
    const strings = [];
    if (!bean) {
        const square = range(0, 1) < 0.48;
        const rows = Math.round(height / range(27, 39));
        const step = 0.91 / rows;
        for (let row = 1; row <= rows; row++) {
            const u = row * step;
            for (let i = 0; i < 2; i++) {
                const a = poles[i](u);
                const b = poles[i + 1](u);
                const c = poles[i](u - step), d = poles[i + 1](u - step);
                strings.push([a, b, '#937447', 1.5]);
                if (square) {
                    const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
                    strings.push([mid(c, d), mid(a, b), '#886636', 1.4]);
                } else {
                    strings.push([a, d, '#aa865c', 1], [c, b, '#aa865c', 1]);
                }
            }
        }
    }
    function grip(x, y) {
        let nearest;
        for (const [a, b] of strings) {
            if (Math.abs(a.x - b.x) < 4) {
                if (Math.abs(x - b.x) < 2 && y >= b.y && y <= a.y) return 0;
                continue;
            }
            if (x < a.x || x > b.x) continue;
            const dy = a.y + (x - a.x) / (b.x - a.x) * (b.y - a.y) - y;
            if (Math.abs(dy) < Math.abs(nearest ?? 11)) nearest = dy;
        }
        return nearest;
    }
    function paint(ctx) {
        for (const strand of strings) line(ctx, ...strand);
        for (const pole of poles) {
            ctx.save();
            const tip = pole(1);
            const foot = pole(0);
            ctx.translate(foot.x, 0);
            ctx.rotate(Math.atan2(tip.x - foot.x, -tip.y));
            const length = Math.hypot(tip.x - foot.x, tip.y);
            for (const [x, w, colour] of [[0, 6, '#815c39'], [0, 4.5, '#d2a45a'], [-1, 1.2, '#f4db98']]) {
                line(ctx, { x, y: 0 }, { x, y: -length }, colour, w);
            }
            for (let y = -length + 6; y < 0; y += 41) {
                line(ctx, { x: -3, y }, { x: 3, y: y + 0.7 }, '#93703c', 1.6);
                line(ctx, { x: -2.5, y: y - 1 }, { x: 2, y: y - 0.6 }, '#f8d692', 1);
            }
            ctx.restore();
        }
        if (!bean) return;
        if (ridge) {
            const y = -height * 0.92;
            const left = poles[0](0.92).x - 15;
            const right = poles[2](0.92).x + 15;
            for (const [dy, w, colour] of [[0, 7, '#805437'], [0, 5, '#d1a259'], [-1, 1, '#f7e59c']]) {
                line(ctx, { x: left, y: y + dy }, { x: right, y: y + dy }, colour, w);
            }
        }
        for (const pole of ridge ? poles : [poles[1]]) {
            const { x, y } = pole(0.92);
            for (const d of [-3, 0, 3]) {
                line(ctx, { x: x - 6, y: y + d + 1 }, { x: x + 6, y: y + d - 1 }, '#805437', 3.5);
                line(ctx, { x: x - 6, y: y + d }, { x: x + 6, y: y + d - 2 }, '#d5b27e', 1.4);
            }
            line(ctx, { x, y }, { x: x + 11, y: y + 8 }, '#8a613b', 1.8);
            line(ctx, { x, y }, { x: x + 13, y: y + 1 }, '#986937', 1.6);
        }
    }
    return { poles, paint, grip };
}

// Each pea leaf ends in a fork. Tips that find the net curl around it.
export function tendril({ custom, range }, tip, side, size, grip, fork = true) {
    for (const branch of fork ? [-1, 1] : [1]) {
        const radius = size * range(0.17, 0.25);
        const reach = size * (branch < 0 ? 0.54 : 0.95);
        const dy = branch === 1 ? grip(tip.x + side * reach, tip.y) : undefined;
        const turns = range(1, 1.7);
        const spiral = Array.from({ length: 25 }, (_, i) => {
            const angle = i / 24 * turns * 2 * Math.PI;
            if (dy !== undefined) return { x: reach + i * 0.25, y: dy + Math.sin(angle * 1.5) * 2 };
            const r = radius * (1 - i / 29);
            return { x: reach + Math.sin(angle) * r, y: branch * (radius - Math.cos(angle) * r) };
        });
        custom((ctx, t) => {
            const p = progress(t, tip.at, 0.09);
            if (!p) return;
            ctx.save();
            ctx.translate(tip.x, tip.y);
            ctx.scale(side, 1);
            if (dy === undefined) ctx.rotate(-0.5);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            const extension = Math.min(1, 2 * p);
            ctx.lineTo(reach * extension, (dy ?? 0) * extension);
            for (let i = 1; i <= (p * 2 - 1) * 24; i++) ctx.lineTo(spiral[i].x, spiral[i].y);
            ctx.lineWidth = 1.05;
            ctx.strokeStyle = '#58703e';
            ctx.stroke();
            ctx.restore();
        });
    }
}

function leaves(brush, bean, node, side, size, first, grip) {
    const { stamp, shoot, range } = brush;
    function leaf(at, length, angle) {
        // The runner leaflet's petiole curves down to the right in the painting.
        const flip = angle < 0;
        const tilt = bean ? angle + (flip ? -0.19 : 0.19) : angle;
        stamp(bean ? 'bean-leaf' : 'pea-leaf', at, length, {
            anchorX: bean ? 0.72 : 0.47, anchorY: 0.98, flip,
            angle: tilt, unfold: angle * 0.78, folded: true, duration: 0.12
        });
    }
    if (bean && first) {
        // Runner seedlings show two simple leaves. Both seed leaves stay buried.
        for (const sign of [-1, 1]) leaf(node, size * 0.76, sign * range(0.8, 1.25));
        return;
    }
    const reach = size * (bean ? 0.55 : 1.17);
    const tip = { x: node.x + side * reach, y: node.y - size * range(0.34, 0.85) };
    const stalk = shoot(node, { x: node.x + side * reach * 0.4, y: tip.y }, tip, 1.5, 0.06);
    if (bean) {
        // Trifoliate leaves with a slightly larger terminal leaflet.
        const hinge = stalk(0.75);
        leaf(hinge, size * 0.84, side * range(0, 0.52));
        leaf(hinge, size * 0.79, side * range(1.94, 2.4));
        leaf(stalk(1), size, side * range(0.91, 1.45));
    } else {
        // Large paired stipules clasp the stem behind the leaflets.
        leaf(node, size, -side * range(0.47, 1.04));
        leaf(node, size * 0.82, side * range(0.05, 0.54));
        for (const u of first ? [0.54] : [0.33, 0.81]) {
            const pair = stalk(u);
            leaf(pair, size, side * range(0.05, 0.53));
            leaf(pair, size * 0.9, side * range(1.68, 2.14));
        }
        if (!first) tendril(brush, stalk(1), side, size, grip);
    }
}

// A spent blossom folds down as a slender pod extends from the very same
// calyx. The seeds swell later. Newer flowers stay open above the harvest.
function fruit({ brush, art, species, flowers, pods }, tip, side, size, podLength) {
    const { custom, range } = brush;
    const blossom = art(species + '-flower');
    const open = tip.at + 0.058;
    const close = podLength ? open + 0.105 : 1.1;
    const bean = species === 'bean';
    const tilt = bean ? range(-0.25, 0.21) : range(0.05, 0.48);
    const anchor = bean ? 0.05 : 0.22;
    const dx = (0.52 - anchor) * blossom.width / blossom.height;
    flowers.push({
        x: tip.x + side * size * (Math.cos(tilt) * dx + Math.sin(tilt) * 0.5),
        y: tip.y + size * (Math.sin(tilt) * dx - Math.cos(tilt) * 0.5), open, close
    });
    custom((ctx, t) => {
        if (t <= tip.at || t >= close + 0.045) return;
        const spread = progress(t, tip.at, 0.058);
        const fall = progress(t, close, 0.045);
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.scale(side, 1);
        ctx.rotate(tilt * spread + fall * 1.56);
        const h = size * spread * (1 - fall);
        const w = h * blossom.width / blossom.height * (0.22 + 0.78 * spread);
        ctx.drawImage(blossom, -w * anchor, -h * 0.98, w, h);
        ctx.restore();
    });
    if (!podLength) return;
    const key = species + '-pod';
    const pod = art(key);
    const angle = range(-0.27, 0.02);
    const stem = bean ? 0.39 : 0.24;
    const offset = (0.5 - stem) * pod.width / pod.height;
    const x = tip.x + side * podLength * (Math.cos(angle) * offset - Math.sin(angle) * 0.46);
    const y = tip.y + podLength * (Math.sin(angle) * offset + Math.cos(angle) * 0.46);
    if (!roomToSet(pods, x, y, 12)) return;
    pods.push({
        x, y, key, height: podLength, angle: side * angle, flipX: side < 0,
        paint(ctx, t) {
            if (t <= close) return;
            const length = progress(t, close, 0.123);
            const swell = progress(t, close + 0.052, 0.116);
            const h = podLength * length;
            const w = h * pod.width / pod.height * (0.58 + 0.42 * swell);
            ctx.save();
            ctx.translate(tip.x, tip.y);
            ctx.scale(side, 1);
            ctx.rotate(angle - 0.58 * (1 - length) - 0.24 * deflection(ctx, angle));
            ctx.drawImage(pod, -w * stem, -h * 0.04, w, h);
            ctx.restore();
        }
    });
}

function spray(crop, { node, side, at, late, middle }) {
    const { brush, scale, species, height, width } = crop;
    const { range, shoot, pick } = brush;
    const bean = species === 'bean';
    const count = bean ? pick([3, 4, 4, 5]) : pick([1, 2, 2]);
    const setting = late ? 0 : bean ? pick([1, 1, 2]) : count;
    // Paired peas splay out beyond the tip of their stalk. Leave space
    // between those outside pods and the next tree's fan of leaves.
    const reach = Math.min((middle ? range(4, 11) : range(18, 26)) * scale,
        Math.min(width * (bean ? 0.45 : 0.407), bean ? 94 : 77) - Math.abs(node.x) - 31 * scale);
    const rise = Math.min((bean ? range(30, 39) : range(14, 24)) * scale,
        height + node.y - 22 * scale);
    const stalk = shoot({ ...node, at }, { x: node.x + side * reach, y: node.y - 5 },
        { x: node.x + side * reach, y: node.y - rise }, 1.8, 0.055);
    for (let i = 0; i < count; i++) {
        const u = count > 1 ? i / (count - 1) : 1;
        const point = stalk(bean ? 0.42 + 0.58 * u : 0.85 + 0.15 * u);
        const sign = i % 2 ? -side : side;
        const tip = shoot(point, { x: point.x + sign * 5, y: point.y },
            { x: point.x + sign * 7, y: point.y - 3 }, 1.4, 0.015)(1);
        const size = (bean ? 20 - 5 * u : range(23, 27)) * scale;
        const pod = i < setting ? (bean ? range(53, 65) : range(41, 53)) * scale : 0;
        fruit(crop, tip, sign, size, pod);
    }
}

export function climber({ species, seed, width, height, pickSide = 0 }, art) {
    const bean = species === 'bean';
    const random = gardenRandom(seed);
    const back = makeBrush(random, art, 0);
    const front = makeBrush(random, art, 0);
    const { range, pick } = front;
    const support = frame(front, bean, width, height);
    const scale = Math.min(width / 211, height / 210);
    const flowers = [];
    const pods = [];
    const trusses = [];
    support.poles.forEach((pole, i) => {
        const reach = i === 1 ? 0.856 : range(0.69, 0.84);
        const count = Math.max(7, Math.round(reach * height / 25));
        const start = i === 1 ? 0.066 : range(0.082, 0.114);
        let side = pick([-1, 1]);
        let from = { ...pole(0), at: start };
        for (let j = 0; j < count; j++, side *= -1) {
            const u = (j + range(0.32, 0.68)) / count;
            const bend = pole(reach * u);
            bend.x += side * range(10, 15);
            // Each runner spirals around its cane. The intervening turns
            // pass behind it, while pea stems always stay beside the net.
            const layer = bean && side < 0 ? back : front;
            const turn = layer.shoot(from, bend, pole(reach * (j + 1) / count), 3, 0.505 / count);
            from = turn(1);
            const node = turn(0.5);
            const mature = (bean ? 42 : 24) * scale * range(0.89, 1.12) * (1 - 0.22 * u);
            // Leave room above the youngest node for its stalk and leaflets.
            const size = Math.min(mature, (height + node.y) * 0.6);
            leaves(front, bean, node, side, size, j === 0, support.grip);
            if (j === 3 || j === 5 || j === count - 1) {
                const late = j === count - 1;
                const at = (late ? 0.72 : j === 3 ? 0.478 : 0.568) + range(0, 0.026);
                trusses.push({ node, side: i - 1 || (j === 5 ? -side : side), at, late, middle: i === 1 });
            }
        }
    });
    const crop = { brush: front, art, species, scale, height, width, flowers, pods };
    for (const truss of trusses) spray(crop, truss);
    // Favour a high pod on the open side. Record the reflection as well
    // as the angle so pods on either side lift off exactly where they grew.
    const rank = pod => pod.y - pickSide * pod.x * 0.6;
    const picks = [...pods].sort((a, b) => rank(a) - rank(b));
    const selected = picks[0];
    return {
        flowers, harvest: selected, picks,
        paint(ctx, t, picked) {
            back.paint(ctx, t);
            support.paint(ctx);
            front.paint(ctx, t);
            for (const pod of pods) {
                if (pod !== selected && !picked?.has(pod)) pod.paint(ctx, t);
            }
            if (!picked?.has(selected)) selected.paint(ctx, t);
        }
    };
}
