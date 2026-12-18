"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  Loader2,
} from "lucide-react";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();

  if (!ytApiPromise) {
    ytApiPromise = new Promise<void>((resolve) => {
      const existingReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (existingReady) existingReady();
        resolve();
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
    });
  }

  return ytApiPromise;
}

export function extractYouTubeVideoId(url: string): string {
  if (!url) return "";
  try {
    if (url.includes("youtu.be/")) {
      return url.split("youtu.be/")[1]?.split(/[?&#/]/)[0] || "";
    }
    if (url.includes("watch?v=")) {
      return new URL(url).searchParams.get("v") || "";
    }
    if (url.includes("/shorts/")) {
      return url.split("/shorts/")[1]?.split(/[?&#/]/)[0] || "";
    }
    if (url.includes("/embed/")) {
      return url.split("/embed/")[1]?.split(/[?&#/]/)[0] || "";
    }
    return "";
  } catch {
    return "";
  }
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

interface CustomYouTubePlayerProps {
  url: string;
  title: string;
}

export function CustomYouTubePlayer({ url, title }: CustomYouTubePlayerProps) {
  const videoId = extractYouTubeVideoId(url);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSeekingRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isEnded, setIsEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const resetHideTimer = useCallback(
    (playingOverride?: boolean) => {
      setShowControls(true);
      if (hideControlsTimerRef.current) {
        clearTimeout(hideControlsTimerRef.current);
      }
      const playing = playingOverride !== undefined ? playingOverride : isPlaying;
      if (playing) {
        hideControlsTimerRef.current = setTimeout(() => {
          setShowControls(false);
        }, 3000);
      }
    },
    [isPlaying]
  );

  // Initialize / update YouTube player when videoId changes
  useEffect(() => {
    if (!videoId) return;

    let cancelled = false;
    setIsReady(false);
    setIsPlaying(false);
    setIsBuffering(true);
    setIsEnded(false);
    setCurrentTime(0);
    setDuration(0);
    setShowControls(true);

    loadYouTubeIframeAPI().then(() => {
      if (cancelled || !playerMountRef.current || !window.YT?.Player) return;

      // Destroy previous instance cleanly
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {}
        playerRef.current = null;
      }

      // Create fresh mount node inside playerMountRef so YT replaces only that child
      playerMountRef.current.innerHTML = "";
      const innerDiv = document.createElement("div");
      innerDiv.className = "w-full h-full";
      playerMountRef.current.appendChild(innerDiv);

      playerRef.current = new window.YT.Player(innerDiv, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        playerVars: {
          controls: 0,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          playsinline: 1,
          disablekb: 1,
          fs: 0,
          origin: typeof window !== "undefined" ? window.location.origin : undefined,
        },
        events: {
          onReady: (event: any) => {
            if (cancelled) return;
            const p = event.target;
            setIsReady(true);
            setIsBuffering(false);
            setDuration(p.getDuration?.() || 0);
            setVolume(p.getVolume?.() ?? 100);
            setIsMuted(Boolean(p.isMuted?.()));
            // Make sure iframe has pointer-events: none
            const iframe = p.getIframe?.();
            if (iframe) {
              iframe.style.width = "100%";
              iframe.style.height = "100%";
              iframe.style.pointerEvents = "none";
              iframe.setAttribute("tabindex", "-1");
            }
          },
          onStateChange: (event: any) => {
            if (cancelled) return;
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;
            const state = event.data;

            if (state === YTState.PLAYING) {
              setIsPlaying(true);
              setIsBuffering(false);
              setIsEnded(false);
              const d = event.target.getDuration?.();
              if (d) setDuration(d);
              resetHideTimer(true);
            } else if (state === YTState.PAUSED) {
              setIsPlaying(false);
              setIsBuffering(false);
              setShowControls(true);
              if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
            } else if (state === YTState.BUFFERING) {
              setIsBuffering(true);
            } else if (state === YTState.ENDED) {
              setIsPlaying(false);
              setIsBuffering(false);
              setIsEnded(true);
              setShowControls(true);
              if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {}
        playerRef.current = null;
      }
    };
  }, [videoId]);

  // Poll current playback time while playing
  useEffect(() => {
    if (!isReady) return;
    const interval = setInterval(() => {
      if (isSeekingRef.current || !playerRef.current) return;
      try {
        const time = playerRef.current.getCurrentTime?.();
        const dur = playerRef.current.getDuration?.();
        if (typeof time === "number") setCurrentTime(time);
        if (typeof dur === "number" && dur > 0) setDuration(dur);
      } catch {}
    }, 250);
    return () => clearInterval(interval);
  }, [isReady]);

  // Listen to native fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement;
      setIsFullscreen(Boolean(fsEl));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  const togglePlay = useCallback(() => {
    if (!playerRef.current || !isReady) return;
    if (isEnded) {
      playerRef.current.seekTo(0, true);
      playerRef.current.playVideo();
      setIsEnded(false);
      return;
    }
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
    resetHideTimer(!isPlaying);
  }, [isReady, isPlaying, isEnded, resetHideTimer]);

  const seekBy = useCallback(
    (delta: number) => {
      if (!playerRef.current || !isReady) return;
      const target = Math.max(0, Math.min(duration || 0, currentTime + delta));
      setCurrentTime(target);
      playerRef.current.seekTo(target, true);
      resetHideTimer();
    },
    [isReady, currentTime, duration, resetHideTimer]
  );

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    isSeekingRef.current = true;
    setCurrentTime(val);
  };

  const handleSeekCommit = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (playerRef.current && isReady) {
      playerRef.current.seekTo(val, true);
    }
    isSeekingRef.current = false;
    resetHideTimer();
  };

  const toggleMute = useCallback(() => {
    if (!playerRef.current || !isReady) return;
    if (isMuted || volume === 0) {
      playerRef.current.unMute();
      const restored = volume === 0 ? 70 : volume;
      playerRef.current.setVolume(restored);
      setVolume(restored);
      setIsMuted(false);
    } else {
      playerRef.current.mute();
      setIsMuted(true);
    }
    resetHideTimer();
  }, [isReady, isMuted, volume, resetHideTimer]);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setVolume(val);
    if (!playerRef.current || !isReady) return;
    playerRef.current.setVolume(val);
    if (val === 0) {
      playerRef.current.mute();
      setIsMuted(true);
    } else if (isMuted) {
      playerRef.current.unMute();
      setIsMuted(false);
    }
    resetHideTimer();
  };

  const cyclePlaybackRate = () => {
    if (!playerRef.current || !isReady) return;
    const idx = PLAYBACK_RATES.indexOf(playbackRate);
    const nextRate = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    playerRef.current.setPlaybackRate(nextRate);
    setPlaybackRate(nextRate);
    resetHideTimer();
  };

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current as any;
    if (!el) return;

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      return;
    }

    const fsEl = document.fullscreenElement || (document as any).webkitFullscreenElement;
    if (fsEl) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if ((document as any).webkitExitFullscreen) await (document as any).webkitExitFullscreen();
      } catch {
        setIsPseudoFullscreen(false);
      }
      return;
    }

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else {
        // Fallback for iOS Safari where div.requestFullscreen is unavailable
        setIsPseudoFullscreen(true);
      }
    } catch {
      setIsPseudoFullscreen(true);
    }
  }, [isPseudoFullscreen]);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const activeFullscreen = isFullscreen || isPseudoFullscreen;

  if (!videoId) {
    return (
      <div className="w-full aspect-video bg-zinc-900 rounded-xl flex items-center justify-center text-zinc-400 text-sm border border-zinc-800 mb-5 sm:mb-6">
        URL de vídeo inválida.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onMouseMove={() => resetHideTimer()}
      onMouseLeave={() => {
        if (isPlaying) setShowControls(false);
      }}
      onKeyDown={(e) => {
        if (e.key === " " || e.key.toLowerCase() === "k") {
          e.preventDefault();
          togglePlay();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          seekBy(5);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          seekBy(-5);
        } else if (e.key.toLowerCase() === "m") {
          e.preventDefault();
          toggleMute();
        } else if (e.key.toLowerCase() === "f") {
          e.preventDefault();
          toggleFullscreen();
        }
      }}
      className={
        isPseudoFullscreen
          ? "fixed inset-0 z-50 bg-black flex items-center justify-center select-none outline-none"
          : "w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-zinc-800 mb-5 sm:mb-6 relative select-none outline-none"
      }
    >
      {/* YouTube IFrame Mount (non-interactive so external YouTube links cannot be clicked) */}
      <div
        ref={playerMountRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Full protective click layer: blocks ALL YouTube links/overlays and toggles play/pause */}
      <div
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        className={`absolute inset-0 z-10 cursor-pointer transition-colors duration-200 ${
          !isPlaying || isEnded ? "bg-black/45 backdrop-blur-[1px]" : "bg-transparent"
        }`}
      />

      {/* Center Play / Loading Indicator */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        {isBuffering && isPlaying ? (
          <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-black/60 ring-1 ring-white/15 backdrop-blur-md">
            <Loader2 className="h-7 w-7 sm:h-8 sm:w-8 text-indigo-400 animate-spin" />
          </div>
        ) : (!isPlaying || isEnded) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={isEnded ? "Assistir novamente" : "Reproduzir vídeo"}
            className="pointer-events-auto flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-indigo-600/95 hover:bg-indigo-500 text-white shadow-2xl shadow-indigo-950/60 ring-4 ring-indigo-500/25 transition-transform active:scale-95"
          >
            {isEnded ? (
              <RotateCcw className="h-7 w-7 sm:h-8 sm:w-8" />
            ) : (
              <Play className="h-7 w-7 sm:h-8 sm:w-8 ml-1 fill-white" />
            )}
          </button>
        )}
      </div>

      {/* Top Subtle Lesson Title Bar (covers YouTube title visually when paused/hovering) */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 py-3 transition-opacity duration-200 ${
          showControls || !isPlaying ? "opacity-100" : "opacity-0"
        }`}
      >
        <p className="text-xs sm:text-sm font-medium text-zinc-100 truncate pr-8">
          {title}
        </p>
      </div>

      {/* Bottom Custom Controls Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-3 sm:px-4 pt-8 pb-2.5 sm:pb-3 transition-opacity duration-200 ${
          showControls || !isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Seek / Progress Slider */}
        <div className="relative flex items-center w-full mb-2 group/seek">
          <div className="w-full h-1.5 bg-zinc-700/80 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-[width] duration-100"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentTime}
            onChange={handleSeekChange}
            onMouseUp={handleSeekCommit}
            onTouchEnd={handleSeekCommit}
            onKeyUp={handleSeekCommit}
            aria-label="Progresso do vídeo"
            className="absolute inset-0 w-full h-5 -top-1.5 opacity-0 cursor-pointer"
          />
        </div>

        {/* Control Buttons Row */}
        <div className="flex items-center justify-between gap-2 text-zinc-100">
          {/* Left Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pausar" : "Reproduzir"}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 sm:h-5 sm:w-5 fill-white" />
              ) : (
                <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-white" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Voltar 10 segundos"
              title="-10s"
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-0.5 text-[11px] font-medium text-zinc-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden xs:inline sm:inline">10</span>
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Avançar 10 segundos"
              title="+10s"
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-0.5 text-[11px] font-medium text-zinc-300"
            >
              <RotateCw className="h-4 w-4" />
              <span className="hidden xs:inline sm:inline">10</span>
            </button>

            {/* Volume */}
            <div className="flex items-center gap-1.5 ml-0.5 sm:ml-1">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Ativar som" : "Silenciar"}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 sm:h-5 sm:w-5 text-red-400" />
                ) : (
                  <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                className="hidden sm:block w-20 accent-indigo-500 h-1 cursor-pointer"
              />
            </div>

            {/* Timestamp */}
            <span className="text-[11px] sm:text-xs font-mono text-zinc-300 ml-1 sm:ml-2 tabular-nums">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={cyclePlaybackRate}
              title="Velocidade de reprodução"
              className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] sm:text-xs font-semibold tabular-nums transition-colors"
            >
              {playbackRate}x
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={activeFullscreen ? "Sair da tela cheia" : "Tela cheia"}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              {activeFullscreen ? (
                <Minimize className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Maximize className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
