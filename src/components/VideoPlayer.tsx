import Hls from 'hls.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Link2, MonitorPlay, Play, Server, Settings2 } from 'lucide-react';
import { demoVideoUrls, videoQualities, type Anime } from '../data/animeData';

type Props = { anime: Anime; episodeNumber: number; onProgress: (percent: number) => void };
type CustomSources = Record<string, string>;
type Fallback = { selection: string; index: number };
const STORAGE_KEY = 'anipulse-custom-video-sources';

function readCustomSources(): CustomSources {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved as CustomSources : {};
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

export default function VideoPlayer({ anime, episodeNumber, onProgress }: Props) {
  const episode = anime.episodes.find((item) => item.number === episodeNumber) ?? anime.episodes[0];
  const [server, setServer] = useState(0);
  const [quality, setQuality] = useState<(typeof videoQualities)[number]>('1080p');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [customSources, setCustomSources] = useState<CustomSources>(readCustomSources);
  const [customInput, setCustomInput] = useState('');
  const [playbackError, setPlaybackError] = useState(false);
  const [fallback, setFallback] = useState<Fallback>({ selection: '', index: 0 });
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const episodeKeyRef = useRef(`${anime.id}:${episode?.number ?? episodeNumber}`);
  const positionRef = useRef(0);
  const resumeRef = useRef(true);
  const errorSourceRef = useRef('');
  const playOnLoadRef = useRef(false);

  const activeServer = episode?.servers[server] ?? episode?.servers[0];
  const key = sourceKey(anime.id, episode?.number ?? episodeNumber, server);
  const savedUrl = customSources[key] ?? '';
  const serverUrl = activeServer?.qualityUrls?.[quality] ?? activeServer?.url ?? '';
  const selection = `${key}:${quality}:${savedUrl}`;
  const candidates = useMemo(() => [...new Set([savedUrl, serverUrl, ...demoVideoUrls].filter((url): url is string => Boolean(url)))], [savedUrl, serverUrl]);
  const fallbackIndex = fallback.selection === selection ? fallback.index : 0;
  const sourceUrl = candidates[fallbackIndex] ?? '';

  useEffect(() => {
    setServer(0);
    setQuality('1080p');
    setPlaybackError(false);
    setServerOpen(false);
    setQualityOpen(false);
  }, [anime.id, episodeNumber]);

  useEffect(() => setCustomInput(savedUrl), [savedUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !sourceUrl) return;

    const episodeId = `${anime.id}:${episode?.number ?? episodeNumber}`;
    if (episodeKeyRef.current !== episodeId) {
      episodeKeyRef.current = episodeId;
      positionRef.current = 0;
      resumeRef.current = true;
    } else {
      positionRef.current = video.currentTime || positionRef.current;
      resumeRef.current = resumeRef.current || !video.paused;
    }

    setPlaybackError(false);
    errorSourceRef.current = '';
    hlsRef.current?.destroy();
    hlsRef.current = null;

    const restoreAndMaybePlay = () => {
      if (positionRef.current > 0 && Number.isFinite(video.duration)) {
        video.currentTime = Math.min(positionRef.current, Math.max(0, video.duration - 0.25));
      }
      if (playOnLoadRef.current || resumeRef.current) {
        playOnLoadRef.current = false;
        void video.play().catch(() => {
          // Browsers may block scripted autoplay; native video controls remain available.
        });
      }
    };
    const handleMediaError = () => advanceFallback();
    video.addEventListener('loadedmetadata', restoreAndMaybePlay);
    video.addEventListener('error', handleMediaError);

    if (isHlsUrl(sourceUrl)) {
      if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true });
        hlsRef.current = hls;
        hls.on(Hls.Events.MEDIA_ATTACHED, () => hls.loadSource(sourceUrl));
        hls.on(Hls.Events.MANIFEST_PARSED, restoreAndMaybePlay);
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) advanceFallback();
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
      positionRef.current = video.currentTime || positionRef.current;
      resumeRef.current = resumeRef.current || !video.paused;
      video.removeEventListener('loadedmetadata', restoreAndMaybePlay);
      video.removeEventListener('error', handleMediaError);
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anime.id, episode?.number, episodeNumber, sourceUrl]);

  function advanceFallback() {
    if (errorSourceRef.current === sourceUrl) return;
    errorSourceRef.current = sourceUrl;
    const next = fallbackIndex + 1;
    if (next < candidates.length) {
      setFallback({ selection, index: next });
      setPlaybackError(false);
    } else {
      setPlaybackError(true);
    }
  }

  function updateSourceSelection(action: () => void) {
    const video = videoRef.current;
    if (video) {
      positionRef.current = video.currentTime || 0;
      resumeRef.current = !video.paused;
    }
    setFallback({ selection: '', index: 0 });
    setPlaybackError(false);
    action();
  }

  function saveCustomUrl() {
    const value = customInput.trim();
    if (value) {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error('Unsupported protocol');
      } catch {
        setPlaybackError(true);
        return;
      }
    }
    const updated = { ...customSources };
    if (value) updated[key] = value;
    else delete updated[key];
    updateSourceSelection(() => setCustomSources(updated));
    playOnLoadRef.current = Boolean(value);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* Local storage may be disabled or full. */ }
  }

  function playVideo() {
    const video = videoRef.current;
    if (video) void video.play().then(() => setPlaybackError(false)).catch(() => setPlaybackError(true));
  }

  if (!episode || !sourceUrl) {
    return <div className="player-wrap"><div className="video-frame" style={{ backgroundImage: `url("${anime.backdrop}")` }}><p className="player-note">لا يتوفر مصدر فيديو لهذه الحلقة حالياً.</p></div></div>;
  }

  return <div className="player-wrap">
    <div className="video-frame" style={{ backgroundImage: `linear-gradient(#05050535, #05050535), url("${anime.backdrop}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <img src={anime.backdrop} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.32, filter: 'blur(2px)' }} />
      <video
        key={`${anime.id}-${episode.number}-${sourceUrl}`}
        ref={videoRef}
        src={isHlsUrl(sourceUrl) && Hls.isSupported() ? undefined : sourceUrl}
        controls
        playsInline
        preload="auto"
        poster={anime.backdrop}
        style={{ position: 'relative', zIndex: 1, background: 'transparent' }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          if (video.duration > 0) onProgress(Math.round((video.currentTime / video.duration) * 100));
        }}
        onPlaying={() => setPlaybackError(false)}
      >
        عذراً، متصفحك لا يدعم تشغيل الفيديو.
      </video>
      <button className="player-watermark player-play-overlay" onClick={playVideo} aria-label="تشغيل الفيديو"><span className="brand-mark"><Play size={16} fill="currentColor" /></span></button>
      <div className="player-watermark"><span className="brand-mark"><MonitorPlay size={15} /></span> AniPulse</div>
    </div>
    <div className="player-controls">
      <span className="player-now"><span className="live-dot" /> الحلقة {episodeNumber} <i>•</i> {episode.title}</span>
      <div className="player-options">
        <div className="dropdown-wrap">
          <button className="control-button" onClick={() => { setServerOpen(!serverOpen); setQualityOpen(false); }}><Server size={15} /> {activeServer?.name ?? 'السيرفر'} <ChevronDown size={14} /></button>
          {serverOpen && <div className="dropdown-menu">{episode.servers.map((item, index) => <button key={item.name} onClick={() => updateSourceSelection(() => setServer(index))}>{item.name}{index === server && <Check size={14} />}</button>)}</div>}
        </div>
        <div className="dropdown-wrap">
          <button className="control-button quality-button" onClick={() => { setQualityOpen(!qualityOpen); setServerOpen(false); }}><Settings2 size={15} /> {quality} <ChevronDown size={14} /></button>
          {qualityOpen && <div className="dropdown-menu">{videoQualities.map((item) => <button key={item} onClick={() => updateSourceSelection(() => setQuality(item))}>{item}{item === quality && <Check size={14} />}</button>)}</div>}
        </div>
      </div>
    </div>
    <div className="player-custom-source">
      <label htmlFor="custom-video-url"><Link2 size={15} /> رابط الحلقة المباشر (MP4 أو HLS/M3U8)</label>
      <div className="custom-source-row">
        <input id="custom-video-url" type="url" dir="ltr" value={customInput} placeholder="https://example.com/episode.mp4 أو .m3u8" onChange={(event) => setCustomInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') saveCustomUrl(); }} />
        <button className="control-button" onClick={saveCustomUrl}>تطبيق وحفظ</button>
        {savedUrl && <button className="control-button" onClick={() => { setCustomInput(''); const updated = { ...customSources }; delete updated[key]; updateSourceSelection(() => setCustomSources(updated)); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* Ignore unavailable storage. */ } }}>إزالة</button>}
      </div>
      <small>يحفظ الرابط لهذا الأنمي والحلقة والسيرفر على هذا المتصفح. تشغيل HLS عبر hls.js يتطلب السماح بـ CORS من مزود الفيديو؛ MP4 مباشر لا يحتاجه للتشغيل داخل عنصر الفيديو.</small>
    </div>
    <p className="player-note" role={playbackError ? 'alert' : undefined}>
      {playbackError ? 'تعذر تشغيل المصدر. تأكد أن الرابط مباشر ويتيح الوصول من المتصفح، أو استخدم زر التشغيل بعد التحميل.' : `المشاهدة: ${anime.title} — ${episode.title}`}
    </p>
  </div>;
}
