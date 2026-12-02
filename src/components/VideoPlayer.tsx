import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MonitorPlay, Server, Settings2 } from 'lucide-react';
import { demoVideoUrls, videoQualities, type Anime } from '../data/animeData';

type Props = { anime: Anime; episodeNumber: number; onProgress: (percent: number) => void };

export default function VideoPlayer({ anime, episodeNumber, onProgress }: Props) {
  const episode = anime.episodes.find((item) => item.number === episodeNumber) ?? anime.episodes[0];
  const [server, setServer] = useState(0);
  const [quality, setQuality] = useState<(typeof videoQualities)[number]>('1080p');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previousContext = useRef('');

  const activeServer = useMemo(() => episode?.servers[server] ?? episode?.servers[0], [episode, server]);
  const sourceUrl = activeServer?.qualityUrls?.[quality] ?? activeServer?.url;
  const episodeContext = `${anime.id}-${episode?.number ?? episodeNumber}`;

  useEffect(() => {
    setServer(0);
    setQuality('1080p');
    setPlaybackError(false);
    setServerOpen(false);
    setQualityOpen(false);
  }, [anime.id, episodeNumber]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !sourceUrl) return;

    const isSameEpisode = previousContext.current === episodeContext;
    const resumeAt = isSameEpisode ? video.currentTime : 0;
    const shouldResume = isSameEpisode && !video.paused;
    previousContext.current = episodeContext;
    setPlaybackError(false);

    const restorePlayback = () => {
      if (resumeAt > 0 && Number.isFinite(video.duration)) {
        video.currentTime = Math.min(resumeAt, Math.max(0, video.duration - 0.25));
      }
      if (shouldResume) void video.play().catch(() => undefined);
    };
    video.addEventListener('loadedmetadata', restorePlayback, { once: true });
    video.src = sourceUrl;
    video.load();
    return () => video.removeEventListener('loadedmetadata', restorePlayback);
  }, [anime.id, episodeContext, episodeNumber, sourceUrl]);

  if (!episode || !sourceUrl) {
    return <div className="player-wrap"><div className="video-frame" style={{ backgroundImage: `url("${anime.backdrop}")` }}><p className="player-note">لا يتوفر مصدر فيديو لهذه الحلقة حالياً.</p></div></div>;
  }

  return <div className="player-wrap">
    <div className="video-frame" style={{ backgroundImage: `linear-gradient(#05050555, #05050555), url("${anime.backdrop}")` }}>
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={anime.backdrop}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          if (video.duration > 0) onProgress(Math.round((video.currentTime / video.duration) * 100));
        }}
        onError={() => setPlaybackError(true)}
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
          <button className="control-button" onClick={() => { setServerOpen(!serverOpen); setQualityOpen(false); }}><Server size={15} /> {activeServer.name} <ChevronDown size={14} /></button>
          {serverOpen && <div className="dropdown-menu">{episode.servers.map((item, index) => <button key={item.name} onClick={() => { setServer(index); setServerOpen(false); }}>{item.name}{index === server && <Check size={14} />}</button>)}</div>}
        </div>
        <div className="dropdown-wrap">
          <button className="control-button quality-button" onClick={() => { setQualityOpen(!qualityOpen); setServerOpen(false); }}><Settings2 size={15} /> {quality} <ChevronDown size={14} /></button>
          {qualityOpen && <div className="dropdown-menu">{videoQualities.map((item) => <button key={item} onClick={() => { setQuality(item); setQualityOpen(false); }}>{item}{item === quality && <Check size={14} />}</button>)}</div>}
        </div>
      </div>
    </div>
    <p className="player-note" role={playbackError ? 'alert' : undefined}>
      {playbackError ? 'تعذر تحميل مقطع العرض. جرّب سيرفراً آخر أو تحقق من اتصالك.' : `مقاطع عرض عامة للاختبار — ${anime.title}، ${episode.title}. يبدأ المؤقت عند تشغيل الفيديو من أزراره.`}
    </p>
  </div>;
}
