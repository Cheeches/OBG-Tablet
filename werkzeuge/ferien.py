#!/usr/bin/env python3
"""Erzeugt daten/ferien.js aus dem offenen Datensatz von OpenHolidays (ODbL).

  git clone --depth 1 https://github.com/openpotato/openholidaysapi.data
  python3 werkzeuge/ferien.py openholidaysapi.data
"""
import csv
import glob
import json
import os
import sys

AB = "2026-06-01"
quelle = os.path.join(sys.argv[1], "src/de/holidays/holidays.school.*.csv")
ziel = os.path.join(os.path.dirname(__file__), "..", "daten", "ferien.js")
laender = {}
for datei in sorted(glob.glob(quelle)):
    land = datei.split(".")[-2].upper()
    zeilen = []
    for z in csv.DictReader(open(datei, encoding="utf-8-sig"), delimiter=";"):
        gebiete = (z.get("Subdivisions") or z["Groups"]).split(",")
        # Mecklenburg-Vorpommern: nur allgemeinbildende Schulen, sonst nur landesweite Termine
        if not (land in gebiete or land + "-ABS" in gebiete):
            continue
        ende = z["EndDate"] or z["StartDate"]
        if ende >= AB:
            name = z["Name"].split(",")[0].replace("DE ", "", 1)
            zeilen.append([z["StartDate"], ende, name])
    laender[land] = sorted(zeilen)
assert len(laender) == 16 and all(laender.values()), "Datensatz unvollständig"
with open(ziel, "w", encoding="utf-8") as f:
    f.write("/* Schulferien nach Bundesland. Quelle: OpenHolidays, https://github.com/openpotato/openholidaysapi.data\n"
            "   Lizenz dieser Datei: Open Database License (ODbL) 1.0. Erzeugt mit werkzeuge/ferien.py */\nvar FERIEN={\n")
    f.write(",\n".join('"%s":%s' % (l, json.dumps(v, ensure_ascii=False, separators=(",", ":")))
                       for l, v in sorted(laender.items())))
    f.write("\n};\n")
print({l: (len(v), v[-1][1]) for l, v in laender.items()})
