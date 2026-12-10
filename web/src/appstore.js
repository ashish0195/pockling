// Pockling on the App Store, as the website links to it: the web game's "Get the app" row (ui/hud.js), "Get Pockling
// for iPhone" on a friend's visit (scenes/visit.js) and the guide (web/guide/index.html). Each link carries 9io's
// provider token and a campaign token, so App Analytics can count the downloads the website brings in (pt=129699329,
// as in Bitfold's and Football Kick's links: stocks-bot games/CONTRACT.md). From 15 December 2026 to 14 January 2027,
// by the player's own calendar (the Snow Festival's days), they open the festival's custom product page instead, as a
// campaign of its own (docs/aso/store-push-dec-2026.md). Asked for when a link is used, not once at load, so a page left
// open across either of those days switches. No DOM here, so test/appstore.test.mjs can run it.

/** Pockling's App Store page as it is. Inside the app, the Rate row adds ?action=write-review to it (ui/hud.js). */
export const APP_STORE = 'https://apps.apple.com/app/id6829163472';

/** From the website, on any day outside the festival's. */
export const WEB_LINK = 'https://apps.apple.com/app/apple-store/id6829163472?pt=129699329&ct=pockling_web&mt=8';

/** From the website during the Snow Festival: its custom product page. */
export const FESTIVAL_LINK = 'https://apps.apple.com/app/apple-store/id6829163472?pt=129699329&ct=pockling_web_festival&mt=8&ppid=fff4bb9f-ddfa-4c04-9a67-0536cf27b591';

/** The festival's first and last days, both included, as yyyymmdd. */
const FESTIVAL_DAYS = [20261215, 20270114];

/** The day `ms` falls on in the player's own time zone, as yyyymmdd. */
function localDay(ms) {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/** The website's App Store link at `now` (ms): the festival's page on its days, the plain one on any other. */
export function appStoreLink(now = Date.now()) {
  const day = localDay(now);
  return day >= FESTIVAL_DAYS[0] && day <= FESTIVAL_DAYS[1] ? FESTIVAL_LINK : WEB_LINK;
}
