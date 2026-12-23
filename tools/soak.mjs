// A long run of random play, looking for errors, a game that gets stuck, a save that goes wrong and memory that
// grows. Taps, strokes, holds, tilts, every button that's on screen, the app put away and opened again, and hours
// and days going by. Needs the dev server.
//   node tools/soak.mjs [minutes of play, 35] [seed, 1]
import { drive } from './drive.mjs';

const minutes = Number(process.argv[2] ?? 35);
let seed = Number(process.argv[3] ?? 1);
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const between = (a, b) => a + rnd() * (b - a);
const W = 390;
const H = 844;

// Counts what's on the graphics card, and keeps links and share sheets from leaving the page.
const INIT = `
  window.__textures = 0;
  const P = WebGL2RenderingContext.prototype;
  const make = P.createTexture, drop = P.deleteTexture;
  P.createTexture = function () { window.__textures++; return make.call(this); };
  P.deleteTexture = function (t) { if (t) window.__textures--; return drop.call(this, t); };
  window.open = () => null;
  navigator.share = async () => {};
  HTMLAnchorElement.prototype.click = function () {};
`;

const STATE = `(() => {
  const s = __game.state, p = s.pet, bad = [];
  const walk = (v, path) => {
    if (typeof v === 'number' && !Number.isFinite(v)) bad.push(path + ' is ' + v);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], path + '.' + k);
  };
  walk(s, 'state');
  if (p) for (const k of ['tummy', 'clean', 'energy', 'fun', 'love']) if (p[k] < 0 || p[k] > 100) bad.push(k + ' is ' + p[k]);
  if (s.berries < 0) bad.push('berries are ' + s.berries);
  const scene = Object.keys(__scenes).find((k) => __scenes[k] === __game.scene);
  if (__game.actor && scene === 'home' && !(__game.actor.scale > 0.2 && __game.actor.scale < 3)) bad.push('the pet is ' + __game.actor.scale + ' times its size');
  return { bad, scene, pet: p && [p.name, Math.round(p.careDays), p.asleep], berries: s.berries, textures: window.__textures };
})()`;

// Presses a button that can be seen and reached, if there is one.
const PRESS = (n) => `(() => {
  const all = [...document.querySelectorAll('button, [data-action], [data-close], input[type=checkbox]')].filter((b) => {
    if (b.disabled) return false;
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const top = document.elementFromPoint(x, y);
    return top && (b.contains(top) || top.contains(b));
  });
  if (!all.length) return null;
  const b = all[Math.floor(${n} * all.length)];
  b.click();
  return b.dataset.action || b.id || b.className || b.tagName;
})()`;

const seen = {};
const pressed = {};
const memory = [];
let played = 0;
await drive({ width: W, height: H, quiet: true, init: INIT }, async (d) => {
  await d.open('web/?dev');
  let last = '';
  let lastNote = 0;
  while (played < minutes * 60) {
    const kind = rnd();
    const x = between(20, W - 20);
    const y = between(110, H - 130);
    let what;
    if (kind < 0.42) {
      what = await d.js(PRESS(rnd()));
      if (what) pressed[what] = (pressed[what] ?? 0) + 1;
    } else if (kind < 0.6) {
      what = 'tap';
      await d.js(`T.tap(${x}, ${y})`);
    } else if (kind < 0.76) {
      what = 'swipe';
      await d.js(`T.swipe(${x}, ${y}, ${between(20, W - 20)}, ${between(110, H - 130)}, 8, 1 / 20)`);
      played += 0.4;
    } else if (kind < 0.88) {
      what = 'hold';
      const s = between(0.5, 4);
      await d.js(`T.down(${x}, ${y}); T.ff(${s}, 1 / 20); T.up(${x}, ${y})`);
      played += s;
    } else if (kind < 0.93) {
      what = 'tilt';
      await d.js(`__game.tilt = [${between(-0.8, 0.8)}, ${between(-0.5, 0.5)}]`);
    } else if (kind < 0.97) {
      what = 'away and back';
      const hours = rnd() < 0.3 ? between(20, 90) : between(0.1, 9);
      await d.js(`dispatchEvent(new Event('pagehide')); __game.fakeNow = (__game.fakeNow ?? Date.now()) + ${Math.round(hours * 3600000)}; document.dispatchEvent(new Event('visibilitychange'))`);
    } else if (kind < 0.975) {
      what = 'opened again';
      await d.js(`dispatchEvent(new Event('pagehide'))`);
      await d.open('web/?dev', 1200);
    } else {
      what = 'wait';
      await d.sleep(700);
    }
    const s = between(0.4, 3);
    await d.js(`T.ff(${s}, 1 / 20)`);
    played += s;
    const now = await d.js(STATE);
    if (now.bad.length) throw new Error(`after ${last} then ${what}: ${now.bad.join(', ')}`);
    if (d.errors.length) throw new Error(`after ${last} then ${what} in ${now.scene}:\n${d.errors.join('\n')}`);
    seen[now.scene] = (seen[now.scene] ?? 0) + 1;
    last = `${what} (${now.scene})`;
    if (played - lastNote > 180) {
      lastNote = played;
      const m = { minute: Math.round(played / 60), ...(await d.memory()), textures: now.textures, scene: now.scene, pet: now.pet, berries: now.berries };
      memory.push(m);
      console.log(JSON.stringify(m));
    }
  }
  // From wherever it ended up, home is a few presses away.
  await d.js(`document.dispatchEvent(new Event('visibilitychange'))`);
});
console.log('scenes', JSON.stringify(seen));
console.log('pressed', JSON.stringify(pressed));
const half = memory.slice(Math.floor(memory.length / 2));
const grew = half.length > 3 ? half.at(-1).mb - half[0].mb : 0;
console.log(`${Math.round(played / 60)} minutes of play, no errors; memory ${memory[0]?.mb} MB at first, ${memory.at(-1)?.mb} MB at the end`);
if (grew > 25) throw new Error(`memory grew ${grew} MB over the second half`);
