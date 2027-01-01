package app.recoverycompanion;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.DocumentsContract;
import android.security.keystore.KeyProperties;
import android.security.keystore.KeyProtection;
import android.util.Base64;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.UUID;
import java.util.function.BooleanSupplier;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;

/** Two rotating .enc files in one explicitly granted folder, or in the member's own Google Drive. */
final class BackupFolder {
    static final int GRANTS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String ALIAS = "companion.backup.v1";
    static final String FOLDER = "folder";
    static final String DRIVE = "drive";
    private final SharedPreferences prefs;
    private final ContentResolver resolver;
    private final BooleanSupplier unlocked;
    private final GoogleDrive drive = new GoogleDrive();
    private byte[] lastSnapshot;

    BackupFolder(Context context, BooleanSupplier unlocked) {
        prefs = context.getSharedPreferences("backup-folder", Context.MODE_PRIVATE);
        resolver = context.getContentResolver();
        this.unlocked = unlocked;
    }

    GoogleDrive drive() { return drive; }

    String kind() { return prefs.getString("kind", prefs.contains("tree") ? FOLDER : ""); }
    boolean enabled() { return !kind().isEmpty(); }
    boolean wantsDrive() { return DRIVE.equals(kind()); }
    boolean failed() { return prefs.getBoolean("failed", false); }
    long lastSaved() { return prefs.getLong("saved", 0); }

    private static KeyStore keyStore() throws Exception {
        KeyStore keys = KeyStore.getInstance("AndroidKeyStore");
        keys.load(null);
        return keys;
    }

    static String encode(byte[] data) { return Base64.encodeToString(data, Base64.NO_WRAP); }

    private void requireAccess() throws IOException {
        if (!unlocked.getAsBoolean()) throw new IOException("Locked");
    }

    synchronized void enable(Uri tree, String salt, String rawKey, String data) throws Exception {
        requireAccess();
        if (enabled() || tree == null || !DocumentsContract.isTreeUri(tree) || !"content".equals(tree.getScheme())) throw new IOException("Choose a folder");
        start(FOLDER, tree, salt, rawKey, data);
    }

    synchronized void enableDrive(String salt, String rawKey, String data) throws Exception {
        requireAccess();
        if (enabled()) throw new IOException("Already on");
        if (!drive.connected()) throw new IOException("Connect Google Drive first");
        start(DRIVE, null, salt, rawKey, data);
    }

    private void start(String kind, Uri tree, String salt, String rawKey, String data) throws Exception {
        if (Base64.decode(salt, Base64.NO_WRAP).length != 16) throw new IOException("Invalid salt");
        byte[] key = Base64.decode(rawKey, Base64.NO_WRAP);
        try {
            if (key.length != 32) throw new IOException("Invalid key");
            if (tree != null) resolver.takePersistableUriPermission(tree, GRANTS);
            KeyProtection.Builder protection = new KeyProtection.Builder(KeyProperties.PURPOSE_ENCRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE);
            if (Build.VERSION.SDK_INT >= 35) protection.setUnlockedDeviceRequired(true);
            keyStore().setEntry(ALIAS, new KeyStore.SecretKeyEntry(new SecretKeySpec(key, "AES")), protection.build());
            write(kind, tree, salt, data);
        } catch (Exception error) {
            prefs.edit().clear().commit();
            if (tree != null) release(tree);
            keyStore().deleteEntry(ALIAS);
            throw error;
        } finally {
            Arrays.fill(key, (byte) 0);
        }
    }

    synchronized void save(String data) throws Exception {
        requireAccess();
        String kind = kind();
        if (kind.isEmpty()) throw new IOException("Not configured");
        try {
            write(kind, FOLDER.equals(kind) ? Uri.parse(prefs.getString("tree", "")) : null, prefs.getString("salt", ""), data);
        } catch (Exception error) {
            prefs.edit().putBoolean("failed", true).apply();
            throw error;
        }
    }

    // Same format as export.ts. Android generates a new GCM nonce on every init, including retries.
    static byte[] encrypt(SecretKey key, String salt, byte[] plaintext) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        return new JSONObject().put("version", 1).put("salt", salt).put("iv", encode(cipher.getIV()))
            .put("data", encode(cipher.doFinal(plaintext))).toString().getBytes(StandardCharsets.UTF_8);
    }

    private void write(String kind, Uri tree, String salt, String data) throws Exception {
        requireAccess();
        boolean onDrive = DRIVE.equals(kind);
        String folder = null;
        if (onDrive) {
            String expected = prefs.getString("driveFolder", null);
            if (enabled() && expected == null) throw new IOException("Choose Google Drive again");
            folder = drive.folderForSave(expected);
        }
        String current = prefs.getString("current", null);
        String previous = prefs.getString("previous", null);
        String checksum = prefs.getString("checksum", null);
        boolean good = current != null && matches(kind, current, checksum, folder);
        byte[] plaintext = data.getBytes(StandardCharsets.UTF_8);
        byte[] snapshot;
        byte[] envelope;
        try {
            snapshot = MessageDigest.getInstance("SHA-256").digest(plaintext);
            if (good && !failed() && Arrays.equals(snapshot, lastSnapshot)) return;
            SecretKey key = (SecretKey) keyStore().getKey(ALIAS, null);
            envelope = encrypt(key, salt, plaintext);
        } finally {
            Arrays.fill(plaintext, (byte) 0);
        }
        requireAccess();
        // Reuse an older file only if both files still match. Other documents are never touched.
        String olderChecksum = prefs.getString("olderChecksum", null);
        boolean olderGood = previous != null && !previous.equals(current) && matches(kind, previous, olderChecksum, folder);
        boolean reuse = good && olderGood;
        requireAccess();
        String name = "copy-" + UUID.randomUUID() + ".enc";
        String target;
        if (reuse) {
            target = previous;
        } else if (onDrive) {
            target = drive.createFile(folder, name, envelope, unlocked);
        } else {
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
            Uri created = DocumentsContract.createDocument(resolver, parent, "application/octet-stream", name);
            if (created == null || !tree.getAuthority().equals(created.getAuthority())) throw new IOException("No safe destination");
            target = created.toString();
        }
        if (target == null || target.equals(current) || (!reuse && target.equals(previous))) throw new IOException("No safe destination");
        String digest = encode(MessageDigest.getInstance("SHA-256").digest(envelope));
        try {
            requireAccess();
            // Drive already holds the bytes after a fresh create; every other case writes now.
            if (!(onDrive && !reuse)) {
                if (onDrive) drive.updateFile(target, folder, envelope, unlocked);
                else putLocal(Uri.parse(target), envelope);
            }
            if (!matches(kind, target, digest, folder)) throw new IOException("File verification failed");
        } catch (Exception error) {
            // Clean up only a new, unverified file from this attempt. Never delete either known slot.
            if (!reuse) {
                try { discard(kind, target); }
                catch (Exception cleanup) { error.addSuppressed(cleanup); }
            }
            throw error;
        }
        SharedPreferences.Editor record = prefs.edit().putString("kind", kind).putString("salt", salt)
            .putString("previous", good ? current : olderGood ? previous : null)
            .putString("olderChecksum", good ? checksum : olderGood ? olderChecksum : null)
            .putString("current", target).putString("checksum", digest)
            .putLong("saved", System.currentTimeMillis()).putBoolean("failed", false);
        if (tree != null) record.putString("tree", tree.toString());
        if (onDrive) record.putString("driveFolder", folder);
        if (!record.commit()) throw new IOException("Cannot record backup");
        lastSnapshot = snapshot;
    }

    private void putLocal(Uri target, byte[] envelope) throws Exception {
        try (OutputStream stream = resolver.openOutputStream(target, "wt")) {
            if (stream == null) throw new IOException("Cannot open");
            stream.write(envelope);
        }
    }

    private boolean matches(String kind, String id, String expected, String folder) throws Exception {
        if (expected == null) return false;
        if (DRIVE.equals(kind)) return drive.matches(id, expected, folder);
        return matchesLocal(Uri.parse(id), expected);
    }

    private void discard(String kind, String id) throws Exception {
        if (DRIVE.equals(kind)) drive.deleteFile(id);
        else DocumentsContract.deleteDocument(resolver, Uri.parse(id));
    }

    private boolean matchesLocal(Uri uri, String expected) throws Exception {
        try (InputStream stream = resolver.openInputStream(uri)) {
            if (stream == null) return false;
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] chunk = new byte[16384];
            int count;
            while ((count = stream.read(chunk)) != -1) digest.update(chunk, 0, count);
            return expected.equals(encode(digest.digest()));
        } catch (java.io.FileNotFoundException | IllegalArgumentException missing) {
            return false;
        }
    }

    private void release(Uri tree) {
        try { resolver.releasePersistableUriPermission(tree, GRANTS); }
        catch (SecurityException alreadyRevoked) { /* No access left to release. */ }
    }

    synchronized void disable() throws Exception {
        String kind = kind();
        if (kind.isEmpty()) return;
        keyStore().deleteEntry(ALIAS);
        if (FOLDER.equals(kind)) {
            String uri = prefs.getString("tree", null);
            if (uri != null) release(Uri.parse(uri));
        }
        lastSnapshot = null;
        if (!prefs.edit().clear().commit()) throw new IOException("Cannot record change");
    }
}
