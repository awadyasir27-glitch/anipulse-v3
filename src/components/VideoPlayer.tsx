import Hls from 'hls.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Link2, MonitorPlay, Server, Settings2 } from 'lucide-react';
import { demoVideoUrls, videoQualities, type Anime } from '../data/animeData';

type Props = { anime: Anime; episodeNumber: number; onProgress: (percent: number) => void };
type CustomSources = Record<string, string>;
type FallbackState = { key: string; index: number };
const STORAGE_KEY = 'anipulse-custom-video-sources';

function readCustomSources(): CustomSources {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value as CustomSources : {};
  } catch {
    return {};
  }
}

function sourceKey(animeId: string, episodeNumber: number, serverIndex: number) {
  return `${animeId}:${episodeNumber}:${serverIndex}`;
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
  const [fallback, setFallback] = useState<FallbackState>({ key: '', index: 0 });
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const playbackPosition = useRef(0);
  const wasPlaying = useRef(false);
  const currentEpisode = useRef(`${anime.id}:${episode?.number ?? episodeNumber}`);

  const activeServer = episode?.servers[server] ?? episode?.servers[0];
  const savedUrl = customSources[sourceKey(anime.id, episode?.number ?? episodeNumber, server)] ?? '';
  const configuredUrl = activeServer?.qualityUrls?.[quality] ?? activeServer?.url ?? '';
  const selectionKey = `${anime.id}:${episode?.number ?? episodeNumber}:${server}:${quality}:${savedUrl}`;
  const candidates = useMemo(() => [...new Set([savedUrl, configuredUrl, ...demoVideoUrls].filter(Boolean))], [savedUrl, configuredUrl]);
  const sourceUrl = candidates[fallback.key === selectionKey ? fallback.index : 0] ?? '';

  useEffect(() => {
    setServer(0);
    setQuality('1080p');
    setPlaybackError(false);
    setServerOpen(false);
    setQualityOpen(false);
  }, [anime.id, episodeNumber]);

  useEffect(() => {
    setCustomInput(savedUrl);
  }, [savedUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !sourceUrl) return;

    const episodeId = `${anime.id}:${episode?.number ?? episodeNumber}`;
    const sameEpisode = currentEpisode.current === episodeId;
    if (!sameEpisode) {
      playbackPosition.current = 0;
      wasPlaying.current = true;
      currentEpisode.current = episodeId;
    } else {
      playbackPosition.current = video.currentTime || playbackPosition.current;
      wasPlaying.current = !video.paused;
    }

    setPlaybackError(false);
    const hls = new Hls({ enableWorker: true });
    hlsRef.current?.destroy();
    hlsRef.current = null;

    const restoreAndPlay = () => {
      if (playbackPosition.current > 0 && Number.isFinite(video.duration)) {
        video.currentTime = Math.min(playbackPosition.current, Math.max(0, video.duration - 0.5));
      }
      if (wasPlaying.current) void video.play().catch(() => undefined);
    };
    const onVideoError = () => advanceFallback();
    video.addEventListener('loadedmetadata', restoreAndPlay, { once: true });
    video.addEventListener('error', onVideoError);

    if (isHlsUrl(sourceUrl)) {
      if (Hls.isSupported()) {
        hlsRef.current = hls;
        hls.loadSource(sourceUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, restoreAndPlay);
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) advanceFallback();
        });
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
      playbackPosition.current = video.currentTime || playbackPosition.current;
      wasPlaying.current = !video.paused;
      video.removeEventListener('loadedmetadata', restoreAndPlay);
      video.removeEventListener('error', onVideoError);
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
    // source selection drives reloads; playback callbacks intentionally retain their current render values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anime.id, episode?.number, episodeNumber, sourceUrl]);

  function advanceFallback() {
    const next = fallback.key === selectionKey ? fallback.index + 1 : 1;
    if (next < candidates.length) {
      setFallback({ key: selectionKey, index: next });
      setPlaybackError(false);
    } else {
      setPlaybackError(true);
    }
  }

  function selectServer(index: number) {
    setServer(index);
    setFallback({ key: '', index: 0 });
    setPlaybackError(false);
    setServerOpen(false);
  }

  function selectQuality(value: (typeof videoQualities)[number]) {
    setQuality(value);
    setFallback({ key: '', index: 0 });
    setPlaybackError(false);
    setQualityOpen(false);
  }

  function saveCustomUrl() {
    const key = sourceKey(anime.id, episode?.number ?? episodeNumber, server);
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
    setCustomSources(updated);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* Storage may be disabled. */ }
    setFallback({ key: '', index: 0 });
    setPlaybackError(false);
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
      <div className="player-watermark"><span className="brand-mark"><MonitorPlay size={15} /></span> AniPulse</div>
    </div>
    <div className="player-controls">
      <span className="player-now"><span className="live-dot" /> الحلقة {episodeNumber} <i>•</i> {episode.title}</span>
      <div className="player-options">
        <div className="dropdown-wrap">
          <button className="control-button" onClick={() => { setServerOpen(!serverOpen); setQualityOpen(false); }}><Server size={15} /> {activeServer?.name ?? 'السيرفر'} <ChevronDown size={14} /></button>
          {serverOpen && <div className="dropdown-menu">{episode.servers.map((item, index) => <button key={item.name} onClick={() => selectServer(index)}>{item.name}{index === server && <Check size={14} />}</button>)}</div>}
        </div>
        <div className="dropdown-wrap">
          <button className="control-button quality-button" onClick={() => { setQualityOpen(!qualityOpen); setServerOpen(false); }}><Settings2 size={15} /> {quality} <ChevronDown size={14} /></button>
          {qualityOpen && <div className="dropdown-menu">{videoQualities.map((item) => <button key={item} onClick={() => selectQuality(item)}>{item}{item === quality && <Check size={14} />}</button>)}</div>}
        </div>
      </div>
    </div>
    <div className="player-custom-source">
      <label htmlFor="custom-video-url"><Link2 size={15} /> رابط الحلقة المباشر (MP4 أو HLS/M3U8)</label>
      <div className="custom-source-row">
        <input id="custom-video-url" type="url" dir="ltr" value={customInput} placeholder="https://example.com/episode.mp4 أو .m3u8" onChange={(event) => setCustomInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') saveCustomUrl(); }} />
        <button className="control-button" onClick={saveCustomUrl}>تطبيق وحفظ</button>
        {savedUrl && <button className="control-button" onClick={() => { setCustomInput(''); window.setTimeout(saveCustomUrl, 0); }}>إزالة</button>}
      </div>
      <small>يحفظ الرابط لهذا الأنمي والحلقة والسيرفر على هذا المتصفح فقط. يتطلب رابط HLS السماح بالوصول من نطاق الموقع (CORS) عند استخدام hls.js.</small>
    </div>
    <p className="player-note" role={playbackError ? 'alert' : undefined}>
      {playbackError ? 'تعذر تحميل الرابط. تأكد أنه رابط مباشر صالح ويُسمح بتشغيله من هذا الموقع، أو جرّب سيرفراً آخر.' : `المشاهدة: ${anime.title} — ${episode.title}`}
    </p>
  </div>;
}
