package com.regajabbar.rstudio;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "RStudioNative")
public class RStudioNativePlugin extends Plugin implements TextToSpeech.OnInitListener {
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private final ConcurrentHashMap<String, SynthRequest> pendingSynth = new ConcurrentHashMap<>();

    private static class SynthRequest {
        final PluginCall call;
        final File outFile;

        SynthRequest(PluginCall call, File outFile) {
            this.call = call;
            this.outFile = outFile;
        }
    }

    @Override
    public void load() {
        super.load();
        initTts();
    }

    private void initTts() {
        try {
            tts = new TextToSpeech(getContext().getApplicationContext(), this);
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {}

                @Override
                public void onDone(String utteranceId) {
                    SynthRequest req = pendingSynth.remove(utteranceId);
                    if (req == null) return;
                    try {
                        byte[] bytes = readFileBytes(req.outFile);
                        req.outFile.delete();
                        if (bytes.length < 44) {
                            req.call.reject("Generated WAV audio was empty");
                            return;
                        }
                        String b64 = Base64.encodeToString(bytes, Base64.NO_WRAP);
                        JSObject res = new JSObject();
                        res.put("base64", b64);
                        res.put("mimeType", "audio/wav");
                        req.call.resolve(res);
                    } catch (Exception ex) {
                        req.outFile.delete();
                        req.call.reject("Failed to read synthesized WAV: " + ex.getMessage());
                    }
                }

                @Override
                public void onError(String utteranceId) {
                    onError(utteranceId, -1);
                }

                @Override
                public void onError(String utteranceId, int errorCode) {
                    SynthRequest req = pendingSynth.remove(utteranceId);
                    if (req != null) {
                        req.outFile.delete();
                        req.call.reject("Native TTS synthesis failed with code " + errorCode);
                    }
                }
            });
        } catch (Exception ignored) {
            ttsReady = false;
        }
    }

    @Override
    public void onInit(int status) {
        ttsReady = (status == TextToSpeech.SUCCESS);
        if (ttsReady && tts != null) {
            tts.setLanguage(Locale.US);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        ttsReady = false;
        super.handleOnDestroy();
    }

    private void configureVoice(String languageCode, String voiceName, float rate, float pitch) {
        if (tts == null || !ttsReady) return;
        float safeRate = Math.max(0.5f, Math.min(2.0f, rate));
        float safePitch = Math.max(0.5f, Math.min(2.0f, pitch));
        tts.setSpeechRate(safeRate);
        tts.setPitch(safePitch);

        Set<Voice> voices = null;
        try {
            voices = tts.getVoices();
        } catch (Exception ignored) {}

        if (voiceName != null && !voiceName.isEmpty() && voices != null) {
            for (Voice v : voices) {
                if (v.getName().equals(voiceName) && !v.isNetworkConnectionRequired()) {
                    tts.setVoice(v);
                    return;
                }
            }
            for (Voice v : voices) {
                if (v.getName().equals(voiceName)) {
                    tts.setVoice(v);
                    return;
                }
            }
        }

        if (languageCode != null && !languageCode.isEmpty()) {
            Locale target = Locale.forLanguageTag(languageCode.equals("ckb") ? "ku" : languageCode);
            if (voices != null) {
                for (Voice v : voices) {
                    if (!v.isNetworkConnectionRequired() && v.getLocale() != null
                            && v.getLocale().getLanguage().equalsIgnoreCase(target.getLanguage())) {
                        tts.setVoice(v);
                        return;
                    }
                }
            }
            int res = tts.setLanguage(target);
            if ((res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) && voices != null) {
                for (Voice v : voices) {
                    if (v.getLocale() != null && v.getLocale().getLanguage().equalsIgnoreCase(target.getLanguage())) {
                        tts.setVoice(v);
                        return;
                    }
                }
            }
        }
    }

    @PluginMethod
    public void getNativeVoices(PluginCall call) {
        JSArray list = new JSArray();
        if (tts != null && ttsReady) {
            try {
                Set<Voice> voiceSet = tts.getVoices();
                if (voiceSet != null) {
                    List<Voice> sorted = new ArrayList<>(voiceSet);
                    Collections.sort(sorted, (a, b) -> {
                        int netCmp = Boolean.compare(a.isNetworkConnectionRequired(), b.isNetworkConnectionRequired());
                        if (netCmp != 0) return netCmp;
                        int qualCmp = Integer.compare(b.getQuality(), a.getQuality());
                        if (qualCmp != 0) return qualCmp;
                        return a.getName().compareToIgnoreCase(b.getName());
                    });
                    for (Voice v : sorted) {
                        JSObject obj = new JSObject();
                        obj.put("name", v.getName());
                        Locale loc = v.getLocale();
                        obj.put("locale", loc != null ? loc.toLanguageTag() : "en-US");
                        obj.put("languageName", loc != null ? loc.getDisplayName() : "English");
                        obj.put("quality", v.getQuality());
                        obj.put("requiresNetwork", v.isNetworkConnectionRequired());
                        list.put(obj);
                    }
                }
            } catch (Exception ignored) {}
        }
        JSObject result = new JSObject();
        result.put("available", ttsReady);
        result.put("voices", list);
        call.resolve(result);
    }

    @PluginMethod
    public void speakPreview(PluginCall call) {
        if (!ttsReady || tts == null) {
            call.reject("Android TTS engine not ready");
            return;
        }
        String text = call.getString("text", "");
        String language = call.getString("language", "en-US");
        String voiceName = call.getString("voiceName", "");
        Float rate = call.getFloat("rate", 1.0f);
        Float pitch = call.getFloat("pitch", 1.0f);

        configureVoice(language, voiceName, rate != null ? rate : 1.0f, pitch != null ? pitch : 1.0f);
        String utteranceId = "preview_" + UUID.randomUUID().toString();
        Bundle params = new Bundle();
        params.putString(TextToSpeech.Engine.KEY_FEATURE_NETWORK_SYNTHESIS, "false");
        int status = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
        if (status == TextToSpeech.SUCCESS) {
            JSObject res = new JSObject();
            res.put("started", true);
            call.resolve(res);
        } else {
            call.reject("Could not start Android TTS preview");
        }
    }

    @PluginMethod
    public void stopPreview(PluginCall call) {
        if (tts != null) {
            tts.stop();
        }
        call.resolve();
    }

    @PluginMethod
    public void synthesizeToWav(PluginCall call) {
        if (!ttsReady || tts == null) {
            call.reject("Android TTS engine not ready");
            return;
        }
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            call.reject("Text is empty");
            return;
        }
        String language = call.getString("language", "en-US");
        String voiceName = call.getString("voiceName", "");
        Float rate = call.getFloat("rate", 1.0f);
        Float pitch = call.getFloat("pitch", 1.0f);

        configureVoice(language, voiceName, rate != null ? rate : 1.0f, pitch != null ? pitch : 1.0f);

        try {
            File outDir = new File(getContext().getCacheDir(), "tts_synth");
            if (!outDir.exists()) outDir.mkdirs();
            File outFile = new File(outDir, "tts_" + UUID.randomUUID().toString() + ".wav");
            String utteranceId = "synth_" + UUID.randomUUID().toString();
            pendingSynth.put(utteranceId, new SynthRequest(call, outFile));

            Bundle params = new Bundle();
            params.putString(TextToSpeech.Engine.KEY_FEATURE_NETWORK_SYNTHESIS, "false");
            int res = tts.synthesizeToFile(text, params, outFile, utteranceId);
            if (res != TextToSpeech.SUCCESS) {
                pendingSynth.remove(utteranceId);
                outFile.delete();
                call.reject("synthesizeToFile returned error");
            }
        } catch (Exception ex) {
            call.reject("Native synthesis error: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void saveFileToDownloads(PluginCall call) {
        String base64 = call.getString("base64");
        String fileName = call.getString("fileName", "rstudio_export.webm");
        String mimeType = call.getString("mimeType", "video/webm");
        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing base64 payload");
            return;
        }

        try {
            int commaIdx = base64.indexOf(',');
            String rawB64 = commaIdx >= 0 ? base64.substring(commaIdx + 1) : base64;
            byte[] bytes = Base64.decode(rawB64, Base64.DEFAULT);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/RStudio");
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);

                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("MediaStore insert failed");
                    return;
                }
                try (OutputStream os = resolver.openOutputStream(uri)) {
                    if (os != null) os.write(bytes);
                }
                values.clear();
                values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                resolver.update(uri, values, null, null);

                JSObject res = new JSObject();
                res.put("saved", true);
                res.put("path", "Downloads/RStudio/" + fileName);
                res.put("uri", uri.toString());
                call.resolve(res);
            } else {
                File dir = new File(
                    Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                    "RStudio"
                );
                if (!dir.exists()) dir.mkdirs();
                File outFile = new File(dir, fileName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
                MediaScannerConnection.scanFile(
                    getContext(),
                    new String[] { outFile.getAbsolutePath() },
                    new String[] { mimeType },
                    null
                );
                JSObject res = new JSObject();
                res.put("saved", true);
                res.put("path", outFile.getAbsolutePath());
                res.put("uri", Uri.fromFile(outFile).toString());
                call.resolve(res);
            }
        } catch (Exception ex) {
            call.reject("Could not save to Downloads: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String base64 = call.getString("base64");
        String fileName = call.getString("fileName", "rstudio_export.webm");
        String mimeType = call.getString("mimeType", "video/webm");
        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing base64 payload");
            return;
        }
        try {
            int commaIdx = base64.indexOf(',');
            String rawB64 = commaIdx >= 0 ? base64.substring(commaIdx + 1) : base64;
            byte[] bytes = Base64.decode(rawB64, Base64.DEFAULT);

            File cacheDir = new File(getContext().getCacheDir(), "exports");
            if (!cacheDir.exists()) cacheDir.mkdirs();
            File tempFile = new File(cacheDir, fileName);
            try (FileOutputStream fos = new FileOutputStream(tempFile)) {
                fos.write(bytes);
            }

            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                tempFile
            );
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType(mimeType);
            intent.putExtra(Intent.EXTRA_STREAM, contentUri);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(intent, "Share from RStudio");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);

            JSObject res = new JSObject();
            res.put("shared", true);
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Share failed: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || (!url.startsWith("https://") && !url.startsWith("http://"))) {
            call.reject("Invalid URL");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Could not open URL: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void writeAppStateJson(PluginCall call) {
        String key = call.getString("key", "");
        String json = call.getString("json", "");
        if (key == null || key.trim().isEmpty() || json == null) {
            call.reject("Missing key or json");
            return;
        }
        String safeKey = key.replaceAll("[^a-zA-Z0-9._-]", "_");
        try {
            File stateDir = new File(getContext().getFilesDir(), "rstudio_state");
            if (!stateDir.exists()) stateDir.mkdirs();
            File tmpFile = new File(stateDir, safeKey + ".tmp");
            File targetFile = new File(stateDir, safeKey + ".json");
            try (FileOutputStream fos = new FileOutputStream(tmpFile, false)) {
                fos.write(json.getBytes(StandardCharsets.UTF_8));
                fos.getFD().sync();
            }
            if (targetFile.exists()) {
                targetFile.delete();
            }
            if (!tmpFile.renameTo(targetFile)) {
                try (FileOutputStream fos = new FileOutputStream(targetFile, false)) {
                    fos.write(json.getBytes(StandardCharsets.UTF_8));
                    fos.getFD().sync();
                }
                tmpFile.delete();
            }
            JSObject res = new JSObject();
            res.put("saved", true);
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Failed to persist state: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void readAppStateJson(PluginCall call) {
        String key = call.getString("key", "");
        if (key == null || key.trim().isEmpty()) {
            call.reject("Missing key");
            return;
        }
        String safeKey = key.replaceAll("[^a-zA-Z0-9._-]", "_");
        try {
            File stateDir = new File(getContext().getFilesDir(), "rstudio_state");
            File targetFile = new File(stateDir, safeKey + ".json");
            JSObject res = new JSObject();
            if (!targetFile.exists()) {
                res.put("exists", false);
                res.put("json", "");
                call.resolve(res);
                return;
            }
            byte[] bytes = readFileBytes(targetFile);
            res.put("exists", true);
            res.put("json", new String(bytes, StandardCharsets.UTF_8));
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Failed to read state: " + ex.getMessage());
        }
    }

    private static byte[] readFileBytes(File file) throws Exception {
        try (FileInputStream fis = new FileInputStream(file);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = fis.read(buf)) != -1) {
                bos.write(buf, 0, len);
            }
            return bos.toByteArray();
        }
    }
}
