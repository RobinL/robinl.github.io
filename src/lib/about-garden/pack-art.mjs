// Run with node src/lib/about-garden/pack-art.mjs ../bee_letters/src after changing the original
// paintings. Bundle small stamps together so a planting costs one image request.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const source = new URL('art/', import.meta.url);
const output = new URL('sheets/', import.meta.url);
await mkdir(output, { recursive: true });
const files = (await readdir(source, { recursive: true })).filter(path => /\.(png|webp)$/.test(path));
const names = new Map(files.sort().map(path => [path.split('/')[1].split('.')[0], path]));

// The checked-in sheets are sufficient to build the site. Only repacking
// needs the original full-size Bee Letters paintings.
const images = pathToFileURL(resolve(process.argv[2] ?? '../bee_letters/src', 'assets/images') + '/');
const family = name => [name, name + '-leaf', name + '-flower'];
const bloom = name => ['centre', 'petal-1', 'petal-2', 'petal-3'].map(part => 'bloom-' + name + '-' + part);
const groups = {
  wreath: ['leaf-lance', 'leaf-sprig', 'leaf-rose', 'head-daisy', 'head-allium', 'head-rose', 'head-poppy', 'head-bluebell', ...bloom('cornflower')],
  clematis: bloom('clematis'),
  sweetPea: [
    'bloom-ranunculus-petal-1', 'bloom-ranunculus-petal-2',
    'bloom-cosmos-petal-2', 'bloom-cosmos-petal-3',
    'bloom-geranium-petal-1', 'bloom-geranium-petal-3', 'bloom-anemone-petal-3',
  ],
  meadow: [
    ...[...names.keys()].filter(name => /^(leaf-|bloom-|fern|grass|head-(daisy|foxglove|poppy))/.test(name)),
    ...['cosmos', 'geranium', 'poppy', 'anemone', 'dahlia', 'clematis', 'zinnia', 'flax', 'coreopsis']
      .flatMap(bloom).filter(key => !key.endsWith('-centre') || /-(anemone|dahlia|coreopsis|cosmos)-/.test(key)),
  ],
  pots: [
    ...[...names.keys()].filter(name => names.get(name).startsWith('fruit/')),
    ...family('strawberry'), ...family('blueberry'), 'roma-tomato', 'orange-pepper', 'striped-aubergine',
  ],
  beans: ['bean-pod', 'bean-flower', 'bean-leaf', 'grass', 'fern'],
  orchard: [...['apple', 'pear', 'plum', 'cherry'].flatMap(family), 'grass', 'fern'],
  cherry: ['lime', 'robin', 'leaf-rose'],
};

// Max dimensions account for Retina screens and the largest desktop beds.
function size(name) {
  if (/^(blue|bowl|clay)$/.test(name)) return 164;
  if (/^(grass|fern|robin)$/.test(name)) return 144;
  if (/^(bloom-daisy|head-bluebell)|-flower$/.test(name)) return 44;
  if (/^bloom-sunflower|^leaf-|^head-|^lime/.test(name)) return 96;
  if (name.startsWith('bloom-')) return 40;
  return 80;
}

const sheets = {};
for (const [group, keys] of Object.entries(groups)) {
  const stamps = await Promise.all(keys.map(async name => {
    const pixels = size(name);
    const file = names.has(name) ? new URL(names.get(name), source)
      : new URL(name.startsWith('bloom-') ? 'flower/bloom/' + name + '.png' : 'patch/' + name + '.webp', images);
    const { data, info } = await sharp(decodeURI(file.pathname))
      .resize(pixels, pixels, { fit: 'inside', withoutEnlargement: true })
      .png().toBuffer({ resolveWithObject: true });
    return { name, input: data, width: info.width, height: info.height };
  }));
  const positions = sheets[group] = {};
  let left = 0, top = 0, height = 0, width = 0;
  const layers = stamps.sort((a, b) => b.height - a.height).map(({ name, input, width: w, height: h }) => {
    if (left + w > 480) {
      top = height + 2;
      left = 0;
    }
    const tile = { input, left, top };
    positions[name] = [left, top, w, h];
    width = Math.max(width, left + w);
    height = Math.max(height, top + h);
    left += w + 2;
    return tile;
  });
  const sheet = await sharp({ create: { width, height, channels: 4, background: '#00000000' } })
    .composite(layers).webp({ quality: 77, alphaQuality: 70, effort: 6 }).toBuffer();
  await writeFile(new URL(group + '.webp', output), sheet);
}
await writeFile(new URL('positions.json', output), JSON.stringify(sheets) + '\n');
