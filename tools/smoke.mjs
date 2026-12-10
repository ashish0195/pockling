// Plays through the whole game in headless Chrome: hatches an egg, then cares for the pet in every way.
// Fails on any page error or on anything that didn't happen. The dev server has to be running.
//   SHOTS=/some/dir node tools/smoke.mjs [flow names...]
import { drive } from './drive.mjs';

const assert = (ok, message) => {
  if (!ok) throw new Error(`FAILED: ${message}`);
};

/**
 * A stand-in for the app's bridge (ios/Pockling/GameHost.swift), so the page plays as it does in the app. It
 * keeps what the game sends, without the pictures themselves, in window.__sent.
 */
const APP_BRIDGE = `
  window.__sent = [];
  window.webkit = { messageHandlers: { pockling: { postMessage(m) {
    const kept = { cmd: m.cmd, at: Date.now() };
    if (m.cmd === 'stickers') kept.stickers = { key: m.key, items: (m.items ?? []).map((i) => ({ id: i.id, size: (i.png ?? '').length })) };
    window.__sent.push(kept);
  } } } };
`;

/**
 * The app's bridge for the reminders card: like APP_BRIDGE, and it answers the card's questions as the app
 * would on a phone where iOS hasn't asked yet (GameHost.swift's answerNotify): the card is due, with the first
 * reminder word for word, and "Not now" turns on quiet reminders.
 */
const REMINDERS_BRIDGE = `
  window.__sent = [];
  window.webkit = { messageHandlers: { pockling: { postMessage(m) {
    window.__sent.push({ cmd: m.cmd, at: m.at, answer: m.answer });
    const choices = { allowed: false, quiet: false, reminders: true, news: false, analytics: true };
    const reply = (value) => setTimeout(() => window.__pockling.emit('answer', { id: m.id, value: { ...choices, ...value } }), 20);
    if (m.cmd === 'notifyOffer') reply({ offer: true, preview: { label: 'Tomorrow at 6 pm, it says:', title: 'Biscuit has a question about dinner', body: 'It is a very small question. It is about dinner.' } });
    else if (m.cmd === 'notifyAnswer') reply(m.answer === 'later' ? { granted: true, allowed: true, quiet: true } : { granted: true, allowed: true });
    else if (m.cmd === 'notifySettings') reply({});
  } } } };
`;

/**
 * The app's bridge for the rating prompt: it keeps each rating ask's moment, each event's name and each link the game
 * opens, and answers the reminders card's question as the app does once the card has been offered (no card now), so
 * happy moments go to the rating.
 */
const RATING_BRIDGE = `
  window.__sent = [];
  window.webkit = { messageHandlers: { pockling: { postMessage(m) {
    window.__sent.push({ cmd: m.cmd, moment: m.cmd === 'review' ? m.at : undefined, name: m.name, url: m.url, t: Date.now() });
    const reply = (value) => setTimeout(() => window.__pockling.emit('answer', { id: m.id, value: { allowed: true, quiet: false, reminders: true, news: false, analytics: true, ...value } }), 20);
    if (m.cmd === 'notifyOffer') reply({ offer: false });
    else if (m.cmd === 'notifySettings') reply({});
  } } } };
`;

const flows = {
  async hatch(d) {
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.hatch`), 'a new game starts with an egg');
    await d.shot('hatch-pick');
    const egg = await d.js(`(() => { const e = T.scene.eggs[2]; return [e.x, e.y]; })()`);
    await d.js(`T.tap(${egg[0]}, ${egg[1]})`);
    assert(await d.js(`!document.getElementById('hatchBtn').disabled`), 'choosing an egg enables the button');
    await d.shot('hatch-chosen');
    await d.js(`T.click('#hatchBtn'); T.ff(2)`);
    assert((await d.js(`T.scene.phase`)) === 'crack', 'the egg moves to centre stage');
    await d.shot('hatch-egg');
    const w = await d.js(`[__game.view.w / 2, __game.view.h * 0.46]`);
    for (let i = 0; i < 3; i++) await d.js(`T.tap(${w[0]}, ${w[1]}); T.ff(0.5)`);
    await d.shot('hatch-cracking');
    for (let i = 0; i < 3; i++) await d.js(`T.tap(${w[0]}, ${w[1]}); T.ff(0.2)`);
    assert((await d.js(`T.scene.phase`)) === 'meet', 'six taps hatch it');
    await d.js(`T.ff(0.3)`);
    await d.shot('hatch-burst');
    await d.js(`T.ff(4.5)`);
    // Make it yours: change a few things, see the pet change, then name it.
    await d.waitFor(`document.getElementById('studioDone')`);
    await d.shot('hatch-studio');
    await d.js(`T.click('[data-palette="lemon"]'); T.click('[data-tab="ears"]'); T.click('[data-ears="bunling"]'); T.click('[data-tab="wings"]'); T.click('[data-wings="yes"]'); T.ff(1.2)`);
    assert(await d.js(`__scenes.hatch.pet.breed.ears.kind === 'long' && __scenes.hatch.pet.breed.wings && __scenes.hatch.pet.coat.name === 'Lemon'`), 'the studio restyles the pet as it goes');
    await d.shot('hatch-studio-changed');
    await d.js(`T.click('#studioDone')`);
    await d.waitFor(`document.getElementById('petName')`);
    assert((await d.js(`document.querySelector('#hatch-top h1').textContent`)).includes('lemon'), 'the name screen says what it is');
    await d.shot('hatch-name');
    await d.js(`document.getElementById('petName').value = 'Biscuit'; T.click('#nameBtn')`);
    await d.waitFor(`T.scene === __scenes.home`);
    assert((await d.js(`T.pet().name`)) === 'Biscuit', 'the name sticks');
    assert((await d.js(`JSON.stringify(__game.state.pet.look)`)) === JSON.stringify({ ears: 'bunling', wings: true, palette: 'lemon' }), 'and so does its look');
    await d.sleep(800);
    await d.js(`T.ff(2)`);
    await d.shot('hatch-home');
    await d.js(`__game.scene.exit?.()`);
    const saved = await d.js(`localStorage.length`);
    assert(saved > 0, 'the pet is saved');
    // It's still there after a reload, and starting over really does.
    await d.js(`__game.ui.on_menu(); __game.ui.hideSheet()`);
    await d.sleep(1000);
    await d.open('web/');
    assert((await d.js(`T.pet().name`)) === 'Biscuit', 'the pet survives a reload');
    assert(await d.js(`T.scene === __scenes.home`), 'a returning player goes straight home');
    await d.js(`__game.ui.on_restartYes()`);
    await d.sleep(600);
    // Starting over reloads the whole page, which takes a while with software GL on a busy machine.
    await d.waitFor(`window.__game && window.__game.scene === window.__scenes.hatch`, 30000);
  },

  async contextloss(d) {
    await d.open('web/?demo=home&breed=kitling&hour=11');
    await d.js(`window.__ext = __game.g.gl.getExtension('WEBGL_lose_context'); __ext.loseContext()`);
    await d.waitFor(`__game.g.lost`, 3000);
    await d.sleep(300);
    await d.js(`__ext.restoreContext()`);
    await d.waitFor(`!__game.g.lost`, 4000);
    await d.sleep(1200);
    await d.js(`T.ff(0.4)`);
    await d.shot('context-restored');
    const before = await d.js(`window.__frames`);
    await d.sleep(1200);
    assert((await d.js(`window.__frames`)) > before, 'frames keep coming after the context comes back');
    await d.js(`__goTo(__scenes.bath); T.ff(0.3); __goTo(__scenes.home); T.ff(0.3)`);
  },

  async home(d) {
    await d.open('web/?demo=home&breed=kitling&hour=11&tummy=40&love=40&fun=40');
    const actorAt = () => d.js(`T.draw(); (() => { const a = __game.pet.anchors; return { nose: a.nose, center: a.center, top: a.top, belly: a.belly }; })()`);
    let at = await actorAt();

    // Boop.
    await d.js(`T.tap(${at.nose[0]}, ${at.nose[1]}); T.ff(0.25)`);
    await d.shot('home-boop');
    await d.js(`T.ff(1.6)`);

    // Stroke the head: love goes up, it purrs.
    const before = await d.js(`T.pet().love`);
    at = await actorAt();
    await d.js(`T.down(${at.top[0]}, ${at.top[1] + 30})`);
    for (let i = 0; i < 36; i++) {
      const x = at.top[0] + Math.sin(i * 0.5) * 60;
      await d.js(`T.move(${x}, ${at.top[1] + 40 + Math.cos(i * 0.5) * 10}); T.ff(0.06)`);
    }
    await d.shot('home-stroke');
    await d.js(`T.up(${at.top[0]}, ${at.top[1] + 30}); T.ff(0.6)`);
    assert((await d.js(`T.pet().love`)) > before, 'stroking raises love');
    await d.js(`T.ff(1.5)`);

    // Tickle.
    at = await actorAt();
    for (let i = 0; i < 6; i++) await d.js(`T.tap(${at.belly[0] + i * 3}, ${at.belly[1]}); T.ff(0.14)`);
    await d.js(`T.ff(0.5)`);
    await d.shot('home-tickle');
    await d.js(`T.ff(3.5)`);

    // Pick it up by a long press, and drop it.
    at = await actorAt();
    await d.js(`T.down(${at.center[0]}, ${at.center[1]}); T.ff(0.1)`);
    await d.sleep(600);
    await d.js(`T.ff(0.55); T.move(${at.center[0] + 30}, ${at.center[1] - 120}); T.ff(0.2); T.move(${at.center[0] + 40}, ${at.center[1] - 240}); T.ff(0.25)`);
    await d.shot('home-carry');
    await d.js(`T.up(${at.center[0] + 40}, ${at.center[1] - 240}); T.ff(0.35)`);
    await d.shot('home-fall');
    await d.js(`T.ff(2.5)`);

    // Food tray, drag a snack to the mouth.
    await d.js(`T.click('[data-action="feed"]')`);
    await d.sleep(500);
    await d.shot('home-tray', { wait: 400 });
    const tummy0 = await d.js(`T.pet().tummy`);
    await d.js(`__game.scene.giveFood('apple'); T.ff(0.5)`);
    await d.shot('home-eat-1');
    await d.js(`T.ff(0.9)`);
    await d.shot('home-eat-2');
    await d.js(`T.ff(4)`);
    assert((await d.js(`T.pet().tummy`)) > tummy0, 'eating fills the tummy');
    await d.js(`document.querySelector('#tray')?.classList.remove('open'); __game.ui.hideTray?.()`);

    // Bedtime.
    await d.js(`__game.state.pet.energy = 20; T.scene.sleep(); T.ff(4)`);
    assert(await d.js(`__game.state.pet.asleep`), 'it goes to bed');
    await d.sleep(700);
    await d.shot('home-asleep');
    await d.js(`T.ff(4)`);
    await d.js(`T.scene.wake(); T.ff(3.5)`);
    assert(!(await d.js(`__game.state.pet.asleep`)), 'it wakes up');
    await d.shot('home-awake');

    // Photo card.
    await d.js(`T.click('[data-action="photo"]')`);
    await d.waitFor(`document.querySelector('#sheet.open, .sheet.open, #sheet canvas, #sheet img')`, 8000).catch(() => {});
    await d.sleep(600);
    await d.shot('home-card', { draw: false });
  },

  async bath(d) {
    await d.open('web/?demo=bath&breed=foxling&hour=15&clean=20');
    const c = await d.js(`T.draw(); __game.pet.anchors.center`);
    assert(await d.js(`T.scene === __scenes.bath`), 'bath scene');
    await d.js(`T.down(${c[0]}, ${c[1]})`);
    for (let i = 0; i < 90; i++) {
      await d.js(`T.move(${c[0] + Math.sin(i * 0.7) * 120}, ${c[1] + Math.cos(i * 0.31) * 80}); T.ff(0.05)`);
      if (i === 40) await d.shot('bath-soap');
    }
    await d.js(`T.up(${c[0]}, ${c[1]}); T.ff(0.3)`);
    await d.shot('bath-foamy');
    const tool1 = await d.js(`T.scene.tool`);
    console.log('  tool after soap:', tool1);
    await d.js(`T.down(${c[0]}, ${c[1] - 150})`);
    for (let i = 0; i < 90; i++) {
      await d.js(`T.move(${c[0] + Math.sin(i * 0.4) * 110}, ${c[1] - 120}); T.ff(0.06)`);
      if (i === 30) await d.shot('bath-shower');
    }
    await d.js(`T.up(${c[0]}, ${c[1]}); T.ff(0.3)`);
    const tool2 = await d.js(`T.scene.tool`);
    console.log('  tool after shower:', tool2);
    await d.js(`T.down(${c[0]}, ${c[1]})`);
    for (let i = 0; i < 90; i++) {
      await d.js(`T.move(${c[0] + Math.sin(i * 0.7) * 120}, ${c[1] + Math.cos(i * 0.31) * 80}); T.ff(0.05)`);
      if (i === 30) await d.shot('bath-towel');
    }
    await d.js(`T.up(${c[0]}, ${c[1]}); T.ff(0.6)`);
    await d.shot('bath-poof');
    await d.js(`T.ff(4)`);
    await d.shot('bath-done');
    await d.sleep(800);
    assert((await d.js(`T.pet().clean`)) > 80, 'the bath cleans it');
  },

  async walk(d) {
    await d.open('web/?demo=walk&breed=puppling&hour=9');
    const { w, h, u } = await d.js(`(() => { const v = __game.view; return { w: v.w, h: v.h, u: v.u }; })()`);
    await d.js(`T.down(${w * 0.86}, ${h * 0.62})`);
    await d.js(`T.ff(1.2)`);
    await d.shot('walk-lead');
    await d.js(`T.ff(10)`);
    await d.shot('walk-along');
    const dist = await d.js(`T.scene.dist`);
    assert(dist > 300 * u, `a held finger walks the pet (went ${dist})`);
    await d.js(`T.ff(30)`);
    await d.shot('walk-further');
    await d.js(`T.up(${w * 0.86}, ${h * 0.62}); T.ff(1)`);
    await d.js(`T.scene.dist = 5000; T.scene.berries = 7; T.click('[data-action="walkHome"]')`);
    await d.sleep(500);
    await d.shot('walk-summary');
    await d.js(`T.click('#walkDone')`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    await d.sleep(700);
    await d.shot('walk-home');
  },

  async fetch(d) {
    await d.open('web/?demo=fetch&breed=cubling&hour=10');
    const { w, h, u } = await d.js(`(() => { const v = __game.view; return { w: v.w, h: v.h, u: v.u }; })()`);
    for (let t = 0; t < 5; t++) {
      await d.js(`T.down(${w / 2}, ${h - 90 * u})`);
      for (let i = 1; i <= 5; i++) {
        await d.js(`T.move(${w / 2 + i * 3}, ${h - 90 * u - i * 70 * u}); (() => { const e = performance.now(); while (performance.now() - e < 8); })()`);
      }
      await d.js(`T.up(${w / 2 + 15}, ${h - 90 * u - 350 * u})`);
      assert((await d.js(`T.scene.phase`)) === 'flying', 'a flick throws the ball');
      await d.js(`T.ff(0.5)`);
      if (t === 0) await d.shot('fetch-fly');
      await d.js(`T.ff(0.8)`);
      if (t === 0) await d.shot('fetch-run');
      for (let k = 0; k < 40 && (await d.js(`T.scene.phase`)) !== 'ready' && (await d.js(`T.scene.phase`)) !== 'over'; k++) {
        await d.js(`T.ff(0.25)`);
        if (t === 0 && k === 8) await d.shot('fetch-return');
      }
      const phase = await d.js(`T.scene.phase`);
      assert(phase === 'ready' || phase === 'over', `the ball comes back (stuck in ${phase})`);
    }
    await d.sleep(500);
    await d.shot('fetch-end');
    assert(await d.js(`T.has('#gameAgain')`), 'the game ends after five throws');
    await d.js(`T.click('#gameHome')`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
  },

  async snack(d) {
    await d.open('web/?demo=snack&breed=drakling&hour=13');
    const w = await d.js(`__game.view.w`);
    for (let i = 0; i < 40; i++) {
      await d.js(`(() => { const s = T.scene; const near = s.items.filter(x => x.kind !== 'bad').sort((a,b) => b.y - a.y)[0]; if (near) s.targetX = near.sx ?? near.x; })(); T.ff(0.4)`);
      if (i === 12) await d.shot('snack-mid');
      if (await d.js(`T.scene.over`)) break;
    }
    await d.js(`T.ff(24)`);
    assert(await d.js(`T.scene.over`), 'the round ends');
    const score = await d.js(`T.scene.score`);
    assert(score > 0, 'catching snacks scores');
    await d.sleep(500);
    await d.shot('snack-end');
    await d.js(`T.click('#gameAgain')`);
    await d.waitFor(`T.scene.t < 1 && !T.scene.over`, 4000);
    void w;
  },

  async hide(d) {
    await d.open('web/?demo=hide&breed=kitling&coat=lilac&hour=16');
    await d.js(`T.ff(0.2)`);
    await d.shot('hide-start');
    for (let round = 0; round < 4; round++) {
      for (let i = 0; i < 60 && (await d.js(`T.scene.phase`)) !== 'seek'; i++) await d.js(`T.ff(0.2)`);
      assert((await d.js(`T.scene.phase`)) === 'seek', 'the pet hides and it is your turn to look');
      if (round === 0) await d.shot('hide-seek');
      // Wrong spot, then the right one.
      const wrong = await d.js(`(() => { const s = T.scene.spots.find(x => x !== T.scene.hidden); return [s.x, s.y - 30]; })()`);
      await d.js(`T.tap(${wrong[0]}, ${wrong[1]}); T.ff(0.3)`);
      if (round === 0) await d.shot('hide-wrong');
      const right = await d.js(`(() => { const s = T.scene.hidden; return [s.x, s.y - 30]; })()`);
      await d.js(`T.tap(${right[0]}, ${right[1]}); T.ff(0.5)`);
      if (round === 0) await d.shot('hide-found');
      assert((await d.js(`T.scene.phase`)) === 'found', 'tapping the right spot finds it');
      await d.js(`T.ff(2)`);
    }
    await d.sleep(500);
    await d.shot('hide-end');
    assert(await d.js(`T.has('#gameAgain')`), 'four rounds and it ends');
  },

  async menus(d) {
    await d.open('web/?demo=home&breed=bunling&hour=18&berries=2000');
    const open = async (action, name) => {
      await d.js(`T.click('[data-action="${action}"]')`);
      await d.sleep(450);
      await d.shot(name, { draw: false });
    };
    await open('menu', 'menu');
    await d.js(`T.click('[data-action="settings"]')`);
    await d.sleep(350);
    await d.shot('menu-settings', { draw: false });
    await d.js(`__game.ui.hideSheet()`);
    await d.sleep(300);
    await d.js(`__game.ui.on_stamps()`);
    await d.sleep(350);
    await d.shot('menu-stamps', { draw: false });
    await d.js(`__game.ui.hideSheet()`);
    await d.sleep(300);
    await d.js(`__game.ui.on_closet(document.body, 'head')`);
    await d.sleep(350);
    await d.shot('menu-closet', { draw: false });
    assert(await d.js(`T.scene.lift.target > 0`), 'the camera moves so the pet stands above the closet');
    await d.js(`__game.ui.hideSheet()`);
    assert((await d.js(`T.scene.lift.target`)) === 0, 'and moves back when the closet closes');
    await d.sleep(300);
    await d.js(`__game.ui.on_rooms()`);
    await d.sleep(350);
    await d.shot('menu-rooms', { draw: false });
    await d.js(`__game.ui.hideSheet()`);
    await d.sleep(300);
    await d.js(`__game.state.pet.outfit.head = 'bow'; __game.state.pet.outfit.face = 'glasses'; __game.state.pet.outfit.neck = 'scarf'; __game.pet.outfit = __game.state.pet.outfit;`);
    await d.sleep(500);
    await d.shot('dressed');
  },

  async moments(d) {
    await d.open('web/?demo=home&breed=kitling&hour=20&days=1');
    await d.js(`__game.actor.play(T.scene.pressGlass()); T.ff(0.55)`);
    await d.shot('moment-glass-0');
    await d.js(`T.ff(0.45)`);
    await d.shot('moment-glass-1');
    await d.js(`T.ff(0.5)`);
    await d.shot('moment-glass-2');
    await d.js(`T.ff(6)`);
    await d.js(`__game.actor.play(T.scene.lickGlass()); T.ff(0.6)`);
    await d.shot('moment-lick-0');
    await d.js(`T.ff(0.3)`);
    await d.shot('moment-lick-1');
    await d.js(`T.ff(0.3)`);
    await d.shot('moment-lick-2');
    await d.js(`T.ff(6)`);
    await d.js(`T.scene.thought = { icon: '🍎', t: 3 }; T.ff(0.3)`);
    await d.shot('moment-thought');
    await d.js(`T.ff(3.3)`);
    for (const [scene, name] of [['dance', 'dance'], ['chaseTail', 'chase'], ['stretch', 'stretch'], ['sneeze', 'sneeze'], ['yawn', 'yawn']]) {
      await d.js(`__game.actor.play(__game.actor.${scene}()); T.ff(0.6)`);
      await d.shot(`moment-${name}-0`);
      await d.js(`T.ff(0.5)`);
      await d.shot(`moment-${name}-1`);
      await d.js(`T.ff(5)`);
    }
    await d.js(`__game.ui.levelUp(5, 40)`);
    await d.sleep(300);
    await d.shot('moment-levelup', { wait: 200 });
    await d.js(`T.scene.grew('kid'); T.ff(2.4)`);
    await d.sleep(400);
    await d.shot('moment-grew');
    await d.js(`T.ff(6)`);
    await d.shot('moment-grown');
  },

  async friend(d) {
    await d.open('web/?demo=walk&breed=bunling&hour=18');
    const { w, h } = await d.js(`(() => { const v = __game.view; return { w: v.w, h: v.h }; })()`);
    await d.js(`T.down(${w * 0.8}, ${h * 0.6}); T.ff(4); T.scene.friendTimer = 0; T.scene.dist = 999; T.ff(0.2)`);
    for (let i = 0; i < 20 && !(await d.js(`T.scene.friend?.met`)); i++) await d.js(`T.ff(0.25)`);
    await d.js(`T.ff(0.3)`);
    await d.shot('friend-meet');
    await d.js(`T.ff(0.7)`);
    await d.shot('friend-love');
    await d.js(`T.up(${w * 0.8}, ${h * 0.6}); __game.fakeHour = 22; T.ff(6)`);
    await d.shot('walk-night');
  },

  async sound(d) {
    await d.open('web/?demo=home&breed=kitling&hour=11&sound=1');
    await d.js(`(() => {
      __audio.unlock();
      const a = __audio;
      const an = a.ctx.createAnalyser();
      an.fftSize = 2048;
      a.master.connect(an);
      const buf = new Float32Array(an.fftSize);
      window.__peak = 0;
      window.__meter = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        for (const v of buf) window.__peak = Math.max(window.__peak, Math.abs(v));
      }, 10);
    })()`);
    // Audio can take a while to start on a busy machine.
    await d.waitFor(`__audio.ctx.state === 'running'`, 20000);
    const names = ['hello', 'happy', 'chirrup', 'sad', 'whine', 'surprise', 'giggle', 'yum', 'yuck', 'yawn', 'ow', 'sniff', 'sneeze', 'burp', 'snore', 'mumble', 'babble', 'boop', 'boing', 'plop', 'thud', 'pop', 'chomp', 'gulp', 'whoosh', 'sparkle', 'chime', 'fanfare', 'coin', 'click', 'camera', 'crack', 'poof', 'bubble', 'soap', 'splash', 'rumble', 'coo', 'trill', 'squeak', 'wee', 'stretchy', 'dizzy', 'stars', 'curious', 'la', 'yay', 'heart', 'step', 'scritch'];
    const results = [];
    for (const name of names) {
      await d.js(`window.__peak = 0; __audio.${name}()`);
      await d.sleep(['fanfare', 'yawn', 'stretchy', 'dizzy'].includes(name) ? 700 : 340);
      results.push([name, await d.js(`window.__peak`)]);
      await d.sleep(120);
    }
    const quiet = results.filter(([, p]) => p < 0.01).map(([n]) => n);
    const loud = results.filter(([, p]) => p > 0.98).map(([n]) => n);
    console.log('  peaks:', results.map(([n, p]) => `${n} ${p.toFixed(2)}`).join(', '));
    assert(!quiet.length, `silent: ${quiet.join(', ')}`);
    if (loud.length) console.log('  near clipping:', loud.join(', '));
    await d.js(`window.__peak = 0; __audio.startMusic('day')`);
    await d.sleep(2500);
    const music = await d.js(`window.__peak`);
    console.log('  music peak:', music.toFixed(3));
    assert(music > 0.005, 'the music box plays');
    await d.js(`__audio.stopMusic(); window.__peak = 0; __audio.purr(true)`);
    await d.sleep(800);
    const purr = await d.js(`window.__peak`);
    await d.js(`__audio.purr(false); window.__peak = 0; __audio.water(true)`);
    await d.sleep(600);
    const water = await d.js(`window.__peak`);
    await d.js(`__audio.water(false)`);
    console.log('  purr peak:', purr.toFixed(3), 'water peak:', water.toFixed(3));
    assert(purr > 0.005 && water > 0.005, 'purr and water make sound');
    // Playing with it makes its sounds: count the calls while stroking, holding, stretching and swinging
    // it, and while it plays by itself.
    const played = await d.js(`(() => {
      window.__calls = {};
      for (const n of ['heart', 'coo', 'squeak', 'wee', 'step', 'la', 'trill', 'scritch', 'yay', 'dizzy', 'stretchy']) {
        const f = __audio[n].bind(__audio);
        __audio[n] = (...args) => { __calls[n] = (__calls[n] ?? 0) + 1; return f(...args); };
      }
      const { actor, pet } = __game;
      T.scene.idleIn = 99;
      let a = pet.anchors;
      const u = a.unit;
      let [cx, cy] = a.center;
      // A long stroke, then a long hold.
      T.down(cx, a.top[1] + 30 * u);
      for (let i = 0; i < 40; i++) { T.move(cx + Math.sin(i * 0.5) * 60 * u, a.top[1] + (40 + Math.cos(i * 0.5) * 10) * u); T.ff(0.08); }
      T.up(cx, a.top[1] + 30 * u); T.ff(1.5);
      T.down(cx, cy); T.ff(3.5); T.up(cx, cy); T.ff(2.5);
      // Pull it sideways until it comes off the floor, swing it about, let go.
      a = pet.anchors; [cx, cy] = a.center;
      T.down(cx, cy); T.ff(0.05); T.move(cx + 12, cy); T.ff(0.05);
      for (let i = 1; i <= 24 && !T.scene.carrying; i++) { T.move(cx + i * 20 * a.unit, cy); T.ff(0.05); }
      const lifted = T.scene.carrying;
      T.move(cx - 200, cy - 150); T.ff(1 / 30); T.move(cx + 200, cy - 150); T.ff(1 / 30);
      T.up(cx + 200, cy - 150); T.ff(3);
      for (const s of ['dance', 'chaseTail', 'scratch', 'stretch', 'celebrate']) { actor.play(actor[s]()); T.ff(3.4); }
      return { lifted, calls: __calls };
    })()`);
    console.log('  sounds while playing:', JSON.stringify(played.calls));
    assert(played.lifted, 'pulling it far enough picks it up');
    const missing = ['heart', 'coo', 'squeak', 'wee', 'step', 'la', 'trill', 'scritch', 'yay', 'dizzy', 'stretchy'].filter((n) => !played.calls[n]);
    assert(!missing.length, `no sound from: ${missing.join(', ')}`);
    assert(played.calls.squeak === 3, 'a stretch squeaks three times as it gets longer');
    // And a whole session with sound on.
    await d.js(`T.scene.giveFood('apple'); T.ff(3)`);
    await d.js(`__goTo(__scenes.bath); T.ff(0.3); T.tap(200, 500); T.ff(0.3)`);
    await d.js(`__goTo(__scenes.walk); T.down(340, 560); T.ff(6); T.up(340, 560)`);
    await d.js(`__goTo(__scenes.snackGame); T.ff(6)`);
    await d.js(`__goTo(__scenes.hideGame); T.ff(5)`);
    await d.js(`__goTo(__scenes.fetchGame); T.ff(1)`);
    await d.js(`__goTo(__scenes.home); T.ff(2); clearInterval(__meter)`);
  },

  async rooms(d) {
    await d.open('web/?demo=home&breed=cubling&hour=14&berries=4000');
    await d.js(`__game.ui.on_rooms()`);
    await d.sleep(300);
    for (const id of ['mint', 'lilac', 'sky', 'sunny', 'night', 'peach']) {
      await d.js(`document.querySelector('[data-action="room"][data-id="${id}"]').click()`);
      await d.sleep(200);
      assert((await d.js(`__game.state.pet.room`)) === id, `room ${id} is in use`);
      await d.js(`__game.ui.hideSheet(); T.scene.idleIn = 99; T.ff(0.4)`);
      await d.shot(`room-${id}`);
      await d.js(`__game.ui.on_rooms()`);
      await d.sleep(150);
    }
  },

  async food(d) {
    await d.open('web/?demo=home&breed=puppling&hour=12&tummy=20&berries=4000');
    const taste = await d.js(`(async () => { const c = await import('./src/catalog.js'); return c.TASTES.puppling; })()`);
    console.log('  puppling tastes:', JSON.stringify(taste));
    const love = Array.isArray(taste.love) ? taste.love[0] : taste.love;
    await d.js(`T.scene.idleIn = 99; __game.state.foodsTried = []; T.scene.giveFood('${taste.hate}'); T.ff(0.7)`);
    await d.shot('food-hate-0');
    await d.js(`T.ff(0.8)`);
    await d.shot('food-hate-1');
    await d.js(`T.ff(4)`);
    await d.js(`T.scene.idleIn = 99; T.scene.giveFood('${love}'); T.ff(0.7)`);
    await d.shot('food-love-0');
    await d.js(`T.ff(0.9)`);
    await d.shot('food-love-1');
    await d.js(`T.ff(0.9)`);
    await d.shot('food-love-2');
    await d.js(`T.ff(5)`);
    await d.js(`__game.state.pet.tummy = 100; T.scene.idleIn = 99; T.scene.giveFood('apple'); T.ff(0.6)`);
    await d.shot('food-full');
    await d.js(`T.ff(3); __game.state.pet.bathDirt = 1; T.ff(3)`);
    await d.shot('home-muddy');
  },

  async talk(d) {
    await d.open('web/?demo=home&breed=puppling&hour=12');
    // Headless Chrome has no microphone: feed it a voice-like tone that starts and stops.
    await d.js(`(() => {
      __audio.unlock();
      const ctx = __audio.ctx;
      const dest = ctx.createMediaStreamDestination();
      const osc = ctx.createOscillator();
      osc.frequency.value = 220;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(dest);
      osc.start();
      window.__voice = (on) => { gain.gain.value = on ? 0.5 : 0; };
      navigator.mediaDevices.getUserMedia = async () => dest.stream;
    })()`);
    await d.js(`T.click('[data-action="talk"]')`);
    await d.waitFor(`__talk.state === 'listening'`, 5000);
    await d.js(`T.ff(0.6)`);
    await d.shot('talk-listening');
    await d.sleep(800);
    await d.js(`__voice(true)`);
    await d.waitFor(`__talk.state === 'hearing'`, 5000);
    await d.sleep(1200);
    await d.js(`T.ff(0.4)`);
    await d.shot('talk-hearing');
    await d.js(`__voice(false)`);
    await d.waitFor(`__talk.state === 'speaking'`, 5000);
    await d.sleep(200);
    await d.js(`T.ff(0.2)`);
    await d.shot('talk-speaking');
    // The loudest the lips get while it speaks: one reading can land in a pause on a busy machine.
    const level = await d.js(`new Promise((done) => {
      let top = __talk.level;
      const t0 = Date.now();
      const look = () => {
        top = Math.max(top, __talk.level);
        if (__talk.state !== 'speaking' || Date.now() - t0 > 3000) done(top);
        else setTimeout(look, 30);
      };
      look();
    })`);
    console.log('  lip sync level while speaking:', level);
    assert(level > 0.02, 'the mouth moves with the voice');
    await d.waitFor(`__talk.state === 'listening'`, 8000);
    await d.js(`T.click('[data-action="talk"]')`);
    assert((await d.js(`__talk.state`)) === 'off', 'talk mode turns off');
  },

  // In the app, a pet with a look of its own gets the widget's pictures and its stickers for Messages painted
  // and sent, once, and again after a Makeover, though the game saves every second (in 1.4 each save put a
  // Makeover's pictures off again, until the app had been away and back).
  async app(d) {
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.hatch`), 'no pet yet: the eggs');
    await d.js(`(async () => {
      const { adopt, newGame } = await import('./src/state.js');
      const s = newGame();
      adopt(s, { breed: 'kitling', coat: 'peach', name: 'Pip', seed: 77, look: { ears: 'bunling', palette: 'hue:300', wings: true } }, Date.now());
      // Into the game's own state, which it saves as the page goes.
      __game.state.pet = s.pet;
    })()`);
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.home && T.pet().name === 'Pip'`), 'the pet is home');
    await d.waitFor(`__sent.some((m) => m.cmd === 'petArt')`, 20000);
    await d.waitFor(`__sent.some((m) => m.cmd === 'stickers')`, 30000);
    const saves = await d.js(`__sent.filter((m) => m.cmd === 'save').length`);
    assert(saves >= 4, `the game kept saving meanwhile (${saves} saves)`);
    const st = await d.js(`__sent.find((m) => m.cmd === 'stickers').stickers`);
    assert(/^s[0-9a-z]{1,14}$/.test(st.key), `the sticker set's key fits the app's check (${st.key})`);
    assert(st.items.length === 9 && st.items.every((i) => /^[0-9]{2}-[a-z]{1,16}$/.test(i.id) && i.size > 1000 && i.size < (500000 * 4) / 3), `nine stickers the app will keep: ${JSON.stringify(st.items)}`);
    // From here as on a phone: the frames held (software GL here ticks less often than a phone does) and a save
    // every second, as a phone's once-a-second tick makes.
    await d.js(`(async () => { const { save } = await import('./src/game.js'); window.__hold = true; setInterval(() => save(), 1000); })()`);
    const painted = `__sent.filter((m) => m.cmd === 'stickers' || m.cmd === 'petArt').length`;
    const n = await d.js(painted);
    await d.sleep(5000);
    assert((await d.js(painted)) === n, 'painted only once');
    // A Makeover: both painted again for the new look, though the saves go on.
    await d.js(`(async () => { const { save } = await import('./src/game.js'); __game.state.pet.look = { ears: 'foxling', palette: 'hue:120' }; save(true); })()`);
    await d.waitFor(`__sent.filter((m) => m.cmd === 'petArt').length === 2`, 15000);
    await d.waitFor(`__sent.filter((m) => m.cmd === 'stickers').length === 2`, 25000);
    const keys = await d.js(`__sent.filter((m) => m.cmd === 'stickers').map((m) => m.stickers.key)`);
    assert(keys[0] !== keys[1], 'a new set of stickers for the new look');
  },

  // The reminders card (Football Kick 1.3's pattern): in the very launch the pet hatched in, the first game that
  // ends well brings it, saying where (notif_card's "first_day"), with the first reminder word for word and what
  // "Not now" does. "Not now" goes to the app, which turns on quiet reminders.
  async reminders(d) {
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.hatch`), 'a new game starts with an egg');
    const egg = await d.js(`(() => { const e = T.scene.eggs[0]; return [e.x, e.y]; })()`);
    await d.js(`T.tap(${egg[0]}, ${egg[1]}); T.click('#hatchBtn'); T.ff(2)`);
    const w = await d.js(`[__game.view.w / 2, __game.view.h * 0.46]`);
    for (let i = 0; i < 6; i++) await d.js(`T.tap(${w[0]}, ${w[1]}); T.ff(0.3)`);
    await d.js(`T.ff(5)`);
    await d.waitFor(`document.getElementById('studioDone')`);
    await d.js(`T.click('#studioDone')`);
    await d.waitFor(`document.getElementById('petName')`);
    await d.js(`document.getElementById('petName').value = 'Biscuit'; T.click('#nameBtn')`);
    await d.waitFor(`T.scene === __scenes.home`);
    await d.js(`T.ff(2)`);
    assert(await d.js(`__game.state.pet.born > Date.now() - 600000`), 'the pet hatched just now, in this launch');
    assert(!(await d.js(`__sent.some((m) => m.cmd === 'notifyOffer')`)), 'no card before a game');
    // A snack that ends well, then home.
    await d.js(`(async () => {
      const { goTo, roundDone } = await import('./src/game.js');
      goTo(__scenes.snackGame);
      T.ff(0.5);
      roundDone();
      goTo(__scenes.home);
      T.ff(0.5);
    })()`);
    await d.waitFor(`document.querySelector('#banners .banner')`, 20000);
    const offer = await d.js(`__sent.find((m) => m.cmd === 'notifyOffer')`);
    assert(offer && offer.at === 'first_day', `the card asks the app, saying where (${JSON.stringify(offer)})`);
    const card = await d.js(`document.querySelector('#banners .banner').innerText`);
    assert(card.includes('Can Biscuit say hello?'), 'the card is about the pet');
    assert(card.includes('Tomorrow at 6 pm, it says:') && card.includes('Biscuit has a question about dinner'), 'it shows the first reminder word for word');
    assert(card.includes("they'll arrive quietly in Notification Center"), 'it says what Not now does');
    assert(!/free|price|sale|\$/i.test(card), 'no price words');
    await d.js(`T.ff(0.6)`);
    await d.shot('reminders-card', { draw: false });
    await d.js(`T.click('#banners [data-answer="later"]')`);
    await d.waitFor(`__sent.some((m) => m.cmd === 'notifyAnswer')`, 4000);
    assert((await d.js(`__sent.find((m) => m.cmd === 'notifyAnswer').answer`)) === 'later', 'Not now goes to the app');
    await d.waitFor(`/Notification Center/.test(document.getElementById('live').textContent)`, 4000);
    await d.shot('reminders-quiet', { draw: false });
  },

  // The app's rating prompt (game.js): a pet that grows up in the bath comes home a Kid with its banner, and the ask
  // waits until every card is closed (a love level card came too), goes once, and the day's later happy moments
  // don't ask again. Settings' Rate row is counted (rate_tap) and opens the write-a-review page.
  async rating(d) {
    await d.open('web/');
    // A Foxling hatched four days ago, a Baby on its last day as one (today's first care makes it a Kid), 3 xp short
    // of love level 2 (a bath gives 6), whose last stamp was yesterday's: today's keeps a streak going.
    await d.js(`(async () => {
      const { adopt, newGame, xpForLevel } = await import('./src/state.js');
      const { dayNumber } = await import('./src/util.js');
      const day = 86400000;
      const s = newGame();
      adopt(s, { breed: 'foxling', coat: 'arctic', name: 'Biscuit', seed: 9 }, Date.now() - 4 * day);
      Object.assign(s.pet, { careDays: 1, lastCareDay: dayNumber(Date.now() - day), xp: xpForLevel(2) - 3, lastTick: Date.now() });
      // Into the game's own state, which it saves as the page goes.
      Object.assign(__game.state, { pet: s.pet, lastVisit: dayNumber(Date.now() - day), streak: 1, stamps: [{ day: dayNumber(Date.now() - day), sticker: '🌟' }] });
    })()`);
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.home && __game.pet.stage.id === 'baby'`), 'the Baby is home');
    await d.waitFor(`/A new day/.test(document.querySelector('#banners')?.innerText)`, 5000);
    await d.js(`T.click('#banners [data-close]')`);
    // The bath, to the end: finishBath, then home.
    await d.js(`__goTo(__scenes.bath); T.ff(0.5); T.scene.finish(); T.ff(5)`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    await d.js(`T.ff(2)`);
    await d.waitFor(`/grew!/.test(document.querySelector('#banners')?.innerText)`, 4000);
    assert(await d.js(`__game.pet.stage.id === 'kid'`), 'it came home a Kid');
    assert((await d.js(`__sent.filter((m) => m.cmd === 'track' && m.name === 'grow').length`)) === 1, 'the growth is counted once');
    const cards = await d.js(`[...document.querySelectorAll('#banners h2')].map((h) => h.textContent)`);
    assert(cards.length === 2 && /Love level 2/.test(cards[0]) && /Biscuit grew!/.test(cards[1]), `the love level card and the growth's: ${JSON.stringify(cards)}`);
    await d.shot('rating-grew', { draw: false });
    const asks = `__sent.filter((m) => m.cmd === 'review')`;
    await d.js(`[...document.querySelectorAll('#banners .banner-wrap')].find((w) => /grew!/.test(w.innerText)).querySelector('[data-close]').click()`);
    await d.sleep(2500);
    assert((await d.js(`${asks}.length`)) === 0, 'no ask while the love level card is up');
    await d.js(`T.click('#banners [data-close]')`);
    await d.waitFor(`${asks}.length`, 5000);
    assert((await d.js(`${asks}[0].moment`)) === 'grew', 'then the ask, for growing up');
    // Another game that ends well today: the day's ask has gone.
    await d.js(`(async () => {
      const { goTo, roundDone } = await import('./src/game.js');
      goTo(__scenes.snackGame);
      T.ff(0.5);
      roundDone();
      goTo(__scenes.home);
      T.ff(0.5);
    })()`);
    await d.sleep(3500);
    assert((await d.js(`${asks}.length`)) === 1, 'one ask a day');
    // Settings' Rate row.
    await d.js(`T.click('[data-action="menu"]')`);
    await d.sleep(300);
    await d.js(`T.click('[data-action="settings"]')`);
    await d.sleep(300);
    await d.js(`T.click('[data-action="rate"]')`);
    assert(await d.js(`__sent.some((m) => m.cmd === 'track' && m.name === 'rate_tap')`), 'the Rate row is counted');
    assert((await d.js(`__sent.find((m) => m.cmd === 'open')?.url`)) === 'https://apps.apple.com/app/id6829163472?action=write-review', 'and opens the write-a-review page');
  },

  // The rating prompt in an app left open overnight: never on the day the pet hatched, but the next day's kept streak
  // asks, though the launch is the one it hatched in (game.js goes by the calendar). An ask that couldn't go (the menu
  // stayed open) doesn't count as asked.
  async overnight(d) {
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.hatch`), 'a new game starts with an egg');
    const egg = await d.js(`(() => { const e = T.scene.eggs[0]; return [e.x, e.y]; })()`);
    await d.js(`T.tap(${egg[0]}, ${egg[1]}); T.click('#hatchBtn'); T.ff(2)`);
    const w = await d.js(`[__game.view.w / 2, __game.view.h * 0.46]`);
    for (let i = 0; i < 6; i++) await d.js(`T.tap(${w[0]}, ${w[1]}); T.ff(0.3)`);
    await d.js(`T.ff(5)`);
    await d.waitFor(`document.getElementById('studioDone')`);
    await d.js(`T.click('#studioDone')`);
    await d.waitFor(`document.getElementById('petName')`);
    await d.js(`document.getElementById('petName').value = 'Biscuit'; T.click('#nameBtn')`);
    await d.waitFor(`T.scene === __scenes.home`);
    await d.js(`T.ff(2)`);
    const wake = `document.dispatchEvent(new Event('visibilitychange'))`;
    const happyRound = `(async () => {
      const { goTo, roundDone } = await import('./src/game.js');
      goTo(__scenes.snackGame);
      T.ff(0.5);
      roundDone();
      goTo(__scenes.home);
      T.ff(0.5);
    })()`;
    const asks = `__sent.filter((m) => m.cmd === 'review')`;
    // The first stamp, as the app coming back to the front gives it, then a game that ends well: no ask today.
    await d.js(wake);
    await d.waitFor(`/Your first stamp/.test(document.querySelector('#banners')?.innerText)`, 4000);
    await d.js(`T.click('#banners [data-close]')`);
    await d.js(happyRound);
    await d.waitFor(`__sent.some((m) => m.cmd === 'notifyOffer')`, 5000);
    await d.sleep(3000);
    assert((await d.js(`${asks}.length`)) === 0, 'no ask on the day it hatched');
    // The next morning, in the same launch: the second stamp in a row.
    await d.js(`__game.fakeNow = Date.now() + 86400000; ${wake}`);
    await d.waitFor(`/A new day/.test(document.querySelector('#banners')?.innerText)`, 4000);
    await d.js(`T.click('#banners [data-close]')`);
    // A game that ends well, and the menu opened at once and left open: the ask gives up after its 14 seconds.
    await d.js(happyRound);
    await d.js(`T.click('[data-action="menu"]')`);
    await d.sleep(17000);
    assert((await d.js(`${asks}.length`)) === 0, 'no ask over the menu');
    await d.js(`__game.ui.hideSheet()`);
    await d.sleep(1500);
    assert((await d.js(`${asks}.length`)) === 0, 'the ask that gave up stays given up');
    // The next game that ends well asks.
    await d.js(happyRound);
    await d.waitFor(`${asks}.length`, 6000);
    assert((await d.js(`${asks}[0].moment`)) === 'streak', 'the next day\'s kept streak asks');
  },

  // A tapped reminder or a pockling:// link (ios/Pockling/PetLinks.swift) tells the game to show the pet.
  async links(d) {
    await d.open('web/');
    assert(await d.js(`T.scene === __scenes.hatch`), 'no pet yet: the eggs');
    await d.js(`window.__pockling.emit('open', { to: 'pet' }); window.__pockling.emit('open', { to: 'makeover' })`);
    await d.sleep(1000);
    assert(await d.js(`T.scene === __scenes.hatch && T.scene.phase === 'pick'`), 'before hatching, a link leaves the eggs where they are');

    // A friend's visit link while choosing an egg (pockling://visit, or a new # in a running tab): the friend's pet,
    // and "Hatch your own" brings the eggs back. Mid-hatch, a visit waits.
    const code = await d.js(`(async () => {
      const { adopt, newGame } = await import('./src/state.js');
      const { visitCode } = await import('./src/visit.js');
      const s = newGame();
      adopt(s, { breed: 'foxling', coat: 'arctic', name: 'Biscuit', seed: 9 }, Date.now());
      return visitCode(s.pet);
    })()`);
    await d.js(`window.__pockling.emit('open', { to: 'visit', code: '${code}' })`);
    await d.waitFor(`T.scene === __scenes.visit`, 4000);
    assert(await d.js(`document.querySelector('#hatch-top h1').textContent.includes('Biscuit')`), 'a visit link from the eggs shows the friend\'s pet');
    await d.js(`T.click('#visitHatch')`);
    await d.waitFor(`T.scene === __scenes.hatch && T.scene.phase === 'pick'`, 4000);
    await d.js(`location.hash = '#visit=${code}'`);
    await d.waitFor(`T.scene === __scenes.visit`, 4000);
    await d.js(`T.click('#visitHatch')`);
    await d.waitFor(`T.scene === __scenes.hatch && T.scene.phase === 'pick'`, 4000);
    const egg = await d.js(`(() => { const e = T.scene.eggs[1]; return [e.x, e.y]; })()`);
    await d.js(`T.tap(${egg[0]}, ${egg[1]}); T.click('#hatchBtn'); T.ff(2)`);
    assert((await d.js(`T.scene.phase`)) === 'crack', 'the egg is cracking');
    await d.js(`window.__pockling.emit('open', { to: 'visit', code: '${code}' })`);
    await d.sleep(600);
    assert(await d.js(`T.scene === __scenes.hatch`), 'mid-hatch, a visit link waits');
    await d.js(`window.__pockling.emit('open', { to: 'makeover' })`);
    await d.sleep(1000);
    assert(await d.js(`T.scene === __scenes.hatch && T.scene.phase === 'crack'`), 'and so does a Makeover link');

    // The day's stamp card is home's: a visit link takes it along, and "Back to …" brings it back. One that comes
    // while the game is at the friend's pet (the app back in front, or a launch's card 0.9 seconds in, after the visit
    // link that opened the app) waits for home.
    const card = `document.querySelector('#banners')?.innerText ?? ''`;
    await d.js(`(async () => {
      const { adopt, newGame } = await import('./src/state.js');
      const s = newGame();
      adopt(s, { breed: 'kitling', coat: 'peach', name: 'Pip', seed: 77 }, Date.now());
      // Into the game's own state, which it saves as the page goes.
      __game.state.pet = s.pet;
    })()`);
    await d.open('web/');
    await d.waitFor(`/Your first stamp/.test(${card})`, 4000);
    await d.js(`window.__pockling.emit('open', { to: 'visit', code: '${code}' })`);
    await d.waitFor(`T.scene === __scenes.visit`, 4000);
    await d.js(`T.ff(0.5)`);
    assert(await d.js(`!document.querySelector('#banners .banner')`), 'the stamp card goes with home');
    await d.shot('link-visit-card');
    await d.js(`T.click('#visitHome')`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    assert(await d.js(`/Your first stamp/.test(${card})`), 'and comes back with it');
    await d.js(`T.click('#banners [data-close]')`);
    await d.js(`window.__pockling.emit('open', { to: 'visit', code: '${code}' })`);
    await d.waitFor(`T.scene === __scenes.visit`, 4000);
    await d.js(`__game.fakeNow = Date.now() + 86400000; document.dispatchEvent(new Event('visibilitychange'))`);
    await d.sleep(300);
    assert(await d.js(`!document.querySelector('#banners .banner')`), 'the next day\'s card waits at the friend\'s pet');
    await d.js(`T.click('#visitHome')`);
    await d.waitFor(`/A new day/.test(${card})`, 4000);
    await d.js(`T.click('#banners [data-close]')`);
    await d.js(`__game.state.lastVisit -= 2; __game.fakeNow = null`);
    await d.open('web/', 0);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    await d.js(`window.__pockling.emit('open', { to: 'visit', code: '${code}' })`);
    await d.waitFor(`T.scene === __scenes.visit`, 4000);
    await d.sleep(1500);
    assert(await d.js(`!document.querySelector('#banners .banner')`), 'a launch\'s card waits for home');
    await d.js(`T.click('#visitHome')`);
    await d.waitFor(`/A new day/.test(${card})`, 4000);

    await d.open('web/?demo=home&breed=puppling&hour=18');
    await d.js(`T.click('[data-action="menu"]')`);
    await d.sleep(450);
    assert(await d.js(`Boolean(document.getElementById('sheet-wrap'))`), 'the menu opens');
    await d.js(`window.__pockling.emit('open', { to: 'pet' })`);
    await d.sleep(400);
    assert(await d.js(`!document.getElementById('sheet-wrap') && T.scene === __scenes.home`), 'a link closes the menu, at home');

    await d.js(`__goTo(__scenes.bath); T.ff(0.5)`);
    assert(await d.js(`T.scene === __scenes.bath`), 'in the bath');
    await d.js(`window.__pockling.emit('open', { to: 'firstsnow' })`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    await d.js(`T.ff(0.8)`);
    await d.shot('link-home');

    // The "Make Your Own Pet" event's link (pockling://makeover): the studio, as the menu's Makeover opens it, from
    // home (a menu closes) or by way of home from anywhere else. In the studio already, it stays as it is.
    await d.js(`__game.ui.hideSheet(); T.click('[data-action="menu"]')`);
    await d.sleep(450);
    await d.js(`window.__pockling.emit('open', { to: 'makeover' })`);
    await d.waitFor(`T.scene === __scenes.makeover && document.getElementById('studioDone')`, 4000);
    assert(await d.js(`!document.getElementById('sheet-wrap')`), 'a Makeover link closes the menu and opens the studio');
    await d.js(`T.ff(1)`);
    await d.shot('link-makeover');
    await d.js(`window.__pockling.emit('open', { to: 'makeover' })`);
    await d.sleep(1200);
    assert(await d.js(`T.scene === __scenes.makeover && Boolean(document.getElementById('studioDone'))`), 'in the studio, another leaves it be');
    await d.js(`T.click('#studioDone')`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    await d.js(`__goTo(__scenes.walk); T.ff(0.5)`);
    await d.js(`window.__pockling.emit('open', { to: 'makeover' })`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
    await d.waitFor(`T.scene === __scenes.makeover && document.getElementById('studioDone')`, 4000);
    await d.js(`T.click('#studioDone')`);
    await d.waitFor(`T.scene === __scenes.home`, 4000);
  },

  // The website's App Store links (web/src/appstore.js): the Snow Festival's custom product page from 15 December to
  // 14 January by the player's own calendar, the plain campaign link on other days, decided as a link is used: the
  // menu's "Get the app", "Get Pockling for iPhone" at a friend's pet, and the guide's.
  async storelinks(d) {
    const { FESTIVAL_LINK, WEB_LINK, appStoreLink } = await import('../web/src/appstore.js');
    const festival = new Date(2026, 11, 20, 12).getTime();
    const november = new Date(2026, 10, 20, 12).getTime();
    await d.open('web/?demo=home&breed=puppling&hour=12');
    await d.js(`window.open = (url) => { window.__opened = url; }`);
    const tap = (now, sel) => d.js(`(() => { __game.fakeNow = ${now}; window.__opened = null; T.click('${sel}'); return window.__opened; })()`);
    await d.js(`T.click('[data-action="menu"]')`);
    await d.sleep(450);
    assert((await tap(november, '[data-action="getApp"]')) === WEB_LINK, 'the menu\'s Get the app on a November day');
    assert((await tap(festival, '[data-action="getApp"]')) === FESTIVAL_LINK, 'and during the Snow Festival, in the same menu');
    const code = await d.js(`(async () => {
      const { adopt, newGame } = await import('./src/state.js');
      const { visitCode } = await import('./src/visit.js');
      const s = newGame();
      adopt(s, { breed: 'foxling', coat: 'arctic', name: 'Biscuit', seed: 9 }, Date.now());
      return visitCode(s.pet);
    })()`);
    await d.js(`__game.ui.hideSheet(); location.hash = '#visit=${code}'`);
    await d.waitFor(`T.scene === __scenes.visit && document.getElementById('visitApp')`, 4000);
    assert((await tap(festival, '#visitApp')) === FESTIVAL_LINK, 'Get Pockling for iPhone during the festival');
    assert((await tap(november, '#visitApp')) === WEB_LINK, 'and on other days');
    // The guide: the plain link as written, then set by the reader's date as the page loads and as a link is used.
    await d.rawOpen('web/guide/');
    const hrefs = `[...document.querySelectorAll('a[data-app-store]')].map((a) => a.href)`;
    await d.waitFor(`document.readyState === 'complete' && ${hrefs}.length === 2`, 8000);
    await d.sleep(300);
    const today = appStoreLink(Date.now());
    assert((await d.js(hrefs)).every((h) => h === today), `the guide's links for today: ${today}`);
    const use = (now, type) => d.js(`(() => {
      Date.now = () => ${now};
      document.querySelector('a[data-app-store]').dispatchEvent(new Event('${type}', { bubbles: true }));
      return ${hrefs};
    })()`);
    assert((await use(festival, 'pointerdown')).every((h) => h === FESTIVAL_LINK), 'a guide left open into the festival switches as a link is touched');
    assert((await use(november, 'focusin')).every((h) => h === WEB_LINK), 'and back, as one is focused');
  },
};

/**
 * Every main screen at a size. With a fold, as the iPhone Duo's app reports its crease (web/src/fold.js), each
 * pet has to stay clear of it: on its own page held like a book, wholly below it standing like a laptop.
 */
async function layout(d, tag, fold = null) {
  const scenes = [['home', 'breed=kitling&hour=11'], ['home', 'breed=bunling&hour=21&room=night'], ['bath', 'breed=foxling&hour=15'], ['walk', 'breed=puppling&hour=9'], ['fetch', 'breed=cubling&hour=10'], ['snack', 'breed=drakling&hour=13'], ['hide', 'breed=kitling&hour=16']];
  // On the Duo, the tallest and the widest pets too.
  if (fold) scenes.push(['home', 'breed=bunling&hour=11'], ['home', 'breed=puppling&hour=11'], ['bath', 'breed=bunling&hour=15'], ['snack', 'breed=puppling&hour=13']);
  for (const [scene, q] of scenes) {
    await d.open(`web/?demo=${scene}&${q}`, 2200);
    if (fold) await d.js(`window.__pockling.emit('fold', ${JSON.stringify(fold)})`);
    await d.js(`T.ff(0.4)`);
    if (fold) {
      const clear = await d.js(`(async () => {
        const { reachOf } = await import('./src/fold.js');
        const g = __game, c = g.view.crease, a = g.actor;
        const r = reachOf(g.state.pet.breed);
        const s = a.scale * (g.scene.view ?? g.view).u;
        if (!c) return 'no crease';
        if (c.vertical) return a.x + r.side * s <= c.a + 1 && a.x - r.side * s >= -1 ? true : 'on the crease at x ' + Math.round(a.x);
        return a.y - r.up * s >= c.b - 1 ? true : 'on the crease at y ' + Math.round(a.y - r.up * s);
      })()`);
      assert(clear === true, `${tag} ${scene} ${q}: ${clear}`);
    }
    await d.shot(`${tag}-${scene}${q.includes('night') ? '-night' : ''}${fold ? `-${q.split('&')[0].split('=')[1]}` : ''}`);
  }
  await d.open('web/', 1500);
  if (fold) await d.js(`window.__pockling.emit('fold', ${JSON.stringify(fold)})`);
  await d.shot(`${tag}-hatch`);
}
const SIZES = { small: [320, 568], tablet: [820, 1180], wide: [844, 390], ipadwide: [1180, 820] };
for (const [tag, [width, height]] of Object.entries(SIZES)) {
  flows[`layout-${tag}`] = (d) => layout(d, tag);
  flows[`layout-${tag}`].size = { width, height };
}
// The iPhone Duo (points, as its simulator reports them): open like a book, standing like a laptop, and closed.
const DUO = {
  'duo-book': [951, 669, { y: 475.5, vertical: true, start: 455.5, end: 495.5 }],
  'duo-laptop': [669, 951, { y: 475.5, vertical: false, start: 455.5, end: 495.5 }],
  'duo-closed': [466, 678, null],
};
for (const [tag, [width, height, fold]] of Object.entries(DUO)) {
  flows[`layout-${tag}`] = (d) => layout(d, tag, fold);
  flows[`layout-${tag}`].size = { width, height, safe: [0, 34] };
}

/**
 * On an open iPhone Duo, the moments that move the pet furthest stay off the crease too, for every kind:
 * its face on the glass and the lick (held like a book, on its page; standing like a laptop, up on the
 * glass's half), and in hide-and-seek, found behind each hiding place.
 */
async function duoMoments(d, tag, fold) {
  const breeds = ['kitling', 'bunling', 'puppling', 'cubling', 'foxling', 'drakling'];
  const check = `(async () => {
    const { reachOf, SWAY, CREASE_GAP } = await import('./src/fold.js');
    const g = __game, c = g.view.crease, a = g.actor, r = reachOf(g.state.pet.breed);
    const s = a.scale * g.view.u;
    if (c.vertical) {
      const half = r.side * SWAY * s;
      return a.x + half <= c.a + 1 || a.x - half >= c.b - 1 ? true : 'x ' + Math.round(a.x - half) + '..' + Math.round(a.x + half);
    }
    // Feet above the crease, up on the glass's half, or the whole pet below it.
    return a.y <= c.a - CREASE_GAP + 1 || a.y - r.up * SWAY * s >= c.b + CREASE_GAP - 1 ? true : 'y ' + Math.round(a.y);
  })()`;
  // The game's own frames stop, so time only moves with T.ff: on a busy machine they'd move the animation on
  // between the steps below.
  for (const breed of breeds) {
    await d.open(`web/?demo=home&breed=${breed}&hour=11`, 1500);
    await d.js(`window.__hold = true; window.__pockling.emit('fold', ${JSON.stringify(fold)})`);
    for (const moment of ['pressGlass', 'lickGlass']) {
      await d.js(`T.ff(0.2); T.scene.idleIn = 1e9; __game.actor.stop(); __game.actor.relax(); __game.actor.x = T.scene.layout ? __game.view.stage.cx : __game.actor.x; __game.actor.y = __game.view.floorY; __game.actor.scale = 1; __game.actor.play(T.scene.${moment}())`);
      // Up to the glass (moving there may cross), then held there: every step of that has to be clear.
      await d.js(`T.ff(${moment === 'pressGlass' ? 0.8 : 0.45})`);
      for (let i = 0; i < 6; i++) {
        const ok = await d.js(check);
        assert(ok === true, `${tag} ${breed} ${moment}: on the crease, ${ok}`);
        await d.js('T.ff(0.1)');
      }
      // Back down, ready for the next.
      await d.js('T.ff(2)');
    }
  }
  for (const breed of ['bunling', 'puppling', 'foxling']) {
    await d.open(`web/?demo=hide&breed=${breed}&hour=16`, 1500);
    await d.js(`window.__hold = true; window.__pockling.emit('fold', ${JSON.stringify(fold)})`);
    for (let spot = 0; spot < 5; spot++) {
      await d.js(`(() => {
        const s = T.scene;
        s.round = 0;
        s.phase = 'seek';
        s.lastSpot = null;
        const spot = s.spots[${spot}];
        s.spots.forEach((x) => { x.picked = x === spot; });
        s.hidden = spot;
        __game.actor.x = spot.x;
        __game.actor.y = spot.y - 2 * __game.view.u;
        __game.actor.scale = 0.5;
        s.hiddenScale = 0.5;
        s.found(spot);
        T.ff(1.0);
      })()`);
      const ok = await d.js(check);
      assert(ok === true, `${tag} ${breed} found behind spot ${spot}: on the crease, ${ok}`);
      const on = await d.js(`__game.actor.y <= __game.view.h + 1`);
      assert(on, `${tag} ${breed} found behind spot ${spot}: off the bottom of the screen`);
      await d.js(`T.scene.startRound()`);
    }
  }
}
flows.app.init = APP_BRIDGE;
flows.reminders.init = REMINDERS_BRIDGE;
flows.rating.init = RATING_BRIDGE;
flows.overnight.init = RATING_BRIDGE;
for (const tag of ['duo-book', 'duo-laptop']) {
  const [width, height, fold] = DUO[tag];
  flows[`moments-${tag}`] = (d) => duoMoments(d, tag, fold);
  flows[`moments-${tag}`].size = { width, height, safe: [0, 34] };
}

const names = process.argv.slice(2);
const chosen = names.length ? names : Object.keys(flows);
let failed = 0;
for (const name of chosen) {
  process.stdout.write(`${name}\n`);
  const t0 = Date.now();
  try {
    await drive({ media: name === 'talk', ...(flows[name].size ?? {}), ...(flows[name].init ? { init: flows[name].init } : {}) }, flows[name]);
    console.log(`  ok (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  } catch (e) {
    failed += 1;
    console.log(`  ${e.message}`);
  }
}
console.log(failed ? `${failed} of ${chosen.length} flows failed` : `all ${chosen.length} flows passed`);
process.exit(failed ? 1 : 0);
