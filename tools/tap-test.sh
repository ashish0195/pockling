#!/usr/bin/env bash
# Pockling opened from a tapped reminder, cold (not running) and warm (in the background), on an iOS simulator:
# stocks-bot's games/client/tests/tap-test.sh with Pockling's steps. A reminder opens the pet ("pet"), so each case
# also needs the game's page on screen ("Your Pockling"). Install the build to test first.
#
#   tools/tap-test.sh <simulator name or udid> debug|upgraded
#     debug     a Debug build, fresh: -nineioAskAtLaunch YES allows notifications
#     upgraded  installed over a build that had notifications allowed
#
# Every build since 1.5.1 (13) should pass; 1.5 (12) and earlier abort on iOS 27 as the tap opens them.
set -euo pipefail
[ $# -eq 2 ] || { sed -n '2,9p' "$0" >&2; exit 2; }
client="${NINEIO_CLIENT:-$HOME/Documents/Projects/stocks-bot/games/client}"
[ -x "$client/tests/tap-test.sh" ] || { echo "No $client/tests/tap-test.sh (stocks-bot 837b87d or later; set NINEIO_CLIENT)" >&2; exit 2; }
steps="$(mktemp -t pockling-tap-setup)"
trap 'rm -f "$steps"' EXIT
case "$2" in
  debug) printf 'launch -nineioAskAtLaunch YES\nalert? Allow\nwait 3\n' >"$steps"; setup="$steps";;
  upgraded) setup=none;;
  *) echo "debug or upgraded" >&2; exit 2;;
esac
"$client/tests/tap-test.sh" "$1" app.pockling.Pockling --open pet --expect "Your Pockling" --setup "$setup"
