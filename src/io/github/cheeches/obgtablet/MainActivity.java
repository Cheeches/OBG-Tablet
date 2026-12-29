package io.github.cheeches.obgtablet;

import android.app.Activity;
import android.content.Context;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

/** Shell around the user interface in assets/index.html: storage, backups and network access. */
public class MainActivity extends Activity {
    private static final int MAX_BACKUPS = 14;
    private WebView web;
    private final ExecutorService network = Executors.newFixedThreadPool(6);
    private final Map<Integer, String> responses = new ConcurrentHashMap<Integer, String>();

    private final Map<String, Adb> boxes = new ConcurrentHashMap<String, Adb>();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        migrateFiles(this);
        setVolumeControlStream(AudioManager.STREAM_ALARM); // Volume keys control the alarm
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
                return true; // The app only ever shows its own page
            }
        });
        web.addJavascriptInterface(new Bridge(), "App");
        setContentView(web);
        web.requestFocus();
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        web.loadUrl("javascript:goBack()");
    }

    @Override
    protected void onDestroy() {
        network.shutdownNow();
        // Closing may wait for a running command, so keep it off the main thread
        new Thread() {
            @Override
            public void run() {
                for (Adb a : boxes.values()) {
                    a.close();
                }
            }
        }.start();
        web.destroy();
        super.onDestroy();
    }

    private File dataFile() {
        return new File(getFilesDir(), "data.json");
    }

    private File backupDirectory() {
        File o = new File(Environment.getExternalStorageDirectory(), "OBG-Tablet");
        if (o.isDirectory() || o.mkdirs()) {
            return o;
        }
        o = getExternalFilesDir(null);
        return o != null ? o : getFilesDir();
    }

    static String read(File f) {
        try {
            InputStream in = new FileInputStream(f);
            try {
                return readText(in);
            } finally {
                in.close();
            }
        } catch (IOException e) {
            return "";
        }
    }

    private static String readText(InputStream in) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int n;
        while ((n = in.read(buffer)) > 0) {
            output.write(buffer, 0, n);
            if (output.size() > 4000000) {
                throw new IOException("too large");
            }
        }
        return output.toString("UTF-8");
    }

    /** Write a complete copy first, then rename it: a power failure cannot destroy anything. */
    static boolean write(File target, String content) {
        File temporary = new File(target.getPath() + ".tmp");
        try {
            FileOutputStream output = new FileOutputStream(temporary);
            try {
                output.write(content.getBytes("UTF-8"));
                output.getFD().sync();
            } finally {
                output.close();
            }
            return temporary.renameTo(target);
        } catch (IOException e) {
            return false;
        }
    }

    /** Versions before 1.8 used German file names; keep their data when updating. */
    static void migrateFiles(Context c) {
        String[][] names = {{"daten.json", "data.json"}, {"alarme.txt", AlarmReceiver.ALARMS_FILE},
                {"spaeter.txt", AlarmReceiver.SNOOZED_FILE}};
        for (String[] n : names) {
            File old = new File(c.getFilesDir(), n[0]);
            File current = new File(c.getFilesDir(), n[1]);
            if (old.exists() && !current.exists()) {
                old.renameTo(current);
            }
        }
    }

    /** Backups written before version 1.8. They are read, but never changed or deleted. */
    private static File legacyBackupDirectory() {
        return new File(Environment.getExternalStorageDirectory(), "Familienkalender");
    }

    private static List<String> backupsIn(File directory) {
        List<String> found = new ArrayList<String>();
        String[] names = directory.list();
        if (names != null) {
            for (String n : names) {
                if (n.matches("(backup|kalender)-\\d{4}-\\d{2}-\\d{2}\\.json")) {
                    found.add(n);
                }
            }
        }
        Collections.sort(found, new Comparator<String>() {
            @Override
            public int compare(String a, String b) {
                return a.substring(a.length() - 15).compareTo(b.substring(b.length() - 15));
            }
        });
        return found;
    }

    private static String fetch(String address) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(address).openConnection();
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
            return code + "\n" + (in == null ? "" : readText(in));
        } catch (Exception e) {
            return "0\n";
        } finally {
            if (c != null) {
                c.disconnect();
            }
        }
    }

    private Adb adb(String ip) {
        synchronized (boxes) {
            Adb a = boxes.get(ip);
            if (a == null) {
                a = new Adb(ip, 5555, new File(getFilesDir(), "adb.txt"));
                boxes.put(ip, a);
            }
            return a;
        }
    }

    /** command: state, on, off or pair. Status 401 = not paired yet. */
    private String box(String ip, String command) {
        try {
            Adb a = adb(ip);
            if (command.equals("on") || command.equals("off")) {
                // 224 = WAKEUP, 223 = SLEEP: unambiguous, unlike the toggling power key
                a.command("shell:input keyevent " + (command.equals("on") ? 224 : 223), false);
                return "200\n{\"ok\":true}";
            }
            String t = a.command("shell:dumpsys power | grep mWakefulness=", command.equals("pair"));
            if (!t.contains("mWakefulness=")) {
                return "500\n";
            }
            return "200\n{\"on\":" + !t.contains("mWakefulness=Asleep") + "}";
        } catch (Adb.NotPairedException e) {
            return "401\n";
        } catch (Exception e) {
            return "0\n";
        }
    }

    /** Calls from the user interface. */
    public final class Bridge {
        @JavascriptInterface
        public String load() {
            return read(dataFile());
        }

        @JavascriptInterface
        public synchronized boolean save(String content) {
            boolean ok = write(dataFile(), content);
            String day = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
            write(new File(backupDirectory(), "backup-" + day + ".json"), content);
            List<String> names = backupsIn(backupDirectory());
            for (int i = 0; i < names.size() - MAX_BACKUPS; i++) {
                new File(backupDirectory(), names.get(i)).delete();
            }
            return ok;
        }

        @JavascriptInterface
        public String listBackups() {
            List<String> names = backupsIn(legacyBackupDirectory());
            names.addAll(backupsIn(backupDirectory()));
            StringBuilder s = new StringBuilder();
            for (String n : names) {
                s.append(s.length() > 0 ? "," : "").append(n);
            }
            return s.toString();
        }

        @JavascriptInterface
        public String readBackup(String name) {
            for (File directory : new File[] {backupDirectory(), legacyBackupDirectory()}) {
                if (backupsIn(directory).contains(name)) {
                    return read(new File(directory, name));
                }
            }
            return "";
        }

        @JavascriptInterface
        public String backupFolder() {
            return backupDirectory().getPath();
        }

        @JavascriptInterface
        public void request(final int id, final String address) {
            if (!address.startsWith("http://") && !address.startsWith("https://openholidaysapi.org/")) {
                responses.put(id, "0\n");
                return;
            }
            network.execute(new Runnable() {
                @Override
                public void run() {
                    responses.put(id, fetch(address));
                }
            });
        }

        @JavascriptInterface
        public void box(final int id, final String ip, final String command) {
            network.execute(new Runnable() {
                @Override
                public void run() {
                    responses.put(id, MainActivity.this.box(ip, command));
                }
            });
        }

        /** Next finished response as "id\nstatus\ncontent", or empty.
         *  The page polls for it: loadUrl("javascript:") would close the keyboard on Android 4. */
        @JavascriptInterface
        public String nextResponse() {
            Iterator<Map.Entry<Integer, String>> i = responses.entrySet().iterator();
            if (!i.hasNext()) {
                return "";
            }
            Map.Entry<Integer, String> e = i.next();
            String s = e.getKey() + "\n" + e.getValue();
            i.remove();
            return s;
        }

        /** Takes over the alarms of the coming weeks, see AlarmEntry for the format. */
        @JavascriptInterface
        public synchronized void setAlarms(String list) {
            write(new File(getFilesDir(), AlarmReceiver.ALARMS_FILE), list);
            AlarmReceiver.schedule(getApplicationContext());
        }

        @JavascriptInterface
        public void testAlarm(String title, String text) {
            AlarmReceiver.show(getApplicationContext(), AlarmEntry.parse("0\t1\t#4aa8f5\t" + title + "\t" + text));
        }

        /** Language of the device, for example "de". */
        @JavascriptInterface
        public String language() {
            String code = Locale.getDefault().getLanguage();
            return code.equals("no") ? "nb" : code;
        }

        /** Button texts for the alarm screen, which has to work without this page. */
        @JavascriptInterface
        public void setLabels(String dismiss, String snooze) {
            getSharedPreferences("labels", MODE_PRIVATE).edit()
                    .putString("dismiss", dismiss).putString("snooze", snooze).apply();
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                }
            });
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    moveTaskToBack(true);
                }
            });
        }
    }
}
