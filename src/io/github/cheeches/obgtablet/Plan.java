package io.github.cheeches.obgtablet;

import java.util.ArrayList;
import java.util.List;

/** Alarmliste als Text, eine Zeile je Alarm: Zeitpunkt, laut (1/0), Farbe, Titel, Text (Tab-getrennt). */
final class Plan {
    /** Verpasste Alarme (Tablet war aus) werden noch so lange nachgeholt. */
    static final long NACHHOLEN = 2 * 3600 * 1000L;

    final long zeit;
    final boolean laut;
    final String farbe, titel, text;

    Plan(long zeit, boolean laut, String farbe, String titel, String text) {
        this.zeit = zeit;
        this.laut = laut;
        this.farbe = farbe;
        this.titel = titel;
        this.text = text;
    }

    static List<Plan> lies(String s) {
        List<Plan> r = new ArrayList<Plan>();
        for (String z : s.split("\n")) {
            String[] t = z.split("\t", -1);
            if (t.length == 5) {
                try {
                    r.add(new Plan(Long.parseLong(t[0]), t[1].equals("1"), t[2], t[3], t[4]));
                } catch (NumberFormatException e) {
                    // beschaedigte Zeile auslassen
                }
            }
        }
        return r;
    }

    static String schreib(List<Plan> l) {
        StringBuilder s = new StringBuilder();
        for (Plan p : l) {
            s.append(p.zeit).append('\t').append(p.laut ? 1 : 0).append('\t').append(p.farbe).append('\t')
                    .append(p.titel).append('\t').append(p.text).append('\n');
        }
        return s.toString();
    }

    /** Naechster Zeitpunkt nach "letzter" oder Long.MAX_VALUE. */
    static long naechster(List<Plan> l, long letzter) {
        long r = Long.MAX_VALUE;
        for (Plan p : l) {
            if (p.zeit > letzter && p.zeit < r) {
                r = p.zeit;
            }
        }
        return r;
    }

    static List<Plan> faellig(List<Plan> l, long letzter, long jetzt) {
        List<Plan> r = new ArrayList<Plan>();
        for (Plan p : l) {
            if (p.zeit > letzter && p.zeit <= jetzt && p.zeit > jetzt - NACHHOLEN) {
                r.add(p);
            }
        }
        return r;
    }

    /** Merker "bis hier schon geklingelt"; liegt er in der Zukunft, war die Uhr verstellt. */
    static long bereinigt(long letzter, long jetzt) {
        return letzter > jetzt ? jetzt : letzter;
    }

    static List<Plan> verschoben(List<Plan> l, long neu) {
        List<Plan> r = new ArrayList<Plan>();
        for (Plan p : l) {
            r.add(new Plan(neu, p.laut, p.farbe, p.titel, p.text));
        }
        return r;
    }
}
