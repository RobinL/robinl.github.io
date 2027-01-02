import { deflection } from '../../wind';
import { makeBrush } from '../garden/botany.js';

// The stalks are slightly off-centre in the pencil cutouts.
const forms = {
    apple: { leaf: 0.46, stem: 0.56, length: 35 },
    pear: { leaf: 0.48, stem: 0.59, length: 41 },
    cherry: { leaf: 0.25, stem: 0.91, length: 38 },
    plum: { leaf: 0.5, stem: 0.6, length: 30 }
};
export const orchardKinds = Object.keys(forms);

const stoneFruit = species => species === 'plum' || species === 'cherry';
const phase = (t, start, duration) => Math.max(0, Math.min(1, (t - start) / duration));
const sides = [-1, 1];

function stroke(ctx, colour, width) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
}

function oval(ctx, x, y, rx, ry, angle, colour) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
}

// Chestnut posts, taut wires and a pair of willow turns around each joint.
export function support({ range, custom }, width, height, rows) {
    const span = width * range(0.414, 0.441);
    const length = height * (rows.at(-1) + 0.08);
    const posts = sides.map(side => ({
        x: side * span, knot: length * range(0.2, 0.75), lean: range(-0.03, 0.03),
        grain: Array.from({ length: 12 }, () => ({ x: range(-2.5, 2.5), y: range(18, length), h: range(4, 17) }))
    }));
    const wires = rows.map(row => {
        const y = -height * row;
        const [left, right] = posts.map(p => p.x - p.lean * y);
        return { y, left, right };
    });
    custom(ctx => {
        for (const { x, knot, lean, grain } of posts) {
            ctx.save();
            ctx.translate(x, 0);
            ctx.rotate(lean);
            for (const [dx, w, colour] of [[-3.4, 6.8, '#805838'], [-2.6, 4.7, '#c4905f'], [-2.2, 1.4, '#f1ca86']]) {
                ctx.fillStyle = colour;
                ctx.fillRect(dx, -length, w, length + 1);
            }
            ctx.beginPath();
            for (const g of grain) {
                ctx.moveTo(g.x, -g.y);
                ctx.quadraticCurveTo(g.x - 0.54, -g.y + g.h * 0.57, g.x, -g.y + g.h);
            }
            stroke(ctx, '#71472f78', 0.58);
            oval(ctx, 0, -length, 3.4, 1.4, 0, '#865c36');
            oval(ctx, -0.4, -length - 0.2, 2.6, 0.93, 0, '#f4d79e');
            oval(ctx, -0.6, -knot, 1.22, 4, 0.1, '#92623f');
            oval(ctx, -0.83, -knot, 0.55, 2, 0.1, '#d49c61');
            ctx.restore();
        }
        for (const { y, left, right } of wires) {
            ctx.beginPath();
            ctx.moveTo(left, y);
            ctx.quadraticCurveTo(0, y + 2.4, right, y);
            stroke(ctx, '#635a47cf', 1.24);
            for (const x of [left, right]) oval(ctx, x, y, 1.63, 1.63, 0, '#634737');
        }
    });
    // The limbs register their ties as they cross the wires. Paint these
    // after the wood but before this year's growth hides some of the knots.
    return ties => custom(ctx => {
        for (const { x, y, angle, r } of ties) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(-3, r + 3.7);
            ctx.quadraticCurveTo(0, r + 0.2, 4, r + 1.1);
            stroke(ctx, '#916038', 1.38);
            for (const side of sides) {
                ctx.beginPath();
                ctx.moveTo(side * 2.6, -r - 1);
                ctx.quadraticCurveTo(side * 0.45 + 0.77, 0, -side * 1.64, r + 1);
                stroke(ctx, '#724e2b', 2.6);
                stroke(ctx, '#efca85', 1.25);
            }
            oval(ctx, -0.68, r + 1.3, 1.7, 0.84, -0.3, '#c4955a');
            ctx.restore();
        }
    });
}

// A branch is sampled once. Its contour, grain, next fork and fruiting
// spurs all follow the same bends in the old wood, even before bud break.
export function limb({ custom, range }, a, b, c, base, end, plum) {
    const count = Math.max(3, Math.ceil(Math.hypot(c.x - a.x, c.y - a.y) / 7));
    const points = [];
    const wave = range(-2, 2);
    for (let i = 0; i <= count; i++) {
        const t = i / count, u = 1 - t;
        const angle = Math.atan2(u * (b.y - a.y) + t * (c.y - b.y), u * (b.x - a.x) + t * (c.x - b.x));
        const kink = Math.sin(Math.PI * t) * (Math.sin(1.36 * i + wave) + range(-0.6, 0.6)) * base * 0.15;
        const r = (base * u + end * t) * range(0.42, 0.59);
        const nx = -Math.sin(angle), ny = Math.cos(angle);
        points.push({
            x: a.x * u * u + b.x * 2 * u * t + c.x * t * t + nx * kink,
            y: a.y * u * u + b.y * 2 * u * t + c.y * t * t + ny * kink,
            dx: nx * r, dy: ny * r, angle, r
        });
    }
    const light = points[0].dx + points[0].dy < 0 ? 1 : -1;
    function edge(ctx, offset, reverse = false) {
        let x, y;
        for (let i = 0; i <= count; i++) {
            const p = points[reverse ? count - i : i];
            const px = p.x + offset * p.dx, py = p.y + offset * p.dy;
            if (i) ctx.quadraticCurveTo(x, y, (x + px) / 2, (y + py) / 2);
            else ctx.lineTo(px, py);
            x = px;
            y = py;
        }
        ctx.lineTo(x, y);
    }
    custom(ctx => {
        ctx.beginPath();
        edge(ctx, -1);
        edge(ctx, 1, true);
        stroke(ctx, plum ? '#543c36' : '#61442e', 1.1);
        ctx.fillStyle = plum ? '#84584a' : base < 4 ? '#9d6739' : '#926947';
        ctx.fill();
        ctx.beginPath();
        edge(ctx, light * 0.54);
        stroke(ctx, '#ffda908c', base > 8 ? 2.15 : 1.13);
        if (base > 4) {
            ctx.beginPath();
            edge(ctx, -light * 0.3);
            stroke(ctx, '#4e302679', 0.92);
            for (let i = 1; i < count; i += 2) {
                const { x, y, dx, dy, angle, r } = points[i];
                // Flecks across a plum stem are its horizontal lenticels.
                oval(ctx, x, y, r * 0.76, 0.47, angle + (plum ? 1.35 : -0.2), '#ffd09399');
                oval(ctx, x - dx * 0.41, y - dy * 0.41, r * 0.52, 0.54, angle + 0.3, '#4929166e');
                if (r > 3) {
                    oval(ctx, x + dx * 0.61, y + dy * 0.61, 1.67, 0.79, angle - 0.25, '#a7ad70ad');
                }
            }
        }
        const tip = points[count];
        if (end < 3) oval(ctx, tip.x, tip.y, 0.72, tip.r, tip.angle, '#cb9662');
    });
    return points;
}

function framework({ species, width, height }, brush) {
    const { range, pick, custom } = brush;
    const apple = species === 'apple', plum = stoneFruit(species);
    const top = range(0.775, 0.807);
    const rows = apple && height < range(151, 190) ? [range(0.454, 0.509), top]
        : [range(0.324, 0.36) + (apple ? 0.055 : 0), range(0.55, 0.6) + (apple ? 0.024 : 0), top];
    const spurs = [], ties = [];
    const attachTies = support(brush, width, height, rows);
    const at = (u, v) => ({ x: width * u, y: -height * v });
    const wood = (a, b, c, base, end) => limb(brush, a, b, c, base, end, plum);
    const lean = range(-0.041, 0.041);
    for (const side of sides) {
        wood(at(side * range(0.044, 0.076), 0), at(side * 0.016, 0.01), at(0, 0.076), 1.5, 8);
    }
    const trunk = wood(at(0, 0), at(lean, apple ? 0.39 : 0.08),
        at(range(-0.021, 0.021), apple ? top : range(0.15, 0.19)), 12, apple ? 3 : 8);
    const fork = trunk.at(-1);

    function train(branch, count) {
        // Locate each wire on rising branches. Espalier arms run along
        // the wire, so tie them further out instead.
        if (apple) {
            ties.push(branch.at(-pick([3, 4, 5])));
        } else {
            for (const row of rows) {
                const y = -height * row + 1;
                const i = branch.findIndex(p => p.y <= y);
                if (i <= 0) continue;
                const a = branch[i - 1], b = branch[i];
                ties.push({ ...a, x: a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y), y });
            }
        }
        let sign = pick(sides);
        for (let i = 0; i < count; i++, sign *= -1) {
            const u = (i + range(0.42, 0.96)) / count;
            const p = branch[Math.round((branch.length - 1) * u)];
            const x = p.x + (apple ? range(-7, 7) : sign * range(5, 12));
            const y = p.y - (apple ? range(4, 12) * sign : range(3, 12));
            // Leave space for a crown of leaves above even the highest pick.
            const tip = { x: Math.sign(x) * Math.min(width * 0.378, Math.abs(x)),
                y: Math.max(34 - height, -height * 0.835, Math.min(y, -height * 0.29)) };
            if (spurs.some(q => Math.hypot(tip.x - q.x, tip.y - q.y) < 10)) continue;
            const bend = { x: (p.x + tip.x) / 2 + range(-5, 5), y: (p.y + tip.y) / 2 + range(-2, 4) };
            const spur = wood(p, bend, tip, 3.3, 1.5);
            spurs.push(spur.at(-1));
        }
    }

    const trident = !apple && !plum && pick([true, false, false]);
    for (const side of sides) {
        const point = (u, v) => at(side * u, v);
        if (apple) {
            // Espalier. Each pair of arms rises out of the central leader
            // and then runs along a wire. The highest pair is shorter.
            for (const row of rows) {
                const level = -height * row + range(7, 12);
                const start = trunk.find(p => p.y <= level);
                const reach = range(0.367, 0.411) - (row === top ? 0.04 : 0);
                train(wood(start, point(0.12, row + 0.02), point(reach, row + range(-0.018, 0.026)), 5.8, 1.8),
                    rows.length === 2 ? 4 : pick([3, 3, 4]));
            }
        } else if (plum) {
            // Stone fruit. Sweep the basal bough outwards and select
            // successively lower ribs to fill a fan on either side.
            const bough = wood(fork, point(0.14, 0.33), point(0.399, range(0.43, 0.49)), 7, 2.6);
            train(bough, 3);
            const ribs = pick([2, 3]);
            for (let i = 0; i < ribs; i++) {
                const u = i / ribs;
                const start = bough[Math.round((0.16 + u * 0.81) * (bough.length - 1))];
                const x = range(0.092, 0.123) + u * 0.374;
                const tip = point(x, range(0.8, 0.844) - u * u * 0.43);
                train(wood(start, { x: (start.x + tip.x) / 2, y: tip.y + 26 }, tip, 4.8, 1.5), i ? 3 : 4);
            }
        } else {
            // Pear palmette. A double U has two secondary forks. A
            // three-armed form keeps the central leader instead.
            const shoulder = trident ? fork :
                wood(fork, point(0.195, 0.182), point(range(0.202, 0.246), 0.256), 7, 5).at(-1);
            for (const x of trident ? [0.304] : [0.106, 0.311]) {
                const elbow = wood(shoulder, point(x, trident ? 0.191 : 0.256), point(x, 0.32), 5.8, 4.7).at(-1);
                train(wood(elbow, point(x + range(-0.073, 0.073), 0.55),
                    point(x + range(-0.023, 0.023), range(0.807, 0.846)), 5, 1.6), trident ? 6 : 5);
            }
        }
    }
    if (trident) train(wood(fork, at(range(-0.04, 0.04), 0.49), at(0, 0.859), 6, 2.1), 6);
    attachTies(ties);
    custom(ctx => {
        for (const { x, y, angle } of spurs) {
            oval(ctx, x, y, 2.8, 1.84, angle, '#613926');
            oval(ctx, x - 0.5, y - 0.45, 1.8, 0.78, angle, '#cc9159');
        }
    });
    return spurs;
}

function leaves({ species, width, height }, { range, pick, shoot, stamp }, spur, scale) {
    const side = pick(sides);
    // Plums flower on bare wood. Apple leaves unfold around each mixed bud.
    const start = (stoneFruit(species) ? 0.29 : species === 'apple' ? 0.035 : 0.074) + range(0, 0.092);
    function leaf(p, angle) {
        const length = Math.min(range(23, 34) * scale, (height + p.y + 4) * 0.91,
            (width * 0.5 - Math.abs(p.x)) * 0.91);
        stamp(species + '-leaf', p, length, { angle, anchorX: forms[species].leaf, anchorY: 0.97,
            unfold: angle * 0.69, folded: true, duration: range(0.19, 0.32) });
    }
    // Small leaves along two diverging shoots fill the space between wires
    // without hiding the shape of the trained branches.
    for (const sign of sides) {
        const root = { ...spur, at: start + range(0, 0.11) };
        const tip = {
            x: Math.max(-width * 0.44, Math.min(width * 0.44, spur.x + sign * range(9, 24))),
            y: Math.max(12 - height, spur.y - (sign === side ? range(14, 32) : range(-7, 18)))
        };
        const stem = shoot(root, { x: spur.x + sign * range(0, 9), y: tip.y + 2 }, tip, 1.05, 0.19);
        const lean = Math.atan2(tip.x - spur.x, spur.y - tip.y);
        const count = pick([4, 5, 6]);
        for (let i = 0; i < count; i++) {
            leaf(stem((i + 0.3) / count), lean + (i % 2 ? 1 : -1) * range(0.54, 1.36));
        }
        leaf(stem(1), lean + range(-0.38, 0.38));
    }
}

function bud(ctx, x, y, angle, size, pink) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    oval(ctx, 0, 0, 0.17, 0.26, 0, pink ? '#dc7083' : '#fbf3cd');
    stroke(ctx, pink ? '#86484c' : '#99815a', 0.049);
    oval(ctx, -0.052, -0.057, 0.068, 0.155, 0.19, pink ? '#ffc2c7' : '#fffff6');
    for (const side of sides) oval(ctx, side * 0.081, 0.16, 0.057, 0.165, side * 0.66, '#667535');
    ctx.restore();
}

function cluster({ species, width }, { range, custom, pick }, spur, bloom, scale, flowers) {
    const plum = stoneFruit(species), pear = species === 'pear';
    const first = (plum ? 0.208 : pear ? 0.356 : 0.41) + range(0, 0.095);
    const set = plum ? range(0.628, 0.696) : pear ? range(0.641, 0.72) : range(0.658, 0.736);
    const count = species === 'cherry' ? pick([2, 3]) : plum ? pick([1, 2, 2]) : pear ? pick([3, 4]) : 3;
    const side = pick(sides);
    for (let i = count - 1; i >= 0; i--) {
        // Apple opens its central king bloom first. Pear opens the
        // outer flowers first. Plums bear singles and close pairs.
        const order = pear ? count - 1 - i : i;
        const open = first + order * 0.032;
        const close = set - i * 0.026;
        const start = range(0.046, plum ? 0.085 : 0.124) + order * 0.013;
        const angle = range(-0.7, 0.7) + (i % 2 ? 1 : -1) * side;
        const size = (i ? 12 : 17) * scale * range(0.87, 1.14);
        const dx = i === 1 ? side * 11 : i === 2 ? -side * 10 : 0;
        const x = spur.x + dx * scale;
        const y = spur.y + (!i ? 4 : i === 3 ? -14 : range(-8, -3)) * scale;
        if (Math.abs(x) + size * 0.7 > width * 0.5) continue;
        flowers.push({ x, y, open, close });
        custom((ctx, t) => {
            if (t <= start || t >= close + 0.097) return;
            const stretch = phase(t, start, 0.088);
            const spread = phase(t, open - 0.084, 0.084);
            const shed = phase(t, close, 0.097);
            const cx = spur.x + (x - spur.x) * stretch, cy = spur.y + (y - spur.y) * stretch;
            if (shed < 0.36) {
                ctx.beginPath();
                ctx.moveTo(spur.x, spur.y);
                ctx.lineTo(cx, cy);
                stroke(ctx, '#63722d', 1.32);
                if (spread < 1) {
                    bud(ctx, cx, cy, Math.atan2(x - spur.x, spur.y - y),
                        size * stretch * (1 - spread), !pear && !plum);
                }
                if (spread) {
                    const h = size * Math.sqrt(spread) * (1 - shed / 0.36);
                    const w = h * bloom.width / bloom.height * (0.48 + 0.52 * spread);
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(angle + shed);
                    ctx.drawImage(bloom, -w / 2, -h / 2, w, h);
                    ctx.restore();
                }
            }
            if (shed > 0) {
                const r = size * 0.18 * (1 - shed);
                oval(ctx, x + Math.sin(shed * 5 + angle) * 6, y + 37 * shed, r, r * 1.5,
                    angle + 6 * shed, pear || plum ? '#fffbe0' : '#ffd7db');
            }
        });
    }
    return set;
}

// Thin the fruitlets on the tree. Prioritise one large fruit above the
// border flowers, then let the strongest spurs in the gaps bear a crop.
function thin({ species, width, height, pickSide = 0 }, { range }, spurs, ripe, scale) {
    const { length, stem } = forms[species];
    const aspect = ripe.width / ripe.height;
    const candidates = spurs.map(spur => {
        const angle = range(-0.35, 0.28) + 0.34 * spur.x / width;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        // Offset from the fixed end of the stalk to the image centre.
        const dx = cos * (0.5 - stem) * aspect - sin * 0.47;
        const dy = sin * (0.5 - stem) * aspect + cos * 0.47;
        const room = width * 0.5 - Math.abs(spur.x);
        const h = Math.min(length * scale * range(0.83, 1.13), -spur.y - 8,
            room / (Math.abs(dx) + (cos * aspect + Math.abs(sin)) / 2));
        const x = spur.x + dx * h, y = spur.y + dy * h;
        const score = Math.abs(y + height * (pickSide ? 0.67 : 0.58)) +
            Math.abs(x - pickSide * width * 0.23) * 0.53 - h + range(0, 16);
        return { spur, x, y, angle, height: h, width: h * aspect, score, vigour: range(0.63, 1.37) };
    });
    const visible = candidates.filter(f => f.y >= 44 - height).sort((a, b) => a.score - b.score);
    const lead = visible.find(f => f.y < -70 && Math.abs(f.x) < width * 0.35) ?? visible[0];
    const fruit = [lead];
    const target = Math.round(range(10, 15) + (species === 'plum' ? 2 : 0));
    while (fruit.length < target) {
        let next, best = 0;
        for (const f of candidates) {
            if (f.height < length * scale * 0.67) continue;
            const clearance = Math.min(...fruit.map(p => Math.hypot(
                (p.x - f.x) / (p.width + f.width), (p.y - f.y) / (p.height + f.height))));
            if (clearance > 0.525 && clearance * f.vigour > best) {
                best = clearance * f.vigour;
                next = f;
            }
        }
        if (!next) break;
        fruit.push(next);
    }
    // Two cherry stalks can share a spur. Swing the second one into
    // an open gap, keeping the berries clear of wood and other picks.
    if (species === 'cherry') {
        for (const f of [...fruit]) {
            const angle = f.angle - 1.23;
            const h = f.height * range(0.89, 1.04);
            const w = h * aspect;
            const x = f.spur.x + Math.cos(angle) * (0.5 - stem) * w - Math.sin(angle) * 0.47 * h;
            const y = f.spur.y + Math.sin(angle) * (0.5 - stem) * w + Math.cos(angle) * 0.47 * h;
            if (Math.abs(x) + Math.hypot(w, h) / 2 > width / 2 || y < 43 - height || y > -55) continue;
            if (fruit.some(p => Math.hypot((p.x - x) / (w + p.width), (p.y - y) / (h + p.height)) < 0.51)) continue;
            fruit.push({ spur: f.spur, x, y, angle, width: w, height: h });
        }
    }
    return fruit;
}

function ripen(ctx, t, f, images, stem) {
    if (t <= f.set) return;
    const size = Math.sqrt(phase(t, f.set, 0.26));
    const h = f.height * size, w = f.width * size;
    const blush = phase(t, f.blush, 0.054);
    const ripe = phase(t, f.blush + 0.063, 0.072);
    ctx.save();
    ctx.translate(f.spur.x, f.spur.y);
    ctx.rotate(f.angle - 0.15 * deflection(ctx, f.angle));
    function draw(image, alpha) {
        ctx.globalAlpha = alpha;
        ctx.drawImage(image, -w * stem, -h * 0.03, w, h);
    }
    if (blush < 1) draw(images.young, 1);
    if (blush && ripe < 1) draw(images.blush, blush);
    if (ripe) draw(images.ripe, ripe);
    ctx.restore();
}

export function orchard(plot, brush, art) {
    const { species, width, height } = plot;
    // The blog shows a whole tree at a distance. Keep the trunk and wire
    // spacing at full scale, with a finer canopy than the picking game.
    const scale = 0.39 * Math.min(width / 186, height / 158);
    const spurs = framework(plot, brush);
    const bloom = art(species + '-flower');
    const images = { ripe: art(species), young: art('young-' + species), blush: art('blush-' + species) };
    const flowers = [];
    const fruit = thin(plot, brush, spurs, images.ripe, scale);
    for (const spur of spurs) leaves(plot, brush, spur, scale);
    for (const spur of spurs) {
        const clusterFruit = fruit.filter(p => p.spur === spur);
        if (!clusterFruit.length && brush.range(0, 1) < 0.63) continue;
        const set = cluster(plot, brush, spur, bloom, scale, flowers);
        for (const f of clusterFruit) {
            f.set = set;
            f.blush = 0.794 + (set - 0.64) * 0.56 + brush.range(0, 0.016);
        }
    }
    const { stem, leaf } = forms[species];
    const picks = fruit.map(({ x, y, angle, height }) => ({ x, y, key: species, angle, height }));
    // A final flush overlaps some fruit. These leaves stay on the tree
    // after picking. The lead fruit remains clear at the very front.
    const foreground = makeBrush(brush.random, art, 0);
    for (const f of fruit.slice(1)) {
        const tilt = brush.pick(sides) * brush.range(1.63, 2.2);
        const h = Math.min(23 * scale, (width * 0.5 - Math.abs(f.spur.x)) * 0.9);
        // Open the blade to the free side of its spur. Skip a crowded
        // shoot where either direction would hide a neighbouring pick.
        const angle = [tilt, -tilt].find(a => {
            const x = f.spur.x + h * 0.59 * Math.sin(a);
            const y = f.spur.y - h * 0.59 * Math.cos(a);
            return fruit.every(p => Math.hypot(x - p.x, y - p.y) > p.width * 0.43 + h * 0.24);
        });
        if (angle === undefined) continue;
        foreground.stamp(species + '-leaf', { ...f.spur, at: f.set }, h, { angle,
            anchorX: leaf, anchorY: 0.97, duration: 0.24, unfold: 0.73 * angle, folded: true });
    }
    return {
        flowers, picks, harvest: picks[0],
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (let i = 1; i < fruit.length; i++) {
                if (!picked?.has(picks[i])) ripen(ctx, t, fruit[i], images, stem);
            }
            foreground.paint(ctx, t);
            if (!picked?.has(picks[0])) ripen(ctx, t, fruit[0], images, stem);
        }
    };
}
