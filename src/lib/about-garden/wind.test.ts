import { describe, expect, it } from 'vitest';
import { breeze, deflection } from './wind';

function bed() {
  const matrix = { a: 2, c: 0, d: 2, e: 100, f: 150 };
  const ctx = { canvas: { width: 680 }, getTransform: () => matrix } as unknown as CanvasRenderingContext2D;
  return { matrix, ctx, wind: breeze(ctx, 2, 0) };
}

describe('wind at the attachment point', () => {
  it('stirs nearby leaves independently and leaves distant ones alone', () => {
    const { matrix, ctx, wind } = bed();
    wind.brush(50, 75, 1, 4000);
    expect(wind.update(4160, false)).toBe(true);
    const first = deflection(ctx, 0);
    expect(first).toBeGreaterThan(0);
    expect(deflection(ctx, 1)).not.toBe(first);
    matrix.a = -2;
    expect(deflection(ctx, 0)).toBe(-first);
    matrix.e += 330;
    expect(Math.abs(deflection(ctx))).toBe(0);
    expect(wind.update(5600, false)).toBe(false);
  });

  it('lets a gust reach the far side later, and respects reduced motion', () => {
    const { matrix, ctx, wind } = bed();
    wind.update(600, false);
    expect(deflection(ctx)).not.toBe(0);
    matrix.e = 640;
    expect(deflection(ctx)).toBe(0);
    wind.update(1700, false);
    expect(deflection(ctx)).not.toBe(0);
    wind.brush(320, 75, 1, 1700);
    expect(wind.update(1860, true)).toBe(false);
    expect(deflection(ctx)).toBe(0);
  });
});
