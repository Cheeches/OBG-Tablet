<p align="center"><img src="images/icon.png" width="128" alt="OBG-Tablet Symbol: Haus mit bunten Fenstern und Schalter"></p>

# OBG-Tablet: Smarthome-Zentrale und Familienkalender für alte Android-Tablets

Ein altes Tablet liegt in der Schublade und ist für aktuelle Apps zu alt? Diese App macht daraus eine **kleine Smarthome-Zentrale für die Wand**: Licht und Steckdosen schalten, die TV-Box bedienen, Wetter sehen und den ganzen Familienkalender im Blick behalten.

Sie läuft **ab Android 4.1** und steuert die Geräte **direkt im Heimnetz**, ohne Server, ohne Hersteller-Cloud, ohne Konto und ohne Werbung.

![Monatsansicht mit Terminen, Wetter und Schaltern](images/month.png)

*In English: turns old Android tablets (4.1+) into a wall-mounted smart home panel and family calendar. Controls Shelly plugs and Android TV boxes locally, no server, no account. The interface is available in 36 European languages, see [Languages](#sprachen--languages).*

## Was die App kann

### Smarthome

- **Steckdosen und Lampen schalten:** Shelly-Geräte mit einem Tipp, mit aktuellem Verbrauch in Watt
- **Mi Box / Android TV** ein- und ausschalten
- **Alles aus:** Ein Tipp schaltet alle Geräte ab, zehn Sekunden lang mit „Rückgängig“. Einzelne Geräte lassen sich ausnehmen
- **Platz für viele Schalter:** Reicht der Bildschirm nicht, werden die Kacheln von selbst kompakter
- **Zustand auf einen Blick:** Die Kacheln zeigen, was an, aus oder nicht erreichbar ist, auch wenn anderswo geschaltet wurde
- **Lokal:** Geschaltet wird direkt über das WLAN, auch wenn das Internet ausfällt
- **Wetter** für deinen Ort, aktuell und für vier Tage, ohne API-Key

### Familienkalender

- **Monats- und Tagesansicht**, jede Person in ihrer eigenen Farbe (24 zur Auswahl)
- **Termine** einmalig, über mehrere Tage oder wiederkehrend, auf Wunsch mit Enddatum
- **Alarm und Erinnerung** pro Termin, freiwillig, auch bei ausgeschaltetem Bildschirm
- **Schulferien und Feiertage** für alle 16 Bundesländer
- **Automatische Sicherung** der letzten 14 Stände

### 36 europäische Sprachen

- **Auswahl in den Einstellungen**, beim ersten Start gilt die Sprache des Tablets
- Auch Monatsnamen, Wochentage und Datumsformate passen sich an

Automationen, Zeitpläne für Steckdosen und Geräte anderer Hersteller unterstützt die App bisher nicht.

| Tagesansicht | Termin anlegen |
|---|---|
| ![Tagesansicht](images/day.png) | ![Termin mit Alarm und Erinnerung](images/entry.png) |

<details>
<summary>Einstellungen ansehen</summary>

![Einstellungen mit Personen, Schaltern, Wetter und Bundesland](images/settings.png)

</details>

## Installieren

1. Lade [`apk/OBG-Tablet.apk`](apk/OBG-Tablet.apk) am PC herunter („Download raw file“). Alte Tablets kommen mit heutigen Webseiten oft nicht mehr zurecht.
2. Kopiere die Datei per USB auf das Tablet.
3. Erlaube dort unter **Einstellungen → Sicherheit** die Installation aus „Unbekannter Herkunft“.
4. Tippe die Datei im Dateimanager an und installiere sie. Schalte die Option danach wieder aus.

Updates installierst du genauso über die alte Version. Termine und Einstellungen bleiben erhalten.

## Einrichten

Tippe oben rechts auf **Einstellungen**:

- **Sprache:** aus der Liste auswählen
- **Personen:** Namen eintragen, Farbkreis antippen und Farbe aussuchen
- **Wetter:** Ort eingeben, „Suchen“ antippen und auswählen
- **Ferien und Feiertage:** Bundesland wählen
- **Alarm testen:** Lautstärke mit den Tasten am Tablet einstellen

### Shelly-Steckdose

1. Bring den Shelly ins WLAN und gib ihm im Router eine feste IP-Adresse.
2. Tippe auf **„+ Shelly-Steckdose“** und trage Namen und IP ein.

Unterstützt werden Geräte mit einem Schaltkanal über die lokale Schnittstelle (Gen 1 und neuer). Ein Gerätepasswort darf nicht gesetzt sein.

### Mi Box oder andere Android-TV-Box

1. Drücke auf der Box unter **Geräteeinstellungen → Info** siebenmal auf „Build“ und schalte in den **Entwickleroptionen** das **USB-Debugging** ein.
2. Tippe in der App auf **„+ Mi Box“**, trage die IP ein und tippe auf **„Mi Box koppeln“**.
3. Bestätige am Fernseher mit „Immer zulassen“.

Einschalten klappt nur, wenn die Box im Standby im WLAN bleibt.

### Alles aus

Ab zwei Schaltern erscheint die Kachel **„Alles aus“**. Soll ein Gerät immer an bleiben, etwa Router oder Kühlschrank, tippe in den Einstellungen in seiner Zeile auf das rote Symbol. Es wird dann grau.

![Viele Schalter in der kompakten Ansicht](images/compact.png)

## Gut zu wissen

- **Stand der Tests:** Die Oberfläche wird automatisch in vier Bildschirmgrößen geprüft, allerdings mit nachgebauten Geräten in einem aktuellen Browser. Erfahrungen mit echten Tablets sind sehr willkommen, gern als Issue mit Modell und Android-Version.
- **Alarme:** Teste sie auf deinem Gerät, bevor du dich darauf verlässt. Die App plant rund fünf Wochen im Voraus, öffne sie also mindestens einmal im Monat.
- **Ferien:** Die Termine sind bis Sommer 2030 eingebaut. Spätere versucht die App online zu laden, was auf sehr alten Geräten an der Verschlüsselung scheitern kann. Bewegliche Ferientage legt jede Schule selbst fest. In Mecklenburg-Vorpommern gelten die Termine der allgemeinbildenden Schulen. Alle Angaben ohne Gewähr.
- **Feiertage**, die nur in einzelnen Gemeinden gelten, fehlen. Mariä Himmelfahrt erscheint in ganz Bayern, gilt dort aber nicht überall.
- **Akku:** Hängt ein altes Tablet dauerhaft am Strom, kontrolliere den Akku regelmäßig auf Wölbungen.

## Sprachen / Languages

Umstellen: **Einstellungen → Sprache**, auswählen und oben rechts speichern. *To switch: tap the button at the top right, choose your language in the first list and save.*

Dabei sind alle 24 Amtssprachen der EU und zwölf weitere:

Albanisch, Belarussisch, Bosnisch, Bulgarisch, Dänisch, Deutsch, Englisch, Estnisch, Finnisch, Französisch, Griechisch, Irisch, Isländisch, Italienisch, Katalanisch, Kroatisch, Lettisch, Litauisch, Luxemburgisch, Maltesisch, Mazedonisch, Niederländisch, Norwegisch, Polnisch, Portugiesisch, Rumänisch, Russisch, Schwedisch, Serbisch, Slowakisch, Slowenisch, Spanisch, Tschechisch, Türkisch, Ukrainisch, Ungarisch.

- **Übersetzungen:** Sie sind mit KI-Hilfe entstanden und noch nicht von Muttersprachlern geprüft. Korrekturen sind sehr willkommen. *Translations were made with the help of AI and have not been reviewed by native speakers yet. Corrections are very welcome.*
- **Ferien und Feiertage** gibt es nur für Deutschland, ihre Namen bleiben in jeder Sprache deutsch. *School and public holidays cover Germany only.*

**Text verbessern:** Jede Sprache ist eine Datei in [`locales/`](locales), zum Beispiel `locales/fr.json`. Ändere nur den Text rechts vom Doppelpunkt und lass Platzhalter wie `{0}` stehen. *To fix a text, edit the right-hand side in `locales/<language>.json` and keep placeholders such as `{0}`.*

**Sprache ergänzen:**

1. Kopiere `locales/en.json` unter dem Kürzel der neuen Sprache und übersetze die Texte.
2. Führe `node tools/calendar_names.js` aus. Das holt Monatsnamen und Datumsformate aus den Unicode-CLDR-Daten von Node.js.
3. Starte `python3 tools/build_ui.py` und `python3 tests/language_test.py`. Der Test öffnet alle Ansichten in jeder Sprache und meldet fehlende oder zu breite Texte.

## Datenschutz und Sicherheit

- Termine und Einstellungen liegen **nur auf dem Tablet**. Es gibt weder Konto noch Tracking.
- Ins Internet gehen nur zwei Arten von Abfragen: der gesuchte Ort und seine Koordinaten **unverschlüsselt** an Open-Meteo und das Bundesland an OpenHolidays.
- Shelly und Mi Box werden direkt im Heimnetz angesprochen. USB-Debugging gibt gekoppelten Geräten weitgehenden Zugriff auf die Box: Bestätige nur Anfragen, die du selbst ausgelöst hast.
- Alte Android-Versionen bekommen keine Sicherheitsupdates mehr. Nutze das Tablet am besten nur als Anzeige im Heimnetz und ohne private Konten.

## APK selbst bauen

Unter Ubuntu 24.04, ohne Android Studio:

```bash
sudo apt install aapt dalvik-exchange apksigner zipalign libandroid-23-java openjdk-17-jdk-headless
git clone https://github.com/Cheeches/OBG-Tablet.git
cd OBG-Tablet
./build.sh
```

Das Ergebnis ist `OBG-Tablet.apk`. Beim ersten Mal entsteht dabei dein eigener Signaturschlüssel `keystore.jks`. **Bewahre ihn auf und veröffentliche ihn nicht:** Android nimmt Updates nur mit demselben Schlüssel an. Um von der fertigen APK auf deine eigene zu wechseln, musst du die App deshalb erst deinstallieren. Dabei gehen die Daten in der App verloren, die Sicherungen im Ordner `OBG-Tablet` bleiben liegen und lassen sich zurückholen.

GitHub baut die APK außerdem bei jeder Änderung selbst, zu finden unter **Actions** bei den Artefakten. Ohne hinterlegten Schlüssel (`KEYSTORE_BASE64` und `KEYSTORE_PASSWORD` als Secrets) ist sie nur zum Testen gedacht.

### Aufbau

| Ordner | Inhalt |
|---|---|
| `ui/` | Kalender, Wetter und Einstellungen als HTML, CSS und bewusst altes JavaScript (ES5) |
| `src/` | Android-Teil in Java: Speichern, Netzwerk, Alarme, Verbindung zur TV-Box |
| `locales/` | Texte der Oberfläche, eine Datei pro Sprache |
| `data/school-holidays.js` | Schulferien aller Bundesländer |
| `data/calendar-names.json` | Monatsnamen, Wochentage und Datumsformate je Sprache (erzeugt) |
| `tools/` | Skripte für Oberfläche, Sprachen, Feriendaten, Symbol und Screenshots |
| `tests/` | automatische Prüfung der Oberfläche |

Tests starten:

```bash
pip install playwright && playwright install chromium
python3 tools/build_ui.py
python3 tests/ui_test.py
python3 tests/language_test.py
```

Feriendaten auffrischen: siehe Kopf von [`tools/school_holidays.py`](tools/school_holidays.py).

## Mitmachen

Fehler gefunden oder eine Idee? Eröffne gern ein Issue oder einen Pull Request. Wichtig ist nur: Alles muss auf Android 4.1 laufen, also kein modernes JavaScript und kein Flexbox oder Grid. Namen und Kommentare im Code sind englisch, die Texte der Oberfläche stehen in `locales/`.

## Lizenz

[MIT](LICENSE), © 2026 Cheeches. Du darfst den Code nutzen, ändern und weitergeben, solange der Lizenzhinweis erhalten bleibt. Ausgenommen ist `data/school-holidays.js`, dafür gilt die ODbL (siehe unten).

## Datenquellen

- Wetter: [Open-Meteo](https://open-meteo.com/), CC BY 4.0
- Monatsnamen und Datumsformate: [Unicode CLDR](https://cldr.unicode.org/)
- Schulferien: enthält Informationen aus der [OpenHolidays-Datenbank](https://github.com/openpotato/openholidaysapi.data), verfügbar unter der [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). Das gilt auch für `data/school-holidays.js`.

Shelly, Mi Box und Android sind Marken ihrer jeweiligen Inhaber. Dieses Projekt steht in keiner Verbindung zu ihnen.
