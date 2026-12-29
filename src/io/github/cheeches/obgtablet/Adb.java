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

/** Small ADB client (network debugging, port 5555) for switching an Android TV box. */
final class Adb {
    static final class NotPairedException extends IOException {
        NotPairedException() {
            super("not paired");
        }
    }

    private static final int CNXN = 0x4e584e43, AUTH = 0x48545541, OPEN = 0x4e45504f,
            OKAY = 0x59414b4f, CLSE = 0x45534c43, WRTE = 0x45545257;
    private static final BigInteger E = BigInteger.valueOf(65537);
    /** Header of a SHA1 signature; ADB treats the random token it sends as the hash. */
    private static final int[] SHA1 = {0x30, 0x21, 0x30, 0x09, 0x06, 0x05, 0x2b, 0x0e, 0x03, 0x02,
            0x1a, 0x05, 0x00, 0x04, 0x14};
    private static BigInteger n, d;

    private final String ip;
    private final int port;
    private final File keyFile;
    private Socket s;
    private DataInputStream input;
    private OutputStream output;
    private int localId;
    private int type, arg0;
    private byte[] payload;

    Adb(String ip, int port, File keyFile) {
        this.ip = ip;
        this.port = port;
        this.keyFile = keyFile;
    }

    /** Runs a command. While pairing, the box may show its confirmation dialog. */
    synchronized String command(String b, boolean pair) throws IOException {
        boolean reused = s != null;
        try {
            return execute(b, pair);
        } catch (NotPairedException e) {
            close();
            throw e;
        } catch (IOException e) {
            close();
            if (!reused) {
                throw e;
            }
        }
        // The old connection was dead (e.g. box in standby): try once with a fresh one
        try {
            return execute(b, pair);
        } catch (IOException e) {
            close();
            throw e;
        }
    }

    synchronized void close() {
        if (s != null) {
            try {
                s.close();
            } catch (IOException e) {
                // already closed
            }
        }
        s = null;
    }

    private String execute(String b, boolean pair) throws IOException {
        if (s == null) {
            connect(pair);
        }
        s.setSoTimeout(8000);
        int stream = ++localId;
        send(OPEN, stream, 0, (b + "\0").getBytes("UTF-8"));
        ByteArrayOutputStream text = new ByteArrayOutputStream();
        while (true) {
            int target = readMessage();
            if (target != stream) {
                continue; // leftover of an earlier command
            }
            if (type == WRTE) {
                text.write(payload);
                send(OKAY, stream, arg0, new byte[0]);
            } else if (type == CLSE) {
                if (arg0 != 0) {
                    send(CLSE, stream, arg0, new byte[0]);
                }
                return text.toString("UTF-8");
            }
        }
    }

    private void connect(boolean pair) throws IOException {
        loadKey(keyFile);
        s = new Socket();
        s.setTcpNoDelay(true);
        s.connect(new InetSocketAddress(ip, port), 4000);
        s.setSoTimeout(6000);
        input = new DataInputStream(s.getInputStream());
        output = s.getOutputStream();
        send(CNXN, 0x01000000, 4096, "host::\0".getBytes("UTF-8"));
        boolean signed = false, shown = false;
        while (true) {
            readMessage();
            if (type == CNXN) {
                return;
            }
            if (type != AUTH || arg0 != 1) {
                throw new IOException("unexpected response");
            }
            if (!signed) {
                signed = true;
                send(AUTH, 2, 0, sign(payload));
            } else if (pair && !shown) {
                shown = true;
                send(AUTH, 3, 0, (publicKey() + " OBG-Tablet\0").getBytes("UTF-8"));
                s.setSoTimeout(60000); // time to confirm on the TV
            } else {
                throw new NotPairedException();
            }
        }
    }

    private void send(int command, int a, int b, byte[] data) throws IOException {
        int sum = 0;
        for (byte x : data) {
            sum += x & 0xff;
        }
        byte[] p = new byte[24 + data.length];
        int[] header = {command, a, b, data.length, sum, ~command};
        for (int i = 0; i < 6; i++) {
            le(p, i * 4, header[i]);
        }
        System.arraycopy(data, 0, p, 24, data.length);
        output.write(p);
        output.flush();
    }

    /** Reads a message and returns arg1. */
    private int readMessage() throws IOException {
        type = Integer.reverseBytes(input.readInt());
        arg0 = Integer.reverseBytes(input.readInt());
        int arg1 = Integer.reverseBytes(input.readInt());
        int length = Integer.reverseBytes(input.readInt());
        input.readInt();
        if (input.readInt() != Integer.reverseBytes(~type) || length < 0 || length > 1 << 20) {
            throw new IOException("not ADB");
        }
        payload = new byte[length];
        input.readFully(payload);
        return arg1;
    }

    private static void le(byte[] p, int i, int w) {
        for (int k = 0; k < 4; k++) {
            p[i + k] = (byte) (w >>> (8 * k));
        }
    }

    /* ---- Key ---- */

    private static synchronized void loadKey(File f) throws IOException {
        if (n != null) {
            return;
        }
        if (f.length() > 0) {
            byte[] raw = new byte[(int) f.length()];
            DataInputStream in = new DataInputStream(new FileInputStream(f));
            try {
                in.readFully(raw);
            } finally {
                in.close();
            }
            String[] t = new String(raw, "UTF-8").trim().split("\n");
            if (t.length == 2) {
                d = new BigInteger(t[1], 16);
                n = new BigInteger(t[0], 16);
                return;
            }
        }
        BigInteger p = randomPrime(), q = randomPrime(), one = BigInteger.ONE;
        while (p.multiply(q).bitLength() != 2048 || p.equals(q)) {
            q = randomPrime();
        }
        BigInteger newD = E.modInverse(p.subtract(one).multiply(q.subtract(one)));
        FileOutputStream out = new FileOutputStream(f);
        try {
            out.write((p.multiply(q).toString(16) + "\n" + newD.toString(16)).getBytes("UTF-8"));
        } finally {
            out.close();
        }
        d = newD;
        n = p.multiply(q);
    }

    /** Random data straight from /dev/urandom: SecureRandom is broken on Android 4.1 to 4.3. */
    private static BigInteger randomPrime() throws IOException {
        byte[] z = new byte[128];
        DataInputStream in = new DataInputStream(new FileInputStream("/dev/urandom"));
        try {
            in.readFully(z);
        } finally {
            in.close();
        }
        z[0] |= (byte) 0xc0;
        z[127] |= 1;
        BigInteger p = new BigInteger(1, z), two = BigInteger.valueOf(2);
        while (p.mod(E).equals(BigInteger.ONE) || !p.isProbablePrime(40)) {
            p = p.add(two);
        }
        return p;
    }

    private static byte[] sign(byte[] token) throws IOException {
        if (token.length != 20) {
            throw new IOException("unexpected token");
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
        byte[] r = littleEndian(new BigInteger(1, m).modPow(d, n));
        for (int i = 0; i < 128; i++) {
            byte t = r[i];
            r[i] = r[255 - i];
            r[255 - i] = t;
        }
        return r;
    }

    /** 256 bytes, least significant first. */
    private static byte[] littleEndian(BigInteger x) {
        byte[] g = x.toByteArray(), r = new byte[256];
        for (int i = 0; i < g.length && i < 256; i++) {
            r[i] = g[g.length - 1 - i];
        }
        return r;
    }

    /** Public key in Android's own format, Base64. */
    private static String publicKey() {
        byte[] b = new byte[524];
        BigInteger w = BigInteger.ONE.shiftLeft(32);
        le(b, 0, 64);
        le(b, 4, w.subtract(n.mod(w).modInverse(w)).intValue());
        System.arraycopy(littleEndian(n), 0, b, 8, 256);
        System.arraycopy(littleEndian(BigInteger.ONE.shiftLeft(4096).mod(n)), 0, b, 264, 256);
        le(b, 520, 65537);
        String z = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder t = new StringBuilder();
        for (int i = 0; i < b.length; i += 3) {
            int remaining = b.length - i;
            int v = (b[i] & 255) << 16 | (remaining > 1 ? (b[i + 1] & 255) << 8 : 0) | (remaining > 2 ? b[i + 2] & 255 : 0);
            t.append(z.charAt(v >> 18)).append(z.charAt(v >> 12 & 63));
            t.append(remaining > 1 ? z.charAt(v >> 6 & 63) : '=').append(remaining > 2 ? z.charAt(v & 63) : '=');
        }
        return t.toString();
    }
}
