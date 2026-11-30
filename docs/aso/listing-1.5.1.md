# Pockling 1.5.1 (13): notes that open the game, and much quirkier ones

Started 1 Dec 2026 in the session "Reminders that reach players, in every app", from the user's report, relayed by
the orchestrator: "I got a couple of notifications from Bitfold and Pockling. I won't say that the notifications
were really good. I feel they need to be much better and much more quirky so that users get attracted and come
back and play the game, but when I clicked on those notifications, nothing happened. It did not even open the
app, so there's something that's definitely breaking."

## Why a tap did nothing

On iOS 27 every tap on a notification that launched or resumed Pockling aborted it before it opened.
- NineIO's notification delegate methods were `nonisolated async`, so UIKit's completion handler ran on Swift's
  cooperative thread pool.
- UIKit's completion work (the app's snapshot and state restoration) asserts the main thread on iOS 27.
- The games service showed the same pattern: `notif_open` and `play` arrived from iOS 27 phones, then nothing.
  Taps on iOS 17 and 26 opened normally.
- Every 9io game had the same code; it wasn't the user's phone.

The fix is stocks-bot `bb46cf7`, the completion-handler forms, called back on the main thread. `ios/Pockling/NineIO.swift` is
that file unchanged (`b8945be`).

## The new notes

The user's ask: much better and much quirkier. The orchestrator checked six sample lines for tone on 1 Dec 2026,
fixed one and kept them English-only, like the app. The fix: the food line had an 🍎 whatever the pet's
favourite food, and a muddled "I".

- **30 everyday lines** in the pet's own voice. Each title is a hook ("Mochi is yawning in cursive", "Mochi
  challenged the duck", "Mochi has a secret"), and the body is the pet talking.
- **Shorter:**
  - titles are 30 characters at most with a name of up to 8 letters, and 36 with the longest a name can be
    (12, or "Your Pockling"); they were 40;
  - bodies are 90 at most (were 110).
- **The food lines** name the pet's own favourite (a fishy, a carrot, some crunchies, a honey pot, an apple, a hot
  chili) and carry no emoji. A test checks that every line with `{food}` has none.
- **Unchanged:**
  - wants and invitations take turns;
  - a want goes out only if the game will show it that evening;
  - the streak line, the growing-up lines, the come-back line on the third day away, and the egg lines before a
    hatch;
  - no line two days running, at most one emoji, no price words, no tips;
  - new: no guilt words (a test's list).
- Ids are kept where a line's role is the same, so the week's no-repeat memory carries across the update.

The lines are in `ios/Pockling/ReminderPlan.swift`. Some of them:

| id | when | title | body |
| --- | --- | --- | --- |
| hungry.favourite | hungry | {name}'s tummy said a word | It said "snack". Pretty sure it means {food}. Right now, please. |
| sleepy | sleepy | {name} is yawning in cursive | Fancy yawns. Big ones. Tuck me in before I yawn the lights out. 🌙 |
| bored.duck | bored | {name} challenged the duck | To Hide and Seek. The duck is terrible at it. Play with me instead? |
| secret | awake | {name} has a secret | It's about the cloud outside my window. Only telling you in person. ☁️ |
| spot | awake | {name} kept your spot warm | On the rug. It's extra toasty now. Come sit with me? 💗 |
| dirty.bath | dirty | {name} found the mud. Again. | Or the mud found me. A bubbly bath and the fluffy towel, please? 🫧 |
| hungry.note | hungry | {name} wrote a menu | Item one: {food}. Item two: also {food}. The kitchen opens when you do. |
| streak | any | {n}-day streak with {name} | Visit today and we make it {next}. Today's sticker is waiting for our stamp book. |
| comeback | any | {name} is watching the door | No rush. A very fluffy hello is waiting whenever you're ready. |

## Tests

- **The tap, end to end:** `tools/tap-test.sh` runs stocks-bot's `games/client/tests/tap-test.sh`. A reminder that
  opens the pet is tapped twice, with Pockling not running and in the background. Each tap must bring up the
  game's page ("Your Pockling") and leave no crash report.
  - **1.5.1 (13)**, Debug, on an iPhone 17 Pro simulator (iOS 27.2): both pass.
- **Upgrade from the live 1.5 (12)** (Release) to 1.5.1 (13) (Release). On 1.5: notifications allowed, and Mochi's
  save from the 1.4 tests (a kitling with a made-up look).
  - All 5 data files byte-identical (Mochi's save included), and all 8 preference keys kept.
  - On the upgraded app, both taps pass with no setup.
- **Unit:** `ReminderPlanTests` updated: the new limits, no guilt words, no emoji in the food lines, and the new
  titles.
- **Not checked:**
  - a real iPhone;
  - taps from Notification Center and the Lock Screen, which open no app when XCUITest taps them on the iOS 27.2
    simulator; those taps go through the same fixed delegate methods.

## Listing text for 1.5.1

What's New (no emoji, which App Store Connect refuses there; no price words):

- en-US: Tapping your pet's 6 pm note now opens Pockling straight away. On iOS 27 it could close the app instead.
  And the notes are all new: shorter, sillier, and full of what your pet got up to today. The Snow Festival
  starts on December 15!
- en-GB: the same, with "starts on 15 December!".
- es-MX: Al tocar la nota de las 6 p. m. de tu mascota, Pockling se abre de inmediato. En iOS 27 podía cerrarse.
  Y las notas son totalmente nuevas: más cortas, más chistosas y llenas de lo que tu mascota hizo hoy. ¡El
  Festival de la Nieve empieza el 15 de diciembre!
- hi: शाम 6 बजे आपके पालतू के नोट पर टैप करते ही अब Pockling तुरंत खुलता है। iOS 27 पर ऐप बंद हो सकता था। और नोट
  बिल्कुल नए हैं: छोटे, मज़ेदार, और इस बारे में कि आपके पालतू ने आज क्या किया। स्नो फ़ेस्टिवल 15 दिसंबर से शुरू!

A native speaker should still read the Spanish and Hindi.

## Status

- 1 Dec 2026: the tap fix `b8945be`; the new notes and the build follow.
- 1 Dec 2026, 05:16:04 IST (30 Nov 23:46:04Z): **submitted by the orchestrator**, draft `db5967a9-7077-4930-aa83-a91c83a8426f`, WAITING_FOR_REVIEW, releasing automatically once approved.
  - **Checked first:**
    - the draft holds only version 1.5.1 (`541fda5f`), with build 13 VALID;
    - keywords, descriptions, promotional text, links, screenshots (the iMessage sets included) and the preview are identical to the live 1.5;
    - What's New in all four languages names the tap fix and the new notes.
