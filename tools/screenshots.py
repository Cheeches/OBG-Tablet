#!/usr/bin/env python3
"""Creates the screenshots in images/ with made-up sample data."""

import json
import os

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, "../tests/mock.js"), encoding="utf-8").read()
PAGE = "file://" + os.path.join(HERE, "../assets/index.html")
last_id = 0


def entry(title, person, date, start="", end="", days=1, repeat="", **more):
    global last_id
    last_id += 1
    return (
        dict(
            id=last_id,
            title=title,
            p=person,
            date=date,
            allDay=not start,
            to=end,
            days=days,
            repeat=repeat,
            repeatUntil="",
            alarm=False,
            reminder=0,
            allDayReminder=0,
        )
        | {"from": start}
        | more
    )


data = {
    "v": 2,
    "nextId": 99,
    "keepAwake": True,
    "federalState": "NW",
    "place": {"name": "Musterstadt", "lat": 50, "lon": 9},
    "people": [
        {"id": 1, "name": "Mama", "color": "#f2a33a"},
        {"id": 2, "name": "Papa", "color": "#4aa8f5"},
        {"id": 3, "name": "Lena", "color": "#5cc27a"},
        {"id": 4, "name": "Tim", "color": "#ff9ee5"},
    ],
    "switches": [
        {"name": "Stehlampe", "ip": "192.168.178.50", "icon": "lamp"},
        {"name": "Lichterkette", "ip": "192.168.178.51", "icon": "plug"},
        {"name": "Mi Box", "ip": "192.168.178.60", "icon": "tv", "box": True},
    ],
    "entries": [
        entry("Fußball", 4, "2027-03-02", "16:30", "18:00", repeat="w", reminder=30),
        entry("Klavier", 3, "2027-03-04", "15:00", "15:45", repeat="w"),
        entry("Papiermüll", 2, "2027-03-05", repeat="2w", allDayReminder=2),
        entry("Yoga", 1, "2027-03-03", "19:00", "20:00", repeat="w"),
        entry("Zahnarzt", 3, "2027-03-16", "14:00", "14:30", alarm=True, reminder=60),
        entry("Elternabend", 1, "2027-03-16", "19:30", "21:00"),
        entry("Geburtstag Oma", 2, "2027-03-13", repeat="y"),
        entry("Kino", 4, "2027-03-20", "17:00", "19:00"),
        entry("Urlaub an der See", 1, "2027-03-27", days=6),
    ],
}

with sync_playwright() as x:
    b = x.chromium.launch()
    c = b.new_context(viewport=dict(width=1280, height=752), timezone_id="Europe/Berlin")
    c.add_init_script(
        MOCK + ";window.__paired=1;if(!localStorage.data)localStorage.data=" + json.dumps(json.dumps(data))
    )
    g = c.new_page()
    g.clock.install(time="2027-03-16T08:15:00+01:00")
    g.goto(PAGE)
    g.clock.run_for(2500)

    def shot(name, **k):
        g.clock.run_for(600)
        g.screenshot(path=os.path.join(HERE, "../images", name + ".png"), **k)

    shot("month")
    g.click('[data-date="2027-03-16"]')
    shot("day")
    g.click("text=Zahnarzt")
    shot("entry")
    g.click('[data-action="cancel"]')
    g.click('[data-action="month"]')
    g.click("#settingsButton")
    g.click(".swatch >> nth=2")
    shot("settings", full_page=True)
    # Many switches: the tiles become compact
    names = ["Stehlampe", "Lichterkette", "Mi Box", "Küche", "Flur", "Schreibtisch", "Kaffeemaschine", "Balkon", "Bad"]
    data["switches"] = [
        dict(name=n, ip="192.168.178.%d" % (60 if n == "Mi Box" else 50 + i), icon="lamp") for i, n in enumerate(names)
    ]
    data["switches"][2] |= dict(icon="tv", box=True)
    for i in (1, 6, 7):
        data["switches"][i]["icon"] = "plug"
    g.evaluate("d => { localStorage.data = d }", json.dumps(data))
    g.add_init_script("for(var i=52;i<59;i++)__sockets['192.168.178.'+i]=i===53||i===56;")
    g.reload()
    g.clock.run_for(2500)
    shot("compact")
    b.close()
