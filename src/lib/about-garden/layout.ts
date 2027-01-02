import type { Art } from './art';
import type { Design } from './designs';
import { cherry, meadow, phase, place, pot, sprig, wreath, wisteria, type Paint } from './plants';

const flowerTypes = ['allium', 'poppy', 'rose', 'allium'];

// Illustrate the index with close-ups of the same drawings as the full pages.
export function illustrate(canvas: HTMLCanvasElement, id: Design['id'], art: Art, seed: number) {
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(canvas.width / 360, 0, 0, canvas.height / 164, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  switch (id) {
    case 'wreath':
      place(wreath(art, seed), 180, 83, 0.77)(ctx, 1);
      break;
    case 'meadow':
      place(meadow(art, seed, false), 49, 164, 0.39)(ctx, 1);
      place(meadow(art, seed + 1, true), 311, 164, 0.365, true)(ctx, 1);
      break;
    case 'wisteria':
      place(wisteria(art, seed), -2, 4, 0.66)(ctx, 1);
      place(wisteria(art, seed + 1), 362, -4, 0.66, true)(ctx, 1);
      break;
    case 'sprigs':
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillStyle = '#283e33';
      ['Speaking', 'Other interests', 'Contact'].forEach((text, i) => {
        const y = 49 + 40 * i;
        ctx.fillText(text, 44, y);
        const x = 59 + ctx.measureText(text).width;
        place(sprig(art, seed + i + 1, 315 - x, flowerTypes[i + 1]), x, y - 4)(ctx, 1);
      });
      break;
    case 'pots':
      place(pot(art, seed, 'tomato', 'clay'), 97, 147, 0.6)(ctx, 1);
      place(pot(art, seed + 2, 'aubergine', 'bowl'), 180, 147, 0.51)(ctx, 1);
      place(pot(art, seed + 1, 'pepper', 'blue'), 263, 147, 0.59)(ctx, 1);
      break;
    case 'cherry':
      place(cherry(art, seed), -13, -5, 0.298)(ctx, 1);
  }
}

type Bed = {
  x: number; y: number; width: number; height: number;
  draw: Paint; fixed?: boolean; delay?: number;
};

// A bed is a tightly bounded transparent canvas. Its coordinates are either
// in the About document or in a margin that stays fixed as the reader scrolls.
function beds(doc: Document, id: Design['id'], art: Art, seed: number): Bed[] {
  const screen = doc.documentElement;
  const width = screen.clientWidth;
  const height = screen.clientHeight;
  const scroll = doc.defaultView!.scrollY;
  const column = doc.querySelector('article')!.getBoundingClientRect();
  const photo = doc.querySelector('.headshot')!.getBoundingClientRect();
  const centre = photo.left + photo.width / 2;
  const y = scroll + photo.top;
  const margin = column.left;
  const room = photo.left;
  const both = [false, true];

  switch (id) {
    case 'wreath': {
      const scale = photo.width / 160;
      const w = Math.min(width, 340 * scale);
      return [{
        x: centre - w / 2, y: y - 22 * scale, width: w, height: 200 * scale,
        draw: place(wreath(art, seed), w / 2, 102 * scale, scale),
      }];
    }
    case 'meadow': {
      const fixed = margin >= 140;
      function border(w: number, h: number, bottom: number, foot = false) {
        const scale = Math.min(w / 343, h / 429);
        return both.map(right => {
          const bedSeed = seed + Number(right) + (foot ? 2 : 0);
          return {
            x: right ? width - w : 0, y: bottom - h,
            width: w, height: h, fixed, delay: (right ? 0.075 : 0) + (foot ? 0.18 : 0),
            draw: place(meadow(art, bedSeed, right, w / scale), right ? w : 0, h, scale, right),
          };
        });
      }
      if (fixed) {
        const w = Math.min(margin - 9, 545, height * 0.78);
        return border(w, Math.min(height * 0.94, w * 1.52), height);
      }
      const foot = doc.querySelector('footer')!.getBoundingClientRect().bottom + scroll;
      return [
        ...border(room + 75, 163, y + photo.height - 4),
        ...border(centre + 15, 201, foot + 185, true),
      ];
    }
    case 'wisteria':
      return both.map(right => {
        const wide = margin >= 169;
        const w = wide ? Math.min(margin - 6, 590) : Math.min(room + 27, 311);
        const scale = wide ? w / 339 : 0.66;
        const top = wide ? 0 : right ? y - 54 : y - 14;
        const branch = wisteria(art, seed + Number(right), wide ? 293 : w / scale - 43);
        return {
          x: right ? width - w : 0, y: top, width: w, height: 271 * scale,
          draw: place(branch, right ? w : 0, wide ? 0 : 22, scale, right),
          delay: right ? 0.06 : 0,
        };
      });
    case 'sprigs':
      return Array.from(doc.querySelectorAll('.post-meta, article h2')).flatMap((label, i) => {
        const range = doc.createRange();
        range.selectNodeContents(label);
        const text = range.getBoundingClientRect();
        const x = text.right + 14;
        const w = Math.min(column.right - x, i ? 228 : 144);
        if (w < 49) return [];
        const scale = i ? 1 : 0.69;
        return [{
          x, y: text.top + scroll + text.height / 2 - 26 * scale, width: w, height: 47 * scale,
          draw: place(sprig(art, seed + i, w / scale, flowerTypes[i]), 0, 31 * scale, scale),
          delay: i * 0.14,
        }];
      });
    case 'pots': {
      const space = photo.left - column.left;
      if (space < 30) return [];
      return both.flatMap(right => {
        const twin = space > 221;
        const scale = Math.min(0.72, (space - 3) / 160);
        const x = centre + (right ? 1 : -1) * (photo.width / 2 + space * (twin ? 0.31 : 0.5));
        const bottom = y + photo.height + 7;
        function vessel(at: number, size: number, species: string, potName: string, index: number): Bed {
          return {
            x: at - 90 * size, y: bottom - 265 * size, width: 180 * size, height: 276 * size,
            draw: place(pot(art, seed + index, species, potName), 90 * size, 265 * size, size),
            delay: index * 0.06,
          };
        }
        const main = right ? vessel(x, scale, 'pepper', 'blue', 1) : vessel(x, scale, 'tomato', 'clay', 0);
        if (!twin) return [main];
        const edge = right ? column.right - 45 : column.left + 45;
        return [main, vessel(edge, 0.49, right ? 'tomato' : 'aubergine', 'bowl', right ? 3 : 2)];
      });
    }
    case 'cherry': {
      const fixed = margin >= 175;
      const w = fixed ? Math.min(margin - 6, 800) : room + 47;
      const scale = Math.min(w / 520, fixed ? height / 528 : 0.37);
      const h = scale * 511;
      return [{
        x: width - w, y: fixed ? height - h : y + photo.height + 8 - h, width: w, height: h, fixed,
        draw: place(cherry(art, seed), -191 * scale, -24 * scale, scale),
      }];
    }
  }
}

export function plantPage(doc: Document, design: Design, art: Art, seed: number) {
  const layers = beds(doc, design.id, art, seed).map(({ x, y, width, height, fixed, draw, delay = 0 }) => {
    const canvas = doc.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const ratio = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    Object.assign(canvas.style, {
      position: fixed ? 'fixed' : 'absolute', pointerEvents: 'none', zIndex: '-1',
      left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px',
    });
    doc.body.append(canvas);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(ratio, ratio);
    return {
      canvas,
      render(age: number) {
        ctx.clearRect(0, 0, width + 1, height + 1);
        ctx.imageSmoothingQuality = age === 1 ? 'high' : 'medium';
        if (age > delay) draw(ctx, phase(age, delay, 1));
      },
    };
  });
  return {
    render: (age: number) => layers.forEach(layer => layer.render(age)),
    remove: () => layers.forEach(layer => layer.canvas.remove()),
  };
}
