// Wishes, dreams, the memory book and the egg's natures (web/src/story.js, catalog.js NATURES).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BREEDS, FOODS, NATURES, NATURE_IDS, TASTES } from '../web/src/catalog.js';
import { adopt, feed, finishBath, goToSleep, migrate, newGame, tick, trait, wakeUp, walked } from '../web/src/state.js';
import {
  comingUp, dreamText, dreamToTell, DREAMS, DREAM_IDS, DREAM_AFTER, memoryLine, MEMORIES, MEMORY_IDS, nextWish, note,
  tellDream, wakesAt, WISHES, WISH_BERRIES, WISH_IDS, WISHES_BERRIES, wishesToday, wokenEarly, writeMemories,
} from '../web/src/story.js';
import { dayNumber } from '../web/src/util.js';

const HOUR = 3600000;
const DAY = 24 * HOUR;
const T0 = new Date(2027, 0, 10, 10, 0).getTime();
const game = (now = T0, more = {}) => {
  const s = newGame();
  adopt(s, { breed: 'bunling', coat: 'snow', name: 'Mochi', seed: 5, ...more }, now);
  return s;
};

test('every breed has a coat for every nature, and none is shared', () => {
  for (const b of Object.values(BREEDS)) {
    const coats = NATURE_IDS.map((id) => b.coats[NATURES[id].coat]?.id);
    assert.equal(new Set(coats).size, NATURE_IDS.length, b.name);
    assert.ok(coats.every(Boolean), b.name);
  }
});

test('a pet is as its egg made it until you have done things together', () => {
  const s = game(T0, { nature: 'brave' });
  assert.equal(s.pet.nature, 'brave');
  assert.equal(trait(s), 'Brave');
  s.totals.fed = 20;
  assert.equal(trait(s), 'Snacky');
  // A pet from before natures, or with one this version doesn't know.
  assert.equal(trait(game()), 'Curious');
  assert.equal(migrate({ ...s, pet: { ...s.pet, nature: 'spooky' } }).pet.nature, undefined);
});

test('the first day starts with what its egg liked, then a snack and a walk', () => {
  const first = { gentle: 'stroke', cuddly: 'hug', brave: 'fly', cheeky: 'boop' };
  for (const id of NATURE_IDS) assert.deepEqual(wishesToday(game(T0, { nature: id }), T0).ids, [first[id], 'snack', 'walk']);
  assert.deepEqual(wishesToday(game(), T0).ids, ['stroke', 'snack', 'walk']);
});

test('wishes stay the same all day, change every day, and are always different kinds', () => {
  const s = game();
  wishesToday(s, T0);
  const seen = new Set();
  let last = s.wishes.ids;
  for (let d = 1; d <= 60; d++) {
    const now = T0 + d * DAY;
    s.pet.tummy = d % 3 ? 50 : 95;
    const { ids } = wishesToday(s, now);
    assert.equal(ids.length, 3);
    assert.equal(new Set(ids.map((id) => WISHES[id].kind)).size, 3);
    assert.deepEqual(wishesToday(s, now + 9 * HOUR).ids, ids);
    assert.ok(ids.every((id) => !last.includes(id)), `day ${d} repeats yesterday`);
    if (s.pet.tummy > 90) assert.ok(!ids.some((id) => WISHES[id].kind === 'food'), 'no snack wish on a full tummy');
    ids.forEach((id) => seen.add(id));
    last = ids;
  }
  assert.ok(seen.size >= WISH_IDS.length - 2, [...seen].join());
});

test('a wish is granted once, by doing it, and all three give more', () => {
  const s = game();
  const berries = s.berries;
  assert.equal(note(s, 'bath', T0), null);
  assert.deepEqual(note(s, 'stroke', T0), { wish: 'stroke', all: false, berries: WISH_BERRIES });
  assert.equal(note(s, 'stroke', T0), null);
  assert.equal(nextWish(s, T0), 'snack');
  note(s, 'feed', T0);
  assert.deepEqual(note(s, 'walk', T0), { wish: 'walk', all: true, berries: WISH_BERRIES + WISHES_BERRIES });
  assert.equal(nextWish(s, T0), null);
  assert.equal(s.berries, berries + 3 * WISH_BERRIES + WISHES_BERRIES);
  assert.equal(s.totals.wishDays, 1);
});

test('three boops take three', () => {
  const s = game(T0, { nature: 'cheeky' });
  assert.equal(note(s, 'boop', T0), null);
  assert.equal(note(s, 'boop', T0), null);
  assert.equal(note(s, 'boop', T0).wish, 'boop');
});

test('a wish can always be granted: affordable, and never the food it hates', () => {
  for (const breed of Object.keys(BREEDS)) {
    const s = game(T0, { breed, coat: BREEDS[breed].coats[0].id });
    s.berries = 0;
    s.foodsTried = Object.keys(FOODS).filter((id) => FOODS[id].cost === 0 && id !== TASTES[breed].hate);
    for (let d = 1; d < 40; d++) {
      const { ids } = wishesToday(s, T0 + d * DAY);
      assert.ok(!ids.includes('taste'), 'nothing new it could afford');
      if (FOODS[TASTES[breed].love].cost > 0) assert.ok(!ids.includes('favourite'));
    }
  }
});

test('tonight\'s dream comes from today, and new dreams come before old ones', () => {
  const s = game();
  const had = new Set();
  let now = T0;
  for (let n = 0; n < DREAM_IDS.length; n++) {
    s.pet.energy = 40;
    note(s, 'bath', now);
    goToSleep(s, now);
    const { id } = s.dream;
    assert.ok(!had.has(id), `${id} again after ${n} dreams`);
    if (n < 2) assert.ok(DREAMS[id].from?.includes('bath'), `${id} isn't about the bath`);
    had.add(id);
    assert.equal(dreamToTell(s), null, 'not while it sleeps');
    tick(s, now + 5 * HOUR);
    assert.equal(s.pet.asleep, false);
    const berries = s.berries;
    assert.deepEqual(tellDream(s, now + 5 * HOUR).fresh, true);
    assert.ok(s.berries > berries);
    assert.equal(tellDream(s, now + 5 * HOUR), null, 'told once');
    now += DAY;
    // What the bath can't give, any night can, and then the rest when it does those things.
    if (n === 7) for (const d of DREAM_IDS.flatMap((k) => DREAMS[k].from ?? [])) DREAMS[id] && note(s, d, now);
    else if (n > 7) for (const d of DREAM_IDS.flatMap((k) => DREAMS[k].from ?? [])) note(s, d, now);
  }
  assert.equal(had.size, DREAM_IDS.length);
});

test('woken straight away there was no dream, and later there was', () => {
  const s = game();
  s.pet.energy = 40;
  goToSleep(s, T0);
  assert.equal(wokenEarly(s, T0 + DREAM_AFTER), false);
  assert.equal(wokenEarly(s, T0 + 60000), true);
  assert.equal(s.dream, null);
});

test('when it wakes is when the game wakes it', () => {
  const s = game();
  s.pet.energy = 40;
  goToSleep(s, T0);
  const at = wakesAt(s.pet, T0);
  tick(s, at - 60000);
  assert.equal(s.pet.asleep, true);
  tick(s, at + 1000);
  assert.equal(s.pet.asleep, false);
});

test('dreams and pages read right for every pet', () => {
  for (const breed of Object.keys(BREEDS)) {
    for (const nature of [...NATURE_IDS, undefined]) {
      const s = game(T0, { breed, coat: BREEDS[breed].coats[0].id, name: '{food}', nature });
      for (const id of DREAM_IDS) assert.doesNotMatch(dreamText(s, id), /[{}]|undefined/);
      for (const id of MEMORY_IDS) assert.doesNotMatch(memoryLine(s, id).replaceAll('{food}', ''), /[{}]|undefined/);
    }
  }
});

test('firsts go in the book once, dated, with the pet as it looked', () => {
  const s = game();
  assert.deepEqual(writeMemories(s, T0), [], 'hatching is written without a fuss');
  assert.equal(s.memories.hatch.at, T0);
  s.pet.outfit = { head: 'beanie', neck: null };
  finishBath(s, T0 + HOUR);
  assert.deepEqual(writeMemories(s, T0 + HOUR), ['bath']);
  assert.deepEqual(s.memories.bath, { at: T0 + HOUR, stage: 'baby', outfit: { head: 'beanie' } });
  s.pet.outfit = {};
  assert.deepEqual(writeMemories(s, T0 + 2 * HOUR), []);
  assert.equal(s.memories.bath.outfit.head, 'beanie');
  walked(s, 100, 0, false, T0 + 3 * HOUR);
  assert.deepEqual(writeMemories(s, T0 + 3 * HOUR), ['walk']);
});

test('a pet from 1.5.2 gets a book with what it has done, undated, and nothing announced', () => {
  const old = game(T0 - 40 * DAY);
  old.pet.careDays = 9;
  Object.assign(old.totals, { fed: 60, washed: 4, walked: 11, played: 3 });
  for (const key of ['wishes', 'today', 'dream', 'dreams', 'memories', 'hatching', 'grew']) delete old[key];
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.memories, null, 'no book yet');
  assert.deepEqual(writeMemories(s, T0, { quiet: true }), []);
  assert.deepEqual(Object.keys(s.memories).sort(), ['bath', 'game', 'grown', 'hatch', 'kid', 'snacks', 'walk', 'walks']);
  assert.equal(s.memories.hatch.at, old.pet.born);
  assert.equal(s.memories.hatch.stage, 'baby');
  assert.equal(s.memories.kid.stage, 'kid');
  assert.equal(s.memories.bath.at, null);
  assert.equal(s.pet.name, 'Mochi');
  assert.deepEqual({ ...s.pet }, { ...old.pet });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s, 'and it stays the same from then on');
});

test('what a save gets wrong is dropped, not crashed on', () => {
  const today = dayNumber(T0);
  for (const bad of [null, 5, 'x', [], { day: 'x' }, { ids: ['nope'], got: [] }, { ids: null }, { day: today, ids: ['nope'], got: [] }]) {
    const s = migrate({ ...game(), wishes: bad, wishesBefore: bad, today: bad, dream: bad, dreams: bad, memories: bad, hatching: bad });
    assert.equal(wishesToday(s, T0).ids.length, 3);
    note(s, 'stroke', T0);
    writeMemories(s, T0);
    comingUp(s);
    s.pet.energy = 50;
    goToSleep(s, T0);
    assert.ok(DREAMS[s.dream.id]);
  }
});

test('the next pages are the nearest, and never one already there', () => {
  const s = game();
  writeMemories(s, T0);
  s.totals.walked = 9;
  s.memories.walk = { at: T0, stage: 'baby' };
  assert.equal(comingUp(s)[0].id, 'walks');
  for (const id of MEMORY_IDS) s.memories[id] = { at: T0, stage: 'baby' };
  assert.deepEqual(comingUp(s), []);
  assert.ok(MEMORIES.hatch);
});

test('a wrong clock can\'t break the day: wishes and dreams go on', () => {
  const s = game();
  wishesToday(s, T0 + 400 * DAY);
  note(s, 'bath', T0 + 400 * DAY);
  const w = wishesToday(s, T0 + DAY);
  assert.equal(w.ids.length, 3);
  assert.deepEqual(w.got, []);
  s.pet.energy = 50;
  goToSleep(s, T0 + DAY);
  assert.ok(DREAMS[s.dream.id]);
  assert.equal(feed(s, 'apple', T0 + DAY).ok, false);
});

test('a day that comes back has its wishes as they were, with what was granted', () => {
  const s = game();
  const today = T0 + 3 * DAY;
  const { ids } = wishesToday(s, today);
  const grant = (id, now) => { for (let i = 0; i < (WISHES[id].times ?? 1); i++) note(s, WISHES[id].on, now); };
  grant(ids[0], today);
  grant(ids[1], today);
  const berries = s.berries;
  // The phone's date is wrong for a while, and then put right.
  for (const wrong of [400 * DAY, -2 * DAY, DAY]) {
    assert.deepEqual(wishesToday(s, today + wrong).got, []);
    // The app may be closed in between.
    const reopened = migrate(JSON.parse(JSON.stringify(s)));
    assert.deepEqual([wishesToday(reopened, today).ids, reopened.wishes.got], [ids, ids.slice(0, 2)]);
    assert.equal(nextWish(s, today), ids[2]);
  }
  assert.equal(s.berries, berries);
  // A flight west over midnight: yesterday comes back for a few hours, all granted, and then today again.
  grant(ids[2], today);
  const tomorrow = wishesToday(s, today + DAY).ids;
  grant(tomorrow[0], today + DAY);
  assert.equal(nextWish(s, today), null);
  assert.deepEqual(wishesToday(s, today + DAY).got, [tomorrow[0]]);
  assert.equal(s.totals.wishDays, 1);
  // A new pet has none of the last one's.
  wishesToday(s, today + 2 * DAY);
  adopt(s, { breed: 'kitling', coat: 'peach', name: 'Bao', seed: 9 }, today + 2 * DAY);
  assert.equal(s.wishesBefore, null);
  assert.deepEqual(wishesToday(s, today + DAY).got, []);
});

test('two wrong dates in a row don\'t cost today what was granted', () => {
  const today = T0 + 3 * DAY;
  const late = new Date(2027, 0, 16, 23, 50).getTime();
  const reopened = (s) => migrate(JSON.parse(JSON.stringify(s)));
  const ways = [
    ['the game opened on one date, and then on another', [today + 3 * DAY, today + 4 * DAY], reopened],
    ['the game left open past midnight on a wrong date', [late, late + 20 * 60000], (s) => s],
  ];
  for (const [way, dates, between] of ways) {
    let s = game();
    const { ids } = wishesToday(s, today);
    for (const id of ids.slice(0, 2)) for (let i = 0; i < (WISHES[id].times ?? 1); i++) note(s, WISHES[id].on, today);
    const berries = s.berries;
    const seen = new Set();
    for (const wrong of dates) {
      s = between(s);
      assert.deepEqual(wishesToday(s, wrong).got, [], way);
      seen.add(s.wishes.day);
    }
    assert.equal(seen.size, 2, `${way}: two days`);
    s = between(s);
    assert.deepEqual([wishesToday(s, today).ids, s.wishes.got], [ids, ids.slice(0, 2)], way);
    assert.equal(nextWish(s, today), ids[2], way);
    assert.equal(s.berries, berries, way);
  }
});

test('a date put right while it sleeps doesn\'t cost it the dream', () => {
  const s = game();
  s.pet.energy = 50;
  goToSleep(s, T0 + 400 * DAY);
  const { id } = s.dream;
  // Woken by hand hours later, by a phone that says it was tucked in more than a year from now.
  assert.equal(wokenEarly(s, T0 + DAY), false);
  wakeUp(s, T0 + DAY);
  assert.equal(tellDream(s, T0 + DAY)?.id, id);
});
