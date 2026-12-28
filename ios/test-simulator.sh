#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
xcodebuild -version
xcrun --sdk iphoneos --show-sdk-version
bash prepare.sh
plutil -lint App/{Info.plist,PrivacyInfo.xcprivacy} NailStudio.xcodeproj/project.pbxproj
node --check Web/phone.js
node check-adapter.mjs
test ! -e Generated/Studio/plan.html
cmp ../dist/studio.js Generated/Studio/studio.js
cmp ../dist/Salon_R.glb Generated/Studio/Salon_R.glb
cmp ../dist/Salon_L.glb Generated/Studio/Salon_L.glb
build=(xcodebuild -quiet -project NailStudio.xcodeproj -scheme NailStudio -derivedDataPath "$PWD/DerivedData")
if [ "${1:-all}" != "simulate" ]; then
"${build[@]}" -configuration Release -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build
release="$PWD/DerivedData/Build/Products/Release-iphoneos/NailStudio.app"
test -f "$release/PrivacyInfo.xcprivacy"
test -f "$release/Assets.car"
test -f "$release/Studio/index.html"
test ! -f "$release/Studio/plan.html"
if strings "$release/NailStudio" | grep -F 'StudioTest' >/dev/null; then exit 1; fi
du -sh "$release"
echo 'PASS unsigned iPhone release. No certificate, upload or App Store submission.'
fi
if [ "${1:-all}" == "release" ]; then exit 0; fi
# Compile before boot to keep the simulator and Swift compiler from competing for RAM.
"${build[@]}" -configuration Debug -destination 'generic/platform=iOS Simulator' ARCHS="$(uname -m)" ONLY_ACTIVE_ARCH=YES build
device=$(xcrun simctl list -j devices available | python3 -c '
import json,sys
all_devices = json.load(sys.stdin)["devices"]
phones = [d for k,group in sorted(all_devices.items(),reverse=True) if ".iOS-" in k for d in group if d["name"].startswith("iPhone")]
if not phones: raise SystemExit("No iPhone simulator installed")
d = next((d for d in phones if d["name"]=="iPhone 17 Pro"), phones[-1])
print(d["name"],file=sys.stderr)
print(d["udid"])
')
xcrun simctl boot "$device" || xcrun simctl bootstatus "$device" -b
xcrun simctl list devices | grep -E 'iOS |Booted'

xcrun simctl bootstatus "$device" -b
app="$PWD/DerivedData/Build/Products/Debug-iphonesimulator/NailStudio.app"
xcrun simctl status_bar "$device" override --time "9:41" --batteryState charged --batteryLevel 100 || true
xcrun simctl install "$device" "$app"
id=com.chameleonjp.nailstudio
dir=$(xcrun simctl get_app_container "$device" "$id" data)
for phase in create reopen; do
  status="$dir/Documents/test-$phase.txt"
  xcrun simctl launch --terminate-running-process "$device" "$id" -StudioTest "$phase"
  for i in {1..175}; do
    if [ -f "$status" ] && grep -Eq '^(PASS|FAIL)' "$status"; then break; fi
    if [ -f "$status" ] && (( i % 10 == 0 )); then cat "$status"; echo; fi
    sleep 1
  done

  if [ ! -e "$status" ] || ! grep -q '^PASS' "$status"; then
    echo "Simulator diagnostic for $phase"
    ls -la "$dir/Documents/"
    if [ -e "$dir/Documents/progress-$phase.txt" ]; then cat "$dir/Documents/progress-$phase.txt"; echo; fi
    xcrun simctl spawn "$device" log show --style compact --last 80s --predicate 'process == "NailStudio" AND (messageType == error OR eventMessage CONTAINS "StudioCheck")' | tail -n 24 || true
  fi
  cat "$status"; echo
  grep -q '^PASS' "$status"
  if [ -n "$GITHUB_ACTIONS" ] && [ "$GITHUB_REPOSITORY" = "chameleonjp-lab/nail_art" ]; then
    sleep 2
    xcrun simctl io "$device" screenshot --type=jpeg "$dir/$phase.jpg"
    echo "BEGIN_${phase}_DEMO"
    base64 -i "$dir/$phase.jpg" | fold -w 4096
    echo
    echo "END_${phase}_DEMO"
  fi
  xcrun simctl terminate "$device" "$id"
done
