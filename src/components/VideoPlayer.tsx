import Hls from 'hls.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Link2, MonitorPlay, Play, Server, Settings2 } from 'lucide-react';
import { demoVideoUrls, videoQualities, type Anime } from '../data/animeData';

type Props = {
  anime: Anime;
  episodeNumber: number;
  onProgress: (percent: number) => void;
};

type CustomSources = Record<string, string>;
type Fallback = { selection: string; index: number };

const STORAGE_KEY = 'anipulse-custom-video-sources';

function readCustomSources(): CustomSources {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');

    return saved && typeof saved === 'object' && !Array.isArray(saved)
      ? (saved as CustomSources)
      : {};
  } catch {
    return {};
  }
}

function sourceKey(animeId: string, episode: number, server: number) {
  return `${animeId}:${episode}:${server}`;
}

function isHlsUrl(url: string) {
  return url.split(/[?#]/, 1)[0].toLowerCase().endsWith('.m3u8');
}

function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();

  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

export default function VideoPlayer({
  anime,
  episodeNumber,
  onProgress,
}: Props) {
  const episode =
    anime.episodes.find((item) => item.number === episodeNumber) ??
    anime.episodes[0];

  const [server, setServer] = useState(0);
  const [quality, setQuality] =
    useState<(typeof videoQualities)[number]>('1080p');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [customSources, setCustomSources] =
    useState<CustomSources>(readCustomSources);
  const [customInput, setCustomInput] = useState('');
  const [playbackError, setPlaybackError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [fallback, setFallback] = useState<Fallback>({
    selection: '',
    index: 0,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const episodeKeyRef = useRef(
    `${anime.id}:${episode?.number ?? episodeNumber}`,
  );
  const positionRef = useRef(0);
  const resumeRef = useRef(false);
  const errorHandledRef = useRef(false);
  const playOnLoadRef = useRef(false);

  const activeServer = episode?.servers[server] ?? episode?.servers[0];
  const key = sourceKey(
    anime.id,
    episode?.number ?? episodeNumber,
    server,
  );
  const savedUrl = customSources[key] ?? '';
  const serverUrl =
    activeServer?.qualityUrls?.[quality] ?? activeServer?.url ?? '';
  const selection = `${key}:${quality}:${savedUrl}`;

  const candidates = useMemo(() => {
    const list = savedUrl
      ? [savedUrl, serverUrl, ...demoVideoUrls]
      : [serverUrl, ...demoVideoUrls];

    return [
      ...new Set(
        list.filter((url): url is string => Boolean(url && url.trim())),
      ),
    ];
  }, [savedUrl, serverUrl]);

  const fallbackIndex =
    fallback.selection === selection ? fallback.index : 0;
  const sourceUrl = candidates[fallbackIndex] ?? '';

  const backdropImage = anime.backdrop || anime.cover || '';

  const advanceFallback = useCallback(() => {
    if (errorHandledRef.current) return;

    errorHandledRef.current = true;

    const next = fallbackIndex + 1;

    if (next < candidates.length) {
      setFallback({ selection, index: next });
      setPlaybackError(false);
      setStatusMessage('تعذر تشغيل المصدر الحالي، جاري تجربة مصدر بديل...');
    } else {
      setPlaybackError(true);
      setStatusMessage('');
    }
  }, [candidates.length, fallbackIndex, selection]);

  useEffect(() => {
    setServer(0);
    setQuality('1080p');
    setPlaybackError(false);
    setIsPlaying(false);
    setStatusMessage('');
    setServerOpen(false);
    setQualityOpen(false);
    playOnLoadRef.current = false;
    resumeRef.current = false;
  }, [anime.id, episodeNumber]);

  useEffect(() => {
    setCustomInput(savedUrl);
  }, [savedUrl]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !sourceUrl) return;

    const episodeId = `${anime.id}:${episode?.number ?? episodeNumber}`;

    if (episodeKeyRef.current !== episodeId) {
      episodeKeyRef.current = episodeId;
      positionRef.current = 0;
      resumeRef.current = false;
    }

    errorHandledRef.current = false;
    setPlaybackError(false);
    setIsPlaying(false);

    hlsRef.current?.destroy();
    hlsRef.current = null;
    video.pause();
    video.removeAttribute('src');
    video.load();

    const restoreAndMaybePlay = () => {
      if (
        positionRef.current > 0 &&
        Number.isFinite(video.duration) &&
        video.duration > 0
      ) {
        video.currentTime = Math.min(
          positionRef.current,
          Math.max(0, video.duration - 0.25),
        );
      }

      if (playOnLoadRef.current || resumeRef.current) {
        playOnLoadRef.current = false;

        void video
          .play()
          .then(() => {
            setPlaybackError(false);
            setStatusMessage('');
          })
          .catch(() => {
            setStatusMessage('اضغط زر التشغيل لبدء المشاهدة.');
          });
      }
    };

    const handleLoadedMetadata = () => restoreAndMaybePlay();

    const handleCanPlay = () => {
      if (playOnLoadRef.current) restoreAndMaybePlay();
    };

    const handleMediaError = () => advanceFallback();

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('error', handleMediaError);

    if (isHlsUrl(sourceUrl)) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
        });

        hlsRef.current = hls;

        hls.on(Hls.Events.MEDIA_ATTACHED, () => {
          hls.loadSource(sourceUrl);
        });

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          restoreAndMaybePlay();
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            try {
              hls.startLoad();
              return;
            } catch {
              // Continue to the fallback source.
            }
          }

          advanceFallback();
        });

        hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = sourceUrl;
        video.load();
      } else {
        advanceFallback();
      }
    } else {
      video.src = sourceUrl;
      video.load();
    }

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('error', handleMediaError);
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [
    advanceFallback,
    anime.id,
    episode?.number,
    episodeNumber,
    sourceUrl,
  ]);

  function updateSourceSelection(
    action: () => void,
    shouldAutoPlay = false,
  ) {
    const video = videoRef.current;

    if (video) {
      positionRef.current = shouldAutoPlay ? 0 : video.currentTime || 0;
      resumeRef.current = shouldAutoPlay || !video.paused;
    }

    playOnLoadRef.current = shouldAutoPlay;
    errorHandledRef.current = false;
    setFallback({ selection: '', index: 0 });
    setPlaybackError(false);
    setIsPlaying(false);
    action();
  }

  function saveCustomUrl() {
    const trimmed = customInput.trim();

    if (!trimmed) {
      clearCustomUrl();
      return;
    }

    const validUrl = normalizeHttpUrl(trimmed);

    if (!validUrl) {
      setPlaybackError(true);
      setStatusMessage('أدخل رابطاً صحيحاً يبدأ بـ https:// أو http://');
      return;
    }

    const updated = { ...customSources, [key]: validUrl };

    setCustomInput(validUrl);
    updateSourceSelection(() => setCustomSources(updated), true);
    setStatusMessage('تم حفظ الرابط وتحديث المشغل...');

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota or privacy mode errors.
    }
  }

  function clearCustomUrl() {
    setCustomInput('');

    const updated = { ...customSources };
    delete updated[key];

    updateSourceSelection(() => setCustomSources(updated), false);
    setStatusMessage('تمت إزالة الرابط المخصص.');

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota or privacy mode errors.
    }
  }

  function playVideo() {
    const video = videoRef.current;

    if (!video) return;

    if (!video.src && !hlsRef.current && sourceUrl) {
      playOnLoadRef.current = true;
      setFallback({ selection, index: fallbackIndex });
      return;
    }

    void video
      .play()
      .then(() => {
        setPlaybackError(false);
        setStatusMessage('');
      })
      .catch(() => {
        if (video.error) {
          advanceFallback();
        } else {
          setStatusMessage(
            'جاري تجهيز الفيديو، اضغط تشغيل مرة أخرى إذا لزم الأمر.',
          );
        }
      });
  }

  const backdropStyle = {
    backgroundColor: '#0b0d12',
    backgroundImage: backdropImage
      ? `linear-gradient(180deg, rgba(10, 12, 18, 0.35) 0%, rgba(10, 12, 18, 0.72) 100%), url("${backdropImage}")`
      : 'linear-gradient(180deg, rgba(16, 20, 30, 0.92) 0%, rgba(9, 11, 16, 0.98) 100%)',
    backgroundPosition: 'center',
    backgroundSize: 'cover',
  } as const;

  if (!episode || !sourceUrl) {
    return (
      <div className="player-wrap">
        <div
          key={`${anime.id}:${episode?.number ?? episodeNumber}`}
          className="video-frame"
          style={backdropStyle}
        >
          <p className="player-note">
            لا يتوفر مصدر فيديو لهذه الحلقة حالياً.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="player-wrap">
      <div
        key={`${anime.id}:${episode.number}`}
        className="video-frame"
        style={backdropStyle}
      >
        <video
          ref={videoRef}
          controls
          playsInline
          preload="auto"
          poster={backdropImage || undefined}
          style={{
            position: 'relative',
            zIndex: 1,
            background: isPlaying ? '#000' : 'transparent',
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;

            if (video.duration > 0) {
              onProgress(
                Math.round((video.currentTime / video.duration) * 100),
              );
            }
          }}
          onPlay={() => {
            setIsPlaying(true);
            setPlaybackError(false);
            setStatusMessage('');
          }}
          onPause={() => {
            setIsPlaying(false);
          }}
          onEnded={() => {
            setIsPlaying(false);
          }}
        >
          عذراً، متصفحك لا يدعم تشغيل الفيديو.
        </video>

        <button
          type="button"
          className="player-watermark player-play-overlay"
          onClick={playVideo}
          aria-label="تشغيل الفيديو"
        >
          <span className="brand-mark">
            <Play size={16} fill="currentColor" />
          </span>
        </button>

        <div className="player-watermark">
          <span className="brand-mark">
            <MonitorPlay size={15} />
          </span>{' '}
          AniPulse
        </div>
      </div>

      <div className="player-controls">
        <span className="player-now">
          <span className="live-dot" /> الحلقة {episodeNumber} <i>•</i>{' '}
          {episode.title}
        </span>

        <div className="player-options">
          <div className="dropdown-wrap">
            <button
              type="button"
              className="control-button"
              onClick={() => {
                setServerOpen(!serverOpen);
                setQualityOpen(false);
              }}
            >
              <Server size={15} /> {activeServer?.name ?? 'السيرفر'}{' '}
              <ChevronDown size={14} />
            </button>

            {serverOpen && (
              <div className="dropdown-menu">
                {episode.servers.map((item, index) => (
                  <button
                    type="button"
                    key={item.name}
                    onClick={() => {
                      updateSourceSelection(() => setServer(index), true);
                      setServerOpen(false);
                    }}
                  >
                    {item.name}
                    {index === server && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="dropdown-wrap">
            <button
              type="button"
              className="control-button quality-button"
              onClick={() => {
                setQualityOpen(!qualityOpen);
                setServerOpen(false);
              }}
            >
              <Settings2 size={15} /> {quality}{' '}
              <ChevronDown size={14} />
            </button>

            {qualityOpen && (
              <div className="dropdown-menu">
                {videoQualities.map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => {
                      updateSourceSelection(() => setQuality(item), true);
                      setQualityOpen(false);
                    }}
                  >
                    {item}
                    {item === quality && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="player-custom-source">
        <label htmlFor="custom-video-url">
          <Link2 size={15} /> رابط الحلقة المباشر (MP4 أو HLS/M3U8)
        </label>

        <div className="custom-source-row">
          <input
            id="custom-video-url"
            type="url"
            dir="ltr"
            value={customInput}
            placeholder="https://example.com/episode.mp4 أو .m3u8"
            onChange={(event) => setCustomInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveCustomUrl();
            }}
          />

          <button
            type="button"
            className="control-button"
            onClick={saveCustomUrl}
          >
            تطبيق وحفظ
          </button>

          {savedUrl && (
            <button
              type="button"
              className="control-button"
              onClick={clearCustomUrl}
            >
              إزالة
            </button>
          )}
        </div>

        <small>
          يحفظ الرابط لهذا الأنمي والحلقة والسيرفر على هذا المتصفح. تشغيل HLS
          عبر hls.js يتطلب السماح بـ CORS من مزود الفيديو.
        </small>
      </div>

      <p className="player-note" role={playbackError ? 'alert' : undefined}>
        {playbackError
          ? 'تعذر تشغيل المصدر. تأكد أن الرابط مباشر ويتيح الوصول من المتصفح، أو استخدم زر التشغيل بعد التحميل.'
          : statusMessage ||
            `المشاهدة: ${anime.title} — ${episode.title}`}
      </p>
    </div>
  );
                 }
    
