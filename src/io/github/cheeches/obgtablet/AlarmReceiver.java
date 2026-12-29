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

/** Schedules the next alarm with the system and rings; also after a reboot, an update or a clock change. */
public class AlarmReceiver extends BroadcastReceiver {
    static final String ALARMS_FILE = "alarms.txt", SNOOZED_FILE = "snoozed.txt";

    @Override
    public void onReceive(Context c, Intent i) {
        MainActivity.migrateFiles(c);
        long now = System.currentTimeMillis();
        List<AlarmEntry> due = AlarmEntry.due(all(c), lastRun(c, now), now);
        prefs(c).edit().putLong("lastRun", now).commit();
        schedule(c);
        if (!due.isEmpty()) {
            show(c, due);
        }
    }

    static List<AlarmEntry> all(Context c) {
        List<AlarmEntry> l = AlarmEntry.parse(MainActivity.read(new File(c.getFilesDir(), ALARMS_FILE)));
        l.addAll(AlarmEntry.parse(MainActivity.read(new File(c.getFilesDir(), SNOOZED_FILE))));
        return l;
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("alarms", Context.MODE_PRIVATE);
    }

    private static long lastRun(Context c, long now) {
        return AlarmEntry.sanitize(prefs(c).getLong("lastRun",
                c.getSharedPreferences("wecker", Context.MODE_PRIVATE).getLong("letzter", 0)), now);
    }

    static void schedule(Context c) {
        long z = AlarmEntry.next(all(c), lastRun(c, System.currentTimeMillis()));
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, AlarmReceiver.class),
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

    static void show(Context c, List<AlarmEntry> l) {
        // The system keeps the device awake only during onReceive, showing the alarm takes a little longer
        ((PowerManager) c.getSystemService(Context.POWER_SERVICE))
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "OBG-Tablet:alarm").acquire(15000);
        c.startActivity(new Intent(c, AlarmActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra("entries", AlarmEntry.format(l)));
    }

    static void snooze(Context c, List<AlarmEntry> l) {
        long now = System.currentTimeMillis();
        List<AlarmEntry> updated = AlarmEntry.moved(l, now + 10 * 60000);
        for (AlarmEntry p : AlarmEntry.parse(MainActivity.read(new File(c.getFilesDir(), SNOOZED_FILE)))) {
            if (p.time > now) {
                updated.add(p);
            }
        }
        MainActivity.write(new File(c.getFilesDir(), SNOOZED_FILE), AlarmEntry.format(updated));
        schedule(c);
    }
}
