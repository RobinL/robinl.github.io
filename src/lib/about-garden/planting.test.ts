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

  it('allows a cherry on the right of each wide layout and never repeats the portrait', () => {
    const triples = seeds.map(seed => {
      const { portrait, left, right } = chooseGarden(seed, true);
      return [portrait, left, right].join('/');
    });
    expect(new Set(triples)).toEqual(new Set([
      'pots/meadow/meadow', 'pots/meadow/cherry', 'wreath/meadow/meadow',
      'wreath/meadow/cherry', 'wreath/pots/pots', 'wreath/pots/cherry',
    ]));
  });

  it('restores the same planting when the available space changes back', () => {
    const seed = 0xffffffff;
    const original = chooseGarden(seed, true);
    chooseGarden(seed, false);
    expect(chooseGarden(seed, true)).toEqual(original);
  });
});
