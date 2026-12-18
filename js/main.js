/* ============================================================
   Caneca ElevatioVendas — page choreography
   One curve (expo-out), one heading reveal (words), one big
   moment (the turn). Motion arms itself under html.m-live;
   reduced motion and no script rest in their finished state.
   ============================================================ */

import { createMugScene } from './mug.js';

const doc = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let mug = null;

/* ------------------------------------------------------------
   Scene + boot
   ------------------------------------------------------------ */

function showFallback() {
  const fb = $('#stage-fallback');
  const canvas = $('#mug-canvas');
  if (fb) fb.hidden = false;
  if (canvas) canvas.style.display = 'none';
}

async function boot() {
  try {
    await runBoot();
  } catch (err) {
    console.error(err);
    const loader = $('#loader');
    if (loader) loader.remove();
    document.body.classList.remove('is-loading');
    showFallback();
  }
}

async function runBoot() {
  try {
    mug = createMugScene($('#mug-canvas'), { reduced });
    if (!mug) showFallback();
  } catch (err) {
    console.error(err);
    mug = null;
    showFallback();
  }

  if (!reduced) doc.classList.add('m-live');

  // split type before the first paint of armed states
  if (!reduced) {
    $$('[data-reveal="heading"]').forEach((el) => splitWords(el, 'hw'));
    const man = $('[data-scroll-words]');
    if (man) splitWords(man, 'mw');
  }

  const loader = $('#loader');
  const num = $('#loader-num');

  const assets = Promise.all([
    mug ? mug.ready : Promise.resolve(),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);

  if (reduced) {
    await assets;
    if (loader) loader.remove();
    document.body.classList.remove('is-loading');
    start(false);
    return;
  }

  // count up while the scene warms
  const count = { v: 0 };
  gsap.to(count, {
    v: 100,
    duration: 0.9,
    ease: 'power2.inOut',
    onUpdate: () => {
      if (num) num.textContent = String(Math.round(count.v));
    },
  });

  await assets;
  await new Promise((r) => setTimeout(r, 950));

  const out = gsap.timeline({
    onComplete: () => {
      if (loader) loader.remove();
      document.body.classList.remove('is-loading');
      start(true);
    },
  });
  out.to('.loader__count, .loader__mark', { autoAlpha: 0, y: -14, duration: 0.4, ease: 'power2.in' })
    .to(loader, { yPercent: -100, duration: 0.85, ease: 'expo.inOut' }, 0.18);
}

function splitWords(el, cls) {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words
    .map((w, i) => `<span class="${cls}" style="--i:${i}">${w}</span>`)
    .join(' ');
}

/* ------------------------------------------------------------
   Choreography tables — desktop and portrait
   ------------------------------------------------------------ */

const TABLE = {
  desktop: {
    hero: { x: 0, y: 0, scale: 1, rot: -0.32, camZ: 4.3, lookY: 0.45 },
    side: { x: 1.4, y: 0, scale: 0.8, rot: -0.7, camZ: 4.5, lookY: 0.45 },
    turn: { x: 0, y: 0, scale: 1.05, rot: 0, camZ: 3.2, lookY: 0.5 },
    finish: { x: 1.15, y: 0, scale: 0.86, rot: 0, camZ: 4.4, lookY: 0.45 },
  },
  mobile: {
    hero: { x: 0, y: 0, scale: 0.95, rot: -0.32, camZ: 4.1, lookY: 0.55 },
    side: { x: 0.8, y: 0, scale: 0.8, rot: -0.7, camZ: 4.6, lookY: 0.45 },
    turn: { x: 0, y: 0, scale: 1, rot: 0, camZ: 3.9, lookY: 0.15 },
    finish: { x: 0, y: 0, scale: 0.85, rot: 0, camZ: 4.5, lookY: 0.15 },
  },
};

const isMobile = () => window.innerWidth <= 760;
const table = () => (isMobile() ? TABLE.mobile : TABLE.desktop);

const MIX_KEYS = ['x', 'y', 'scale', 'camZ', 'lookY'];

function mix(a, b, t) {
  const A = table()[a];
  const B = table()[b];
  const out = {};
  for (const k of MIX_KEYS) out[k] = A[k] + (B[k] - A[k]) * t;
  return out;
}

function writeState(state) {
  if (!mug) return;
  Object.assign(mug.target, state);
}

function writeRot(rot) {
  if (!mug) return;
  mug.target.rot = rot;
}

function snap(name) {
  const s = table()[name];
  writeState(s);
  writeRot(s.rot);
}

/* ------------------------------------------------------------
   Scroll choreography
   ------------------------------------------------------------ */

function setupScroll() {
  const stage = $('#stage');

  if (reduced) {
    // straight to the result: discrete states, no scrubbing
    const toggle = (trigger, name, back, start = 'top 60%') =>
      ScrollTrigger.create({
        trigger,
        start,
        onEnter: () => snap(name),
        onLeaveBack: () => snap(back),
      });
    toggle('.manifesto', 'side', 'hero', 'top 75%');
    toggle('.turn', 'turn', 'side');
    toggle('.finish', 'finish', 'turn');
    ScrollTrigger.create({
      trigger: '.marquee',
      start: 'top 70%',
      onEnter: () => {
        if (stage) stage.style.opacity = '0';
        if (mug) mug.target.active = false;
      },
      onLeaveBack: () => {
        if (stage) stage.style.opacity = '1';
        if (mug) mug.target.active = true;
      },
    });
    return;
  }

  // hero → the caneca steps aside for the manifesto
  ScrollTrigger.create({
    trigger: '.manifesto',
    start: 'top 95%',
    end: 'top 30%',
    scrub: 0.7,
    onUpdate: (self) => {
      writeState(mix('hero', 'side', self.progress));
      writeRot(table().hero.rot + (table().side.rot - table().hero.rot) * self.progress);
    },
  });

  // the caneca returns to centre as the turn pins
  ScrollTrigger.create({
    trigger: '.turn',
    start: 'top 90%',
    end: 'top top',
    scrub: 0.7,
    onUpdate: (self) => writeState(mix('side', 'turn', self.progress)),
  });

  // THE moment: two full turns while the words cross the screen
  const beats = $$('.beat');
  const meter = $('#turn-meter-bar');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.turn',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55,
      onUpdate: (self) => {
        const side = table().side;
        writeRot(side.rot + (Math.PI * 4 - side.rot) * self.progress);
        if (meter) meter.style.transform = `scaleX(${self.progress})`;
      },
    },
  });

  if (beats[0]) {
    tl.fromTo(beats[0], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, 0.02);
    tl.to(beats[0], { autoAlpha: 0, y: -10, duration: 0.05 }, 0.27);
  }
  if (beats[1]) {
    tl.fromTo(beats[1], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, 0.36);
    tl.to(beats[1], { autoAlpha: 0, y: -10, duration: 0.05 }, 0.61);
  }
  if (beats[2]) {
    tl.fromTo(beats[2], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, 0.7);
    tl.to(beats[2], { autoAlpha: 0, y: -10, duration: 0.05 }, 0.94);
  }
  tl.to({}, { duration: 0.01 }, 0.99);

  // the turn hands over to the finish picker
  ScrollTrigger.create({
    trigger: '.finish',
    start: 'top 95%',
    end: 'top 40%',
    scrub: 0.7,
    onUpdate: (self) => writeState(mix('turn', 'finish', self.progress)),
  });

  // the stage lets the page take over
  ScrollTrigger.create({
    trigger: '.marquee',
    start: 'top bottom',
    end: 'top 45%',
    scrub: true,
    onUpdate: (self) => {
      if (stage) stage.style.opacity = String(1 - self.progress);
      if (mug) mug.target.active = self.progress < 0.99;
    },
  });

  // hero scroll hint leaves early
  gsap.to('#hero-scroll', {
    autoAlpha: 0,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '28% top', scrub: true },
  });

  // manifesto words light up in reading order
  const manWords = $$('.manifesto__text .mw');
  if (manWords.length) {
    gsap.to(manWords, {
      color: '#eaf1ff',
      ease: 'none',
      stagger: 0.06,
      scrollTrigger: {
        trigger: '.manifesto',
        start: 'top 72%',
        end: 'center 42%',
        scrub: true,
      },
    });
  }
}

/* ------------------------------------------------------------
   Reveals — one heading arrival (words), quiet rises elsewhere
   ------------------------------------------------------------ */

function setupReveals() {
  if (reduced) return;

  $$('[data-reveal="stagger"]').forEach((list) => {
    [...list.children].forEach((child, i) => child.style.setProperty('--i', i));
  });

  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      }
    },
    { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
  );

  $$('[data-reveal]').forEach((el) => io.observe(el));
}

/* ------------------------------------------------------------
   Hero entrance — picture settles, words rise, ~900ms
   ------------------------------------------------------------ */

function playEntrance() {
  if (reduced) return;

  if (mug) mug.reveal();

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.site-head', { autoAlpha: 0, duration: 0.7, clearProps: 'opacity,visibility' }, 0)
    .from('.hero__title', { autoAlpha: 0, y: 28, duration: 0.95 }, 0.05)
    .from('.hero__sub', { autoAlpha: 0, y: 18, duration: 0.8 }, 0.15)
    .from('.hero__lead', { autoAlpha: 0, y: 20, duration: 0.85 }, 0.22)
    .from('.hero__action', { autoAlpha: 0, y: 16, duration: 0.8 }, 0.32)
    .from('.hero__card', { autoAlpha: 0, y: 16, duration: 0.8 }, 0.4)
    .from('.hero__scroll', { autoAlpha: 0, duration: 0.7 }, 0.55);
}

/* ------------------------------------------------------------
   Header — hides going down, returns going up
   ------------------------------------------------------------ */

function setupHeader() {
  const head = $('#site-head');
  if (!head) return;
  let last = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    if (y > 140 && y > last + 4) head.classList.add('is-hidden');
    else if (y < last - 4 || y <= 140) head.classList.remove('is-hidden');
    last = y;
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
}

/* ------------------------------------------------------------
   Cursor — a dot, a ring, and the word "girar" over the caneca
   ------------------------------------------------------------ */

function setupCursor() {
  if (reduced || !finePointer) return;
  const el = $('#cursor');
  if (!el) return;
  const dot = $('.cursor__dot', el);
  const ring = $('.cursor__ring', el);
  const label = $('#cursor-label');
  const canvas = $('#mug-canvas');

  let mx = -100;
  let my = -100;
  let rx = -100;
  let ry = -100;
  let rs = 1; // ring scale, lerped — the ring only ever transforms
  let rsT = 1;
  let seen = false;

  const scaleTarget = () =>
    el.classList.contains('is-down') ? 1.7 : el.classList.contains('is-canvas') ? 2.15 : el.classList.contains('is-link') ? 1.35 : 1;

  window.addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!seen) {
        seen = true;
        rx = mx;
        ry = my;
        el.style.opacity = '1';
      }
      const overCanvas = e.target === canvas;
      const link = e.target.closest('a, button');
      el.classList.toggle('is-canvas', !!overCanvas && !link);
      el.classList.toggle('is-link', !!link);
      rsT = scaleTarget();
      if (overCanvas && label) label.textContent = 'girar';
    },
    { passive: true }
  );

  window.addEventListener('pointerdown', () => {
    el.classList.add('is-down');
    rsT = scaleTarget();
  });
  window.addEventListener('pointerup', () => {
    el.classList.remove('is-down');
    rsT = scaleTarget();
  });
  document.addEventListener('mouseleave', () => {
    el.style.opacity = '0';
    seen = false;
  });

  el.style.opacity = '0';
  el.style.transition = 'opacity 200ms ease';

  gsap.ticker.add(() => {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    rs += (rsT - rs) * 0.18;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px) scale(${rs.toFixed(3)})`;
    if (label) label.style.transform = `translate(${rx}px, ${ry}px)`;
  });
}

/* ------------------------------------------------------------
   Finish picker — the label previews the actual difference
   ------------------------------------------------------------ */

const FINISH_NOTES = {
  azul: 'Azul Elevatio — a cor da marca, com o logo em branco.',
  branco: 'Branco — cerâmica clara, logo em azul.',
  grafite: 'Grafite — tom escuro, logo em branco.',
};

function setupFinish() {
  const buttons = $$('.finish__option');
  const note = $('#finish-note');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.finish;
      buttons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (note) {
        if (reduced) {
          note.textContent = FINISH_NOTES[id];
        } else {
          gsap.to(note, {
            autoAlpha: 0,
            y: -6,
            duration: 0.16,
            ease: 'power2.out',
            onComplete: () => {
              note.textContent = FINISH_NOTES[id];
              gsap.fromTo(note, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'expo.out' });
            },
          });
        }
      }
      if (mug) mug.setFinish(id);
    });
  });
}

/* ------------------------------------------------------------
   Anchors — native smooth scroll from the script only (no
   scroll-behavior on the root: the checkers' programmatic
   scrolls stay instant, and no library takes the wheel)
   ------------------------------------------------------------ */

function setupAnchors() {
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') {
        e.preventDefault();
        return;
      }
      if (a.classList.contains('skip-link')) return; // keep the native jump and its focus move
      const el = document.querySelector(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
}

/* ------------------------------------------------------------
   Start (after the loader) — the page keeps the wheel
   ------------------------------------------------------------ */

function start(animated) {
  setupAnchors();
  setupScroll();
  setupReveals();
  setupHeader();
  setupCursor();
  setupFinish();
  ScrollTrigger.refresh();
  if (animated) playEntrance();
}

boot();
