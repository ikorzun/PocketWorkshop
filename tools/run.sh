#!/bin/bash
# своя копия сайта на свободном порту на время одной команды: tools/run.sh node tools/tests/enig.mjs /tmp/enig 393 852
cd "$(dirname "$0")/.."; export PORT=$((20000 + RANDOM % 20000)); node tools/serve.mjs . $PORT >/dev/null & S=$!; sleep .7; "$@"; R=$?; kill $S 2>/dev/null; exit $R
