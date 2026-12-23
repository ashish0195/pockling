// The first few minutes: touch an egg and it answers. Knock on it, stroke it, hold it close or rock it, and it
// warms up until it hatches; which of the four you did most decides who comes out (catalog.js NATURES). Then meet
// it, make it yours, give it a name. This is the moment people fall for it, so it's staged with some care.
import { Actor } from '../actor.js';
import { audio } from '../audio.js';
import { bakeCrack, bakeEgg, bakeInside } from '../bake/props.js';
import { BREEDS, BREED_IDS, coatOf, NATURES, NATURE_IDS } from '../catalog.js';
import { CREASE_GAP, reachOf } from '../fold.js';
import { adoptPet, bakeScale, boxOf, fadeTo, game, save } from '../game.js';
import { motion } from '../particles.js';
import { Pet } from '../pet.js';
import { haptic, purr as hapticPurr, track } from '../platform.js';
import { studio } from '../ui/studio.js';
import { clamp, hash, lerp, pick, rand, smooth, TAU } from '../util.js';
import { home } from './home.js';

const NAMES = ['Mochi', 'Bao', 'Pip', 'Nori', 'Tofu', 'Momo', 'Biscuit', 'Peanut', 'Dumpling', 'Waffle', 'Pudding', 'Clover', 'Pebble', 'Sprinkle', 'Churro', 'Maple', 'Boba', 'Kiwi', 'Taro', 'Jellybean', 'Nugget', 'Pickle', 'Button', 'Toffee', 'Marshmallow', 'Bean', 'Gizmo', 'Sunny', 'Olive', 'Mango'];

/**
 * How much each kind of care warms the egg: a knock, a stroke across it, a second of being held, a swing of the
 * phone. It hatches at 1: eight knocks, or five seconds held close.
 */
const WARMTH = { tap: 0.13, rub: 0.11, hold: 0.2, rock: 0.05 };
/** The phone being carried about can't hatch it alone. */
const ROCK_MOST = 0.45;
/** Warm enough for the shell to show it: the three cracks. */
const CRACKS = [0.26, 0.54, 0.78];
/** What the egg does about it, said once each. */
const ANSWERS = { tap: 'It knocked back!', rub: 'It leans into your hand', hold: 'It\'s snuggling up to you', rock: 'Whee! It likes that' };
/** Heard, and felt in the hand. */
const purr = (on) => {
  audio.purr(on);
  hapticPurr(on);
};
/** Left alone, it says what else it likes. */
const IDEAS = ['Touch it. It can feel you there', 'Try stroking its shell', 'Or hold it close, and don\'t let go', 'Knock, knock?'];

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const hatch = {
  enter() {
    const a = game.assets;
    for (const id of BREED_IDS) {
      a.define(`egg.${id}`, () => bakeEgg(id));
      a.define(`egg.${id}.top`, () => bakeEgg(id, 'top'));
      a.define(`egg.${id}.bottom`, () => bakeEgg(id, 'bottom'));
      a.define(`egg.${id}.inside`, () => bakeInside(id));
    }
    for (const stage of [1, 2, 3]) a.define(`egg.crack${stage}`, () => bakeCrack(stage));
    a.define('hatch.bg', () => bakeBackground());
    this.phase = 'pick';
    this.wide = game.view.w;
    this.selected = null;
    this.eggs = BREED_IDS.map((id, i) => ({ id, i, wob: 0, vWob: 0, scale: 0, pop: i * 0.08 }));
    this.layoutEggs();
    this.freshEgg();
    this.t = 0;
    this.sparkleIn = 0;
    this.pet = null;
    this.actor = null;
    this.fit = null;
    this.spec = null;
    this.looked = false;
    this.named = false;
    this.topShell = null;
    this.bottomShell = null;
    game.ui.show('none');
    const waiting = game.state.hatching;
    if (waiting) this.resume(waiting);
    else this.showPick();
  },

  /**
   * An egg that hatched before, with the app closed before its pet had a name: it's still here, waiting, just
   * as it was. (Up to 1.5.2 it was lost, and the player met the eggs again.)
   */
  resume({ look, made, ...spec }) {
    this.spec = { ...spec, ...(look ? { look } : {}) };
    this.selected = this.eggs.find((e) => e.id === spec.breed);
    this.meet();
    const { actor, pet } = this;
    pet.setFace('starry');
    audio.voiceBase = BREEDS[spec.breed].voice * 1.3;
    actor.play((function* hello() {
      yield 0.5;
      yield* actor.hop(46, 0.36, { sound: false });
      yield* actor.wave();
      actor.relax('smile');
    })());
    this.phase = 'meet';
    if (made) this.askName();
    else this.makeItYours('It waited for you 💕');
  },

  /** The pet that's in the egg, on the stage but not shown yet. */
  meet() {
    this.pet = new Pet(game.assets, { ...this.spec, stage: 'baby', outfit: {} }, { bakeScale: bakeScale() });
    // Bake now, before it's on stage.
    for (const part of ['body', 'belly', 'ear', 'tail', 'paw', 'pawPad', 'foot', 'nose', 'cheek', 'brow']) this.pet.tex(part);
    this.actor = new Actor(this.pet, game.fx);
    this.stand();
  },

  /** Where the new pet stands, and how big, for this screen. */
  stand() {
    const { view } = game;
    const a = this.actor;
    a.x = this.spot()[0];
    const room = view.h - 232 - view.safeBottom;
    a.y = Math.min(view.h * 0.66, room);
    a.scale = Math.min(1.32 * view.u, room / 215);
    if (view.crease) {
      // On an open iPhone Duo, it stands between the title and the name (the HUD is zoomed there), and standing
      // like a laptop, on the upright half (see spot()). Its ears stay under the title.
      a.y = view.crease.vertical ? Math.min(view.h * 0.66, view.h - 232 * view.ui - view.safeBottom) : view.crease.a - CREASE_GAP - 16 * view.u;
      a.scale = Math.min(1.32 * view.u, (a.y - 120 * view.ui) / (reachOf(this.spec).up * 1.06));
    }
    this.restY = a.y;
    this.restScale = a.scale;
  },

  /**
   * Between its title and the box for its name. That's where it stands on a phone, but an iPad on its side is short,
   * and up to 1.5.2 the title was written across a bunny's ears there.
   */
  makeRoom() {
    if (game.view.crease) return;
    const top = boxOf($('hatch-top')).bottom + 10;
    const y = Math.min(this.restY, boxOf($('hatch')).top - 12);
    const tall = (reachOf(this.spec).up * this.pet.stage.scale) / 1.05;
    // On a very low screen (a phone on its side, in a browser) it's small, and partly behind its title, but it's there.
    this.fit = { y, scale: clamp((y - top) / tall, this.restScale * 0.55, this.restScale) };
  },

  /** Keeps what has hatched so far in the save, until it has a name (adoptPet clears it). */
  keep(more = {}) {
    game.state.hatching = { ...this.spec, ...more };
    if (!game.state.hatching.look) delete game.state.hatching.look;
    save(true);
  },

  exit() {
    document.getElementById('layer').innerHTML = '';
    purr(false);
  },

  /** An egg nobody has touched yet. */
  freshEgg() {
    this.warmth = 0;
    this.care = { tap: 0, rub: 0, hold: 0, rock: 0 };
    this.told = {};
    this.touch = null;
    this.crack = 0;
    this.shake = 0;
    this.squash = 0;
    this.lean = 0;
    this.vLean = 0;
    this.light = 0;
    this.lightAt = [0, 0];
    this.alone = 0;
    this.idea = 0;
    this.knockIn = 0;
    this.tiltWas = null;
    this.nature = null;
    this.burstIn = 0;
  },

  resize() {
    const turned = this.wide !== game.view.w;
    this.wide = game.view.w;
    this.layoutEggs();
    game.assets.define('hatch.bg', () => bakeBackground());
    game.assets.drop('hatch.bg');
    if (!this.actor || this.phase === 'moving' || this.phase === 'crack') return;
    // The pet goes with the screen, turned or resized while it's in the studio or getting its name.
    this.stand();
    this.actor.air = 0;
    this.fit = null;
    if (this.phase === 'studio') {
      studio.rest = { y: this.restY, scale: this.restScale };
      studio.lift();
    } else if ($('petName')) {
      this.makeRoom();
      if (turned) this.uncoverName();
    }
  },

  /**
   * iOS slides the page up so that the keyboard doesn't cover the name being typed. On an iPad turned twice meanwhile, it
   * doesn't, and the box and the buttons lie behind the keyboard: then that closes, and what was typed is still there.
   */
  uncoverName() {
    clearTimeout(this.uncover);
    this.uncover = setTimeout(() => {
      const box = $('petName');
      const seen = window.visualViewport;
      if (box && document.activeElement === box && seen && boxOf(box).bottom > seen.offsetTop + seen.height) box.blur();
    }, 1000);
  },

  layoutEggs() {
    const { w, h, u, crease, stage } = game.view;
    const short = w > h && h < 560;
    const cols = short ? 6 : 3;
    // On an iPhone Duo held like a book, the eggs are on the pet's page (web/src/fold.js).
    const across = crease?.vertical ? stage : { x: 0, w };
    const cellW = Math.min(across.w, (short ? 720 : 520) * u) / cols;
    const startX = across.x + (across.w - cellW * cols) / 2;
    const top = h * (short ? 0.4 : 0.3);
    const cellH = short ? h * 0.3 : Math.min(h * 0.235, 190 * u);
    for (const e of this.eggs) {
      const col = e.i % cols;
      const row = Math.floor(e.i / cols);
      e.x = startX + cellW * (col + 0.5);
      e.y = top + cellH * (row + 0.5);
      // Standing like a laptop, a row on each side of the crease.
      if (crease && !crease.vertical && !short) e.y = row ? crease.b + CREASE_GAP + cellH / 2 : crease.a - CREASE_GAP - cellH / 2;
    }
    this.eggW = Math.min(cellW * 0.74, cellH * 0.62);
  },

  /**
   * Where the chosen egg cracks and the pet first stands: the middle of the screen. On an iPhone Duo held like
   * a book, the middle of the pet's page; standing like a laptop, the upright half, so the name goes in below
   * it, where the keyboard comes up.
   */
  spot() {
    const { w, h, crease, stage, ui } = game.view;
    if (crease?.vertical) return [stage.cx, h * 0.46];
    if (crease) return [w / 2, (crease.a + 110 * ui) / 2];
    return [w / 2, h * 0.46];
  },

  showPick() {
    document.getElementById('layer').innerHTML = `
      <div id="hatch-top">
        <h1>A tiny friend<br>is waiting</h1>
        <p>Touch an egg. It can feel you there.</p>
      </div>
      <div id="hatch">
        <button class="btn" id="hatchBtn">🎲 Pick one for me</button>
      </div>`;
    $('hatchBtn').addEventListener('click', () => this.choose(pick(this.eggs)));
  },

  down(x, y, id = 1) {
    audio.unlock();
    if (this.phase === 'pick') {
      for (const e of this.eggs) {
        if (Math.hypot(x - e.x, y - e.y) < this.eggW * 0.68) {
          // The finger stays down: held on to, it's held already when it gets to the middle.
          this.touch = { id, x, y, from: [x, y], t: 0, path: 0, kind: 'pick' };
          this.choose(e);
          return;
        }
      }
      // Beside them: the ones nearby look round.
      for (const e of this.eggs) e.vWob += clamp(1 - Math.hypot(x - e.x, y - e.y) / (this.eggW * 3)) * 7 * Math.sign(x - e.x || 1);
      audio.plop();
    } else if (this.phase === 'crack' && !this.touch && !this.burstIn) {
      this.touch = { id, x, y, from: [x, y], t: 0, path: 0, kind: null };
      this.alone = 0;
      this.squash = Math.max(this.squash, 0.5);
    } else if ((this.phase === 'meet' || this.phase === 'studio') && this.actor && !this.actor.busy) {
      const part = this.pet.hit(x, y);
      if (part === 'nose') this.actor.play(this.actor.boop());
      else if (part) this.actor.play(this.actor.giggle());
    }
  },

  move(x, y, id = 1) {
    const f = this.touch;
    if (!f || f.id !== id) return;
    const d = Math.hypot(x - f.x, y - f.y);
    f.x = x;
    f.y = y;
    if (this.phase !== 'crack') return;
    f.path += d;
    const { u } = game.view;
    if (f.kind !== 'rub' && Math.hypot(x - f.from[0], y - f.from[1]) < 16 * u) return;
    // Stroking it.
    if (f.kind === 'hold') purr(false);
    f.kind = 'rub';
    f.rubbed = (f.rubbed ?? 0) + d / u;
    if (f.rubbed > 150) {
      f.rubbed = 0;
      audio.scritch();
      haptic('soft');
      this.warm('rub', WARMTH.rub);
      if (Math.random() < 0.5) audio.chirp(audio.v * rand(1, 1.3), 0.16, { contour: [[0, 1], [0.5, 1.15], [1, 0.95]], vol: 0.09 });
    }
  },

  up(x, y, id = 1) {
    const f = this.touch;
    if (!f || f.id !== id) return;
    this.touch = null;
    if (f.kind === 'hold') purr(false);
    if (this.phase === 'crack' && f.kind === null) this.knock();
  },

  /** An egg to look at: it comes to the middle, ready to be looked after. Until it cracks, there's a way back. */
  choose(e) {
    if (this.phase !== 'pick') return;
    this.selected = e;
    this.freshEggKeepingTouch();
    e.vWob = 9;
    this.phase = 'moving';
    this.t = 0;
    const b = BREEDS[e.id];
    audio.voiceBase = b.voice * 1.3;
    audio.plop();
    audio.chirp(audio.v * rand(1.1, 1.4), 0.1, { contour: [[0, 1], [1, 1.3]], vol: 0.12 });
    haptic('light');
    // The first one looked at, once a go: whether anyone gets this far.
    if (!this.looked) track('egg_pick', { breed: e.id });
    this.looked = true;
    document.getElementById('layer').innerHTML = `
      <div id="hatch-top"><h1 id="hatch-hint" class="egg-hint" aria-live="polite"></h1></div>
      <div id="hatch">
        <p class="egg-blurb"><b>${b.name}</b><br>${b.blurb}</p>
        <button class="sr-only" id="eggKnock">Knock on the egg</button>
        <button class="btn plain" id="eggBack">See the other eggs</button>
      </div>`;
    // For VoiceOver, Switch Control and a keyboard, which can't touch the picture of an egg.
    $('eggKnock').addEventListener('click', () => {
      if (this.phase === 'crack' && !this.burstIn) this.knock();
    });
    $('eggBack').addEventListener('click', () => {
      // While the egg is on its way, this is the second of two quick taps on "Pick one for me", which was here.
      if (this.phase === 'moving' || this.crack || this.burstIn) return;
      // Another finger may still be on the shell.
      purr(false);
      audio.click();
      this.phase = 'pick';
      this.selected = null;
      this.freshEgg();
      this.t = 9;
      this.showPick();
    });
    audio.whoosh();
  },

  freshEggKeepingTouch() {
    const { touch } = this;
    this.freshEgg();
    this.touch = touch;
  },

  /** A knock on the shell, and one back from inside. */
  knock() {
    this.shake = 1;
    this.squash = 1;
    audio.crack();
    haptic('medium');
    const [cx, cy] = this.spot();
    game.fx.sparkles(cx + rand(-40, 40) * game.view.u, cy + rand(-50, 50) * game.view.u, 3, 18);
    this.knockIn = 0.34;
    this.warm('tap', WARMTH.tap);
  },

  /** Looked after a little more: it glows, says so, cracks, and hatches when it's warm right through. */
  warm(kind, by) {
    if (this.phase !== 'crack' || this.burstIn) return;
    this.warmth += by;
    this.care[kind] += by;
    this.alone = 0;
    const hint = $('hatch-hint');
    if (!this.told[kind]) {
      this.told[kind] = true;
      hint.textContent = ANSWERS[kind];
    }
    const [cx, cy] = this.spot();
    while (this.crack < 3 && this.warmth >= CRACKS[this.crack]) {
      this.crack += 1;
      this.shake = 1;
      audio.crack();
      haptic(this.crack === 3 ? 'heavy' : 'medium');
      game.fx.sparkles(cx, cy, 8, 60 * game.view.u);
      if (this.crack === 1) $('eggBack')?.remove();
      if (this.crack === 2) hint.textContent = 'Something moved!';
      if (this.crack === 3) {
        hint.textContent = 'Here it comes…';
        this.decide();
      }
    }
    if (this.warmth >= 1) this.burstIn = 0.3;
  },

  /** Who's in there: its nature is what you did most, and its coat goes with it. */
  decide() {
    const id = this.selected.id;
    this.nature = NATURE_IDS.reduce((a, b) => (this.care[NATURES[b].by] > this.care[NATURES[a].by] ? b : a));
    this.spec = { breed: id, coat: BREEDS[id].coats[NATURES[this.nature].coat].id, seed: hash(`${id}${Date.now()}`) % 100000, nature: this.nature };
    this.meet();
    this.pet.alpha = 0;
  },

  burst() {
    const { view, fx, assets } = game;
    this.phase = 'meet';
    this.t = 0;
    const [cx, cy] = this.spot();
    audio.poof();
    audio.fanfare();
    haptic('success');
    fx.flash(cx, cy, 760 * view.u, 0.8);
    fx.ring(cx, cy, 620 * view.u);
    fx.confetti(cx, cy - 40, 70, 120 * view.u);
    fx.stars(cx, cy, 14);
    fx.heartBurst(cx, cy, 12);
    $('hatch-hint').textContent = NATURES[this.nature].hello;
    document.getElementById('hatch').innerHTML = '';
    purr(false);
    this.touch = null;
    this.topShell = { x: cx, y: cy, vx: rand(90, 170) * (Math.random() < 0.5 ? -1 : 1), vy: -640, r: 0, vr: rand(-6, 6), alpha: 1 };
    assets.get(`egg.${this.selected.id}.top`);
    this.bottomShell = { x: cx, y: cy, alpha: 1 };
    const pet = this.pet;
    const a = this.actor;
    pet.alpha = 1;
    this.stand();
    // It's here now, whatever happens before it has a name.
    this.keep();
    track('cracked', { breed: this.spec.breed, nature: this.nature });
    pet.setFace('sleep');
    pet.settle();
    pet.squash(0.28);
    a.play(this.meetScene());
  },

  *meetScene() {
    const pet = this.pet;
    const a = this.actor;
    yield 0.65;
    pet.setFace('sleepy');
    pet.r.open.target = 0.42;
    audio.chirp(audio.v, 0.22, { contour: [[0, 0.8], [1, 1.1]], vol: 0.14 });
    yield 0.65;
    pet.setFace('surprised');
    pet.r.yaw.target = -0.3;
    pet.lookFree = [-0.8, 0.1];
    yield 0.5;
    pet.r.yaw.target = 0.3;
    pet.lookFree = [0.8, 0.1];
    yield 0.5;
    pet.r.yaw.target = 0;
    pet.lookFree = [0, 0];
    pet.lookIn = 99;
    pet.setFace('starry');
    audio.hello();
    pet.wag(1.1, 15);
    yield* a.hop(70, 0.42, { sound: false });
    game.fx.heartBurst(pet.anchors.center[0], pet.anchors.center[1] - 20, 14);
    pet.setFace('happy');
    yield* a.hop(38, 0.32, { sound: false });
    a.relax('smile');
    pet.lookIn = 1;
    yield 0.7;
    this.makeItYours();
  },

  /** Make it yours: change anything about the pet that just hatched, while it watches and reacts. */
  makeItYours(title = 'Make it yours ✨') {
    this.phase = 'studio';
    studio.open({
      pet: this.pet,
      actor: this.actor,
      spec: this.spec,
      title,
      intro: 'Pick its colours, ears and tail. Even wings! It will love whatever you choose.',
      keep: 'Keep it like this',
      onLift: (fit) => { this.fit = fit; },
      // Closed in the middle of this, it waits the way it was being made.
      onChange: (look) => this.keep({ look }),
      onDone: (look) => {
        if (look) this.spec.look = look;
        else delete this.spec.look;
        this.phase = 'meet';
        this.keep({ made: true });
        this.fit = { y: this.restY, scale: this.restScale };
        this.askName();
      },
    });
  },

  askName() {
    const b = BREEDS[this.spec.breed];
    const coat = coatOf(this.spec);
    const picks = [...NAMES].sort(() => Math.random() - 0.5).slice(0, 4);
    document.getElementById('layer').innerHTML = `
      <div id="hatch-top" style="top:calc(var(--safe-t) + 22px)">
        <h1 style="font-size:27px">It's ${/^[aeiou]/i.test(coat.name) ? 'an' : 'a'} ${coat.name.toLowerCase()} ${b.name}!</h1>
        <p>Say hello. What will you call it?</p>
      </div>
      <div id="hatch">
        <input class="name-input" id="petName" maxlength="12" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Name your pet" aria-label="Your pet's name">
        <div class="name-picks">${picks.map((n) => `<button class="name-pick" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>
        <button class="btn" id="nameBtn">Welcome home</button>
      </div>`;
    const input = $('petName');
    for (const b2 of document.querySelectorAll('.name-pick')) {
      b2.addEventListener('click', () => {
        input.value = b2.dataset.name;
        input.blur();
        audio.chirrup();
        this.actor.pet.squash(0.1);
      });
    }
    // iOS slides the page up for the keyboard; this puts it back. A button leaves the focus where it is: taking it, as a
    // button does, slid the page away from under the finger, and the first tap only closed the keyboard.
    input.addEventListener('blur', () => window.scrollTo(0, 0));
    $('hatch').addEventListener('mousedown', (e) => { if (e.target !== input) e.preventDefault(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        input.blur();
        this.finish();
      }
    });
    $('nameBtn').addEventListener('click', () => this.finish());
    this.makeRoom();
  },

  finish() {
    if (this.named) return;
    this.named = true;
    const input = $('petName');
    const name = input.value.trim() || pick(NAMES);
    input.blur();
    adoptPet({ ...this.spec, name });
    game.pet = this.pet;
    this.pet.outfit = game.state.pet.outfit;
    game.actor = this.actor;
    this.actor.stop();
    audio.startMusic('day');
    fadeTo(home, { greet: true });
  },

  update(dt) {
    const { view, fx } = game;
    this.t += dt;
    fx.update(dt);
    if (this.actor) this.actor.update(dt);
    // Into the room the studio leaves it (ui/studio.js lift), and back for its name.
    if (this.actor && this.fit) {
      const k = Math.min(1, dt * 7);
      this.actor.y += (this.fit.y - this.actor.y) * k;
      this.actor.scale += (this.fit.scale - this.actor.scale) * k;
    }
    if (this.phase === 'pick' || this.phase === 'moving') {
      for (const e of this.eggs) {
        e.scale = clamp(e.scale + dt * 4.2 * (this.t > e.pop ? 1 : 0));
        e.vWob += -e.wob * 90 * dt;
        e.vWob *= Math.exp(-5 * dt);
        e.wob += e.vWob * dt;
        // Eggs wiggle by themselves, as if there's someone in there.
        if (Math.random() < dt * 0.22) e.vWob += rand(-2.6, 2.6);
        // And they roll a little as the phone tips.
        e.tilt = lerp(e.tilt ?? 0, game.tilt?.[0] ?? 0, Math.min(1, dt * 5));
      }
    }
    if (this.phase === 'moving' && this.t > 0.55) {
      this.phase = 'crack';
      $('hatch-hint').textContent = this.touch ? '' : IDEAS[0];
      // Still holding on from picking it: it's being held.
      if (this.touch) this.touch = { ...this.touch, from: [this.touch.x, this.touch.y], t: 0.3, kind: null };
    }
    if (this.phase === 'crack') this.tendEgg(dt);
    if (this.topShell) {
      const s = this.topShell;
      s.vy += 1500 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.r += s.vr * dt;
      s.alpha = clamp(s.alpha - dt * 0.7);
      this.bottomShell.alpha = clamp(this.bottomShell.alpha - dt * 1.3);
    }
    this.sparkleIn -= dt;
    if (this.sparkleIn <= 0) {
      this.sparkleIn = 0.32;
      fx.sparkles(rand(view.w), rand(view.h * 0.75), 1, 0);
    }
  },

  /** The egg in the middle, a frame at a time: it feels where the finger is, and how the phone tips. */
  tendEgg(dt) {
    const { view, fx } = game;
    const [cx, cy] = this.spot();
    const f = this.touch;
    this.shake = Math.max(0, this.shake - dt * 3.4);
    this.squash = Math.max(0, this.squash - dt * 4);

    // Hatching: it holds its breath first.
    if (this.burstIn) {
      this.burstIn -= dt;
      if (this.burstIn <= 0) {
        this.burstIn = 0;
        this.burst();
      }
      return;
    }

    // It leans to where it's touched, and with the phone.
    const tilt = game.tilt?.[0] ?? 0;
    const to = clamp(f ? (f.x - cx) / (130 * view.u) : 0, -1, 1) + tilt * 0.8;
    this.vLean += (to - this.lean) * 70 * dt;
    this.vLean *= Math.exp(-7 * dt);
    this.lean += this.vLean * dt;
    this.light = lerp(this.light, f ? 1 : 0, Math.min(1, dt * (f ? 7 : 2.5)));
    if (f) this.lightAt = [clamp((f.x - cx) / view.u, -62, 62), clamp((f.y - cy) / view.u, -85, 90)];

    // Held close.
    if (f && f.kind !== 'rub') {
      f.t += dt;
      if (f.t > 0.4) {
        if (f.kind !== 'hold') {
          f.kind = 'hold';
          f.beat = 0;
          purr(true);
        }
        this.warm('hold', WARMTH.hold * dt);
        // Its heart, faster and faster.
        f.beat -= dt;
        if (f.beat <= 0) {
          f.beat = 0.85 - this.warmth * 0.4;
          haptic('soft');
          this.squash = Math.max(this.squash, 0.45);
          fx.heartBurst(cx + rand(-50, 50) * view.u, cy - 60 * view.u, 1);
        }
      }
    }

    // Rocked: the phone tipped one way and then the other.
    this.tiltWas ??= tilt;
    if (Math.abs(tilt - this.tiltWas) > 0.55) {
      this.tiltWas = tilt;
      if (this.care.rock < ROCK_MOST) {
        audio.wee();
        this.warm('rock', WARMTH.rock);
      }
    }

    // A knock back from inside.
    if (this.knockIn > 0) {
      this.knockIn -= dt;
      if (this.knockIn <= 0) {
        audio.tone(240, 0.07, { vol: 0.2, slide: 0.7 });
        audio.chirp(audio.v * rand(1.1, 1.5), 0.09, { contour: [[0, 1], [1, 1.35]], vol: 0.1 });
        haptic('soft');
        this.shake = Math.max(this.shake, 0.6);
      }
    }

    // Left alone, it stirs, and says what it would like.
    this.alone += f ? 0 : dt;
    if (this.alone > 3.4) {
      this.alone = 0;
      this.idea += 1;
      this.shake = 0.7;
      this.knockIn = 0.2;
      fx.ring(cx, cy, 300 * view.u);
      if (this.crack < 3) $('hatch-hint').textContent = IDEAS[this.idea % IDEAS.length];
    }
  },

  draw(g) {
    const { assets, view, fx } = game;
    const { w, h, u } = view;
    const spot = this.spot();
    g.sprite(assets.get('hatch.bg'), 0, 0, { ax: 0, ay: 0, w, h });

    if (this.phase === 'pick' || this.phase === 'moving') {
      const moving = this.phase === 'moving' ? smooth(this.t / 0.55) : 0;
      for (const e of this.eggs) {
        const tex = assets.get(`egg.${e.id}`);
        const isSel = e === this.selected;
        const pulse = isSel ? 1.14 : 1;
        const pop = easeBack(e.scale);
        let x = e.x;
        let y = e.y;
        let scale = (this.eggW / tex.w) * pop * pulse;
        let alpha = this.selected && !isSel ? 0.62 : 1;
        if (moving) {
          if (isSel) {
            x = lerp(e.x, spot[0], moving);
            y = lerp(e.y, spot[1], moving);
            scale = lerp(scale, (230 * u) / tex.w, moving);
          } else {
            alpha *= 1 - moving;
          }
        }
        g.sprite(assets.get('fx.shadow'), x, y + tex.h * scale * 0.47, { w: tex.w * scale * 1.05, h: 26 * scale, alpha: 0.8 * alpha });
        g.sprite(tex, x, y + (tex.h * scale) / 2, { w: tex.w * scale, h: tex.h * scale, ay: 1, rot: e.wob * 0.12 + (e.tilt ?? 0) * 0.16, alpha });
        if (isSel && !moving) g.sprite(assets.get('fx.glow'), x, y, { w: tex.w * scale * 1.9, h: tex.w * scale * 1.9, tint: [1, 0.86, 0.6], alpha: 0.35, add: 1 });
      }
    }

    if (this.phase === 'crack') {
      const tex = assets.get(`egg.${this.selected.id}`);
      const scale = (230 * u) / tex.w;
      const calm = motion.reduced ? 0.4 : 1;
      const [cx, cy] = spot;
      const bottom = cy + (tex.h * scale) / 2;
      const warm = clamp(this.warmth);
      const still = this.burstIn > 0;
      // It breathes, a little quicker as it warms, and leans on its round bottom.
      const breath = still ? 0 : Math.sin(game.time * (2.4 + warm * 3)) * 0.008 * calm;
      const sq = this.squash * 0.035 * calm;
      const ew = tex.w * scale * (1 + sq - breath);
      const eh = tex.h * scale * (1 - sq + breath);
      const rot = still ? 0 : (this.lean * 0.13 + Math.sin(game.time * 34) * this.shake * 0.1) * calm;
      const ex = cx + this.lean * 13 * u * calm;
      g.sprite(assets.get('fx.shadow'), ex, bottom - 2, { w: tex.w * scale * 1.06, h: 34 * scale, alpha: 0.85 });
      g.sprite(assets.get('fx.glow'), ex, cy, { w: (420 + warm * 150) * u, h: (420 + warm * 150) * u, tint: [1, 0.84, 0.52], alpha: 0.2 + warm * 0.55 + Math.sin(game.time * 6) * 0.04, add: 1 });
      const egg = { w: ew, h: eh, ay: 1, rot };
      g.sprite(tex, ex, bottom, egg);
      // Light through the shell where it's touched, and whoever is in there coming to see.
      const seen = Math.max(this.light, warm * 0.5);
      const [c, s] = [Math.cos(rot), Math.sin(rot)];
      const at = (px, py) => [ex + (px * c - (py - eh / 2) * s) , bottom + (px * s + (py - eh / 2) * c)];
      const [lx, ly] = at(this.lightAt[0] * u * this.light, this.lightAt[1] * u * this.light);
      g.sprite(assets.get('fx.glow'), lx, ly, { w: 190 * u, h: 190 * u, tint: [1, 0.72, 0.36], alpha: 0.4 * seen, add: 1 });
      const near = this.light * calm;
      const [ix, iy] = at(clamp(this.lightAt[0] * 0.17, -10, 10) * u * near, eh / 2 + clamp(this.lightAt[1] * 0.12, -9, 4) * u * near + Math.sin(game.time * 3) * 1.5 * u * calm);
      g.sprite(assets.get(`egg.${this.selected.id}.inside`), ix, iy, { ...egg, w: ew * 0.94, h: eh * 0.94, alpha: 0.05 + seen * 0.3 });
      if (this.crack) {
        g.sprite(assets.get(`egg.crack${this.crack}`), ex, bottom, egg);
        g.sprite(assets.get('fx.glow'), ex, cy, { w: tex.w * scale * 0.9, h: 46 * u, tint: [1, 0.9, 0.6], alpha: this.crack * 0.14 + (still ? 0.4 : 0), add: 1, rot });
      }
    }

    if (this.phase === 'meet' || this.phase === 'studio') {
      const a = this.actor;
      const pet = this.pet;
      const s = a.scale;
      const st = pet.stage.scale * s;
      g.sprite(assets.get('fx.shadow'), a.x, a.y + 4 * u, { w: 236 * st, h: 50 * st, alpha: 0.8 });
      if (this.bottomShell?.alpha > 0.01) {
        const tex = assets.get(`egg.${this.selected.id}.bottom`);
        const scale = (230 * u) / tex.w;
        g.sprite(tex, spot[0], spot[1], { w: tex.w * scale, h: tex.h * scale, alpha: this.bottomShell.alpha });
      }
      pet.draw(g, a.x, a.y, s);
      if (this.topShell?.alpha > 0.01) {
        const tex = assets.get(`egg.${this.selected.id}.top`);
        const scale = (230 * u) / tex.w;
        g.sprite(tex, this.topShell.x, this.topShell.y, { w: tex.w * scale, h: tex.h * scale, rot: this.topShell.r, alpha: this.topShell.alpha });
      }
    }
    fx.draw(g);
  },
};

const easeBack = (t) => {
  t = clamp(t);
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

/** The soft stage the egg hatches on, and the Makeover's (scenes/makeover.js). */
export function bakeBackground() {
  const { w, h } = game.view;
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#fff0dd');
  g.addColorStop(0.55, '#ffe0e4');
  g.addColorStop(1, '#e2dcff');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  // Big soft blobs of light.
  for (let i = 0; i < 12; i++) {
    const px = (i * 137.5) % w;
    const py = (i * 89.7) % h;
    const r = 60 + (i % 5) * 34;
    const rg = x.createRadialGradient(px, py, 2, px, py, r);
    const col = ['255,255,255', '255,214,190', '214,226,255'][i % 3];
    rg.addColorStop(0, `rgba(${col},0.55)`);
    rg.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = rg;
    x.beginPath();
    x.arc(px, py, r, 0, TAU);
    x.fill();
  }
  return { canvas: c, w, h };
}
