#!/bin/sh
# Baut OBG-Tablet.apk (Ubuntu 24.04). Pakete: aapt dalvik-exchange apksigner zipalign libandroid-23-java openjdk-17-jdk-headless
set -e
cd "$(dirname "$0")"
A=/usr/lib/android-sdk/platforms/android-23/android.jar
JC=/usr/lib/jvm/java-17-openjdk-amd64/bin/javac; [ -x "$JC" ] || JC=javac
python3 werkzeuge/oberflaeche.py
rm -rf bau; mkdir -p bau/klassen
$JC -nowarn -source 7 -target 7 -encoding UTF-8 -bootclasspath $A -d bau/klassen src/io/github/cheeches/obgtablet/*.java
dalvik-exchange --dex --min-sdk-version=16 --output=bau/classes.dex bau/klassen
aapt package -f -M AndroidManifest.xml -S res -A assets -I $A -F bau/roh.apk
(cd bau && aapt add roh.apk classes.dex >/dev/null)
zipalign -f 4 bau/roh.apk bau/fertig.apk
# Eigener Schluessel: einmal erzeugt und aufbewahren, sonst lassen sich Updates nicht ueber die App installieren.
# Nie ins Repository legen! KENNWORT und SCHLUESSEL lassen sich ueber die Umgebung setzen.
SCHLUESSEL=${SCHLUESSEL:-schluessel.jks}
KENNWORT=${KENNWORT:-familie}
export KENNWORT
[ -f "$SCHLUESSEL" ] || keytool -genkeypair -keystore "$SCHLUESSEL" -alias app -keyalg RSA -keysize 2048 -sigalg SHA256withRSA -validity 10950 -storepass:env KENNWORT -keypass:env KENNWORT -dname "CN=Familienkalender"
apksigner sign --ks "$SCHLUESSEL" --ks-pass env:KENNWORT --min-sdk-version 16 --v4-signing-enabled false --out OBG-Tablet.apk bau/fertig.apk
apksigner verify --min-sdk-version 16 --verbose OBG-Tablet.apk
