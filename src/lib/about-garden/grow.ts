import { breeze } from './wind';
import { beds, garlandBeds, type Bed, type Region } from './layout';
import { chooseGarden, type Climber, type Planting } from './planting';
import { phase } from './plants';
import { loadArt } from './sheets';
import { visitors } from './visitors';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const beeLetters = 'https://www.robinlinacre.com/bee_letters/';

function layer({ x, y, width, height, draw, delay = 0 }: Bed, seed: number) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  Object.assign(canvas.style, {
    left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px',
  });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(ratio, ratio);
  const wind = breeze(ctx, ratio, seed);
  let wasMoving = false;
  let finished = false;
  return {
    canvas,
    brush(px: number, py: number, dx: number) {
      if (px < x || px > x + width || py < y || py > y + height) return;
      wind.brush(px - x, py - y, dx, performance.now());
    },
    render(age: number, now: number) {
      if (age <= delay) return false;
      const moving = wind.update(now, reduced.matches);
      if (finished && !moving && !wasMoving) return false;
      wasMoving = moving;
      finished = age >= 1;
      ctx.clearRect(0, 0, width + 1, height + 1);
      ctx.imageSmoothingQuality = finished ? 'high' : 'medium';
      draw(ctx, phase(age, delay, 1));
      return moving;
    },
  };
}

// Ignore taps in empty sky. Leave a small tolerance round the painted parts
// for narrow stems and fingers, and preserve native keyboard link activation.
function painted(canvas: HTMLCanvasElement, event: MouseEvent) {
  const rect = canvas.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom || !rect.width) return false;
  const ratio = canvas.width / rect.width;
  const x = (event.clientX - rect.left) * ratio, y = (event.clientY - rect.top) * ratio;
  const r = Math.ceil(8 * ratio);
  const pixels = canvas.getContext('2d')!.getImageData(x - r, y - r, r * 2, r * 2).data;
  return pixels.some((v, i) => i % 4 === 3 && v > 24);
}

function plant(region: Region, kind: Planting, plots: Bed[], seed: number, wake: () => void) {
  const x = Math.min(...plots.map(b => b.x));
  const y = Math.min(...plots.map(b => b.y));
  const link = document.createElement('a');
  link.className = 'about-garden';
  link.dataset.region = region;
  link.dataset.planting = kind;
  link.href = beeLetters;
  link.setAttribute('aria-label', 'Play Bee Letters');
  Object.assign(link.style, {
    position: plots[0].fixed ? 'fixed' : 'absolute',
    left: x + 'px', top: y + 'px',
    width: Math.max(...plots.map(b => b.x + b.width - x)) + 'px',
    height: Math.max(...plots.map(b => b.y + b.height - y)) + 'px',
  });
  const layers = plots.map((b, i) => layer({ ...b, x: b.x - x, y: b.y - y }, seed + i * 17));
  const wildlife = visitors(region, plots, seed);
  for (const { canvas } of wildlife) {
    canvas.style.left = -x + 'px';
    canvas.style.top = -y + 'px';
  }
  const parts = [...layers, ...wildlife];
  // A visitor may be in front of the plant under the pointer.
  link.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    const rect = link.getBoundingClientRect();
    for (const bed of layers) bed.brush(event.clientX - rect.left, event.clientY - rect.top, event.movementX);
    wake();
  });
  link.addEventListener('click', event => {
    if (event.detail && !parts.some(part => painted(part.canvas, event))) event.preventDefault();
  });
  link.append(...parts.map(p => p.canvas));
  document.body.append(link);
  let lastAge = 0;
  return {
    link,
    render(age: number, now = performance.now()) {
      let moving = false;
      for (const layer of layers) if (layer.render(age, now)) moving = true;
      if (age !== lastAge) for (const insect of wildlife) insect.render(age);
      lastAge = age;
      return moving || (wildlife.length > 0 && !reduced.matches);
    },
  };
}

function growGarden(seed: number) {
  const portrait = document.querySelector<HTMLElement>('.headshot')!;
  const article = document.querySelector('article')!;
  const footer = document.querySelector('footer')!;
  const regions = new Map<Region, ReturnType<typeof plant>>();
  const clocks = new Map<Region, number>();
  let frame = 0;
  let previous = 0;
  let version = 0;
  let nearFooter = false;

  function tick(now: number) {
    frame = 0;
    if (document.hidden) return;
    const dt = Math.min(100, now - previous);
    if (dt < 38) {
      frame = requestAnimationFrame(tick);
      return;
    }
    previous = now;
    let active = false;
    for (const [region, garden] of regions) {
      if (!garden.link.hasAttribute('data-visible')) continue;
      const age = clocks.get(region) ?? 0;
      // Plants finish at 1. Visible visitors and breezes continue after that.
      const next = reduced.matches ? Math.max(age, 1.65) : age + dt / (region === 'footer' ? 12000 : 20000);
      clocks.set(region, next);
      const moving = garden.render(next, now);
      active ||= moving || next < 1;
    }
    if (active) frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.toggleAttribute('data-visible', entry.isIntersecting);
    wake();
  });

  async function add(region: Region, kind: Planting, offset: number, climber?: Climber, compact = false) {
    const revision = version;
    try {
      const [art, petals] = await Promise.all([
        loadArt(kind),
        climber === 'sweetPea' || climber === 'clematis'
          ? loadArt(climber).catch(() => null) : undefined,
      ]);
      if (revision !== version) return;
      const plots = beds(document, kind, art, seed + offset, region);
      if (!plots.length) return;
      // If the optional petals fail to load, the original wreath still grows.
      const species = petals === null ? undefined : climber;
      if (species) {
        const vine = (name: string) => petals && name.startsWith('bloom-') ? petals(name) : art(name);
        plots.unshift(...garlandBeds(plots[0], species, vine, seed, compact));
      }
      const garden = plant(region, kind, plots, seed + offset, wake);
      if (species) garden.link.dataset.climber = species;
      if (kind === 'wreath') portrait.classList.add('framed');
      regions.set(region, garden);
      garden.render(clocks.get(region) ?? 0);
      visibility.observe(garden.link);
    } catch (error) {
      console.warn('Could not grow ' + kind, error);
    }
  }

  let lastLayout = '';
  function layout() {
    const margin = article.getBoundingClientRect().left;
    const wide = margin >= 175;
    const photo = portrait.getBoundingClientRect();
    const layoutKey = [document.documentElement.clientWidth, wide ? innerHeight : 0,
      photo.width, Math.round(photo.top + scrollY), Math.round(footer.getBoundingClientRect().bottom + scrollY)].join();
    if (layoutKey === lastLayout) return;
    lastLayout = layoutKey;
    version++;
    visibility.disconnect();
    for (const { link } of regions.values()) link.remove();
    regions.clear();
    portrait.classList.remove('framed');
    const garden = chooseGarden(seed, wide);
    // Reserve space above the tallest border, including after scrolling back to the top.
    const space = innerHeight - (photo.bottom + scrollY + 20);
    const compact = [garden.left, garden.right].some(kind => {
      if (!kind) return false;
      if (kind === 'pots') return space < 300;
      if (kind === 'meadow') return space < Math.min(margin, 545) * 1.52;
      if (kind === 'cherry') return space < Math.min(margin, 800);
      return space < Math.min(margin * 1.11, 580);
    });
    add('portrait', garden.portrait, 0, garden.climber, compact);
    if (garden.left && garden.right) {
      add('left', garden.left, 271);
      add('right', garden.right, 1547);
    } else if (nearFooter) add('footer', garden.footer, 4243);
  }

  const approach = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearFooter = true;
    approach.disconnect();
    const garden = chooseGarden(seed, article.getBoundingClientRect().left >= 175);
    if (garden.footer) add('footer', garden.footer, 4243);
  }, { rootMargin: '230px' });
  approach.observe(footer);

  const resize = new ResizeObserver(layout);
  resize.observe(document.body);
  resize.observe(portrait);
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', wake);
}

const garden = new URLSearchParams(location.search).get('garden');
const seed = garden && /^\d{1,10}$/.test(garden)
  ? Number(garden) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0];
growGarden(seed);
