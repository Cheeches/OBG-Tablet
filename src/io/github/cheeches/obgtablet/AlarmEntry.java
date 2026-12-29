package io.github.cheeches.obgtablet;

import java.util.ArrayList;
import java.util.List;

/** Alarm list as text, one line per alarm: time, loud (1/0), color, title, text (tab-separated). */
final class AlarmEntry {
    /** Missed alarms (tablet was off) are still delivered for this long. */
    static final long CATCH_UP = 2 * 3600 * 1000L;

    final long time;
    final boolean loud;
    final String color, title, text;

    AlarmEntry(long time, boolean loud, String color, String title, String text) {
        this.time = time;
        this.loud = loud;
        this.color = color;
        this.title = title;
        this.text = text;
    }

    static List<AlarmEntry> parse(String s) {
        List<AlarmEntry> r = new ArrayList<AlarmEntry>();
        for (String z : s.split("\n")) {
            String[] t = z.split("\t", -1);
            if (t.length == 5) {
                try {
                    r.add(new AlarmEntry(Long.parseLong(t[0]), t[1].equals("1"), t[2], t[3], t[4]));
                } catch (NumberFormatException e) {
                    // skip a damaged line
                }
            }
        }
        return r;
    }

    static String format(List<AlarmEntry> l) {
        StringBuilder s = new StringBuilder();
        for (AlarmEntry p : l) {
            s.append(p.time).append('\t').append(p.loud ? 1 : 0).append('\t').append(p.color).append('\t')
                    .append(p.title).append('\t').append(p.text).append('\n');
        }
        return s.toString();
    }

    /** Next time after "last", or Long.MAX_VALUE. */
    static long next(List<AlarmEntry> l, long last) {
        long r = Long.MAX_VALUE;
        for (AlarmEntry p : l) {
            if (p.time > last && p.time < r) {
                r = p.time;
            }
        }
        return r;
    }

    static List<AlarmEntry> due(List<AlarmEntry> l, long last, long now) {
        List<AlarmEntry> r = new ArrayList<AlarmEntry>();
        for (AlarmEntry p : l) {
            if (p.time > last && p.time <= now && p.time > now - CATCH_UP) {
                r.add(p);
            }
        }
        return r;
    }

    /** Marker "rung up to here"; if it lies in the future, the clock was wrong. */
    static long sanitize(long last, long now) {
        return last > now ? now : last;
    }

    static List<AlarmEntry> moved(List<AlarmEntry> l, long newTime) {
        List<AlarmEntry> r = new ArrayList<AlarmEntry>();
        for (AlarmEntry p : l) {
            r.add(new AlarmEntry(newTime, p.loud, p.color, p.title, p.text));
        }
        return r;
    }
}
