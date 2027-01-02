import { flight } from './bee/garden/foraging';
import { insectArt, WINGS } from './bee/garden/insectArt';
import { gardenRandom } from './bee/garden/planting';
import type { Bed, Region } from './layout';
import { phase, type Point } from './plants';

let paintings: Map<string, HTMLCanvasElement>;

// A tiny moving canvas keeps the settled garden still. The two wings hinge
// independently, folding as the visitor brakes to land on the flower.
function visitor(bee: boolean, sites: Point[], seed: number, left: number, right: number, top: number) {
  paintings ??= insectArt();
  const random = gardenRandom(seed);
  const kind = bee ? 'bumblebee' : random() < 0.5 ? 'peacock' : 'butterfly';
  const body = paintings.get(kind)!;
  const wing = paintings.get(kind === 'butterfly' ? 'wing' + Math.floor(random() * WINGS.length) : kind + '-wing')!;
  const choose = (from?: Point) => {
    const options = from ? sites.filter(p => Math.hypot(p.x - from.x, p.y - from.y) > 34) : sites;
    const pool = options.length ? options : sites;
    return pool[Math.floor(random() * pool.length)];
  };
  const first = choose();
  const second = choose(first);
  const stops = [{ x: first.x + (bee ? -66 : 66), y: first.y - 45 }, first, second, choose(second)];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 88;
  canvas.hidden = true;
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px';
  const ctx = canvas.getContext('2d')!;
  const start = (bee ? 0.51 : 0.61) + random() * 0.065;

  function render(age: number) {
    if (age < start) return;
    canvas.hidden = false;
    const time = (age - start) * 20;
    const leg = Math.min(2, Math.floor(time / 5.8));
    const u = Math.min(1, (time - leg * 5.8) / (bee ? 2.7 : 3.7));
    const from = stops[leg], to = stops[leg + 1];
    const { x, y, air } = flight(kind, from, to, u, seed, 'garden');
    const facing = to.x > from.x ? 1 : -1;
    const px = Math.max(left + 22, Math.min(right - 22, x - (bee ? 10 * facing : 0)));
    const py = Math.max(top + 22, y + (bee ? -6 : 6));
    canvas.style.transform = 'translate(' + (px - 22) + 'px,' + (py - 22) + 'px)';
    ctx.resetTransform();
    ctx.clearRect(0, 0, 88, 88);
    ctx.translate(44, 44);
    ctx.globalAlpha = phase(time, 0, 0.65);
    const wave = Math.sin(time * (bee ? 49 : 19));
    if (bee) {
      ctx.scale(facing, 1);
      ctx.rotate(0.25 - 0.36 * air);
      for (const angle of [-0.35 + air * (1.04 + 0.48 * wave), -0.66 + air * (0.88 + 0.74 * wave)]) {
        ctx.save();
        ctx.translate(0, -4);
        ctx.rotate(angle);
        ctx.drawImage(wing, -32, -32, 64, 64);
        ctx.restore();
      }
    } else {
      ctx.rotate(0.15 * Math.sin(time * 3) + 1.21 * facing * air);
      const rest = 0.81 + 0.17 * Math.cos(time * 2.7);
      const spread = 1 - (0.6 + 0.4 * Math.sin(time * 3.1)) * (0.46 + 0.39 * wave);
      for (const side of [1, -1]) {
        ctx.save();
        ctx.scale(side * (rest + air * (spread - rest)), 1);
        ctx.rotate(0.09 * wave * air);
        ctx.drawImage(wing, -32, -32, 64, 64);
        ctx.restore();
      }
    }
    ctx.drawImage(body, -32, -32, 64, 64);
  }
  return { canvas, render };
}

// Use the actual blossom positions recorded by the plant painters. Keep
// flights in the same margin or on the same side of the portrait.
export function visitors(region: Region, beds: Bed[], seed: number) {
  const points = beds.flatMap(bed => (bed.draw.flowers ?? []).map(p => ({ x: p.x + bed.x, y: p.y + bed.y })));
  const photo = document.querySelector('.headshot')!.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const bottom = Math.max(...beds.map(b => b.y + b.height));
  const top = region === 'portrait' ? photo.top + scrollY - 6 : Math.min(...beds.map(b => b.y));
  const left = Math.min(...beds.map(b => b.x));
  const right = Math.max(...beds.map(b => b.x + b.width));
  function visit(bee: boolean, a: number, b: number) {
    const sites = points.filter(p => p.x > a + 6 && p.x < b - 6 && p.y > top + 18 && p.y < bottom - 32);
    if (!sites.length || b - a < 44) return [];
    return [visitor(bee, sites, seed + (bee ? 13 : 71), a, b, top)];
  }
  if (region === 'left' || region === 'right') return visit(region === 'left', left, right);
  const beside = region === 'portrait';
  const beeLeft = seed % 2 === 0;
  return [
    ...visit(beeLeft, left, beside ? photo.left : width / 2),
    ...visit(!beeLeft, beside ? photo.right : width / 2, right),
  ];
}
