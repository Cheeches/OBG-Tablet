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

/** Klingelt und zeigt faellige Termine, auch ueber dem Sperrbildschirm. */
public class Alarm extends Activity {
    private static final long MAX_DAUER = 5 * 60000;
    private final List<Plan> liste = new ArrayList<Plan>();
    private final Handler uhr = new Handler();
    private MediaPlayer ton;
    private boolean laut;
    private int noch;
    private final Runnable still = new Runnable() {
        @Override
        public void run() {
            leise();
            // Anzeige bleibt stehen, der Bildschirm darf aber wieder ausgehen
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
        neu(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        neu(i);
    }

    @Override
    protected void onDestroy() {
        uhr.removeCallbacks(still);
        leise();
        super.onDestroy();
    }

    private void neu(Intent i) {
        String s = i.getStringExtra("liste");
        List<Plan> dazu = Plan.lies(s == null ? "" : s);
        if (dazu.isEmpty() && liste.isEmpty()) {
            finish();
            return;
        }
        boolean neuLaut = false;
        for (Plan p : dazu) {
            neuLaut |= p.laut;
        }
        liste.addAll(dazu);
        male();
        if (ton == null || !laut) { // Ein laufender Alarm wird nicht durch eine Erinnerung leiser
            spiele(neuLaut);
        }
        uhr.removeCallbacks(still);
        uhr.postDelayed(still, MAX_DAUER);
    }

    /** Alarm: wiederholt bis zum Ausschalten. Erinnerung: dreimal kurz. */
    private void spiele(boolean alsAlarm) {
        leise();
        laut = alsAlarm;
        noch = 2;
        ton = new MediaPlayer();
        try {
            AssetFileDescriptor f = getAssets().openFd(alsAlarm ? "alarm.wav" : "gong.wav");
            ton.setAudioStreamType(AudioManager.STREAM_ALARM);
            ton.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            f.close();
            ton.setLooping(alsAlarm);
            ton.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override
                public void onCompletion(MediaPlayer m) {
                    if (noch-- > 0) {
                        m.start();
                    } else {
                        leise();
                    }
                }
            });
            ton.prepare();
            ton.start();
        } catch (IOException e) {
            leise();
        }
    }

    private void leise() {
        if (ton != null) {
            ton.release();
            ton = null;
        }
    }

    private int dp(int x) {
        return Math.round(x * getResources().getDisplayMetrics().density);
    }

    private TextView text(String s, int groesse, int farbe) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(groesse);
        t.setTextColor(farbe);
        t.setGravity(Gravity.CENTER);
        return t;
    }

    private TextView knopf(String s, int farbe, View.OnClickListener l) {
        TextView t = text(s, 24, Color.WHITE);
        GradientDrawable g = new GradientDrawable();
        g.setColor(farbe);
        g.setCornerRadius(dp(36));
        t.setBackgroundDrawable(g);
        t.setPadding(dp(36), 0, dp(36), 0);
        t.setOnClickListener(l);
        return t;
    }

    private void male() {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setPadding(dp(24), dp(24), dp(24), dp(24));
        for (Plan p : liste) {
            View strich = new View(this);
            int farbe = 0xFF4AA8F5;
            try {
                farbe = Color.parseColor(p.farbe);
            } catch (IllegalArgumentException e) {
                // Standardfarbe
            }
            strich.setBackgroundColor(farbe);
            LinearLayout.LayoutParams m = new LinearLayout.LayoutParams(dp(90), dp(6));
            m.topMargin = dp(18);
            v.addView(strich, m);
            v.addView(text(p.titel, liste.size() > 2 ? 28 : 44, Color.WHITE));
            v.addView(text(p.text, liste.size() > 2 ? 18 : 24, 0xFFAAB2BC));
        }
        LinearLayout k = new LinearLayout(this);
        k.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams m = new LinearLayout.LayoutParams(-2, dp(72));
        m.leftMargin = m.rightMargin = dp(10);
        k.addView(knopf("Aus", 0xFF2F8FE0, new View.OnClickListener() {
            @Override
            public void onClick(View x) {
                finish();
            }
        }), m);
        k.addView(knopf("In 10 Minuten", 0xFF30363F, new View.OnClickListener() {
            @Override
            public void onClick(View x) {
                Weckdienst.spaeter(Alarm.this, liste);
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
