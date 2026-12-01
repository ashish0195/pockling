# Featuring nominations, December 2026 (submitted 1 Dec)

On 1 Dec 2026 the user asked why Pockling stays at about three downloads a day. The answer was reach: in the
30 days to 29 Nov it was shown about a twentieth as often as Bitfold, while converting better. Pockling had
never been nominated for featuring; Bitfold 1.3 and Super Over 1.1 had. The user said "Yes, draft them".

Both nominations were saved as **drafts** on 1 Dec 2026 at 19:28 IST, through App Store Connect's own API from
the web session (iris). They were read back identical (SHA-256 of the description and Helpful Details below).
They are messages to Apple in our own words, so they waited for the user's OK.

**Submitted** on the user's "Yes, submit both" (pockling-duo session) on 1 Dec 2026 at 19:33 IST
(14:03:18Z and 14:03:20Z), by setting `submitted: true` on each. Read back afterwards: both SUBMITTED, the text
unchanged, the event still attached.

App Store Connect › Pockling › Distribution › Featuring › Nominations
(`apps/6829163472/distribution/nominations`) lists them under Submitted.

Apple recommends submitting at least three weeks ahead. The festival starts in two weeks, so it's late.

## 1. The Snow Festival (new content)

| Field | As entered |
|---|---|
| Name | Pockling: the Snow Festival |
| Nomination ID | `a6ce47ba-7c00-427a-8f11-f0941bfe388e` |
| State | Submitted, 1 Dec 2026 at 19:33 IST |
| Type | New Content |
| Publish dates | 15 Dec 2026 to 14 Jan 2027, 12:00 UTC (17:30 IST), the event's start and end |
| Related apps | Pockling only |
| In-app event | Snow Festival 2026 (`6839282325`, approved by 1 Dec) |
| Platforms | iPhone, iPad |
| Countries or regions | The event's 175 |
| Localizations | English (U.S.), English (U.K.), Spanish (Mexico), Hindi |
| Launch in certain markets first | No |
| Pre-order | No |
| Supplemental material | `https://bitfold.9io.ai/pockling/?demo=home&breed=kitling&festival=on`: the web game's home with the festival switched on (demo mode doesn't save) |

**Description** (723 characters, SHA-256 `dab1da2e4240…`):

> Pockling's first Snow Festival runs from December 15 to January 14, as an in-app event. Snow falls past your pet's window and the park turns white for walks and Fetch. A snowflake waits at the window each day, and more turn up on snowy walks: 2, 4 and 7 snowflakes earn a Cozy beanie, a Winter hat and a Red scarf. It gives players a gentle reason to look in on their pet every day over the holidays, with nothing to buy. Pockling is a cozy virtual pet for all ages: hatch an egg, make the pet your own (any color, markings, ears, tail, even little wings), then stroke, feed, bathe and tuck it in. It can never die or run away, and it comes from a small independent studio, with no ads, no in-app purchases and no accounts.

**Helpful Details** (451 characters, `ecbfa3d59423…`):

> Priority: high. This is Pockling's first seasonal event, and its approved in-app event (Snow Festival) is attached. You can see the festival today: the link below opens Pockling's web version, the same game in a browser, with the festival switched on. Accessibility: Pockling follows Reduce Motion, keeps text at 4.5:1 contrast or more, and never relies on color alone. The game is in English; its App Store page is also in Spanish (Mexico) and Hindi.

## 2. Pockling 1.5 (app enhancements)

| Field | As entered |
|---|---|
| Name | Pockling 1.5: make your own pet and take it everywhere |
| Nomination ID | `c3e41ba9-eea4-40c3-88bc-882cad2ca1e1` |
| State | Submitted, 1 Dec 2026 at 19:33 IST |
| Type | App Enhancements |
| Publish dates | 2 Dec 2026 to 14 Jan 2027, 12:00 UTC: 1.5 is already live, so any time in the window |
| Related apps | Pockling only |
| In-app event | None |
| Platforms | iPhone, iPad |
| Countries or regions | 175, the same list |
| Localizations | English (U.S.), English (U.K.), Spanish (Mexico), Hindi |
| Launch in certain markets first | No |
| Pre-order | No |
| Supplemental material | `https://bitfold.9io.ai/pockling/`: the web game, from the egg through the studio |

**Description** (856 characters, `a150f2bc0eeb…`):

> Pockling 1.4 and 1.5 let players make a virtual pet their own, then take it beyond the app. Right after the egg hatches, a studio offers any color or one of 28 palettes, markings, ears and a tail from any breed, eye color and even little wings, with a Surprise me button, and Makeover in the menu changes the look any time. Then the pet travels: send it to visit a friend with a link that carries the pet itself (it opens in the app or in a browser), use it in Messages as stickers in nine moods painted from your own pet, and tuck it in to watch its nap count down as a Live Activity on the Lock Screen and in the Dynamic Island. Its Home Screen, Lock Screen and StandBy widgets show the new look, and on iPhone Duo the pet and its buttons stay clear of the fold. It comes from a small independent studio, with no ads, no in-app purchases and no accounts.

**Helpful Details** (498 characters, `b158fe2a28a9…`):

> Priority: second to our Snow Festival nomination. Pockling 1.5 has been on the App Store since late November, so any time in this window suits us. The link below opens Pockling's web version, the same game in a browser, from the egg to the studio; friends without the app meet a visiting pet there. Accessibility: Pockling follows Reduce Motion, keeps text at 4.5:1 contrast or more, and never relies on color alone. The game is in English; its App Store page is also in Spanish (Mexico) and Hindi.

## Facts behind the text

- The festival: `snow-festival-event.md` (dates, rewards, the event) and `web/src/festival.js`.
- The studio and Makeover: `listing-1.4.md`. Visits, stickers and naps: `listing-1.5.md`.
- Widgets and iPhone Duo: 1.3 and 1.3.1 (`docs/AppStore.md`, README "iPhone Duo").
- Accessibility: `accessibility.md` (Reduce Motion, contrast and colour, all from 1.3.2).
- No ads, no in-app purchases, no accounts, and the pet can't die or run away: `docs/AppStore.md`.
- The game is in English only (Apple's lookup lists `EN`); the store pages are in four localizations.
- The App Store shows an individual developer name, so the text says "a small independent studio", as the
  Bitfold and Super Over nominations do, and names no studio.

## The API, for next time

- `POST /iris/v1/nominations` wants `Content-Type: application/json`; `application/vnd.api+json` gets 415.
- Helpful Details (`notes`) takes at most 500 characters (a 513-character text was refused).
- Required attributes: `name`, `type`, `description`, `publishStartDate`, `submitted`; relationship
  `relatedApps`. `inAppEvents` and `supportedTerritories` are optional relationships (175 territory ids here).
- A nomination's `supportedTerritories` can be read with `?include=supportedTerritories`, not through its
  relationship URL (403).
- **To submit:** "Submit Nomination" on each draft in App Store Connect, or `PATCH` the nomination with
  `submitted: true`.
