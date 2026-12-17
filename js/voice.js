// Voice Note Recorder:
// 1. Native Android APK bridge (window.AndroidVoice -> Android SpeechRecognizer / RecognizerIntent)
// 2. Mobile Browser Web Speech API (exclusive mic access, no getUserMedia contention, continuous=false)
// 3. Desktop Browser Web Speech API + MediaRecorder playback + live AudioContext waveform

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

function hasNativeAndroidVoice() {
  return Boolean(window.AndroidVoice && typeof window.AndroidVoice.startListening === 'function');
}

export class VoiceNoteRecorder {
  constructor({ onTranscript, onLevel, onStart, onStop, onError }) {
    this.onTranscript = onTranscript || (() => {});
    this.onLevel = onLevel || (() => {});
    this.onStart = onStart || (() => {});
    this.onStop = onStop || (() => {});
    this.onError = onError || (() => {});

    this.isRecording = false;
    this.usingNativeBridge = false;
    this.recognition = null;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.audioCtx = null;
    this.analyser = null;
    this.rafId = null;
    this.mobileWaveTimer = null;
    this.startTime = 0;
    this.finalTranscript = '';
    this.interimTranscript = '';
    this._stoppedManually = false;

    // Register global callback for Native Android SpeechRecognizer bridge
    window.__onNativeVoiceEvent = (evt) => this._handleNativeEvent(evt);
  }

  static isSupported() {
    return hasNativeAndroidVoice() || Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  _handleNativeEvent(evt) {
    if (!evt || !this.usingNativeBridge) return;
    if (evt.type === 'start') {
      this.isRecording = true;
      this.onStart();
    } else if (evt.type === 'level') {
      this.onLevel(Number(evt.level) || 0.25);
    } else if (evt.type === 'partial') {
      this.interimTranscript = evt.text || '';
      this.onTranscript(this.interimTranscript, false);
    } else if (evt.type === 'result') {
      this.isRecording = false;
      this.usingNativeBridge = false;
      const text = (evt.text || this.interimTranscript || '').trim();
      const durationSec = Math.max(1, Number(evt.durationSec) || Math.round((Date.now() - this.startTime) / 1000));
      this.onStop({ transcript: text, durationSec, audioUrl: null });
    } else if (evt.type === 'cancel') {
      this.isRecording = false;
      this.usingNativeBridge = false;
      this.onStop({ transcript: '', durationSec: 0, audioUrl: null, cancelled: true });
    } else if (evt.type === 'error') {
      this.isRecording = false;
      this.usingNativeBridge = false;
      this.onError(evt.error || 'Suara belum terdengar jelas, coba lagi.');
      this.onStop({ transcript: '', durationSec: 0, audioUrl: null, cancelled: true });
    }
  }

  async start() {
    if (this.isRecording) return;

    this.finalTranscript = '';
    this.interimTranscript = '';
    this.audioChunks = [];
    this.startTime = Date.now();
    this._stoppedManually = false;

    // 1. Native Android APK path (uses real Android SpeechRecognizer)
    if (hasNativeAndroidVoice()) {
      this.usingNativeBridge = true;
      this.isRecording = true;
      try {
        window.AndroidVoice.startListening();
      } catch {
        this.usingNativeBridge = false;
        this.isRecording = false;
        this.onError('Gagal memulai pengenalan suara Android.');
      }
      return;
    }

    // 2. Browser Web Speech API path
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.onError('Browser ini belum mendukung perekaman suara. Gunakan Chrome/Edge atau tombol Tes Suara.');
      return;
    }

    const mobile = isMobileDevice();
    this.isRecording = true;

    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    // Critical on Android Chrome: continuous=false prevents silent/dropped speech bugs
    recognition.continuous = !mobile;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalText += res[0].transcript + ' ';
        } else {
          interim += res[0].transcript;
        }
      }
      this.finalTranscript = finalText.trim();
      this.interimTranscript = interim.trim();
      const combined = [this.finalTranscript, this.interimTranscript].filter(Boolean).join(' ');
      this.onTranscript(combined, false);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.onError('Akses mikrofon ditolak. Izinkan mikrofon di browser HP kamu.');
        this.cancel();
      } else if (event.error === 'audio-capture') {
        this.onError('Mikrofon sedang dipakai aplikasi lain atau tidak terdeteksi.');
        this.cancel();
      } else if (event.error === 'no-speech') {
        this.onError('Suara belum terdengar, coba bicara lebih dekat ke mikrofon.');
        this.cancel();
      } else if (event.error !== 'aborted') {
        this.onError(`Kendala suara: ${event.error}`);
      }
    };

    recognition.onend = () => {
      // On mobile (continuous=false), SpeechRecognition auto-ends when user pauses speaking
      if (this.isRecording && !this._stoppedManually) {
        this.stop();
      }
    };

    this.recognition = recognition;

    // IMPORTANT: On mobile browsers, NEVER open getUserMedia/MediaRecorder alongside SpeechRecognition
    // because Android locks the microphone to a single client, making SpeechRecognition hear nothing!
    if (mobile) {
      this._startSimulatedMobileWave();
    } else {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          this._startAnalyser(this.stream);
          if (typeof MediaRecorder !== 'undefined') {
            this.mediaRecorder = new MediaRecorder(this.stream);
            this.mediaRecorder.ondataavailable = (e) => {
              if (e.data && e.data.size > 0) this.audioChunks.push(e.data);
            };
            this.mediaRecorder.start();
          }
        }
      } catch {
        // Proceed with SpeechRecognition even if MediaRecorder stream isn't granted
      }
    }

    try {
      recognition.start();
      this.onStart();
    } catch {
      this.onError('Gagal memulai perekaman suara. Pastikan mikrofon tidak dipakai tab lain.');
      this.cancel();
    }
  }

  _startSimulatedMobileWave() {
    clearInterval(this.mobileWaveTimer);
    this.mobileWaveTimer = setInterval(() => {
      if (!this.isRecording) return;
      this.onLevel(0.25 + Math.random() * 0.6);
    }, 140);
  }

  _startAnalyser(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      source.connect(this.analyser);
      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      const tick = () => {
        if (!this.isRecording || !this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length / 255;
        this.onLevel(avg);
        this.rafId = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Ignore visualizer failures
    }
  }

  stop() {
    if (!this.isRecording) return;

    if (this.usingNativeBridge && hasNativeAndroidVoice()) {
      try {
        window.AndroidVoice.stopListening();
      } catch {}
      return;
    }

    this._stoppedManually = true;
    this.isRecording = false;
    const durationSec = Math.max(1, Math.round((Date.now() - this.startTime) / 1000));
    const transcript = [this.finalTranscript, this.interimTranscript].filter(Boolean).join(' ').trim();

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
      this.recognition = null;
    }

    const finalize = (audioUrl = null) => {
      this._cleanupMedia();
      this.onStop({ transcript, durationSec, audioUrl });
    };

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        const url = blob.size > 0 ? URL.createObjectURL(blob) : null;
        finalize(url);
      };
      try {
        this.mediaRecorder.stop();
      } catch {
        finalize(null);
      }
    } else {
      finalize(null);
    }
  }

  cancel() {
    if (this.usingNativeBridge && hasNativeAndroidVoice()) {
      this.isRecording = false;
      this.usingNativeBridge = false;
      try {
        window.AndroidVoice.cancelListening();
      } catch {}
      return;
    }

    this._stoppedManually = true;
    this.isRecording = false;
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {}
      this.recognition = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {}
    }
    this._cleanupMedia();
    this.onStop({ transcript: '', durationSec: 0, audioUrl: null, cancelled: true });
  }

  _cleanupMedia() {
    clearInterval(this.mobileWaveTimer);
    this.mobileWaveTimer = null;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
  }
}
