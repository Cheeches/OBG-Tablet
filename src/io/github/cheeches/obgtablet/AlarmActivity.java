package io.github.cheeches.obgtablet;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Bundle;
import android.os.Handler;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Rings and shows due entries, even on top of the lock screen. */
public class AlarmActivity extends Activity {
    private static final long MAX_DURATION = 5 * 60000;
    private final List<AlarmEntry> entries = new ArrayList<AlarmEntry>();
    private final Handler handler = new Handler();
    private MediaPlayer player;
    private boolean loud;
    private int remaining;
    private final Runnable silence = new Runnable() {
        @Override
        public void run() {
            stopSound();
            // Keep showing the entries, but let the screen turn off again
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    };

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_ALARM);
        show(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        show(i);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(silence);
        stopSound();
        super.onDestroy();
    }

    private void show(Intent i) {
        String s = i.getStringExtra("entries");
        List<AlarmEntry> added = AlarmEntry.parse(s == null ? "" : s);
        if (added.isEmpty() && entries.isEmpty()) {
            finish();
            return;
        }
        boolean newLoud = false;
        for (AlarmEntry p : added) {
            newLoud |= p.loud;
        }
        entries.addAll(added);
        render();
        if (player == null || !loud) { // A reminder must not replace a ringing alarm
            play(newLoud);
        }
        handler.removeCallbacks(silence);
        handler.postDelayed(silence, MAX_DURATION);
    }

    /** Alarm: repeats until dismissed. Reminder: three short chimes. */
    private void play(boolean asAlarm) {
        stopSound();
        loud = asAlarm;
        remaining = 2;
        player = new MediaPlayer();
        try {
            AssetFileDescriptor f = getAssets().openFd(asAlarm ? "alarm.wav" : "chime.wav");
            player.setAudioStreamType(AudioManager.STREAM_ALARM);
            player.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            f.close();
            player.setLooping(asAlarm);
            player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override
                public void onCompletion(MediaPlayer m) {
                    if (remaining-- > 0) {
                        m.start();
                    } else {
                        stopSound();
                    }
                }
            });
            player.prepare();
            player.start();
        } catch (IOException e) {
            stopSound();
        }
    }

    private void stopSound() {
        if (player != null) {
            player.release();
            player = null;
        }
    }

    private int dp(int x) {
        return Math.round(x * getResources().getDisplayMetrics().density);
    }

    private TextView text(String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        return t;
    }

    private TextView button(String s, int color, View.OnClickListener l) {
        TextView t = text(s, 24, Color.WHITE);
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(36));
        t.setBackgroundDrawable(g);
        t.setPadding(dp(36), 0, dp(36), 0);
        t.setOnClickListener(l);
        return t;
    }

    private String label(String key, String fallback) {
        return getSharedPreferences("labels", MODE_PRIVATE).getString(key, fallback);
    }

    private void render() {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setPadding(dp(24), dp(24), dp(24), dp(24));
        for (AlarmEntry p : entries) {
            View bar = new View(this);
            int color = 0xFF4AA8F5;
            try {
                color = Color.parseColor(p.color);
            } catch (IllegalArgumentException e) {
                // default color
            }
            bar.setBackgroundColor(color);
            LinearLayout.LayoutParams m = new LinearLayout.LayoutParams(dp(90), dp(6));
            m.topMargin = dp(18);
            v.addView(bar, m);
            v.addView(text(p.title, entries.size() > 2 ? 28 : 44, Color.WHITE));
            v.addView(text(p.text, entries.size() > 2 ? 18 : 24, 0xFFAAB2BC));
        }
        LinearLayout k = new LinearLayout(this);
        k.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams m = new LinearLayout.LayoutParams(-2, dp(72));
        m.leftMargin = m.rightMargin = dp(10);
        k.addView(button(label("dismiss", "OK"), 0xFF2F8FE0, new View.OnClickListener() {
            @Override
            public void onClick(View x) {
                finish();
            }
        }), m);
        k.addView(button(label("snooze", "+10 min"), 0xFF30363F, new View.OnClickListener() {
            @Override
            public void onClick(View x) {
                AlarmReceiver.snooze(AlarmActivity.this, entries);
                finish();
            }
        }), m);
        LinearLayout.LayoutParams u = new LinearLayout.LayoutParams(-1, -2);
        u.topMargin = dp(40);
        v.addView(k, u);
        ScrollView r = new ScrollView(this);
        r.setFillViewport(true);
        r.setBackgroundColor(0xFF111418);
        r.addView(v);
        setContentView(r);
    }
}
