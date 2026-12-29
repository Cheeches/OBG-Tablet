package io.github.cheeches.obgtablet;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.InetSocketAddress;
import java.net.Socket;

/** Kleiner ADB-Client (Netzwerk-Debugging, Port 5555) zum Schalten einer Android-TV-Box. */
final class Adb {
    static final class NichtGekoppelt extends IOException {
        NichtGekoppelt() {
            super("nicht gekoppelt");
        }
    }

    private static final int CNXN = 0x4e584e43, AUTH = 0x48545541, OPEN = 0x4e45504f,
            OKAY = 0x59414b4f, CLSE = 0x45534c43, WRTE = 0x45545257;
    private static final BigInteger E = BigInteger.valueOf(65537);
    /** Kopf einer SHA1-Signatur; ADB behandelt den zugesandten Zufallswert als Hash. */
    private static final int[] SHA1 = {0x30, 0x21, 0x30, 0x09, 0x06, 0x05, 0x2b, 0x0e, 0x03, 0x02,
            0x1a, 0x05, 0x00, 0x04, 0x14};
    private static BigInteger n, d;

    private final String ip;
    private final int port;
    private final File schluessel;
    private Socket s;
    private DataInputStream ein;
    private OutputStream aus;
    private int lokal;
    private int art, arg0;
    private byte[] inhalt;

    Adb(String ip, int port, File schluessel) {
        this.ip = ip;
        this.port = port;
        this.schluessel = schluessel;
    }

    /** Fuehrt einen Befehl aus. Beim Koppeln darf die Box den Bestaetigungsdialog zeigen. */
    synchronized String befehl(String b, boolean koppeln) throws IOException {
        boolean bestand = s != null;
        try {
            return ausfuehren(b, koppeln);
        } catch (NichtGekoppelt e) {
            zu();
            throw e;
        } catch (IOException e) {
            zu();
            if (!bestand) {
                throw e;
            }
        }
        // Die alte Verbindung war tot (z. B. Box im Standby): einmal frisch versuchen
        try {
            return ausfuehren(b, koppeln);
        } catch (IOException e) {
            zu();
            throw e;
        }
    }

    synchronized void zu() {
        if (s != null) {
            try {
                s.close();
            } catch (IOException e) {
                // schon zu
            }
        }
        s = null;
    }

    private String ausfuehren(String b, boolean koppeln) throws IOException {
        if (s == null) {
            verbinden(koppeln);
        }
        s.setSoTimeout(8000);
        int ich = ++lokal;
        sende(OPEN, ich, 0, (b + "\0").getBytes("UTF-8"));
        ByteArrayOutputStream text = new ByteArrayOutputStream();
        while (true) {
            int ziel = lies();
            if (ziel != ich) {
                continue; // Rest eines frueheren Befehls
            }
            if (art == WRTE) {
                text.write(inhalt);
                sende(OKAY, ich, arg0, new byte[0]);
            } else if (art == CLSE) {
                if (arg0 != 0) {
                    sende(CLSE, ich, arg0, new byte[0]);
                }
                return text.toString("UTF-8");
            }
        }
    }

    private void verbinden(boolean koppeln) throws IOException {
        laden(schluessel);
        s = new Socket();
        s.setTcpNoDelay(true);
        s.connect(new InetSocketAddress(ip, port), 4000);
        s.setSoTimeout(6000);
        ein = new DataInputStream(s.getInputStream());
        aus = s.getOutputStream();
        sende(CNXN, 0x01000000, 4096, "host::\0".getBytes("UTF-8"));
        boolean signiert = false, gezeigt = false;
        while (true) {
            lies();
            if (art == CNXN) {
                return;
            }
            if (art != AUTH || arg0 != 1) {
                throw new IOException("unerwartete Antwort");
            }
            if (!signiert) {
                signiert = true;
                sende(AUTH, 2, 0, signiere(inhalt));
            } else if (koppeln && !gezeigt) {
                gezeigt = true;
                sende(AUTH, 3, 0, (oeffentlich() + " Familienkalender\0").getBytes("UTF-8"));
                s.setSoTimeout(60000); // Zeit zum Bestaetigen am Fernseher
            } else {
                throw new NichtGekoppelt();
            }
        }
    }

    private void sende(int befehl, int a, int b, byte[] daten) throws IOException {
        int summe = 0;
        for (byte x : daten) {
            summe += x & 0xff;
        }
        byte[] p = new byte[24 + daten.length];
        int[] kopf = {befehl, a, b, daten.length, summe, ~befehl};
        for (int i = 0; i < 6; i++) {
            le(p, i * 4, kopf[i]);
        }
        System.arraycopy(daten, 0, p, 24, daten.length);
        aus.write(p);
        aus.flush();
    }

    /** Liest eine Nachricht und gibt arg1 zurueck. */
    private int lies() throws IOException {
        art = Integer.reverseBytes(ein.readInt());
        arg0 = Integer.reverseBytes(ein.readInt());
        int arg1 = Integer.reverseBytes(ein.readInt());
        int laenge = Integer.reverseBytes(ein.readInt());
        ein.readInt();
        if (ein.readInt() != Integer.reverseBytes(~art) || laenge < 0 || laenge > 1 << 20) {
            throw new IOException("kein ADB");
        }
        inhalt = new byte[laenge];
        ein.readFully(inhalt);
        return arg1;
    }

    private static void le(byte[] p, int i, int w) {
        for (int k = 0; k < 4; k++) {
            p[i + k] = (byte) (w >>> (8 * k));
        }
    }

    /* ---- Schluessel ---- */

    private static synchronized void laden(File f) throws IOException {
        if (n != null) {
            return;
        }
        if (f.length() > 0) {
            byte[] roh = new byte[(int) f.length()];
            DataInputStream in = new DataInputStream(new FileInputStream(f));
            try {
                in.readFully(roh);
            } finally {
                in.close();
            }
            String[] t = new String(roh, "UTF-8").trim().split("\n");
            if (t.length == 2) {
                d = new BigInteger(t[1], 16);
                n = new BigInteger(t[0], 16);
                return;
            }
        }
        BigInteger p = primzahl(), q = primzahl(), eins = BigInteger.ONE;
        while (p.multiply(q).bitLength() != 2048 || p.equals(q)) {
            q = primzahl();
        }
        BigInteger neuD = E.modInverse(p.subtract(eins).multiply(q.subtract(eins)));
        FileOutputStream out = new FileOutputStream(f);
        try {
            out.write((p.multiply(q).toString(16) + "\n" + neuD.toString(16)).getBytes("UTF-8"));
        } finally {
            out.close();
        }
        d = neuD;
        n = p.multiply(q);
    }

    /** Zufall direkt aus /dev/urandom: SecureRandom ist auf Android 4.1 bis 4.3 fehlerhaft. */
    private static BigInteger primzahl() throws IOException {
        byte[] z = new byte[128];
        DataInputStream in = new DataInputStream(new FileInputStream("/dev/urandom"));
        try {
            in.readFully(z);
        } finally {
            in.close();
        }
        z[0] |= (byte) 0xc0;
        z[127] |= 1;
        BigInteger p = new BigInteger(1, z), zwei = BigInteger.valueOf(2);
        while (p.mod(E).equals(BigInteger.ONE) || !p.isProbablePrime(40)) {
            p = p.add(zwei);
        }
        return p;
    }

    private static byte[] signiere(byte[] token) throws IOException {
        if (token.length != 20) {
            throw new IOException("unerwarteter Token");
        }
        byte[] m = new byte[256];
        int start = 256 - 20 - SHA1.length;
        m[1] = 1;
        for (int i = 2; i < start - 1; i++) {
            m[i] = (byte) 0xff;
        }
        for (int i = 0; i < SHA1.length; i++) {
            m[start + i] = (byte) SHA1[i];
        }
        System.arraycopy(token, 0, m, 236, 20);
        byte[] r = klein(new BigInteger(1, m).modPow(d, n));
        for (int i = 0; i < 128; i++) {
            byte t = r[i];
            r[i] = r[255 - i];
            r[255 - i] = t;
        }
        return r;
    }

    /** 256 Byte, niederwertigstes zuerst. */
    private static byte[] klein(BigInteger x) {
        byte[] g = x.toByteArray(), r = new byte[256];
        for (int i = 0; i < g.length && i < 256; i++) {
            r[i] = g[g.length - 1 - i];
        }
        return r;
    }

    /** Oeffentlicher Schluessel im Android-eigenen Format, Base64. */
    private static String oeffentlich() {
        byte[] b = new byte[524];
        BigInteger w = BigInteger.ONE.shiftLeft(32);
        le(b, 0, 64);
        le(b, 4, w.subtract(n.mod(w).modInverse(w)).intValue());
        System.arraycopy(klein(n), 0, b, 8, 256);
        System.arraycopy(klein(BigInteger.ONE.shiftLeft(4096).mod(n)), 0, b, 264, 256);
        le(b, 520, 65537);
        String z = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder t = new StringBuilder();
        for (int i = 0; i < b.length; i += 3) {
            int rest = b.length - i;
            int v = (b[i] & 255) << 16 | (rest > 1 ? (b[i + 1] & 255) << 8 : 0) | (rest > 2 ? b[i + 2] & 255 : 0);
            t.append(z.charAt(v >> 18)).append(z.charAt(v >> 12 & 63));
            t.append(rest > 1 ? z.charAt(v >> 6 & 63) : '=').append(rest > 2 ? z.charAt(v & 63) : '=');
        }
        return t.toString();
    }
}
