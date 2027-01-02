import { beds, type Bed, type Region } from './layout';
import { chooseGarden, type Planting } from './planting';
import { phase } from './plants';
import { loadArt } from './sheets';
import { visitors } from './visitors';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const beeLetters = 'https://www.robinlinacre.com/bee_letters/';

function layer({ x, y, width, height, draw, delay = 0 }: Bed) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  Object.assign(canvas.style, {
    left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px',
  });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(ratio, ratio);
  // A short push in the direction of travel, followed by a damped return.
  // Touch scrolling never starts a sway. The clock sleeps again at rest.
  let brushX = 0, direction = 0, until = 0;
  let strength = 0, speed = 0;
  let finished = false;
  return {
    canvas,
    brush(px: number, py: number, dx: number) {
      if (px < x || px > x + width || py < y || py > y + height) return;
      brushX = px - x;
      direction = Math.sign(dx) || direction || (brushX < width / 2 ? 1 : -1);
      until = performance.now() + 130;
    },
    render(age: number, now: number, dt: number) {
      const target = !reduced.matches && now < until ? direction : 0;
      if (age <= delay || (finished && !target && !strength)) return false;
      const seconds = Math.min(0.05, dt / 1000);
      speed += (155 * (target - strength) - 12 * speed) * seconds;
      strength += speed * seconds;
      if (reduced.matches || (!target && Math.abs(strength) + Math.abs(speed) * 0.1 < 0.012)) {
        strength = speed = 0;
      }
      finished = age >= 1;
      ctx.clearRect(0, 0, width + 1, height + 1);
      ctx.imageSmoothingQuality = finished && !strength ? 'high' : 'medium';
      draw(ctx, phase(age, delay, 1), strength ? { x: brushX, strength } : undefined);
      return !!strength;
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
  const layers = plots.map(b => layer({ ...b, x: b.x - x, y: b.y - y }));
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
    render(age: number, now = 0, dt = 0) {
      let moving = false;
      for (const layer of layers) if (layer.render(age, now, dt)) moving = true;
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
      // Plants finish at 1. Only visible visitors need the clock after that.
      const next = reduced.matches ? Math.max(age, 1.65) : age + dt / (region === 'footer' ? 12000 : 20000);
      clocks.set(region, next);
      const moving = garden.render(next, now, dt);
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

  async function add(region: Region, kind: Planting, offset: number) {
    const revision = version;
    try {
      const art = await loadArt(kind);
      if (revision !== version) return;
      const plots = beds(document, kind, art, seed + offset, region);
      if (!plots.length) return;
      const garden = plant(region, kind, plots, seed + offset, wake);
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
    const wide = article.getBoundingClientRect().left >= 175;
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
    add('portrait', garden.portrait, 0);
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
