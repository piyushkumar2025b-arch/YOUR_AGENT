import React, { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { Play, Pause, Volume2, VolumeX, Radio, AlertCircle } from "lucide-react";
import { isLiveAudioStream, resolveWaveformAudioUrl } from "../../utils/mediaUrl";

interface WaveformVisualizerProps {
  audioUrl: string;
  waveColor?: string;
  progressColor?: string;
  height?: number;
  duration?: number;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  audioUrl,
  waveColor = "#4f46e5",
  progressColor = "#06b6d4",
  height = 64,
  duration
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [waveError, setWaveError] = useState<string | null>(null);

  const isLiveStream = isLiveAudioStream(audioUrl, duration);
  const proxiedAudioUrl = resolveWaveformAudioUrl(audioUrl);

  useEffect(() => {
    setWaveError(null);
    setIsPlaying(false);

    if (!containerRef.current || !proxiedAudioUrl || isLiveStream) {
      return;
    }

    let destroyed = false;
    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor,
      progressColor,
      height,
      barWidth: 2,
      barGap: 3,
      barRadius: 2,
      cursorColor: "#a855f7"
    });

    ws.on("play", () => !destroyed && setIsPlaying(true));
    ws.on("pause", () => !destroyed && setIsPlaying(false));
    ws.on("finish", () => !destroyed && setIsPlaying(false));
    ws.on("error", (err) => {
      if (!destroyed) {
        setIsPlaying(false);
        setWaveError(
          typeof err === "string"
            ? err
            : err?.message || "Waveform preview unavailable for this audio source."
        );
      }
    });

    Promise.resolve(ws.load(proxiedAudioUrl)).catch((err: any) => {
      if (!destroyed) {
        setWaveError(err?.message || "Unable to decode audio waveform.");
      }
    });

    wavesurferRef.current = ws;

    return () => {
      destroyed = true;
      wavesurferRef.current = null;
      try {
        ws.destroy();
      } catch {
        // Ignore teardown abort error
      }
    };
  }, [proxiedAudioUrl, isLiveStream, waveColor, progressColor, height]);

  const togglePlay = () => {
    if (wavesurferRef.current) {
      wavesurferRef.current.playPause();
    }
  };

  const toggleMute = () => {
    if (wavesurferRef.current) {
      const nextMute = !isMuted;
      wavesurferRef.current.setMuted(nextMute);
      setIsMuted(nextMute);
    }
  };

  if (isLiveStream) {
    return (
      <div className="w-full p-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-2.5 text-xs text-amber-500">
        <Radio className="w-4 h-4 shrink-0 animate-pulse" />
        <span className="font-semibold">Live radio stream active — waveform rendering skipped for continuous broadcast.</span>
      </div>
    );
  }

  return (
    <div className="w-full p-4 rounded-2xl border border-zinc-800 bg-zinc-900/90 flex flex-col gap-2.5 shadow-md">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!!waveError}
          className="p-2.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-40"
          aria-label={isPlaying ? "Pause waveform" : "Play waveform"}
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0" ref={containerRef} />

        <button
          type="button"
          onClick={toggleMute}
          disabled={!!waveError}
          className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer disabled:opacity-40"
          aria-label={isMuted ? "Unmute waveform" : "Mute waveform"}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
        </button>
      </div>
      {waveError && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-400">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{waveError}</span>
        </div>
      )}
    </div>
  );
};
