// Captures the App Store's raw screens, frame by frame so software GL doesn't matter: each moment is staged
// with the game's own hooks, on a phone or iPad sized page with the real safe areas. tools/store-frame.mjs
// then sets them in a device with a headline. Needs the dev server.
//   node tools/store-shots.mjs <out dir> <phone|phone-6.3|ipad> [dpr] [moment names...]
// The iPhone Duo's are the real app on its simulator instead, staged the same way through the app's
// Debug-only driver (tools/sim-drive.mjs): a Debug build installed and running, the Duo open and standing
// like a laptop (portrait), and its udid in DUO:
//   DUO=<udid> node tools/store-shots.mjs <out dir> duo - [moment names...]
// Its kinds pictures are the phone's (they're drawn alone, not captured).
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { drive } from './drive.mjs';
import { simDrive } from './sim-drive.mjs';

const DEVICES = {
  // iPhone Pro Max and iPad Pro 13, the sizes the store's largest slots want.
  phone: { width: 440, height: 956, dpr: 3, safe: [62, 34] },
  ipad: { width: 1032, height: 1376, dpr: 2, safe: [32, 20] },
  // The iPhone 17 Pro, the size of the live 6.3" set (1206 x 2622), for screens that go up full-bleed as they
  // are, with no device or headline (the Snow Festival's custom page: tools/make-art.mjs snow-page).
  'phone-6.3': { width: 402, height: 874, dpr: 3, safe: [62, 34] },
  // The inner screen of an open iPhone Duo, display 3 to simctl.
  duo: { sim: true, display: 3 },
};

// The six kinds for the lineup, each drawn alone on a clear background as kinds-<breed>.png: breed, coat,
// face, and how its ears sit (the puppy's droop, so it fits beside a friend; the bunny's stand up). Each
// stands with its feet at KIND_FEET of the page's width across and down, its body KIND_BODY of the width
// wide; tools/store-frame.mjs places them by the same two numbers, so change them there too.
const KINDS = [
  ['kitling', 'peach', 'happy', 0], ['puppling', 'honey', 'smile', 1.1], ['bunling', 'lilac', 'smile', -0.4],
  ['foxling', 'tangerine', 'happy', 0], ['cubling', 'milktea', 'happy', 0], ['drakling', 'mint', 'smile', 0],
];
const KIND_BODY = 0.45;
const KIND_FEET = [0.5, 1.2];

const HOLD = `(() => {
  window.__hold = true;
  let n = 20261031;
  Math.random = () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
  // Time passes without drawing, because drawing is the slow part.
  window.__run = (sec, each) => {
    const g = __game;
    const dt = 1 / 30;
    let i = 0;
    for (let t = 0; t < sec; t += dt) {
      each?.(i++);
      g.time += dt;
      g.g.time = g.time;
      g.scene.update(dt);
      if (i % 6 === 0) T.draw();
    }
    T.draw();
  };
  // Where the pet's feet are on screen, after the scene's own camera.
  window.__feet = () => {
    const a = __game.pet.anchors;
    return [a.center[0], a.center[1] + 88 * a.unit];
  };
  // The camera moves in, as it does for a cuddle, so the pet reads at the size of a search result: the
  // stage scales up z times about a point on screen (x, y in CSS pixels), which can also move towards
  // (toX, toY) as far as the stage still fills the screen, and is drawn sharp at that size. The HUD over
  // it stays as it is.
  window.__zoom = (z, x, y, toX = x, toY = y) => {
    const v = __game.view;
    const c = document.getElementById('stage');
    const tx = Math.min(0, Math.max(v.w * (1 - z), toX - z * x));
    const ty = Math.min(0, Math.max(v.h * (1 - z), toY - z * y));
    // In the app, at the density it draws at (game.js), which keeps the canvas within what iOS allows.
    const dpr = window.webkit?.messageHandlers?.pockling ? v.dpr : devicePixelRatio;
    __game.g.resize(v.w, v.h, dpr * z);
    c.style.transformOrigin = '0 0';
    c.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + z + ')';
    T.draw();
  };
  // On an iPhone Duo standing like a laptop, the camera stays where it is: the pet is shown standing whole on
  // the floor below the crease, as the game keeps it (web/src/fold.js). Zooming in would take it across the
  // crease, or its face down under the dock and off the frame. Anywhere else, it's __zoom.
  window.__zoomFit = (z, x, y, toX = x, toY = y) => {
    const c = __game.view.crease;
    if (c && !c.vertical) return;
    __zoom(z, x, y, toX, toY);
  };
})()`;

// A second canvas that keeps its alpha (the game's own is opaque), with its own renderer and textures,
// for drawing a pet alone on nothing.
const ALONE = `(async () => {
  const [{ Renderer, Assets }, { Pet }, { defineFx }, { defineOutfits }] = await Promise.all(
    ['gl', 'pet', 'bake/fx', 'bake/outfits'].map((m) => import('./src/' + m + '.js')));
  document.getElementById('stage').style.display = 'none';
  document.getElementById('ui').hidden = true;
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
  const c = document.createElement('canvas');
  const getContext = c.getContext.bind(c);
  c.getContext = (type, options) => getContext(type, { ...options, alpha: true });
  c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block';
  document.body.append(c);
  const g = new Renderer(c);
  const assets = new Assets(g);
  defineFx(assets);
  defineOutfits(assets);
  const W = innerWidth;
  g.resize(W, innerHeight, devicePixelRatio);
  window.__alone = (breed, coat, face, ears) => {
    const pet = new Pet(assets, { breed, coat, seed: 11, stage: 'grown', outfit: {} }, { prefix: breed, bakeScale: 4 });
    pet.setFace(face);
    pet.ears(ears);
    pet.settle();
    pet.blinkIn = 1e9;
    pet.lookIn = 1e9;
    pet.lookFree = [0, 0];
    const s = (W * ${KIND_BODY}) / (200 * pet.stage.scale);
    const st = s * pet.stage.scale;
    const x = W * ${KIND_FEET[0]};
    const y = W * ${KIND_FEET[1]};
    // Twice: the first draw bakes the textures, and a texture baked halfway through a frame can come out
    // on the wrong part.
    for (let i = 0; i < 2; i++) {
      g.begin();
      g.gl.clearColor(0, 0, 0, 0);
      g.gl.clear(g.gl.COLOR_BUFFER_BIT);
      g.sprite(assets.get('fx.shadow'), x, y + 4 * st, { w: 236 * st, h: 50 * st, alpha: 0.6 });
      pet.draw(g, x, y, s, [1, 1, 1]);
      g.end();
    }
  };
})()`;

const open = async (d, query) => {
  await d.open(`web/?${query}`, 2500);
  await d.js(HOLD);
  await d.sleep(150);
};

/** The camera in z times, about the pet's feet unless at (page code) works out another point. */
/** The camera in z times, about the pet's feet unless at (page code) works out another point. */
const zoom = (d, z, at = '__feet()') => d.js(`__zoomFit(${z}, ...${at})`);

/** A moment with the pet (breed and coat, as a query) pressing its nose to the glass. */
const pressGlass = (pet) => async (d) => {
  await open(d, `demo=home&${pet}&hour=11&days=12&tummy=80&love=90&fun=80&energy=90&clean=95`);
  await d.js(`(() => {
    T.scene.idleIn = 1e9;
    __game.actor.play(T.scene.pressGlass());
    __run(1.05);
  })()`);
};

// A stand-in for the app's bridge (ios/Pockling/GameHost.swift; tools/smoke.mjs has a fuller one), so a moment can show
// the app's own screen: web/src/platform.js sees it, and the game takes what it sends for the app. A moment that
// needs it says so in its `init`.
const APP = 'window.webkit = { messageHandlers: { pockling: { postMessage() {} } } };';

// The pictures stay up long after a live event ends, so none is on in them, whatever the games service lists today. A
// moment that wants one asks for it (?festival=on, below).
const NO_EVENT = `window.NINEIO_LIVE = { app: 'pockling', events: [] };`;
// The app's page can't be told anything before it loads. What it finds there is the last list it was given
// (web/src/nineio-live.js): an empty one, from just now, so it doesn't ask for another.
const NO_EVENT_IN_APP = `for (const dev of ['', '.dev']) localStorage.setItem('9io.live.pockling' + dev, JSON.stringify({ at: Date.now(), events: [] }));`;

// Tucked in at 4:23, the pet says it wakes at about 7:30. By the game's own clock: ?hour= only sets the light.
const BEDTIME = `__game.fakeNow = new Date().setHours(4, 23, 0, 0);`;

/** The Snow Festival at home (1.4.1, festival.js): snow past the window and today's snowflake waiting there. */
const snowHome = (pet, hour = 10) => async (d) => {
  await open(d, `demo=home&${pet}&hour=${hour}&days=12&tummy=85&love=90&fun=80&energy=90&clean=95&festival=on`);
  await d.js(`(() => { T.scene.idleIn = 1e9; __game.ui.festivalChanged(); T.scene.festivalUpdate(); __game.actor.relax('happy'); __run(2.2); })()`);
};

// The Snow Festival's custom product page (tools/make-art.mjs snow-page) has the same pet in all three shots: the
// Make Your Own Pet event's Cubling, made over in Ocean with a bunny's ears, a dragon's tail and little wings.
const SNOW_PET = 'breed=cubling&coat=milktea&look=palette:ocean,ears:bunling,tail:drakling,wings:1,iris:violet';

const MOMENTS = {
  /** Stroking the head: purring, hearts all over. */
  async love(d) {
    await open(d, 'demo=home&breed=cubling&coat=cocoa&hour=15&days=12&tummy=85&love=90&fun=80&energy=90&clean=95&head=bow');
    await d.js(`(() => {
      const g = __game, s = T.scene;
      s.idleIn = 1e9;
      g.actor.relax('smile');
      g.pet.settle();
      T.draw();
      const a = g.pet.anchors.top, u = g.view.u;
      const x = a[0], y = a[1] + 36 * u;
      T.down(x, y);
      __run(4.2, (i) => T.move(x + Math.sin(i * 0.2) * 58 * u, y + Math.cos(i * 0.2) * 14 * u));
    })()`);
    await zoom(d, 1.4);
  },

  /** Nose on the glass, fogging it up. */
  glass: pressGlass('breed=kitling&coat=peach'),
  // The same for the custom product pages that lead with another pet (docs/ASO.md).
  'glass-bunny': pressGlass('breed=bunling&coat=lilac'),
  'glass-dragon': pressGlass('breed=drakling&coat=mint'),

  /** Its favourite snack, by hand, with the tray open. */
  async feed(d) {
    await open(d, 'demo=home&breed=bunling&coat=lilac&hour=12&days=12&tummy=45&love=85&fun=80&energy=90&clean=95&berries=860');
    await d.js(`T.scene.idleIn = 1e9; T.click('[data-action="feed"]')`);
    await d.sleep(600);
    const taste = await d.js(`(async () => { const c = await import('./src/catalog.js'); return c.TASTES.bunling; })()`);
    const love = Array.isArray(taste.love) ? taste.love[0] : taste.love;
    await d.js(`__game.state.foodsTried = ['${love}', 'apple', 'carrot', 'cookie']; T.scene.giveFood('${love}'); __run(1.05)`);
    // Not so far that the bunny's ears run off the screen.
    await zoom(d, 1.2);
  },

  /** A ball of bubbles, the real way: soap on a dirty fox. */
  async bath(d) {
    await open(d, 'demo=bath&breed=foxling&coat=ember&hour=15&days=12&clean=30');
    await d.js(`(() => {
      const g = __game;
      T.draw();
      const c = g.pet.anchors.center, u = g.view.u;
      T.down(c[0], c[1]);
      __run(8, (i) => {
        if (T.scene.step > 0 && T.scene.foam.length) return;
        T.move(c[0] + Math.sin(i * 0.53) * 104 * u, c[1] - 34 * u + Math.cos(i * 0.21) * 86 * u);
      });
      T.up(c[0], c[1]);
      __run(0.25);
    })()`);
    await zoom(d, 1.3);
  },

  /** Clean, fluffy, under a rainbow. */
  async rainbow(d) {
    await open(d, 'demo=bath&breed=foxling&coat=ember&hour=15&days=12&clean=30');
    await d.js(`(() => {
      const s = T.scene;
      __game.pet.dirt = 0;
      s.foam.length = 0;
      s.step = 2;
      s.finish();
      __run(2.6);
    })()`);
  },

  /** Out for a walk at sunset, meeting a friend. */
  async walk(d) {
    await open(d, 'demo=walk&breed=kitling&coat=peach&hour=7&days=12&energy=90&neck=scarf');
    await d.js(`(() => {
      const s = T.scene, g = __game, v = g.view, u = v.u;
      g.fakeHour = 18.3;
      g.actor.x = v.w * 0.29;
      s.dist = 300 * u;
      s.friendTimer = 1e9;
      __run(0.1);
      document.querySelector('.hint').textContent = '';
      const at = (k) => s.scroll + v.w * k;
      s.objects = s.objects.filter((o) => o.kind === 'flower');
      s.objects.push({ kind: 'berry', x: at(0.5), y: 44 * u, bob: 1 }, { kind: 'berry', x: at(0.64), y: 62 * u, bob: 2 }, { kind: 'berry', x: at(0.14), y: 58 * u, bob: 3 });
      s.objects.push({ kind: 'fly', x: at(0.8), y: -310 * u, t: 2, hx: at(0.8) }, { kind: 'fly', x: at(0.13), y: -350 * u, t: 5, hx: at(0.13) });
      s.friendTimer = 0;
      __run(0.1);
      const f = s.friend;
      f.x = s.scroll + g.actor.x + 192 * u;
      for (let i = 0; i < 40 && !f.met; i++) __run(0.1);
      __run(1.7);
      // In until the two of them fill the screen from side to side, which on a phone they already do.
      const a = g.pet.anchors, b = s.friendPet.anchors;
      const left = a.center[0] - 125 * a.unit, right = b.center[0] + 125 * b.unit;
      const z = Math.min(1.4, (0.92 * v.w) / (right - left));
      if (z > 1.02) __zoomFit(z, (left + right) / 2, __feet()[1]);
    })()`);
  },

  /** Hide and Seek: paws over your eyes while it counts. */
  async hide(d) {
    await open(d, 'demo=hide&breed=kitling&coat=lilac&hour=16&days=12');
    await d.js(`(() => {
      const s = T.scene;
      for (let i = 0; i < 80 && s.phase !== 'counting'; i++) __run(0.1);
      __run(0.7);
    })()`);
  },

  /** Saying it back, lips moving. */
  async talk(d) {
    await open(d, 'demo=home&breed=drakling&coat=mint&hour=10&days=12&tummy=80&love=90&fun=80&energy=90&clean=95');
    await d.js(`(() => {
      const t = __talk, s = T.scene, g = __game;
      s.idleIn = 1e9;
      t.init();
      t.on = true;
      s.talk = true;
      g.actor.stop();
      t.button(true);
      t.setState('hearing');
      t.level = 0.7;
      __run(1.4);
      t.setState('speaking');
      __run(0.42, () => { t.level = 0.82; });
    })()`);
    // Its wings stay on the screen.
    await zoom(d, 1.3);
  },

  /** Tucked in under the star projector. */
  async sleep(d) {
    await open(d, 'demo=home&breed=puppling&coat=honey&hour=21&days=12&tummy=80&love=90&fun=80&energy=25&clean=95');
    await d.js(`${BEDTIME} T.scene.idleIn = 1e9; T.scene.sleep(); __run(7)`);
    await d.sleep(900);
    // The bed is off to one side: the pet comes in towards the middle.
    await zoom(d, 1.6, `(() => { const c = __game.pet.anchors.center; return [c[0], c[1], __game.view.w / 2, c[1]]; })()`);
  },

  /** Dressed up, with the closet open and the pet above it. */
  async dress(d) {
    await open(d, 'demo=home&breed=bunling&coat=lilac&hour=16&days=30&berries=2400&tummy=80&love=90&fun=80&energy=90&clean=95&neck=scarf&face=glasses');
    await d.js(`(() => {
      const s = __game.state;
      s.owned.outfits.push('crown', 'scarf', 'glasses');
      s.pet.outfit.head = 'crown';
      T.scene.idleIn = 1e9;
      __run(0.4);
      __game.ui.on_closet(document.body, 'head');
      __game.actor.relax('happy');
      __run(1.8);
    })()`);
    await d.sleep(500);
    // Not so far that the crown goes up under the Dynamic Island.
    await zoom(d, 1.15);
  },

  /** The six kinds, each alone on a clear background; tools/store-frame.mjs stands them together. */
  async kinds(d) {
    await open(d, 'demo=home&breed=kitling&coat=peach&hour=12&days=12');
    await d.js(ALONE);
    await d.transparent();
    const saved = [];
    for (const [breed, coat, face, ears] of KINDS) {
      await d.js(`__alone('${breed}', '${coat}', '${face}', ${ears})`);
      await d.sleep(150);
      saved.push(`kinds-${breed}`);
      await d.shot(saved.at(-1), { draw: false });
    }
    return saved;
  },

  /** The Snow Festival (1.4.1, festival.js): snow past the window, today's snowflake waiting, a winter hat on. */
  'snow-home': snowHome('breed=kitling&coat=peach&head=santa'),

  /** The festival's card part-way: three snowflakes, the beanie earned. */
  async 'snow-card'(d) {
    await open(d, 'demo=home&breed=bunling&coat=lilac&hour=16&days=12&head=beanie&festival=on');
    await d.js(`(() => {
      T.scene.idleIn = 1e9;
      const s = __game.state;
      s.festivals = { 'snow-festival-demo': { flakes: 3, window: [], walk: {}, given: ['beanie'] } };
      if (!s.owned.outfits.includes('beanie')) s.owned.outfits.push('beanie');
      __game.ui.festivalChanged();
      T.scene.festivalUpdate();
      __run(1);
      __game.ui.on_festival(null, 'card');
      __run(0.6);
    })()`);
    await d.sleep(500);
  },

  /** A walk in the snowy park, a snowflake on the path ahead. */
  async 'snow-walk'(d) {
    await open(d, 'demo=walk&breed=foxling&coat=tangerine&hour=11&days=12&neck=scarf&festival=on');
    await d.js(`(() => {
      const s = T.scene;
      s.spawnAhead();
      const f = s.objects.find((o) => o.kind === 'flake');
      if (f) s.scroll = f.x - __game.actor.x - 150 * __game.view.u;
      __run(1.6);
    })()`);
  },

  /** Snow Festival page 1: at dusk, snow past the window and today's snowflake there; the Cozy beanie and Red scarf on. */
  'snow-page-window': snowHome(`${SNOW_PET}&head=beanie&neck=scarf`, 18.5),

  /**
   * Snow Festival page 2: the park turned white, the Winter hat and Red scarf on. A finger held ahead walks the pet
   * (so the hint has gone) until the day's first snowflake on the path is a few steps away, a berry before it; then
   * the finger lets go (and the lead with it), and the pet is still slowing down.
   */
  async 'snow-page-walk'(d) {
    await open(d, `demo=walk&${SNOW_PET}&hour=11&days=12&energy=90&head=santa&neck=scarf&festival=on`);
    await d.js(`(() => {
      const s = T.scene, g = __game, v = g.view, u = v.u;
      const ahead = (o) => o.x - s.scroll - g.actor.x;
      const x = v.w * 0.92, y = v.h * 0.62;
      T.down(x, y);
      for (let i = 0; i < 1800; i++) {
        __run(1 / 30, () => T.move(x, y));
        const f = s.objects.find((o) => o.kind === 'flake' && ahead(o) > 0);
        if (f && ahead(f) < 215 * u) break;
      }
      T.up(x, y);
      __run(0.4);
    })()`);
  },

  /**
   * Snow Festival page 3: dressed for it, at dusk, with all three of the festival's clothes earned: the Winter hat and
   * Red scarf on, and the Closet open at Neck. That tab is short enough to leave the whole pet in view, where Hats
   * lifts its ears up under the top bar.
   */
  async 'snow-page-outfits'(d) {
    await open(d, `demo=home&${SNOW_PET}&hour=18.5&days=12&tummy=80&love=90&fun=80&energy=90&clean=95&head=santa&neck=scarf&festival=on`);
    await d.js(`(() => {
      const s = __game.state;
      s.owned.outfits.push('beanie', 'santa', 'scarf');
      s.festivals = { 'snow-festival-demo': { flakes: 7, window: [], walk: {}, given: ['beanie', 'santa', 'scarf'] } };
      T.scene.idleIn = 1e9;
      __game.ui.festivalChanged();
      T.scene.festivalUpdate();
      __run(0.4);
      __game.ui.on_closet(document.body, 'neck');
      __game.actor.relax('happy');
      __run(1.8);
    })()`);
    await d.sleep(500);
  },

  /**
   * A visit by link (1.5, scenes/visit.js), as the friend sees it in the app: their own Mochi is home when Pip's link
   * opens (GameHost.swift showVisit), and Pip has just arrived, waving hello. The app's bridge stands in, so it's
   * the app's own screen: "Back to Mochi", and no "Get Pockling" button.
   */
  visit: Object.assign(async (d) => {
    await open(d, 'demo=home&breed=bunling&coat=lilac&hour=16&days=12');
    const code = await d.js(`(async () => {
      const { adopt, newGame } = await import('./src/state.js');
      const { visitCode } = await import('./src/visit.js');
      const s = newGame();
      adopt(s, { breed: 'foxling', coat: 'tangerine', name: 'Pip', seed: 11 }, Date.now());
      s.pet.careDays = 8;
      return visitCode(s.pet);
    })()`);
    await d.js(`window.__pockling.emit('open', { to: 'visit', code: '${code}' })`);
    await d.waitFor(`T.scene === __scenes.visit && !document.getElementById('veil').classList.contains('on')`, 8000);
    await d.sleep(500);
    // Mid-wave, its paw up beside its face.
    await d.js(`__run(1)`);
  }, { init: APP }),

  /** Make it yours (1.4): the studio just after hatching, a pet like no other on the stage. */
  async make(d) {
    await d.open('web/', 2500);
    await d.js(HOLD);
    const egg = await d.js(`(() => { const e = T.scene.eggs[0]; return [e.x, e.y]; })()`);
    await d.js(`T.tap(${egg[0]}, ${egg[1]}); __run(2)`);
    const w = await d.js(`T.scene.spot()`);
    for (let i = 0; i < 9; i++) await d.js(`T.scene.phase === 'crack' && T.tap(${w[0]}, ${w[1]}); __run(0.3)`);
    await d.js(`__run(6)`);
    await d.waitFor(`document.getElementById('studioDone')`);
    await d.js(`T.click('[data-tab="ears"]'); T.click('[data-ears="bunling"]'); T.click('[data-tab="tail"]'); T.click('[data-tail="foxling"]'); T.click('[data-tab="wings"]'); T.click('[data-wings="yes"]'); T.click('[data-tab="mark"]'); T.click('[data-mark="socks"]'); T.click('[data-tab="colour"]'); T.click('[data-palette="bunling.lilac"]')`);
    // The game measures the room between its title and its panel on the next frame, and the pet goes where it fits.
    await d.sleep(300);
    await d.js(`__run(3)`);
    // Closer, as far as its ears stay under the title: on an iPad it's that close already.
    await d.js(`(async () => {
      const { reachOf } = await import('./src/fold.js');
      const s = T.scene;
      const tall = (reachOf(__game.state.hatching).up * s.actor.scale * s.pet.stage.scale) / 1.05;
      const under = document.querySelector('.studio-top').getBoundingClientRect().bottom + 10;
      const z = Math.min(1.3, (s.actor.y - under) / tall);
      if (z > 1.02) __zoomFit(z, s.actor.x, s.actor.y);
    })()`);
  },

  /** 1.6: a finger on the shell, and who's inside coming to it. */
  async egg(d) {
    await d.open('web/', 2500);
    await d.js(HOLD);
    await d.js(`__run(1); (() => { const e = T.scene.eggs[1]; T.tap(e.x, e.y); })(); __run(1.2)`);
    const w = await d.js(`T.scene.spot()`);
    await d.js(`T.down(${w[0] + 20}, ${w[1] + 20}); __run(1.9)`);
    await d.sleep(300);
    // Closer, and a little lower, in the middle of what the frame shows. The words about its kind would run off the bottom.
    await d.js(`document.querySelector('.egg-blurb').style.visibility = 'hidden'; __zoomFit(1.5, ${w[0]}, ${w[1]}, ${w[0]}, ${w[1]} + 0.04 * __game.view.h)`);
    // On a Duo standing like a laptop it grows from where it stands: under its title, and clear of the crease.
    await d.js(`(() => { const c = __game.view.crease; if (c && !c.vertical) __zoom(1.3, ${w[0]}, c.a - 40); })()`);
  },

  /** 1.6: up from its sleep, it tells its dream. */
  async dream(d) {
    await d.open('web/?demo=home&breed=kitling&coat=peach&hour=8&days=8&book=1');
    await d.js(HOLD);
    await d.js(`__run(1); __game.ui.dreamCard('ball', '<p class="dream-more">Dream 13 of 24 for the book · +8 berries 🍓</p>')`);
    await d.sleep(900);
  },

  /** 1.6: the book of memories. */
  async book(d) {
    await d.open('web/?demo=home&breed=kitling&coat=peach&hour=11&days=8&book=1&neck=scarf');
    await d.js(HOLD);
    await d.js(`__run(0.5); __game.ui.on_book()`);
    await d.waitFor(`document.querySelectorAll('.page .photo img').length >= 10`, 60000);
    await d.sleep(600);
  },

  /** The egg bursting open. */
  async hatch(d) {
    await d.open('web/', 2500);
    await d.js(HOLD);
    const egg = await d.js(`(() => { const e = T.scene.eggs[1]; return [e.x, e.y]; })()`);
    await d.js(`T.tap(${egg[0]}, ${egg[1]}); __run(2)`);
    const w = await d.js(`[__game.view.w / 2, __game.view.h * 0.46]`);
    for (let i = 0; i < 12 && (await d.js(`T.scene.phase`)) === 'crack'; i++) await d.js(`T.tap(${w[0]}, ${w[1]}); __run(0.25)`);
    await d.js(`__run(1.3)`);
  },
};

const [outArg, kind = 'phone', dprArg, ...names] = process.argv.slice(2);
const device = DEVICES[kind];
const out = resolve(outArg, kind);
mkdirSync(out, { recursive: true });
const dpr = Number(dprArg ?? device.dpr);
// On the simulator, every moment but the kinds, which are the phone's.
const all = Object.keys(MOMENTS).filter((m) => !device.sim || m !== 'kinds');
if (device.sim && !process.env.DUO) throw new Error('DUO=<simulator udid> says which iPhone Duo simulator to use');
const run = device.sim ? (fn) => simDrive({ udid: process.env.DUO, display: device.display, outDir: out, before: NO_EVENT_IN_APP }, fn) : (fn, init = '') => drive({ ...device, dpr, outDir: out, quiet: true, init: NO_EVENT + init }, fn);
for (const name of names.length ? names : all) {
  const t0 = Date.now();
  let saved;
  await run(async (d) => {
    // A moment that saves its own pictures says which.
    saved = await MOMENTS[name](d);
    if (!saved) await d.shot(process.env.SHOT_AS ?? name);
  }, MOMENTS[name].init);
  console.log(`${name}: ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${(saved ?? [name]).map((f) => join(out, f + '.png')).join(', ')}`);
}
