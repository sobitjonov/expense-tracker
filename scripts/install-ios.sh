#!/bin/bash
# Signs the unsigned build from GitHub Actions and installs it on the iPhone.
# Run it again within 7 days: installing over the existing app keeps its data.
#
#   scripts/install-ios.sh ~/Downloads/ExpenseTracker-unsigned.ipa
#   scripts/install-ios.sh --dry-run <ipa>   no Apple ID, no iPhone
#
# TEAM_ID=... overrides the team read from the signing certificate.
set -euo pipefail

die() { echo "error: $*" >&2; exit 1; }
plist() { /usr/libexec/PlistBuddy -c "Print :$1" "$2"; }

dry_run=false
if [ "${1:-}" = "--dry-run" ]; then dry_run=true; shift; fi
[ $# -eq 1 ] && [ -f "$1" ] || die "usage: $0 [--dry-run] <ExpenseTracker-unsigned.ipa>"
ipa=$1

root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
mkdir "$work/old-profiles"
profiles="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
finished=false
cleanup() {
  if ! $finished; then
    find "$work/old-profiles" -name '*.mobileprovision' -exec mv -n {} "$profiles/" \;
  fi
  rm -rf "$work"
}
trap cleanup EXIT

echo "1/4 Checking the build"
unzip -q "$ipa" -d "$work/ipa"
app=$(find "$work/ipa/Payload" -maxdepth 1 -name '*.app')
[ -d "$app" ] || die "no app inside $ipa"
bundle_id=$(plist CFBundleIdentifier "$app/Info.plist")
expected=$(plutil -extract expo.ios.bundleIdentifier raw -o - "$root/app.json")
# A different ID installs a second, empty app instead of updating this one.
[ "$bundle_id" = "$expected" ] || die "build has ID $bundle_id, app.json has $expected"
[ -s "$app/main.jsbundle" ] || die "the build has no JavaScript bundle"

if $dry_run; then
  echo "2/4 Skipping the Apple profile (dry run)"
  identity=-
  sign_app=(codesign --force --sign - "$app")
else
  device=$(
    xcrun devicectl list devices --json-output "$work/devices.json" >/dev/null
    count=$(plutil -extract result.devices raw -o - "$work/devices.json")
    for ((i = 0; i < count; i++)); do
      get() { plutil -extract "result.devices.$i.$1" raw -o - "$work/devices.json" 2>/dev/null || true; }
      if [ "$(get hardwareProperties.deviceType)" = iPhone ] &&
        [ "$(get connectionProperties.tunnelState)" != unavailable ]; then
        get identifier
      fi
    done
  )
  [ -n "$device" ] || die "no iPhone found. Connect it by cable and unlock it."
  [ "$(echo "$device" | wc -l)" -eq 1 ] || die "more than one iPhone is connected"

  echo "2/4 Getting a 7-day profile from Apple"
  team=${TEAM_ID:-$(security find-certificate -c 'Apple Development' -p |
    openssl x509 -noout -subject -nameopt multiline | awk '/organizationalUnitName/ {print $3}')}
  [ -n "$team" ] || die "no signing certificate. Sign in under Xcode > Settings > Accounts."

  # Xcode reuses a cached profile until it expires, which would leave the app
  # with only the days that profile has left.
  if [ -d "$profiles" ]; then
    for p in "$profiles"/*.mobileprovision; do
      [ -f "$p" ] || continue
      security cms -D -i "$p" >"$work/p.plist" 2>/dev/null || continue
      if [ "$(plist Entitlements:application-identifier "$work/p.plist")" = "$team.$bundle_id" ]; then
        mv "$p" "$work/old-profiles/"
      fi
    done
  fi

  if ! xcodebuild build -project "$root/scripts/signing-stub/Stub.xcodeproj" -scheme Stub \
    -configuration Release -destination 'generic/platform=iOS' -derivedDataPath "$work/stub" \
    -allowProvisioningUpdates DEVELOPMENT_TEAM="$team" PRODUCT_BUNDLE_IDENTIFIER="$bundle_id" \
    >"$work/stub.log" 2>&1; then
    grep 'error:' "$work/stub.log" >&2 || tail -20 "$work/stub.log" >&2
    die "Xcode could not get a profile"
  fi
  stub="$work/stub/Build/Products/Release-iphoneos/Stub.app"

  cp "$stub/embedded.mobileprovision" "$app/embedded.mobileprovision"
  security cms -D -i "$app/embedded.mobileprovision" >"$work/profile.plist" 2>/dev/null
  codesign -d --entitlements "$work/entitlements.plist" --xml "$stub" 2>/dev/null
  # Two certificates can share a name, so use the exact one the profile allows.
  (cd "$work" && codesign -d --extract-certificates "$stub" 2>/dev/null)
  identity=$(openssl x509 -inform DER -in "$work/codesign0" -noout -fingerprint -sha1 | sed 's/.*=//; s/://g')
  sign_app=(codesign --force --sign "$identity" --entitlements "$work/entitlements.plist" "$app")
fi

echo "3/4 Signing"
# Inside out: the app's signature covers the signatures of what it contains.
find "$app" -depth \( -name '*.framework' -o -name '*.dylib' \) \
  -exec codesign --force --sign "$identity" {} \; 2>"$work/sign.log" || { cat "$work/sign.log" >&2; die "signing failed"; }
"${sign_app[@]}" 2>>"$work/sign.log" || { cat "$work/sign.log" >&2; die "signing failed"; }
codesign --verify --deep --strict "$app" || die "the signature is not valid"

if $dry_run; then
  echo "4/4 Skipping the install (dry run)"
  echo "Dry run passed."
else
  echo "4/4 Installing on the iPhone"
  xcrun devicectl device install app --device "$device" "$app" >"$work/install.log" 2>&1 ||
    { cat "$work/install.log" >&2; die "install failed. Do NOT delete the app from the phone: that erases your expenses."; }
  echo "Installed. Run this again before: $(plist ExpirationDate "$work/profile.plist")"
fi
finished=true
