# Snow Festival custom product page: iPhone screenshots

These are three screenshots for the Snow Festival custom product page, which is drafted in
`../../../store-push-dec-2026.md`. Nothing has been entered in App Store Connect.
- Each is 1206 × 2622, the size of the live iPhone set (6.3", `APP_IPHONE_61`).
- They're the game's own screens, full screen, with no device frame, captions or added text, and no price words.
- They're JPEGs from sips at quality 90, RGB with no alpha. sips writes sRGB untagged.

| File | Bytes |
|---|---|
| `01-snow-at-the-window.jpg` | 475,679 |
| `02-snowy-walk.jpg` | 323,381 |
| `03-winter-outfits.jpg` | 403,545 |

## Making them again

1. Run `tools/serve.py` (or `npm run serve`).
2. Run `node tools/make-art.mjs snow-page docs/aso/store/events/snow-festival-page`.

The command runs three moments from `tools/store-shots.mjs`: `snow-page-window`, `snow-page-walk` and
`snow-page-outfits`.
- They run in headless Chrome on the `phone-6.3` device: 402 × 874 CSS pixels at a device pixel ratio of 3, with an
  iPhone's safe areas.
- The screenshots stay in `tools/.art/phone-6.3`. Only the JPEGs go to the folder you give it.
- Each run gives the same scenes, with the falling snow and the clouds in different places.

## The URLs and flags

Each shot is the web game, `web/?demo=…&festival=on`.
- `festival=on` makes a Snow Festival stand in for the games service's list (`web/src/app.js`).
- The game then runs its real festival code (`web/src/festival.js`, in the app since 1.4.1): snow at the window and
  in the park, the day's snowflakes, the ❄️ button and the three rewards.
- The stand-in event's dates aren't the real ones, but no date shows on these screens.
- `web/src` is the same as in the live 1.5.1 (`083d048`).

The pet is the same in all three: Mochi, the Make Your Own Pet event's Cubling.
`<pet>` = `breed=cubling&coat=milktea&look=palette:ocean,ears:bunling,tail:drakling,wings:1,iris:violet`

1. **`01-snow-at-the-window.jpg`**: `demo=home&<pet>&hour=18.5&days=12&tummy=85&love=90&fun=80&energy=90&clean=95&head=beanie&neck=scarf&festival=on`
   - Home at dusk, with snow falling past the window and the day's snowflake waiting in it.
   - The festival's ❄️ button is on the right.
   - Mochi wears the Cozy beanie and the Red scarf.
   - The usual home bar and dock are there (Feed, Wash, Play, Walk, Sleep).
2. **`02-snowy-walk.jpg`**: `demo=walk&<pet>&hour=11&days=12&energy=90&head=santa&neck=scarf&festival=on`
   - The park has turned white, and snow is falling.
   - Mochi wears the Winter hat and the Red scarf, walking towards a berry and the day's first snowflake on the
     path.
   - A finger held ahead walked it there, so the walk hint has gone. The finger has let go, so there's no lead.
   - The walk's top bar reads 0 berries, 0 snowflakes, 17 m, Home.
3. **`03-winter-outfits.jpg`**: `demo=home&<pet>&hour=18.5&days=12&tummy=80&love=90&fun=80&energy=90&clean=95&head=santa&neck=scarf&festival=on`
   - In this one, all three of the festival's clothes have been earned.
   - Mochi wears the Winter hat and the Red scarf, with snow at the window above.
   - The Closet is open at Neck, with the Red scarf chosen. The other neck things show their berry costs.
   - Neck is used rather than Hats because Hats is taller and pushes the pet's ears up under the top bar.

A pet wears one hat at a time. So the Cozy beanie is in 01, the Winter hat is in 02 and 03, and the Red scarf is in
all three. These are the festival's three rewards (`festival.js` `DEFAULTS.outfits`: beanie, santa, scarf).
