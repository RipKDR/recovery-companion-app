package app.recoverycompanion;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import java.util.Collections;
import java.util.List;
import java.util.function.Consumer;

@CapacitorPlugin(name = "DeviceProtection")
public class DeviceProtectionPlugin extends Plugin {
    private BackupFolder backups;
    private volatile Uri choice;
    private volatile int generation;

    private MainActivity screen() { return (MainActivity) getActivity(); }

    @Override public void load() {
        backups = new BackupFolder(getContext(), () -> screen().accessible());
    }

    @PluginMethod public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("secure", screen().secure());
        result.put("lockEnabled", screen().lockEnabled());
        result.put("locked", !screen().accessible());
        result.put("enabled", backups.enabled());
        result.put("lastSaved", backups.lastSaved());
        result.put("failed", backups.failed());
        result.put("destination", backups.kind());
        result.put("driveAvailable", GoogleDrive.available(getContext()));
        result.put("driveConnected", backups.drive().connected());
        result.put("lockAvailable", true);
        result.put("folderAvailable", true);
        call.resolve(result);
    }

    @PluginMethod public void setLock(PluginCall call) {
        Boolean next = call.getBoolean("enabled");
        if (next == null) { call.reject("Choose a lock setting"); return; }
        screen().runOnUiThread(() -> screen().setLock(next, call));
    }

    // Only this no-argument call can pass through Android's saved activity state.
    @PluginMethod public void chooseFolder(PluginCall call) {
        screen().runOnUiThread(() -> {
            if (!screen().accessible() || backups.enabled()) { call.reject("Not available"); return; }
            choice = null;
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
                .addFlags(BackupFolder.GRANTS | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
            try { startActivityForResult(call, intent, "folderChosen"); }
            catch (RuntimeException error) { call.reject("Folder picker unavailable"); }
        });
    }

    @ActivityCallback private void folderChosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent intent = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || intent == null) { call.reject("Cancelled", "CANCELLED"); return; }
        Uri uri = intent.getData();
        if (uri == null || !DocumentsContract.isTreeUri(uri) || (intent.getFlags() & BackupFolder.GRANTS) != BackupFolder.GRANTS) {
            call.reject("Choose a writable folder");
            return;
        }
        choice = uri;
        call.resolve();
    }

    // Keep token changes and file operations on the same serial Capacitor queue.
    private void withDriveToken(Runnable success, Consumer<String> failure, boolean mayAsk) {
        Activity activity = getActivity();
        if (activity == null || !screen().accessible()) { failure.accept("LOCKED"); return; }
        AuthorizationRequest request = AuthorizationRequest.builder()
            .setRequestedScopes(Collections.singletonList(new Scope(GoogleDrive.SCOPE)))
            .build();
        var client = Identity.getAuthorizationClient(activity);
        Consumer<AuthorizationResult> accept = result -> {
            String token = result.getAccessToken();
            if (token == null || token.isEmpty() || !result.getGrantedScopes().contains(GoogleDrive.SCOPE)) {
                failure.accept("CONSENT"); return;
            }
            getBridge().execute(() -> {
                backups.drive().acceptToken(token);
                success.run();
            });
        };
        client.authorize(request).addOnSuccessListener(result -> {
            if (!result.hasResolution()) { accept.accept(result); return; }
            PendingIntent consent = result.getPendingIntent();
            if (!mayAsk || consent == null) { failure.accept("CONSENT"); return; }
            screen().authorizeDrive(consent, returned -> {
                if (returned == null) { failure.accept("ERROR"); return; }
                if (returned.getResultCode() == Activity.RESULT_CANCELED) { failure.accept("CANCELLED"); return; }
                if (returned.getResultCode() != Activity.RESULT_OK || returned.getData() == null) { failure.accept("ERROR"); return; }
                try { accept.accept(client.getAuthorizationResultFromIntent(returned.getData())); }
                catch (ApiException error) { failure.accept("ERROR"); }
            });
        }).addOnFailureListener(error -> failure.accept("ERROR"));
    }

    @PluginMethod public void connectDrive(PluginCall call) {
        if (!screen().accessible()) { call.reject("Locked"); return; }
        if (!GoogleDrive.available(getContext())) { call.reject("Google Play services needed for Google Drive"); return; }
        // Only a real cancel stays quiet; anything else shows the Settings problem text.
        choice = null;
        screen().runOnUiThread(() -> withDriveToken(() -> call.resolve(),
            reason -> call.reject("Not connected", "CANCELLED".equals(reason) ? "CANCELLED" : null), true));
    }

    @PluginMethod public void listDriveBackups(PluginCall call) {
        if (!screen().accessible()) { call.reject("Locked"); return; }
        if (!GoogleDrive.available(getContext())) { call.reject("Google Play services needed for Google Drive"); return; }
        Runnable load = () -> {
            try {
                List<GoogleDrive.Backup> files = backups.drive().list();
                JSArray rows = new JSArray();
                for (GoogleDrive.Backup file : files) {
                    JSObject row = new JSObject();
                    row.put("id", file.id);
                    row.put("name", file.name);
                    row.put("size", file.size);
                    row.put("modified", file.modified);
                    rows.put(row);
                }
                JSObject result = new JSObject();
                result.put("backups", rows);
                call.resolve(result);
            } catch (Exception error) { call.reject("Could not reach Google Drive"); }
        };
        // Browsing must never launch a second account prompt or choose a different account.
        if (!backups.drive().connected()) { call.reject("Reconnect Google Drive"); return; }
        load.run();
    }

    @PluginMethod public void readDriveBackup(PluginCall call) {
        String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]+")) { call.reject("Choose a backup"); return; }
        if (!screen().accessible()) { call.reject("Locked"); return; }
        if (!GoogleDrive.available(getContext())) { call.reject("Google Play services needed for Google Drive"); return; }
        Runnable load = () -> {
            try {
                byte[] bytes = backups.drive().download(id);
                JSObject result = new JSObject();
                result.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP));
                call.resolve(result);
            } catch (Exception error) { call.reject("Could not reach Google Drive"); }
        };
        // Browsing must never launch a second account prompt or choose a different account.
        if (!backups.drive().connected()) { call.reject("Reconnect Google Drive"); return; }
        load.run();
    }

    @PluginMethod public void configure(PluginCall call) {
        try {
            // Fail closed if a different native build could log plugin arguments.
            if (getBridge().getConfig().isLoggingEnabled()) throw new IllegalStateException();
            String salt = call.getString("salt");
            String key = call.getString("key");
            String data = call.getString("data");
            // Never infer cloud consent from a missing folder, or reuse a picker left by a cancelled sheet.
            String destination = call.getString("destination");
            Uri selected = choice;
            choice = null;
            if (BackupFolder.DRIVE.equals(destination)) backups.enableDrive(salt, key, data);
            else if (BackupFolder.FOLDER.equals(destination) && selected != null) backups.enable(selected, salt, key, data);
            else { call.reject("Choose a backup destination"); return; }
            call.resolve();
        } catch (Exception error) { call.reject("Could not verify backup"); }
    }

    @PluginMethod public void writeBackup(PluginCall call) {
        if (getBridge().getConfig().isLoggingEnabled()) { call.reject("Could not verify backup"); return; }
        if (backups.wantsDrive() && !backups.drive().connected() && screen().accessible()) {
            // The member can disable Drive while Play services is renewing the grant.
            int request = generation;
            screen().runOnUiThread(() -> withDriveToken(
                () -> {
                    if (generation == request && backups.wantsDrive()) save(call);
                    else call.reject("Backup destination changed");
                },
                reason -> call.reject("Reconnect Google Drive"),
                false));
            return;
        }
        save(call);
    }

    private void save(PluginCall call) {
        try {
            backups.save(call.getString("data"));
            call.resolve();
        } catch (Exception error) { call.reject("Could not verify backup"); }
    }

    @PluginMethod public void disableBackups(PluginCall call) {
        if (!screen().accessible()) { call.reject("Locked"); return; }
        choice = null;
        generation++;
        try {
            backups.disable();
            backups.drive().forgetToken();
            call.resolve();
        } catch (Exception error) { call.reject("Could not stop backups"); }
    }
}
