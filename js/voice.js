// Voice Note Recorder using Web Speech API (id-ID) + optional MediaRecorder audio playback + live level visualizer

export class VoiceNoteRecorder {
  constructor({ onTranscript, onLevel, onStart, onStop, onError }) {
    this.onTranscript = onTranscript || (() => {});
    this.onLevel = onLevel || (() => {});
    this.onStart = onStart || (() => {});
    this.onStop = onStop || (() => {});
    this.onError = onError || (() => {});

    this.isRecording = false;
    this.recognition = null;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.audioCtx = null;
    this.analyser = null;
    this.rafId = null;
    this.startTime = 0;
    this.finalTranscript = '';
    this.interimTranscript = '';
  }

  static isSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  async start() {
    if (this.isRecording) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.onError('Browser ini belum mendukung Web Speech API. Gunakan Chrome/Edge atau coba tombol Simulasi Voice Note.');
      return;
    }

    this.isRecording = true;
    this.finalTranscript = '';
    this.interimTranscript = '';
    this.audioChunks = [];
    this.startTime = Date.now();

    // 1. Setup SpeechRecognition (Indonesian)
    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;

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
        this.onError('Akses mikrofon ditolak. Izinkan mikrofon di browser atau pakai tombol Simulasi Voice Note.');
        this.cancel();
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        this.onError(`Kendala suara: ${event.error}`);
      }
    };

    this.recognition = recognition;

    // 2. Optional mic stream for live waveform & audio playback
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
      // SpeechRecognition can still attempt to run, or it will trigger not-allowed
    }

    try {
      recognition.start();
      this.onStart();
    } catch (err) {
      this.onError('Gagal memulai perekaman suara. Pastikan tidak sedang dipakai tab lain.');
      this.cancel();
    }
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
