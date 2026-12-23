// The pet's three wishes, the dreams it tells, and its book of memories (story.js), on screen: the wish at home,
// the cards, and the book itself. Part of the ui (hud.js), in a file of its own.
import { audio } from '../audio.js';
import { game, remember, save } from '../game.js';
import { haptic, shareImage, track } from '../platform.js';
import { portrait } from '../portrait.js';
import { comingUp, dreamText, dreamToTell, DREAMS, DREAM_IDS, memoryLine, MEMORIES, MEMORY_IDS, nextWish, tellDream, wakesAt, WISHES, wishesToday } from '../story.js';
import { dayNumber } from '../util.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (sel) => document.querySelector(`#ui ${sel}`);

/** "3 January 2027", as the player's phone writes it. */
const dayText = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const timeText = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** The pet as it is now, for a picture. */
const today = () => {
  const p = game.state.pet;
  return { breed: p.breed, coat: p.coat, seed: p.seed, look: p.look, outfit: p.outfit };
};

/** A page's picture: the pet as it looked that day. */
function pagePicture(id, size) {
  const p = game.state.pet;
  const page = game.state.memories[id];
  const m = MEMORIES[id];
  return portrait({ breed: p.breed, coat: p.coat, seed: p.seed, stage: page.stage, look: page.look, outfit: page.outfit }, m.face, m.sky, { size });
}

export const bookUi = {
  /** Pages just written, waiting to be shown. */
  newPages: [],

  // ── The wish at home ──

  /** The pill at home with the next wish, or that they've all come true. */
  wishPill() {
    return '<button id="wish" class="tap" data-action="wishes" hidden><span class="w-ico"></span><span class="w-txt"><small></small><b></b></span><span class="w-n" aria-hidden="true"></span></button>';
  },

  refreshWish() {
    const pill = $('#wish');
    const s = game.state;
    if (!pill || !s.pet) return;
    const w = wishesToday(s, game.now());
    const id = nextWish(s, game.now());
    const key = `${w.day}/${id}/${w.got.length}/${w.n[id] ?? 0}`;
    if (pill.dataset.key === key) return;
    pill.dataset.key = key;
    pill.hidden = false;
    pill.classList.toggle('done', !id);
    pill.querySelector('.w-ico').textContent = id ? WISHES[id].icon : '🌠';
    const times = id && WISHES[id].times;
    const so = times && w.n[id] ? ` · ${w.n[id]} of ${times}` : '';
    pill.querySelector('small').textContent = id ? `${s.pet.name} wishes for${so}` : 'All three came true';
    pill.querySelector('b').textContent = id ? WISHES[id].text(s) : "I'll dream about today";
    pill.querySelector('.w-n').innerHTML = w.ids.map((k) => `<i class="${w.got.includes(k) ? 'got' : ''}"></i>`).join('');
  },

  /** A wish just came true (game.js did). */
  wishGranted({ wish, all, berries }) {
    const s = game.state;
    const name = esc(s.pet.name);
    const c = game.pet?.anchors.center;
    if (c) {
      game.fx.heartBurst(c[0], c[1] - 20, 8);
      game.fx.stars(c[0], c[1] - 60, 6);
    }
    audio.sparkle();
    haptic('success');
    const pill = $('#wish');
    if (pill) {
      pill.classList.remove('granted');
      void pill.offsetWidth;
      pill.classList.add('granted');
    }
    this.refresh();
    if (!all) {
      this.toast(`Wish granted! +${berries} berries 🍓`);
      return;
    }
    const first = dayNumber(s.pet.born) === dayNumber(game.now());
    const line = first
      ? `That was a wonderful first day. When ${name} gets sleepy, tuck it in, and it will dream about all of this.`
      : `${name} had the best day. Tuck it in later, and it will dream about all of this.`;
    setTimeout(async () => {
      if (!await this.untilQuiet()) {
        this.toast(`🌠 All three wishes came true! +${berries} berries`);
        return;
      }
      audio.fanfare();
      this.banner(`<div class="big">🌠</div><h2>All three wishes!</h2><p>${line}<br>+${berries} berries 🍓</p><button class="btn" data-close>Lovely!</button>`);
    }, 900);
  },

  on_wishes() {
    const s = game.state;
    const w = wishesToday(s, game.now());
    const name = esc(s.pet.name);
    const row = (id) => {
      const wish = WISHES[id];
      const got = w.got.includes(id);
      const how = got ? 'Granted' : wish.how ?? '';
      const inside = `<span class="art">${wish.icon}</span><span><b>${esc(wish.text(s))}</b>${how ? `<small>${how}</small>` : ''}</span>`;
      if (got || !wish.go) return `<div class="play-card wish-row${got ? ' got' : ''}">${inside}${got ? '<span class="tick" aria-hidden="true">✓</span>' : ''}</div>`;
      return `<button class="play-card wish-row" data-action="grant" data-go="${wish.go}">${inside}<span class="go" aria-hidden="true">Go ›</span></button>`;
    };
    const left = w.ids.length - w.got.length;
    this.sheet(`${this.head(`${name}'s wishes`)}
      ${w.ids.map(row).join('')}
      <p class="muted center">${left ? `Three new wishes every day. When they all come true, ${name} has something lovely to dream about.` : `All three came true. New wishes tomorrow!`}</p>`);
  },

  on_grant(el) {
    const { go } = el.dataset;
    this.hideSheet();
    this.run(go, el);
  },

  // ── Dreams ──

  /** Under "fast asleep": when it wakes, and that it's worth being there. */
  sleepNote() {
    const s = game.state;
    const at = wakesAt(s.pet, game.now());
    if (!at) return '';
    const minutes = Math.round((at - game.now()) / 60000);
    const when = minutes < 2 ? 'any moment now' : `at about ${timeText(at)}`;
    return s.dream ? `Dreaming… It wakes ${when}, with a dream to tell you 💭` : `It wakes ${when}`;
  },

  /** Up from a sleep, with a dream to tell: a card for it, once nothing else is going on. */
  async tellDreams() {
    if (this.telling || !dreamToTell(game.state)) return;
    this.telling = true;
    try {
      await sleep(1100);
      if (!await this.untilQuiet() || !dreamToTell(game.state)) return;
      const s = game.state;
      const told = tellDream(s, game.now());
      track('dream', { dream: told.id, fresh: String(told.fresh) });
      save(true);
      audio.chime();
      haptic('light');
      this.dreamCard(told.id, `<p class="dream-more">${told.fresh ? `Dream ${Object.keys(s.dreams).length} of ${DREAM_IDS.length} for the book` : 'An old favourite'} · +${told.berries} berries 🍓</p>`, () => {
        remember();
        this.refresh();
        if (game.pet && !game.actor.busy) game.actor.play(game.actor.hop(40, 0.34));
      });
    } finally {
      this.telling = false;
    }
  },

  dreamCard(id, more, onClose) {
    const s = game.state;
    const d = DREAMS[id];
    const p = s.pet;
    const pic = portrait({ ...today(), stage: game.pet?.stage.id ?? 'baby', outfit: {} }, 'sleep', ['#3b3a86', '#8b7bc8'], { size: 360 });
    this.banner(`<div class="dream-art">${pic ? `<img src="${pic}" alt="">` : ''}${d.icons.map((i, k) => `<span class="d${k + 1}" aria-hidden="true">${i}</span>`).join('')}</div>
      <h2>${esc(d.title)}</h2><p class="dream-says">“${esc(dreamText(s, id))}”</p>${more}<button class="btn" data-close>${more ? `Sweet dreams, ${esc(p.name)}` : 'Close'}</button>`, { onClose, tall: true });
  },

  // ── The book ──

  /** Pages written while something else was going on show one at a time, as a little picture you can tap. */
  async newMemory(id) {
    this.newPages.push(id);
    if (this.showingPages) return;
    this.showingPages = true;
    try {
      while (this.newPages.length) {
        await sleep(1500);
        // Growing up has its own moment first.
        if (!await this.untilQuiet() || game.state.grew) continue;
        const next = this.newPages.shift();
        if (!next || !game.state.memories?.[next]) continue;
        this.snap(pagePicture(next, 160), `A page for ${game.state.pet.name}'s book`, MEMORIES[next].title, 'memories');
        audio.camera();
        await sleep(4300);
      }
    } finally {
      this.showingPages = false;
    }
  },

  /** The first look at the book for a pet from before it: once, when things are quiet. */
  async newBook() {
    await sleep(2500);
    // It may be asleep, or out: whenever home is quiet, in the next few minutes.
    for (let i = 0; i < 20 && !await this.untilQuiet(); i++);
    if (!this.quiet()) return;
    const n = Object.keys(game.state.memories).length;
    this.snap(pagePicture('hatch', 160), `New: ${game.state.pet.name}'s book`, `${n} ${n === 1 ? 'page' : 'pages'} already. Take a look!`, 'memories');
  },

  /** A little instant photo that drops in at the top for a few seconds. */
  snap(picture, small, title, tab) {
    const el = document.createElement('button');
    el.className = 'snap tap';
    el.dataset.action = 'book';
    el.dataset.tab = tab;
    el.innerHTML = `${picture ? `<img src="${picture}" alt="">` : ''}<span><small>${esc(small)}</small><b>${esc(title)}</b></span>`;
    $('#toasts').append(el);
    document.getElementById('live').textContent = `${small}: ${title}`;
    setTimeout(() => el.remove(), 5200);
  },

  on_book(el) {
    const tab = el?.dataset?.tab ?? 'memories';
    const s = game.state;
    const name = esc(s.pet.name);
    const tabs = `<div class="tabs" role="tablist">${[['memories', 'Memories'], ['dreams', 'Dreams']].map(([id, label]) => `<button class="tab${id === tab ? ' on' : ''}" role="tab" aria-selected="${id === tab}" data-action="book" data-tab="${id}">${label}</button>`).join('')}</div>`;
    for (const old of document.querySelectorAll('.snap')) old.remove();
    if (tab === 'dreams') {
      const had = DREAM_IDS.filter((id) => s.dreams[id]);
      const tile = (id) => (s.dreams[id]
        ? `<button class="dream-tile" data-action="dream" data-id="${id}"><span>${DREAMS[id].icons[0]}${DREAMS[id].icons[1]}</span>${esc(DREAMS[id].title)}</button>`
        : '<div class="dream-tile none" aria-label="A dream it hasn\'t had yet"><span>💤</span>?</div>');
      this.sheet(`${this.head(`${name}'s book`)}${tabs}
        <p class="muted center">${had.length} of ${DREAM_IDS.length} dreams. What you do together comes back at night.</p>
        <div class="dream-grid">${[...had, ...DREAM_IDS.filter((id) => !s.dreams[id])].map(tile).join('')}</div>`);
      return;
    }
    const pages = MEMORY_IDS.filter((id) => s.memories?.[id]).sort((a, b) => (s.memories[a].at ?? s.pet.born) - (s.memories[b].at ?? s.pet.born));
    const page = (id) => `<button class="page" data-action="page" data-id="${id}"><span class="photo" data-photo="${id}"><i aria-hidden="true">${MEMORIES[id].icon}</i></span><b>${esc(MEMORIES[id].title)}</b><small>${s.memories[id].at ? dayText(s.memories[id].at) : 'Before the book'}</small></button>`;
    const soon = comingUp(s).map(({ id, at, of }) => `<div class="page none"><span class="photo"><i aria-hidden="true">${MEMORIES[id].icon}</i></span><b>${esc(MEMORIES[id].title)}</b><small>${of > 1 ? `${at} of ${of}` : 'Not yet'}</small></div>`).join('');
    const wrap = this.sheet(`${this.head(`${name}'s book`)}${tabs}<div class="pages">${pages.map(page).join('')}${soon}</div>`);
    this.fillPhotos(wrap);
    track('book_open', { pages: String(pages.length) });
  },

  /** The pictures, one at a time, a frame apart, so the book opens straight away. */
  async fillPhotos(wrap) {
    for (const el of wrap.querySelectorAll('[data-photo]')) {
      await sleep(20);
      if (!wrap.isConnected) return;
      const url = pagePicture(el.dataset.photo, 320);
      if (url) el.insertAdjacentHTML('afterbegin', `<img src="${url}" alt="">`);
    }
  },

  on_dream(el) {
    this.dreamCard(el.dataset.id, '');
  },

  on_page(el) {
    const { id } = el.dataset;
    const s = game.state;
    const page = s.memories[id];
    const m = MEMORIES[id];
    const url = pagePicture(id, 480);
    this.banner(`<div class="page big-page"><span class="photo">${url ? `<img src="${url}" alt="">` : ''}<i aria-hidden="true">${m.icon}</i></span></div>
      <h2>${esc(m.title)}</h2><p>${esc(memoryLine(s, id))}${page.at ? `<br><small>${dayText(page.at)}</small>` : ''}</p>
      <button class="btn" data-close data-go="share">Share this page</button><button class="btn alt" data-close>Close</button>`, {
      tall: true,
      onClose: (by) => {
        if (by?.dataset.go === 'share') this.sharePage(id);
      },
    });
  },

  /** The page as a picture to send: the photo, its title, its line and the day. */
  async sharePage(id) {
    const s = game.state;
    const p = s.pet;
    const m = MEMORIES[id];
    const url = pagePicture(id, 720);
    if (!url) return;
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1350;
    const x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 0, 1350);
    bg.addColorStop(0, '#fff3e4');
    bg.addColorStop(1, '#ffdfe8');
    x.fillStyle = bg;
    x.fillRect(0, 0, 1080, 1350);
    x.shadowColor = 'rgba(90,40,60,0.28)';
    x.shadowBlur = 40;
    x.shadowOffsetY = 18;
    x.fillStyle = '#fffefb';
    x.beginPath();
    x.roundRect(110, 80, 860, 1010, 20);
    x.fill();
    x.shadowColor = 'transparent';
    x.save();
    x.beginPath();
    x.roundRect(150, 120, 780, 780, 12);
    x.clip();
    x.drawImage(img, 150, 120, 780, 780);
    x.restore();
    const font = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    x.textAlign = 'center';
    x.fillStyle = '#4a3540';
    x.font = `900 62px ${font}`;
    x.fillText(`${m.icon} ${m.title}`, 540, 990, 780);
    x.fillStyle = '#765667';
    x.font = `700 34px ${font}`;
    const when = s.memories[id].at ? dayText(s.memories[id].at) : '';
    x.fillText([p.name, when].filter(Boolean).join('  ·  '), 540, 1050, 780);
    x.font = `700 36px ${font}`;
    // The line, over two rows if it needs them.
    const words = memoryLine(s, id).split(' ');
    const rows = [''];
    for (const w of words) {
      const next = `${rows.at(-1)} ${w}`.trim();
      if (x.measureText(next).width > 860) rows.push(w);
      else rows[rows.length - 1] = next;
    }
    rows.slice(0, 2).forEach((r, i) => x.fillText(r, 540, 1156 + i * 46, 900));
    x.fillStyle = '#c2355f';
    x.font = `800 32px ${font}`;
    x.fillText('Hatch your own · bitfold.9io.ai/pockling', 540, 1296);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const how = await shareImage(blob, `${m.title}: a page from ${p.name}'s book. Hatch your own: https://bitfold.9io.ai/pockling`, 'pockling-memory.png');
    track('page_share', { memory: id });
    if (how === 'saved') this.toast('Saved to your downloads');
  },
};
