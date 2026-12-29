package io.github.cheeches.obgtablet;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.PowerManager;
import java.io.File;
import java.util.List;

/** Stellt den jeweils naechsten Alarm beim System und klingelt; auch nach Neustart, Update oder Uhrumstellung. */
public class Weckdienst extends BroadcastReceiver {
    static final String LISTE = "alarme.txt", SPAETER = "spaeter.txt";

    @Override
    public void onReceive(Context c, Intent i) {
        long jetzt = System.currentTimeMillis();
        List<Plan> faellig = Plan.faellig(alle(c), letzter(c, jetzt), jetzt);
        merker(c).edit().putLong("letzter", jetzt).commit();
        plane(c);
        if (!faellig.isEmpty()) {
            zeige(c, faellig);
        }
    }

    static List<Plan> alle(Context c) {
        List<Plan> l = Plan.lies(Haupt.lies(new File(c.getFilesDir(), LISTE)));
        l.addAll(Plan.lies(Haupt.lies(new File(c.getFilesDir(), SPAETER))));
        return l;
    }

    private static SharedPreferences merker(Context c) {
        return c.getSharedPreferences("wecker", Context.MODE_PRIVATE);
    }

    private static long letzter(Context c, long jetzt) {
        return Plan.bereinigt(merker(c).getLong("letzter", 0), jetzt);
    }

    static void plane(Context c) {
        long z = Plan.naechster(alle(c), letzter(c, System.currentTimeMillis()));
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Weckdienst.class),
                PendingIntent.FLAG_UPDATE_CURRENT);
        if (z == Long.MAX_VALUE) {
            a.cancel(p);
        } else if (Build.VERSION.SDK_INT >= 23) {
            a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, z, p);
        } else if (Build.VERSION.SDK_INT >= 19) {
            a.setExact(AlarmManager.RTC_WAKEUP, z, p);
        } else {
            a.set(AlarmManager.RTC_WAKEUP, z, p);
        }
    }

    static void zeige(Context c, List<Plan> l) {
        // Das System haelt das Geraet nur waehrend onReceive wach, die Anzeige braucht etwas laenger
        ((PowerManager) c.getSystemService(Context.POWER_SERVICE))
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Familienkalender:Alarm").acquire(15000);
        c.startActivity(new Intent(c, Alarm.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra("liste", Plan.schreib(l)));
    }

    static void spaeter(Context c, List<Plan> l) {
        long jetzt = System.currentTimeMillis();
        List<Plan> neu = Plan.verschoben(l, jetzt + 10 * 60000);
        for (Plan p : Plan.lies(Haupt.lies(new File(c.getFilesDir(), SPAETER)))) {
            if (p.zeit > jetzt) {
                neu.add(p);
            }
        }
        Haupt.schreib(new File(c.getFilesDir(), SPAETER), Plan.schreib(neu));
        plane(c);
    }
}
