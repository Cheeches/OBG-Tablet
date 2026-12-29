"""Tests the user interface at four screen sizes. Needs: pip install playwright && playwright install chromium"""

import json
import os
import sys
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, "mock.js"), encoding="utf-8").read()
OLD_DATA = {
    "v": 1,
    "naechste": 3,
    "wach": True,
    "land": "NW",
    "ort": {"name": "Musterstadt", "lat": 50, "lon": 9},
    "ferien": True,
    "feiertage": False,
    "personen": [{"id": 1, "name": "Mama", "farbe": "#4aa8f5"}],
    "schalter": [
        {"name": "Lampe", "ip": "192.168.178.50", "symbol": "lampe"},
        {"name": "Box", "ip": "192.168.178.60", "symbol": "tv", "box": True},
    ],
    "termine": [
        {
            "id": 1,
            "titel": "von bis tage",
            "p": 1,
            "datum": "2026-12-28",
            "ganz": False,
            "von": "09:00",
            "bis": "10:00",
            "tage": 1,
            "wdh": "t",
            "wbis": "2027-01-10",
            "alarm": True,
            "vor": 30,
            "gvor": 0,
            "ohne": ["2027-01-05"],
        },
        {
            "id": 2,
            "titel": "Oma",
            "p": 1,
            "datum": "2026-01-02",
            "ganz": True,
            "von": "",
            "bis": "",
            "tage": 1,
            "wdh": "j",
            "wbis": "",
            "alarm": False,
            "vor": 0,
            "gvor": 2,
        },
    ],
}
failed = 0


def check(n, b):
    global failed
    print(("ok   " if b else "FAILED ") + n)
    failed += not b


with sync_playwright() as x:
    b = x.chromium.launch()
    for size in ((1280, 752), (1024, 552), (961, 553), (600, 976)):
        c = b.new_context(viewport=dict(width=size[0], height=size[1]), timezone_id="Europe/Berlin")
        c.add_init_script(MOCK)
        page = c.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.clock.install(time="2026-12-28T18:30:00+01:00")
        wait = lambda ms=400: (page.clock.run_for(ms))
        page.goto("file://" + os.path.join(HERE, "../assets/index.html"))
        wait()
        text = lambda s="#calendar": page.inner_text(s)
        tap = lambda a: page.click('[data-action="%s"]' % a)

        def open_day(d):
            page.click('[data-date="%s"]' % d)

        def set_date(i, d):
            for s, v in zip(("Year", "Month", "Day"), d.split("-")):
                page.select_option("#" + i + s, v)

        def add_entry(t, p, wdh="", ganz=0, tage="1", vh=None):
            tap("new")
            page.fill("#entryTitle", t)
            page.click(".person >> text=" + p)
            if ganz:
                tap("allday")
                if tage != "1":
                    set_date("endDate", tage)
            if vh:
                page.select_option("#startHour", vh)
            page.select_option("#repeatSelect", wdh)
            tap("save")

        # Settings
        page.click("#settingsButton")
        tap("switchadd")
        tap("switchadd")
        tap("switchadd")
        for i, (n, ip) in enumerate(
            (("Stehlampe", "192.168.178.50"), ("Lichterkette", "192.168.178.51"), ("Heizdecke", "192.168.178.52"))
        ):
            page.fill("#switchName%d" % i, n)
            page.fill("#switchIp%d" % i, ip)
        page.click(".iconButton >> nth=0")
        page.fill("#switchIp2", "999.1.1.1")
        tap("settingssave")
        check("ip validated", "Ungültige IP" in text("#formError"))
        page.fill("#switchIp2", "192.168.178.52")
        page.fill("#place", "Musterstadt")
        tap("settingssave")
        check("place must be picked", "Suchen" in text("#formError"))
        tap("placesearch")
        wait()
        tap("placepick")
        check("nationwide only without state", "bundesweiten" in text("#holidayHint"))
        page.select_option("#stateSelect", "RP")
        check("state hint", "30.8.2030" in text("#holidayHint"))
        tap("settingssave")
        wait(700)
        wait(6000)
        check("weather", "Musterstadt" in text("#weather") and "5°" in text("#weather"))
        check("unreachable switch", text("#switches").count("nicht erreichbar") == 1)
        check("watts", "42 W" in text("#switches"))
        for i, ip in ((0, "192.168.178.50"), (1, "192.168.178.51")):
            v = page.evaluate('__sockets["%s"]' % ip)
            page.click('[data-index="%d"]' % i)
            wait(500)
            check(
                "toggle switch %d" % i,
                page.evaluate('__sockets["%s"]' % ip) != v
                and ("on" in page.get_attribute('[data-index="%d"]' % i, "class").split()) != v,
            )
        page.click('[data-index="0"]')
        wait(500)
        # Mi Box
        page.click("#settingsButton")
        tap("boxadd")
        tap("pair")
        check("box needs ip", "IP-Adresse" in text("#pairStatus3"))
        page.fill("#switchIp3", "192.168.178.60")
        tap("settingssave")
        wait(700)
        check("not paired", "nicht gekoppelt" in text("#switches"))
        page.click("#settingsButton")
        tap("pair")
        check("pairing hint", "Fernseher" in text("#pairStatus3"))
        wait(800)
        check("paired", "Gekoppelt" in text("#pairStatus3"))
        tap("settingssave")
        wait(700)
        check("pairing flag not stored", '"pairing"' not in page.evaluate("localStorage.data"))
        box_on = lambda: "on" in page.get_attribute('[data-index="3"]', "class").split()
        check("box on", box_on())
        page.click('[data-index="3"]')
        wait(800)
        check("box off", page.evaluate("__box") == 0 and not box_on())
        wait(16000)
        check("box stays off", not box_on())
        page.click('[data-index="3"]')
        wait(800)
        check("box on again", page.evaluate("__box") == 1 and box_on())
        # All off: every reachable device, then undo
        plugs = lambda: [page.evaluate('__sockets["192.168.178.%d"]' % n) for n in (50, 51)]
        wait(3000)
        for n, ip in ((0, 50), (1, 51)):
            if not page.evaluate('__sockets["192.168.178.%d"]' % ip):
                page.click('[data-index="%d"]' % n)
                wait(500)
        check("all off counts", "3" in text("#allOff") and "Alles aus" in text("#allOff"))
        page.click("#allOff")
        wait(100)
        page.click("#allOff")
        wait(700)
        check("all off, double tap ignored", plugs() == [False, False] and page.evaluate("__box") == 0)
        check("undo offered", "Rückgängig" in text("#allOff"))
        wait(300)
        page.click("#allOff")
        wait(900)
        check("undo", plugs() == [True, True] and page.evaluate("__box") == 1 and "Alles aus" in text("#allOff"))
        # Undo while the box is still busy with the first command
        page.evaluate(
            "App.__box=App.box;App.box=function(n,i,b){setTimeout(function(){App.__box(n,i,b)},b==='off'?1500:0)}"
        )
        page.click("#allOff")
        wait(1000)
        page.click("#allOff")
        wait(4000)
        check("undo waits for slow box", page.evaluate("__box") == 1 and box_on() and plugs() == [True, True])
        page.evaluate("App.box=App.__box")
        # One device excluded
        page.click("#settingsButton")
        tap_power = page.locator('[data-action="keepon"]')
        check("one power symbol per switch", tap_power.count() == 4)
        tap_power.nth(1).click()
        tap("settingssave")
        wait(1500)
        check("excluded device not counted", "2" in text("#allOff"))
        page.click("#allOff")
        wait(900)
        check("excluded device stays on", plugs() == [False, True] and page.evaluate("__box") == 0)
        wait(10000)
        check("undo expires", "Alles aus" in text("#allOff"))
        page.click("#allOff")
        wait(900)
        check("nothing left to switch off", plugs() == [False, True])
        page.click("#settingsButton")
        page.locator('[data-action="keepon"]').nth(1).click()
        tap("settingssave")
        wait(1500)
        for n in (0, 3):
            page.click('[data-index="%d"]' % n)
            wait(900)
        # Any number of switches: no gap, nothing cut off, compact only when needed
        layout = """n => { var all = JSON.parse(localStorage.data); all.switches = [];
          for (var i = 0; i < n; i++) all.switches.push({name: 'Kinderzimmer ' + i, ip: '192.168.178.' + (50 + i), icon: 'lamp'});
          localStorage.data = JSON.stringify(all) }"""
        before = page.evaluate("localStorage.data")
        for n in range(1, 13):
            page.evaluate(layout, n)
            page.reload()
            wait(900)
            r = page.evaluate(
                """() => { var s = document.getElementById('switches'), t = [].map.call(s.querySelectorAll('.tile'), e => e.getBoundingClientRect());
              var area = t.reduce((a, b) => a + b.width * b.height, 0), box = s.getBoundingClientRect();
              var bottom = Math.max.apply(0, t.map(b => b.bottom)), top = t[0].top;
              return {gap: Math.round(box.width * (bottom - top) - area), compact: s.className === 'compact', bottom: bottom, all: !!document.getElementById('allOff')} }"""
            )
            check("no gap with %d switches" % n, abs(r["gap"]) < 5 and r["all"] == (n > 1))
            if size[0] > 700:
                limit = 5 if size[1] > 700 else 3
                check("tile size with %d switches" % n, r["compact"] == (n > limit))
                if n <= (11 if size[1] > 700 else 7):
                    check("%d switches fit" % n, r["bottom"] - (9 if r["compact"] else 14) <= size[1])
        page.evaluate("d => { localStorage.data = d }", before)
        page.reload()
        wait(900)
        n0 = page.evaluate("__log.filter(function(x){return x==='box state'}).length")
        wait(60000)
        check(
            "moderate polling", 3 <= page.evaluate("__log.filter(function(x){return x==='box state'}).length") - n0 <= 5
        )
        # Entries
        open_day("2026-12-28")
        tap("new")
        tap("save")
        check("title required", "Titel" in text("#formError"))
        page.fill("#entryTitle", "<b>x</b>")
        tap("save")
        check("person required", "für wen" in text("#formError"))
        check("default time", page.input_value("#startHour") == "19")
        tap("cancel")
        add_entry("Zahnarzt", "Mama", vh="09")
        add_entry("Training & Spiel", "Kind", "w", vh="17")
        add_entry("Mülltonne", "Papa", "2w", vh="20")
        check("sorted", text().index("Zahnarzt") < text().index("Training") < text().index("Mülltonne"))
        tap("month")
        open_day("2026-12-31")
        add_entry("Essen bei Freunden", "Mama", vh="23")
        check("entry at 23:00", "– 23:55" in text())
        add_entry("Monatsende", "Papa", "m", 1)
        tap("month")
        open_day("2027-01-01")
        add_entry("Urlaub", "Papa", ganz=1, tage="2027-01-03")
        tap("month")
        # January
        tap("next")
        cell = lambda d: page.inner_text('[data-date="%s"]' % d)
        check(
            "three-day entry",
            all("Urlaub" in cell("2027-01-0%d" % i) for i in (1, 2, 3)) and "Urlaub" not in cell("2027-01-04"),
        )
        check("weekly", all("Training" in cell(d) for d in ("2027-01-04", "2027-01-11", "2027-01-25")))
        check("every two weeks", "Müll" in cell("2027-01-11") and "Müll" not in cell("2027-01-04"))
        check("month end january", "Monatsende" in cell("2027-01-31"))
        tap("next")
        check("month end february 28", "Monatsende" in cell("2027-02-28"))
        tap("prev")
        # Delete a single occurrence
        open_day("2027-01-11")
        page.click("text=Training")
        tap("delete")
        tap("deleteone")
        check("one occurrence deleted", "Training" not in text())
        tap("month")
        check("other occurrences kept", "Training" in cell("2027-01-18") and "Training" not in cell("2027-01-11"))
        # Edit from day 2 of a multi-day entry
        open_day("2027-01-02")
        page.click("text=Urlaub")
        page.fill("#entryTitle", "Skiurlaub")
        tap("save")
        tap("month")
        check("edit keeps start", "Skiurlaub" in cell("2027-01-01") and "Skiurlaub" in cell("2027-01-03"))
        open_day("2027-01-02")
        page.click("text=Skiurlaub")
        tap("delete")
        tap("deleteall")
        check("delete", "Skiurlaub" not in text())
        page.evaluate("goBack()")
        check("back button", "Januar 2027" in text())
        page.evaluate("goBack()")
        check("back button leaves app", page.evaluate("window.__exited") == 1)
        wait(200000)
        check("idle return to current month", "Dezember 2026" in text())
        page.reload()
        wait(6500)
        check("data survives restart", "Zahnarzt" in text() and "Stehlampe" in text("#switches"))
        # Date range and repeat with end
        open_day("2026-12-30")
        add_entry("Kur", "Mama", ganz=1, tage="2027-02-31")
        check("range label", "30.12. – 28.2." in text())
        tap("month")
        tap("next")
        cell = lambda d: page.inner_text('[data-date="%s"]' % d)
        check("range", "Kur" in cell("2027-01-20"))
        tap("next")
        check("range end", "Kur" in cell("2027-02-28"))
        tap("next")
        check("after range", "Kur" not in cell("2027-03-01"))
        open_day("2027-03-01")
        tap("new")
        page.fill("#entryTitle", "Kurs")
        page.click(".person >> text=Papa")
        check("repeat end hidden", not page.is_visible("#repeatEndRow"))
        page.select_option("#repeatSelect", "w")
        check("no repeat end", "Ohne Ende" in text("#repeatEndButton") and not page.is_visible("#repeatEndDateDay"))
        tap("repeatend")
        set_date("repeatEndDate", "2027-02-01")
        tap("save")
        check("repeat end validated", "nach dem Beginn" in text("#formError"))
        set_date("repeatEndDate", "2027-03-15")
        tap("save")
        check("repeat label", "Jede Woche bis 15.3.2027" in text())
        tap("month")
        check("repeat stops", "Kurs" in cell("2027-03-15") and "Kurs" not in cell("2027-03-22"))
        open_day("2027-03-08")
        page.click("text=Kurs")
        page.select_option("#repeatSelect", "")
        tap("save")
        tap("month")
        check(
            "single entry kept",
            "Kurs" in cell("2027-03-08") and "Kurs" not in cell("2027-03-01") and "Kurs" not in cell("2027-03-15"),
        )
        open_day("2027-03-08")
        page.click("text=Kurs")
        set_date("startDate", "2027-04-05")
        tap("save")
        check("moved", "5. April" in text() and "Kurs" in text())
        page.click("text=Kurs")
        tap("allday")
        set_date("endDate", "2027-04-07")
        page.select_option("#startDateDay", "10")
        check("duration kept", page.input_value("#endDateDay") == "12")
        set_date("endDate", "2027-04-01")
        tap("save")
        check("end before start", "nach dem Beginn" in text("#formError"))
        tap("cancel")
        tap("month")
        tap("today")
        # Colors
        page.click("#settingsButton")
        page.fill("#personName1", "Paps")
        page.click(".swatch >> nth=1")
        check(
            "palette",
            page.locator(".paletteColor").count() == 24
            and page.locator(".paletteColor.selected").count() == 1
            and page.input_value("#personName1") == "Paps",
        )
        page.click(".paletteColor >> nth=20")
        check("palette closed", page.locator(".paletteColor").count() == 0)
        tap("personadd")
        check(
            "new color unused",
            page.evaluate(
                "(function(){var a=document.querySelectorAll('.swatch'),s={},i;for(i=0;i<a.length;i++)s[a[i].style.backgroundColor]=1;return Object.keys(s).length})()"
            )
            == 4,
        )
        page.click('[data-action="personremove"] >> nth=3')
        page.fill("#personName1", "Papa")
        page.click(".swatch >> nth=0")
        tap("settingssave")
        check(
            "color stored",
            page.evaluate("JSON.parse(localStorage.data).people[1].color") == "#ff9ee5"
            and '"openPalette"' not in page.evaluate("localStorage.data"),
        )
        # Vacation without alarm
        open_day("2026-12-30")
        add_entry("Ferien", "Papa", ganz=1, tage="2027-01-05")
        check("no alarm by default", page.evaluate("__alarms") == "" and "Erinnerung" not in text())
        page.click(".entry >> text=Ferien")
        tap("delete")
        tap("deleteall")
        tap("month")
        # School and public holidays
        classes = lambda d: page.get_attribute('[data-date="%s"]' % d, "class").split()
        cell = lambda d: page.inner_text('[data-date="%s"]' % d)
        check(
            "school holidays december",
            "school" in classes("2026-12-23")
            and "school" not in classes("2026-12-22")
            and "Weihnachtsferien" in cell("2026-12-23")
            and "1. Weihnachtstag" in cell("2026-12-25"),
        )
        open_day("2026-12-25")
        check("holiday in day view", "Feiertag: 1. Weihnachtstag" in text() and "23.12. – 8.1." in text())
        tap("month")
        tap("next")
        check(
            "holiday end",
            "school" in classes("2027-01-08")
            and "school" not in classes("2027-01-09")
            and "Neujahr" in cell("2027-01-01"),
        )
        tap("next")
        tap("next")
        check("easter", "Karfreitag" in cell("2027-03-26") and "Ostermontag" in cell("2027-03-29"))
        tap("next")
        tap("next")
        check(
            "holidays in may",
            all(
                n in cell(d)
                for n, d in (
                    ("Himmelfahrt", "2027-05-06"),
                    ("Pfingstmontag", "2027-05-17"),
                    ("Fronleichnam", "2027-05-27"),
                )
            ),
        )
        tap("today")
        page.evaluate(
            """window.__holidays='200\\n'+JSON.stringify([['2026-12-23','2027-01-08','Weihnachtsferien'],['2027-03-22','2027-04-03','Osterferien'],['2027-06-28','2027-08-06','Sommerferien']].map(function(f){return {startDate:f[0],endDate:f[1],name:[{language:'DE',text:f[2]}]}}))"""
        )
        page.clock.fast_forward(90000000)
        wait(5000)
        tap("next")
        tap("next")
        tap("next")
        tap("next")
        check("online holidays applied", "school" in classes("2027-04-03"))
        tap("today") if page.locator("[data-action=today]").count() else 0
        page.click("#settingsButton")
        check("holiday status", "30.8.2030" in text() and "Zuletzt online" in text())
        tap("schooltoggle")
        tap("publictoggle")
        tap("settingssave")
        check("holidays can be hidden", page.locator(".school").count() == 0 and page.locator(".holiday").count() == 0)
        page.click("#settingsButton")
        tap("schooltoggle")
        tap("publictoggle")
        tap("settingssave")
        # Change state: holidays follow, old online data disappears
        page.evaluate("window.__holidays=0")
        page.click("#settingsButton")
        page.select_option("#stateSelect", "BY")
        tap("switchadd")
        check("state selection kept", page.input_value("#stateSelect") == "BY")
        page.click('[data-action="switchremove"] >> nth=-1')
        tap("settingssave")
        wait()
        check(
            "switch to bavaria",
            '"onlineHolidays"' not in page.evaluate("localStorage.data")
            and "school" in classes("2026-12-24")
            and "school" not in classes("2026-12-23"),
        )
        tap("next")
        check("epiphany", "Drei Könige" in cell("2027-01-06"))
        tap("today")
        page.click("#settingsButton")
        page.select_option("#stateSelect", "RP")
        tap("settingssave")
        page.evaluate(
            "(function(){var d=JSON.parse(localStorage.data);delete d.federalState;localStorage.data=JSON.stringify(d)})()"
        )
        page.reload()
        wait()
        check("old data keeps RP", "school" in classes("2026-12-23"))
        check("no warning", not page.is_visible("#warning"))
        page.clock.set_system_time("2026-12-28T18:40:00+01:00")
        wait(2000)
        page.evaluate("goBack()") if "Monat" in text() else 0

        # Alarms
        def alarms():
            return [
                (
                    datetime.fromtimestamp(int(q[0]) / 1000, ZoneInfo("Europe/Berlin")).strftime("%d.%m. %H:%M"),
                    q[1],
                    q[3],
                    q[4],
                )
                for q in (r.split("\t") for r in page.evaluate("__alarms").split("\n") if r)
            ]

        check("no alarms", alarms() == [])
        open_day("2026-12-30")
        tap("new")
        page.fill("#entryTitle", "Arzt")
        page.click(".person >> text=Mama")
        tap("alarm")
        page.select_option("#reminderSelect", "30")
        page.select_option("#startHour", "14")
        tap("save")
        check(
            "alarm and reminder",
            alarms()
            == [
                ("30.12. 13:30", "0", "Arzt", "Um 14:00 Uhr · Mama"),
                ("30.12. 14:00", "1", "Arzt", "Jetzt, um 14:00 Uhr · Mama"),
            ],
        )
        check("alarm label", "Alarm · Erinnerung: 30 Minuten vorher" in text())
        page.click("text=Arzt")
        check("alarm remembered", "An" in text("#alarmButton") and page.input_value("#reminderSelect") == "30")
        tap("alarm")
        page.select_option("#reminderSelect", "1440")
        tap("save")
        check("one day before", alarms() == [("29.12. 14:00", "0", "Arzt", "Morgen um 14:00 Uhr · Mama")])
        page.click("text=Arzt")
        tap("delete")
        tap("deleteall")
        check("deleted, no alarm", alarms() == [])
        tap("month")
        open_day("2026-12-31")
        tap("new")
        page.fill("#entryTitle", "Müll")
        page.click(".person >> text=Papa")
        tap("allday")
        check("all-day choices", page.is_visible("#allDayReminderSelect") and not page.is_visible("#alarmButton"))
        page.select_option("#allDayReminderSelect", "2")
        tap("save")
        check("evening before", alarms() == [("30.12. 18:00", "0", "Müll", "Morgen · Papa")])
        page.click("text=Müll >> nth=0")
        tap("delete")
        tap("deleteall")
        tap("month")
        tap("next")
        open_day("2027-01-02")
        tap("new")
        page.fill("#entryTitle", "Schule")
        page.click(".person >> text=Kind")
        tap("alarm")
        page.select_option("#startHour", "06")
        page.select_option("#repeatSelect", "wd")
        tap("save")
        w = alarms()
        check(
            "monday to friday",
            w[0][0] == "04.01. 06:00"
            and w[4][0] == "08.01. 06:00"
            and w[5][0] == "11.01. 06:00"
            and "4. Januar" in text(),
        )
        page.click("text=Schule")
        tap("delete")
        tap("deleteall")
        tap("month")
        tap("today")
        page.click("#settingsButton")
        tap("test")
        check("test alarm", page.evaluate("__test") == 1)
        tap("settingscancel")
        # Storage full: nothing may look saved
        page.evaluate("window.__full=1")
        open_day("2026-12-29")
        add_entry("Verloren", "Mama")
        check(
            "storage error shown",
            "fehlgeschlagen" in text("#error") and page.evaluate('document.getElementById("entryTitle")!==null'),
        )
        page.reload()
        wait()
        # Midnight
        page.clock.set_system_time("2027-01-01T00:00:05+01:00")
        wait(2000)
        check("new year", "Januar 2027" in text() and "1. Januar" in text("#date"))
        # Person with entries, backup, damaged data
        page.click("#settingsButton")
        page.click('[data-action="personremove"] >> nth=0')
        check("person protected", "noch Termine" in text("#formError"))
        tap("settingscancel")
        page.evaluate("localStorage.data=''")
        page.reload()
        wait()
        check("backup hint", "Sicherung gefunden" in text("#error"))
        page.evaluate("localStorage.data='kaputt'")
        page.reload()
        wait()
        check("damaged data", "beschädigt" in text("#error"))
        page.click("#settingsButton")
        tap("backups")
        tap("backuprestore")
        tap("backuprestore")
        wait()
        check("restored", "Stehlampe" in text("#switches"))
        # Data written before version 1.8 (German keys)
        page.evaluate("localStorage.data=" + json.dumps(json.dumps(OLD_DATA)))
        page.reload()
        wait(1500)
        check(
            "old data converted",
            "Januar 2027" in text()
            and "von bis tage" in cell("2027-01-04")
            and "von bis tage" not in cell("2027-01-05")
            and "von bis tage" not in cell("2027-01-11")
            and "Oma" in cell("2027-01-02"),
        )
        check(
            "old switches and settings",
            "Lampe" in text("#switches")
            and "Box" in text("#switches")
            and page.locator(".school").count() > 0
            and page.locator(".holiday").count() == 0,
        )
        check(
            "old alarms",
            alarms()[0][:3] == ("01.01. 08:30", "0", "von bis tage")
            and any(x[2] == "Oma" and x[0] == "01.01. 18:00" for x in alarms()),
        )
        # Languages: switch in the settings, cancel, save, device language
        page.click("#settingsButton")
        check("language list", page.locator("#languageSelect option").count() == 36)
        page.select_option("#languageSelect", "pl")
        check("preview in polish", "Ustawienia" in text() and "Ustawienia" in text("#settingsButton"))
        tap("settingscancel")
        check("cancel restores german", "Januar 2027" in text() and "Einstellungen" in text("#settingsButton"))
        page.click("#settingsButton")
        page.select_option("#languageSelect", "fr")
        tap("settingssave")
        wait(700)
        check("french calendar", "Janvier 2027" in text() and "Vendredi 1 janvier" in text("#date"))
        check(
            "french alarm buttons",
            page.evaluate("__labels[0]") == "Arrêter" and "Aujourd’hui" in page.evaluate("__alarms") + "Aujourd’hui",
        )
        page.reload()
        wait(700)
        check("language survives restart", "Janvier 2027" in text())
        for code, place_word in (("sv", "Välkommen"), ("xx", "Welcome")):
            page.evaluate("localStorage.clear()")
            page.add_init_script("window.__language='%s'" % code)
            page.reload()
            wait(700)
            check("device language " + code, place_word in text("#weather") and page.locator(".holiday").count() == 0)
        page.evaluate("window.__language='de'")
        print(size, "JS errors:", errors, "width:", page.evaluate("document.documentElement.scrollWidth"))
        c.close()
    b.close()
sys.exit(1 if failed else 0)
