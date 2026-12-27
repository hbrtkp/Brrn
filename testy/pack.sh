#!/bin/sh
# Run after every change. Any failing step stops the packaging.
#   ./pack.sh            tests + layout check + report + zip   (no pictures, no manuals)
#   ./pack.sh --mutate   additionally the mutation test
#   ./pack.sh --docs     additionally: screen sheets (PL/EN) and manuals (PL/EN) - for the final release
#   ./pack.sh --stress   additionally the layout review of every screen at extreme values (72 configurations, about 5 minutes)
set -e
MUT=0; DOCS=0; STRESS=0
for a in "$@"; do [ "$a" = "--mutate" ] && MUT=1; [ "$a" = "--docs" ] && DOCS=1; [ "$a" = "--stress" ] && STRESS=1; done
VER=$(cat /home/claude/Brrn/VERSION)
sed -i "s/^const APP_VERSION = \".*\";/const APP_VERSION = \"$VER\";/" /home/claude/Brrn/source/Util.mc
sed -i "s/^# Brrn.*/# Brrn $VER/" /home/claude/Brrn/README.md /home/claude/Brrn/README.pl.md
grep -q "^## $VER " /home/claude/Brrn/ZMIANY.md && grep -q "^## $VER " /home/claude/Brrn/CHANGELOG.md || { echo "CHANGELOG HAS NO ENTRY FOR $VER"; exit 1; }
cd /home/claude/mcparse && if node parse.js | grep -v "OK$" | grep -v sanity; then echo "PARSE ERRORS"; exit 1; fi
cd /home/claude/emu
node lint.js || { echo "UNUSED LOCALS"; exit 1; }
python3 deadcode.py || { echo "DEAD CODE OR UNUSED RESOURCES"; exit 1; }
python3 atlas_check.py || { echo "FONT ATLAS PROBLEM"; exit 1; }
BRRN_COV=/tmp/cov_tests.json node tests.js > /tmp/tests.out 2>&1 || { tail -15 /tmp/tests.out; echo "TESTS FAILED"; exit 1; }
tail -1 /tmp/tests.out
BRRN_COV=/tmp/cov_show.json node showcase.js
node coverage.js /tmp/cov_tests.json /tmp/cov_show.json || { echo "CODE NOT COVERED BY THE TESTS"; exit 1; }
python3 render_real.py > /tmp/layout.out 2>&1 || { cat /tmp/layout.out; echo "LAYOUT PROBLEMS"; exit 1; }
grep -E "^ *(218|240|260|280|360|390|416|454|466| eng):" /tmp/layout.out | tr '\n' ';'; echo
[ $MUT = 1 ] && python3 mutate.py | tail -1
if [ $STRESS = 1 ]; then
  # two processes: large text / normal text
  (STRESS_OUT=/tmp/stress_a.json node stress.js "large" > /tmp/stress_a.out 2>&1; echo done >> /tmp/stress_a.out) &
  STRESS_OUT=/tmp/stress_b.json STRESS_NOT=large node stress.js > /tmp/stress_b.out 2>&1 || { tail -5 /tmp/stress_b.out; echo "STRESS WALK FAILED"; exit 1; }
  wait
  grep -q "^stress walk" /tmp/stress_a.out || { tail -5 /tmp/stress_a.out; echo "STRESS WALK FAILED"; exit 1; }
  python3 -c "import json; d=json.load(open('/tmp/stress_b.json')); d.update(json.load(open('/tmp/stress_a.json'))); json.dump(d, open('/tmp/stress.json','w'))"
  python3 stress_check.py > /tmp/stress_check.out 2>&1 || { tail -30 /tmp/stress_check.out; echo "LAYOUT PROBLEMS IN THE STRESS WALK"; exit 1; }
  tail -1 /tmp/stress_check.out
fi
mkdir -p /home/claude/Brrn/docs /home/claude/Brrn/testy
python3 report.py
rm -f /home/claude/Brrn/docs/*.png /home/claude/Brrn/docs/*.pdf
if [ $DOCS = 1 ]; then
  python3 manual.py /home/claude/Brrn/docs/ > /dev/null
  python3 install_doc.py /home/claude/Brrn/docs/ /home/claude/Brrn/ > /dev/null
  python3 docs_check.py || { echo "DOCS DO NOT MATCH THE CODE"; exit 1; }
  python3 promo.py > /dev/null
  # pictures used by the GitHub READMEs
  cp assets/ciq_badge_dark.png /home/claude/Brrn/docs/connect-iq-badge.png
  cp "/home/claude/Brrn/promo/Garmin IQ/banner_1440x720_EN.png" /home/claude/Brrn/docs/banner_en.png
  cp "/home/claude/Brrn/promo/Garmin IQ/baner_1440x720_PL.png" /home/claude/Brrn/docs/baner_pl.png
  cp /mnt/user-data/outputs/brrn_wszystkie_ekrany.png /home/claude/Brrn/docs/ekrany.png
  cp /mnt/user-data/outputs/brrn_all_screens_en.png /home/claude/Brrn/docs/screens_en.png
  cp /mnt/user-data/outputs/brrn_rozmiary_ekranu.png /home/claude/Brrn/docs/ekrany_rozmiary.png
  cp /home/claude/Brrn/docs/*.pdf /mnt/user-data/outputs/
else
  rm -f /mnt/user-data/outputs/brrn_wszystkie_ekrany.png /mnt/user-data/outputs/brrn_all_screens_en.png /mnt/user-data/outputs/brrn_rozmiary_ekranu.png
fi
mkdir -p /home/claude/Brrn/testy/assets && cp assets/* /home/claude/Brrn/testy/assets/ && cp atlas_check.py docs_check.py promo.py lint.js deadcode.py coverage.js emu.js tests.js breath_cases.json showcase.js stress.js stress_check.py render_real.py mutate.py report.py github.py manual.py install_doc.py make_fonts.py widths.json /home/claude/Brrn/testy/
cp /home/claude/pack.sh /home/claude/Brrn/testy/pack.sh
cp /home/claude/Brrn/README.md /mnt/user-data/outputs/Brrn_README.md
cp /home/claude/Brrn/ZMIANY.md /mnt/user-data/outputs/Brrn_ZMIANY.md
cp /home/claude/Brrn/CHANGELOG.md /mnt/user-data/outputs/Brrn_CHANGELOG.md
cp /home/claude/Brrn/docs/RAPORT_TESTOW.md /mnt/user-data/outputs/Brrn_RAPORT_TESTOW.md
cd /home/claude && rm -f /mnt/user-data/outputs/Brrn.zip && zip -rq /mnt/user-data/outputs/Brrn.zip Brrn
rm -f /mnt/user-data/outputs/ekran_*.png
unzip -l /mnt/user-data/outputs/Brrn.zip | tail -1
if [ $DOCS = 1 ]; then python3 /home/claude/emu/github.py || { echo "GITHUB PACKAGE PROBLEM"; exit 1; }; fi
