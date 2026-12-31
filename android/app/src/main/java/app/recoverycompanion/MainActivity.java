package app.recoverycompanion;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.text.Html;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.activity.result.IntentSenderRequest;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginCall;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends BridgeActivity {
    private SharedPreferences settings;
    private volatile boolean locked = true;
    private volatile boolean foreground;
    private ScrollView cover;
    private LinearLayout help;
    private TextView status;
    private Button unlock;
    private Button talk;
    private boolean confirmedCredential;
    private CancellationSignal prompt;
    private PluginCall change;
    private boolean enable;
    private final ActivityResultLauncher<Intent> credential = registerForActivityResult(
        new ActivityResultContracts.StartActivityForResult(), result -> {
            // API 26–29 returns the system credential activity result just before onResume.
            if (prompt == null) return;
            if (!foreground && result.getResultCode() == Activity.RESULT_OK) confirmedCredential = true;
            else finishPrompt(prompt, result.getResultCode() == Activity.RESULT_OK);
        });
    private java.util.function.Consumer<androidx.activity.result.ActivityResult> driveConsent;
    private final ActivityResultLauncher<IntentSenderRequest> driveAuth = registerForActivityResult(
        new ActivityResultContracts.StartIntentSenderForResult(), result -> {
            java.util.function.Consumer<androidx.activity.result.ActivityResult> done = driveConsent;
            driveConsent = null;
            if (done != null) done.accept(result);
        });
    private final OnBackPressedCallback lockedBack = new OnBackPressedCallback(false) {
        @Override public void handleOnBackPressed() {
            if (help.getVisibility() == View.VISIBLE) closeHelp();
            else moveTaskToBack(true);
        }
    };

    @Override protected void onCreate(Bundle savedInstanceState) {
        settings = getSharedPreferences("device-lock", MODE_PRIVATE);
        if (lockEnabled()) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        registerPlugin(DeviceProtectionPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher().addCallback(this, lockedBack);
        if (bridge == null) return;
        if (lockEnabled()) conceal();
        else locked = false;
    }

    boolean lockEnabled() { return settings.getBoolean("enabled", false); }
    boolean secure() { return getSystemService(KeyguardManager.class).isDeviceSecure(); }
    boolean accessible() { return foreground && !locked && !getSystemService(KeyguardManager.class).isDeviceLocked(); }

    @Override public void onPause() {
        foreground = false;
        if (bridge != null && lockEnabled()) conceal();
        super.onPause();
    }

    @Override public void onResume() {
        foreground = true;
        super.onResume();
        if (confirmedCredential) {
            confirmedCredential = false;
            finishPrompt(prompt, true);
        }
        if (locked && status != null) status.setText(secure()
            ? "Use your phone’s screen lock to continue."
            : "Set a screen lock in Android Settings to open your writing again.");
    }

    @Override public void onDestroy() {
        if (prompt != null) prompt.cancel();
        prompt = null;
        change = null;
        super.onDestroy();
    }

    // A native cover also hides WebView dialogs, the keyboard and accessibility descendants.
    private void conceal() {
        locked = true;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        View web = bridge.getWebView();
        web.clearFocus();
        web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        web.setVisibility(View.INVISIBLE);
        if (cover == null) buildCover();
        cover.setVisibility(View.VISIBLE);
        closeHelp();
        lockedBack.setEnabled(true);
        unlock.requestFocus();
        WindowCompat.getInsetsController(getWindow(), cover).hide(WindowInsetsCompat.Type.ime());
    }

    private void closeHelp() {
        help.setVisibility(View.GONE);
        talk.setText("Talk to someone");
        cover.scrollTo(0, 0);
    }

    private void reveal() {
        locked = false;
        if (cover != null) cover.setVisibility(View.GONE);
        lockedBack.setEnabled(false);
        View web = bridge.getWebView();
        web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        web.setVisibility(View.VISIBLE);
        if (lockEnabled()) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        bridge.triggerWindowJSEvent("rcDeviceUnlocked");
    }

    // Use the result of the account the member chose, not a second authorization request.
    void authorizeDrive(android.app.PendingIntent consent, java.util.function.Consumer<androidx.activity.result.ActivityResult> done) {
        if (!accessible() || driveConsent != null) { done.accept(null); return; }
        driveConsent = done;
        try { driveAuth.launch(new IntentSenderRequest.Builder(consent.getIntentSender()).build()); }
        catch (RuntimeException error) {
            driveConsent = null;
            done.accept(null);
        }
    }

    // Only Android can confirm a change. There is no unlock method on the JavaScript bridge.
    void setLock(boolean enabled, PluginCall call) {
        if (!accessible() || prompt != null || !secure()) {
            call.reject("Screen lock unavailable");
            return;
        }
        change = call;
        enable = enabled;
        authenticate();
    }

    @SuppressWarnings("deprecation")
    private void authenticate() {
        if (prompt != null) return;
        CancellationSignal request = new CancellationSignal();
        prompt = request;
        String title = change == null ? "Unlock" : enable ? "Turn on app lock" : "Turn off app lock";
        try {
            if (!secure()) { finishPrompt(request, false); return; }
            if (Build.VERSION.SDK_INT >= 30) {
                new BiometricPrompt.Builder(this).setTitle(title)
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build().authenticate(request, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            finishPrompt(request, true);
                        }
                        @Override public void onAuthenticationError(int error, CharSequence message) {
                            finishPrompt(request, false);
                        }
                    });
            } else {
                Intent intent = getSystemService(KeyguardManager.class).createConfirmDeviceCredentialIntent(title, null);
                if (intent == null) finishPrompt(request, false);
                else credential.launch(intent);
            }
        } catch (RuntimeException error) {
            finishPrompt(request, false);
        }
    }

    private void finishPrompt(CancellationSignal request, boolean success) {
        if (request == null || request != prompt || isDestroyed() || isFinishing()) return;
        prompt = null;
        PluginCall call = change;
        change = null;
        if (!success || !foreground || !secure() || getSystemService(KeyguardManager.class).isDeviceLocked()) {
            if (call != null) call.reject("Not confirmed", "CANCELLED");
            if (status != null) status.setText(secure() ? "Still locked. Try again or talk to someone." : "Set a screen lock in Android Settings first.");
            return;
        }
        if (call != null && !settings.edit().putBoolean("enabled", enable).commit()) {
            settings.edit().putBoolean("enabled", true).apply();
            conceal();
            call.reject("Could not save lock setting");
            return;
        }
        reveal();
        if (call != null) call.resolve();
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    private Button action(LinearLayout parent, String label, boolean primary) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setTextSize(17);
        button.setTextColor(primary ? 0xff181816 : 0xfffaf8f4);
        button.setMinHeight(dp(52));
        button.setPadding(dp(16), dp(12), dp(16), dp(12));
        GradientDrawable background = new GradientDrawable();
        background.setCornerRadius(dp(24));
        background.setColor(primary ? 0xfffaf8f4 : 0xff30302e);
        button.setBackground(new android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(0x40999999), background, null));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.topMargin = dp(12);
        parent.addView(button, params);
        return button;
    }

    private void buildCover() {
        cover = new ScrollView(this);
        cover.setFillViewport(true);
        cover.setBackgroundColor(0xff171715);
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setGravity(Gravity.CENTER_VERTICAL);
        ViewCompat.setOnApplyWindowInsetsListener(cover, (view, insets) -> {
            androidx.core.graphics.Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            body.setPadding(bars.left + dp(24), bars.top + dp(24), bars.right + dp(24), bars.bottom + dp(24));
            return insets;
        });
        TextView title = new TextView(this);
        title.setText("App locked");
        title.setTypeface(Typeface.SERIF);
        title.setTextSize(36);
        title.setTextColor(Color.WHITE);
        ViewCompat.setAccessibilityHeading(title, true);
        body.addView(title);
        status = new TextView(this);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        status.setTextColor(0xffd1d0cd);
        status.setTextSize(17);
        status.setPadding(0, dp(6), 0, dp(16));
        body.addView(status);
        unlock = action(body, "Unlock", true);
        unlock.setOnClickListener(view -> authenticate());
        talk = action(body, "Talk to someone", false);
        help = new LinearLayout(this);
        help.setOrientation(LinearLayout.VERTICAL);
        body.addView(help);
        talk.setOnClickListener(view -> {
            if (help.getChildCount() == 0) populateHelp();
            if (help.getVisibility() == View.VISIBLE) { closeHelp(); return; }
            help.setVisibility(View.VISIBLE);
            talk.setText("Close help");
            help.post(() -> { if (help.isShown()) cover.scrollTo(0, talk.getTop()); });
        });
        cover.addView(body);
        addContentView(cover, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ViewCompat.requestApplyInsets(cover);
    }

    // Only static public numbers from the same bundled fallback as the website, never saved contacts.
    private void populateHelp() {
        TextView note = new TextView(this);
        note.setText("In immediate danger, call local emergency services. Choose a number for where you are. Calls may appear in your history.");
        note.setTextColor(0xfff4f1eb);
        note.setTextSize(17);
        note.setPadding(0, dp(18), 0, 0);
        help.addView(note);
        Pattern line = Pattern.compile("<a href=\"(tel:[0-9]+)\">([^<]+)<strong>([0-9 ]+)</strong>([^<]*)</a>");
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(getAssets().open("public/index.html"), StandardCharsets.UTF_8))) {
            String row;
            while ((row = reader.readLine()) != null) {
                Matcher match = line.matcher(row);
                while (match.find()) {
                    Uri uri = Uri.parse(match.group(1));
                    String caption = Html.fromHtml(match.group(2), Html.FROM_HTML_MODE_LEGACY).toString();
                    action(help, caption + "\n" + match.group(3) + "\n" + match.group(4), false).setOnClickListener(v -> dial(uri, note));
                }
            }
        } catch (IOException ignored) { /* A dialler is still available if the bundle is damaged. */ }
        action(help, "Open phone dialler", false).setOnClickListener(v -> dial(null, note));
    }

    private void dial(Uri number, TextView note) {
        try { startActivity(new Intent(Intent.ACTION_DIAL, number)); }
        catch (android.content.ActivityNotFoundException ex) { note.setText("This device cannot open the phone app."); }
    }
}
