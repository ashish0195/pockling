// Makes the images the game and the App Store need, from the game's own art. Needs the dev server.
//   node tools/make-art.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drive } from './drive.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'tools/.art');

const snap = async (name, mode, width, height) => {
  let file;
  await drive({ width, height, outDir: out, quiet: true }, async (d) => {
    await d.rawOpen(`tools/art.html?mode=${mode}`);
    // Baking five pets can take minutes on a busy machine.
    await d.waitFor('window.__ready', 600000);
    await d.sleep(300);
    if (mode === 'word') await d.transparent();
    file = await d.shot(name, { draw: false });
  });
  return file;
};

// The App Store's header and search images have their own command, because nothing in the game needs them.
//   node tools/make-art.mjs store <out dir>
if (process.argv[2] === 'store') {
  const dest = process.argv[3];
  for (const [name, mode, width, height] of [['header-3840x1646', 'header', 3840, 1646], ['search-3840x2560', 'search', 3840, 2560]]) {
    const png = await snap(name, mode, width, height);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-pix_fmt', 'rgb24', join(dest, `${name}.png`)]);
  }
  // The search image goes up as a JPEG, at the quality of the last one (about 1 MB).
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', join(dest, 'search-3840x2560.png'), '--out', join(dest, 'search-3840x2560.jpg')], { stdio: 'ignore' });
  process.exit(0);
}

// The Snow Festival's App Store in-app event images (card and details page), as JPEGs.
//   node tools/make-art.mjs event <out dir>
if (process.argv[2] === 'event') {
  const dest = process.argv[3];
  for (const [name, mode, width, height] of [['snow-festival-card-1920x1080', 'event-card', 1920, 1080], ['snow-festival-details-1080x1920', 'event-details', 1080, 1920]]) {
    const png = await snap(name, mode, width, height);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-pix_fmt', 'rgb24', join(dest, `${name}.png`)]);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', join(dest, `${name}.png`), '--out', join(dest, `${name}.jpg`)], { stdio: 'ignore' });
  }
  process.exit(0);
}

// The "Make Your Own Pet" in-app event's images (the studio, 1.4): card and details page, as JPEGs. Only the
// JPEGs go to <out dir>; the screenshots stay in tools/.art.
//   node tools/make-art.mjs makeover <out dir>
if (process.argv[2] === 'makeover') {
  const dest = process.argv[3];
  for (const [name, mode, width, height] of [['make-your-own-pet-card-1920x1080', 'makeover-card', 1920, 1080], ['make-your-own-pet-details-1080x1920', 'makeover-details', 1080, 1920]]) {
    const png = await snap(name, mode, width, height);
    const flat = join(out, `${name}-rgb.png`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-pix_fmt', 'rgb24', flat]);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', flat, '--out', join(dest, `${name}.jpg`)], { stdio: 'ignore' });
  }
  process.exit(0);
}

// The "Send Your Pet Visiting" in-app event's images (visits by link, 1.5): card and details page, as JPEGs. Only
// the JPEGs go to <out dir>; the screenshots stay in tools/.art.
//   node tools/make-art.mjs visits <out dir>
if (process.argv[2] === 'visits') {
  const dest = process.argv[3];
  for (const [name, mode, width, height] of [['pet-visits-card-1920x1080', 'visits-card', 1920, 1080], ['pet-visits-details-1080x1920', 'visits-details', 1080, 1920]]) {
    const png = await snap(name, mode, width, height);
    const flat = join(out, `${name}-rgb.png`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-pix_fmt', 'rgb24', flat]);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', flat, '--out', join(dest, `${name}.jpg`)], { stdio: 'ignore' });
  }
  process.exit(0);
}

// The Snow Festival custom product page's iPhone screenshots: the game itself, full screen, from
// tools/store-shots.mjs's snow-page moments on a 402 x 874 phone at 3x (1206 x 2622, the live 6.3" set's size),
// as JPEGs. Only the JPEGs go to <out dir>; the screenshots stay in tools/.art/phone-6.3.
//   node tools/make-art.mjs snow-page <out dir>
if (process.argv[2] === 'snow-page') {
  const dest = process.argv[3];
  const shots = [['01-snow-at-the-window', 'snow-page-window'], ['02-snowy-walk', 'snow-page-walk'], ['03-winter-outfits', 'snow-page-outfits']];
  execFileSync('node', [join(root, 'tools/store-shots.mjs'), out, 'phone-6.3', '3', ...shots.map(([, moment]) => moment)], { stdio: 'inherit' });
  for (const [name, moment] of shots) {
    const flat = join(out, `${name}-rgb.png`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(out, 'phone-6.3', `${moment}.png`), '-pix_fmt', 'rgb24', flat]);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', flat, '--out', join(dest, `${name}.jpg`)], { stdio: 'ignore' });
  }
  process.exit(0);
}

const icon = await snap('icon-1024', 'icon', 1024, 1024);
const sips = (...args) => execFileSync('sips', args, { stdio: 'ignore' });
const web = join(root, 'web');
copyFileSync(icon, join(web, 'icon-1024.png'));
// The App Store won't take an icon with an alpha channel; a trip through JPEG removes it.
const noAlpha = join(out, 'icon-opaque.jpg');
sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 'best', icon, '--out', noAlpha);
sips('-s', 'format', 'png', noAlpha, '--out', join(root, 'ios/Pockling/Assets.xcassets/AppIcon.appiconset/AppIcon.png'));
for (const [size, name] of [[512, 'icon.png'], [180, 'apple-touch-icon.png']]) {
  copyFileSync(icon, join(web, name));
  sips('-z', String(size), String(size), join(web, name));
}
const og = await snap('og', 'og', 1200, 630);
copyFileSync(og, join(web, 'og.png'));
sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '82', join(web, 'og.png'), '--out', join(web, 'og.jpg'));
execFileSync('rm', [join(web, 'og.png'), join(web, 'icon-1024.png')]);
await snap('wordmark', 'word', 1100, 300);
console.log(`icon and share image are in web/, the originals in ${out}`);
