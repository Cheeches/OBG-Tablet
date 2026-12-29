package io.github.cheeches.obgtablet;

import android.app.Activity;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

/** Huelle um die Oberflaeche in assets/index.html: Speichern, Sichern und Netzwerkzugriff. */
public class Haupt extends Activity {
    private static final int SICHERUNGEN = 14;
    private WebView web;
    private final ExecutorService netz = Executors.newFixedThreadPool(6);
    private final Map<Integer, String> antworten = new ConcurrentHashMap<Integer, String>();

    private final Map<String, Adb> boxen = new ConcurrentHashMap<String, Adb>();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setVolumeControlStream(AudioManager.STREAM_ALARM); // Lautstaerketasten regeln den Alarm
        web = new WebView(this);
        web.setBackgroundColor(0xFF111418);
        web.setVerticalScrollBarEnabled(false);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setUseWideViewPort(true);
        web.getSettings().setTextZoom(100);
        web.getSettings().setSaveFormData(false);
        web.getSettings().setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true; // Die App zeigt nur ihre eigene Seite
            }
        });
        web.addJavascriptInterface(new Bruecke(), "App");
        setContentView(web);
        web.requestFocus();
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        web.loadUrl("javascript:zurueck()");
    }

    @Override
    protected void onDestroy() {
        netz.shutdownNow();
        // Schliessen kann kurz auf einen laufenden Befehl warten, deshalb nicht im Hauptthread
        new Thread() {
            @Override
            public void run() {
                for (Adb a : boxen.values()) {
                    a.zu();
                }
            }
        }.start();
        web.destroy();
        super.onDestroy();
    }

    private File daten() {
        return new File(getFilesDir(), "daten.json");
    }

    private File ordner() {
        File o = new File(Environment.getExternalStorageDirectory(), "Familienkalender");
        if (o.isDirectory() || o.mkdirs()) {
            return o;
        }
        o = getExternalFilesDir(null);
        return o != null ? o : getFilesDir();
    }

    static String lies(File f) {
        try {
            InputStream in = new FileInputStream(f);
            try {
                return text(in);
            } finally {
                in.close();
            }
        } catch (IOException e) {
            return "";
        }
    }

    private static String text(InputStream in) throws IOException {
        ByteArrayOutputStream aus = new ByteArrayOutputStream();
        byte[] puffer = new byte[8192];
        int n;
        while ((n = in.read(puffer)) > 0) {
            aus.write(puffer, 0, n);
            if (aus.size() > 4000000) {
                throw new IOException("zu gross");
            }
        }
        return aus.toString("UTF-8");
    }

    /** Erst vollstaendig daneben schreiben, dann umbenennen: ein Stromausfall zerstoert nichts. */
    static boolean schreib(File ziel, String inhalt) {
        File neu = new File(ziel.getPath() + ".neu");
        try {
            FileOutputStream aus = new FileOutputStream(neu);
            try {
                aus.write(inhalt.getBytes("UTF-8"));
                aus.getFD().sync();
            } finally {
                aus.close();
            }
            return neu.renameTo(ziel);
        } catch (IOException e) {
            return false;
        }
    }

    private String[] sicherungsnamen() {
        String[] alle = ordner().list();
        if (alle == null) {
            return new String[0];
        }
        int n = 0;
        for (String s : alle) {
            if (s.matches("kalender-\\d{4}-\\d{2}-\\d{2}\\.json")) {
                alle[n++] = s;
            }
        }
        alle = Arrays.copyOf(alle, n);
        Arrays.sort(alle);
        return alle;
    }

    private static String hole(String adresse) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(adresse).openConnection();
            if (Build.VERSION.SDK_INT < 20 && c instanceof HttpsURLConnection) {
                HttpsURLConnection h = (HttpsURLConnection) c;
                h.setSSLSocketFactory(new Tls12(h.getSSLSocketFactory()));
            }
            c.setConnectTimeout(5000);
            c.setReadTimeout(8000);
            c.setUseCaches(false);
            c.setRequestProperty("Connection", "close");
            int code = c.getResponseCode();
            InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
            return code + "\n" + (in == null ? "" : text(in));
        } catch (Exception e) {
            return "0\n";
        } finally {
            if (c != null) {
                c.disconnect();
            }
        }
    }

    private Adb adb(String ip) {
        synchronized (boxen) {
            Adb a = boxen.get(ip);
            if (a == null) {
                a = new Adb(ip, 5555, new File(getFilesDir(), "adb.txt"));
                boxen.put(ip, a);
            }
            return a;
        }
    }

    /** befehl: stand, an, aus oder koppeln. Status 401 = noch nicht gekoppelt. */
    private String box(String ip, String befehl) {
        try {
            Adb a = adb(ip);
            if (befehl.equals("an") || befehl.equals("aus")) {
                // 224 = WAKEUP, 223 = SLEEP: eindeutig, anders als die umschaltende Ein/Aus-Taste
                a.befehl("shell:input keyevent " + (befehl.equals("an") ? 224 : 223), false);
                return "200\n{\"ok\":true}";
            }
            String t = a.befehl("shell:dumpsys power | grep mWakefulness=", befehl.equals("koppeln"));
            if (!t.contains("mWakefulness=")) {
                return "500\n";
            }
            return "200\n{\"an\":" + !t.contains("mWakefulness=Asleep") + "}";
        } catch (Adb.NichtGekoppelt e) {
            return "401\n";
        } catch (Exception e) {
            return "0\n";
        }
    }

    /** Aufrufe aus der Oberflaeche. */
    public final class Bruecke {
        @JavascriptInterface
        public String laden() {
            return lies(daten());
        }

        @JavascriptInterface
        public synchronized boolean speichern(String inhalt) {
            boolean ok = schreib(daten(), inhalt);
            String tag = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
            schreib(new File(ordner(), "kalender-" + tag + ".json"), inhalt);
            String[] namen = sicherungsnamen();
            for (int i = 0; i < namen.length - SICHERUNGEN; i++) {
                new File(ordner(), namen[i]).delete();
            }
            return ok;
        }

        @JavascriptInterface
        public String sicherungen() {
            StringBuilder s = new StringBuilder();
            for (String n : sicherungsnamen()) {
                s.append(s.length() > 0 ? "," : "").append(n);
            }
            return s.toString();
        }

        @JavascriptInterface
        public String sicherung(String name) {
            return Arrays.asList(sicherungsnamen()).contains(name) ? lies(new File(ordner(), name)) : "";
        }

        @JavascriptInterface
        public String ordnername() {
            return ordner().getPath();
        }

        @JavascriptInterface
        public void hol(final int nr, final String adresse) {
            if (!adresse.startsWith("http://") && !adresse.startsWith("https://openholidaysapi.org/")) {
                antworten.put(nr, "0\n");
                return;
            }
            netz.execute(new Runnable() {
                @Override
                public void run() {
                    antworten.put(nr, hole(adresse));
                }
            });
        }

        @JavascriptInterface
        public void box(final int nr, final String ip, final String befehl) {
            netz.execute(new Runnable() {
                @Override
                public void run() {
                    antworten.put(nr, Haupt.this.box(ip, befehl));
                }
            });
        }

        /** Naechste fertige Antwort als "Nummer\nStatus\nInhalt" oder leer.
         *  Die Seite fragt selbst nach: loadUrl("javascript:") wuerde auf Android 4 die Tastatur schliessen. */
        @JavascriptInterface
        public String fertig() {
            Iterator<Map.Entry<Integer, String>> i = antworten.entrySet().iterator();
            if (!i.hasNext()) {
                return "";
            }
            Map.Entry<Integer, String> e = i.next();
            String s = e.getKey() + "\n" + e.getValue();
            i.remove();
            return s;
        }

        /** Uebernimmt die Alarme der naechsten Wochen, Format siehe Plan. */
        @JavascriptInterface
        public synchronized void wecker(String liste) {
            schreib(new File(getFilesDir(), Weckdienst.LISTE), liste);
            Weckdienst.plane(getApplicationContext());
        }

        @JavascriptInterface
        public void testalarm() {
            Weckdienst.zeige(getApplicationContext(),
                    Plan.lies("0\t1\t#4aa8f5\tTestalarm\tLautstärke mit den Tasten am Tablet einstellen"));
        }

        @JavascriptInterface
        public void wach(final boolean an) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (an) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                }
            });
        }

        @JavascriptInterface
        public void beenden() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    moveTaskToBack(true);
                }
            });
        }
    }
}
