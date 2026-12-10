# December 2026 store push: Pockling

Started 2 Dec 2026 in the session "store push" (started by the orchestrator, `local_6469bc11`) after the user asked for
"a big push for downloads" on 2 Dec. App Store ID 6829163472. The shared baseline for all seven apps and the keyword-rank
snapshot are in the side-session notes folder (`store-push-dec-2026.md`, `aso/snap-2026-12-02/`). No paid ads: the
user decided "no ads for now" on 2 Dec, so the Search Ads plan first drafted here was dropped.

Nothing in this file was submitted to Apple. Promotional text needs no review and was applied; everything under
"Drafts" waits for the orchestrator and the user.

## 9 to 11 Dec: the overnight organic push (events created 11 Dec)

The user asked for an overnight organic push on every app ("make the fixes for the app on the ASO part, on the search
part, on whatever, and fix it for all the apps", relayed by the orchestrator, 9 Dec). Everything from 2 Dec had been
approved by then: the three events (published), all four custom pages, Bitfold's screenshot test (running since 2 Dec)
and Football Kick's Winter Shootout (publishes 11 Dec). The shared read of 24 Nov to 7 Dec is in the notes folder's
`store-push-dec-2026.md` ("9 Dec read"). Age ratings: the two new questions (shared location, dating) are No for every
app; the permission check refused entering them on a relayed approval, so the orchestrator put the list to the user
(due 15 Jan). A usage limit stopped this session from 9 to 11 Dec.

- **Festival page link handed over, 9 Dec:** to the session that owns the web game's App Store link ("Reminders that
  reach players"), for 15 Dec to 14 Jan:
  `https://apps.apple.com/app/apple-store/id6829163472?pt=129699329&ct=pockling_web_festival&mt=8&ppid=fff4bb9f-ddfa-4c04-9a67-0536cf27b591`.
- **14 days to 7 Dec:** 48 first-time downloads (49 before), so still flat; ChatGPT sent 5.
- **January event 6845712604, submitted by the orchestrator 11 Dec 02:53 IST as 7ddba8f7 (Waiting for Review)**
  (created 11 Dec with its card and details page in all four languages, read back): "Send Your Pet Visiting", Major Update, 5 Jan to 4 Feb 2027, `pockling://pet`. "One link, and your pet pops over to a friend"; "Send your pet to visit a friend
  with one link. It shows up in their Pockling app, or in a browser if they don't have it." Art: stage-only renders of
  Pip, a tangerine Foxling, waving on the visit's own stage (`make-art.mjs visits`, files
  `docs/aso/store/events/pet-visits-*.jpg`); the app's visit screen was tried for the details page and dropped (English
  UI text, and its button sat under Apple's text).
- **Week of 3 to 9 Dec:** 28 first-time downloads against 24, but impressions fell 45% (505 against 914) while
  conversion doubled (5.5%): reach is still the problem. "pockling" alone still finds pickle apps in the US and UK.

## Later on 2 Dec: decisions applied

The orchestrator, as the user's delegate, decided on 2 Dec: no ads (the user's "no ads for now"; the plan stays only
as reference in the notes folder), end Bitfold's icon test and set up its screenshot test, make the art and create the
new events unsubmitted, leave the four nominations as drafts while it asks the user, and one checklist per app for the
next builds (notes folder `next-builds-dec-2026.md`). Brand-search findings and remedies without ads are in the notes
folder's `store-push-dec-2026.md`.

- **Event "Make Your Own Pet" created, not submitted:** `6841965085`, DRAFT, Major Update, `pockling://pet`, publish and
  start 5 Dec 2026, end 4 Jan 2027 (12:00 UTC), 175 countries, en-US/en-GB/es-MX/hi text as above, read back identical.
- **Art, attached to all four languages (COMPLETE):** `docs/aso/store/events/make-your-own-pet-card-1920x1080.jpg`
  (197,416 bytes, SHA-256 `610b28e3ccf3…`): the studio's own stage with a Cubling made over in Ocean, with bunny ears,
  a dragon tail, little wings and star eyes, above the studio's colour row with Ocean chosen; and
  `make-your-own-pet-details-1080x1920.jpg` (257,345 bytes, `b297cab67bb8…`): four studio-made pets (the winged
  Cubling, a Galaxy cat with fox ears and tail, a Bubblegum bunny with cat ears and socks, a Lemon puppy with a curly
  tail). No text. Made by the repo's renderer: `tools/serve.py`, then `node tools/make-art.mjs makeover
  docs/aso/store/events` (new `makeover` mode in `tools/make-art.mjs` and scenes in `tools/art.html`; same bytes on a
  re-run); notes in `docs/aso/store/events/README.md`.
- **Deep link on the live build:** 1.5.1 (13), `083d048`, Release, on an iPhone 17 Pro simulator (iOS 27.2):
  `pockling://pet` went to the pet's home every time (after a friend's visit, with the menu open, from inside the
  Makeover, from the background, on a cold start), no crash; Makeover is in the home menu and opens the studio.
- **Small bug seen:** on a first launch, the "Your first stamp" card stays on top after a visit link switches scenes
  (its button still closes it). In the next-builds checklist.
- **Submitted by the orchestrator** on 2 Dec 2026 at 18:42 IST (13:12Z), after checking every language's text, dates,
  badge, deep link, territories and art: submission `fc2c7325-6922-4c3d-8121-dc95c72436dd`, WAITING_FOR_REVIEW, holding
  the "Make Your Own Pet" event (`6841965085`).
- **Custom product page "Snow Festival" created, not submitted** (the orchestrator's choice, 2 Dec): page
  `fff4bb9f-ddfa-4c04-9a67-0536cf27b591`, PREPARE_FOR_SUBMISSION, copied from the live 1.5.1's media, deep link
  `pockling://snowfestival`, the December promotional text in en-US, en-GB, es-MX and hi (read back identical). Its
  iPhone set leads with three new real captures, then make, widget, glass, dress, walk, love, feed (bath, talk and sleep
  made room): `docs/aso/store/events/snow-festival-page/01-snow-at-the-window.jpg` (475,679 bytes, SHA-256
  `2fcc0fe9a41e…`), `02-snowy-walk.jpg` (323,381, `ae745f0522c8…`), `03-winter-outfits.jpg` (403,545, `dd6e212c8be3…`),
  all 1206×2622 from the web game with the festival on (`node tools/make-art.mjs snow-page …`, new in
  `tools/make-art.mjs` and `tools/store-shots.mjs`; README in that folder): Mochi at home with snow at the window, on a
  snow-white walk, and in the Closet with the Red scarf (the numbers there are in-game berries, earned by playing). The
  iPad and iPhone Duo sets are as copied. Season: 15 Dec to 14 Jan; hide it after. Once approved, its link is
  `https://apps.apple.com/app/id6829163472?ppid=fff4bb9f-ddfa-4c04-9a67-0536cf27b591`, for the blog's festival post
  (games-content session) and the web game's App Store link during the festival.
  - **Submitted by the orchestrator** on 2 Dec 2026 at 19:04 IST (13:34Z), after checking every language, the link
    and the shots: submission `7bded541-0630-4903-b43c-163c9657468c`, WAITING_FOR_REVIEW (beside the event's own
    submission). **Hide the page after 14 Jan** (custom page visibility off), when the festival ends.


## Baseline: 1 to 30 November 2026

From App Store Connect › Analytics (the "last 30 days" view on 2 Dec 2026 ends on 30 Nov).

| App | Impressions | Unique | Search | Browse | App referrer | Web referrer | Page views (unique) | First-time downloads | Redownloads | Download ÷ unique impressions | Download ÷ unique page views |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Pockling | 4,008 | 2,740 | 2,404 | 280 | 53 | 3 | 227 | 86 | 12 | 3.1% | 37.9% |

- First-time downloads, 17 to 30 Nov, a day: 0, 1, 4, 3, 5, 3, 4, 0, 5, 3, 3, 3, 3, 5 (the last day may be incomplete).
- Downloads by storefront (top): United States 25, India 10, Mexico 7, Australia 4, Türkiye 4, Canada 3, Taiwan 3, Thailand 3.
- Unique impressions by storefront (top): United States 837, India 447, Mexico 199, United Kingdom 120, Türkiye 101, Australia 98, Saudi Arabia 81, Thailand 78.
- Ratings (Apple's lookup, every storefront, 2 Dec): CN 1 (5★), IN 1 (5★), TR 1 (5★), TW 1 (5★).
- Keyword ranks (App Store web search, top 12, 126 searches, 9 not measurable): **0 top-12
  positions** (0 on the earlier baseline): none. Full table: `aso/snap-2026-12-02/ranks-pockling.tsv`.
- Unique impressions to first-time downloads: 3.1%, the best of the four games; page views to downloads: 38%. Reach is
  the gap: Bitfold had 26 times the impressions.
- Nine US and UK pet searches (pet game, cat game, kitten, kitten games, pet games for kids; UK pet games, cat game,
  kitten games, cute pet games) can't be measured: Apple's web search answers them with a server error, on 1 Dec too.
- 1 Dec check (notes folder `aso/snap-2026-12-01-pockling/`): 7th in the US for "create your own pet" and "design your
  own pet". Not in the top 12 even for "cozy pet", which is in its own subtitle.
- Brand search: "pockling" finds only pickle apps in the US and the UK (Apple corrects it) and Pockling first in
  India; "pockling pet" finds it first everywhere.

## Applied: December promotional text (no review needed)

Applied on 2 Dec 2026 between about 03:20 and 03:30 IST through App Store Connect's API from the web session
(`PATCH appStoreVersionLocalizations`), then read back fresh: every localization identical by SHA-256.
Checks before applying: 170 characters at most (longest of all 67: 169), no price words, no third-party names, no
"Cup", no "iPhone Duo", and every fact checked against the live build. The text leads with the Snow Festival (approved event 6839282325: publish 8 Dec, runs 15 Dec to 14 Jan; snow at the window and in the park, seven snowflakes earn a Cozy beanie, a Winter hat and a Red scarf; Pockling 1.4.1 and later), then the creator. Change it after 14 Jan.

| Language | Before | After |
|---|---|---|
| en-US | A tiny friend is waiting in an egg. Hatch it, then make it yours: any color, ears, tail, even wings. It never dies, and it lives on your Home Screen. No ads, ever. | Snow Festival, Dec 15 to Jan 14: snow at your pet's window, a white park, and snowflakes to catch for two cozy hats and a scarf. Make a pet all your own. No ads. |
| en-GB | A tiny friend is waiting in an egg. Hatch it, then make it yours: any colour, ears, tail, even wings. It never dies, and it lives on your Home Screen. No ads, ever. | Snow Festival, 15 Dec to 14 Jan: snow at your pet's window, a white park, and snowflakes to catch for two cosy hats and a scarf. Make a pet all your own. No ads. |
| es-MX | Un amiguito te espera en un huevo. Haz que nazca y hazlo tuyo: cualquier color, orejas, cola, ¡hasta alitas! Nunca muere y vive en tu pantalla de inicio. Sin anuncios. | Festival de la Nieve, del 15 de diciembre al 14 de enero: atrapa copos de nieve y gana dos gorros y una bufanda. Crea tu propia mascota. Sin anuncios. |
| hi | अंडे में एक नन्हा दोस्त इंतज़ार कर रहा है। अपना प्यारा वर्चुअल पेट निकालो, फिर उसे सहलाओ, खिलाओ, नहलाओ और सुलाओ। वह कभी नहीं मरता, और अब होम स्क्रीन पर भी रहता है। | बर्फ़ उत्सव, 15 दिसंबर से 14 जनवरी: खिड़की पर बर्फ़, सफ़ेद पार्क, और फाहे पकड़कर दो गर्म टोपियाँ और एक मफ़लर जीतो। अपना खुद का पालतू बनाओ। कोई विज्ञापन नहीं। |

# Drafts (nothing submitted)

## Draft: in-app event "Make Your Own Pet"

The Snow Festival covers 15 Dec to 14 Jan. A second event, live now and for everyone, puts the creator (1.4) in
front of people searching for pets: event cards show in search results even to people who don't have the app.

| Language | Name (30) | Short description (50) | Long description (120) |
|---|---|---|---|
| English (U.S.) | Make Your Own Pet | Any color, ears, tail, even little wings | Hatch your egg, then make the pet yours: 28 palettes, markings, ears, a tail and tiny wings. Change it any time. |
| English (U.K.) | Make Your Own Pet | Any colour, ears, tail, even little wings | Hatch your egg, then make the pet yours: 28 palettes, markings, ears, a tail and tiny wings. Change it any time. |
| Spanish (Mexico) | Crea tu propia mascota | Cualquier color, orejas, cola, ¡hasta alitas! | Haz que nazca y hazla tuya: 28 paletas, manchas, orejas, cola y alitas. Cámbiale el look cuando quieras. |
| Hindi | अपना खुद का पालतू बनाओ | कोई भी रंग, कान, पूँछ, छोटे पंख भी | अंडे से निकालो, फिर उसे अपना बनाओ: 28 रंग-पट्टियाँ, धब्बे, कान, पूँछ और नन्हे पंख। कभी भी बदलो। |

| Field | Draft |
|---|---|
| Badge | Major Update |
| Purpose | Attract new users |
| Dates | Start as soon as approved (aim: 7 Dec), end 31 days later; it overlaps the Snow Festival, which is fine (five events can be published at once) |
| Deep link | `pockling://pet` (live: opens the pet's home; Makeover is in its menu). **Next build:** add `pockling://makeover` to `PetLinks.swift`, opening the studio, and switch the event to it. |
| Build | 1.5.1 (live) |
| Content it rests on | the studio after hatching: any color or 28 palettes, markings, ears and a tail from any breed, eye color, little wings, Surprise me; Makeover any time (`listing-1.4.md`) |
| Event card (1920×1080) | the studio mid-design, a Drakling with wings, from the web build's renderer (`node tools/make-art.mjs`, as the Snow Festival art was made); no text |
| Details page (1080×1920) | four pets made in the studio side by side, same renderer |

The Snow Festival and 1.5 nominations were submitted on 1 Dec; no new nomination.

## Draft: keywords for the next version

| Localization | Name | Subtitle | Keywords now | Keywords for the next version (chars) |
|---|---|---|---|---|
| en-US | Pockling: Cute Virtual Pet | Create Your Own Cozy Pet | kitten,puppy,custom,design,cat,dog,bunny,fox,dragon,bear,kawaii,hatch,egg,talking,dress,up,widget | `kitten,puppy,cat,bunny,dragon,fox,custom,design,maker,creator,stickers,kawaii,hatch,egg,widget` (94) |
| en-GB | Pockling: Cute Virtual Pet | Create Your Own Cozy Pet | kitten,puppy,custom,design,cosy,cat,dog,bunny,rabbit,fox,dragon,bear,kawaii,hatch,egg,talking,widget | `kitten,puppy,cat,bunny,rabbit,dragon,fox,custom,design,maker,creator,stickers,cosy,hatch,egg,widget` (99) |

- **Dropped:** `dog`, `bear`, `dress`, `up`, `talking` (big generic searches with apps of 40K–500K ratings), and
  `kawaii` in English (U.K.) only, to make room.
- **Kept on purpose:** `cat`, `bunny`, `rabbit`, `dragon` and `fox`, which the Kitten, Bunny and Dragon pages use.
- **Added:** `maker`, `creator`, `stickers` (1.5's iMessage stickers; "pet stickers": every top-3 app has under 25
  ratings).
- **Note:** keywords aren't Pockling's main problem. It ranks for nothing, even its subtitle's "cozy pet", because
  search ranking also weighs downloads and ratings. Installs from events and links, and the first ratings, come
  first.
- **US slots:** as for Bitfold, Korean and Vietnamese localizations would add 200 keyword characters to US search
  (`virtual,pet,cute,game,kitten,puppy,bunny,custom,design,maker,cozy,widget,stickers` style phrases). Optional.
- **Keep the custom pages' words.** A custom page can only use search keywords that are in the version's keyword
  field, and dropping one silently takes it off the page. Every word the live pages use stays in the drafts above:
  Kitten: cat (es-MX gato, gatito; hi बिल्ली, kitten). Bunny: bunny (en-GB also rabbit; es-MX conejo; hi खरगोश, bunny). Dragon: dragon, fox (`custom-pages-1.3.md`). Before saving new fields, read each page's keywords from App Store Connect
  (`GET /iris/v1/appCustomProductPageLocalizations/{id}/searchKeywords`), because pages got new versions since
  those records, and "Create New Version" on a page doesn't copy its keywords.

## Draft: rating prompt fixes for the next build

- **Now:** the most reachable ask of the seven: the pet growing to Kid on its second day of care, the second day in
  a row after a finished activity, and a makeover that changes the look (`web/src/game.js:346–371`,
  `scenes/makeover.js:46`, handled by `ios/Pockling/GameHost.swift:128`).
- **Fixes for the next build:**
  - `rated = true` (`game.js:367`) is set before the screen is checked to be clear, so a level-up banner still showing
    loses the ask and also blocks the streak ask for that launch: set it only once the ask is actually sent, and wait
    for a clear screen as `hud.js:437` does.
  - `hatchedNow` (`game.js:349`) compares with when the app process started, so an app left running overnight skips
    the streak ask: use "pet born before today".
  - A pet that grows in the bath gets no banner and no ask: carry the growth back to home.
  - The Rate row (`web/src/ui/hud.js:344`) logs nothing: log `rate_tap`.
- **All seven apps** use the same NineIO rule: never on the install's first day (`9io.days` ≥ 2), once per
  version, and not in a session that showed the reminders card. 67–78% of installs never have a second day. A shared
  change worth the user's call: let a second session on the install day qualify too (never the install session itself),
  in stocks-bot `games/client/NineIO.swift` (from origin/main), then copy it to every app.
- No app breaks guideline 5.6.1: only the system prompt, no "do you like it?" question, no incentive. Each ask logs
  `review_ask {at, days}`, so the change can be measured per day-2 install.

## Draft: custom product pages for organic traffic

No ads (the user's "no ads for now", 2 Dec 2026). These pages are for people who arrive by a link from our own sites,
shares and posts, where a page that matches what they just saw converts better than the default page. Each goes to
App Review on its own (no new build), shows in App Analytics › Product Pages, and can be hidden after its season.

| Page | When | First shots | Promotional text (English) | Deep link (iOS 18+) | Where the links come from |
|---|---|---|---|---|---|
| Snow Festival | Seasonal, 8 Dec to 14 Jan, then hidden | Snow at the window, a snowy walk in the park, the Cozy beanie, Winter hat and Red scarf on a pet, then the studio and the widget. From the web build with the festival on (`node tools/make-art.mjs`, as the event art was made) or simulator captures. | Snow Festival, Dec 15 to Jan 14: snow at your pet's window, a white park, and snowflakes to catch for two cozy hats and a scarf. Make a pet all your own. No ads. (161) | `pockling://snowfestival` | the web game's App Store link during the festival (`web/src/ui/hud.js`), the blog's festival post and the festival's social videos |
| From the browser | Ongoing | What the app adds to the web game: the Home Screen and Lock Screen widget (shot 02), Messages stickers, the nap Live Activity, then the studio. | Your pet, on your iPhone: on the Home Screen and Lock Screen, in Messages stickers and napping in the Dynamic Island. Hatch it, make it yours. No ads, ever. (156) | `pockling://pet` | the web game's App Store links (`web/src/ui/hud.js`, `web/guide/index.html`), with `&ppid=` and `ct=pockling_web` |

Other languages: translate each promotional text as the version's December text was, within 170 characters. No
search keywords needed (they're link pages); if wanted, they can only use words already in the keyword fields.
Links on our sites belong to the content session's files: hand them the page ids once Apple approves the pages.
