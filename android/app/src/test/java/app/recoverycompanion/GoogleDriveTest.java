package app.recoverycompanion;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLConnection;
import java.net.URLStreamHandler;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

public class GoogleDriveTest {
    // SHA-256 of "abc", as the app records it (base64) and as Drive reports it (hex).
    private static final String RECORDED = "ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=";
    private static final String HEX = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    private static final List<String> requests = new ArrayList<>();
    private static String details; // Drive's reply about the file; null answers 404.
    private static String content; // The file itself; null answers 404.

    // Every https request in this test stays in memory. Anything unexpected fails.
    static {
        URL.setURLStreamHandlerFactory(protocol -> !"https".equals(protocol) ? null : new URLStreamHandler() {
            @Override protected URLConnection openConnection(URL url) {
                String file = "https://www.googleapis.com/drive/v3/files/copy?";
                boolean download = url.toString().equals(file + "alt=media");
                if (!download && !url.toString().equals(file + "fields=sha256Checksum,trashed")) {
                    throw new IllegalStateException("Unexpected request " + url);
                }
                requests.add(download ? "download" : "checksum");
                String reply = download ? content : details;
                return new HttpURLConnection(url) {
                    @Override public void connect() { }
                    @Override public void disconnect() { }
                    @Override public boolean usingProxy() { return false; }
                    @Override public int getResponseCode() { return reply == null ? 404 : 200; }
                    @Override public InputStream getInputStream() {
                        return new ByteArrayInputStream(reply.getBytes(StandardCharsets.UTF_8));
                    }
                };
            }
        });
    }

    private static boolean matches(String drivesReply, String file) throws IOException {
        details = drivesReply;
        content = file;
        requests.clear();
        GoogleDrive drive = new GoogleDrive();
        drive.acceptToken("synthetic");
        return drive.matches("copy", RECORDED);
    }

    private static String details(String checksum, boolean trashed) {
        return "{\n \"sha256Checksum\": \"" + checksum + "\",\n \"trashed\": " + trashed + "\n}";
    }

    @Test public void aCopyIsOnlyDownloadedWhenDriveCannotVouchForIt() throws IOException {
        assertTrue(matches(details(HEX, false), "abc"));
        assertEquals(Arrays.asList("checksum"), requests);

        // No checksum: the file itself decides, as it always did.
        assertTrue(matches("{\"trashed\": false}", "abc"));
        assertEquals(Arrays.asList("checksum", "download"), requests);

        // A copy in the trash is not there, although Drive still serves its bytes.
        for (String trashed : new String[]{details(HEX, true), "{\"trashed\": true}"}) {
            assertFalse(matches(trashed, "abc"));
            assertEquals(Arrays.asList("checksum"), requests);
        }

        assertFalse(matches(details(HEX.replace('b', 'c'), false), "damaged"));
        assertEquals(Arrays.asList("checksum", "download"), requests);

        assertFalse(matches(null, null));
    }

    @Test public void uploadSessionMustBeAnHttpsDriveUploadBeforeSendingBytes() throws IOException {
        String endpoint = "https://www.googleapis.com/upload/drive/v3/files";
        String query = "?uploadType=resumable&upload_id=fixture";
        for (String target : new String[]{endpoint, endpoint + "/older-file"}) {
            assertEquals(target + query, GoogleDrive.uploadLocation(target + query));
        }
        for (String invalid : new String[]{null, endpoint, endpoint + "?upload_id=", endpoint + query + "#fragment",
                endpoint.replace("https:", "http:") + query, endpoint.replace(".com", ".com.example.invalid") + query,
                endpoint.replace(".com", ".com@other.invalid") + query, endpoint.replace("/upload", "") + query,
                endpoint + "/../other" + query}) {
            assertThrows(IOException.class, () -> GoogleDrive.uploadLocation(invalid));
        }
    }
}
