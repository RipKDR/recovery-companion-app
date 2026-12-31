package app.recoverycompanion;

import static org.junit.Assert.*;
import static org.junit.Assume.assumeTrue;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class DeviceProtectionTest {
    private final Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();

    @Test public void betaPackageKeepsAndroidBackupOff() {
        assertEquals("app.recoverycompanion.beta", app.getPackageName());
        assertEquals(0, app.getApplicationInfo().flags & ApplicationInfo.FLAG_ALLOW_BACKUP);
    }

    private static Button button(MainActivity screen, String label) {
        ArrayList<View> matches = new ArrayList<>();
        screen.getWindow().getDecorView().findViewsWithText(matches, label, View.FIND_VIEWS_WITH_TEXT);
        for (View view : matches) {
            if (view instanceof Button && view.isShown() && label.contentEquals(((Button) view).getText())) return (Button) view;
        }
        throw new AssertionError("Not visible: " + label);
    }

    private static void assertCovered(MainActivity screen) {
        assertTrue(screen.lockEnabled());
        assertFalse(screen.accessible());
        assertNotEquals(0, screen.getWindow().getAttributes().flags & WindowManager.LayoutParams.FLAG_SECURE);
        assertFalse(screen.getBridge().getConfig().isLoggingEnabled());
        assertFalse(screen.getBridge().getConfig().isWebContentsDebuggingEnabled());
        View web = screen.getBridge().getWebView();
        assertFalse(web.isShown());
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS, web.getImportantForAccessibility());
        assertTrue(button(screen, "Unlock").isEnabled());
    }

    @Test public void publicHelpAndBackNeverRevealTheMemberView() {
        // Opt in only in a fresh emulator fixture. Do not change an existing lock setting.
        assumeTrue("app.recoverycompanion.beta".equals(app.getPackageName()) && Build.MODEL.startsWith("sdk_gphone"));
        SharedPreferences lock = app.getSharedPreferences("device-lock", Context.MODE_PRIVATE);
        assumeTrue(!lock.contains("enabled"));
        assertTrue(lock.edit().putBoolean("enabled", true).commit());
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(screen -> {
                assertCovered(screen);
                button(screen, "Talk to someone").performClick();
                assertTrue(button(screen, "Open phone dialler").isEnabled());
                ArrayList<View> lines = new ArrayList<>();
                screen.getWindow().getDecorView().findViewsWithText(lines, "\n", View.FIND_VIEWS_WITH_TEXT);
                assertTrue("bundled support numbers", lines.stream().filter(v -> v instanceof Button && v.isShown()).count() >= 7);
                screen.getOnBackPressedDispatcher().onBackPressed();
                assertTrue(button(screen, "Talk to someone").isEnabled());
                assertCovered(screen);
            });
            scenario.recreate();
            scenario.onActivity(DeviceProtectionTest::assertCovered);
        } finally {
            assertTrue(lock.edit().remove("enabled").commit());
        }
    }

    @Test public void encryptedEnvelopeHasFreshIvAndRestorableBytes() throws Exception {
        byte[] key = new byte[32], salt = new byte[16];
        SecureRandom random = new SecureRandom();
        random.nextBytes(key);
        random.nextBytes(salt);
        SecretKeySpec fixture = new SecretKeySpec(key, "AES");
        byte[] record = "Synthetic entry — test only".getBytes(StandardCharsets.UTF_8);
        String previousIv = null;
        for (int i = 0; i < 2; i++) {
            JSONObject file = new JSONObject(new String(BackupFolder.encrypt(fixture, BackupFolder.encode(salt), record), StandardCharsets.UTF_8));
            assertEquals(1, file.getInt("version"));
            assertEquals(BackupFolder.encode(salt), file.getString("salt"));
            assertNotEquals(previousIv, file.getString("iv"));
            previousIv = file.getString("iv");
            Cipher reader = Cipher.getInstance("AES/GCM/NoPadding");
            reader.init(Cipher.DECRYPT_MODE, fixture, new GCMParameterSpec(128, Base64.decode(previousIv, Base64.NO_WRAP)));
            assertArrayEquals(record, reader.doFinal(Base64.decode(file.getString("data"), Base64.NO_WRAP)));
        }
    }
}
