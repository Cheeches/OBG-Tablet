#!/usr/bin/env python3
"""Creates data/school-holidays.js from the open OpenHolidays data set (ODbL).

git clone --depth 1 https://github.com/openpotato/openholidaysapi.data
python3 tools/school_holidays.py openholidaysapi.data
"""

import csv
import glob
import json
import os
import sys

FIRST_DAY = "2026-06-01"
source = os.path.join(sys.argv[1], "src/de/holidays/holidays.school.*.csv")
target = os.path.join(os.path.dirname(__file__), "..", "data", "school-holidays.js")
states = {}
for path in sorted(glob.glob(source)):
    state = path.split(".")[-2].upper()
    rows = []
    for row in csv.DictReader(open(path, encoding="utf-8-sig"), delimiter=";"):
        regions = (row.get("Subdivisions") or row["Groups"]).split(",")
        # Mecklenburg-Vorpommern: general schools only; everywhere else: statewide dates only
        if not (state in regions or state + "-ABS" in regions):
            continue
        end = row["EndDate"] or row["StartDate"]
        if end >= FIRST_DAY:
            rows.append([row["StartDate"], end, row["Name"].split(",")[0].replace("DE ", "", 1)])
    states[state] = sorted(rows)
assert len(states) == 16 and all(states.values()), "Incomplete data set"
with open(target, "w", encoding="utf-8") as f:
    f.write(
        "/* School holidays by federal state. Source: OpenHolidays, https://github.com/openpotato/openholidaysapi.data\n"
        "   License of this file: Open Database License (ODbL) 1.0. Created with tools/school_holidays.py */\nvar SCHOOL_HOLIDAYS={\n"
    )
    f.write(
        ",\n".join(
            '"%s":%s' % (s, json.dumps(r, ensure_ascii=False, separators=(",", ":"))) for s, r in sorted(states.items())
        )
    )
    f.write("\n};\n")
print({s: (len(r), r[-1][1]) for s, r in states.items()})
