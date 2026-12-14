import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import { blobToDataUrl } from '../utils/mediaHelpers';

interface VoiceRecorderProps {
  audioUrl?: string;
  onChange: (audioDataUrl: string | undefined) => void;
}

const MAX_RECORD_SECONDS = 25;

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ audioUrl, onChange }) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const cleanupAudioGraph = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    cleanupAudioGraph();
    setRecording(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      cleanupAudioGraph();
    };
  }, []);

  const startWaveformVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = requestAnimationFrame(draw);
          return;
        }
        const c2d = canvas.getContext('2d');
        if (!c2d) return;

        analyser.getByteFrequencyData(dataArray);
        const w = canvas.width;
        const h = canvas.height;
        c2d.clearRect(0, 0, w, h);

        const bars = 24;
        const gap = 4;
        const barW = Math.max(2, (w - gap * (bars - 1)) / bars);

        for (let i = 0; i < bars; i++) {
          const val = dataArray[i % bufferLength] / 255;
          const barH = Math.max(4, val * (h - 6));
          const x = i * (barW + gap);
          const y = (h - barH) / 2;

          c2d.fillStyle = val > 0.45 ? '#D4AF37' : 'rgba(212, 175, 55, 0.55)';
          c2d.beginPath();
          c2d.roundRect(x, y, barW, barH, 3);
          c2d.fill();
        }
        rafRef.current = requestAnimationFrame(draw);
      };

      draw();
    } catch {
      // Ignore if AudioContext unavailable
    }
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone recording is not supported in this browser. Upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        try {
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          const dataUrl = await blobToDataUrl(blob);
          onChange(dataUrl);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to process voice note.');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);
      startWaveformVisualizer(stream);

      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= MAX_RECORD_SECONDS) {
            stopRecording();
            return MAX_RECORD_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError('Microphone permission denied. You can still upload a short MP3, M4A, or WAV file.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);

    if (file.size > 320 * 1024) {
      setError('Please choose an audio clip under 320 KB (about 20–25 seconds).');
      return;
    }
    try {
      const dataUrl = await blobToDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load audio file.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            type="button"
            onClick={() => void startRecording()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/10 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-[#D4AF37]/60 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Mic className="w-4 h-4 text-[#D4AF37]" />
            <span>Record Voice Note</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8F1626] border border-white/20 text-xs sm:text-sm font-semibold text-[#F4F1EA] hover:bg-[#A81C2E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span className="tabular-nums">
              Stop Recording ({seconds}s / {MAX_RECORD_SECONDS}s)
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={recording}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/30 border border-white/10 text-xs sm:text-sm font-medium text-[#9FB0A9] hover:text-[#F4F1EA] hover:border-white/25 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <Upload className="w-4 h-4 text-[#D4AF37]" />
          <span>Upload Audio</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={(e) => void handleFileUpload(e)}
          className="hidden"
        />
      </div>

      {recording && (
        <div className="rounded-xl bg-black/35 border border-white/10 p-3.5 flex items-center justify-between gap-4">
          <canvas
            ref={canvasRef}
            width={240}
            height={38}
            className="flex-1 max-w-[260px] h-[38px]"
          />
          <span className="text-xs text-[#D4AF37] font-medium tabular-nums shrink-0">
            0:{seconds < 10 ? `0${seconds}` : seconds}
          </span>
        </div>
      )}

      {error && <p className="text-xs text-[#F2A3A3]">{error}</p>}

      {audioUrl && !recording && (
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-black/35 border border-white/10">
          <Volume2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <audio src={audioUrl} controls className="w-full h-8 accent-[#D4AF37]" />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="p-2 rounded-lg text-[#9FB0A9] hover:text-[#F2A3A3] hover:bg-[#8F1626]/25 transition-colors cursor-pointer"
            title="Remove voice note"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
