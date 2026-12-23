// Small pictures of the pet for its book (ui/book.js): as it looked on the day, with a face to go with it and a
// background of its own. Painted on the game's own canvas between two frames, so there's no second WebGL context.
import { game } from './game.js';
import { reachOf } from './fold.js';
import { Pet } from './pet.js';

const done = new Map();
/** Pictures kept, in case the book is opened again: an album's worth. */
const KEEP = 60;

/** A picture as a data URL. `who` is { breed, coat, seed, stage, look, outfit }, `sky` its two background colours. */
export function portrait(who, face, sky, { size = 320 } = {}) {
  const key = JSON.stringify([who, face, sky, size]);
  if (done.has(key)) return done.get(key);
  const url = paint(who, face, sky, size);
  if (url) {
    done.set(key, url);
    if (done.size > KEEP) done.delete(done.keys().next().value);
  }
  return url;
}

/** The pet that sits for them: pages in a row usually have the same one, so it's only painted again if it differs. */
let sitting = null;
let leaving = null;
function sitter(who) {
  const { breed, coat, seed, stage, look } = who;
  const key = JSON.stringify([breed, coat, seed, stage, look]);
  clearTimeout(leaving);
  leaving = setTimeout(leave, 4000);
  if (sitting?.key !== key) {
    leave();
    sitting = { key, pet: new Pet(game.assets, { ...who, outfit: {} }, { prefix: 'book', bakeScale: 3 }) };
  }
  sitting.pet.outfit = who.outfit ?? {};
  return sitting.pet;
}

function leave() {
  sitting = null;
  game.assets.drop('book.');
}

function paint(who, face, sky, size) {
  const { g, assets, view } = game;
  if (!g || g.lost) return null;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const x = out.getContext('2d');
  // As big as the screen allows, then scaled to size.
  const box = Math.min(view.w, view.h, 360);
  assets.define(`book.sky.${sky.join()}`, () => {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 128;
    const b = c.getContext('2d');
    const grad = b.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, sky[0]);
    grad.addColorStop(1, sky[1]);
    b.fillStyle = grad;
    b.fillRect(0, 0, 8, 128);
    return { canvas: c, w: 8, h: 128 };
  });
  const pet = sitter(who);
  pet.setFace(face);
  pet.t = 0;
  pet.breathNow = 0;
  pet.blink = 1;
  pet.lookFree = [0, 0];
  pet.settle();
  // Its whole height with its ears, a hat and a little room over them.
  const tall = reachOf(who).up * (pet.stage.scale / 1.05) + (who.outfit?.head ? 26 : 0);
  const s = Math.min((box * 0.8) / tall, (box * 0.9) / (2 * reachOf(who).side * (pet.stage.scale / 1.05)), box / 215);
  // A short, wide pet stands a little higher, nearer the middle.
  const feet = box * 0.92 - Math.max(0, box * 0.84 - tall * s) * 0.35;
  g.begin(1, 1, 1);
  g.sprite(assets.get(`book.sky.${sky.join()}`), 0, 0, { ax: 0, ay: 0, w: box, h: box });
  g.sprite(assets.get('fx.glow'), box / 2, box * 0.5, { w: box * 1.15, h: box * 1.15, tint: [1, 1, 1], alpha: 0.4, add: 1 });
  const st = pet.stage.scale * s;
  g.sprite(assets.get('fx.shadow'), box / 2, feet + 4 * st, { w: 236 * st, h: 50 * st, alpha: 0.6 });
  pet.draw(g, box / 2, feet, s);
  g.end();
  x.imageSmoothingQuality = 'high';
  x.drawImage(g.canvas, 0, 0, box * view.dpr, box * view.dpr, 0, 0, size, size);
  return out.toDataURL('image/jpeg', 0.9);
}
