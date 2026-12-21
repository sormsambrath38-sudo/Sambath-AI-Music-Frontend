package com.sambath.aimusic;

import android.app.Activity;
import android.os.Bundle;
import android.content.ComponentName;
import android.net.Uri;
import android.widget.Toast;

import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

/**
 * Trusted Web Activity launcher.
 *
 * A real CustomTabsSession is required by AndroidX before a TWA can be built.
 * Fullscreen verification also requires the deployed origin's Digital Asset Links
 * file to contain the SHA-256 fingerprint of the installed APK's signing key.
 */
public final class MainActivity extends Activity {
    private static final Uri START_URL = Uri.parse(
        "https://sormsambrath38-sudo.github.io/Sambath-AI-Music-Frontend/"
    );

    private boolean launchHandled = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        bindBrowserAndLaunch();
    }

    private void bindBrowserAndLaunch() {
        String browserPackage = CustomTabsClient.getPackageName(this, null);
        if (browserPackage == null) {
            launchFallback();
            return;
        }

        boolean bound = CustomTabsClient.bindCustomTabsService(
            this,
            browserPackage,
            new CustomTabsServiceConnection() {
                @Override
                public void onCustomTabsServiceConnected(
                    ComponentName componentName,
                    CustomTabsClient client
                ) {
                    try {
                        client.warmup(0L);
                        CustomTabsSession session = client.newSession(null);
                        if (session == null) {
                            launchFallback();
                            return;
                        }

                        new TrustedWebActivityIntentBuilder(START_URL)
                            .build(session)
                            .launchTrustedWebActivity(MainActivity.this);
                        launchHandled = true;
                        finish();
                    } catch (Exception error) {
                        launchFallback();
                    }
                }

                @Override
                public void onServiceDisconnected(ComponentName componentName) {
                    if (!launchHandled) launchFallback();
                }
            }
        );

        if (!bound) launchFallback();
    }

    private void launchFallback() {
        if (launchHandled || isFinishing()) return;
        launchHandled = true;
        try {
            new CustomTabsIntent.Builder()
                .build()
                .launchUrl(this, START_URL);
        } catch (Exception error) {
            Toast.makeText(
                this,
                "សូមដំឡើង ឬបើក Google Chrome ដើម្បីប្រើ SAMBATH AI MUSIC",
                Toast.LENGTH_LONG
            ).show();
        }
        finish();
    }
}
