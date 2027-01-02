import type { Design } from './designs';

const files = import.meta.glob<string>('./art/*/*.{webp,png}', {
  eager: true, query: '?url', import: 'default',
});

const groups = {
  wreath: ['leaves', 'flowers'],
  meadow: ['leaves', 'flowers', 'meadow'],
  wisteria: ['leaves', 'flowers'],
  sprigs: ['leaves', 'flowers'],
  pots: ['leaves', 'fruit'],
  cherry: ['leaves', 'cherry'],
};

const cache = new Map<string, Promise<HTMLImageElement>>();
function load(url: string) {
  if (!cache.has(url)) {
    const image = new Image();
    image.src = url;
    cache.set(url, image.decode().then(() => image));
  }
  return cache.get(url)!;
}

export type Art = (name: string) => HTMLImageElement | HTMLCanvasElement;

export async function artwork(design: Design['id']): Promise<Art> {
  const images = new Map<string, HTMLImageElement>();
  await Promise.all(Object.entries(files).map(async ([path, url]) => {
    const [, , group, name] = path.split('/');
    if (groups[design].includes(group)) images.set(name.split('.')[0], await load(url));
  }));
  return (key) => images.get(key)!;
}
