import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrate, newGame } from '../web/src/state.js';

// The website, not the app: no native bridge, so haptics go to navigator.vibrate.
globalThis.window = {};
const calls = [];
const nav = { vibrate: (pattern) => calls.push(pattern), userActivation: { hasBeenActive: false } };
Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true, writable: true });
const { haptic } = await import('../web/src/platform.js');

test('on the web, haptics wait for the first tap', () => {
  // Before it, browsers ignore vibrate, and Chrome logs a warning for every try.
  haptic('light');
  assert.deepEqual(calls, []);
  nav.userActivation.hasBeenActive = true;
  haptic('light');
  assert.deepEqual(calls, [8]);
  // A browser that can't tell still gets them.
  delete nav.userActivation;
  haptic('medium');
  assert.deepEqual(calls, [8, 16]);
});

test('a save the app can\'t give back whole falls back to the page\'s own copy', async () => {
  const { loadSave } = await import('../web/src/platform.js');
  const was = { window: globalThis.window, localStorage: globalThis.localStorage };
  const kept = JSON.stringify({ v: 1, berries: 7 });
  const using = (app, page) => {
    globalThis.window = { ...was.window, __pocklingSave: app };
    Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => page }, configurable: true, writable: true });
    return loadSave();
  };
  try {
    assert.equal(using(kept, null).berries, 7);
    assert.equal(using('{"v":1,"berr', kept).berries, 7);
    assert.equal(using(undefined, kept).berries, 7);
    assert.equal(using(undefined, null), null);
    assert.equal(using('nonsense', '{'), null);
  } finally {
    globalThis.window = was.window;
    Object.defineProperty(globalThis, 'localStorage', { value: was.localStorage, configurable: true, writable: true });
  }
});

// ── The two copies of a save ─────────────────────────────────────────────────────────────────────

let launches = 0;
let clock = 1000;

/**
 * A phone with the app on it: the app's file and the page's own copy. Each can refuse to be written (full), and the file
 * to be taken away (stuck). Every launch runs the page's code afresh, as in the app.
 */
function phone(file = null, page = file) {
  const p = { file, page, full: {}, stuck: false };
  const putFile = (text) => { if (text ? !p.full.file : !p.stuck) p.file = text || null; };
  const putPage = (text) => {
    if (p.full.page) throw new Error('full');
    p.page = text;
  };
  const player = (state, write) => ({ state, play: (berries) => write(Object.assign(state, { berries, pet: { lastTick: ++clock } })) });
  p.open = async () => {
    const postMessage = (m) => { if (m.cmd === 'save') putFile(m.json); };
    globalThis.window = { __pocklingSave: p.file ?? undefined, webkit: { messageHandlers: { pockling: { postMessage } } } };
    const localStorage = { getItem: () => p.page, setItem: (key, text) => putPage(text), removeItem: () => { p.page = null; } };
    Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true, writable: true });
    const { loadSave, writeSave, clearSave } = await import(`../web/src/platform.js?launch=${++launches}`);
    return { ...player(migrate(loadSave()), writeSave), startOver: clearSave };
  };
  // 1.5.2 loads the file if it can, keeps what it doesn't know, and writes both.
  p.open152 = () => player(migrate(JSON.parse(p.file ?? p.page)), (state) => {
    const text = JSON.stringify(state);
    putFile(text);
    try { putPage(text); } catch { /* As in 1.5.2. */ }
  });
  return p;
}
const saved = (berries, n, at = 5) => JSON.stringify({ berries, pet: { lastTick: 5 }, ...(n === undefined ? {} : { saves: { n, at } }) });
const berriesIn = (text) => JSON.parse(text).berries;

test('of the two copies of a save, the app\'s is loaded unless the page\'s is newer or it can\'t be read', async () => {
  const cases = [
    // No number in either, as for everyone who comes from 1.5.2.
    [saved(1), saved(2), 1],
    [saved(1), null, 1],
    [null, saved(2), 2],
    // In only one.
    [saved(1, 7), saved(2), 1],
    [saved(1), saved(2, 7), 2],
    // In both.
    [saved(1, 7), saved(2, 7), 1],
    [saved(1, 8), saved(2, 7), 1],
    [saved(1, 7), saved(2, 8), 2],
    [saved(1, 9), saved(2, 10), 2],
    // One of them can't be read.
    ['{"berries":1,"pe', saved(2), 2],
    ['{"berries":1,"pe', saved(2, 7), 2],
    ['null', saved(2), 2],
    [saved(1), '{"berries":2,"pe', 1],
    [saved(1, 7), 'null', 1],
    // Written on by an older version, which passed the number on.
    [saved(1, 7, 4), saved(2, 8), 1],
    [saved(1, 7), saved(2, 8, 4), 1],
    [saved(1, 7, 4), saved(2, 8, 4), 1],
    // Not a number.
    [saved(1), saved(2, '8'), 1],
    [saved(1, 7), saved(2, '8'), 1],
    [saved(1, 7), saved(2, 1e300), 1],
    [saved(1, 7), saved(2, 7.5), 1],
    [saved(1, 7), saved(2, -8), 1],
    [saved(1, null), saved(2, null), 1],
  ];
  const load = async (file, page) => {
    globalThis.window = { __pocklingSave: file ?? undefined };
    Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => page }, configurable: true, writable: true });
    return (await import(`../web/src/platform.js?launch=${++launches}`)).loadSave();
  };
  for (const [file, page, berries] of cases) assert.equal((await load(file, page))?.berries, berries, `the app's ${file}, the page's ${page}`);
  for (const [file, page] of [[null, null], ['{', '{'], ['5', null]]) assert.equal(await load(file, page), null);
});

test('a phone too full for one of the copies costs no progress', async () => {
  const p = phone(saved(100));
  let game = await p.open();
  assert.equal(game.state.berries, 100);
  game.play(110);
  assert.deepEqual([berriesIn(p.file), JSON.parse(p.file).saves], [110, { n: 1, at: clock }]);
  assert.equal(p.page, p.file);
  // First there's no room for the file, then none for the page's copy, and then none for the file again.
  let berries = 110;
  for (const [full, plays] of [[{ file: true }, 3], [{ page: true }, 1], [{ file: true }, 1], [{}, 1]]) {
    p.full = full;
    for (let i = 0; i < plays; i++) game.play(++berries);
    game = await p.open();
    assert.equal(game.state.berries, berries, `no room for ${Object.keys(full)}`);
  }
  // No room for the file from the update on.
  const q = phone(saved(100));
  q.full.file = true;
  (await q.open()).play(105);
  assert.deepEqual([berriesIn(q.file), (await q.open()).state.berries], [100, 105]);
});

test('back to an older version and forward again, nothing is lost', async () => {
  const p = phone(saved(100));
  let game = await p.open();
  for (let i = 1; i <= 5; i++) game.play(100 + i);
  const older = p.open152();
  assert.equal(older.state.berries, 105);
  older.play(200);
  older.play(210);
  game = await p.open();
  assert.equal(game.state.berries, 210);
  game.play(220);
  assert.deepEqual([JSON.parse(p.file).saves.n, (await p.open()).state.berries], [6, 220]);
  // On a full phone too: the page's copy is newer than the file until the older version plays on with the file, and
  // can't write the page's. Whether this version ever wrote the file, or not.
  for (const written of [true, false]) {
    const q = phone(saved(100));
    game = await q.open();
    if (written) game.play(101);
    q.full = { file: true };
    game.play(110);
    q.full = { page: true };
    q.open152().play(150);
    assert.deepEqual([berriesIn(q.page), (await q.open()).state.berries], [110, 150]);
  }
});

test('starting over is for good, even where the old pet\'s file can\'t be taken away', async () => {
  for (const left of [false, true]) {
    const p = phone(saved(100, 900));
    let game = await p.open();
    game.play(110);
    // From here on the file stays as it is.
    p.stuck = left;
    p.full.file = left;
    game.startOver();
    assert.deepEqual([p.file && berriesIn(p.file), JSON.parse(p.page)], [left ? 110 : null, { saves: { n: 902 } }]);
    game = await p.open();
    assert.deepEqual([game.state.berries, game.state.pet], [newGame().berries, null], 'a new game');
    game.play(1);
    game.play(2);
    assert.equal((await p.open()).state.berries, 2, 'and it stays the new one');
  }
});
