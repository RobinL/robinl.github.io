import { deflection } from './wind';
import { rayFlowers } from './bee/garden/rayFlowers.js';
import { hollyhocks } from './bee/garden/cottageFlowers.js';
import { passionflower } from './bee/garden/floweringBranches.js';
import { fuchsiaBell } from './bee/garden/pendants.js';
import { cornflower } from './bee/garden/repeatFlowers.js';
import { berries } from './bee/patch/berries.js';
import { orchard, orchardKinds } from './bee/patch/orchard.js';
import { climber } from './bee/patch/climbers.js';
import { flowerGroup, makeBrush } from './bee/garden/botany.js';
import { raceme } from './bee/garden/climber.js';
import { gardenRandom } from './bee/garden/planting.js';
import { cherrySkeleton, paintWood } from './bee/garden/finales/blossomWood.js';
import { cherryCanopy } from './bee/garden/finales/blossomPetals.js';
import { bush } from './bee/patch/fruit.js';
import type { Art } from './art';

export type Point = { x: number; y: number };
export type Paint = ((ctx: CanvasRenderingContext2D, age: number) => void) & { flowers?: Point[] };
export const phase = (age: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (age - from) / (to - from)));

export function place(paint: Paint, x: number, y: number, scale = 1, flip = false): Paint {
  const draw: Paint = (ctx, t) => {
    if (t <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -scale : scale, scale);
    paint(ctx, t);
    ctx.restore();
  };
  draw.flowers = paint.flowers?.map(p => ({
    x: x + p.x * (flip ? -scale : scale), y: y + p.y * scale,
  }));
  return draw;
}

// Two curving leaders follow the photograph. Taller sprays break away from
// the circle near the cheeks, leaving the crown and lower centre open.
export function wreath(art: Art, seed: number, vary = false): Paint {
  const random = gardenRandom(seed);
  const arms = [-1, 1].map(side => {
    const brush = makeBrush(random, art, vary ? random() * 1.5 - 0.75 : -0.32);
    const { shoot, leaf, head, range, pick, paint, flowers: nectar } = brush;
    const lower = shoot({ x: -4, y: 79 }, { x: 89, y: 82 }, { x: 89, y: 3 }, 2.7, 0.31);
    const upper = shoot(lower(1), { x: 91, y: -54 }, { x: side < 0 ? 32 : 54, y: side < 0 ? -81 : -70 }, 2, 0.37);
    for (let i = 0; i < 24; i++) {
      const u = i / 24;
      const p = u < 0.5 ? lower(2 * u) : upper(2 * u - 1);
      const angle = Math.PI * (0.92 - 0.75 * u);
      const length = range(19, 33) * (0.52 + 0.48 * Math.sin(u * Math.PI));
      leaf(pick(['rose', 'sprig', 'lance']), p, length, angle - range(0.16, 0.8));
      leaf('rose', p, length * 0.8, angle - range(1.45, 2.5));
    }
    const flowers = side < 0 ? ['daisy', 'rose', 'allium', 'poppy'] : ['allium', 'poppy', 'rose', 'daisy'];
    if (vary) {
      for (let i = flowers.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [flowers[i], flowers[j]] = [flowers[j], flowers[i]];
      }
      // Keep hanging bells clear of the lower edge of the portrait.
      flowers[1] = pick(['passionflower', 'cornflower']);
      flowers[2] = pick(['fuchsia', flowers[1] === 'cornflower' ? 'passionflower' : 'cornflower']);
    }
    flowers.forEach((type, i) => {
      const p = i < 2 ? lower(0.29 + i * 0.39) : upper(0.05 + (i - 2) * 0.47);
      const x = [59, 108, 116, 81][i] + range(-5, 4);
      const y = [68, 40, -17, -66][i] + range(-6, 5);
      const stem = shoot(p, { x: x + 3, y: p.y - 4 }, { x, y }, 1.5, 0.15);
      leaf('sprig', stem(0.39), range(17, 29), 1.35);
      leaf('lance', stem(0.51), 24, -0.4);
      const bud = shoot(stem(0.57), { x: x + 12, y }, { x: x + 18, y: y - 18 }, 1.1, 0.11);
      if (type !== 'fuchsia') head('daisy', bud(1), range(10, 16), 0.3);
      if (type === 'passionflower') passionflower(brush, stem(1), range(35, 41), range(-0.45, 0.45));
      else if (type === 'cornflower') cornflower(brush, stem(1), range(31, 38), range(-0.3, 0.3));
      else if (type === 'fuchsia') {
        fuchsiaBell(brush, stem(1), 26);
        fuchsiaBell(brush, bud(1), 18);
      } else head(type, stem(1), type === 'daisy' ? 16 : range(26, 35), range(-0.45, 0.46));
    });
    for (let i = 0; i < 2; i++) {
      const root = lower(0.65 + i * 0.14);
      const x = range(125, 149), y = i ? -51 : 18;
      const spray = shoot(root, { x, y: root.y }, { x, y }, 1.4, 0.32);
      for (let j = 0; j < 7; j++) {
        const p = spray((j + 1) / 7);
        const sign = j % 2 ? 1 : -1;
        leaf('lance', p, range(8, 18), sign * 0.89);
        if (j >= 2) head('bluebell', p, range(7, 12), sign * 0.64);
      }
    }
    return place(Object.assign(paint, { flowers: nectar }), 0, 0, 1, side < 0);
  });
  const draw: Paint = (ctx, t) => {
    arms[0](ctx, phase(t, 0, 0.89));
    arms[1](ctx, phase(t, 0.085, 1));
  };
  draw.flowers = arms.flatMap(arm => arm.flowers ?? []);
  return draw;
}

// A 360-unit bed at the outer edge of the screen, tapering towards the prose.
export function meadow(art: Art, seed: number, right: boolean, reach = 340, vary = false): Paint {
  const random = gardenRandom(seed);
  const plants: Paint[] = [];
  const flowers: Point[] = [];
  function plant(type: string, x: number, w: number, h: number, at: number, tint = 0) {
    if (vary) {
      x += (random() - 0.5) * 25;
      h = Math.min(403, h * (0.81 + random() * 0.32));
      tint = random() * 1.8 - 0.9;
    }
    const brush = makeBrush(random, art, tint);
    if (type === 'hollyhock') hollyhocks(brush, w, h, x, 6);
    else if (['dahlia', 'cosmos', 'coneflower'].includes(type)) rayFlowers(brush, type, w, h, x, 6);
    else flowerGroup(brush, type, w, h, x, 6);
    flowers.push(...brush.flowers);
    const duration = 0.97 - at;
    // Keep leaves, flowers and side shoots on their own stem as it rocks.
    const stems = brush.takeStems();
    if (!stems.length) stems.push({ x, y: 6, length: h, paint: brush.paint });
    plants.push((ctx, t) => {
      const age = phase(t, at, at + duration);
      for (const stem of stems) {
        ctx.save();
        ctx.translate(stem.x, stem.y);
        const gust = deflection(ctx, stem.x, stem.length * 0.73);
        ctx.rotate(gust * Math.min(0.061, 11 / stem.length));
        ctx.translate(-stem.x, -stem.y);
        stem.paint(ctx, age);
        ctx.restore();
      }
    });
  }
  if (vary) {
    const spires = ['delphinium', 'lupin', 'foxglove', 'sunflower', 'hollyhock', 'bleedingHeart'];
    const pick = () => spires.splice(Math.floor(random() * spires.length), 1)[0];
    plant(pick(), 61, 111, 397, 0);
    plant(pick(), 151, 124, 336, 0.065);
    plant(random() < 0.45 ? 'queenAnne' : pick(), 214, 92, 244, 0.15);
    const mids = ['poppy', 'dahlia', 'cosmos', 'coneflower'];
    plant(mids[Math.floor(random() * mids.length)], 79, 114, 213, 0.19);
    plant(random() < 0.5 ? 'daisy' : 'cosmos', 166, 138, 177, 0.25);
  } else if (right) {
    plant('delphinium', 55, 114, 409, 0.05, -0.5);
    plant('sunflower', 151, 129, 351, 0.01);
    plant('queenAnne', 214, 100, 251, 0.18);
    plant('poppy', 76, 113, 202, 0.21);
  } else {
    plant('foxglove', 56, 105, 372, 0, -0.25);
    plant('lupin', 149, 127, 314, 0.08, -0.41);
    plant('delphinium', 219, 92, 231, 0.15, -0.81);
    plant('poppy', 84, 102, 224, 0.17);
  }
  if (!vary) plant('daisy', 166, 138, 177, 0.25);
  plant(right ? 'lupin' : 'daffodil', 257, 84, 141, 0.32, 0.5);
  const low = makeBrush(random, art, 0);
  for (let i = 0; i < 14; i++) {
    const h = low.range(60, 117) * (1 - i / 21);
    low.stamp(i % 3 ? 'grass' : 'fern', { x: 22 + i * 22, y: 11, at: low.range(0.07, 0.39) },
      h, { duration: 0.44 });
  }
  plants.push(low.paint);
  plant('pansy', 83, 127, 84, 0.36);
  plant('daisy', 278, 66, 80, 0.39);
  // Carry the ground cover up to the photograph even on wide tablets.
  for (let x = 350; x < reach; x += 88) {
    plant(random() < 0.5 ? 'daffodil' : 'daisy', x, 100, 95 + random() * 66, 0.26);
    low.stamp('grass', { x, y: 5, at: 0.28 }, 79, { width: 125 });
  }
  const draw: Paint = (ctx, t) => plants.forEach(paint => paint(ctx, t));
  draw.flowers = flowers;
  return draw;
}

// Train the branch along the top, then hang the garden's racemes from it.
// The scatter in their lengths gives the canopy its scalloped lower edge.
export function wisteria(art: Art, seed: number, span = 293): Paint {
  const brush = makeBrush(gardenRandom(seed), art, -0.2);
  const { shoot, range, leaf } = brush;
  const arm = shoot({ x: -8, y: 25 }, { x: span * 0.42, y: 3 }, { x: span, y: 31 }, 6, 0.49, true);
  const branches = Math.max(3, Math.round(span / 42));
  for (let i = 0; i < branches; i++) {
    const base = arm(i / (branches + 1));
    const end = { x: base.x + Math.min(span * 0.35, range(51, 83)), y: range(38, 84) - i * 3 };
    const branch = shoot(base, { x: end.x - 18, y: base.y - 17 }, end, 2.7, 0.19);
    for (let j = 0; j < 10; j++) {
      const p = branch(j / 10);
      leaf('sprig', p, range(25, 45), j % 2 ? range(0.34, 1.5) : range(1.7, 2.91));
    }
    for (const u of [0.12, 0.61, 1]) {
      const p = branch(u);
      const length = (1 - p.x / (span * 1.6)) * range(64, 161);
      raceme(brush, p, length, 'wisteria');
    }
  }
  return brush.paint;
}

export function sprig(art: Art, seed: number, width: number, type: string): Paint {
  const { shoot, head, leaf, range, paint } = makeBrush(gardenRandom(seed), art, -0.18);
  const span = width - 26;
  const count = Math.max(2, Math.round(span / 30));
  const stem = shoot({ x: 3, y: 0 }, { x: span * 0.5, y: -8 }, { x: span, y: 0 }, 1.4, 0.62);
  for (let i = 0; i < count; i++) {
    const p = stem((i + 0.52) / count);
    const sign = i % 2 ? 1 : -1;
    const h = range(13, 22);
    leaf(i % 3 ? 'rose' : 'sprig', p, h, 1.57 + 0.81 * sign);
    leaf('lance', p, h * 0.83, 1.57 - sign * 0.77);
    const tip = shoot(p, { x: p.x + 3, y: p.y - 9 }, { x: p.x + 12, y: p.y - range(5, 12) }, 1.1, 0.13);
    const accent = i % 3 === 1 || i === count - 1;
    head(accent ? type : 'daisy', tip(1), accent ? range(15, 21) : range(8, 13), range(-0.44, 0.45));
  }
  leaf('sprig', stem(1), 20, 1.42);
  return paint;
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, width * 0.13);
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, '#55362247');
  wash.addColorStop(1, '#55362200');
  ctx.fillStyle = wash;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// The attachment point is the painted soil, a little way below the rim.
export function pot(art: Art, seed: number, species: string, vessel: string, vary = false): Paint {
  const brush = makeBrush(gardenRandom(seed * 1009), art, 0);
  const varieties: Record<string, string[]> = {
    tomato: ['tomato', 'gold-tomato', 'roma-tomato'],
    pepper: ['pepper', 'gold-pepper', 'orange-pepper'],
    aubergine: ['aubergine', 'striped-aubergine'],
  };
  const cultivar = vary ? brush.pick(varieties[species] ?? [species])
    : species !== 'aubergine' && brush.random() < 0.3 ? 'gold-' + species : species;
  const crop = species === 'strawberry' || species === 'blueberry'
    ? berries({ species, width: 148, height: 144, pickSide: 0 }, brush, art)
    : bush({ species, cultivar, width: 123, height: species === 'tomato' ? 152 : 134 }, brush, art);
  const pot = art(vessel);
  const w = vessel === 'bowl' ? 97 : 78;
  const h = w * pot.height / pot.width;
  const draw: Paint = (ctx, t) => {
    ctx.save();
    ctx.globalAlpha = phase(t, 0, 0.13);
    shadow(ctx, 0, 0, w * 0.85);
    ctx.drawImage(pot, -w / 2, -h, w, h);
    ctx.translate(0, -h * 0.83);
    crop.paint(ctx, phase(t, 0.08, 1));
    ctx.restore();
  };
  draw.flowers = crop.flowers.map(p => ({ x: p.x, y: p.y - h * 0.83 }));
  return draw;
}

// A trained fruit tree or a bean tripod rises from a grassy strip.
export function trained(art: Art, seed: number, kind: 'beans' | 'orchard'): Paint {
  const brush = makeBrush(gardenRandom(seed * 217), art, 0);
  const crop = kind === 'beans'
    ? climber({ species: 'bean', seed, width: 208, height: 238 }, art)
    : orchard({ species: brush.pick(orchardKinds), width: 211, height: 202 }, brush, art);
  const edge = makeBrush(gardenRandom(seed + 895), art, 0);
  for (let i = 0; i < 10; i++) {
    edge.stamp(i % 4 ? 'grass' : 'fern', { x: i * 22 - 99, y: 20, at: edge.range(0.04, 0.27) },
      edge.range(31, 54), { duration: 0.44 });
  }
  const draw: Paint = (ctx, t) => {
    ctx.save();
    ctx.globalAlpha = phase(t, 0, 0.14);
    shadow(ctx, 0, 0, 112);
    crop.paint(ctx, t);
    edge.paint(ctx, t);
    ctx.restore();
  };
  draw.flowers = crop.flowers;
  return draw;
}

export function cherry(art: Art, seed: number, rustle = false): Paint {
  const random = gardenRandom(seed);
  const { wood, sprays, nest, habit, root } = cherrySkeleton(random, 'weeping');
  const trunk = paintWood(wood, random);
  const canopy = cherryCanopy(sprays, nest, random, art, habit, rustle);
  const robin = art('robin');
  const petals = Array.from({ length: 37 }, () => ({
    x: 310 + random() * 530, y: 209 + random() * 136, start: 0.61 + random() * 0.24,
    drift: 27 + random() * 91, size: 5 + random() * 9, spin: random() * 12, ground: 492 + random() * 22,
  }));
  // Reuse the mature wood and dense crown. Only the loose sprigs need to
  // be painted during each breeze. The gallery can still scrub backwards.
  let still: HTMLCanvasElement | undefined;
  const draw: Paint = (ctx, t) => {
    const age = phase(t, 0, 0.88);
    if (still && t === 1) {
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(still, 0, 0);
      ctx.restore();
      canopy.rustle(ctx, age);
      return;
    }
    ctx.save();
    ctx.globalAlpha = phase(t, 0, 0.16);
    shadow(ctx, root.x, root.y + 4, 214);
    canopy.behind(ctx, age);
    trunk(ctx, age);
    canopy.above(ctx, age);
    const land = phase(t, 0.76, 0.92);
    ctx.globalAlpha = land;
    ctx.drawImage(robin, nest.x - 33 + 65 * (1 - land), nest.y - 53 - 99 * (1 - land), 70, 62);
    ctx.globalAlpha = 1;
    for (const p of petals) {
      const u = phase(t, p.start, p.start + 0.15);
      if (!u) continue;
      ctx.save();
      ctx.translate(p.x - u * p.drift + Math.sin(u * 7) * 12, p.y + u * (p.ground - p.y));
      ctx.rotate(p.spin + 5 * u);
      ctx.scale(1, 0.34 + 0.46 * Math.sin(u * Math.PI));
      ctx.fillStyle = canopy.petal[1];
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.54, p.size * 0.37, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if (rustle && t === 1) {
      still = document.createElement('canvas');
      still.width = ctx.canvas.width;
      still.height = ctx.canvas.height;
      still.getContext('2d')!.drawImage(ctx.canvas, 0, 0);
    }
    canopy.rustle(ctx, age);
  };
  draw.flowers = canopy.flowers;
  return draw;
}
