#!/bin/bash
# Temporarily enables the web platform, exports to $1, then restores app.json exactly.
set -e; cd "$(dirname "$0")/.."; OUT="$1"; cp app.json /tmp/pfx-app.json.bak
python3 - <<'PY'
import json
j=json.load(open('app.json')); pl=j['expo'].get('platforms',['ios'])
if 'web' not in pl: pl.append('web')
j['expo']['platforms']=pl; json.dump(j,open('app.json','w'),indent=2)
PY
rm -rf "$OUT"; npx expo export -p web --output-dir "$OUT" > /tmp/pfx-export.log 2>&1 || { cp /tmp/pfx-app.json.bak app.json; tail -20 /tmp/pfx-export.log; exit 1; }
cp /tmp/pfx-app.json.bak app.json; echo exported "$OUT"
