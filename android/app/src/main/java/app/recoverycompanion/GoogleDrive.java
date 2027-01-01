package app.recoverycompanion;

import android.content.Context;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.function.BooleanSupplier;
import org.json.JSONArray;
import org.json.JSONObject;

/** Encrypted backup files in the member's own Google Drive. Drive only ever receives ciphertext. */
final class GoogleDrive {
    static final String SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final String FOLDER = "Recovery Companion";
    private static final String FILES = "https://www.googleapis.com/drive/v3/files";
    private static final String UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
    private static final long TOKEN_MS = 50 * 60_000L;
    private volatile String token;
    private volatile long tokenAt;

    static final class Backup {
        final String id;
        final String name;
        final long size;
        final String modified;

        Backup(String id, String name, long size, String modified) {
            this.id = id;
            this.name = name;
            this.size = size;
            this.modified = modified;
        }
    }

    static boolean available(Context context) {
        return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS;
    }

    boolean connected() { return token != null && System.currentTimeMillis() - tokenAt < TOKEN_MS; }

    void acceptToken(String value) {
        if (value == null || value.isEmpty()) { token = null; return; }
        token = value;
        tokenAt = System.currentTimeMillis();
    }

    void forgetToken() { token = null; }

    private HttpURLConnection open(String url, String method) throws IOException {
        if (!connected()) throw new IOException("Reconnect Google Drive");
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setRequestMethod(method);
        connection.setConnectTimeout(20000);
        connection.setReadTimeout(60000);
        connection.setUseCaches(false);
        connection.setInstanceFollowRedirects(false);
        connection.setRequestProperty("Authorization", "Bearer " + token);
        return connection;
    }

    private static String read(InputStream stream) throws IOException {
        if (stream == null) return "";
        try (InputStream input = stream; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[8192];
            int count;
            while ((count = input.read(chunk)) != -1) out.write(chunk, 0, count);
            return out.toString("UTF-8");
        }
    }

    private String call(String url, String method, String contentType, byte[] payload) throws IOException {
        HttpURLConnection connection = open(url, method);
        try {
            if (payload != null) {
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", contentType);
                connection.setFixedLengthStreamingMode(payload.length);
                try (OutputStream out = connection.getOutputStream()) { out.write(payload); }
            }
            int code = connection.getResponseCode();
            if (code == 401) { forgetToken(); throw new IOException("Reconnect Google Drive"); }
            String reply = read(code >= 400 ? connection.getErrorStream() : connection.getInputStream());
            if (code < 200 || code >= 300) throw new IOException("Google Drive error " + code);
            return reply;
        } finally {
            connection.disconnect();
        }
    }

    private static String enc(String value) throws IOException { return URLEncoder.encode(value, "UTF-8"); }

    private static MessageDigest digest() throws IOException {
        try { return MessageDigest.getInstance("SHA-256"); }
        catch (Exception missing) { throw new IOException("No digest"); }
    }

    // Never write to a shared folder or silently change accounts after reconnecting.
    String findFolder() throws IOException {
        String q = "name='" + FOLDER + "' and mimeType='application/vnd.google-apps.folder' and 'me' in owners and trashed=false";
        String found = call(FILES + "?spaces=drive&pageSize=10&fields=files(id,shared)&q=" + enc(q), "GET", null, null);
        try {
            JSONArray files = new JSONObject(found).getJSONArray("files");
            if (files.length() == 0) return null;
            if (files.length() != 1 || files.getJSONObject(0).getBoolean("shared")) throw new IOException("Choose a private folder");
            return files.getJSONObject(0).getString("id");
        } catch (org.json.JSONException malformed) { throw new IOException("Google Drive reply"); }
    }

    String folderForSave(String expected) throws IOException {
        String folder = findFolder();
        if (expected != null && !expected.equals(folder)) throw new IOException("Check the original Drive account and folder");
        if (folder != null) return folder;
        byte[] meta;
        try {
            meta = new JSONObject().put("name", FOLDER).put("mimeType", "application/vnd.google-apps.folder")
                .toString().getBytes(StandardCharsets.UTF_8);
        } catch (Exception malformed) { throw new IOException("Google Drive reply"); }
        String created = call(FILES + "?fields=id", "POST", "application/json; charset=UTF-8", meta);
        try { return new JSONObject(created).getString("id"); }
        catch (Exception malformed) { throw new IOException("Google Drive reply"); }
    }

    // A resumable session works for small copies and for recordings over Drive's 5 MB multipart guidance.
    // Keep the URL in memory only. A failed transfer leaves the last verified file in place for a fresh retry.
    static String uploadLocation(String location) throws IOException {
        if (location == null) throw new IOException("Missing upload location");
        URL url = new URL(location);
        if (!"https".equals(url.getProtocol()) || !"www.googleapis.com".equals(url.getAuthority())
            || !url.getPath().matches("/upload/drive/v3/files(/[A-Za-z0-9_-]+)?") || url.getRef() != null
            || url.getQuery() == null || !url.getQuery().matches("(.*&)?upload_id=[^&]+(&.*)?")) {
            throw new IOException("Invalid upload location");
        }
        return location;
    }

    private String upload(String id, byte[] metadata, byte[] data, BooleanSupplier unlocked) throws IOException {
        if (!unlocked.getAsBoolean()) throw new IOException("Locked");
        String path = id == null ? UPLOAD : UPLOAD + "/" + enc(id);
        HttpURLConnection start = open(path + "?uploadType=resumable&fields=id", id == null ? "POST" : "PATCH");
        String location;
        try {
            start.setRequestProperty("X-Upload-Content-Type", "application/octet-stream");
            start.setRequestProperty("X-Upload-Content-Length", Integer.toString(data.length));
            start.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
            start.setDoOutput(true);
            start.setFixedLengthStreamingMode(metadata.length);
            try (OutputStream out = start.getOutputStream()) { out.write(metadata); }
            int code = start.getResponseCode();
            if (code == 401) forgetToken();
            if (code != 200) throw new IOException("Google Drive error " + code);
            location = uploadLocation(start.getHeaderField("Location"));
        } finally { start.disconnect(); }
        if (!unlocked.getAsBoolean()) throw new IOException("Locked");
        String reply = call(location, "PUT", "application/octet-stream", data);
        try {
            String target = new JSONObject(reply).getString("id");
            if (!target.matches("[A-Za-z0-9_-]+") || (id != null && !id.equals(target))) throw new IOException("Unexpected upload result");
            return target;
        } catch (org.json.JSONException malformed) { throw new IOException("Google Drive reply"); }
    }

    String createFile(String folder, String name, byte[] data, BooleanSupplier unlocked) throws IOException {
        byte[] meta;
        try {
            meta = new JSONObject().put("name", name).put("mimeType", "application/octet-stream")
                .put("parents", new JSONArray().put(folder)).toString().getBytes(StandardCharsets.UTF_8);
        } catch (org.json.JSONException malformed) { throw new IOException("Google Drive reply"); }
        return upload(null, meta, data, unlocked);
    }

    void updateFile(String id, String folder, byte[] data, BooleanSupplier unlocked) throws IOException {
        String reply = call(FILES + "/" + enc(id) + "?fields=parents,shared,trashed,ownedByMe", "GET", null, null);
        try {
            JSONObject file = new JSONObject(reply);
            if (file.getBoolean("shared") || file.getBoolean("trashed") || !file.getBoolean("ownedByMe")
                || !folder.equals(file.getJSONArray("parents").getString(0))) throw new IOException("Backup is no longer private");
        } catch (org.json.JSONException malformed) { throw new IOException("Google Drive reply"); }
        upload(id, new byte[0], data, unlocked);
    }

    void deleteFile(String id) throws IOException { call(FILES + "/" + enc(id), "DELETE", null, null); }

    // Drive's checksum and what updateFile checks, without spaces; null when it does not answer.
    private String details(String id) throws IOException {
        HttpURLConnection connection = open(FILES + "/" + enc(id) + "?fields=sha256Checksum,trashed,shared,ownedByMe,parents", "GET");
        try {
            if (connection.getResponseCode() != 200) return null;
            return read(connection.getInputStream()).replaceAll("\\s", "");
        } finally {
            connection.disconnect();
        }
    }

    boolean matches(String id, String expected, String folder) throws IOException {
        String details = details(id);
        if (details != null) {
            // A copy updateFile would refuse is not there, although Drive may still serve its bytes.
            if (!details.contains("\"trashed\":false") || !details.contains("\"shared\":false")
                || !details.contains("\"ownedByMe\":true") || !details.contains("\"parents\":[\"" + folder + "\"")) return false;
            // Drive keeps a SHA-256 of what it stores, so our bytes need no download.
            String hex = String.format("%064x", new BigInteger(1, Base64.getDecoder().decode(expected)));
            if (details.toLowerCase(Locale.ROOT).contains("\"sha256checksum\":\"" + hex + "\"")) return true;
        }
        // Any other answer: read the file itself, which also handles a missing file and errors.
        HttpURLConnection connection = open(FILES + "/" + enc(id) + "?alt=media", "GET");
        try {
            int code = connection.getResponseCode();
            if (code == 404) return false;
            if (code == 401) { forgetToken(); throw new IOException("Reconnect Google Drive"); }
            if (code < 200 || code >= 300) throw new IOException("Google Drive error " + code);
            MessageDigest digest = digest();
            try (InputStream stream = connection.getInputStream()) {
                byte[] chunk = new byte[16384];
                int count;
                while ((count = stream.read(chunk)) != -1) digest.update(chunk, 0, count);
            }
            return expected.equals(Base64.getEncoder().encodeToString(digest.digest()));
        } finally {
            connection.disconnect();
        }
    }

    byte[] download(String id) throws IOException {
        HttpURLConnection connection = open(FILES + "/" + enc(id) + "?alt=media", "GET");
        try {
            int code = connection.getResponseCode();
            if (code == 401) { forgetToken(); throw new IOException("Reconnect Google Drive"); }
            if (code < 200 || code >= 300) throw new IOException("Google Drive error " + code);
            try (InputStream stream = connection.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] chunk = new byte[16384];
                int count;
                while ((count = stream.read(chunk)) != -1) out.write(chunk, 0, count);
                return out.toByteArray();
            }
        } finally {
            connection.disconnect();
        }
    }

    List<Backup> list() throws IOException {
        List<Backup> backups = new ArrayList<>();
        String folder = findFolder();
        if (folder == null) return backups;
        String q = "'" + folder + "' in parents and trashed=false";
        String reply = call(FILES + "?spaces=drive&pageSize=25&orderBy=modifiedTime%20desc&fields=files(id,name,size,modifiedTime)&q=" + enc(q), "GET", null, null);
        try {
            JSONArray files = new JSONObject(reply).getJSONArray("files");
            for (int index = 0; index < files.length(); index++) {
                JSONObject file = files.getJSONObject(index);
                String name = file.optString("name", "");
                if (!name.endsWith(".enc")) continue;
                backups.add(new Backup(file.getString("id"), name, file.optLong("size", 0), file.optString("modifiedTime", "")));
            }
        } catch (Exception malformed) { throw new IOException("Google Drive reply"); }
        return backups;
    }
}
