package com.sambath.aimusic;

import android.app.Activity;
import android.os.Bundle;
import android.net.Uri;
import android.content.pm.PackageManager;
import android.widget.Toast;

import androidx.browser.customtabs.CustomTabsIntent;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

/**
 * Minimal Trusted Web Activity launcher.
 *
 * The domain must publish a matching Digital Asset Links file for fullscreen
 * TWA verification. Until then, Android/Chrome may show browser UI.
 */
public final class MainActivity extends Activity {
    private static final Uri START_URL = Uri.parse(
        "https://sormsambrath38-sudo.github.io/Sambath-AI-Music-Frontend/"
    );

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        launchWebApp();
    }

    private void launchWebApp() {
        try {
            TrustedWebActivityIntentBuilder builder =
                new TrustedWebActivityIntentBuilder(START_URL);
            builder.build(null).launchTrustedWebActivity(this);
            finish();
        } catch (Exception error) {
            try {
                CustomTabsIntent fallback = new CustomTabsIntent.Builder().build();
                fallback.launchUrl(this, START_URL);
                finish();
            } catch (Exception fallbackError) {
                Toast.makeText(
                    this,
                    "សូមដំឡើង ឬបើក Google Chrome ដើម្បីប្រើ SAMBATH AI MUSIC",
                    Toast.LENGTH_LONG
                ).show();
                finish();
            }
        }
    }
}
