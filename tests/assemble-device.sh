#!/usr/bin/env bash
# Build only the instrumentation harness, signed locally to match the app.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${GY_STORE:?Set GY_STORE}" "${GY_PASSWORD_FILE:?Set GY_PASSWORD_FILE}" "${ANDROID_HOME:?Set ANDROID_HOME}" "${JAVA_HOME:?Set JAVA_HOME}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/build-tools/${BUILD_TOOLS:-36.0.0}:$PATH"
jar="$ANDROID_HOME/platforms/android-36/android.jar"
work=$(mktemp -d "${TMPDIR:-/tmp}/guanyi-test.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex" out
aapt2 link -o "$work/app.apk" -I "$jar" --manifest tests/AndroidManifest.xml
javac --release 8 -encoding UTF-8 -classpath "$jar" -d "$work/classes" tests/DeviceCheck.java
"$JAVA_HOME/bin/jar" cf "$work/tests.jar" -C "$work/classes" .
d8 --release --min-api 26 --lib "$jar" --output "$work/dex" "$work/tests.jar"
(cd "$work/dex" && zip -q -0 "$work/app.apk" classes.dex)
zipalign -P 16 -f 4 "$work/app.apk" "$work/aligned.apk"
apksigner sign --v4-signing-enabled false --ks "$GY_STORE" --ks-key-alias "${GY_ALIAS:-guanyi}" --ks-pass "file:$GY_PASSWORD_FILE" --out out/Guanyi-check.apk "$work/aligned.apk"
apksigner verify out/Guanyi-check.apk
