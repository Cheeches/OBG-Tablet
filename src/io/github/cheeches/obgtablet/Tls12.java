package io.github.cheeches.obgtablet;

import java.io.IOException;
import java.net.InetAddress;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/** Android 4.1 to 4.4 supports TLS 1.2 but does not enable it by itself. Certificates are verified as usual. */
final class Tls12 extends SSLSocketFactory {
    private final SSLSocketFactory delegate;

    Tls12(SSLSocketFactory delegate) {
        this.delegate = delegate;
    }

    private static Socket enable(Socket s) {
        if (s instanceof SSLSocket) {
            List<String> supported = Arrays.asList(((SSLSocket) s).getSupportedProtocols());
            List<String> wanted = new ArrayList<String>();
            for (String p : new String[] {"TLSv1.1", "TLSv1.2"}) {
                if (supported.contains(p)) {
                    wanted.add(p);
                }
            }
            if (!wanted.isEmpty()) {
                ((SSLSocket) s).setEnabledProtocols(wanted.toArray(new String[0]));
            }
        }
        return s;
    }

    @Override
    public String[] getDefaultCipherSuites() {
        return delegate.getDefaultCipherSuites();
    }

    @Override
    public String[] getSupportedCipherSuites() {
        return delegate.getSupportedCipherSuites();
    }

    @Override
    public Socket createSocket() throws IOException {
        return enable(delegate.createSocket());
    }

    @Override
    public Socket createSocket(Socket s, String host, int port, boolean autoClose) throws IOException {
        return enable(delegate.createSocket(s, host, port, autoClose));
    }

    @Override
    public Socket createSocket(String host, int port) throws IOException {
        return enable(delegate.createSocket(host, port));
    }

    @Override
    public Socket createSocket(String host, int port, InetAddress a, int p) throws IOException {
        return enable(delegate.createSocket(host, port, a, p));
    }

    @Override
    public Socket createSocket(InetAddress host, int port) throws IOException {
        return enable(delegate.createSocket(host, port));
    }

    @Override
    public Socket createSocket(InetAddress host, int port, InetAddress a, int p) throws IOException {
        return enable(delegate.createSocket(host, port, a, p));
    }
}
