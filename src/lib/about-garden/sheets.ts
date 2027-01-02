import { patchArt } from './bee/patch/watercolours';
import positions from './sheets/positions.json';
import type { Art } from './art';
import type { Planting } from './planting';

const urls = import.meta.glob<string>('./sheets/*.webp', {
  eager: true, query: '?url&no-inline', import: 'default',
});

async function unpack(kind: Planting): Promise<Art> {
  const sheet = new Image();
  sheet.fetchPriority = 'low';
  sheet.src = urls['./sheets/' + kind + '.webp'];
  await sheet.decode();
  const tiles = new Map<string, HTMLCanvasElement>();
  for (const [key, [x, y, w, h]] of Object.entries(positions[kind])) {
    const tile = document.createElement('canvas');
    tile.width = w;
    tile.height = h;
    tile.getContext('2d')!.drawImage(sheet, x, y, w, h, 0, 0, w, h);
    tiles.set(key, tile);
  }
  const tile = (key: string) => {
    const image = tiles.get(key);
    if (!image) throw new Error(`Missing ${key} in ${kind}`);
    return image;
  };
  return kind === 'pots' || kind === 'orchard' ? patchArt(tile) : tile;
}

const available = new Map<Planting, Promise<Art>>();
export function loadArt(kind: Planting) {
  if (!available.has(kind)) available.set(kind, unpack(kind));
  return available.get(kind)!;
}
