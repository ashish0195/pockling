#!/usr/bin/env python3
"""Builds Pockling's press kit, https://bitfold.9io.ai/pockling/press/, into press/ at the repo's root (tools/deploy.sh copies it
with the rest of web/):

    python3 tools/press.py

It writes press/index.html (fact sheet, short and long descriptions, the story, key features, screenshots, the
app preview, the icon and key art) and README.txt (the same in plain text), copies the store art from docs/aso/store/
and the app icon into press/files/ (the iPhone screenshots as the store has them, the iPad shot and the key art
scaled for the web, each with a small preview for the page), and zips README.txt with the images. The preview video
is its own download, not in the zip.

The words follow docs/aso/listing-1.5.1.md (the live 1.5.1), 1.5's and 1.4's records and the README; release dates,
version and size are Apple's (lookup of 2 December 2026). Pockling is never called "made for iPhone Duo", and nothing
here is aimed at children. No image shows the food tray's prices.

Standard library only, plus sips (macOS) for the scaled copies and ffmpeg, if it's installed, for the preview's
poster frame. tools/.art/press-source.txt (git-ignored) records what each made file came from, so a run that
changes nothing makes nothing. It lives outside web/ because the iOS app bundles web/ as it stands, and the kit is about 20 MB.
"""
from __future__ import annotations

import datetime
import hashlib
import html
import json
import shutil
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "press"  # outside web/, which the iOS app bundles; tools/deploy.sh stages it as press/
STORE_ART = ROOT / "docs" / "aso" / "store"
ICON = ROOT / "ios" / "Pockling" / "Assets.xcassets" / "AppIcon.appiconset" / "AppIcon.png"

PRESS_CONTACT = "admin@9io.ai"  # the press contact: change it here and run this again
UPDATED = "2026-12-02"          # the day the facts were checked against Apple's lookup
SITE = "https://bitfold.9io.ai/pockling"
STUDIO = "https://9io.ai"
APP_ID = "6829163472"
STORE = f"https://apps.apple.com/app/id{APP_ID}?pt=129699329&ct=press-pockling&mt=8"
ZIP_TIME = (2026, 12, 2, 0, 0, 0)

FACTS = [  # (label, text); the page links the ones in LINKED
    ("Game", "Pockling, on the App Store as Pockling: Cute Virtual Pet"),
    ("Developer", "9io"),
    ("Released", "5 November 2026"),
    ("Current version", "1.5.1, 1 December 2026"),
    ("Platforms", "iPhone and iPad with iOS 17 or later. The same game plays in a web browser at bitfold.9io.ai/pockling"),
    ("Price", "Free, with no in-app purchases, no ads and no accounts"),
    ("Age rating", "4+"),
    ("Size", "About 25 MB (24.9 MB)"),
    ("Languages", "English"),
    ("Category", "Games (Simulation and Family)"),
    ("Privacy", "The app sends 9io anonymous usage data, which players can switch off in Settings. App Store label: "
                "Data Not Linked to You. Nothing said to the pet leaves the device"),
    ("Website", f"{SITE}/"),
    ("App Store", STORE),
    ("Press contact", PRESS_CONTACT),
]
SHORT = ("Pockling is a cute virtual pet for iPhone and iPad. You hatch a tiny, very fluffy creature from an egg, make it "
         "your own, and look after it on your device's real clock.")
LONG = [
    "Pockling is a cute virtual pet for iPhone and iPad, made by 9io. You pick one of six eggs, tap until it cracks and "
    "meet your Pockling, a very small, very fluffy creature with enormous eyes. The six kinds are the Kitling, Bunling, "
    "Puppling, Cubling, Foxling and Drakling, each in four coats. Straight after hatching, the Make it yours studio lets "
    "you change its colour (any colour at all), markings, ears, tail and eyes, and even give it little wings.",
    "Looking after it happens under your fingers. Stroke it and it purrs, and in the app you feel the purr in your hand. "
    "Drag a snack up to its mouth; every kind has favourites and one food it can't stand. At bath time you soap it into "
    "a ball of bubbles, rinse it and rub it dry until it poofs up to twice its size. On walkies it trots along on a "
    "little lead through a park full of berries, butterflies, muddy puddles and other Pocklings, and the games are "
    "Fetch, Snack Drop and Hide and Seek. Say something and it says it straight back in a squeaky little voice.",
    "It lives on the real clock. The sky through its window follows your day, it gets hungry and sleepy on time, and it "
    "grows from a baby to a kid to all grown up as you care for it. It can never die or run away, and if you've been "
    "away it's just very glad to see you. A widget keeps it on your Home Screen, on your Lock Screen and in StandBy, it "
    "comes to Messages as stickers of your own pet, its naps count down on the Lock Screen and in the Dynamic Island, "
    "and a link from its card sends it to visit a friend. There are no ads, no in-app purchases and no accounts.",
]
STORY = [
    "9io built Pockling at the end of October 2026 as one game for the web and for iPhone and iPad. It's written in "
    "plain JavaScript modules with no build step and no dependencies, and drawn with WebGL 2. Every picture in it, from "
    "the fur and the food to the rooms and the park, is painted by code when the game starts, so it has no image files "
    "apart from its icons, and its sounds are made by code too. The pet is a soft-bodied rig that moves on springs, "
    "with its eyes and mouth drawn in a shader so they can melt from one expression into the next.",
    "The iPhone and iPad app is the same game inside a thin native shell, which adds the purr you can feel, talk-back, "
    "reminders, the widget, the Messages stickers and the nap on the Lock Screen. It came out on the App Store on 5 "
    "November 2026. Later versions added the Home Screen widget, then the Make it yours studio and Makeover, then visits "
    "by link, stickers and naps, and version 1.5.1 arrived on 1 December 2026. The same game also plays in a browser at "
    "bitfold.9io.ai/pockling, free and with no sign-up.",
]
FEATURES = [
    ("Six kinds to hatch", "Kitling, Bunling, Puppling, Cubling, Foxling and Drakling, each in four coats."),
    ("Make it yours", "Straight after hatching, choose its colour (any colour at all), markings, ears, tail and eyes, "
                      "even little wings. Makeover in the menu gives it a new look any time."),
    ("All the love", "Stroke it and it purrs, and you feel the purr in your hand. Boop its nose, tickle its tummy until "
                     "it rolls over laughing, or hold it for a cuddle."),
    ("Feeding", "Drag a snack up to its mouth and watch it nibble. Every pet has favourites, and one food it can't "
                "stand."),
    ("Bath time", "Soap it into a ball of bubbles, rinse it, rub it dry until it poofs up, squeak the duck and stay for "
                  "the rainbow."),
    ("Walkies", "It trots along on a little lead through the park, past berries, flowers, butterflies, muddy puddles "
                "and other Pocklings, with fireflies at night."),
    ("Games", "Fetch, Snack Drop, and Hide and Seek, where it is very bad at hiding."),
    ("It talks back", "Say something and it says it right back in a squeaky little voice, lips moving in time. Nothing "
                      "you say leaves your device."),
    ("Grows with you", "It lives on the real clock and grows from a baby to a kid to all grown up. Come back each day "
                       "to fill the stamp book, and spend berries on 15 outfits, 6 rooms and treats."),
    ("Beyond the app", "A widget for the Home Screen, Lock Screen and StandBy, stickers of your own pet in Messages, "
                       "naps that count down on the Lock Screen and in the Dynamic Island, and visits by link."),
    ("Kind by design", "No ads, no in-app purchases, no accounts and no timers that nag you. It can never die or run "
                       "away."),
]
SHOTS = [  # (file in docs/aso/store/, caption): the live listing's screenshots
    ("iphone-6.9/01-glass.jpg", "Mochi, a peach Kitling, with its nose to the glass"),
    ("iphone-6.9/02-make.jpg", "Make it yours: a Kitling given a Bunling's ears, a Foxling's tail, little wings and a "
                               "lilac coat"),
    ("iphone-6.9/03-widget.jpg", "The Pockling widget on an iPhone Home Screen, in medium and small"),
    ("iphone-6.9/04-love.jpg", "Stroked, it purrs, and hearts float up"),
    ("iphone-6.9/05-feed.jpg", "Feeding time: a Bunling and its favourite, a carrot"),
    ("iphone-6.9/07-walk.jpg", "Walkies on a little lead, meeting another Pockling in the park"),
    ("iphone-6.9/08-talk.jpg", "A mint Drakling saying it back in a squeaky voice"),
    ("ipad-13/09-sleep.jpg", "Bedtime on iPad, under the star projector"),
]
PREVIEW = ("preview/pockling-preview.mp4", "Mochi, a peach Kitling, presses its nose to the glass, gets a fish, has a "
                                           "bath, goes for walkies, plays Hide and Seek and goes to bed")
KEY_ART = ("creative/header-3840x1646.jpg", "Key art: five Pocklings under the Pockling name and the line \"A tiny "
                                            "friend who lives behind your screen\"")
ABOUT_9IO = ("9io is an independent product engineering studio. It builds software for companies as their senior "
             "technical team and makes its own products, including the iPhone and iPad games Bitfold, Football Kick, "
             "Pockling, Super Over, Crownfold, Evenfold and Pathfold, and the Diwali party game Chakri.")

CSS = """
.lede { font-size: 17px; }
.facts { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 18px; margin: 12px 0 6px; }
.facts dt { font-weight: 800; color: var(--ink); }
.facts dd { margin: 0; color: var(--soft); overflow-wrap: anywhere; }
@media (max-width: 520px) { .facts { grid-template-columns: minmax(0, 1fr); gap: 2px; } .facts dd { margin-bottom: 10px; } }
.button { display: inline-block; margin: 12px 0 4px; padding: 12px 20px; border-radius: 999px; background: #ad2c55;
  color: #fff; font-weight: 800; text-decoration: none; }
.grid { list-style: none; padding: 0; margin: 14px 0 6px; display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 16px; }
.grid li { margin: 0; }
.grid a { display: block; text-decoration: none; font-weight: 600; }
.grid img { display: block; width: 100%; height: 230px; object-fit: contain; border-radius: 14px; background: #fbeee9; }
.grid span { display: block; margin-top: 6px; font-size: 14px; line-height: 1.35; color: var(--soft); }
.grid small { display: block; margin-top: 2px; font-size: 12.5px; font-weight: 500; color: var(--soft); }
.grid.wide { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
.grid.wide img { height: auto; max-height: 280px; }
.film { display: grid; gap: 14px; margin: 14px 0 6px; align-items: start; }
@media (min-width: 600px) { .film { grid-template-columns: 260px minmax(0, 1fr); } }
.film video { display: block; width: 100%; max-width: 260px; height: auto; border-radius: 22px; background: #2b1f26; }
.film p { margin: 0; }
"""


def esc(s) -> str:
    return html.escape(str(s), quote=True)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def image_size(p: Path):
    """(width, height) of a PNG or JPEG, from its header."""
    data = p.read_bytes()[:65536]
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    i = 2
    while data[:2] == b"\xff\xd8" and i + 9 < len(data):
        if data[i] != 0xFF:
            i += 1
            continue
        if data[i + 1] in (0xC0, 0xC1, 0xC2):
            return int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return None


def mp4_info(p: Path):
    """(seconds, width, height): the movie's duration (moov/mvhd) and the first video track's size (tkhd)."""
    data = p.read_bytes()

    def boxes(start, end):
        i = start
        while i + 8 <= end:
            size, kind, head = int.from_bytes(data[i:i + 4], "big"), data[i + 4:i + 8], 8
            if size == 1:
                size, head = int.from_bytes(data[i + 8:i + 16], "big"), 16
            elif size == 0:
                size = end - i
            if size < head:
                return
            yield kind, i + head, i + size
            i += size

    seconds, width, height = 0.0, 0, 0
    for kind, s, e in boxes(0, len(data)):
        if kind != b"moov":
            continue
        for k2, s2, e2 in boxes(s, e):
            if k2 == b"mvhd":
                v1 = data[s2] == 1
                scale = int.from_bytes(data[s2 + (20 if v1 else 12):s2 + (24 if v1 else 16)], "big")
                length = int.from_bytes(data[s2 + 24:s2 + 32] if v1 else data[s2 + 16:s2 + 20], "big")
                seconds = length / scale if scale else 0.0
            elif k2 == b"trak" and not width:
                for k3, s3, e3 in boxes(s2, e2):
                    if k3 == b"tkhd":
                        at = s3 + (88 if data[s3] == 1 else 76)
                        width = int.from_bytes(data[at:at + 4], "big") >> 16
                        height = int.from_bytes(data[at + 4:at + 8], "big") >> 16
    return seconds, width, height


def megabytes(n: int) -> str:
    return f"{n / 1_000_000:.1f} MB"


class Files:
    """press/files/: copies and scaled versions of the art, remade only when their source changes."""

    def __init__(self):
        self.dir = OUT / "files"
        self.dir.mkdir(parents=True, exist_ok=True)
        self.stamp_path = ROOT / "tools" / ".art" / "press-source.txt"  # git-ignored, so it never deploys
        self.stamp_path.parent.mkdir(parents=True, exist_ok=True)
        self.stamps, self.made = {}, set()
        if self.stamp_path.exists():
            for line in self.stamp_path.read_text().splitlines():
                name, _, digest = line.partition(" ")
                if digest:
                    self.stamps[name] = digest

    def copy(self, src: Path, name: str) -> Path:
        out = self.dir / name
        data = src.read_bytes()
        if not out.exists() or out.read_bytes() != data:
            out.write_bytes(data)
        self.made.add(name)
        return out

    def scaled(self, src: Path, name: str, args: list) -> Path:
        key = sha(src.read_bytes() + " ".join(args).encode())[:16]
        out = self.dir / name
        if not (out.exists() and self.stamps.get(name) == key):
            if not shutil.which("sips"):
                raise SystemExit(f"sips (macOS) is needed to make files/{name}")
            subprocess.run(["sips", "-s", "format", "jpeg", *args, str(src), "--out", str(out)], check=True,
                           capture_output=True)
            self.stamps[name] = key
        self.made.add(name)
        return out

    def preview(self, full: Path, box: int) -> Path:
        return self.scaled(full, f"{full.stem}.preview.jpg", ["-s", "formatOptions", "70", "-Z", str(box)])

    def poster(self, video: Path, name: str, width: int):
        key = sha(video.read_bytes() + f"poster 1s {width}".encode())[:16]
        out = self.dir / name
        if not (out.exists() and self.stamps.get(name) == key):
            ffmpeg = shutil.which("ffmpeg")
            if not ffmpeg:
                if out.exists():
                    self.made.add(name)
                    return out
                print("note: no ffmpeg, so the preview has no poster frame")
                return None
            subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", "1", "-i", str(video), "-frames:v", "1",
                            "-vf", f"scale={width}:-2", "-q:v", "4", str(out)], check=True, capture_output=True)
            self.stamps[name] = key
        self.made.add(name)
        return out

    def finish(self) -> None:
        for p in self.dir.iterdir():
            if p.is_file() and p.name not in self.made:
                p.unlink()
        self.stamps = {k: v for k, v in self.stamps.items() if k in self.made}
        text = "".join(f"{k} {v}\n" for k, v in sorted(self.stamps.items()))
        if not self.stamp_path.exists() or self.stamp_path.read_text() != text:
            self.stamp_path.write_text(text)


def write(path: Path, data: bytes) -> None:
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)


def tile(full: Path, prev: Path, caption: str) -> str:
    w, h = image_size(prev)
    fw, fh = image_size(full)
    kind = "PNG" if full.suffix == ".png" else "JPEG"
    return (f'<li><a href="files/{full.name}?v={sha(full.read_bytes())[:8]}"><img src="files/{prev.name}?v='
            f'{sha(prev.read_bytes())[:8]}" alt="{esc(caption)}" width="{w}" height="{h}" loading="lazy" '
            f'decoding="async"><span>{esc(caption)}</span><small>{fw} × {fh} {kind}</small></a></li>')


def main() -> None:
    files = Files()
    shots, art, zipped = [], [], []
    for rel, caption in SHOTS:
        src = STORE_ART / rel
        stem = ("pockling-ipad-" if rel.startswith("ipad") else "pockling-") + Path(rel).stem
        if rel.startswith("ipad"):
            full = files.scaled(src, f"{stem}.jpg", ["-s", "formatOptions", "82", "--resampleWidth", "1536"])
        else:
            full = files.copy(src, f"{stem}.jpg")
        shots.append((full, files.preview(full, 560), caption))
        zipped.append(full)
    icon = files.copy(ICON, "pockling-app-icon.png")
    art.append((icon, files.preview(icon, 256), "The Pockling app icon"))
    key = files.scaled(STORE_ART / KEY_ART[0], "pockling-key-art.jpg",
                       ["-s", "formatOptions", "82", "--resampleWidth", "1920"])
    art.append((key, files.preview(key, 720), KEY_ART[1]))
    zipped += [icon, key]
    video = files.copy(STORE_ART / PREVIEW[0], "pockling-app-preview.mp4")
    seconds, vw, vh = mp4_info(video)
    poster = files.poster(video, "pockling-app-preview-poster.jpg", vw // 2)
    pw, ph = image_size(poster) if poster else (vw // 2, vh // 2)

    readme = (f"Pockling press kit\n{SITE}/press/\n\nEverything here is free to use in coverage of Pockling.\n\n"
              + "\n".join(f"{k}: {v}" for k, v in FACTS)
              + f"\n\nShort description\n\n{SHORT}\n\nLong description\n\n" + "\n\n".join(LONG)
              + "\n\nThe story behind Pockling\n\n" + "\n\n".join(STORY)
              + "\n\nKey features\n\n" + "\n".join(f"- {t}. {d}" for t, d in FEATURES)
              + "\n\nImages\n\n" + "\n".join(f"- {f.name}: {c}" for f, _, c in shots + art)
              + f"\n\nThe app preview ({round(seconds)} seconds, {vw} × {vh}) is a separate download: "
              + f"{SITE}/press/files/{video.name}\n\nAbout 9io\n\n{ABOUT_9IO} {STUDIO}/games\n\n"
              + "iPhone and iPad are trademarks of Apple Inc. App Store is a service mark of Apple Inc.\n")
    write(OUT / "README.txt", readme.encode())
    with zipfile.ZipFile(OUT / "pockling-press-kit.zip.tmp", "w", zipfile.ZIP_STORED) as z:
        for name, data in [("README.txt", readme.encode())] + [(p.name, p.read_bytes()) for p in zipped]:
            info = zipfile.ZipInfo(f"pockling-press-kit/{name}", date_time=ZIP_TIME)
            info.external_attr = 0o644 << 16
            z.writestr(info, data)
    tmp = OUT / "pockling-press-kit.zip.tmp"
    write(OUT / "pockling-press-kit.zip", tmp.read_bytes())
    tmp.unlink()
    files.finish()

    zip_path = OUT / "pockling-press-kit.zip"
    vv = sha(video.read_bytes())[:8]
    poster_attr = f' poster="files/{poster.name}?v={sha(poster.read_bytes())[:8]}"' if poster else ""
    linked = {
        "Developer": f'<a href="{STUDIO}/">9io</a>',
        "Platforms": ('iPhone and iPad with iOS 17 or later. The same game plays in a web browser at '
                      '<a href="../">bitfold.9io.ai/pockling</a>'),
        "Website": f'<a href="{SITE}/">bitfold.9io.ai/pockling</a>',
        "App Store": f'<a href="{esc(STORE)}">apps.apple.com/app/id{APP_ID}</a>',
        "Press contact": f'<a href="mailto:{PRESS_CONTACT}?subject=Pockling%20press">{PRESS_CONTACT}</a>',
    }
    rows = "\n".join(f"      <dt>{esc(k)}</dt><dd>{linked.get(k, esc(v))}</dd>" for k, v in FACTS)
    day = datetime.date.fromisoformat(UPDATED)
    org = {"@type": "Organization", "@id": f"{STUDIO}/#organization", "name": "9io", "url": f"{STUDIO}/",
           "email": PRESS_CONTACT}
    url = f"{SITE}/press/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "@id": f"{url}#page", "url": url, "name": "Pockling press kit",
         "description": "Fact sheet, descriptions, the story, screenshots, the app preview, icon and key art for "
                        "Pockling, the cute virtual pet for iPhone and iPad.",
         "inLanguage": "en", "dateModified": UPDATED, "about": {"@id": f"{SITE}/#app"},
         "publisher": {"@id": f"{STUDIO}/#organization"}, "breadcrumb": {"@id": f"{url}#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": f"{url}#breadcrumb", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Pockling", "item": f"{SITE}/"},
            {"@type": "ListItem", "position": 2, "name": "Press kit", "item": url}]},
        {"@type": "MobileApplication", "@id": f"{SITE}/#app", "name": "Pockling",
         "alternateName": "Pockling: Cute Virtual Pet", "description": SHORT, "url": f"{SITE}/",
         "operatingSystem": "iOS 17 or later (iPhone and iPad)", "applicationCategory": "GameApplication",
         "applicationSubCategory": "Simulation", "contentRating": "4+", "datePublished": "2026-11-05",
         "softwareVersion": "1.5.1", "fileSize": "24.9 MB", "inLanguage": "en", "installUrl": STORE,
         "image": f"{url}files/{icon.name}", "screenshot": [f"{url}files/{f.name}" for f, _, _ in shots],
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
         "author": {"@id": f"{STUDIO}/#organization"}, "publisher": {"@id": f"{STUDIO}/#organization"}},
        org]}
    ld_text = json.dumps(ld, ensure_ascii=False, indent=1).replace("</", "<\\/")
    desc = ("Press kit for Pockling, the cute virtual pet for iPhone and iPad by 9io: fact sheet, descriptions, the "
            "story, screenshots, the app preview, icon and key art.")
    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Pockling press kit: fact sheet, screenshots and preview</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="apple-itunes-app" content="app-id={APP_ID}">
<meta property="og:type" content="website">
<meta property="og:title" content="Pockling press kit">
<meta property="og:description" content="Fact sheet, descriptions, screenshots, the app preview, icon and key art for Pockling, the cute virtual pet.">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Five Pocklings in a row under the Pockling title">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../icon.png" type="image/png">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="stylesheet" href="../doc.css">
<style>{CSS}</style>
<script type="application/ld+json">
{ld_text}
</script>
</head>
<body>
<main>
  <a class="home" href="../"><img src="../apple-touch-icon.png" alt="" width="44" height="44">Pockling</a>
  <h1>Pockling press kit</h1>
  <p class="meta">Updated {day.day} {day.strftime("%B")} {day.year}</p>
  <p class="lede">{esc(SHORT)} It's made by <a href="{STUDIO}/">9io</a>, and everything on this page is free to use in
    coverage of the game. For an interview, more images or anything else, email the press contact,
    <a href="mailto:{PRESS_CONTACT}?subject=Pockling%20press">{PRESS_CONTACT}</a>.</p>
  <div class="card">
    <h2 id="facts">Fact sheet</h2>
    <dl class="facts">
{rows}
    </dl>
    <a class="button" href="{esc(STORE)}">Pockling on the App Store</a>
  </div>
  <div class="card">
    <h2 id="short">Short description</h2>
    <p>{esc(SHORT)}</p>
    <h2 id="long">Long description</h2>
    {"".join(f"<p>{esc(p)}</p>" for p in LONG)}
  </div>
  <div class="card">
    <h2 id="story">The story behind Pockling</h2>
    {"".join(f"<p>{esc(p)}</p>" for p in STORY)}
  </div>
  <div class="card">
    <h2 id="features">Key features</h2>
    <ul>{"".join(f"<li><b>{esc(t)}.</b> {esc(d)}</li>" for t, d in FEATURES)}</ul>
  </div>
  <div class="card">
    <h2 id="screenshots">Screenshots</h2>
    <p>The App Store screenshots, as the store shows them. Select one for the full-size file, or
      <a href="{zip_path.name}?v={sha(zip_path.read_bytes())[:8]}" download>download every image</a> in one zip
      ({megabytes(zip_path.stat().st_size)}, with this page as text).</p>
    <ul class="grid">
{chr(10).join(tile(f, p, c) for f, p, c in shots)}
    </ul>
  </div>
  <div class="card">
    <h2 id="preview">App preview</h2>
    <div class="film">
      <video controls playsinline preload="none" width="{pw}" height="{ph}"{poster_attr} aria-label="Pockling app preview">
        <source src="files/{video.name}?v={vv}" type="video/mp4">
      </video>
      <p>{esc(PREVIEW[1])}. The app preview from the App Store, {round(seconds)} seconds, {vw} × {vh}, MP4 with a
        silent sound track ({megabytes(video.stat().st_size)}). <a href="files/{video.name}?v={vv}" download>Download
        the preview</a>.</p>
    </div>
  </div>
  <div class="card">
    <h2 id="art">Icon and key art</h2>
    <ul class="grid wide">
{chr(10).join(tile(f, p, c) for f, p, c in art)}
    </ul>
  </div>
  <div class="card">
    <h2 id="about">About 9io</h2>
    <p>{esc(ABOUT_9IO)} More at <a href="{STUDIO}/games">9io.ai/games</a>.</p>
    <p>iPhone and iPad are trademarks of Apple Inc. App Store is a service mark of Apple Inc.</p>
  </div>
  <footer>© 2026 9io · <a href="../">Play Pockling</a> · <a href="../guide/">Guide</a> · <a href="../support/">Support</a> · <a href="../privacy/">Privacy</a></footer>
</main>
</body>
</html>
"""
    write(OUT / "index.html", page.encode("utf-8"))
    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    print(f"built press/: index.html {len(page.encode()) / 1000:.0f} KB, {len(list((OUT / 'files').iterdir()))} "
          f"files, the zip {megabytes(zip_path.stat().st_size)}, {megabytes(total)} in all")


if __name__ == "__main__":
    main()
