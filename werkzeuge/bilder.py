#!/usr/bin/env python3
"""Erzeugt die Screenshots in bilder/ mit erfundenen Beispieldaten."""
import json
import os

from playwright.sync_api import sync_playwright

HIER = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HIER, "../tests/attrappe.js"), encoding="utf-8").read()
SEITE = "file://" + os.path.join(HIER, "../assets/index.html")
nr = 0


def termin(titel, p, datum, von="", bis="", tage=1, wdh="", **mehr):
    global nr
    nr += 1
    return dict(id=nr, titel=titel, p=p, datum=datum, ganz=not von, von=von, bis=bis, tage=tage, wdh=wdh, wbis="",
                alarm=False, vor=0, gvor=0, **{}) | mehr


daten = {
    "v": 1, "naechste": 99, "wach": True, "land": "NW", "ort": {"name": "Musterstadt", "lat": 50, "lon": 9},
    "personen": [{"id": 1, "name": "Mama", "farbe": "#f2a33a"}, {"id": 2, "name": "Papa", "farbe": "#4aa8f5"},
                 {"id": 3, "name": "Lena", "farbe": "#5cc27a"}, {"id": 4, "name": "Tim", "farbe": "#ff9ee5"}],
    "schalter": [{"name": "Stehlampe", "ip": "192.168.178.50", "symbol": "lampe"},
                 {"name": "Lichterkette", "ip": "192.168.178.51", "symbol": "stecker"},
                 {"name": "Mi Box", "ip": "192.168.178.60", "symbol": "tv", "box": True}],
    "termine": [
        termin("Fußball", 4, "2027-03-02", "16:30", "18:00", wdh="w", vor=30),
        termin("Klavier", 3, "2027-03-04", "15:00", "15:45", wdh="w"),
        termin("Papiermüll", 2, "2027-03-05", wdh="2w", gvor=2),
        termin("Yoga", 1, "2027-03-03", "19:00", "20:00", wdh="w"),
        termin("Zahnarzt", 3, "2027-03-16", "14:00", "14:30", alarm=True, vor=60),
        termin("Elternabend", 1, "2027-03-16", "19:30", "21:00"),
        termin("Geburtstag Oma", 2, "2027-03-13", wdh="j"),
        termin("Kino", 4, "2027-03-20", "17:00", "19:00"),
        termin("Urlaub an der See", 1, "2027-03-27", tage=6)],
}

with sync_playwright() as x:
    b = x.chromium.launch()
    c = b.new_context(viewport=dict(width=1280, height=752), timezone_id="Europe/Berlin")
    c.add_init_script(MOCK + ";window.__gek=1;if(!localStorage.d)localStorage.d=" + json.dumps(json.dumps(daten)))
    g = c.new_page()
    g.clock.install(time="2027-03-16T08:15:00+01:00")
    g.goto(SEITE)
    g.clock.run_for(2500)

    def bild(name, **k):
        g.clock.run_for(600)
        g.screenshot(path=os.path.join(HIER, "../bilder", name + ".png"), **k)

    bild("monat")
    g.click('[data-d="2027-03-16"]')
    bild("tag")
    g.click("text=Zahnarzt")
    bild("termin")
    g.click('[data-a="abbruch"]')
    g.click('[data-a="monat"]')
    g.click("#zahn")
    g.click(".farb >> nth=2")
    bild("einstellungen", full_page=True)
    b.close()
