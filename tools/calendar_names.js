#!/usr/bin/env node
/* Creates data/calendar-names.json (month and day names, date formats, units) from the Unicode CLDR data in Node.js. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const TAGS = { en: 'en-GB', pt: 'pt-PT', sr: 'sr-Cyrl', bs: 'bs-Latn' };
/* Languages whose long unit names fit the sentence "{0} before" without changing their case */
const LONG_UNITS = 'de en nl sv da nb fr it es pt ca tr et hu'.split(' ');
/* Everyday words where CLDR only has abbreviations or the technical term for 24 hours: 1 hour, 2 hours, 1 day, 2 days */
const HOURS_AND_DAYS = {
  be: ['1 гадзіну', '2 гадзіны', '1 дзень', '2 дні'],
  bg: ['1 час', '2 часа', '1 ден', '2 дни'],
  et: ['1 tund', '2 tundi', '1 päev', '2 päeva'],
  lb: ['1 Stonn', '2 Stonnen', '1 Dag', '2 Deeg'],
  nb: ['1 time', '2 timer', '1 dag', '2 dager'],
  ru: ['1 час', '2 часа', '1 день', '2 дня'],
  sv: ['1 timme', '2 timmar', '1 dag', '2 dagar'],
  uk: ['1 годину', '2 години', '1 день', '2 дні']
};
const out = {};
const utc = (y, m, d) => new Date(Date.UTC(y, m, d));

for (const file of fs.readdirSync(path.join(root, 'locales')).sort()) {
  const code = file.replace('.json', '');
  const tag = TAGS[code] || code;
  const format = (options) => new Intl.DateTimeFormat(tag, { timeZone: 'UTC', numberingSystem: 'latn', ...options });
  if (format({}).resolvedOptions().locale.split('-')[0] !== code) throw new Error('No calendar data for ' + code);
  const part = (f, date, type) => f.formatToParts(date).find((p) => p.type === type).value;
  /* A leading zero in the sample date turns {D} into {DD} */
  const pattern = (options, names) =>
    format(options)
      .formatToParts(utc(2026, 2, 5))
      .map((p) => (names[p.type] ? '{' + names[p.type].repeat(/^0/.test(p.value) ? 2 : 1) + '}' : p.value))
      .join('');
  const long = { weekday: 'long', day: 'numeric', month: 'long' };
  const sunday = (i) => utc(2026, 10, 1 + i);
  const months = [...Array(12).keys()];
  const days = [...Array(7).keys()];
  const relative = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' });
  const unit = (n, u) =>
    new Intl.NumberFormat(tag, {
      style: 'unit',
      unit: u,
      unitDisplay: LONG_UNITS.includes(code) ? 'long' : 'short'
    }).format(n);
  const autonym = new Intl.DisplayNames(tag, { type: 'language' }).of(code);
  out[code] = {
    name: autonym[0].toLocaleUpperCase(tag) + autonym.slice(1),
    days: days.map((i) => part(format(long), sunday(i), 'weekday')),
    shortDays: days.map((i) => format({ weekday: 'short' }).format(sunday(i)).replace(/\.$/, '')),
    months: months.map((i) => part(format({ month: 'long', year: 'numeric' }), utc(2026, i, 1), 'month')),
    monthsInDate: months.map((i) => part(format(long), utc(2026, i, 1), 'month')),
    longDate: pattern(long, { weekday: 'W', day: 'D', month: 'M' }),
    monthYear: pattern({ month: 'long', year: 'numeric' }, { month: 'M', year: 'Y' }),
    dayMonth: pattern({ day: 'numeric', month: 'numeric' }, { day: 'D', month: 'm' }),
    fullDate: pattern({ day: 'numeric', month: 'numeric', year: 'numeric' }, { day: 'D', month: 'm', year: 'Y' }),
    today: relative.format(0, 'day'),
    tomorrow: relative.format(1, 'day'),
    month: new Intl.DisplayNames(tag, { type: 'dateTimeField' }).of('month'),
    units: [
      [5, 'minute'],
      [10, 'minute'],
      [15, 'minute'],
      [30, 'minute'],
      [1, 'hour'],
      [2, 'hour'],
      [1, 'day'],
      [2, 'day']
    ].map((u) => unit(...u))
  };
  /* CLDR lists the American order for Maltese, day first is what people use */
  if (code === 'mt') Object.assign(out[code], { dayMonth: '{D}/{m}', fullDate: '{D}/{m}/{Y}' });
  if (code === 'lt') out[code].dayMonth = '{mm}-{DD}';
  if (code === 'nb') out[code].name = 'Norsk';
  if (code === 'pt') out[code].shortDays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  if (HOURS_AND_DAYS[code]) out[code].units.splice(4, 4, ...HOURS_AND_DAYS[code]);
  /* The patterns must reproduce the original for every day of a year */
  for (let i = 0; i < 365; i++) {
    const d = utc(2026, 0, 1 + i);
    const mine = out[code].longDate
      .replace('{W}', out[code].days[d.getUTCDay()])
      .replace('{D}', d.getUTCDate())
      .replace('{M}', out[code].monthsInDate[d.getUTCMonth()]);
    if (mine !== format(long).format(d)) throw new Error(code + ': ' + mine + ' != ' + format(long).format(d));
  }
}
fs.writeFileSync(path.join(root, 'data', 'calendar-names.json'), JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length + ' languages');
