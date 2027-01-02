import { describe, expect, it } from 'vitest';
import { chooseGarden } from './planting';

describe('About garden', () => {
  const seeds = Array.from({ length: 256 }, (_, i) => i);

  it('pairs each narrow portrait with a different garden at the foot of the page', () => {
    const pairs = seeds.map(seed => {
      const { portrait, footer } = chooseGarden(seed, false);
      return [portrait, footer].join('/');
    });
    expect(new Set(pairs)).toEqual(new Set([
      'pots/meadow', 'meadow/pots', 'wreath/meadow', 'wreath/pots',
    ]));
  });

  it('reserves the new crops for the margins and keeps blossom on the right', () => {
    const sides = new Set<string>();
    for (const seed of seeds) {
      const { portrait, left, right } = chooseGarden(seed, true);
      if (!left || !right) throw new Error('Expected both desktop margins');
      expect(['wreath', 'pots']).toContain(portrait);
      expect(left).not.toBe('cherry');
      expect([left, right]).not.toContain(portrait);
      expect([left, right].filter(side => side === 'beans' || side === 'orchard').length).toBeLessThan(2);
      sides.add(left);
      sides.add(right);
    }
    expect(sides).toEqual(new Set(['meadow', 'pots', 'beans', 'orchard', 'cherry']));
  });

  it('chooses one of four climbers only for a desktop wreath', () => {
    const species = new Set<string>();
    for (const seed of seeds) {
      const garden = chooseGarden(seed, true);
      expect(Boolean(garden.climber)).toBe(garden.portrait === 'wreath');
      if (garden.climber) species.add(garden.climber);
      expect(chooseGarden(seed, false).climber).toBeUndefined();
    }
    expect(species).toEqual(new Set(['sweetPea', 'rose', 'clematis', 'wisteria']));
  });

  it('restores the same planting when the available space changes back', () => {
    const seed = 0xffffffff;
    const original = chooseGarden(seed, true);
    chooseGarden(seed, false);
    expect(chooseGarden(seed, true)).toEqual(original);
  });
});
