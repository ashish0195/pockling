// What the two of you are living through together (from 1.6): three wishes a day, what the pet dreams about when
// it sleeps, and the book of memories you make. Rules only, with no drawing in them, like state.js: the save keeps
// it all, and nothing here can be failed, lost or missed for good.
import { FOODS, FOOD_IDS, NATURES, OUTFIT_IDS, OUTFITS, STAGES, TASTES, cleanLook } from './catalog.js';
import { dayNumber, seeded } from './util.js';
import { levelOf, RATES, stageOf } from './state.js';

// ── Wishes ───────────────────────────────────────────────────────────────────────────────────────

const favourite = (s) => FOODS[TASTES[s.pet.breed].love].name.toLowerCase();
const knowsFavourite = (s) => s.foodsTried.includes(TASTES[s.pet.breed].love);
const dressable = (s) => OUTFIT_IDS.some((id) => s.owned.outfits.includes(id) || OUTFITS[id].cost <= s.berries);

/**
 * Everything a pet can wish for. `on` is what grants it (note, below), `times` how often it takes, `text` what it
 * says, and `can` whether it can be granted today. `kind` keeps a day's three wishes different from each other.
 * `go` is the button at home that does it, where there is one.
 */
export const WISHES = {
  stroke: { icon: '💗', kind: 'touch', on: 'stroke', text: () => 'A nice long stroke', how: 'Slide a finger over its fur' },
  boop: { icon: '👆', kind: 'touch', on: 'boop', times: 3, text: () => 'Three boops on the nose', how: 'Tap its nose' },
  tickle: { icon: '🤭', kind: 'touch', on: 'roll', text: () => 'A tickle until I roll over', how: 'Tap its tummy, quickly' },
  fly: { icon: '🎈', kind: 'touch', on: 'carry', text: () => 'To fly about in your hand', how: 'Hold it, and lift it off the floor' },
  hug: { icon: '🤗', kind: 'touch', on: 'hug', text: () => 'A big squeezy cuddle', how: 'Press and hold' },
  snack: { icon: '🍎', kind: 'food', on: 'feed', go: 'feed', text: () => 'A little snack', can: (s) => s.pet.tummy < 90 },
  favourite: {
    icon: '😋', kind: 'food', on: 'favourite', go: 'feed',
    text: (s) => (knowsFavourite(s) ? `Some ${favourite(s)}, please!` : 'My favourite. Guess which!'),
    can: (s) => s.pet.tummy < 90 && FOODS[TASTES[s.pet.breed].love].cost <= s.berries,
  },
  taste: {
    icon: '🍽️', kind: 'food', on: 'taste', go: 'feed', text: () => 'Something new to taste',
    can: (s) => s.pet.tummy < 90 && FOOD_IDS.some((id) => !s.foodsTried.includes(id) && id !== TASTES[s.pet.breed].hate && FOODS[id].cost <= s.berries),
  },
  walk: { icon: '🐾', kind: 'out', on: 'walk', go: 'walk', text: () => 'A walk in the park' },
  bath: { icon: '🛁', kind: 'out', on: 'bath', go: 'wash', text: () => 'A big bubbly bath' },
  fetch: { icon: '🎾', kind: 'play', on: 'fetch', go: 'play', text: () => 'A game of Fetch' },
  catch: { icon: '🍩', kind: 'play', on: 'snack', go: 'play', text: () => 'A game of Snack Drop' },
  hide: { icon: '🙈', kind: 'play', on: 'hide', go: 'play', text: () => 'A game of Hide and Seek' },
  photo: { icon: '📸', kind: 'look', on: 'photo', go: 'photo', text: () => 'My picture taken' },
  dress: { icon: '👒', kind: 'look', on: 'wear', go: 'closet', text: () => 'Something nice to wear', can: dressable },
};

export const WISH_IDS = Object.keys(WISHES);

/** The day it hatches, in the order they show: the first things worth knowing how to do. */
export const FIRST_WISHES = ['stroke', 'snack', 'walk'];

/** It starts with what its egg liked best (scenes/hatch.js): a knock on the shell becomes a boop on the nose. */
const FIRST_TOUCH = { gentle: 'stroke', cuddly: 'hug', brave: 'fly', cheeky: 'boop' };

/** What each wish gives, and all three together. */
export const WISH_BERRIES = 5;
export const WISHES_BERRIES = 15;

/**
 * Today's wishes: { day, ids, got: [ids granted], n: { id: times so far } }. The first look on a new day makes
 * them: one for your hands, one for the outside or the bath, and one more. A pet's wishes are its own, and the same
 * all day.
 */
export function wishesToday(s, now) {
  if (!s.pet) return null;
  const day = dayNumber(now);
  if (s.wishes?.day === day) return s.wishes;
  // A day that comes back, with the phone's date put right or after a flight west over midnight: its wishes are as they
  // were, and so is what has been granted.
  if (s.wishesBefore?.day === day) {
    [s.wishes, s.wishesBefore] = [s.wishesBefore, s.wishes];
    return s.wishes;
  }
  const first = dayNumber(s.pet.born) === day;
  let ids = [FIRST_TOUCH[s.pet.nature] ?? FIRST_WISHES[0], ...FIRST_WISHES.slice(1)];
  if (!first) {
    const rng = seeded(day * 48271 + (s.pet.seed ?? 1) * 7);
    const last = s.wishes?.ids ?? [];
    const can = WISH_IDS.filter((id) => WISHES[id].can?.(s) ?? true);
    const one = (kinds) => {
      const all = can.filter((id) => kinds.includes(WISHES[id].kind));
      // Not what it wished for last time, if there's anything else.
      const fresh = all.filter((id) => !last.includes(id));
      const list = fresh.length ? fresh : all;
      return list[Math.floor(rng() * list.length)];
    };
    ids = [one(['touch']), one(['food', 'look']), one(['out', 'play'])].filter(Boolean);
  }
  // One earlier day is kept, for when it comes back. A day with nothing granted doesn't take the place of one with
  // something: the phone's date can be wrong for longer than a day, or be wrong twice.
  if (s.wishes?.got.length || !s.wishesBefore?.got.length) s.wishesBefore = s.wishes ?? null;
  s.wishes = { day, ids: [...ids], got: [], n: {} };
  return s.wishes;
}

/** The wish to show: the first not granted yet, or null when they all are. */
export function nextWish(s, now) {
  const w = wishesToday(s, now);
  return w?.ids.find((id) => !w.got.includes(id)) ?? null;
}

// ── What happened today ──────────────────────────────────────────────────────────────────────────

/**
 * Something you did together: 'stroke', 'feed', 'walk' and so on (WISHES' `on`, DREAMS' `from`). Keeps the day's
 * list for tonight's dream, and grants a wish if it was one. Returns { wish, all, berries } when it was, else null.
 */
export function note(s, what, now) {
  if (!s.pet) return null;
  const day = dayNumber(now);
  if (s.today?.day !== day) s.today = { day, did: [] };
  if (!s.today.did.includes(what)) s.today.did.push(what);
  const w = wishesToday(s, now);
  const id = w.ids.find((k) => WISHES[k].on === what && !w.got.includes(k));
  if (!id) return null;
  w.n[id] = (w.n[id] ?? 0) + 1;
  if (w.n[id] < (WISHES[id].times ?? 1)) return null;
  w.got.push(id);
  const all = w.got.length === w.ids.length;
  const berries = WISH_BERRIES + (all ? WISHES_BERRIES : 0);
  s.berries += berries;
  if (all) s.totals.wishDays = (s.totals.wishDays ?? 0) + 1;
  return { wish: id, all, berries };
}

// ── Dreams ───────────────────────────────────────────────────────────────────────────────────────

/**
 * What it can dream about, from the day it had (`from`, any one of them). Told in its own voice when it wakes.
 * `{food}` is its favourite. Two for most things you do together, and a few for any night at all.
 */
export const DREAMS = {
  cloud: { from: ['stroke', 'hug'], icons: ['☁️', '🫶', '✨'], title: 'The cloud with hands', text: 'A big soft cloud came down and stroked my ears. It had your hands.' },
  giant: { from: ['hug', 'stroke', 'carry'], icons: ['🏔️', '💗', '🐾'], title: 'I was the big one', text: 'I was enormous and you were tiny. I kept you warm in my fur all night.' },
  moon: { from: ['favourite', 'feed'], icons: ['🌙', '😋', '⭐'], title: 'I ate the moon', text: 'The moon was made of {food}. I only had a nibble. Then a few more nibbles. Sorry about the moon.' },
  rain: { from: ['snack', 'taste', 'feed'], icons: ['🍩', '🌧️', '🍪'], title: 'Snack weather', text: 'It rained donuts. I stood outside with my mouth open until morning.' },
  sea: { from: ['bath'], icons: ['🛁', '🌊', '🦆'], title: 'Captain Duck', text: 'The bathtub sailed out to sea. The rubber duck was captain. I was in charge of bubbles.' },
  foam: { from: ['bath'], icons: ['🫧', '🏰', '👑'], title: 'The bubble castle', text: 'We lived in a castle made of foam. One sneeze and we had to build it all again.' },
  edge: { from: ['walk'], icons: ['🐾', '🌍', '🌈'], title: 'The end of the park', text: "We walked so far that we found the end of the park. There's another park behind it." },
  mud: { from: ['mud', 'walk'], icons: ['💦', '🐷', '🎶'], title: 'The great puddle', text: 'A puddle as big as a lake, and it was exactly the right temperature. I regret nothing.' },
  ball: { from: ['fetch'], icons: ['🎾', '🚀', '🌙'], title: 'You threw it really far', text: 'The ball went all the way to the moon. It took ages, but I brought it back to you.' },
  trees: { from: ['fetch', 'walk'], icons: ['🌳', '🎾', '🎾'], title: 'The ball tree', text: 'I found a tree that grows tennis balls. I know where it is, but only when I am asleep.' },
  hidden: { from: ['hide'], icons: ['🙈', '🌿', '❓'], title: 'Very good at hiding', text: "I hid so well that I couldn't find me either. You found us both." },
  squeak: { from: ['talk'], icons: ['🎤', '🌳', '🐦'], title: 'Everybody squeaks', text: 'The whole town talked in my squeaky voice. Even the trees. Even the bus.' },
  stamp: { from: ['photo'], icons: ['📸', '💌', '🗺️'], title: 'Famous', text: 'My face was on every stamp in the world, so I got to visit everyone.' },
  hats: { from: ['wear'], icons: ['🎩', '👑', '👒'], title: 'Nine hats', text: 'I wore nine hats at once. The top one could see the sea.' },
  friends: { from: ['visit'], icons: ['🏘️', '🐾', '🐾'], title: 'Pockling Town', text: 'There was a whole town of us, and everybody had brought a snack to share.' },
  snow: { from: ['flake'], icons: ['❄️', '🏠', '☕'], title: 'The snowflake house', text: 'We moved into a snowflake. Six rooms, and every one had a window.' },
  sky: { from: ['carry'], icons: ['🪽', '🌙', '🏠'], title: 'Over the rooftops', text: 'You let go and I just kept floating. I waved at our window from very high up.' },
  laugh: { from: ['roll', 'boop'], icons: ['🤭', '🫧', '🎈'], title: 'The giggle balloon', text: 'I giggled so much that I filled up like a balloon. You held on to my foot.' },
  you: { icons: ['💗', '🏠', '💗'], title: 'Just you', text: "You were there. That's the whole dream. It was a really good one." },
  cactus: { icons: ['🌵', '🤗', '🩹'], title: 'A careful hug', text: 'The cactus finally asked for a hug. We were both very, very careful.' },
  rug: { icons: ['🪄', '☁️', '🌃'], title: 'The rug can fly', text: 'The rug can fly, but it is shy about it. It only goes when everyone is asleep.' },
  stars: { icons: ['⭐', '⭐', '😴'], title: 'I counted them all', text: 'I finally counted every star. There are four. No, wait. More than that.' },
  shop: { icons: ['🍓', '🏪', '🐿️'], title: 'The berry shop', text: 'I ran a berry shop. A squirrel bought everything, and paid in acorns. I am rich in acorns.' },
  egg: { icons: ['🥚', '🎵', '💗'], title: 'Back in the egg', text: 'I was little again, inside my egg, and I could feel {egg}. I knew it was you.' },
};

export const DREAM_IDS = Object.keys(DREAMS);

/** Woken sooner than this after being tucked in, it hadn't started dreaming. */
export const DREAM_AFTER = 10 * 60000;

/**
 * Tucked in: what it dreams about tonight, from what you did today, one it hasn't had before while there are any.
 * Kept until it's told (tellDream).
 */
export function fallAsleep(s, now) {
  const did = s.today && s.today.day >= dayNumber(now) - 1 ? s.today.did : [];
  const had = s.dreams ?? {};
  const rng = seeded(Math.floor(now / 60000) + (s.pet.seed ?? 1));
  const one = (list) => list[Math.floor(rng() * list.length)];
  const about = DREAM_IDS.filter((id) => DREAMS[id].from?.some((d) => did.includes(d)));
  const any = DREAM_IDS.filter((id) => !DREAMS[id].from);
  const fresh = (list) => list.filter((id) => !had[id]);
  const list = [fresh(about), fresh(any), about, any].find((l) => l.length);
  s.dream = { id: one(list), from: now };
  return s.dream;
}

/** When it will wake by itself, or null if it's awake. */
export function wakesAt(p, now) {
  if (!p?.asleep) return null;
  return now + (Math.max(0, 100 - p.energy) / RATES.asleep.energy) * 3600000;
}

/** Woken by hand: too soon for a dream, there's none to tell. Returns false if so. */
export function wokenEarly(s, now) {
  // Tucked in later than now, the phone's date was ahead and has been put right: nobody knows how long it slept.
  if (!s.dream || now < s.dream.from || now - s.dream.from >= DREAM_AFTER) return false;
  s.dream = null;
  return true;
}

/** Up, with a dream it hasn't told yet: its id, or null. */
export function dreamToTell(s) {
  return s.pet && !s.pet.asleep && DREAMS[s.dream?.id] ? s.dream.id : null;
}

export const DREAM_BERRIES = 8;

/** It has told its dream: into the book it goes, with a few berries it found there. Returns { id, fresh, berries }. */
export function tellDream(s, now) {
  const id = dreamToTell(s);
  if (!id) return null;
  s.dream = null;
  s.dreams ??= {};
  const fresh = !s.dreams[id];
  if (fresh) s.dreams[id] = now;
  s.berries += DREAM_BERRIES;
  return { id, fresh, berries: DREAM_BERRIES };
}

export function dreamText(s, id) {
  return DREAMS[id].text.replace('{food}', favourite(s)).replace('{egg}', NATURES[s.pet.nature]?.egg ?? 'somebody tapping');
}

// ── Memories ─────────────────────────────────────────────────────────────────────────────────────

/**
 * The pages of the book. `line` is what's written under the picture; `face` how the pet looks in it; `sky` the
 * picture's background, top and bottom. `when` says a page has been earned, from the save alone, so it can't be
 * missed; `way` counts how far along it is, for the page still to come.
 */
export const MEMORIES = {
  hatch: { icon: '🐣', face: 'starry', sky: ['#fff0dd', '#ffd3dd'], title: 'Hello, world', line: '{name} came out of the egg, and the first thing it saw was you.', stage: 'baby' },
  bath: { icon: '🫧', face: 'bliss', sky: ['#e0f4ff', '#b9e1ff'], title: 'First bath', line: 'Bubbles everywhere. Then the towel. Then: poof.', when: (s) => s.totals.washed >= 1 },
  walk: { icon: '🐾', face: 'happy', sky: ['#d9f3ff', '#c8efb9'], title: 'First walk', line: '{name} had to stop and sniff everything. Everything!', when: (s) => s.totals.walked >= 1 },
  favourite: { icon: '😋', face: 'love', sky: ['#fff2cf', '#ffd6a8'], title: 'The favourite', line: '{name} tried {food} for the first time. It was love.', when: (s) => s.foodsTried.includes(TASTES[s.pet.breed].love) },
  game: { icon: '🎾', face: 'joy', sky: ['#efffd9', '#bdecc4'], title: 'First game', line: '{name} would like it known that it was winning.', when: (s) => s.totals.played >= 1 },
  dream: { icon: '💭', face: 'sleep', sky: ['#4a4a92', '#8b7bc8'], title: 'First dream', line: '{name} woke up and had to tell you all about it.', when: (s) => Object.keys(s.dreams ?? {}).length >= 1 },
  wishes: { icon: '🌠', face: 'starry', sky: ['#453f8c', '#d48bb5'], title: 'Three wishes', line: 'You made every one of them come true.', when: (s) => (s.totals.wishDays ?? 0) >= 1 },
  dress: { icon: '👒', face: 'cheeky', sky: ['#ffe3f0', '#ffc2dc'], title: 'Dressed up', line: '{name} looked in the mirror for a very long time.', when: (s) => s.owned.outfits.length >= 1 },
  kid: { icon: '🌟', face: 'happy', sky: ['#fff6c7', '#ffd98a'], title: 'Not a baby any more', line: '{name} grew up a little, all at once.', stage: 'kid', when: (s) => STAGES.findIndex((x) => x.id === stageOf(s.pet).id) >= 1 },
  week: { icon: '📖', face: 'smile', sky: ['#ffe9d6', '#ffc9b5'], title: 'Seven days in a row', line: 'A whole week, and you came every single day.', when: (s) => s.streak >= 7, way: (s) => [s.streak, 7] },
  grown: { icon: '👑', face: 'bliss', sky: ['#e9e0ff', '#c3aef5'], title: 'All grown up', line: "{name} is all grown up. It still fits in your hands, if you're gentle.", stage: 'grown', when: (s) => stageOf(s.pet).id === 'grown', way: (s) => [s.pet.careDays, 7] },
  close: { icon: '💖', face: 'love', sky: ['#ffdbe6', '#ff9dbb'], title: 'Best friends', line: 'Love level 10. {name} has decided: it is you.', when: (s) => levelOf(s.pet.xp) >= 10, way: (s) => [levelOf(s.pet.xp), 10] },
  walks: { icon: '🌳', face: 'joy', sky: ['#c9ecff', '#a9dfa0'], title: 'Ten walks', line: 'By now the park knows {name} by name.', when: (s) => s.totals.walked >= 10, way: (s) => [s.totals.walked, 10] },
  snacks: { icon: '🍪', face: 'drool', sky: ['#fff0d8', '#f3c793'], title: 'Fifty snacks', line: 'Nobody is counting. {name} is counting.', when: (s) => s.totals.fed >= 50, way: (s) => [s.totals.fed, 50] },
  dreams: { icon: '🌙', face: 'sleep', sky: ['#2f3168', '#6d63b8'], title: 'Ten dreams', line: 'Some of them even made sense.', when: (s) => Object.keys(s.dreams ?? {}).length >= 10, way: (s) => [Object.keys(s.dreams ?? {}).length, 10] },
  month: { icon: '🗓️', face: 'happy', sky: ['#dff7ee', '#a8e3cf'], title: 'Thirty days together', line: 'Thirty days of looking after {name}. It noticed every one.', when: (s) => s.pet.careDays >= 30, way: (s) => [s.pet.careDays, 30] },
  hundred: { icon: '💯', face: 'starry', sky: ['#ffe5a8', '#ff9fb4'], title: 'A hundred days', line: "{name} can't remember a time before you.", when: (s) => s.pet.careDays >= 100, way: (s) => [s.pet.careDays, 100] },
};

export const MEMORY_IDS = Object.keys(MEMORIES);

/** The pet as it looked: enough to draw it again later. */
function portrait(p) {
  const outfit = Object.fromEntries(Object.entries(p.outfit ?? {}).filter(([, id]) => id));
  const look = cleanLook(p.look);
  return { stage: stageOf(p).id, ...(look ? { look } : {}), ...(Object.keys(outfit).length ? { outfit } : {}) };
}

/**
 * Writes any page that has been earned since last time, with the pet as it looks now. Returns the new ones.
 * `quiet` is for a pet from before 1.6 (its first look at the book): what it has already done goes in without a
 * date or fuss, and its baby and kid pictures show it as it was then.
 */
export function writeMemories(s, now, { quiet = false } = {}) {
  if (!s.pet) return [];
  s.memories ??= {};
  const fresh = [];
  for (const id of MEMORY_IDS) {
    const m = MEMORIES[id];
    if (s.memories[id] || !(m.when?.(s) ?? true)) continue;
    const page = { at: quiet ? null : now, ...portrait(s.pet) };
    if (m.stage) page.stage = m.stage;
    if (id === 'hatch') {
      page.at = s.pet.born;
      delete page.outfit;
    }
    s.memories[id] = page;
    if (!quiet && id !== 'hatch') fresh.push(id);
  }
  return fresh;
}

export function memoryLine(s, id) {
  // The name goes in last, so a pet called "{food}" is just called that.
  return MEMORIES[id].line.replace('{food}', favourite(s)).replaceAll('{name}', () => s.pet.name);
}

/** The next pages to look forward to, nearest first: [{ id, at, of }]. */
export function comingUp(s, count = 3) {
  return MEMORY_IDS.filter((id) => !s.memories?.[id])
    .map((id) => {
      const [at, of] = MEMORIES[id].way?.(s) ?? [0, 1];
      return { id, at: Math.min(at, of), of };
    })
    .sort((a, b) => (a.of - a.at) / a.of - (b.of - b.at) / b.of || a.of - b.of)
    .slice(0, count);
}

// ── The save ─────────────────────────────────────────────────────────────────────────────────────

/** Checks what this file keeps in a save (state.js migrate), dropping anything it doesn't know. */
export function cleanStory(s) {
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  for (const key of ['wishes', 'wishesBefore']) {
    const w = obj(s[key]);
    s[key] = w && Array.isArray(w.ids) && Array.isArray(w.got) && w.ids.length && w.ids.every((id) => WISHES[id]) ? { ...w, n: obj(w.n) ?? {} } : null;
  }
  s.today = Array.isArray(obj(s.today)?.did) ? s.today : null;
  s.dream = DREAMS[s.dream?.id] ? s.dream : null;
  s.dreams = Object.fromEntries(Object.entries(obj(s.dreams) ?? {}).filter(([id]) => DREAMS[id]));
  const known = obj(s.memories);
  s.memories = known ? Object.fromEntries(Object.entries(known).filter(([id, m]) => MEMORIES[id] && obj(m))) : null;
  return s;
}
