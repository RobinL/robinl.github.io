// Run with node src/lib/about-garden/pack-art.mjs after changing the original
// paintings. Bundle small stamps together so a planting costs one image request.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const source = new URL('art/', import.meta.url);
const output = new URL('sheets/', import.meta.url);
await mkdir(output, { recursive: true });
const files = (await readdir(source, { recursive: true })).filter(path => /\.(png|webp)$/.test(path));
const names = new Map(files.sort().map(path => [path.split('/')[1].split('.')[0], path]));

const groups = {
  wreath: ['leaf-lance', 'leaf-sprig', 'leaf-rose', 'head-daisy', 'head-allium', 'head-rose', 'head-poppy', 'head-bluebell'],
  meadow: [...names.keys()].filter(name => /^(leaf-|bloom-|fern|grass|head-(daisy|foxglove|poppy))/.test(name)),
  pots: [...names.keys()].filter(name => names.get(name).startsWith('fruit/')),
  cherry: ['lime', 'robin', 'leaf-rose'],
};

// Max dimensions account for Retina screens and the largest desktop beds.
function size(name) {
  if (/^(blue|bowl|clay)$/.test(name)) return 164;
  if (/^(grass|fern|robin)$/.test(name)) return 144;
  if (/^(bloom-daisy|head-bluebell)|-flower$/.test(name)) return 44;
  if (/^bloom-sunflower|^leaf-|^head-|^lime/.test(name)) return 96;
  return 80;
}

const sheets = {};
for (const [group, keys] of Object.entries(groups)) {
  const stamps = await Promise.all(keys.map(async name => {
    const pixels = size(name);
    const file = new URL(names.get(name), source);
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
