#!/usr/bin/env python3
"""Setzt assets/index.html aus Vorlage, Stil, Feriendaten und Programm zusammen."""
import os

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


def lies(name):
    with open(name, encoding="utf-8") as f:
        return f.read()


html = lies("oberflaeche/vorlage.html")
for marke, datei in (("/*STIL*/", "oberflaeche/stil.css"), ("/*FERIEN*/", "daten/ferien.js"), ("/*APP*/", "oberflaeche/app.js")):
    assert html.count(marke) == 1
    html = html.replace(marke, lies(datei))
os.makedirs("assets", exist_ok=True)
with open("assets/index.html", "w", encoding="utf-8") as f:
    f.write(html)
