// Everything drawn in HTML over the stage: top bar, need rings, dock, food tray and menus. Scenes
// switch modes with show(); menus are sheets that slide up. Buttons use data-action, handled in one place.
import { APP_STORE, appStoreLink } from '../appstore.js';
import { audio } from '../audio.js';
import { BREEDS, FOODS, FOOD_IDS, OUTFITS, OUTFIT_IDS, ROOMS, ROOM_IDS, coatOf } from '../catalog.js';
import { applySettings, askForRatingNicely, celebrate, defineRoomArt, did, game, grewUpAndCheered, owing, save } from '../game.js';
import { foodThumb } from '../bake/food.js';
import { OUTFIT_ART } from '../bake/outfits.js';
import { festivalNow, festivalSettings, festivalSoon, festivalState, walkFlakesLeft, windowFlakeDue } from '../festival.js';
import { allowNotificationBanners, answerNotificationOffer, canOfferNotifications, clearSave, haptic, isNative, notifySettings, openLink, openNotificationSettings, setNotifySetting, shareLink, track } from '../platform.js';
import { visitLink } from '../visit.js';
import { ageDays, buyOutfit, buyRoom, levelOf, levelProgress, mood, stageOf, tasteOf, trait, useRoom, wear } from '../state.js';
import { dayNumber } from '../util.js';
import { bookUi } from './book.js';

const root = () => document.getElementById('ui');
const $ = (sel) => root().querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const WANTS = { hungry: 'feed', dirty: 'wash', bored: 'play', sleepy: 'sleep', lonely: null };
const FESTIVAL_BUTTON = '<button class="side-btn festival" data-action="festival" aria-label="Snow Festival">❄️</button>';

const outfitThumbs = new Map();

function outfitThumb(id) {
  if (!outfitThumbs.has(id)) outfitThumbs.set(id, OUTFIT_ART[id]().canvas.toDataURL('image/png'));
  return outfitThumbs.get(id);
}

/** "14 Jan", from Unix seconds, for inside a sentence: "14. Jan." loses the full stop it would end with. */
const dateText = (secs) => new Date(secs * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }).replace(/\.$/, '');

export const SITE = 'https://bitfold.9io.ai/pockling/';

export const ui = {
  mode: 'none',
  actions: {},
  /** The player's notification and usage-data choices, as the app last told us (app only). */
  choices: { reminders: false, news: false, analytics: true, allowed: false },
  /** Whether home is the scene, and the day's stamp (a dailyVisit result) with its card while it's up (daily). */
  atHome: false,
  dailyVisit: null,
  dailyCard: null,

  init(actions) {
    this.actions = actions;
    const el = root();
    el.hidden = false;
    el.innerHTML = `
      <div id="layer"></div>
      <div id="toasts"></div>
      <div id="banners"></div>
      <div id="sheets"></div>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (!b) return;
      audio.unlock();
      audio.click();
      haptic('light');
      this.run(b.dataset.action, b);
    });
    if (isNative) {
      this.refreshChoices();
      // Back from iOS Settings, notifications may be allowed now.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && $('[data-action="choice"]')) this.refreshChoices();
      });
    }
  },

  run(name, el) {
    const fn = this.actions[name] ?? this[`on_${name}`];
    fn?.call(this, el);
  },

  // ── Modes ──

  show(mode) {
    this.mode = mode;
    const layer = $('#layer');
    if (mode === 'home') {
      layer.innerHTML = `
        ${this.topbar()}
        <div id="needs">
          ${[['tummy', '🍎', '#e45a26', 'Tummy'], ['clean', '🫧', '#2585d4', 'Clean'], ['energy', '⚡', '#bb7708', 'Energy'], ['fun', '🎈', '#2c9474', 'Fun'], ['love', '💖', '#e0457a', 'Love']]
    .map(([k, ico, c, label]) => `<div class="ring" data-need="${k}" style="--c:${c}" role="img" aria-label="${label}"><span>${ico}</span></div>`).join('')}
        </div>
        <div id="side">
          ${festivalNow(game.now()) ? FESTIVAL_BUTTON : ''}
          <button class="side-btn" data-action="talk" aria-label="Talk to your pet" id="talkBtn">🎤</button>
          <button class="side-btn" data-action="photo" aria-label="Take a photo">📸</button>
          <button class="side-btn" data-action="closet" aria-label="Closet">👒</button>
        </div>
        <nav id="dock">
          ${[['feed', '🍎', 'Feed'], ['wash', '🛁', 'Wash'], ['play', '🎾', 'Play'], ['walk', '🐾', 'Walk'], ['sleep', '🌙', 'Sleep']]
    .map(([a, ico, label]) => `<button class="dock-btn" data-action="${a}" data-dock="${a}"><span class="ico">${ico}</span>${label}</button>`).join('')}
        </nav>
        ${this.wishPill()}`;
      this.refresh();
    } else if (mode === 'asleep') {
      const name = esc(game.state.pet.name);
      layer.innerHTML = `
        ${this.topbar()}
        <div id="bedtime">
          <p>Shhh… ${name} is fast asleep<small id="sleepNote"></small></p>
          <button class="btn alt" data-action="wake">☀️ Wake up</button>
        </div>`;
      this.refresh();
    } else if (mode === 'none') {
      layer.innerHTML = '';
    }
  },

  topbar() {
    return `<div id="topbar">
        <button class="chip" data-action="card" aria-label="Your pet's card">
          <span class="level-heart" id="lv">1</span>
          <span class="name-box"><span class="nm" id="nm"></span><span class="xp"><i id="xp"></i></span></span>
        </button>
        <span class="spacer"></span>
        <button class="chip berry-chip" data-action="shop" aria-label="Berries and shop">🍓 <b class="pop" id="berries">0</b></button>
        <button class="round" data-action="menu" aria-label="Menu">☰</button>
      </div>`;
  },

  /** Rings, level and berries from the current state. */
  refresh() {
    const s = game.state;
    const p = s.pet;
    if (!p) return;
    const lv = $('#lv');
    if (lv) {
      lv.textContent = levelOf(p.xp);
      $('#nm').textContent = p.name;
      $('#xp').style.width = `${Math.round(levelProgress(p.xp) * 100)}%`;
      const b = $('#berries');
      if (b.textContent !== String(s.berries)) {
        b.textContent = s.berries;
        b.classList.remove('go');
        void b.offsetWidth;
        b.classList.add('go');
      }
    }
    for (const ring of root().querySelectorAll('.ring')) {
      const v = Math.round(p[ring.dataset.need]);
      ring.style.setProperty('--v', v);
      ring.classList.toggle('low', v < 30);
      ring.setAttribute('aria-label', `${ring.getAttribute('aria-label').split(':')[0]}: ${v} percent`);
    }
    this.refreshWish();
    const note = $('#sleepNote');
    if (note) {
      const text = this.sleepNote();
      if (note.textContent !== text) note.textContent = text;
    }
    const want = WANTS[mood(p)];
    for (const b of root().querySelectorAll('.dock-btn')) b.classList.toggle('want', b.dataset.dock === want);
  },

  // ── Little messages ──

  toast(text) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    const shelf = $('#toasts');
    while (shelf.children.length >= 2) shelf.firstChild.remove();
    shelf.append(t);
    document.getElementById('live').textContent = text;
    setTimeout(() => t.remove(), 2800);
  },

  /** A card in the middle of the screen. onClose gets the [data-close] button that closed it, if any. */
  banner(html, { onClose, tall = false } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'banner-wrap';
    // What a tall card says has a box of its own: on an iPhone Duo standing like a laptop it goes in two columns
    // (style.css), and the card around it scrolls.
    wrap.innerHTML = `<div class="banner${tall ? ' tall' : ''}">${tall ? `<div class="cols">${html}</div>` : html}</div>`;
    $('#banners').append(wrap);
    const close = (by = null) => {
      wrap.remove();
      onClose?.(by);
    };
    // Off the screen without closing it (onClose isn't called), for a card that comes back (daily).
    close.setAside = () => wrap.remove();
    wrap.addEventListener('click', (e) => {
      const by = e.target.closest('[data-close]');
      if (e.target === wrap || by) close(by);
    });
    return close;
  },

  levelUp(level, gift) {
    this.banner(`<div class="big">💖</div><h2>Love level ${level}!</h2><p>You two are getting close. Here's ${gift} berries 🍓</p><button class="btn" data-close>Yay!</button>`);
  },

  grew(stageName) {
    const p = game.state.pet;
    const line = stageName === 'Grown' ? `${esc(p.name)} is all grown up. You did that.` : `${esc(p.name)} isn't a baby any more!`;
    this.banner(`<div class="big">🌟</div><h2>${esc(p.name)} grew!</h2><p>${line}</p><button class="btn" data-close>So proud</button>`, {
      onClose: () => grewUpAndCheered(),
    });
  },

  /**
   * The day's stamp card. It belongs to home, where the pet says hello: it shows there, waits for home if it
   * comes while the game is elsewhere (the app back in front mid-bath, or at a friend's pet), and if a link
   * takes the game away while it's up (a friend's visit link at launch), it goes with home and comes back with
   * it (homeShown), rather than staying on top of the friend's pet.
   */
  daily(visit) {
    this.dailyCard?.setAside();
    this.dailyCard = null;
    this.dailyVisit = visit;
    if (this.atHome) this.showDaily();
  },

  /** Home came on screen (true) or went (false): the day's stamp card comes and goes with it. */
  homeShown(shown) {
    this.atHome = shown;
    if (shown) {
      this.showDaily();
    } else {
      this.dailyCard?.setAside();
      this.dailyCard = null;
    }
  },

  showDaily() {
    const visit = this.dailyVisit;
    if (!visit || this.dailyCard) return;
    const p = game.state.pet;
    const line = visit.first ? `Come back every day to fill the stamp book.` : visit.streak > 1 ? `${visit.streak} days in a row. ${esc(p.name)} waited at the door.` : `${esc(p.name)} missed you!`;
    this.dailyCard = this.banner(`<div class="big">${visit.sticker}</div><h2>${visit.first ? 'Your first stamp' : 'A new day!'}</h2><p>${line}<br>+${visit.berries} berries 🍓</p><button class="btn" data-close>Hello, ${esc(p.name)}!</button>`, {
      onClose: () => {
        this.dailyCard = null;
        this.dailyVisit = null;
      },
    });
  },

  // ── Sheets ──

  /** A menu that slides up. onDismiss is for closing it by the ✕ or a tap outside, rather than by one of its buttons. */
  sheet(html, { onDismiss } = {}) {
    this.hideSheet();
    const wrap = document.createElement('div');
    wrap.id = 'sheet-wrap';
    wrap.innerHTML = `<div class="sheet">${html}</div>`;
    wrap.addEventListener('click', (e) => {
      if (e.target !== wrap && !e.target.closest('[data-close]')) return;
      this.hideSheet();
      onDismiss?.();
    });
    $('#sheets').append(wrap);
    return wrap;
  },

  hideSheet() {
    $('#sheets')?.replaceChildren();
    this.hideTray();
    game.scene?.liftFor?.(null);
  },

  get sheetOpen() {
    return Boolean($('#sheet-wrap'));
  },

  head(title) {
    return `<div class="sheet-head"><h2>${title}</h2><button class="close" data-close aria-label="Close">✕</button></div>`;
  },

  // ── Food tray ──

  on_feed() {
    if ($('#tray')) {
      this.hideTray();
      return;
    }
    this.openTray();
  },

  openTray() {
    const s = game.state;
    const tray = document.createElement('div');
    tray.id = 'tray';
    const hints = s.foodsTried.length < 2;
    const known = s.foodsTried;
    tray.innerHTML = `
      <div class="tray-head"><span>${hints ? `Drag food to ${esc(s.pet.name)}'s mouth` : 'What sounds good?'}</span><button class="close" data-tray-close aria-label="Close">✕</button></div>
      <div class="tray-row">
        ${FOOD_IDS.map((id) => {
    const food = FOODS[id];
    const fav = known.includes(id) && tasteOf(s.pet.breed, id) === 'love';
    return `<button class="food tap${fav ? ' fav' : ''}${s.berries < food.cost ? ' poor' : ''}" data-food="${id}" aria-label="${food.name}"><img src="${foodThumb(id)}" alt="">${food.cost ? `<span class="price">🍓${food.cost}</span>` : 'Free'}</button>`;
  }).join('')}
      </div>`;
    root().append(tray);
    for (const id of ['#dock', '#side', '#wish']) $(id)?.style.setProperty('visibility', 'hidden');
    tray.querySelector('[data-tray-close]').addEventListener('click', () => this.hideTray());
    this.watchTray(tray.querySelector('.tray-row'));
  },

  /**
   * One finger does three things here: lift food up to drag it, slide sideways to scroll, or tap to toss.
   * The browser can't tell these apart mid-gesture and would take the touch for scrolling, so we do it.
   */
  watchTray(row) {
    let touch = null;
    let glide = 0;
    const zoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
    row.addEventListener('pointerdown', (e) => {
      cancelAnimationFrame(glide);
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, scroll: row.scrollLeft, mode: null, food: e.target.closest('.food')?.dataset.food, lastX: e.clientX, lastT: performance.now(), v: 0 };
    });
    row.addEventListener('pointermove', (e) => {
      if (!touch || e.pointerId !== touch.id || touch.mode === 'food') return;
      const dx = e.clientX - touch.x;
      const dy = e.clientY - touch.y;
      if (!touch.mode && Math.hypot(dx, dy) > 8) {
        touch.mode = touch.food && -dy > Math.abs(dx) * 0.6 ? 'food' : 'scroll';
        if (touch.mode === 'food') {
          game.scene.startFoodDrag?.(touch.food, e.clientX, e.clientY, e.pointerId);
          return;
        }
      }
      if (touch.mode === 'scroll') {
        row.scrollLeft = touch.scroll - dx / zoom();
        const now = performance.now();
        touch.v = (e.clientX - touch.lastX) / Math.max(1, now - touch.lastT);
        touch.lastX = e.clientX;
        touch.lastT = now;
      }
    });
    const end = (e) => {
      if (!touch || e.pointerId !== touch.id) return;
      const { mode, food, v, lastT } = touch;
      touch = null;
      if (e.type === 'pointerup' && !mode && food) game.scene.throwFood?.(food);
      if (mode === 'scroll' && performance.now() - lastT < 80) {
        let speed = v * 16;
        const step = () => {
          row.scrollLeft -= speed;
          speed *= 0.94;
          if (Math.abs(speed) > 0.3) glide = requestAnimationFrame(step);
        };
        glide = requestAnimationFrame(step);
      }
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    row.addEventListener('wheel', (e) => {
      row.scrollLeft += e.deltaX || e.deltaY;
    }, { passive: true });
    // Keyboards and switch control arrive as a plain click.
    row.addEventListener('click', (e) => {
      const food = e.target.closest('.food')?.dataset.food;
      if (food && e.detail === 0) game.scene.throwFood?.(food);
    });
  },

  hideTray() {
    $('#tray')?.remove();
    for (const id of ['#dock', '#side', '#wish']) $(id)?.style.removeProperty('visibility');
  },

  // ── Menu ──

  on_menu() {
    const s = game.state;
    this.sheet(`${this.head('Menu')}
      <button class="row" data-action="book"><span>📔 ${esc(s.pet.name)}'s book<small>Your memories together, and its dreams</small></span><span>›</span></button>
      <button class="row" data-action="stamps"><span>📖 Stamp book<small>${s.streak} day streak</small></span><span>›</span></button>
      <button class="row" data-action="closet"><span>👒 Closet<small>Hats, glasses, scarves</small></span><span>›</span></button>
      <button class="row" data-action="makeover"><span>✨ Makeover<small>New colours, ears, tail, even wings</small></span><span>›</span></button>
      <button class="row" data-action="rooms"><span>🏠 Rooms<small>Paint the walls</small></span><span>›</span></button>
      <button class="row" data-action="card"><span>🪪 ${esc(s.pet.name)}'s card<small>Share your pet</small></span><span>›</span></button>
      <button class="row" data-action="settings"><span>⚙️ Settings</span><span>›</span></button>
      ${isNative ? '' : '<button class="row" data-action="getApp"><span>📱 Get the app<small>Free on the App Store for iPhone and iPad</small></span><span>›</span></button>'}`);
  },

  on_settings() {
    const s = game.state.settings;
    const toggle = (key, label, sub = '') => `<button class="row" data-action="toggle" data-key="${key}" role="switch" aria-checked="${s[key]}"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="switch${s[key] ? ' on' : ''}"></span></button>`;
    this.sheet(`${this.head('Settings')}
      ${toggle('sound', '🔊 Sounds')}
      ${toggle('music', '🎵 Music box')}
      ${toggle('haptics', '📳 Feel it purr', 'Vibration when you stroke your pet')}
      ${isNative ? this.choiceToggles() : ''}
      <h3>About</h3>
      <button class="row" data-action="link" data-url="${SITE}privacy/"><span>🔒 Privacy<small>${isNative ? 'What the app sends, and what it never does' : 'Nothing leaves your device'}</small></span><span>›</span></button>
      <button class="row" data-action="link" data-url="${SITE}support/"><span>💬 Help and support</span><span>›</span></button>
      ${isNative ? `<button class="row" data-action="rate" data-url="${APP_STORE}?action=write-review"><span>⭐ Rate Pockling<small>A kind word helps others find it</small></span><span>›</span></button>` : ''}
      <p class="muted center" style="font-size:13px;margin-top:14px">Pockling, a Bitfold Original from 9io.<br>No ads. No accounts. No tracking.</p>
      <button class="row" data-action="restart" style="margin-top:10px"><span style="color:#c2355f">Start over with a new egg</span></button>`);
  },

  on_toggle(el) {
    const s = game.state.settings;
    const key = el.dataset.key;
    s[key] = !s[key];
    el.setAttribute('aria-checked', s[key]);
    el.querySelector('.switch').classList.toggle('on', s[key]);
    applySettings();
    if (key === 'music' && s.music) audio.startMusic(game.state.pet?.asleep ? 'night' : 'day');
    save();
  },

  // ── Notifications and usage data (app only) ──

  /**
   * The app's own switches, kept by NineIO on the phone rather than in the save. A notification switch
   * shows on only while iOS lets the app notify, so it never claims reminders that can't arrive.
   */
  choiceToggles() {
    const row = (key, label, sub) => `<button class="row" data-action="choice" data-key="${key}" role="switch" aria-checked="${this.chosen(key)}"><span>${label}<small>${sub}</small></span><span class="switch${this.chosen(key) ? ' on' : ''}"></span></button>`;
    const quietly = this.choices.quiet && this.chosen('reminders');
    return `${row('reminders', '🔔 Reminders', `A little note from your pet at 6 pm on days you haven't visited${quietly ? '. For now they arrive quietly in Notification Center.' : ''}`)}
      ${quietly ? '<button class="row" data-action="banners"><span>🔔 Show them as banners too<small>iOS asks once</small></span></button>' : ''}
      ${row('news', '📣 News and new games', 'New games and events from 9io')}
      ${row('analytics', '📊 Share anonymous usage data', 'Helps us see what Pocklings like doing. No account, no ads, no tracking.')}`;
  },

  chosen(key) {
    const c = this.choices;
    return key === 'analytics' ? Boolean(c.analytics) : Boolean(c[key] && c.allowed);
  },

  showChoices() {
    for (const el of root().querySelectorAll('[data-action="choice"]')) {
      const value = this.chosen(el.dataset.key);
      el.setAttribute('aria-checked', value);
      el.querySelector('.switch').classList.toggle('on', value);
    }
  },

  async refreshChoices() {
    const choices = await notifySettings();
    if (!choices) return;
    this.choices = choices;
    this.showChoices();
  },

  async on_choice(el) {
    const key = el.dataset.key;
    const value = el.getAttribute('aria-checked') !== 'true';
    // Flip it straight away; the app's answer settles it, since iOS may still say no.
    el.setAttribute('aria-checked', value);
    el.querySelector('.switch').classList.toggle('on', value);
    const answer = await setNotifySetting(key, value);
    if (!answer) return;
    this.choices = answer;
    this.showChoices();
    if (answer.blocked) this.notificationsOff();
  },

  /** Reminders arrive quietly (after "Not now" on the card): iOS's prompt, once, for banners and sounds. */
  async on_banners(el) {
    const answer = await allowNotificationBanners();
    if (!answer) return;
    this.choices = answer;
    this.showChoices();
    if (!answer.quiet) {
      el.remove();
      const note = root().querySelector('[data-action="choice"][data-key="reminders"] small');
      if (note) note.textContent = 'A little note from your pet at 6 pm on days you haven\'t visited';
    }
    if (!answer.allowed) this.notificationsOff();
  },

  /** A notification switch went on, but iOS has notifications turned off for Pockling. */
  notificationsOff() {
    this.banner(`<div class="big">🔕</div><h2>Notifications are off</h2><p>Pockling isn't allowed to send notifications. You can turn them on in iOS Settings.</p><button class="btn" data-close data-go="settings">Open Settings</button><button class="btn alt" data-close>Not now</button>`, {
      onClose: (by) => {
        if (by?.dataset.go === 'settings') openNotificationSettings();
      },
    });
  },

  /**
   * After a game that ended well (game.js decides when and what for), at a quiet moment: our own "turn on
   * notifications?" card if offer and the app says so, or else, if rate, the app's rating prompt (the app
   * decides whether it's due). The card's answer goes to the app, which asks iOS unless it was Not now.
   */
  async afterHappyRound({ offer, rate, at }) {
    if (!await this.untilQuiet()) return;
    const answer = offer ? await canOfferNotifications(at) : null;
    if (!this.quiet()) return;
    if (!answer?.offer) {
      if (rate) askForRatingNicely('streak', { once: true });
      return;
    }
    const name = esc(game.state.pet.name);
    // The first reminder, word for word, as it would arrive (Reminders.swift's plan).
    const p = answer.preview;
    const preview = p ? `<p class="note-label">${esc(p.label)}</p><div class="note-preview" role="img" aria-label="${esc(`${p.label} ${p.title}. ${p.body}`)}"><div class="note-app"><span>POCKLING</span><span>6:00 PM</span></div><b>${esc(p.title)}</b><span>${esc(p.body)}</span></div>` : '';
    const later = answer.quiet ? 'For now they arrive quietly in Notification Center.' : 'Not now? Then they\'ll arrive quietly in Notification Center, to keep or turn off there.';
    this.banner(`<div class="big">🔔</div><h2>Can ${name} say hello?</h2><p>A little note at 6 pm on days you haven't visited, with all of ${name}'s news.</p>
      ${preview}
      <button class="btn" data-close data-answer="all">Reminders and news<small>Also news about new games and events from 9io</small></button>
      <button class="btn alt" data-close data-answer="reminders">Just reminders</button>
      <button class="btn plain" data-close data-answer="later">Not now</button>
      <p class="note-quiet">${later}</p>`, {
      tall: Boolean(preview),
      onClose: async (by) => {
        audio.click();
        const result = await answerNotificationOffer(by?.dataset.answer ?? 'later');
        if (!result) return;
        this.choices = result;
        if (result.granted) {
          this.toast(result.quiet ? `🔔 ${game.state.pet.name}'s notes will wait in Notification Center`
            : `🔔 ${game.state.pet.name} will say hello at 6 pm`);
        }
      },
    });
  },

  /** Nothing else going on: the pet awake at home, no sheet, card, tray or talking. */
  quiet() {
    const scene = game.scene;
    return Boolean(scene?.offersNotifications && this.mode === 'home' && !scene.talk && !game.state.pet?.asleep
      && !owing() && !this.sheetOpen && !$('#tray') && !$('#banners').children.length);
  },

  /** Waits for quiet(), looking every 0.7 seconds for up to 14: true once it is, false if it never was. */
  async untilQuiet() {
    for (let i = 0; i < 20 && !this.quiet(); i++) await new Promise((r) => setTimeout(r, 700));
    return this.quiet();
  },

  on_link(el) {
    openLink(el.dataset.url);
  },

  /** The website's "Get the app" row: the App Store link for the day it's tapped (appstore.js). */
  on_getApp() {
    openLink(appStoreLink(game.now()));
  },

  /** Settings' Rate row (the app only): the App Store's write-a-review page, counted as rate_tap. */
  on_rate(el) {
    track('rate_tap');
    openLink(el.dataset.url);
  },

  on_restart() {
    const p = game.state.pet;
    this.sheet(`${this.head('Start over?')}
      <p>${esc(p.name)} and everything you've collected will be gone for good. There's no undo.</p>
      <div style="height:10px"></div>
      <button class="btn" data-close>Keep ${esc(p.name)}</button>
      <button class="btn alt" data-action="restartYes">Start over</button>`);
  },

  on_restartYes() {
    // Leaving the page normally saves it, which would bring the old pet straight back.
    game.startingOver = true;
    clearSave();
    location.reload();
  },

  // ── Stamp book ──

  on_stamps() {
    const s = game.state;
    const today = dayNumber(game.now());
    const cells = [];
    const byDay = new Map(s.stamps.map((st) => [st.day, st.sticker]));
    // The last four weeks, ending this week.
    const dow = new Date(game.now()).getDay();
    for (let i = 27 - (6 - dow); i >= -(6 - dow); i--) {
      const day = today - i;
      const sticker = byDay.get(day);
      cells.push(`<div class="stamp${day === today ? ' today' : ''}${sticker ? '' : ' empty'}">${sticker ?? ''}</div>`);
    }
    this.sheet(`${this.head('Stamp book')}
      <div class="center" style="margin-bottom:12px"><div class="streak-big">${s.streak}</div><span class="muted" style="font-weight:800">day streak</span></div>
      <div class="stamps">${cells.join('')}</div>
      <p class="muted center" style="font-size:13px;margin-top:12px">Visit every day for a new sticker and more berries. Miss a day and the streak starts again, but ${esc(s.pet.name)} will never hold it against you.</p>`);
  },

  // ── Closet and shop ──

  on_closet(el, slot = 'head', again = false) {
    const s = game.state;
    const p = s.pet;
    const slots = [['head', 'Hats'], ['face', 'Glasses'], ['neck', 'Neck']];
    const items = OUTFIT_IDS.filter((id) => OUTFITS[id].slot === slot);
    const tile = (id) => {
      const item = OUTFITS[id];
      const owned = s.owned.outfits.includes(id);
      const on = p.outfit[item.slot] === id;
      return `<button class="tile${on ? ' on' : ''}${owned || s.berries >= item.cost ? '' : ' locked'}" data-action="outfit" data-id="${id}" data-slot="${slot}"><img src="${outfitThumb(id)}" alt="">${item.name}${owned ? '' : `<span class="price">🍓 ${item.cost}</span>`}</button>`;
    };
    const wrap = this.sheet(`${this.head('Closet')}
      <div class="tabs">${slots.map(([k, label]) => `<button class="tab${k === slot ? ' on' : ''}" data-action="closetTab" data-slot="${k}">${label}</button>`).join('')}</div>
      <div class="grid">${items.map(tile).join('')}</div>
      <p class="muted center" style="font-size:13px;margin-top:12px">You have 🍓 ${s.berries}. Earn more on walks, in games and by visiting every day.</p>`);
    wrap.classList.add('see-pet');
    if (again) wrap.classList.add('still');
    game.scene?.liftFor?.(wrap);
  },

  on_shop(el) {
    this.on_closet(el);
  },

  /**
   * The Snow Festival's card (festival.js): the snowflakes so far, what they earn, and where to find more. From
   * the ❄️ button, or a link (the App Store event's pockling://snowfestival). Before it starts or after it ends,
   * a word saying so.
   */
  on_festival(el, from = 'card') {
    const s = game.state;
    const now = game.now();
    const ev = festivalNow(now);
    if (!ev) {
      const soon = festivalSoon(now);
      this.toast(soon ? `❄️ The Snow Festival starts on ${dateText(soon.start)}!` : 'No festival right now. Snow is on its way! ❄️');
      return;
    }
    const set = festivalSettings(ev);
    const st = festivalState(s, ev);
    track('live_open', { live: ev.id, kind: ev.kind, from: el?.dataset?.from ?? from });
    const flakes = Array.from({ length: set.goal }, (_, i) => `<span class="flake${i < st.flakes ? ' got' : ''}">❄️</span>`).join('');
    const rewards = set.outfits.map((id, i) => {
      const got = st.given.includes(id);
      return `<div class="tile reward${got ? ' on' : ''}"><img src="${outfitThumb(id)}" alt="">${OUTFITS[id].name}<small>${got ? 'Earned ✓' : `${set.steps[i]} ❄️`}</small></div>`;
    }).join('');
    const done = st.flakes >= set.goal;
    const today = done ? 'All the snowflakes are found. Happy festival!' : windowFlakeDue(s, ev, now) ? 'A snowflake is waiting at the window today. Tap it!' : "You caught today's snowflake at the window. Another one comes tomorrow.";
    const walks = walkFlakesLeft(s, ev, now);
    this.sheet(`${this.head('❄️ Snow Festival')}
      <p class="muted center">Snow is falling until ${dateText(ev.end)}. Catch a snowflake at the window each day, and find more on snowy walks.</p>
      <div class="flakes" role="img" aria-label="${st.flakes} of ${set.goal} snowflakes">${flakes}</div>
      <div class="grid rewards">${rewards}</div>
      <p class="center festival-today">${today}</p>
      ${walks > 0 ? `<button class="btn" data-action="festivalWalk">🐾 Find ${walks === 1 ? 'a snowflake' : `up to ${walks} snowflakes`} on a walk</button>` : ''}`);
  },

  on_festivalWalk() {
    this.hideSheet();
    this.run('walk');
  },

  /** A festival reward just earned: the outfit to put on now, or berries for one it already had. */
  festivalReward({ outfit, berries }) {
    const s = game.state;
    const name = esc(s.pet.name);
    const item = OUTFITS[outfit];
    if (!item) return;
    if (berries) {
      this.toast(`🍓 +${berries} berries! ${name} already had the ${item.name}.`);
      return;
    }
    audio.fanfare();
    haptic('success');
    this.banner(`<div class="big"><img src="${outfitThumb(outfit)}" alt="" style="width:96px;height:96px"></div><h2>A ${item.name} for ${name}!</h2><p>Earned in the Snow Festival. It's in the Closet too.</p><button class="btn" data-close data-go="wear">Put it on</button><button class="btn alt" data-close>Later</button>`, {
      onClose: (by) => {
        if (by?.dataset.go !== 'wear') return;
        if (s.pet.outfit[item.slot] !== outfit) wear(s, outfit);
        did('wear');
        save(true);
        game.pet?.squash(0.1);
        game.actor?.relax('happy');
        audio.sparkle();
      },
    });
  },

  /**
   * The festival started or ended while the game was open: home's ❄️ button follows. This runs each time the app
   * comes back to the screen, so nothing else may change: a walk, the bath or a game is still going on, or the food
   * tray is open.
   */
  festivalChanged() {
    const side = $('#side');
    if (!side) return;
    const button = side.querySelector('[data-action="festival"]');
    if (!festivalNow(game.now())) button?.remove();
    else if (!button) side.insertAdjacentHTML('afterbegin', FESTIVAL_BUTTON);
  },

  on_closetTab(el) {
    this.on_closet(el, el.dataset.slot, true);
  },

  on_outfit(el) {
    const s = game.state;
    const { id, slot } = el.dataset;
    const item = OUTFITS[id];
    if (!s.owned.outfits.includes(id)) {
      if (!buyOutfit(s, id)) {
        this.toast(`You need 🍓 ${item.cost - s.berries} more`);
        return;
      }
      audio.coin();
    }
    wear(s, id);
    if (s.pet.outfit[item.slot] === id) did('wear');
    const c = game.pet?.anchors.top;
    if (c) {
      game.fx.sparkles(c[0] + (game.scene?.pan?.x ?? 0), c[1] + 20 + (game.scene?.lift?.x ?? 0), 8, 50);
      audio.sparkle();
    }
    game.pet?.squash(0.1);
    game.actor?.relax('happy');
    // Wearing something shouldn't lose your place in the closet.
    const sheet = $('#sheet-wrap .sheet');
    const scrolled = [sheet?.scrollTop ?? 0, sheet?.querySelector('.grid')?.scrollLeft ?? 0];
    this.on_closet(el, slot, true);
    $('#sheet-wrap .sheet').scrollTop = scrolled[0];
    $('#sheet-wrap .grid').scrollLeft = scrolled[1];
    this.refresh();
    save();
  },

  on_rooms() {
    const s = game.state;
    const p = s.pet;
    const tile = (id) => {
      const room = ROOMS[id];
      const owned = s.owned.rooms.includes(id);
      return `<button class="tile${p.room === id ? ' on' : ''}${owned || s.berries >= room.cost ? '' : ' locked'}" data-action="room" data-id="${id}"><span class="swatch" style="background:linear-gradient(180deg,${room.wall[0]},${room.wall[1]} 60%,${room.floor[0]} 60%)"></span>${room.name}${owned ? '' : `<span class="price">🍓 ${room.cost}</span>`}</button>`;
    };
    this.sheet(`${this.head('Rooms')}<div class="grid">${ROOM_IDS.map(tile).join('')}</div>`);
  },

  on_room(el) {
    const s = game.state;
    const { id } = el.dataset;
    if (!s.owned.rooms.includes(id)) {
      if (!buyRoom(s, id)) {
        this.toast(`You need 🍓 ${ROOMS[id].cost - s.berries} more`);
        return;
      }
      audio.coin();
    }
    useRoom(s, id);
    defineRoomArt();
    audio.sparkle();
    this.on_rooms();
    this.refresh();
    save();
  },

  // ── The pet's card ──

  /** Shows stats and a share button. makeCard comes from card.js through the actions. */
  async on_card() {
    const s = game.state;
    const p = s.pet;
    const breed = BREEDS[p.breed];
    const coat = coatOf(p);
    const wrap = this.sheet(`${this.head(esc(p.name))}
      <p class="muted" style="margin-top:-8px;font-weight:800">${trait(s)} ${coat.name} ${breed.name}, ${stageOf(p).name.toLowerCase()}</p>
      <p style="margin-bottom:0">${breed.blurb}</p>
      <div class="stats">
        <div class="stat"><b>${ageDays(p, game.now())}</b><span>days old</span></div>
        <div class="stat"><b>${levelOf(p.xp)}</b><span>love level</span></div>
        <div class="stat"><b>${s.streak}</b><span>day streak</span></div>
        <div class="stat"><b>${s.totals.fed}</b><span>snacks</span></div>
        <div class="stat"><b>${s.totals.walked}</b><span>walks</span></div>
        <div class="stat"><b>${s.totals.played}</b><span>games</span></div>
      </div>
      <button class="btn" data-action="book">📔 Open ${esc(p.name)}'s book</button>
      <button class="btn alt" data-action="photo">📸 Take a photo to share</button>
      <button class="btn alt" data-action="sendVisit">💌 Send ${esc(p.name)} to visit a friend</button>`);
    return wrap;
  },

  /** A visit link for a friend (visit.js): whoever opens it meets this very pet, and can make their own. */
  async on_sendVisit() {
    const p = game.state.pet;
    const how = await shareLink(`${p.name} wants to come and visit you! Meet ${p.name}, and hatch a Pockling of your own:`, visitLink(p));
    track('visit_share', { how });
    if (how === 'copied') this.toast('Link copied. Send it to a friend! 💌');
    else if (how === 'failed') this.toast("Couldn't share the link this time");
  },
};

Object.assign(ui, bookUi);

export { celebrate, isNative };
