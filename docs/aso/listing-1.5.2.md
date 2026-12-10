# Pockling 1.5.2 (14): a Makeover link, a rating ask that isn't lost, and the day's card stays with home

Started 9 Dec 2026 in the session "Reminders that reach players, in every app", from the orchestrator's growth brief.
It quoted the user: "We want very solid growth on all our apps, and we're not seeing any of it." and "I'm sleeping, so
you have all the permissions. Just go ahead and make the fixes for the app on the ASO part, on the search part, on
whatever, and fix it for all the apps." The checklist is the orchestrator's `next-builds-dec-2026.md`. The weekly
usage limit stopped the work on 9 Dec; it went on on 11 Dec.

## What changed

- **`pockling://makeover` opens the Makeover studio** (`fc4db89` in `PetLinks.swift`, `43da317` on the web side).
  - Like the other links, it closes a menu and leaves any other scene for home first. The studio opens once home is
    up, through the menu's own Makeover.
  - An asleep pet stays in bed, with the menu's usual word about it.
  - Already in the studio, the link leaves it as it is, an unsaved look included.
  - With no pet yet, or mid-hatch, nothing happens.
  - For the "Make Your Own Pet" event, whose link is `pockling://pet` today. Switch it once 1.5.2 is live.
- **NineIO is stocks-bot `4a5626e`** (`fc4db89`): a second session on the install day can ask for a rating, never
  the install session.
- **A rating ask that isn't lost** (`b134a9c`):
  - Growing up and a kept streak share one ask a day, counted only once the ask has reached the app.
  - The ask waits up to 14 s for a clear home screen, as the reminders card does, so a love level card closed after
    the growth's no longer swallows it.
  - "Not in the launch the pet hatched in" is now "the pet was born before today", by the calendar. So an app left
    open overnight asks on the next day's streak.
  - A growth in a scene that can't show it (the bath, a game played again) comes home with its banner and new
    stage. 1.5.1 didn't show it at all.
  - Settings' Rate row logs `rate_tap` before opening the write-a-review page.
- **The day's stamp card stays with home** (`10fd5bd`). "Your first stamp" or "A new day!" belongs to home.
  - A visit link that switches scenes sets the card aside without closing it, and "Back to <name>" brings it back.
  - A card that comes while the game is elsewhere waits for home.
  - In 1.5.1, on a first launch, it stayed on top of a friend's pet.
- **The website's App Store links** (`39d085d`): `pt=129699329&ct=pockling_web`.
  - From 15 Dec 2026 to 14 Jan 2027, by the reader's own date, they open the Snow Festival's custom product page
    (`ct=pockling_web_festival`, `ppid=fff4bb9f-ddfa-4c04-9a67-0536cf27b591`), the store push's link.
  - In the web game's "Get the app", "Get Pockling for iPhone" at a friend's pet, and the guide.
  - The in-app Rate row is unchanged.

## Tests

- **Web:** `npm test` 91 of 91. New tests cover the App Store links' dates and time zones, and "born before today"
  across a daylight-saving change.
  - The smoke flows `rating`, `overnight`, `links` and `storelinks` are new or extended. Each new check fails on
    the code before its fix.
  - The full smoke run passed 29 of 30. `app` once counted 3 saves instead of 4, and passed 2 of 2 reruns.
- **Native:** 28 tests in 2 suites, 0 failures (iOS 27.2 simulator), the `pockling://makeover` parsing included
  (`PetLinkTests`).
- The simulator builds below were signed for the simulator with their entitlements, so the App Group container
  exists as on a phone. Builds made with `CODE_SIGNING_ALLOWED=NO` have none, and iOS doesn't keep notification
  permission for them across an uninstall.
- **The tap, end to end** (`tools/tap-test.sh debug`): 1.5.2 (14) Debug, fresh, iPhone 17 Pro simulator (iOS 27.2).
  Both pass: cold and warm, the banner tapped and "Your Pockling" on screen.
- **The rating ask, end to end** (the smoke test's `overnight` flow in the real Debug app, the first session put on
  the day before with `-9io.firstSessionAt`):
  - Biscuit hatched; on that day, a game that ended well didn't ask.
  - The game's clock was moved a day on in the same launch. "A new day!" came, the streak went to 2, and the next
    game that ended well asked. NineIO logged `review_ask` {at: streak} 1.1 s after the round ended, set
    `9io.reviewedVersion` to 1.5.2, and iOS's prompt ("Enjoying Pockling?") showed over Biscuit at home.
- **`pockling://makeover`** on the upgraded Release app, with Mochi (`xcrun simctl openurl`, then the tap driver):
  - Cold (not running): iOS's "Open in Pockling?" alert, Open, then "Mochi's makeover" with "Keep it like this".
  - Warm (Mochi at home, Settings in front): the studio again.
  - The app was in front both times, with no crash report.
- **Upgrade from the live 1.5.1 (13)** (Release, `083d048`) to 1.5.2 (14) (Release, `39d085d`):
  - On 1.5.1: notifications allowed, then Mochi hatched and a snack game played.
  - **The save:** all 37 fields kept, none added. Only the pet's needs and `lastTick` moved, with the clock.
  - **Preferences:** all 8 keys kept. New: `9io.firstSessionAt` and `9io.sessions` (NineIO's rating counters).
  - **The App Group:** the same 20 files (the pet's pictures, 9 stickers, `widget.json`), 18 byte-identical.
    - `widget.json` has the same 694 fields; only the times its moments were made moved (rebuilt at launch).
    - `PetArt/c136nwn7.json` has the same 6 values.
  - Mochi on screen after the update, and both taps pass on the upgraded app with no setup. No crash reports.
- **Not checked:**
  - a real iPhone;
  - the rating prompt in a TestFlight or App Store build: TestFlight never shows it, and the App Store build shows it
    at most three times a year;
  - `layout-duo-book` (the iPhone Duo smoke flow) fails most runs before and after these changes: the hide game
    sometimes puts the pet on the crease. Not part of 1.5.2.

## Listing text for 1.5.2

The keywords on the 1.5.2 version page come from the store push's record (`store-push-dec-2026.md`). Still to enter:
What's New, the review notes and the build.

What's New (no emoji, which App Store Connect refuses there; no price words):

- en-US and en-GB: Growing up in the bath, or mid-game, now gets its celebration once your pet is home. The day's
  stamp card waits for you at home instead of covering a friend's pet after a visit link. And a link to the
  Makeover studio opens it straight away.
- es-MX: Crecer en el baño, o a mitad de un juego, ahora tiene su celebración cuando tu mascota vuelve a casa. La
  tarjeta del sello del día te espera en casa en lugar de tapar la mascota de un amigo después de un enlace de
  visita. Y un enlace al estudio de Makeover lo abre de inmediato.
- hi: नहाते समय या खेल के बीच बड़ा होने का जश्न अब तब होता है जब आपका पालतू घर लौटता है। आज का स्टैम्प कार्ड अब
  किसी दोस्त के पालतू को ढकने की बजाय घर पर आपका इंतज़ार करता है। और Makeover स्टूडियो का लिंक उसे सीधे खोलता है।

A native speaker should still read the Spanish and Hindi.

Review notes: a first paragraph for 1.5.2, with the rest as in 1.5.1:

> Pockling 1.5.2 adds a pockling://makeover link that opens the Makeover studio, for our in-app events. It also
> fixes two small things: a pet that grew up in the bath now gets its celebration back home, and the day's stamp
> card no longer covers a friend's pet after a visit link. To try the link, hatch a pet, then open
> pockling://makeover in Safari.

## The build

Archived unsigned from `39d085d` (`ios/build/release-1.5.2/`, git-ignored).
- The widget and the Messages extension were signed ad hoc with their entitlements (the App Group).
- Then the app was signed with `aps-environment` production and the App Group.
- Then the archive was exported with automatic signing.

The IPA:
- 21,424,530 bytes, SHA-256 `c5a0ecef2517a80a…`;
- 1.5.2 (14) on the app, the widget and the Messages extension, each Apple Distribution 9X9HQVQ78G;
- `get-task-allow` false;
- push production and `group.app.pockling.Pockling` on the app, the App Group on both extensions;
- `ITSAppUsesNonExemptEncryption` false;
- the bundled game has `web/src/appstore.js` and the Makeover link in `web/src/app.js`.

## Status

- 9 Dec 2026: the native commit (`fc4db89`, rebased). The weekly usage limit stopped the session that evening.
- 11 Dec 2026: the web game's four commits (`b134a9c`, `10fd5bd`, `43da317`, `39d085d`), made by a helper and
  reviewed, then the tests above.
- 11 Dec 2026, 01:44 IST: **the website deployed** from this tree (`tools/deploy.sh`).
  - Changed on the server: `style.css`, `guide/index.html`, `src/app.js`, `src/appstore.js` (new), `src/game.js`,
    `src/platform.js`, `src/state.js`, `src/scenes/home.js`, `src/scenes/visit.js` and `src/ui/hud.js`.
  - `style.css` and `src/platform.js` carry 1.5 (12)'s reminders card, which is app-only. It hadn't been deployed:
    later deploys sent single pages.
  - Nothing was deleted. Afterwards, all 50 web files' MD5s matched the live site, which nginx serves with
    `no-cache`.
- 11 Dec 2026, 01:45:40 IST: **build 14 uploaded** (`xcodebuild -exportArchive`, destination upload, Xcode's
  account). Apple's analysis took 11 minutes.
- **Still to do in App Store Connect,** whose web session was signed out (401) that night. These steps wait for the
  user's sign-in and the orchestrator:
  1. Create version 1.5.2.
  2. What's New as above in en-US, en-GB, es-MX and hi.
  3. Keywords from `store-push-dec-2026.md` ("Draft: keywords for the next version"). Read each custom page's keywords
     first, so none is dropped.
  4. The review notes with the 1.5.2 paragraph at the top, under 4,000 characters.
  5. Attach build 14 once it's VALID.
  6. A draft submission, handed to the orchestrator unsubmitted.
- Once 1.5.2 is live: the "Make Your Own Pet" event's deep link goes from `pockling://pet` to `pockling://makeover`.
