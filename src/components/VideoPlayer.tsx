import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Heart,
  RefreshCw,
  SkipBack,
  SkipForward,
  AlertCircle,
  Radio,
  Tv
} from 'lucide-react';
import { Channel, EpgProgram } from '../types/tv';
import { getCurrentAndNextProgram } from '../utils/epgParser';

interface VideoPlayerProps {
  channel: Channel | null;
  epgPrograms?: EpgProgram[];
  isFavorite: boolean;
  onToggleFavorite: (channelId: string) => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  defaultVolume: number;
  bufferSizeSeconds: number;
  epgTimeFormat: '12h' | '24h';
  onOpenAddPlaylist: () => void;
  onLoadDemo: () => void;
}

function formatTime(ms: number, format: '12h' | '24h'): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: format === '12h'
  });
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  epgPrograms,
  isFavorite,
  onToggleFavorite,
  onPrevChannel,
  onNextChannel,
  defaultVolume,
  bufferSizeSeconds,
  epgTimeFormat,
  onOpenAddPlaylist,
  onLoadDemo
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(defaultVolume);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resolution, setResolution] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);

  const hideTimerRef = useRef<number | null>(null);

  const resetHideTimer = () => {
    setShowControls(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3200);
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel) return;

    setErrorMsg(null);
    setResolution(null);
    setIsLoading(true);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const url = channel.url;
    const isHls =
      url.toLowerCase().includes('.m3u8') ||
      url.toLowerCase().includes('m3u8') ||
      channel.contentType === 'live';

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        maxBufferLength: bufferSizeSeconds,
        maxMaxBufferLength: Math.max(bufferSizeSeconds * 2, 60)
      });
      hlsRef.current = hls;

      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        video.volume = isMuted ? 0 : volume;
        video.play().catch(() => {
          // Autoplay may wait for user click
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        const level = hls.levels[data.level];
        if (level && level.height) {
          setResolution(`${level.height}p`);
        }
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setErrorMsg('Stream network error. The channel may be offline or blocked.');
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
            return;
          } else {
            setErrorMsg('Unable to play this stream format.');
          }
          setIsLoading(false);
        }
      });
    } else {
      video.src = url;
      video.volume = isMuted ? 0 : volume;
      video.play().catch(() => {});
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel, reloadNonce, bufferSizeSeconds]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = isMuted ? 0 : volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await containerRef.current.requestFullscreen();
    }
  };

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore PiP errors
    }
  };

  const { current, next, progressPct } = getCurrentAndNextProgram(epgPrograms);

  if (!channel) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#06080d] p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 flex items-center justify-center mb-5">
          <Tv className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">Welcome to Playz TV</h2>
        <p className="text-sm text-slate-400 max-w-md mb-6">
          Select a channel from the list, or add your M3U / M3U8 playlist or Xtream Codes account to start watching Live TV and VOD.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenAddPlaylist}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
          >
            Add Playlist / Xtream
          </button>
          <button
            onClick={onLoadDemo}
            className="px-4 py-2 rounded-lg bg-[#161b29] hover:bg-[#1e2538] border border-[#2a334d] text-slate-200 text-sm font-medium transition-colors"
          >
            Load Demo Channels
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onDoubleClick={toggleFullscreen}
      className="relative flex-1 bg-black flex flex-col justify-center overflow-hidden group"
    >
      <video
        ref={videoRef}
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          if (!hlsRef.current) {
            setErrorMsg('Failed to load video stream.');
          }
        }}
        className="w-full h-full object-contain bg-black"
        playsInline
      />

      {/* Loading Spinner */}
      {isLoading && !errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/30">
          <div className="flex flex-col items-center gap-2">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <span className="text-xs text-slate-300 font-medium">Connecting stream...</span>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6">
          <div className="max-w-sm text-center bg-[#111520] border border-red-500/30 rounded-xl p-5">
            <AlertCircle className="w-9 h-9 text-red-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-white mb-1">{channel.name}</p>
            <p className="text-xs text-slate-400 mb-4">{errorMsg}</p>
            <button
              onClick={() => setReloadNonce((n) => n + 1)}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Stream
            </button>
          </div>
        </div>
      )}

      {/* Top Overlay: Channel Info */}
      <div
        className={`absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent transition-opacity duration-300 pointer-events-none ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {channel.logo ? (
              <img
                src={channel.logo}
                alt=""
                className="w-10 h-10 rounded-lg object-contain bg-white/10 p-1"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-sm font-bold text-indigo-300">
                {channel.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white drop-shadow">{channel.name}</h2>
                {channel.contentType === 'live' && (
                  <span className="px-1.5 py-0.5 rounded bg-red-600 text-[10px] font-bold uppercase tracking-wider text-white inline-flex items-center gap-1">
                    <Radio className="w-2.5 h-2.5" /> Live
                  </span>
                )}
                {resolution && (
                  <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-semibold text-cyan-300">
                    {resolution}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">{channel.group}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls & EPG Bar */}
      <div
        className={`absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* EPG Current / Next */}
        {current && (
          <div className="mb-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-white truncate">
                Now: {current.title}
              </span>
              <span className="text-slate-400 shrink-0 ml-2">
                {formatTime(current.start, epgTimeFormat)} – {formatTime(current.end, epgTimeFormat)}
              </span>
            </div>
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mb-1">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {next && (
              <p className="text-[11px] text-slate-400 truncate">
                Up next: {next.title} ({formatTime(next.start, epgTimeFormat)})
              </p>
            )}
          </div>
        )}

        {/* Playback Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={onPrevChannel}
              className="p-2 rounded-lg hover:bg-white/15 text-slate-200 transition-colors"
              title="Previous Channel"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-colors shadow-lg"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              onClick={onNextChannel}
              className="p-2 rounded-lg hover:bg-white/15 text-slate-200 transition-colors"
              title="Next Channel"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 ml-2">
              <button
                onClick={() => setIsMuted((m) => !m)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-slate-200 transition-colors"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-red-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setVolume(val);
                  if (val > 0 && isMuted) setIsMuted(false);
                }}
                className="w-20 accent-indigo-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onToggleFavorite(channel.id)}
              className={`p-2 rounded-lg hover:bg-white/15 transition-colors ${
                isFavorite ? 'text-rose-500' : 'text-slate-300'
              }`}
              title={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500' : ''}`} />
            </button>
            <button
              onClick={() => setReloadNonce((n) => n + 1)}
              className="p-2 rounded-lg hover:bg-white/15 text-slate-300 transition-colors"
              title="Reload Stream"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={togglePiP}
              className="p-2 rounded-lg hover:bg-white/15 text-slate-300 transition-colors"
              title="Picture-in-Picture"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg hover:bg-white/15 text-slate-300 transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
