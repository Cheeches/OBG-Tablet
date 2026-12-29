(function () {
  /* Deliberately old JavaScript (ES5): has to run on Android 4.1 */
  var MONTH_NAMES = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember'
  ];
  var DAY_NAMES = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var COLORS = [
    '#f2a33a',
    '#4aa8f5',
    '#5cc27a',
    '#c48bea',
    '#ef7f7f',
    '#4fc9c4',
    '#e6d04a',
    '#f08ac0',
    '#ff6b5e',
    '#ff8f4d',
    '#ffc857',
    '#fff07a',
    '#b9e05a',
    '#8fd694',
    '#3fd19b',
    '#7de3d6',
    '#6fd3f7',
    '#8fb8ff',
    '#9a9cf5',
    '#d9b3ff',
    '#ff9ee5',
    '#ffc2cf',
    '#d9a679',
    '#c9d1da'
  ];
  var REPEATS = [
    ['', 'Einmalig'],
    ['d', 'Jeden Tag'],
    ['wd', 'Montag bis Freitag'],
    ['w', 'Jede Woche'],
    ['2w', 'Alle 2 Wochen'],
    ['m', 'Jeden Monat'],
    ['y', 'Jedes Jahr']
  ];
  var REMINDERS = [
    [0, 'Keine Erinnerung'],
    [5, '5 Minuten vorher'],
    [10, '10 Minuten vorher'],
    [15, '15 Minuten vorher'],
    [30, '30 Minuten vorher'],
    [60, '1 Stunde vorher'],
    [120, '2 Stunden vorher'],
    [1440, '1 Tag vorher'],
    [2880, '2 Tage vorher']
  ];
  var ALL_DAY_REMINDERS = [
    [0, 'Keine Erinnerung'],
    [1, 'Am selben Tag um 8 Uhr'],
    [2, 'Am Vortag um 18 Uhr']
  ];
  var ICONS = ['plug', 'lamp', 'tv'];
  var D,
    rendered = {},
    view = 'month',
    year,
    month,
    selectedDate = '',
    f = null,
    draft = null,
    lastTouch = 0,
    today = '',
    deviceStates = {},
    weather = null,
    weatherTime = 0;
  var cloudPath = '<path d="M7 19a4.500 4.500 0 0 1-.4-9 6 6 0 0 1 11.400 1.200A4 4 0 0 1 17.500 19z" fill="#aeb8c4"/>';
  var raisedCloud = '<g transform="translate(0,-3)">' + cloudPath + '</g>';
  var sunPath =
    '<circle cx="12" cy="12" r="5" fill="#fdb931"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.200 4.200l2.100 2.100M17.700 17.700l2.100 2.100M4.200 19.800l2.100-2.100M17.700 6.300l2.100-2.100" stroke="#fdb931" stroke-width="2"/>';
  var B = {
    sun: sunPath,
    moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z" fill="#d8dfff"/>',
    partlyCloudy: '<g transform="translate(7,-1) scale(.7)">' + sunPath + '</g>' + cloudPath,
    cloud: cloudPath,
    fog: raisedCloud + '<path d="M4 19h16M7 22h11" stroke="#7f8a97" stroke-width="2"/>',
    rain: raisedCloud + '<path d="M8 18l-1 4M12 18l-1 4M16 18l-1 4" stroke="#4fb0ff" stroke-width="2"/>',
    snow:
      raisedCloud +
      '<circle cx="8" cy="19" r="1.300" fill="#fff"/><circle cx="12" cy="21.500" r="1.300" fill="#fff"/><circle cx="16" cy="19" r="1.300" fill="#fff"/>',
    lightning: raisedCloud + '<path d="M13 14l-4 5h3l-1 4 4-5h-3z" fill="#fdb931"/>'
  };
  function weatherIcon(n, g) {
    return '<svg width="' + g + '" height="' + g + '" viewBox="0 0 24 24">' + (B[n] || cloudPath) + '</svg>';
  }
  function icon(a, on) {
    var f = on ? '#ffc24a' : '#aab2bc',
      p = {
        plug:
          '<path d="M8 2v6M16 2v6" stroke="' +
          f +
          '" stroke-width="2.400"/><path d="M5 8h14v3a7 7 0 0 1-5.500 6.800V22h-3v-4.200A7 7 0 0 1 5 11z" fill="' +
          f +
          '"/>',
        lamp: '<path d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2zM9 19h6v2H9z" fill="' + f + '"/>',
        tv:
          '<path d="M3 4h18v13H3z" fill="none" stroke="' +
          f +
          '" stroke-width="2.200"/><path d="M8 21h8" stroke="' +
          f +
          '" stroke-width="2.200"/>'
      };
    return '<svg width="26" height="26" viewBox="0 0 24 24">' + (p[a] || p.plug) + '</svg>';
  }

  function el(i) {
    return document.getElementById(i);
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function setHtml(id, h) {
    if (rendered[id] !== h) {
      rendered[id] = h;
      el(id).innerHTML = h;
    }
  }
  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function now() {
    return new Date().getTime();
  }
  function showError(t) {
    el('error').style.display = t ? 'block' : 'none';
    setHtml('error', esc(t));
  }
  function trim(s) {
    return String(s).replace(/^\s+|\s+$/g, '');
  }

  /* ---- Dates: days as a running number, independent of daylight saving time ---- */
  function dayNumber(d) {
    return Math.round(Date.UTC(+d.substr(0, 4), +d.substr(5, 2) - 1, +d.substr(8, 2)) / 864e5);
  }
  function dateParts(n) {
    var x = new Date(n * 864e5);
    return { j: x.getUTCFullYear(), m: x.getUTCMonth() + 1, t: x.getUTCDate(), w: x.getUTCDay() };
  }
  function toIso(n) {
    var x = dateParts(n);
    return x.j + '-' + pad(x.m) + '-' + pad(x.t);
  }
  function todayIso() {
    var x = new Date();
    return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  }
  function longDate(d) {
    var x = dateParts(dayNumber(d));
    return DAY_NAMES[x.w] + ', ' + x.t + '. ' + MONTH_NAMES[x.m - 1];
  }
  function lastDayOfMonth(j, m) {
    return new Date(Date.UTC(j, m, 0)).getUTCDate();
  }

  /* ---- Data ---- */
  function defaults() {
    return {
      v: 2,
      nextId: 1,
      keepAwake: true,
      federalState: '',
      place: { name: '', lat: null, lon: null },
      switches: [],
      entries: [],
      people: [
        { id: 1, name: 'Mama', color: COLORS[0] },
        { id: 2, name: 'Papa', color: COLORS[1] },
        { id: 3, name: 'Kind', color: COLORS[2] }
      ]
    };
  }
  /* Data and backups written before version 1.8 use German keys */
  function migrate(old) {
    var keys = {
        naechste: 'nextId',
        wach: 'keepAwake',
        land: 'federalState',
        ort: 'place',
        schalter: 'switches',
        termine: 'entries',
        personen: 'people',
        ferien: 'showSchoolHolidays',
        feiertage: 'showPublicHolidays',
        ferienNeu: 'onlineHolidays',
        ferienStand: 'holidaysCheckedOn',
        symbol: 'icon',
        farbe: 'color',
        titel: 'title',
        datum: 'date',
        ganz: 'allDay',
        von: 'from',
        bis: 'to',
        tage: 'days',
        wdh: 'repeat',
        wbis: 'repeatUntil',
        vor: 'reminder',
        gvor: 'allDayReminder',
        ohne: 'excluded'
      },
      values = {
        icon: { stecker: 'plug', lampe: 'lamp' },
        repeat: { t: 'd', wt: 'wd', j: 'y' }
      };
    function convert(x) {
      var r, k, n;
      if (!x || typeof x !== 'object') return x;
      if (Object.prototype.toString.call(x) === '[object Array]') {
        r = [];
        for (k = 0; k < x.length; k++) r.push(convert(x[k]));
        return r;
      }
      r = {};
      for (k in x) {
        n = keys[k] || k;
        r[n] = (values[n] && values[n][x[k]]) || convert(x[k]);
      }
      return r;
    }
    old = convert(old);
    old.v = 2;
    return old;
  }
  function parseData(t) {
    var d;
    try {
      d = JSON.parse(t);
    } catch (e) {
      return null;
    }
    if (d && d.v === 1) d = migrate(d);
    return d && d.v === 2 && d.people && d.people.length && d.entries && d.switches && d.place ? d : null;
  }
  function save() {
    if (!App.save(JSON.stringify(D))) {
      showError('Speichern fehlgeschlagen. Ist der Speicher voll?');
      return false;
    }
    scheduleAlarms();
    return true;
  }
  function person(id) {
    for (var i = 0; i < D.people.length; i++) if (D.people[i].id === id) return D.people[i];
    return D.people[0];
  }
  /* Does the entry (or one of its repeats) start on day n? */
  function startsOn(t, n) {
    var a = dayNumber(t.date),
      x,
      y;
    if (n < a || (t.repeat && t.repeatUntil && n > dayNumber(t.repeatUntil))) return false;
    if (t.excluded && t.excluded.indexOf(toIso(n)) >= 0) return false;
    if (!t.repeat) return n === a;
    if (t.repeat === 'd') return true;
    if (t.repeat === 'wd') {
      x = dateParts(n).w;
      return x > 0 && x < 6;
    }
    if (t.repeat === 'w') return (n - a) % 7 === 0;
    if (t.repeat === '2w') return (n - a) % 14 === 0;
    x = dateParts(a);
    y = dateParts(n);
    if (t.repeat === 'y' && x.m !== y.m) return false;
    return y.t === Math.min(x.t, lastDayOfMonth(y.j, y.m));
  }
  /* All entries of a day; "occurrence" is the day on which this occurrence started */
  function entriesOn(n) {
    var r = [],
      i,
      k,
      t;
    for (i = 0; i < D.entries.length; i++) {
      t = D.entries[i];
      if (!t.repeat) {
        k = n - dayNumber(t.date);
        if (k >= 0 && k < (t.allDay ? t.days || 1 : 1)) r.push({ t: t, occurrence: t.date });
        continue;
      }
      for (k = 0; k < (t.allDay ? t.days || 1 : 1); k++)
        if (startsOn(t, n - k)) {
          r.push({ t: t, occurrence: toIso(n - k) });
          break;
        }
    }
    r.sort(function (a, b) {
      var x = a.t.allDay ? '' : a.t.from,
        y = b.t.allDay ? '' : b.t.from;
      return x < y ? -1 : x > y ? 1 : a.t.id - b.t.id;
    });
    return r;
  }

  /* ---- School holidays and public holidays ---- */
  /* SCHOOL_HOLIDAYS[state]=[[from,to,name],...] comes from school-holidays.js. D.federalState: undefined = data from version 1.5 (Rhineland-Palatinate only), '' = not chosen yet */
  var STATES = [
    ['', 'Bitte wählen'],
    ['BW', 'Baden-Württemberg'],
    ['BY', 'Bayern'],
    ['BE', 'Berlin'],
    ['BB', 'Brandenburg'],
    ['HB', 'Bremen'],
    ['HH', 'Hamburg'],
    ['HE', 'Hessen'],
    ['MV', 'Mecklenburg-Vorpommern'],
    ['NI', 'Niedersachsen'],
    ['NW', 'Nordrhein-Westfalen'],
    ['RP', 'Rheinland-Pfalz'],
    ['SL', 'Saarland'],
    ['SN', 'Sachsen'],
    ['ST', 'Sachsen-Anhalt'],
    ['SH', 'Schleswig-Holstein'],
    ['TH', 'Thüringen']
  ];
  function stateOf(d) {
    return d.federalState === undefined ? 'RP' : d.federalState;
  }
  /* Dates loaded online win within their period, the built-in list applies before and after */
  function schoolHolidays() {
    var o = D.onlineHolidays || [],
      f = SCHOOL_HOLIDAYS[stateOf(D)] || [],
      r = [],
      i;
    if (!o.length) return f;
    for (i = 0; i < f.length; i++) if (f[i][1] < o[0][0] || f[i][0] > o[o.length - 1][1]) r.push(f[i]);
    return r.concat(o).sort(function (a, b) {
      return a[0] < b[0] ? -1 : 1;
    });
  }
  function schoolHolidayOn(d) {
    var l, i;
    if (D.showSchoolHolidays === false) return null;
    l = schoolHolidays();
    for (i = 0; i < l.length; i++) if (l[i][0] <= d && d <= l[i][1]) return l[i];
    return null;
  }
  /* End of the last known school holidays; single days off do not count */
  function knownUntil(l) {
    for (var i = l.length - 1; i >= 0; i--) if (dayNumber(l[i][1]) - dayNumber(l[i][0]) > 4) return l[i][1];
    return '';
  }
  function easter(j) {
    var a = j % 19,
      b = Math.floor(j / 100),
      c = j % 100,
      d = Math.floor(b / 4),
      e = b % 4,
      f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4),
      k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451),
      x = h + l - 7 * m + 114;
    return dayNumber(j + '-' + pad(Math.floor(x / 31)) + '-' + pad((x % 31) + 1));
  }
  /* [name, states]; without states the day applies nationwide */
  var FIXED_HOLIDAYS = {
    '01-01': ['Neujahr'],
    '01-06': ['Heilige Drei Könige', 'BW BY ST'],
    '03-08': ['Frauentag', 'BE MV'],
    '05-01': ['Tag der Arbeit'],
    '08-15': ['Mariä Himmelfahrt', 'BY SL'],
    '09-20': ['Weltkindertag', 'TH'],
    '10-03': ['Tag der Deutschen Einheit'],
    '10-31': ['Reformationstag', 'BB HB HH MV NI SN ST SH TH'],
    '11-01': ['Allerheiligen', 'BW BY NW RP SL'],
    '12-25': ['1. Weihnachtstag'],
    '12-26': ['2. Weihnachtstag']
  };
  var ONE_OFF_HOLIDAYS = { '2028-06-17': ['75 Jahre Volksaufstand 1953', 'BE'] };
  var EASTER_HOLIDAYS = {
    '-2': ['Karfreitag'],
    0: ['Ostersonntag', 'BB'],
    1: ['Ostermontag'],
    39: ['Christi Himmelfahrt'],
    49: ['Pfingstsonntag', 'BB'],
    50: ['Pfingstmontag'],
    60: ['Fronleichnam', 'BW BY HE NW RP SL']
  };
  function publicHolidayOn(d) {
    var x,
      l = stateOf(D);
    function applies(x) {
      return x && (!x[1] || (l && x[1].indexOf(l) >= 0));
    }
    if (D.showPublicHolidays === false) return '';
    x = ONE_OFF_HOLIDAYS[d] || FIXED_HOLIDAYS[d.substr(5)];
    if (applies(x)) return x[0];
    x = EASTER_HOLIDAYS[dayNumber(d) - easter(+d.substr(0, 4))];
    if (applies(x)) return x[0];
    return l === 'SN' && d.substr(5) >= '11-16' && d.substr(5) <= '11-22' && dateParts(dayNumber(d)).w === 3
      ? 'Buß- und Bettag'
      : '';
  }
  var lastHolidayAttempt = 0;
  function fetchHolidays() {
    var t = now(),
      h = dayNumber(today),
      stateCode = stateOf(D);
    if (
      !stateCode ||
      D.showSchoolHolidays === false ||
      t - lastHolidayAttempt < 864e5 ||
      (D.holidaysCheckedOn && h - dayNumber(D.holidaysCheckedOn) < 30 && h >= dayNumber(D.holidaysCheckedOn))
    )
      return;
    lastHolidayAttempt = t;
    request(
      'https://openholidaysapi.org/SchoolHolidays?countryIsoCode=DE&subdivisionCode=DE-' +
        stateCode +
        '&languageIsoCode=DE&validFrom=' +
        today +
        '&validTo=' +
        toIso(h + 1000),
      function (c, j) {
        var i,
          r = [],
          n,
          ok = c === 200 && j && j.length > 2 && stateCode === stateOf(D),
          g,
          m = /^\d{4}-\d\d-\d\d$/;
        if (!ok) return;
        for (i = 0; i < j.length; i++) {
          /* Mecklenburg-Vorpommern: general schools only */
          g = JSON.stringify([j[i].groups, j[i].subdivisions]);
          if (g.indexOf('BBS') >= 0 && g.indexOf('ABS') < 0) continue;
          if (!j[i].endDate) j[i].endDate = j[i].startDate;
          n = j[i].name && j[i].name[0] && j[i].name[0].text;
          if (
            !n ||
            !m.test(j[i].startDate) ||
            !m.test(j[i].endDate) ||
            j[i].endDate < j[i].startDate ||
            dayNumber(j[i].endDate) - dayNumber(j[i].startDate) > 70
          )
            return;
          r.push([j[i].startDate, j[i].endDate, String(n).substr(0, 40)]);
        }
        r.sort(function (a, b) {
          return a[0] < b[0] ? -1 : 1;
        });
        D.onlineHolidays = r;
        D.holidaysCheckedOn = today;
        if (draft && stateOf(draft) === stateCode) {
          draft.onlineHolidays = r;
          draft.holidaysCheckedOn = today;
        }
        save();
        updateHolidayWarning();
        render();
      }
    );
  }
  function updateHolidayWarning() {
    var b = knownUntil(schoolHolidays()),
      w = D.showSchoolHolidays !== false && b && dayNumber(b) - dayNumber(today) < 60;
    el('warning').style.display = w ? 'block' : 'none';
    setHtml('warning', w ? 'Neue Ferientermine fehlen noch. Bekannt bis ' + shortDate(b) + b.substr(0, 4) + '.' : '');
  }

  /* ---- Alarms ---- */
  function clean(s) {
    return String(s).replace(/[\t\r\n]+/g, ' ');
  }
  function timestamp(n, h, m) {
    var x = dateParts(n);
    return new Date(x.j, x.m - 1, x.t, h, m, 0, 0).getTime();
  }
  /* Computes the alarms of the next five weeks and hands them to Android. Runs on every change and daily. */
  function scheduleAlarms() {
    var a = dayNumber(todayIso()),
      n,
      i,
      t,
      r = [],
      occurrence = now() - 6e4,
      h,
      m,
      day;
    function add(z, loud, text) {
      if (z > occurrence)
        r.push([z, loud ? 1 : 0, person(t.p).color, clean(t.title), clean(text + ' · ' + person(t.p).name)]);
    }
    for (i = 0; i < D.entries.length; i++) {
      t = D.entries[i];
      if (!(t.allDay ? t.allDayReminder : t.alarm || t.reminder)) continue;
      for (n = a; n < a + 38; n++) {
        if (!startsOn(t, n)) continue;
        if (t.allDay) {
          if (t.allDayReminder === 1) add(timestamp(n, 8, 0), 0, 'Heute');
          else add(timestamp(n - 1, 18, 0), 0, 'Morgen');
          continue;
        }
        h = +t.from.substr(0, 2);
        m = +t.from.substr(3);
        if (t.alarm) add(timestamp(n, h, m), 1, 'Jetzt, um ' + t.from + ' Uhr');
        if (t.reminder) {
          day = t.reminder >= 1440 ? t.reminder / 1440 : 0;
          if (day)
            add(timestamp(n - day, h, m), 0, (day === 1 ? 'Morgen' : longDate(toIso(n))) + ' um ' + t.from + ' Uhr');
          else add(timestamp(n, h, m) - t.reminder * 6e4, 0, 'Um ' + t.from + ' Uhr');
        }
      }
    }
    r.sort(function (x, y) {
      return x[0] - y[0];
    });
    r = r.slice(0, 500);
    for (i = 0; i < r.length; i++) r[i] = r[i].join('\t');
    App.setAlarms(r.join('\n'));
  }
  function name(l, w) {
    for (var i = 0; i < l.length; i++) if (l[i][0] === w) return l[i][1];
    return '';
  }
  function alarmText(t) {
    var r = '';
    if (t.allDay)
      return t.allDayReminder ? ' · Erinnerung ' + name(ALL_DAY_REMINDERS, t.allDayReminder).replace('Am', 'am') : '';
    if (t.alarm) r += ' · Alarm';
    if (t.reminder) r += ' · Erinnerung ' + name(REMINDERS, t.reminder);
    return r;
  }

  /* ---- Draw the calendar ---- */
  function button(a, t, k) {
    return '<span class="button' + (k ? ' ' + k : '') + '" data-action="' + a + '">' + t + '</span>';
  }
  function toolbar(left, right) {
    return (
      '<table id="toolbar"><tr><td style="padding-left:12px">' +
      left +
      '</td><td style="text-align:right;padding-right:12px">' +
      right +
      '</td></tr></table>'
    );
  }
  function heading(t) {
    return '<span class="heading">' + esc(t) + '</span>';
  }
  function render() {
    if (view === 'month') renderMonth();
    else if (view === 'day') renderDay();
  }
  function renderMonth() {
    var a = dayNumber(year + '-' + pad(month) + '-01'),
      n = a - ((dateParts(a).w + 6) % 7),
      end = a + lastDayOfMonth(year, month),
      weeks = Math.ceil((end - n) / 7),
      i,
      k,
      l,
      z,
      x,
      h,
      b = '',
      cellHeight,
      available,
      max,
      schoolBreak,
      publicHoliday;
    for (i = 0; i < D.people.length; i++)
      b += '<i style="background:' + D.people[i].color + '"></i>' + esc(D.people[i].name);
    available = (window.innerWidth > 700 ? window.innerHeight - 28 : window.innerWidth * 0.95) - 88;
    if (el('error').style.display === 'block') available -= 62;
    if (el('warning').style.display === 'block') available -= 62;
    cellHeight = Math.max(50, Math.min(118, Math.floor(available / weeks) - 7));
    max = Math.floor((cellHeight - 24) / 20);
    h =
      '<table id="toolbar"><tr><td style="padding-left:12px">' +
      button('prev', '‹') +
      heading(MONTH_NAMES[month - 1] + ' ' + year) +
      button('next', '›') +
      ' ' +
      (today.substr(0, 7) === year + '-' + pad(month) ? '' : button('today', 'Heute')) +
      '</td><td class="legend">' +
      b +
      '</td></tr></table><table id="monthGrid"><tr><th>Mo</th><th>Di</th><th>Mi</th><th>Do</th><th>Fr</th><th>Sa</th><th>So</th></tr>';
    for (i = 0; i < weeks * 7; i++) {
      x = dateParts(n + i);
      l = entriesOn(n + i);
      if (i % 7 === 0) h += '<tr>';
      h +=
        '<td data-action="day" data-date="' +
        toIso(n + i) +
        '" class="' +
        (i % 7 ? '' : 'e ') +
        (x.m === month ? '' : 'outside ') +
        (toIso(n + i) === today ? 'today ' : '') +
        ((schoolBreak = schoolHolidayOn(toIso(n + i))) ? 'school ' : '') +
        ((publicHoliday = publicHolidayOn(toIso(n + i))) ? 'holiday' : '') +
        '"><div class="cell" style="height:' +
        cellHeight +
        'px"><div class="n">' +
        x.t +
        '</div>' +
        (publicHoliday
          ? '<div class="holidayName red">' + publicHoliday + '</div>'
          : schoolBreak && (i % 7 === 0 || x.t === 1 || schoolBreak[0] === toIso(n + i))
            ? '<div class="holidayName">' + esc(schoolBreak[2]) + '</div>'
            : '');
      z = l.length > max ? Math.max(0, max - 1) : l.length;
      for (k = 0; k < z; k++)
        h += '<div class="event" style="background:' + person(l[k].t.p).color + '">' + esc(l[k].t.title) + '</div>';
      if (z < l.length)
        h += '<div class="more">' + (z ? '+' : '') + (l.length - z) + (z ? ' weitere' : ' Termine') + '</div>';
      h += '</div></td>';
      if (i % 7 === 6) h += '</tr>';
    }
    setHtml('calendar', h + '</table>');
  }
  function renderDay() {
    var l = entriesOn(dayNumber(selectedDate)),
      i,
      t,
      p,
      schoolBreak = schoolHolidayOn(selectedDate),
      publicHoliday = publicHolidayOn(selectedDate),
      h = toolbar(button('month', '‹ Monat') + heading(longDate(selectedDate)), button('new', '+ Termin', 'blue'));
    if (publicHoliday) h += '<div class="banner red">Feiertag: ' + publicHoliday + '</div>';
    if (schoolBreak)
      h +=
        '<div class="banner">' +
        esc(schoolBreak[2]) +
        ' vom ' +
        shortDate(schoolBreak[0]) +
        ' bis ' +
        shortDate(schoolBreak[1]) +
        '</div>';
    if (!l.length) h += '<div class="empty">Keine Termine an diesem Tag</div>';
    else h += '<table>';
    for (i = 0; i < l.length; i++) {
      t = l[i].t;
      p = person(t.p);
      h +=
        '<tr class="entry" data-action="open" data-item="' +
        t.id +
        '" data-from="' +
        l[i].occurrence +
        '"><td class="z">' +
        (t.allDay
          ? 'Ganztägig' +
            (t.days > 1
              ? '<span>' +
                shortDate(l[i].occurrence) +
                ' bis ' +
                shortDate(toIso(dayNumber(l[i].occurrence) + t.days - 1)) +
                '</span>'
              : '')
          : t.from + '<span>bis ' + t.to + '</span>') +
        '</td><td class="s"><div class="bar" style="background:' +
        p.color +
        '"></div></td><td class="t">' +
        esc(t.title) +
        '<span>' +
        esc(p.name) +
        (t.repeat
          ? ' · ' +
            repeatName(t.repeat) +
            (t.repeatUntil ? ' bis ' + shortDate(t.repeatUntil) + t.repeatUntil.substr(0, 4) : '')
          : '') +
        alarmText(t) +
        '</span></td></tr>';
    }
    setHtml('calendar', h + (l.length ? '</table><div class="empty">Zum Ändern oder Löschen antippen</div>' : ''));
  }
  function shortDate(d) {
    return +d.substr(8, 2) + '.' + +d.substr(5, 2) + '.';
  }
  function repeatName(w) {
    return name(REPEATS, w);
  }

  /* ---- Create and edit entries ---- */
  function selectBox(id, options, w) {
    var h = '<select id="' + id + '">',
      i;
    for (i = 0; i < options.length; i++)
      h +=
        '<option value="' +
        options[i][0] +
        '"' +
        (options[i][0] === w ? ' selected' : '') +
        '>' +
        options[i][1] +
        '</option>';
    return h + '</select>';
  }
  function numberOptions(n, s) {
    var r = [],
      i;
    for (i = 0; i < n; i += s) r.push([pad(i), pad(i)]);
    return r;
  }
  /* Date picker made of three lists: Android 4.1 has no native date input */
  function datePicker(id, d) {
    var i,
      t = [],
      m = [],
      j = [],
      y = +d.substr(0, 4),
      h = +today.substr(0, 4);
    for (i = 1; i < 32; i++) t.push([pad(i), i + '.']);
    for (i = 1; i < 13; i++) m.push([pad(i), MONTH_NAMES[i - 1]]);
    for (i = Math.min(y, h - 1); i <= Math.max(y, h + 6); i++) j.push([String(i), i]);
    return (
      selectBox(id + 'Day', t, d.substr(8, 2)) +
      ' ' +
      selectBox(id + 'Month', m, d.substr(5, 2)) +
      ' ' +
      selectBox(id + 'Year', j, d.substr(0, 4))
    );
  }
  function readDate(id) {
    var j = el(id + 'Year').value,
      m = el(id + 'Month').value,
      t = pad(Math.min(+el(id + 'Day').value, lastDayOfMonth(+j, +m)));
    el(id + 'Day').value = t;
    return j + '-' + m + '-' + t;
  }
  function setDate(id, d) {
    el(id + 'Year').value = d.substr(0, 4);
    el(id + 'Month').value = d.substr(5, 2);
    el(id + 'Day').value = d.substr(8, 2);
  }
  function addMonths(d, n) {
    var m = +d.substr(5, 2) - 1 + n,
      j = +d.substr(0, 4) + Math.floor(m / 12);
    m = (m % 12) + 1;
    return j + '-' + pad(m) + '-' + pad(Math.min(+d.substr(8, 2), lastDayOfMonth(j, m)));
  }
  function openForm(t, occurrence) {
    var s = t ? t.from : pad(selectedDate === today ? Math.min(23, new Date().getHours() + 1) : 9) + ':00',
      e = t ? t.to : s.substr(0, 2) === '23' ? '23:55' : pad(+s.substr(0, 2) + 1) + ':00',
      start = t ? t.date : selectedDate,
      end = toIso(dayNumber(start) + (t && t.allDay ? t.days || 1 : 1) - 1),
      h;
    if (t && t.allDay) {
      s = '09:00';
      e = '10:00';
    }
    f = {
      t: t,
      occurrence: occurrence,
      k: t ? t.p : D.people.length === 1 ? D.people[0].id : 0,
      allDay: t ? !!t.allDay : false,
      deleteStep: 0,
      alarm: !!(t && t.alarm),
      start: start,
      end: !!(t && t.repeatUntil)
    };
    view = 'form';
    h =
      toolbar(button('cancel', '‹ Abbrechen') + heading(longDate(selectedDate)), '') +
      '<div id="form"><label>Was?</label><input id="entryTitle" type="text" maxlength="100" autocomplete="off" value="' +
      (t ? esc(t.title) : '') +
      '"><label>Für wen?</label><div id="entryPeople"></div><label>Wann?</label><div>' +
      datePicker('startDate', start) +
      '<span id="untilDate"> &nbsp;bis&nbsp; ' +
      datePicker('endDate', end) +
      '</span></div><div style="padding-top:10px"><span class="button" data-action="allday" id="allDayButton">Ganztägig</span> <span id="timeRange">&nbsp; ' +
      selectBox('startHour', numberOptions(24, 1), s.substr(0, 2)) +
      ' : ' +
      selectBox('startMinute', numberOptions(60, 5), s.substr(3)) +
      ' &nbsp;bis&nbsp; ' +
      selectBox('endHour', numberOptions(24, 1), e.substr(0, 2)) +
      ' : ' +
      selectBox('endMinute', numberOptions(60, 5), e.substr(3)) +
      '</span></div><label>Wiederholen?</label>' +
      selectBox('repeatSelect', REPEATS, (t && t.repeat) || '') +
      '<span id="repeatEndRow"> &nbsp;<span class="button" data-action="repeatend" id="repeatEndButton"></span><span id="repeatEndPicker"> &nbsp;' +
      datePicker('repeatEndDate', (t && t.repeatUntil) || addMonths(start, 6)) +
      '</span></span>' +
      '<label>Alarm oder Erinnerung? (freiwillig)</label><span id="timedAlarm"><span class="button" data-action="alarm" id="alarmButton"></span> &nbsp;' +
      selectBox('reminderSelect', REMINDERS, (t && t.reminder) || 0) +
      '</span><span id="allDayAlarm">' +
      selectBox('allDayReminderSelect', ALL_DAY_REMINDERS, (t && t.allDayReminder) || 0) +
      '</span>' +
      (t && t.repeat ? '<div class="hint">Änderungen gelten für alle Wiederholungen.</div>' : '') +
      '<div id="formError"></div><div class="row">' +
      button('save', 'Speichern', 'blue') +
      ' <span id="deleteButtons"></span></div></div>';
    rendered.entryPeople =
      rendered.formError =
      rendered.deleteButtons =
      rendered.repeatEndButton =
      rendered.alarmButton =
        null;
    setHtml('calendar', h);
    renderForm();
    window.scrollTo(0, 0);
    el('startHour').onchange = function () {
      var v = +this.value;
      el('endHour').value = pad(Math.min(23, v + 1));
      el('endMinute').value = v === 23 ? '55' : el('startMinute').value;
    };
    el('repeatSelect').onchange = renderForm;
    /* New start: move the end along so that the duration stays the same */
    function startChanged() {
      var newStart = readDate('startDate'),
        duration = dayNumber(readDate('endDate')) - dayNumber(f.start);
      setDate('endDate', toIso(dayNumber(newStart) + Math.max(0, duration)));
      f.start = newStart;
    }
    el('startDateDay').onchange = el('startDateMonth').onchange = el('startDateYear').onchange = startChanged;
  }
  function renderForm() {
    var i,
      p,
      h = '';
    for (i = 0; i < D.people.length; i++) {
      p = D.people[i];
      h +=
        '<span class="person" data-action="person" data-person="' +
        p.id +
        '" style="border-color:' +
        p.color +
        (f.k === p.id ? ';background:' + p.color + ';color:#14171b' : '') +
        '">' +
        esc(p.name) +
        '</span>';
    }
    setHtml('entryPeople', h);
    el('allDayButton').className = 'button' + (f.allDay ? ' blue' : '');
    el('timeRange').style.display = f.allDay ? 'none' : 'inline';
    setHtml('alarmButton', f.alarm ? 'Alarm zum Beginn: An' : 'Alarm zum Beginn: Aus');
    el('alarmButton').className = 'button' + (f.alarm ? ' blue' : '');
    el('timedAlarm').style.display = f.allDay ? 'none' : 'inline';
    el('allDayAlarm').style.display = f.allDay ? 'inline' : 'none';
    el('untilDate').style.display = f.allDay ? 'inline' : 'none';
    el('repeatEndRow').style.display = el('repeatSelect').value ? 'inline' : 'none';
    setHtml('repeatEndButton', f.end ? 'Endet am' : 'Ohne Ende');
    el('repeatEndButton').className = 'button' + (f.end ? ' blue' : '');
    el('repeatEndPicker').style.display = f.end ? 'inline' : 'none';
    if (f.t)
      setHtml(
        'deleteButtons',
        !f.deleteStep
          ? button('delete', 'Löschen')
          : f.t.repeat
            ? button('deleteone', 'Nur diesen Termin löschen', 'red') + ' ' + button('deleteall', 'Alle löschen', 'red')
            : button('deleteall', 'Wirklich löschen?', 'red')
      );
  }
  function saveEntry() {
    var t = f.t,
      v = el('startHour').value + ':' + el('startMinute').value,
      b = el('endHour').value + ':' + el('endMinute').value,
      title = trim(el('entryTitle').value),
      w = el('repeatSelect').value,
      from = readDate('startDate'),
      days = f.allDay ? dayNumber(readDate('endDate')) - dayNumber(from) + 1 : 1,
      repeatEnd = w && f.end ? readDate('repeatEndDate') : '',
      previous = JSON.stringify(D),
      l,
      i;
    if (!title) return setHtml('formError', 'Bitte einen Titel eingeben');
    if (!f.k) return setHtml('formError', 'Bitte auswählen, für wen der Termin ist');
    if (!f.allDay && b <= v) return setHtml('formError', 'Das Ende muss nach dem Beginn liegen');
    if (days < 1) return setHtml('formError', 'Das Bis-Datum liegt vor dem Beginn');
    if (days > 366) return setHtml('formError', 'Höchstens ein Jahr am Stück');
    if (repeatEnd && repeatEnd < from) return setHtml('formError', 'Die Wiederholung endet vor dem ersten Termin');
    if (!t) {
      t = { id: D.nextId++, date: from };
      D.entries.push(t);
    }
    if (t.repeat !== w || t.date !== from) delete t.excluded;
    /* When a repeating entry becomes a single one, keep the day that was tapped */
    if (t.repeat && !w && t.date === from)
      from = f.occurrence; /* Monday to Friday: created on a weekend, it starts on Monday */
    if (w === 'wd') while (dateParts(dayNumber(from)).w % 6 === 0) from = toIso(dayNumber(from) + 1);
    t.date = from;
    t.repeatUntil = repeatEnd;
    t.alarm = !f.allDay && f.alarm;
    t.reminder = f.allDay ? 0 : +el('reminderSelect').value;
    t.allDayReminder = f.allDay ? +el('allDayReminderSelect').value : 0;
    t.title = title;
    t.p = f.k;
    t.allDay = f.allDay;
    t.from = f.allDay ? '' : v;
    t.to = f.allDay ? '' : b;
    t.days = days;
    t.repeat = w;
    if (!save()) {
      D = JSON.parse(previous);
      return;
    }
    /* If the entry is no longer on the day shown, jump to it */
    l = entriesOn(dayNumber(selectedDate));
    for (i = 0; i < l.length && l[i].t.id !== t.id; i++);
    if (i === l.length) {
      selectedDate = from;
      year = +from.substr(0, 4);
      month = +from.substr(5, 2);
    }
    goToDay();
  }
  function removeEntry(all) {
    var i,
      t = f.t,
      previous = JSON.stringify(D);
    if (all) {
      for (i = 0; i < D.entries.length; i++)
        if (D.entries[i].id === t.id) {
          D.entries.splice(i, 1);
          break;
        }
    } else {
      if (!t.excluded) t.excluded = [];
      t.excluded.push(f.occurrence);
    }
    if (!save()) {
      D = JSON.parse(previous);
    }
    goToDay();
  }
  function goToDay() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    f = null;
    view = 'day';
    render();
    window.scrollTo(0, 0);
  }

  /* ---- Settings ---- */
  function textField(id, w, p, b) {
    return (
      '<input id="' +
      id +
      '" type="text" autocomplete="off" maxlength="60" placeholder="' +
      p +
      '" value="' +
      esc(w) +
      '"' +
      (b ? ' style="width:' + b + 'px"' : '') +
      '>'
    );
  }
  function palette(w) {
    var h = '',
      i;
    for (i = 0; i < COLORS.length; i++)
      h +=
        '<div class="paletteColor' +
        (COLORS[i] === w ? ' selected' : '') +
        '" data-action="colorpick" data-item="' +
        i +
        '" style="background:' +
        COLORS[i] +
        '"></div>';
    return h;
  }
  /* First color that nobody uses yet */
  function unusedColor() {
    var i, k;
    for (i = 0; i < COLORS.length; i++) {
      for (k = 0; k < draft.people.length && draft.people[k].color !== COLORS[i]; k++);
      if (k === draft.people.length) return COLORS[i];
    }
    return COLORS[0];
  }
  function renderSettings() {
    var i,
      p,
      s,
      h =
        toolbar(
          button('settingscancel', '‹ Abbrechen') + heading('Einstellungen'),
          button('settingssave', 'Speichern', 'blue')
        ) + '<div id="form"><div id="formError"></div><h3>Personen</h3><table>';
    for (i = 0; i < draft.people.length; i++) {
      p = draft.people[i];
      h +=
        '<tr><td style="width:56px"><div class="swatch" data-action="color" data-item="' +
        i +
        '" style="background:' +
        p.color +
        '"></div></td><td>' +
        textField('personName' + i, p.name, 'Name') +
        '</td><td style="width:110px">' +
        button('personremove" data-item="' + i, 'Entfernen') +
        '</td></tr>' +
        (draft.openPalette === i
          ? '<tr><td colspan="3"><div id="palette">' + palette(p.color) + '</div></td></tr>'
          : '');
    }
    h +=
      '</table>' +
      (draft.people.length < 6 ? button('personadd', '+ Person') : '') +
      '<div class="hint">Farbkreis antippen, um eine andere Farbe auszusuchen.</div><h3>Schalter</h3><table>';
    for (i = 0; i < draft.switches.length; i++) {
      s = draft.switches[i];
      h +=
        '<tr><td style="width:56px"><div class="iconButton" data-action="icon" data-item="' +
        i +
        '">' +
        icon(s.icon, true) +
        '</div></td><td>' +
        textField('switchName' + i, s.name, 'Name') +
        '</td><td style="width:180px">' +
        textField('switchIp' + i, s.ip, '192.168.178.50') +
        '</td><td style="width:110px">' +
        button('switchremove" data-item="' + i, 'Entfernen') +
        '</td></tr>' +
        (s.box
          ? '<tr><td></td><td colspan="3">' +
            button('pair" data-item="' + i, 'Mi Box koppeln') +
            ' <span class="hint" id="pairStatus' +
            i +
            '"></span></td></tr>'
          : '');
    }
    h +=
      '</table>' +
      button('switchadd', '+ Shelly-Steckdose') +
      ' ' +
      button('boxadd', '+ Mi Box') +
      '<div class="hint">Die IP-Adresse steht in der FRITZ!Box. Symbol zum Wechseln antippen.</div><h3>Wetter</h3><table><tr><td>' +
      textField('place', draft.place.name, 'Ort') +
      '</td><td style="width:100px">' +
      button('placesearch', 'Suchen') +
      '</td></tr></table><div id="places"></div>' +
      '<h3>Ferien und Feiertage</h3>' +
      selectBox('stateSelect', STATES, stateOf(draft)) +
      ' <span class="button' +
      (draft.showSchoolHolidays === false ? '' : ' blue') +
      '" data-action="schooltoggle">Schulferien: ' +
      (draft.showSchoolHolidays === false ? 'Aus' : 'An') +
      '</span> <span class="button' +
      (draft.showPublicHolidays === false ? '' : ' blue') +
      '" data-action="publictoggle">Feiertage: ' +
      (draft.showPublicHolidays === false ? 'Aus' : 'An') +
      '</span><div class="hint" id="holidayHint"></div><h3>Bildschirm</h3><span class="button' +
      (draft.keepAwake ? ' blue' : '') +
      '" data-action="keepawake">Immer an: ' +
      (draft.keepAwake ? 'Ja' : 'Nein') +
      '</span><h3>Alarm</h3>' +
      button('test', 'Alarm testen') +
      '<div class="hint">Die Lautstärke stellst du mit den Tasten am Tablet ein, während diese App offen ist.</div><h3>Sicherung</h3><div class="hint">Jede Änderung wird automatisch gesichert, die letzten 14 Stände bleiben erhalten:<br>' +
      esc(App.backupFolder()) +
      '</div><div id="backups">' +
      button('backups', 'Sicherung zurückholen') +
      '</div><div class="hint" style="padding-top:20px">Version 1.8 · Wetterdaten: Open-Meteo.com (CC BY 4.0) · Ferien: OpenHolidays (ODbL)</div></div>';
    rendered.calendar = rendered.formError = rendered.places = rendered.backups = rendered.holidayHint = null;
    setHtml('calendar', h);
    renderHolidayHint();
    el('stateSelect').onchange = function () {
      readSettingsForm();
      renderHolidayHint();
    };
  }
  function renderHolidayHint() {
    var l = stateOf(draft),
      b = l ? knownUntil(l === stateOf(D) ? schoolHolidays() : SCHOOL_HOLIDAYS[l]) : '';
    setHtml(
      'holidayHint',
      !l
        ? 'Ohne Bundesland zeigt der Kalender nur die bundesweiten Feiertage.'
        : 'Ferientermine bekannt bis ' +
            shortDate(b) +
            b.substr(0, 4) +
            '. ' +
            (l !== stateOf(D)
              ? 'Wird nach dem Speichern online geprüft'
              : draft.holidaysCheckedOn
                ? 'Zuletzt online geprüft am ' +
                  shortDate(draft.holidaysCheckedOn) +
                  draft.holidaysCheckedOn.substr(0, 4)
                : 'Noch nicht online geprüft') +
            '. Bewegliche Ferientage legt eure Schule fest.'
    );
  }
  function readSettingsForm() {
    var i,
      l = el('stateSelect').value;
    if (l !== stateOf(draft)) draft.federalState = l;
    for (i = 0; i < draft.people.length; i++) draft.people[i].name = trim(el('personName' + i).value);
    for (i = 0; i < draft.switches.length; i++) {
      draft.switches[i].name = trim(el('switchName' + i).value);
      draft.switches[i].ip = trim(el('switchIp' + i).value);
    }
  }
  function isIpAddress(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s),
      i;
    if (!m) return false;
    for (i = 1; i < 5; i++) if (+m[i] > 255) return false;
    return true;
  }
  function showHint(t) {
    setHtml('formError', t);
    window.scrollTo(0, 0);
  }
  function saveSettings() {
    var i,
      previous = D;
    readSettingsForm();
    for (i = 0; i < draft.people.length; i++)
      if (!draft.people[i].name) return showHint('Bitte jeder Person einen Namen geben');
    for (i = 0; i < draft.switches.length; i++) {
      if (!draft.switches[i].name) return showHint('Bitte jedem Schalter einen Namen geben');
      if (!isIpAddress(draft.switches[i].ip))
        return showHint('Ungültige IP-Adresse bei „' + esc(draft.switches[i].name) + '“');
    }
    if (trim(el('place').value) !== draft.place.name)
      return showHint('Bitte beim Wetter auf „Suchen“ tippen und den Ort auswählen');
    delete draft.pairing;
    delete draft.openPalette;
    if (stateOf(draft) !== stateOf(D)) {
      delete draft.onlineHolidays;
      delete draft.holidaysCheckedOn;
      lastHolidayAttempt = 0;
    }
    D = draft;
    if (!save()) {
      D = previous;
      return;
    }
    applyData();
  }
  function applyData() {
    draft = null;
    deviceStates = {};
    weather = null;
    weatherTime = 0;
    App.keepAwake(!!D.keepAwake);
    showError('');
    updateHolidayWarning();
    fetchHolidays();
    goToDay();
    view = 'month';
    render();
    renderSwitches();
    renderWeather();
    pollDevices();
    fetchWeather();
  }

  /* ---- Network ---- */
  var pending = {},
    pendingCount = 0,
    requestCount = 0;
  function request(url, done) {
    var n = ++requestCount;
    pending[n] = done;
    pendingCount++;
    App.request(n, url);
  }
  function box(ip, b, done) {
    var n = ++requestCount;
    pending[n] = done;
    pendingCount++;
    App.box(n, ip, b);
  }
  setInterval(function () {
    var s, a, b, n, cb, j;
    while (pendingCount > 0 && (s = App.nextResponse())) {
      s = String(s);
      a = s.indexOf('\n');
      b = s.indexOf('\n', a + 1);
      n = s.substring(0, a);
      cb = pending[n];
      if (!cb) continue;
      delete pending[n];
      pendingCount--;
      j = null;
      try {
        j = JSON.parse(s.substring(b + 1));
      } catch (e) {}
      cb(+s.substring(a + 1, b), j);
    }
  }, 120);

  /* ---- Switches ---- */
  /* deviceStates[ip]: on, watts, online, legacy (Gen 1), sequence (discards outdated responses), busy */
  function deviceState(ip) {
    if (!deviceStates[ip]) deviceStates[ip] = { online: null, on: false, sequence: 0, failures: 0 };
    return deviceStates[ip];
  }
  function pollDevice(s) {
    var ip = s.ip,
      z = deviceState(ip),
      seenSequence;
    if (z.busy) return;
    z.busy = true;
    z.lastPoll = now();
    seenSequence = z.sequence;
    function handleState(c, j) {
      z.busy = false;
      if (deviceStates[ip] !== z || seenSequence !== z.sequence) return;
      var on = j && (s.box ? j.on : z.legacy ? j.ison : j.output);
      if (c === 200 && typeof on === 'boolean') {
        z.online = true;
        z.failures = 0;
        z.on = on;
        z.watts = typeof j.apower === 'number' ? j.apower : null;
      } else if (c === 404 && !z.legacy && !s.box) {
        z.legacy = true;
        pollDevice(s);
        return;
      } else {
        z.failures++;
        z.reason = c === 401 ? (s.box ? 'nicht gekoppelt' : 'Passwort aktiv') : 'nicht erreichbar';
        if (z.failures > 1 || z.online === null) z.online = false;
      }
      renderSwitches();
    }
    if (s.box) box(ip, 'state', handleState);
    else request('http://' + ip + (z.legacy ? '/relay/0' : '/rpc/Switch.GetStatus?id=0'), handleState);
  }
  function pollDevices() {
    for (var i = 0; i < D.switches.length; i++)
      if (!D.switches[i].box || now() - (deviceState(D.switches[i].ip).lastPoll || 0) > 14500)
        pollDevice(D.switches[i]);
  }
  function toggle(s) {
    var ip = s.ip,
      z = deviceState(ip),
      on = !z.on;
    if (!z.online || z.waiting) return;
    z.sequence++;
    z.waiting = true;
    z.on = on;
    renderSwitches();
    function done(c) {
      z.waiting = false;
      z.sequence++;
      z.busy = false;
      if (c !== 200) {
        z.on = !on;
        showError('Schalten hat nicht geklappt');
        setTimeout(function () {
          showError('');
          render();
        }, 6000);
      }
      renderSwitches();
      if (s.box && c === 200) {
        z.lastPoll = now() - 9000;
      } else pollDevice(s);
    }
    if (s.box) box(ip, on ? 'on' : 'off', done);
    else
      request(
        'http://' + ip + (z.legacy ? '/relay/0?turn=' + (on ? 'on' : 'off') : '/rpc/Switch.Set?id=0&on=' + on),
        done
      );
  }
  function renderSwitches() {
    var h = '',
      i,
      s,
      z;
    for (i = 0; i < D.switches.length; i++) {
      s = D.switches[i];
      z = deviceState(s.ip);
      h +=
        '<div class="tile' +
        (i % 2 ? ' r' : '') +
        '"><div class="switch' +
        (z.online && z.on ? ' on' : '') +
        (z.online ? '' : ' offline') +
        (z.waiting ? ' waiting' : '') +
        '" data-index="' +
        i +
        '"><div class="round">' +
        icon(s.icon, z.online && z.on) +
        '</div>' +
        (z.online
          ? '<div class="pill"><i></i></div>' +
            (z.on && z.watts !== null && z.watts !== undefined
              ? '<div class="watts">' + Math.round(z.watts) + ' W</div>'
              : '')
          : '<div class="status">' + (z.online === null ? '…' : z.reason) + '</div>') +
        '<div class="name">' +
        esc(s.name) +
        '</div></div></div>';
    }
    setHtml(
      'switches',
      h || '<div class="card" id="notice">Noch keine Schalter. Unter „Einstellungen“ kannst du sie hinzufügen.</div>'
    );
  }

  /* ---- Weather ---- */
  function weatherText(c, day) {
    if (c === 0) return day ? ['Sonnig', 'sun'] : ['Klar', 'moon'];
    if (c === 1) return day ? ['Meist sonnig', 'partlyCloudy'] : ['Meist klar', 'moon'];
    if (c === 2) return ['Leicht bewölkt', day ? 'partlyCloudy' : 'cloud'];
    if (c === 3) return ['Bewölkt', 'cloud'];
    if (c === 45 || c === 48) return ['Nebel', 'fog'];
    if (c >= 51 && c <= 57) return ['Nieselregen', 'rain'];
    if (c >= 61 && c <= 67) return ['Regen', 'rain'];
    if (c >= 71 && c <= 77) return ['Schnee', 'snow'];
    if (c >= 80 && c <= 82) return ['Schauer', 'rain'];
    if (c === 85 || c === 86) return ['Schneeschauer', 'snow'];
    if (c >= 95) return ['Gewitter', 'lightning'];
    return ['', 'cloud'];
  }
  function degrees(x) {
    return typeof x === 'number' ? Math.round(x) + '°' : '';
  }
  var weatherSequence = 0;
  function fetchWeather() {
    var n = ++weatherSequence;
    if (D.place.lat === null) return;
    request(
      'http://api.open-meteo.com/v1/forecast?latitude=' +
        D.place.lat +
        '&longitude=' +
        D.place.lon +
        '&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4',
      function (c, j) {
        if (n !== weatherSequence) return;
        if (c === 200 && j && j.current && j.daily) {
          weather = j;
          weatherTime = now();
        } else if (now() - weatherTime > 108e5) weather = null;
        renderWeather();
        setTimeout(
          function () {
            if (n === weatherSequence) fetchWeather();
          },
          c === 200 ? 9e5 : 6e4
        );
      }
    );
  }
  function renderWeather() {
    var h, t, i, d;
    if (!weather) {
      setHtml(
        'weather',
        '<div id="notice">' +
          (D.place.lat === null
            ? 'Willkommen! Unter „Einstellungen“ wählst du Ort, Bundesland und Personen.'
            : 'Wetter für ' + esc(D.place.name) + ' wird geladen…') +
          '</div>'
      );
      el('weather').style.display = 'block';
      return;
    }
    t = weatherText(weather.current.weather_code, weather.current.is_day);
    d = weather.daily;
    h =
      '<table id="weatherNow"><tr><td style="width:82px">' +
      weatherIcon(t[1], 58) +
      '</td><td class="x">' +
      t[0] +
      '<div style="font-size:15px;color:#98a1ac">' +
      esc(D.place.name) +
      '</div></td><td class="g">' +
      degrees(weather.current.temperature_2m) +
      '</td></tr></table><table id="weatherDays"><tr>';
    for (i = 0; i < d.time.length && i < 4; i++)
      h +=
        '<td>' +
        (d.time[i] === today ? 'Heute' : DAY_NAMES[dateParts(dayNumber(d.time[i])).w].substr(0, 2)) +
        weatherIcon(weatherText(d.weather_code[i], 1)[1], 30) +
        '<b>' +
        degrees(d.temperature_2m_max[i]) +
        '</b> ' +
        degrees(d.temperature_2m_min[i]) +
        '</td>';
    setHtml('weather', h + '</tr></table>');
    el('weather').style.display = 'block';
  }
  var places = [];
  function searchPlace() {
    var t = trim(el('place').value);
    if (!t) return;
    setHtml('places', '<div class="hint">Suche…</div>');
    request(
      'http://geocoding-api.open-meteo.com/v1/search?count=5&language=de&format=json&name=' + encodeURIComponent(t),
      function (c, j) {
        var i,
          h = '';
        if (!draft || !el('places')) return;
        places = (c === 200 && j && j.results) || [];
        for (i = 0; i < places.length; i++)
          h +=
            '<div style="padding-top:8px">' +
            button(
              'placepick" data-item="' + i,
              esc(places[i].name + (places[i].admin1 ? ', ' + places[i].admin1 : ''))
            ) +
            '</div>';
        setHtml(
          'places',
          h || '<div class="hint">' + (c === 200 ? 'Nichts gefunden' : 'Keine Internetverbindung') + '</div>'
        );
      }
    );
  }

  /* ---- Interaction ---- */
  function findByAttribute(n, a) {
    while (n && n !== document) {
      if (n.getAttribute && n.getAttribute(a) !== null) return n;
      n = n.parentNode;
    }
    return null;
  }
  el('switches').onclick = function (e) {
    var n = findByAttribute(e.target, 'data-index');
    if (n) toggle(D.switches[+n.getAttribute('data-index')]);
  };
  function flipMonth(d) {
    month += d;
    if (month < 1) {
      month = 12;
      year--;
    }
    if (month > 12) {
      month = 1;
      year++;
    }
    render();
  }
  function goToToday() {
    year = +today.substr(0, 4);
    month = +today.substr(5, 2);
  }
  el('settingsButton').onclick = function () {
    if (draft) return;
    f = null;
    draft = JSON.parse(JSON.stringify(D));
    view = 'settings';
    renderSettings();
    window.scrollTo(0, 0);
  };
  el('calendar').onclick = function (e) {
    var n = findByAttribute(e.target, 'data-action'),
      a,
      i,
      k,
      x,
      s;
    if (!n) return;
    a = n.getAttribute('data-action');
    i = +n.getAttribute('data-item');
    if (a === 'day') {
      selectedDate = n.getAttribute('data-date');
      view = 'day';
      render();
      window.scrollTo(0, 0);
    } else if (a === 'month') {
      view = 'month';
      render();
    } else if (a === 'prev') flipMonth(-1);
    else if (a === 'next') flipMonth(1);
    else if (a === 'today') {
      goToToday();
      render();
    } else if (a === 'new') openForm(null, '');
    else if (a === 'open') {
      for (k = 0; k < D.entries.length; k++)
        if (D.entries[k].id === i) {
          openForm(D.entries[k], n.getAttribute('data-from'));
          break;
        }
    } else if (a === 'cancel') goToDay();
    else if (a === 'person') {
      f.k = +n.getAttribute('data-person');
      renderForm();
    } else if (a === 'allday') {
      f.allDay = !f.allDay;
      renderForm();
    } else if (a === 'alarm') {
      f.alarm = !f.alarm;
      renderForm();
    } else if (a === 'repeatend') {
      f.end = !f.end;
      renderForm();
    } else if (a === 'save') saveEntry();
    else if (a === 'delete') {
      f.deleteStep = 1;
      renderForm();
    } else if (a === 'deleteone') removeEntry(false);
    else if (a === 'deleteall') removeEntry(true);
    else if (a === 'settingscancel') {
      draft = null;
      view = 'month';
      render();
    } else if (a === 'settingssave') saveSettings();
    else if (a === 'placesearch') searchPlace();
    else if (a === 'test') App.testAlarm();
    else if (a === 'pair') {
      k = trim(el('switchIp' + i).value);
      x = 'pairStatus' + i;
      if (!isIpAddress(k)) {
        el(x).innerHTML = 'Bitte zuerst die IP-Adresse eintragen';
        return;
      }
      if (draft.pairing) return;
      draft.pairing = 1;
      s = draft;
      el(x).innerHTML = 'Bitte jetzt am Fernseher bestätigen: „Immer zulassen“ und OK';
      box(k, 'pair', function (c) {
        delete s.pairing;
        if (draft !== s || !el(x)) return;
        el(x).innerHTML =
          c === 200
            ? 'Gekoppelt. Bitte oben speichern.'
            : c === 401
              ? 'Am Fernseher nicht bestätigt'
              : 'Nicht erreichbar oder nicht bestätigt. Ist USB-Debugging an?';
      });
    } else if (a === 'placepick') {
      x = places[i];
      draft.place = { name: x.name, lat: x.latitude, lon: x.longitude };
      el('place').value = x.name;
      setHtml('places', '<div class="hint">Ausgewählt: ' + esc(x.name + (x.admin1 ? ', ' + x.admin1 : '')) + '</div>');
    } else if (a === 'backups') {
      s = String(App.listBackups());
      x = s ? s.split(',').reverse() : [];
      s = '';
      for (k = 0; k < x.length; k++)
        s +=
          '<div style="padding-top:8px">' +
          button(
            'backuprestore" data-backup="' + x[k],
            'Stand vom ' + x[k].slice(-7, -5) + '.' + x[k].slice(-10, -8) + '.' + x[k].slice(-15, -11)
          ) +
          '</div>';
      setHtml(
        'backups',
        s
          ? '<div class="hint">Ersetzt alle aktuellen Termine und Einstellungen.</div>' + s
          : '<div class="hint">Noch keine Sicherung vorhanden</div>'
      );
    } else if (a === 'backuprestore') {
      if (n.getAttribute('data-confirmed') !== '1') {
        n.setAttribute('data-confirmed', '1');
        n.className = 'button red';
        n.innerHTML = 'Wirklich ersetzen?';
        return;
      }
      x = parseData(App.readBackup(n.getAttribute('data-backup')));
      if (!x) return showHint('Diese Sicherung ist beschädigt');
      s = D;
      D = x;
      if (!save()) {
        D = s;
        return;
      }
      applyData();
    } else if (draft) {
      readSettingsForm();
      if (a === 'color') draft.openPalette = draft.openPalette === i ? -1 : i;
      else if (a === 'colorpick') {
        draft.people[draft.openPalette].color = COLORS[i];
        draft.openPalette = -1;
      } else if (a === 'icon') {
        x = draft.switches[i];
        x.icon = ICONS[(ICONS.indexOf(x.icon) + 1) % 3];
      } else if (a === 'personadd') {
        x = draft.nextId++;
        draft.people.push({ id: x + 1000, name: '', color: unusedColor() });
        draft.openPalette = -1;
      } else if (a === 'personremove') {
        if (draft.people.length < 2) return showHint('Mindestens eine Person wird gebraucht');
        for (k = 0; k < draft.entries.length; k++)
          if (draft.entries[k].p === draft.people[i].id)
            return showHint(
              'Für „' + esc(draft.people[i].name) + '“ gibt es noch Termine. Bitte zuerst löschen oder umtragen.'
            );
        draft.people.splice(i, 1);
        draft.openPalette = -1;
      } else if (a === 'switchadd') draft.switches.push({ name: '', ip: '', icon: 'plug' });
      else if (a === 'boxadd') draft.switches.push({ name: 'Mi Box', ip: '', icon: 'tv', box: true });
      else if (a === 'switchremove') draft.switches.splice(i, 1);
      else if (a === 'schooltoggle') draft.showSchoolHolidays = draft.showSchoolHolidays === false;
      else if (a === 'publictoggle') draft.showPublicHolidays = draft.showPublicHolidays === false;
      else if (a === 'keepawake') draft.keepAwake = !draft.keepAwake;
      renderSettings();
    }
  };
  window.goBack = function () {
    if (view === 'form') goToDay();
    else if (view === 'month') App.exit();
    else {
      draft = null;
      view = 'month';
      render();
    }
  };
  function noteTouch() {
    lastTouch = now();
  }
  document.addEventListener('click', noteTouch, true);
  document.addEventListener('keyup', noteTouch, true);
  function tick() {
    var x = new Date(),
      h = todayIso();
    setHtml('clock', pad(x.getHours()) + ':' + pad(x.getMinutes()));
    setHtml('date', esc(longDate(h)));
    if (h !== today) {
      today = h;
      if (view === 'month') goToToday();
      render();
      renderWeather();
      scheduleAlarms();
      updateHolidayWarning();
    }
    /* After three idle minutes go back to the current month (but not while someone is typing) */
    if (
      now() - lastTouch > 18e4 &&
      view !== 'form' &&
      view !== 'settings' &&
      (view !== 'month' || today.substr(0, 7) !== year + '-' + pad(month))
    ) {
      view = 'month';
      goToToday();
      render();
    }
  }
  window.onresize = render;

  /* ---- Start ---- */
  var raw = String(App.load() || '');
  D = parseData(raw);
  if (!D) {
    D = defaults();
    if (raw)
      showError('Die gespeicherten Daten sind beschädigt. Unter „Einstellungen“ kannst du eine Sicherung zurückholen.');
    else if (App.listBackups())
      showError('Sicherung gefunden. Hol sie zuerst zurück: Einstellungen → Sicherung zurückholen.');
  }
  App.keepAwake(!!D.keepAwake);
  today = todayIso();
  goToToday();
  updateHolidayWarning();
  render();
  tick();
  renderSwitches();
  renderWeather();
  fetchWeather();
  pollDevices();
  scheduleAlarms();
  fetchHolidays();
  setInterval(fetchHolidays, 36e5);
  setInterval(tick, 1000);
  setInterval(pollDevices, 5000);
})();
