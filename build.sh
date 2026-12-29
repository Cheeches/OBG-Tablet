#!/bin/sh
# Builds OBG-Tablet.apk (Ubuntu 24.04). Packages: aapt dalvik-exchange apksigner zipalign libandroid-23-java openjdk-17-jdk-headless
set -e
cd "$(dirname "$0")"
ANDROID=/usr/lib/android-sdk/platforms/android-23/android.jar
JAVAC=/usr/lib/jvm/java-17-openjdk-amd64/bin/javac; [ -x "$JAVAC" ] || JAVAC=javac
python3 tools/build_ui.py
rm -rf build; mkdir -p build/classes
$JAVAC -nowarn -source 7 -target 7 -encoding UTF-8 -bootclasspath $ANDROID -d build/classes src/io/github/cheeches/obgtablet/*.java
dalvik-exchange --dex --min-sdk-version=16 --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A assets -I $ANDROID -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 build/raw.apk build/aligned.apk
# Your own key: created once, then keep it, otherwise updates cannot be installed over the app.
# Never add it to the repository! KEYSTORE and KEYSTORE_PASSWORD can be set in the environment.
KEYSTORE=${KEYSTORE:-keystore.jks}
KEYSTORE_PASSWORD=${KEYSTORE_PASSWORD:-changeit}
export KEYSTORE_PASSWORD
[ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -alias app -keyalg RSA -keysize 2048 -sigalg SHA256withRSA -validity 10950 -storepass:env KEYSTORE_PASSWORD -keypass:env KEYSTORE_PASSWORD -dname "CN=OBG-Tablet"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASSWORD --min-sdk-version 16 --v4-signing-enabled false --out OBG-Tablet.apk build/aligned.apk
apksigner verify --min-sdk-version 16 --verbose OBG-Tablet.apk
