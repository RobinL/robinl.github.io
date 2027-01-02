// Sample wind at a hinge in screen space, so the same gust can travel across
// several independently scaled or mirrored plants. A leaf reacts sooner than
// the fruit beside it. Between gusts we can reuse the fully painted canvas.
type Puff = { x: number; y: number; direction: number; start: number };
type Field = (x: number, y: number, phase: number) => number;
const fields = new WeakMap<CanvasRenderingContext2D, Field>();

export function deflection(ctx: CanvasRenderingContext2D, phase = 0, height = 0) {
  const sample = fields.get(ctx);
  if (!sample) return 0;
  const { a, c, d, e, f } = ctx.getTransform();
  return Math.sign(a) * sample(e - c * height, f - d * height, phase);
}

export function breeze(ctx: CanvasRenderingContext2D, ratio: number, seed: number) {
  const puffs: Puff[] = [];
  const width = ctx.canvas.width / ratio;
  const period = 8 + seed % 5;
  return {
    brush(x: number, y: number, dx: number, now: number) {
      const last = puffs.at(-1);
      if (last && now - last.start < 75) return;
      puffs.push({ x, y, direction: Math.sign(dx) || (x < width / 2 ? 1 : -1), start: now });
    },
    update(now: number, still: boolean) {
      while (puffs.length && (still || now - puffs[0].start > 1400)) puffs.shift();
      const time = (now / 1000 + seed % 997 * 0.17) % period;
      if (still || (!puffs.length && time > 3.2)) {
        fields.delete(ctx);
        return false;
      }
      fields.set(ctx, (px, py, phase) => {
        const x = px / ratio, y = py / ratio;
        const lag = Math.sin(phase * 4.3 + x * 0.12 + y * 0.19);
        const t = time - Math.max(0, Math.min(1, x / width)) * 0.95 - 0.12 * (lag + 1);
        let force = 0;
        if (t > 0 && t < 2) {
          const wave = Math.sin(t * 4.6 + y * 0.014) + 0.48 * Math.sin(t * 9 + lag * 2);
          force = 0.47 * wave * Math.sin(t * Math.PI / 2) ** 2;
        }
        for (const puff of puffs) {
          const r2 = (x - puff.x) ** 2 + (y - puff.y) ** 2;
          if (r2 > 145 ** 2) continue;
          const age = (now - puff.start) / 1000 - Math.sqrt(r2) * 0.0016 - 0.05 * (lag + 1);
          if (age <= 0 || age >= 1) continue;
          force += puff.direction * (1 - r2 / 145 ** 2) ** 2 * Math.sin(age * (12 + 3 * lag)) * (1 - age) ** 3;
        }
        return Math.tanh(force * 1.55);
      });
      return true;
    },
  };
}
