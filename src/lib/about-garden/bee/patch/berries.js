import { deflection } from '../../wind';
const stage = (t, start, duration) => Math.min(1, Math.max(0, (t - start) / duration));
const timeToRipen = 0.25;

// Every berry ripens on its own clock. The three washes share the same
// silhouette, so the calyx, seeds and drupelets stay put as it colours.
function ripen(ctx, crop, age, w, h, mature) {
    const blush = stage(age, 0.072, 0.083);
    // Later berries stop at blush. Reserve the fully coloured skin for
    // fruit that can actually be gathered by the end of the round.
    const ripe = mature ? stage(age, 0.163, timeToRipen - 0.163) : 0;
    if (blush < 1) ctx.drawImage(crop.green, -w / 2, -h / 2, w, h);
    if (blush && ripe < 1) {
        ctx.globalAlpha = blush;
        ctx.drawImage(crop.blush, -w / 2, -h / 2, w, h);
    }
    if (ripe) {
        ctx.globalAlpha = ripe;
        ctx.drawImage(crop.ripe, -w / 2, -h / 2, w, h);
    }
}

// The berry slips off the conical receptacle, leaving it on the cane
// between the reflexed sepals. Strawberries come away with their caps.
function receptacle(ctx, height) {
    ctx.scale(height / 32, height / 32);
    ctx.fillStyle = '#ffdba6';
    ctx.strokeStyle = '#946732';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 4, 3.6, 5.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#678245';
    for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(4 * sign, -2, 7 * sign, -4);
        ctx.quadraticCurveTo(5 * sign, 1.5, 0, 2);
        ctx.fill();
    }
}

// One stalk carries a bud, an open flower and finally a berry. The last
// few millimetres bend as the fruit gains weight. Its mature centre is
// also the start of the flight to the trug, even on a tilted stalk.
function hang(crop, node, x, y, size, opens, late = false) {
    const { brush, species, flowers, fruit, flower, ripe, width } = crop;
    const blue = species === 'blueberry' || species === 'redcurrant';
    const cane = species === 'raspberry';
    const angle = brush.range(-0.33, 0.33);
    const h = size * brush.range(0.95, 1.04);
    const w = h * ripe.width / ripe.height;
    const drop = 0.44 * h;
    const bloom = Math.max(12, (blue ? 0.79 : 0.85) * h);
    const petal = blue ? 0 : bloom * 0.53 + drop * Math.abs(Math.sin(angle));
    const margin = Math.min(78, width * 0.49) - Math.max(0.5 * w, petal);
    x = Math.min(margin, Math.max(-margin, x));
    const tx = x + drop * Math.sin(angle);
    const ty = y - drop * Math.cos(angle);
    const sag = 0.14 * h;
    const bend = { x: tx - h * angle, y: Math.min(ty - 0.45 * h, node.y) };
    const start = Math.max(node.at, opens - 0.108);
    const open = start + 0.108;
    const close = late ? 1.1 : open + brush.range(0.093, 0.121);
    const nectar = blue ? 0.76 * bloom : 0;
    flowers.push({ x: tx - nectar * Math.sin(angle), y: ty - sag + nectar * Math.cos(angle), open, close });

    const growth = t => Math.sqrt(stage(t, close, 0.17));
    const tip = t => ty - sag * (1 - growth(t));
    const pick = close + timeToRipen <= 1 ? { x, y, angle, height: h, key: species } : undefined;
    fruit.push({
        pick,
        stalk(ctx, t) {
            if (t <= start) return;
            const p = stage(t, start, 0.051), u = 1 - p;
            const bx = node.x * u + bend.x * p;
            const by = node.y * u + bend.y * p;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.quadraticCurveTo(bx, by, bx * u + (bend.x * u + tx * p) * p,
                by * u + (bend.y * u + tip(t) * p) * p);
            ctx.strokeStyle = '#506337';
            ctx.lineWidth = blue ? 1.38 : 1.85;
            ctx.stroke();
        },
        paint(ctx, t, gathered) {
            if (t <= open - 0.057) return;
            const picked = pick && gathered?.has(pick);
            const p = growth(t);
            ctx.save();
            ctx.translate(tx, tip(t));
            ctx.rotate(angle - 0.21 * deflection(ctx, angle));
            if (picked) {
                if (cane) receptacle(ctx, h);
            } else if (p) {
                ctx.translate(0, drop * p);
                ripen(ctx, crop, t - close, w * p, h * p, Boolean(pick));
            }
            ctx.restore();
            if (t >= close + 0.038 || picked) return;
            const unfurl = stage(t, open - 0.057, 0.057);
            const fall = stage(t, close, 0.038);
            const height = bloom * unfurl * (1 - fall);
            const span = height * flower.width / flower.height * (0.3 + 0.7 * unfurl);
            ctx.save();
            ctx.translate(tx, ty - sag);
            ctx.rotate(angle + fall);
            ctx.drawImage(flower, -span * (blue ? 0.56 : 0.5), -height * (blue ? 0.03 : 0.5), span, height);
            ctx.restore();
        }
    });
}

// A folded young blade travels with a growing tip. It opens into the
// terminal leaf on a blueberry, or gives way to the compound cane leaves.
function growingTip(crop, stem, side) {
    const { blade, species, brush, height, scale } = crop;
    const start = stem(0).at, end = stem(1).at;
    const blue = species === 'blueberry';
    const angle = side * brush.range(0.04, 0.45);
    const size = blue ? Math.min(27 * scale, height + stem(1).y + 5) : 0;
    brush.custom((ctx, t) => {
        const open = stage(t, end - 0.024, 0.117);
        if (t <= start || (!blue && open === 1)) return;
        const { x, y } = stem(stage(t, start, end - start));
        const h = stage(t, start, 0.09) * (size * open + 11 * (1 - open));
        const w = h * blade.width / blade.height * (0.54 + 0.46 * open);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + 0.26 * deflection(ctx, angle));
        ctx.drawImage(blade, -w * (blue ? 0.44 : 0.48), -h * 0.98, w, h);
        ctx.restore();
    });
}

// Strawberry leaflets meet at a single joint. A raspberry has its terminal
// leaflet beyond the side pair(s) along a short central axis.
function leaf(crop, joint, size, angle, pairs = 1) {
    const { brush, species } = crop;
    const { shoot, stamp, range } = brush;
    const anchorX = species === 'blueberry' ? 0.44 : species === 'raspberry' ? 0.48 : 0.5;
    function blade(node, length, a) {
        stamp(species + '-leaf', node, length, {
            angle: a, unfold: 0.68 * a, duration: 0.149, folded: true, anchorX, anchorY: 0.98
        });
    }
    if (species === 'blueberry') {
        blade(joint, size, angle);
        return;
    }
    const out = species === 'strawberry' ? 0 : size * 0.37 * pairs;
    const dx = out * Math.sin(angle), dy = -out * Math.cos(angle);
    const axis = !out ? () => joint : shoot(joint, { x: joint.x + dx / 2, y: joint.y + dy / 2 - 2 },
        { x: joint.x + dx, y: joint.y + dy }, 1.4, 0.063);
    for (let j = 0; j < pairs; j++) {
        const point = axis(j / pairs);
        for (const sign of [-1, 1]) {
            blade(point, size * range(0.72, 0.89), angle + sign * range(0.85, 1.18));
        }
    }
    blade(axis(1), size, angle);
}

function strawberry(crop) {
    const { width, height, brush, side, scale, pot } = crop;
    const { range, shoot } = brush;
    const crown = { x: 0, y: 0 };
    const habit = range(0, 1);
    const spread = Math.min(width, 160) * (0.9 + 0.1 * habit);
    const tall = Math.min(height, width * (0.88 - 0.18 * habit));
    // New petioles emerge from the middle of a low, spreading rosette.
    const count = brush.pick([7, 8, 9]);
    for (let i = 0; i < count; i++) {
        const sign = i % 2 ? side : -side;
        const v = i / (count - 1);
        const reach = Math.sin(0.39 + v * Math.PI * 0.85);
        const x = sign * spread * reach * range(0.21, 0.278);
        const y = -tall * (0.12 + v * range(0.46, 0.56));
        const stem = shoot({ ...crown, at: 0.02 + i * 0.034 }, { x: x * 0.26, y: y * 0.73 },
            { x, y }, 2.4, 0.064 + v * 0.15);
        leaf(crop, stem(1), spread * (0.135 + 0.116 * Math.sin(v * 2.23)), sign * reach * range(0.76, 1.23));
    }
    // A runner has a small scale leaf at the first node and forms a new
    // crown at the second. A potted plant trails over the rim instead.
    const runner = shoot({ ...crown, at: 0.506 }, { x: side * spread * 0.39, y: -24 },
        { x: side * spread * 0.344, y: pot ? range(26, 38) : 0 }, 2.3, 0.28);
    brush.stamp('strawberry-leaf', runner(0.43), 8, { angle: side, duration: 0.09 });
    const child = runner(1);
    if (!pot) {
        for (const d of [-4, 0, 4]) {
            shoot(child, { x: child.x, y: 2 }, { x: child.x + d, y: range(2, 5) }, 1.1, 0.114, true);
        }
    }
    for (const d of [-1, 0, 1]) {
        const stalk = shoot(child, { x: child.x, y: child.y - 7 },
            { x: child.x + d * 7, y: child.y - (d ? 5 : 13) }, 1.4, 0.05);
        leaf(crop, stalk(1), range(13, 16), d * 0.88);
    }
    // Terminal flowers open first. A smaller fruit follows on each fork.
    for (const dir of [side, -side]) {
        const early = dir === side;
        const x = spread * dir * range(0.119, 0.157);
        const y = -tall * (early ? range(0.37, 0.448) : range(0.22, 0.31));
        const h = scale * (early ? 42 : 36);
        const axis = shoot({ ...crown, at: early ? 0.24 : 0.31 },
            { x: -x * 0.56, y: y - h }, { x, y: y - 0.85 * h }, 2.4, 0.177);
        hang(crop, axis(1), x, y, h, early ? 0.55 : range(0.589, 0.62));
        if (early || brush.random() < 0.73) {
            const lift = h * range(early ? -0.26 : 0.17, 0.63);
            hang(crop, axis(0.83), x + dir * range(29, 36) * scale, y - lift, h * 0.73,
                early ? range(0.603, 0.724) : range(0.736, 0.8));
        }
        hang(crop, axis(0.63), x * range(0.55, 1.28), y - h * range(0.96, 1.14), h * 0.62, 0.83, true);
    }
    // A new leaf unfurls at the front while the fruit is swelling.
    const young = shoot({ ...crown, at: 0.57 }, { x: 3, y: -9 }, { x: range(-8, 8), y: -15 }, 2, 0.086);
    leaf(crop, young(1), spread * range(0.167, 0.207), range(-0.22, 0.22));
}

function blueberry(crop) {
    const { height, width, side, brush, scale } = crop;
    const { shoot, range } = brush;
    const heights = brush.pick([[0.665, 0.74, 0.84], [0.651, 0.84, 0.695], [0.67, 0.776, 0.793]]);
    // Woody stems divide into alternating leafy shoots. Short racemes hang
    // just below this year's leaves, with the oldest bells nearest the base.
    for (let i = 0; i < 3; i++) {
        const sign = i % 2 ? -side : side;
        const x = sign * width * (i === 2 ? 0.042 : range(0.16, 0.224));
        const y = -height * (heights[i] + range(-0.032, 0.034));
        const stem = shoot({ x: x * 0.124, y: 0, at: 0.019 + i * 0.032 },
            { x: sign * width * range(-0.047, 0.225), y: y * 0.63 }, { x, y }, 4.2, 0.39 + 0.035 * i, true);
        leaf(crop, stem(0.064), range(20, 26), sign * range(0.87, 1.43));
        for (let j = 0; j < 4; j++) {
            const node = stem(0.103 + j * 0.266);
            const dir = j % 2 ? sign : -sign;
            const tip = { x: node.x + dir * width * range(0.097, 0.16), y: node.y - 0.136 * height };
            const shootTip = shoot(node, { x: tip.x, y: node.y - 4 }, tip, 2.1, 0.194);
            for (let n = 0; n < 4; n++) {
                const joint = shootTip(0.11 + n * 0.29);
                const h = Math.min(scale * range(20, 28), height + joint.y + 5, Math.min(78, width / 2) - Math.abs(joint.x));
                leaf(crop, joint, h, dir * (n % 2 ? range(-0.46, 0.57) : range(0.87, 1.84)));
            }
        }
        growingTip(crop, stem, sign);
        const node = stem(0.91);
        const baseX = sign * width * (i === 2 ? range(-0.023, 0.023) : range(0.221, 0.27));
        const offset = crop.pickSide && !i ? 0.031 : 0;
        const baseY = Math.max(46 - height, y + height * (range(0.138, 0.17) - offset));
        const h = (24 - 2 * i) * scale;
        // Keep the lowest bells clear of the tall plant in the pot
        // immediately in front of a short side bush.
        const room = Math.max(3, 1 + Math.floor((-baseY - 32) / (0.393 * h)));
        const count = Math.min(room, brush.pick([4, 5, 6]));
        const lean = range(-0.32, 0.32);
        const raceme = shoot(node, { x: baseX, y: node.y - 14 },
            { x: baseX + h * lean, y: baseY + h * 0.68 }, 1.9, 0.09);
        for (let j = 0; j < count; j++) {
            const dir = j % 2 ? -sign : sign;
            const v = j / (count - 1);
            const dx = dir * (v === 1 ? range(0.16, 0.276) : range(0.35, 0.48));
            const cx = baseX + h * (dx + lean * v);
            const cy = baseY + h * (j * 0.393 + range(-0.05, 0.05));
            hang(crop, raceme(v), cx, cy, h * (1 - v * 0.27), 0.532 + 0.04 * i + 0.126 * v);
        }
    }
}

// Currants fruit in dangling strings on short spurs. Each strig flowers
// from the top down, with the berries near its tip ripening last.
export function berries(plot, brush, art) {
    const { species, width, height } = plot;
    const flowers = [], fruit = [];
    const side = brush.pick([-1, 1]);
    const crop = {
        ...plot, brush, flowers, fruit, flower: art(species + '-flower'), blade: art(species + '-leaf'), ripe: art(species),
        green: art('young-' + species), blush: art('blush-' + species),
        side: plot.pickSide || side, scale: Math.min(width / 160, height / 138)
    };
    if (species === 'strawberry') strawberry(crop);
    else blueberry(crop);
    // Lead with a high, prominent fruit above the borders. At the back
    // corners favour fruit facing the aisle, clear of the nearer bush.
    const score = ({ x, y, height }) => height * 0.3 - y + (plot.pickSide ? x * plot.pickSide : -Math.abs(x) * 0.45);
    const picks = fruit.map(berry => berry.pick).filter(Boolean).sort((a, b) => score(b) - score(a));
    const front = fruit.find(berry => berry.pick === picks[0]);
    return {
        flowers, picks, harvest: picks[0],
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (const berry of fruit) berry.stalk(ctx, t);
            for (const berry of fruit) if (berry !== front) berry.paint(ctx, t, picked);
            front.paint(ctx, t, picked);
        }
    };
}
