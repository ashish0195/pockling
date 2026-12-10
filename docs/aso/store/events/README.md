# In-app event images

Each event has a card (1920 × 1080) and a details page (1080 × 1920), drawn with the game's own renderer by
`tools/make-art.mjs` and `tools/art.html`. The App Store sets the event's badge, name and short description over the
lower third, and the app's icon in the card's top right corner. So the images have no words in them, and nothing
important sits in those places. The Snow Festival's images are described in `../../snow-festival-event.md`.

## Make Your Own Pet (made 2 Dec 2026)

The event is a draft in `../../store-push-dec-2026.md`. Nothing has been entered in App Store Connect. Its long
description: "Hatch your egg, then make the pet yours: 28 palettes, markings, ears, a tail and tiny wings. Change it
any time." The images show only that.

| File | Pixels | Bytes |
|---|---|---|
| `make-your-own-pet-card-1920x1080.jpg` | 1920 × 1080 | 197,416 |
| `make-your-own-pet-details-1080x1920.jpg` | 1080 × 1920 | 257,345 |

Both are JPEGs from sips at quality 90, RGB with no alpha. sips writes sRGB untagged, as for the Snow Festival's
images. Running the command again on the same Chrome gives the same bytes.
- On 11 Dec, after Chrome went from 158 to 159, the details page came out the same.
- The card differed only by faint edge pixels in the colour row, which Chrome draws from `web/style.css`.
- The files here are still the 2 Dec ones.

**The card** shows the studio mid-design, on its own stage (the soft background that `scenes/hatch.js` paints for
hatching and the Makeover).
- The pet is a Cubling made over with:
  - the Ocean palette;
  - a Bunling's ears;
  - a Drakling's tail;
  - little wings;
  - violet eyes.
- It's starry-eyed, the face it makes when the Makeover opens.
- Under it is the studio's colour row, drawn as `ui/studio.js` draws it in `web/style.css`: Plum, Ember, Lemon,
  Ocean (chosen, with the pink ring), Bubblegum, Galaxy and the any-colour rainbow.
- In the 1.5.1 app, the Makeover for a pet with this look shows the same pet and the same row. It also has its title,
  tabs and buttons, which the card leaves out.
- The pet and the row span 58 to 700 px down, above the lower third (720 px). The top right corner is empty.

**The details page** shows four pets made in the studio, as a group on the same stage:
- at the back, the winged Cubling from the card, the only one with wings;
- on the left, a Kitling in Galaxy, with a Foxling's ears and tail, the fox marking and amber eyes;
- on the right, a Bunling in Bubblegum, with a Kitling's ears (whiskers come with them), socks and berry eyes;
- in front, a Puppling in Lemon, with a Kitling's curly tail and cocoa eyes, keeping its own patch.

The group spans 254 to 1239 px down; below that is only the stage.

Every look is one the studio can make. Galaxy, Lemon, Ocean and Bubblegum are four of the 28 palettes: the 24 breed
coats and those four (`web/src/catalog.js`, `PALETTES`).

### Making them again

1. Run `tools/serve.py` (or `npm run serve`).
2. Run `node tools/make-art.mjs makeover docs/aso/store/events`.

The command renders `tools/art.html?mode=makeover-card` and `?mode=makeover-details` in headless Chrome. It keeps the
screenshots in `tools/.art` and writes only the two JPEGs to the folder you give it. The pets, their looks and where
they stand are in the `makeover-card` / `makeover-details` branch of `tools/art.html`.

### The deep link

The draft's link is `pockling://pet`. It was checked on 2 Dec 2026 on Pockling 1.5.1 (13): `083d048`, a Release build
on an iPhone 17 Pro simulator with iOS 27.2.
- The link went to the pet's home every time:
  - from a friend's visit;
  - with the menu open;
  - from inside the Makeover;
  - from the background;
  - on a cold start.
- The Makeover is in the home screen's menu.
- No crash reports.

The screenshots are in `build/link-check-151/`, which isn't in git.

## Send Your Pet Visiting (made 9 to 11 Dec 2026)

The event is a draft in `../../store-push-dec-2026.md`: Major Update, 5 Jan to 4 Feb 2027, link `pockling://pet`.
Nothing has been entered in App Store Connect. Its long description: "Send your pet to visit a friend with one link. It
shows up in their Pockling app, or in a browser if they don't have it." The images show a visit as it opens.

| File | Pixels | Bytes |
|---|---|---|
| `pet-visits-card-1920x1080.jpg` | 1920 × 1080 | 197,655 |
| `pet-visits-details-1080x1920.jpg` | 1080 × 1920 | 234,200 |

Both are JPEGs from sips at quality 90, RGB with no alpha, sRGB untagged. Running the command again on 11 Dec, with
Chrome 159, gave the same bytes.

Both show the same friend's pet, just arrived, alone on the visit's own stage (the soft background that
`scenes/hatch.js` paints and `scenes/visit.js` uses):
- The pet is Pip, a Foxling in its tangerine coat.
- His face is the open-mouthed happy face a visit opens with (`scenes/visit.js`).
- His raised paw and lean come from the hello wave that starts every visit (`actor.js`, `wave`). In the game his face
  turns to a smile as he waves.
- A visit shows only the visiting pet, so there's one pet.

**The card**: Pip spans 80 to 671 px down, and his shadow fades by about 703 px, above the lower third (720 px). The
top right corner is empty.

**The details page**: the same Pip, larger, on the stage as a phone standing up paints it.
- He spans 270 to 1039 px down and 96 to 985 px across. He stands a step left of centre, so his tail, out to the
  right, leaves the same room to the edge as his other side.
- His shadow fades by about 1089 px, above 62% of the height (1190 px). Below that is only the stage, where the App
  Store sets the event's name, badge and long description.
- The top 120 px are only stage too.

### Making them again

1. Run `tools/serve.py` (or `npm run serve`).
2. Run `node tools/make-art.mjs visits docs/aso/store/events`.

The command renders `tools/art.html?mode=visits-card` and `?mode=visits-details` in headless Chrome. It keeps the
screenshots in `tools/.art` and writes only the two JPEGs to the folder you give it. Pip's pose and where he stands are
in the `visits-card` / `visits-details` branch of `tools/art.html`, which shares its stage painter with the Makeover's
images.

The details page doesn't use the game's real visit screen:
- That screen's title, caption and "Back to …" button are in English, and these images also go out for Spanish
  (Mexico) and Hindi.
- Its button would sit under the App Store's text.

`tools/store-shots.mjs` keeps a `visit` moment that shoots that screen as the app shows it, for screenshots.

The link `pockling://pet` is the same as Make Your Own Pet's. It was checked on 1.5.1 (13) on 2 Dec (see above).
