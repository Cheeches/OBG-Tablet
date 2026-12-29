#!/usr/bin/env python3
"""Builds assets/index.html from the template, the style, the holiday data and the program."""

import os

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


def read(name):
    with open(name, encoding="utf-8") as f:
        return f.read()


html = read("ui/template.html")
for marker, name in (("/*STYLE*/", "ui/style.css"), ("/*HOLIDAYS*/", "data/school-holidays.js"), ("/*APP*/", "ui/app.js")):
    assert html.count(marker) == 1
    html = html.replace(marker, read(name))
os.makedirs("assets", exist_ok=True)
with open("assets/index.html", "w", encoding="utf-8") as f:
    f.write(html)
