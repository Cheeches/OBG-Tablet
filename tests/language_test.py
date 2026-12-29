"""Opens every screen in every language and looks for missing texts and layouts that are too wide."""

import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, "mock.js"), encoding="utf-8").read()
PAGE = "file://" + os.path.join(HERE, "../assets/index.html")
PICTURES = sys.argv[1] if len(sys.argv) > 1 else None
CODES = sorted(f[:-5] for f in os.listdir(os.path.join(HERE, "../locales")))
problems = []


def entry(number, **more):
    return {
        "id": number,
        "title": "Test %d" % number,
        "p": 1,
        "date": "2027-03-16",
        "allDay": False,
        "from": "14:00",
        "to": "15:00",
        "days": 1,
        "repeat": "",
        "repeatUntil": "",
        "alarm": True,
        "reminder": 2880,
        "allDayReminder": 0,
    } | more


def data(code):
    return {
        "v": 2,
        "language": code,
        "nextId": 9,
        "keepAwake": True,
        "federalState": "NW",
        "showSchoolHolidays": True,
        "showPublicHolidays": True,
        "place": {"name": "Musterstadt", "lat": 50, "lon": 9},
        "people": [{"id": 1, "name": "A", "color": "#f2a33a"}, {"id": 2, "name": "B", "color": "#4aa8f5"}],
        "switches": [
            {"name": "Lamp", "ip": "192.168.178.50", "icon": "lamp"},
            {"name": "TV", "ip": "192.168.178.60", "icon": "tv", "box": True},
        ],
        "entries": [
            entry(1),
            entry(2, repeat="wd", repeatUntil="2027-04-30"),
            entry(3, allDay=True, days=5, allDayReminder=2, **{"from": "", "to": ""}),
        ],
    }


# Elements whose text is cut off or that reach over the edge of the screen
TOO_WIDE = """() => {
  var r = [], w = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > w) r.push('page ' + document.documentElement.scrollWidth);
  document.querySelectorAll('.button,select,th,h3,.hint,label,#date,.switch,.name').forEach(function (e) {
    var b = e.getBoundingClientRect();
    if (e.className === 'name' && e.scrollWidth > e.clientWidth) r.push('cut off: ' + e.textContent);
    if (b.width && (b.right > w + 1 || b.left < -1)) r.push(e.className + ' ' + e.textContent.slice(0, 40));
  });
  return r;
}"""

with sync_playwright() as x:
    browser = x.chromium.launch()
    for code in CODES:
        for size in ((1024, 552), (600, 976)):
            context = browser.new_context(viewport=dict(width=size[0], height=size[1]), timezone_id="Europe/Berlin")
            context.add_init_script(
                MOCK
                + ";window.__paired=1;if(!localStorage.data)localStorage.data="
                + json.dumps(json.dumps(data(code)))
            )
            page = context.new_page()
            page.on("pageerror", lambda e: problems.append("%s: %s" % (code, e)))
            page.clock.install(time="2027-03-16T08:15:00+01:00")
            page.goto(PAGE)

            def look(screen):
                page.clock.run_for(500)
                where = "%s %s %d: " % (code, screen, size[0])
                bad = re.findall(r".{0,20}(?:undefined|NaN|\{\w+\}).{0,20}", page.inner_text("body"))
                problems.extend(where + t for t in bad + page.evaluate(TOO_WIDE))
                if PICTURES:
                    page.screenshot(path="%s/%s-%s-%d.png" % (PICTURES, code, screen, size[0]))

            page.clock.run_for(1500)
            look("month")
            page.click('[data-date="2027-03-16"]')
            look("day")
            page.click("text=Test 2")
            look("entry")
            page.click('[data-action="cancel"]')
            page.click("#allOff")
            look("undo")
            page.click("#settingsButton")
            look("settings")
            context.close()
    browser.close()

print("%d languages, %d problems" % (len(CODES), len(problems)))
print("\n".join(problems))
sys.exit(1 if problems else 0)
