#!/bin/sh
# Runs the chapter bots in three parallel groups.
npx vite build >/dev/null 2>&1 || exit 1
a=$(mktemp); b=$(mktemp); c=$(mktemp)
node tests/smoke.mjs kitchen,living $1 >$a 2>&1 & p1=$!
node tests/smoke.mjs race,sewer,lab $1 >$b 2>&1 & p2=$!
node tests/smoke.mjs ratzilla,moon,rush $1 >$c 2>&1 & p3=$!
node tests/hook.mjs || exit 1
r=0; wait $p1 || r=1; wait $p2 || r=1; wait $p3 || r=1; cat $a $b $c; exit $r
