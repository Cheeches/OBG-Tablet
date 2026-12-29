package io.github.cheeches.obgtablet;

import java.io.IOException;
import java.net.InetAddress;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/** Android 4.1 bis 4.4 beherrscht TLS 1.2, schaltet es aber nicht von selbst ein. Zertifikate werden normal geprueft. */
final class Tls12 extends SSLSocketFactory {
    private final SSLSocketFactory innen;

    Tls12(SSLSocketFactory innen) {
        this.innen = innen;
    }

    private static Socket an(Socket s) {
        if (s instanceof SSLSocket) {
            List<String> kann = Arrays.asList(((SSLSocket) s).getSupportedProtocols());
            List<String> will = new ArrayList<String>();
            for (String p : new String[] {"TLSv1.1", "TLSv1.2"}) {
                if (kann.contains(p)) {
                    will.add(p);
                }
            }
            if (!will.isEmpty()) {
                ((SSLSocket) s).setEnabledProtocols(will.toArray(new String[0]));
            }
        }
        return s;
    }

    @Override
    public String[] getDefaultCipherSuites() {
        return innen.getDefaultCipherSuites();
    }

    @Override
    public String[] getSupportedCipherSuites() {
        return innen.getSupportedCipherSuites();
    }

    @Override
    public Socket createSocket() throws IOException {
        return an(innen.createSocket());
    }

    @Override
    public Socket createSocket(Socket s, String host, int port, boolean zu) throws IOException {
        return an(innen.createSocket(s, host, port, zu));
    }

    @Override
    public Socket createSocket(String host, int port) throws IOException {
        return an(innen.createSocket(host, port));
    }

    @Override
    public Socket createSocket(String host, int port, InetAddress a, int p) throws IOException {
        return an(innen.createSocket(host, port, a, p));
    }

    @Override
    public Socket createSocket(InetAddress host, int port) throws IOException {
        return an(innen.createSocket(host, port));
    }

    @Override
    public Socket createSocket(InetAddress host, int port, InetAddress a, int p) throws IOException {
        return an(innen.createSocket(host, port, a, p));
    }
}
