package com.sambath.aimusic;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

import androidx.browser.customtabs.CustomTabsIntent;

public final class MainActivity extends Activity {
    private static final Uri APP_URL =
            Uri.parse("https://sormsambrath38-sudo.github.io/Sambath-AI-Music-Frontend/");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            CustomTabsIntent customTabs = new CustomTabsIntent.Builder().build();
            customTabs.launchUrl(this, APP_URL);
            finish();
        } catch (ActivityNotFoundException | RuntimeException error) {
            try {
                Intent browserIntent = new Intent(Intent.ACTION_VIEW, APP_URL);
                startActivity(browserIntent);
                finish();
            } catch (ActivityNotFoundException | RuntimeException fallbackError) {
                Toast.makeText(this, "សូមដំឡើង ឬបើកកម្មវិធី Browser មុនសិន។", Toast.LENGTH_LONG).show();
                finish();
            }
        }
    }
}
