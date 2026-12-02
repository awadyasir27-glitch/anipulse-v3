import { useMemo, useState } from 'react';
import { Check, ChevronDown, MonitorPlay, Server, Settings2 } from 'lucide-react';
import { demoVideoUrls, videoQualities, type Anime } from '../data/animeData';

type Props = { anime: Anime; episodeNumber: number; onProgress: (percent: number) => void };
type FallbackState = { selection: string; index: number };

export default function VideoPlayer({ anime, episodeNumber, onProgress }: Props) {
  const episode = anime.episodes.find((item) => item.number === episodeNumber) ?? anime.episodes[0];
  const [server, setServer] = useState(0);
  const [quality, setQuality] = useState<(typeof videoQualities)[number]>('1080p');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [fallback, setFallback] = useState<FallbackState>({ selection: '', index: 0 });

  const activeServer = episode?.servers[server] ?? episode?.servers[0];
  const requestedUrl = activeServer?.qualityUrls?.[quality] ?? activeServer?.url;
  const selectionKey = `${anime.id}:${episode?.number ?? episodeNumber}:${server}:${quality}`;
  const candidates = useMemo(() => [...new Set([requestedUrl, ...demoVideoUrls].filter((url): url is string => Boolean(url)))], [requestedUrl]);
  const sourceUrl = candidates[fallback.selection === selectionKey ? fallback.index : 0];

  const resetFallback = () => {
    setFallback({ selection: selectionKey, index: 0 });
    setPlaybackError(false);
  };
  const changeServer = (index: number) => {
    setServer(index);
    setFallback({ selection: `${anime.id}:${episode?.number ?? episodeNumber}:${index}:${quality}`, index: 0 });
    setPlaybackError(false);
    setServerOpen(false);
  };
  const changeQuality = (value: (typeof videoQualities)[number]) => {
    setQuality(value);
    setFallback({ selection: `${anime.id}:${episode?.number ?? episodeNumber}:${server}:${value}`, index: 0 });
    setPlaybackError(false);
    setQualityOpen(false);
  };

  if (!episode || !sourceUrl) {
    return <div className="player-wrap"><div className="video-frame" style={{ backgroundImage: `url("${anime.backdrop}")` }}><p className="player-note">لا يتوفر مصدر فيديو لهذه الحلقة حالياً.</p></div></div>;
  }

  return <div className="player-wrap">
    <div className="video-frame" style={{ backgroundImage: `linear-gradient(#05050535, #05050535), url("${anime.backdrop}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <img src={anime.backdrop} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.32, filter: 'blur(2px)' }} />
      <video
        key={sourceUrl}
        src={sourceUrl}
        controls
        autoPlay
        playsInline
        preload="auto"
        poster={anime.backdrop}
        style={{ position: 'relative', zIndex: 1, background: 'transparent' }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          if (video.duration > 0) onProgress(Math.round((video.currentTime / video.duration) * 100));
        }}
        onError={() => {
          const nextIndex = fallback.selection === selectionKey ? fallback.index + 1 : 1;
          if (nextIndex < candidates.length) {
            setFallback({ selection: selectionKey, index: nextIndex });
            setPlaybackError(false);
          } else {
            setPlaybackError(true);
          }
        }}
        onPlaying={() => setPlaybackError(false)}
      >
        <source src={sourceUrl} type="video/mp4" />
        عذراً، متصفحك لا يدعم تشغيل الفيديو.
      </video>
      <div className="player-watermark"><span className="brand-mark"><MonitorPlay size={15} /></span> AniPulse</div>
    </div>
    <div className="player-controls">
      <span className="player-now"><span className="live-dot" /> الحلقة {episodeNumber} <i>•</i> {episode.title}</span>
      <div className="player-options">
        <div className="dropdown-wrap">
          <button className="control-button" onClick={() => { setServerOpen(!serverOpen); setQualityOpen(false); }}>{activeServer?.name ?? 'السيرفر'} <Server size={15} /> <ChevronDown size={14} /></button>
          {serverOpen && <div className="dropdown-menu">{episode.servers.map((item, index) => <button key={item.name} onClick={() => changeServer(index)}>{item.name}{index === server && <Check size={14} />}</button>)}</div>}
        </div>
        <div className="dropdown-wrap">
          <button className="control-button quality-button" onClick={() => { setQualityOpen(!qualityOpen); setServerOpen(false); }}><Settings2 size={15} /> {quality} <ChevronDown size={14} /></button>
          {qualityOpen && <div className="dropdown-menu">{videoQualities.map((item) => <button key={item} onClick={() => changeQuality(item)}>{item}{item === quality && <Check size={14} />}</button>)}</div>}
        </div>
      </div>
    </div>
    <p className="player-note" role={playbackError ? 'alert' : undefined}>
      {playbackError ? 'تعذر تحميل مقاطع الفيديو التجريبية. تحقق من اتصالك بالإنترنت أو جرّب مصدراً آخر.' : `مقطع تجريبي للعرض — ${anime.title}، ${episode.title}. خلفية المشغل من العمل المحدد.`}
    </p>
  </div>;
}
