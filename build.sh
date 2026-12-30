#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME}"
: "${JAVA_HOME:?Set JAVA_HOME to JDK 21}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/build-tools/${BUILD_TOOLS:-36.0.0}:$PATH"
jarfile="$ANDROID_HOME/platforms/android-36/android.jar"
work=$(mktemp -d "${TMPDIR:-/tmp}/guanyi-build.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex" out
for source in assets/*.js; do node --check "$source"; done
node --test tests/*.test.mjs publisher/weekly.test.mjs
javac -encoding UTF-8 -d "$work/policy" src/PhotoPolicy.java src/FeedPolicy.java tests/PhotoPolicyTest.java tests/FeedPolicyTest.java
java -cp "$work/policy" studio.guanyi.style.PhotoPolicyTest
java -cp "$work/policy" studio.guanyi.style.FeedPolicyTest
aapt2 compile --dir res -o "$work/compiled.zip"
aapt2 link -o "$work/first.apk" -I "$jarfile" -A assets --manifest AndroidManifest.xml --java "$work/gen" "$work/compiled.zip"
javac --release 8 -encoding UTF-8 -classpath "$jarfile" -d "$work/classes" src/*.java "$work/gen/studio/guanyi/style/R.java"
jar cf "$work/classes.jar" -C "$work/classes" .
d8 --release --min-api 26 --lib "$jarfile" --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q -0 "$work/first.apk" classes.dex)
zipalign -P 16 -f 4 "$work/first.apk" "$work/aligned.apk"
if [[ -z "${GY_STORE:-}" ]]; then
    cp "$work/aligned.apk" out/Guanyi-unsigned.apk
    echo 'Unsigned build. Set GY_STORE and GY_PASSWORD_FILE to sign.'
    exit 0
fi
: "${GY_PASSWORD_FILE:?Provide the local keystore password file path}"
apk=out/Guanyi-2.0.0.apk
apksigner sign --v4-signing-enabled false --ks "$GY_STORE" --ks-key-alias "${GY_ALIAS:-guanyi}" --ks-pass "file:$GY_PASSWORD_FILE" --out "$apk" "$work/aligned.apk"
apksigner verify --verbose "$apk"
zipalign -c -P 16 4 "$apk"
shasum -a 256 "$apk"
