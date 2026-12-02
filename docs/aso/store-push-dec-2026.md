# December 2026 store push: Pockling

Started 2 Dec 2026 in the session "store push" (started by the orchestrator, `local_6469bc11`) after the user asked for
"a big push for downloads" on 2 Dec. App Store ID 6829163472. The shared baseline for all seven apps, the keyword-rank
snapshot and the Search Ads plan are in the side-session notes folder (`store-push-dec-2026.md`,
`aso/snap-2026-12-02/`, `search-ads-plan-dec-2026.md`).

Nothing in this file was submitted to Apple. Promotional text needs no review and was applied; everything under
"Drafts" waits for the orchestrator and the user.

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
| en-US | Pockling: Cute Virtual Pet | Create Your Own Cozy Pet | kitten,puppy,custom,design,cat,dog,bunny,fox,dragon,bear,kawaii,hatch,egg,talking,dress,up,widget | `kitten,puppy,cat,bunny,dragon,custom,design,maker,creator,stickers,kawaii,hatch,egg,talking,widget` (98) |
| en-GB | Pockling: Cute Virtual Pet | Create Your Own Cozy Pet | kitten,puppy,custom,design,cosy,cat,dog,bunny,rabbit,fox,dragon,bear,kawaii,hatch,egg,talking,widget | `kitten,puppy,cat,bunny,dragon,custom,design,maker,creator,stickers,cosy,kawaii,hatch,egg,widget` (95) |

- **Dropped:** `dog`, `fox`, `bear`, `dress`, `up` (big generic searches with apps of 40K–500K ratings), `talking` in
  English (U.K.) only, to make room, and `rabbit` (same as `bunny`).
- **Added:** `maker`, `creator`, `stickers` (1.5's iMessage stickers; "pet stickers": every top-3 app has under 25
  ratings).
- **Note:** keywords aren't Pockling's main problem. It ranks for nothing, even its subtitle's "cozy pet", because
  search ranking also weighs downloads and ratings. Installs from ads and events, and the first ratings, come first.
- **US slots:** as for Bitfold, Korean and Vietnamese localizations would add 200 keyword characters to US search
  (`virtual,pet,cute,game,kitten,puppy,bunny,custom,design,maker,cozy,widget,stickers` style phrases). Optional.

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

## Draft: Apple Ads (Search Ads) test, Pockling's part

Exact match, Search results only, Search Match off. Bids are maximum cost per tap (CPT) in US dollars. The
budgets are this app's share of the two total budgets in `search-ads-plan-dec-2026.md` (notes folder).

| Campaign | Storefronts | Daily cap at $10/day | at $25/day | Ad group | Custom product page | Keywords (max CPT) |
|---|---|---|---|---|---|---|
| Pockling US | US | $2.00 | $4.00 | Brand | default page | pockling $0.40, pockling pet $0.40, pockling virtual pet $0.40, pocklings $0.40 |
|  |  |  |  | Make your own pet | Dragon (`3d76ee1a`) | create your own pet $1.00, design your own pet $1.00, make your own pet $1.00, custom pet $0.80, pet creator $0.80, pet maker $0.80 |
|  |  |  |  | Cozy pet | Kitten (`9b4a82bb`) | cozy pet $0.90, cute virtual pet $1.00, virtual pet cat $0.90, tiny pet $0.70, fluffy pet $0.70, kawaii pet $0.70 |
|  |  |  |  | Bunny | Bunny (`84b78ac8`) | bunny game $0.80, virtual bunny $0.70, pet bunny game $0.70 |
| Pockling IN | India | $1.00 | $2.00 | Pets | Kitten (`9b4a82bb`) | virtual pet $0.25, cute pet game $0.25, pet game $0.20, cat game $0.20, virtual pet cat $0.25, kids pet game $0.20, pockling $0.15 |
| Pockling UK/AU/CA | UK, Australia, Canada | off | $1.00 | Brand and creator | Dragon (`3d76ee1a`) | pockling $0.40, create your own pet $0.80, cozy pet $0.70, cute virtual pet $0.80 |

Pockling gets the largest share: it converts best once seen (3.1% of impressions), and in the US and UK its own name
can't be found without an ad. Check that each custom page has the storefront's language (English (U.K.) for the UK
and India campaigns) before attaching it to an ad.
