#!/bin/bash
# Prepare a private copy. The site and its assets remain byte-for-byte intact.
set -euo pipefail
cd "$(dirname "$0")"
out="$PWD/Generated"
mkdir -p "$out"
work=$(mktemp -d "$out/tmp.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
icons="$work/Brand.xcassets/AppIcon.appiconset"
site="$work/Studio"
mkdir -p "$icons" "$site/sets"
echo '{"info":{"author":"xcode","version":1}}' > "$work/Brand.xcassets/Contents.json"
cat > "$icons/Contents.json" <<'EOF'
{"images":[{"filename":"NailStudio.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}
EOF
/usr/bin/sips -z 1024 1024 Artwork.png --out "$icons/NailStudio.png" >/dev/null
/usr/bin/sips -g hasAlpha "$icons/NailStudio.png" | grep -q 'hasAlpha: no'
cp ../dist/{Salon_L.glb,Salon_R.glb,L.json,R.json,book.json,studio.js,style.css,film-controls.css,arts.webp,samples.webp,guide.mp4,guide.webp,technique.mp4,technique.webp,THREE-LICENSE.txt} "$site/"
cp ../dist/sets/*.webp "$site/sets/"
cp Web/{phone.css,phone.js} "$site/"
/usr/bin/python3 - "$site" <<'PY'
from pathlib import Path
import re,sys
s = Path('../dist/index.html').read_text()
def once(pattern, replacement):
    global s
    s,n = re.subn(pattern,lambda _: replacement,s)
    if n!=1: raise ValueError('Check iPhone adapter: '+pattern)
once(r'<a class="planLink"[^>]*>.*?</a>', '')
once(r'<label class="file">写真を選ぶ<input [^>]*id="photo"[^>]*></label>',
     '<button type="button" id="pickPhoto">写真を選ぶ</button><input type="hidden" id="photo">')
once(r'</head>', '<link rel="stylesheet" href="phone.css"></head>')
once(r'</body>', '<script src="phone.js"></script></body>')
once(r'<div class="pageHead"><h2>作品一覧', '''<div class="iosTools">
 <button id="openPalette">マイカラー</button>
 <button id="aboutApp">このアプリについて</button>
</div><div class="pageHead"><h2>作品一覧''')
once(r'<div class="mixbody">', '''<div class="mixbody">
 <div class="iosTools">
  <button id="usePalette">マイカラーから選ぶ</button>
  <button id="saveColor">今の色を残す</button>
 </div>
 <div id="suggestions" hidden role="group" aria-label="写真から取り出した色"></div>''')
once(r'<button id="shareShot" hidden>[^<]*</button>', '<button id="shareShot">共有</button>')
if 'plan.html' in s or 'type="file"' in s: raise ValueError("Unexpected page or media control")
Path(sys.argv[1],'index.html').write_text(s)
PY
for dir in Brand.xcassets Studio; do
  rm -rf "$out/$dir"
  mv "$work/$dir" "$out/$dir"
done
