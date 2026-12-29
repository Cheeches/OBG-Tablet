#!/usr/bin/env python3
"""Builds assets/index.html from the template, the style, the languages, the holiday data and the program."""

import json
import os

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


def read(name):
    with open(name, encoding="utf-8") as f:
        return f.read()


names = json.loads(read("data/calendar-names.json"))
languages = {}
english = json.loads(read("locales/en.json"))
for code in sorted(names, key=lambda c: names[c]["name"]):
    texts = json.loads(read("locales/%s.json" % code))
    assert texts.keys() == english.keys(), "locales/%s.json: keys differ from en.json" % code
    languages[code] = {"texts": texts, "calendar": names[code]}
html = read("ui/template.html").replace(
    "/*LANGUAGES*/", "var LANGUAGES=%s;" % json.dumps(languages, ensure_ascii=False, separators=(",", ":"))
)
for marker, name in (
    ("/*STYLE*/", "ui/style.css"),
    ("/*HOLIDAYS*/", "data/school-holidays.js"),
    ("/*APP*/", "ui/app.js"),
):
    assert html.count(marker) == 1
    html = html.replace(marker, read(name))
os.makedirs("assets", exist_ok=True)
with open("assets/index.html", "w", encoding="utf-8") as f:
    f.write(html)
