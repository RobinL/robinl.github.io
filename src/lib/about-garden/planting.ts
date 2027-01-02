import { gardenRandom } from './bee/garden/planting.js';

export type Planting = 'wreath' | 'meadow' | 'pots' | 'cherry' | 'orchard' | 'beans';
export type Border = 'meadow' | 'pots';

const climbers = ['clematis', 'rose', 'wisteria', 'sweetPea'] as const;
export type Climber = typeof climbers[number];

// Pick the composition separately from all brushwork. Keep it stable as the
// address bar moves, fonts load or the reader turns their phone sideways.
export function chooseGarden(seed: number, wide: boolean) {
  const random = gardenRandom(seed);
  // Diffuse adjacent seed numbers before the first choice.
  random();
  random();
  const border: Border = random() < 0.5 ? 'meadow' : 'pots';
  if (wide) {
    const portrait = border === 'pots' || random() < 0.5 ? 'wreath' : 'pots';
    const cherry = random() < 1 / 3;
    const special = random() < 0.4 ? (random() < 0.5 ? 'orchard' : 'beans') : undefined;
    const onLeft = cherry || random() < 0.5;
    return {
      portrait,
      climber: portrait === 'wreath' ? climbers[Math.floor(random() * climbers.length)] : undefined,
      left: special && onLeft ? special : border,
      right: cherry ? 'cherry' : special && !onLeft ? special : border,
    } as const;
  }
  const portrait = (['wreath', 'meadow', 'pots'] as const)[Math.floor(random() * 3)];
  const footer = portrait === 'meadow' ? 'pots' : portrait === 'pots' ? 'meadow' : border;
  return { portrait, footer } as const;
}
