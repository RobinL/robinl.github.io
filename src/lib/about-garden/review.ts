import { artwork } from './art';
import { designs } from './designs';
import { illustrate, plantPage } from './layout';
import { phase } from './plants';

const gallery = document.querySelector<HTMLElement>('#gallery')!;
const viewer = document.querySelector<HTMLElement>('#viewer')!;
const stage = viewer.querySelector('.stage')!;
const frame = viewer.querySelector('iframe')!;
const slider = viewer.querySelector('input')!;
const previous = viewer.querySelector<HTMLAnchorElement>('#prev')!;
const next = viewer.querySelector<HTMLAnchorElement>('#next')!;
const play = viewer.querySelector<HTMLButtonElement>('#play')!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const title = document.title;
const rest = 1200;
const duration = rest + 20000;
let elapsed = 0;
let playing = false;
let compareInBloom = false;
let lastTick = 0;
let animation = 0;
let current = -1;
let seed: number;
let garden: ReturnType<typeof plantPage> | undefined;
let request = 0;

gallery.querySelectorAll('canvas').forEach(async (canvas, i) => {
  const { id, seed } = designs[i];
  illustrate(canvas, id, await artwork(id), seed);
});

function paint() {
  slider.value = String(Math.round(1000 * elapsed / duration));
  garden?.render(phase(elapsed, rest, duration));
}

function tick(now: number) {
  // Don't advance while this tab is hidden. The flowers only need 30 fps.
  if (now - lastTick >= 32) {
    elapsed = Math.min(duration, elapsed + Math.min(now - lastTick, 120));
    lastTick = now;
    paint();
  }
  if (elapsed === duration) setPlaying(false);
  else animation = requestAnimationFrame(tick);
}

function setPlaying(active: boolean) {
  cancelAnimationFrame(animation);
  playing = active;
  play.title = playing ? 'Pause' : 'Play';
  play.setAttribute('aria-label', play.title);
  play.querySelector('path')!.setAttribute('d', playing ? 'M8 5v14M16 5v14' : 'M6 4v16l13-8z');
  if (playing && garden) {
    lastTick = performance.now();
    animation = requestAnimationFrame(tick);
  }
}

function seek(time: number, start = false) {
  elapsed = time;
  // Only an explicit jump to full bloom carries over to the next design.
  compareInBloom = time === duration;
  paint();
  setPlaying(start);
}

async function plant() {
  const doc = frame.contentDocument;
  if (current < 0 || !doc?.querySelector('.headshot')) return;
  const job = ++request;
  const design = designs[current];
  try {
    const art = await artwork(design.id);
    if (job !== request) return;
    garden?.remove();
    garden = plantPage(doc, design, art, seed);
    paint();
    setPlaying(playing);
  } catch (error) {
    console.error(error);
    viewer.querySelector<HTMLElement>('[role=alert]')!.hidden = false;
  }
}

function keyboard(event: KeyboardEvent) {
  if (current < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Escape') location.hash = '';
  if (event.target === slider) return;
  if (event.key === 'ArrowRight') next.click();
  if (event.key === 'ArrowLeft') previous.click();
}

const resize = new ResizeObserver(plant);
frame.addEventListener('load', () => {
  const doc = frame.contentDocument;
  if (!doc?.querySelector('.headshot')) return;
  // Keep section anchors inside the preview. Regular links leave the viewer.
  doc.querySelectorAll<HTMLAnchorElement>('a:not([href^="#"]):not([target])')
    .forEach(link => link.target = '_top');
  doc.addEventListener('keydown', keyboard);
  resize.observe(doc.body);
  resize.observe(frame);
  doc.fonts.ready.then(plant);
});

function navigate() {
  const last = current;
  current = designs.findIndex(d => d.id === location.hash.slice(1));
  ++request;
  garden?.remove();
  garden = undefined;
  gallery.hidden = current >= 0;
  viewer.hidden = current < 0;
  if (current < 0) {
    setPlaying(false);
    resize.disconnect();
    if (last >= 0) frame.contentWindow!.location.replace('about:blank');
    document.title = title;
    if (last >= 0) gallery.querySelectorAll<HTMLAnchorElement>('.design')[last].focus();
    return;
  }

  const design = designs[current];
  seed = design.seed;
  document.title = design.name + ' | ' + title;
  viewer.querySelector('strong')!.textContent = '0' + (current + 1) + '  ·  ' + design.name;
  previous.href = '#' + designs.at(current - 1)!.id;
  next.href = '#' + designs[(current + 1) % designs.length].id;
  viewer.querySelector<HTMLElement>('[role=alert]')!.hidden = true;
  const still = motion.matches || (last >= 0 && compareInBloom);
  seek(still ? duration : 0, !still);
  // The gallery hash owns browser history. Back should never reveal an empty frame.
  if (last < 0) frame.contentWindow!.location.replace(new URL('/about/?garden=off', location.href).href);
  else {
    frame.contentWindow?.scrollTo(0, 0);
    plant();
  }
}

slider.oninput = () => seek(duration * Number(slider.value) / 1000);
play.onclick = () => seek(elapsed === duration ? 0 : elapsed, !playing);
document.querySelector<HTMLButtonElement>('#replay')!.onclick = () => seek(0, true);
document.querySelector<HTMLButtonElement>('#bloom')!.onclick = () => seek(duration);
document.querySelector<HTMLButtonElement>('#shuffle')!.onclick = () => {
  seed = Math.floor(Math.random() * 2 ** 32);
  plant();
};
viewer.querySelectorAll<HTMLButtonElement>('.devices button').forEach(button => {
  button.onclick = () => {
    stage.classList.toggle('phone', button.id === 'phone');
    for (const item of viewer.querySelectorAll('.devices button')) {
      item.setAttribute('aria-pressed', String(button === item));
    }
  };
});
motion.addEventListener('change', () => seek(motion.matches ? duration : 0, !motion.matches));
window.addEventListener('hashchange', navigate);
window.addEventListener('keydown', keyboard);
navigate();
