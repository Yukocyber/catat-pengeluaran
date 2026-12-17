package id.catatsuara.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.util.ArrayList;

public class MainActivity extends AppCompatActivity {
    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_PERMISSIONS = 1002;
    private static final int REQ_VOICE_INTENT = 1003;
    private static final int REQ_VOICE_PERMISSION = 1004;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingWebPermission;
    private SpeechRecognizer speechRecognizer;
    private boolean isNativeListening = false;
    private long voiceStartMs = 0L;
    private String lastPartialText = "";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        // Request microphone permission upfront for smooth Voice Note recording
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.RECORD_AUDIO},
                    REQ_PERMISSIONS
            );
        }

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        // Expose Native Android Speech-to-Text bridge to JS (window.AndroidVoice)
        webView.addJavascriptInterface(new NativeVoiceBridge(), "AndroidVoice");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO)
                            == PackageManager.PERMISSION_GRANTED) {
                        request.grant(request.getResources());
                    } else {
                        pendingWebPermission = request;
                        ActivityCompat.requestPermissions(
                                MainActivity.this,
                                new String[]{Manifest.permission.RECORD_AUDIO, Manifest.permission.CAMERA},
                                REQ_PERMISSIONS
                        );
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, REQ_FILE_CHOOSER);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        // Load bundled offline Catat Pengeluaran app over secure https://appassets.androidplatform.net origin
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
    }

    private void emitVoiceEvent(String eventType, String text, float level, int durationSec, String errorMsg) {
        runOnUiThread(() -> {
            if (webView == null) return;
            try {
                JSONObject payload = new JSONObject();
                payload.put("type", eventType);
                if (text != null) payload.put("text", text);
                payload.put("level", level);
                payload.put("durationSec", durationSec);
                if (errorMsg != null) payload.put("error", errorMsg);
                String js = "window.__onNativeVoiceEvent && window.__onNativeVoiceEvent(" + payload.toString() + ");";
                webView.evaluateJavascript(js, null);
            } catch (Exception ignored) {
            }
        });
    }

    private Intent buildSpeechIntent() {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "id-ID");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "id-ID");
        intent.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, "id-ID");
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Ucapkan transaksi (misal: beli kopi 25 ribu qris)");
        return intent;
    }

    private void startNativeSpeechInternal() {
        runOnUiThread(() -> {
            if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{Manifest.permission.RECORD_AUDIO},
                        REQ_VOICE_PERMISSION
                );
                return;
            }

            voiceStartMs = System.currentTimeMillis();
            lastPartialText = "";

            if (SpeechRecognizer.isRecognitionAvailable(MainActivity.this)) {
                try {
                    if (speechRecognizer != null) {
                        speechRecognizer.destroy();
                        speechRecognizer = null;
                    }
                    speechRecognizer = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                    speechRecognizer.setRecognitionListener(new RecognitionListener() {
                        @Override
                        public void onReadyForSpeech(Bundle params) {
                            isNativeListening = true;
                            emitVoiceEvent("start", "", 0.2f, 0, null);
                        }

                        @Override
                        public void onBeginningOfSpeech() {}

                        @Override
                        public void onRmsChanged(float rmsdB) {
                            float normalized = Math.max(0.12f, Math.min(1.0f, (rmsdB + 2f) / 12f));
                            emitVoiceEvent("level", null, normalized, 0, null);
                        }

                        @Override
                        public void onBufferReceived(byte[] buffer) {}

                        @Override
                        public void onEndOfSpeech() {}

                        @Override
                        public void onError(int error) {
                            isNativeListening = false;
                            int dur = Math.max(1, (int) Math.round((System.currentTimeMillis() - voiceStartMs) / 1000.0));
                            if (!lastPartialText.isEmpty()) {
                                emitVoiceEvent("result", lastPartialText, 0f, dur, null);
                                return;
                            }
                            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                                emitVoiceEvent("error", "", 0f, dur, "Suara belum terdengar jelas, coba bicara lebih dekat ke mikrofon.");
                            } else if (error == SpeechRecognizer.ERROR_CLIENT) {
                                emitVoiceEvent("cancel", "", 0f, 0, null);
                            } else {
                                // Fallback to system voice dialog if background recognizer fails
                                launchVoiceIntentFallback();
                            }
                        }

                        @Override
                        public void onResults(Bundle results) {
                            isNativeListening = false;
                            int dur = Math.max(1, (int) Math.round((System.currentTimeMillis() - voiceStartMs) / 1000.0));
                            ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                            String finalText = (matches != null && !matches.isEmpty()) ? matches.get(0) : lastPartialText;
                            emitVoiceEvent("result", finalText != null ? finalText : "", 0f, dur, null);
                        }

                        @Override
                        public void onPartialResults(Bundle partialResults) {
                            ArrayList<String> partial = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                            if (partial != null && !partial.isEmpty()) {
                                lastPartialText = partial.get(0);
                                emitVoiceEvent("partial", lastPartialText, 0.5f, 0, null);
                            }
                        }

                        @Override
                        public void onEvent(int eventType, Bundle params) {}
                    });

                    speechRecognizer.startListening(buildSpeechIntent());
                    return;
                } catch (Exception ignored) {
                    // Fall through to RecognizerIntent popup
                }
            }

            launchVoiceIntentFallback();
        });
    }

    private void launchVoiceIntentFallback() {
        try {
            emitVoiceEvent("start", "", 0.3f, 0, null);
            startActivityForResult(buildSpeechIntent(), REQ_VOICE_INTENT);
        } catch (Exception e) {
            emitVoiceEvent("error", "", 0f, 0, "Layanan pengenalan suara Google tidak tersedia di HP ini. Gunakan chat atau tombol Tes Suara.");
        }
    }

    private class NativeVoiceBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public void startListening() {
            startNativeSpeechInternal();
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(() -> {
                if (speechRecognizer != null && isNativeListening) {
                    speechRecognizer.stopListening();
                }
            });
        }

        @JavascriptInterface
        public void cancelListening() {
            runOnUiThread(() -> {
                isNativeListening = false;
                if (speechRecognizer != null) {
                    speechRecognizer.cancel();
                }
                emitVoiceEvent("cancel", "", 0f, 0, null);
            });
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;

        if (requestCode == REQ_VOICE_PERMISSION) {
            if (granted) {
                startNativeSpeechInternal();
            } else {
                emitVoiceEvent("error", "", 0f, 0, "Izin mikrofon ditolak. Aktifkan izin mikrofon di Pengaturan HP untuk memakai Voice Note.");
            }
            return;
        }

        if (requestCode == REQ_PERMISSIONS && pendingWebPermission != null) {
            if (granted) {
                pendingWebPermission.grant(pendingWebPermission.getResources());
            } else {
                pendingWebPermission.deny();
            }
            pendingWebPermission = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (requestCode == REQ_VOICE_INTENT) {
            int dur = Math.max(1, (int) Math.round((System.currentTimeMillis() - voiceStartMs) / 1000.0));
            if (resultCode == Activity.RESULT_OK && data != null) {
                ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                emitVoiceEvent("result", text, 0f, dur, null);
            } else {
                emitVoiceEvent("cancel", "", 0f, 0, null);
            }
            return;
        }

        if (requestCode == REQ_FILE_CHOOSER && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                String dataString = data.getDataString();
                if (dataString != null) {
                    results = new Uri[]{Uri.parse(dataString)};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    protected void onDestroy() {
        if (speechRecognizer != null) {
            speechRecognizer.destroy();
            speechRecognizer = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
