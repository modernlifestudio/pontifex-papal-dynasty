#!/bin/bash
# Builds appstore/pontifex-app-preview-886x1920.mp4 from the frames written by appstore-preview.cjs. Needs ffmpeg.
set -euo pipefail
D=appstore/preview; OUT=appstore/pontifex-app-preview-886x1920.mp4; SPEED=1.2
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
FILT="[0:v]fps=30,setpts=PTS/$SPEED,scale=790:1712:flags=lanczos,pad=886:1920:48:208:color=0x2B0302"
python3 - "$D" "$FONT" "$SPEED" > /tmp/pfx-filter.txt <<'PY'
import json, sys
d, font, speed = sys.argv[1], sys.argv[2], float(sys.argv[3]); j = json.load(open(d + '/preview-cues.json')); cues = j['cues']
out = []
for i, c in enumerate(cues):
    a = c['t'] / speed; b = (cues[i + 1]['t'] if i + 1 < len(cues) else j['total']) / speed
    out.append("drawtext=fontfile=%s:text='%s':fontcolor=0xF5C84C:fontsize=84:x=(w-text_w)/2:y=62:enable='between(t,%.2f,%.2f)'" % (font, c['cap'].replace("'", ""), a, b))
print(',' + ','.join(out))
PY
ffmpeg -y -loglevel error -f concat -safe 0 -i "$D/frames.txt" -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=44100 \
  -filter_complex "$FILT$(cat /tmp/pfx-filter.txt)[v]" -map "[v]" -map 1:a -shortest -c:v libx264 -pix_fmt yuv420p -profile:v high -level 4.2 -crf 18 -r 30 -c:a aac -b:a 96k -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=width,height,codec_name,duration -of csv=p=0 "$OUT"
