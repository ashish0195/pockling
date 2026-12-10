// The website's App Store links (web/src/appstore.js): 9io's campaign tokens, and the Snow Festival's own page from
// 15 December 2026 to 14 January 2027 by the player's calendar. And the guide's links, which use the same function.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { APP_STORE, FESTIVAL_LINK, WEB_LINK, appStoreLink } from '../web/src/appstore.js';

const at = (y, m, d, h = 12, min = 0, s = 0, ms = 0) => new Date(y, m - 1, d, h, min, s, ms).getTime();

test('the links, exactly', () => {
  assert.equal(WEB_LINK, 'https://apps.apple.com/app/apple-store/id6829163472?pt=129699329&ct=pockling_web&mt=8');
  assert.equal(FESTIVAL_LINK, 'https://apps.apple.com/app/apple-store/id6829163472?pt=129699329&ct=pockling_web_festival&mt=8&ppid=fff4bb9f-ddfa-4c04-9a67-0536cf27b591');
  // The app's own Rate row keeps the page as it is.
  assert.equal(APP_STORE, 'https://apps.apple.com/app/id6829163472');
  for (const link of [WEB_LINK, FESTIVAL_LINK]) {
    const q = new URL(link).searchParams;
    assert.equal(q.get('pt'), '129699329');
    assert.equal(q.get('mt'), '8');
  }
});

test('from 15 December the festival page, all day', () => {
  assert.equal(appStoreLink(at(2026, 12, 14, 23, 59, 59, 999)), WEB_LINK, 'the evening before');
  assert.equal(appStoreLink(at(2026, 12, 15, 0, 0)), FESTIVAL_LINK, 'from midnight');
  assert.equal(appStoreLink(at(2026, 12, 15, 23, 59, 59)), FESTIVAL_LINK);
});

test('every day in between', () => {
  for (const [y, m, d] of [[2026, 12, 16], [2026, 12, 25], [2026, 12, 31], [2027, 1, 1], [2027, 1, 13]]) {
    assert.equal(appStoreLink(at(y, m, d)), FESTIVAL_LINK, `${y}-${m}-${d}`);
  }
});

test('14 January is the last day, and 15 January the plain link again', () => {
  assert.equal(appStoreLink(at(2027, 1, 14, 0, 0)), FESTIVAL_LINK);
  assert.equal(appStoreLink(at(2027, 1, 14, 23, 59, 59, 999)), FESTIVAL_LINK, 'to its last minute');
  assert.equal(appStoreLink(at(2027, 1, 15, 0, 0)), WEB_LINK, 'from midnight');
  assert.equal(appStoreLink(at(2027, 1, 15, 12)), WEB_LINK);
});

test('in November, and on other days, the plain link', () => {
  for (const [y, m, d] of [[2026, 11, 20], [2026, 11, 30], [2026, 12, 1], [2027, 2, 14], [2027, 12, 20]]) {
    assert.equal(appStoreLink(at(y, m, d)), WEB_LINK, `${y}-${m}-${d}`);
  }
});

test('the player\'s own date decides, not UTC\'s', () => {
  const tz = process.env.TZ;
  // Noon UTC on 14 December: already the 15th in Kiribati, still the 14th in American Samoa.
  const noon = Date.UTC(2026, 11, 14, 12);
  // 10:00 UTC on 15 January: still the 14th in American Samoa, the 15th everywhere east of it.
  const morning = Date.UTC(2027, 0, 15, 10);
  try {
    process.env.TZ = 'Pacific/Kiritimati';
    assert.equal(appStoreLink(noon), FESTIVAL_LINK);
    assert.equal(appStoreLink(morning), WEB_LINK);
    process.env.TZ = 'Pacific/Pago_Pago';
    assert.equal(appStoreLink(noon), WEB_LINK);
    assert.equal(appStoreLink(morning), FESTIVAL_LINK);
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }
});

test('asked for each time, so a page left open across the first day switches', () => {
  // The same page, before and after midnight: nothing is kept from the first answer.
  assert.equal(appStoreLink(at(2026, 12, 14, 23, 59)), WEB_LINK);
  assert.equal(appStoreLink(at(2026, 12, 15, 0, 1)), FESTIVAL_LINK);
  assert.equal(appStoreLink(at(2027, 1, 14, 23, 59)), FESTIVAL_LINK);
  assert.equal(appStoreLink(at(2027, 1, 15, 0, 1)), WEB_LINK);
});

test('the guide: the plain link as its static default, and the same function sets it by date', () => {
  const html = readFileSync(new URL('../web/guide/index.html', import.meta.url), 'utf8');
  const links = [...html.matchAll(/<a ([^>]*)href="(https:\/\/apps\.apple\.com[^"]*)"([^>]*)>/g)];
  assert.ok(links.length >= 2, 'the guide links to the App Store');
  for (const [, before, href, after] of links) {
    assert.equal(href.replaceAll('&amp;', '&'), WEB_LINK, href);
    assert.match(`${before} ${after}`, /\bdata-app-store\b/, `${href} is set by date`);
  }
  assert.match(html, /<script type="module">[\s\S]*import \{ appStoreLink \} from '\.\.\/src\/appstore\.js';[\s\S]*a\[data-app-store\][\s\S]*<\/script>/);
});
