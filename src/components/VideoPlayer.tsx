import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MonitorPlay, Server, Settings2 } from 'lucide-react';
import { videoQualities, type Anime } from '../data/animeData';

type VideoQuality = (typeof videoQualities)[number];
type Props = { anime: Anime; episodeNumber: number; onProgress: (percent: number) => void };

export default function VideoPlayer({ anime, episodeNumber, onProgress }: Props) {
  const episode = anime.episodes.find((item) => item.number === episodeNumber) ?? anime.episodes[0];
  const [server, setServer] = useState(0);
  const [quality, setQuality] = useState<VideoQuality>('1080p');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const activeServer = useMemo(() => episode?.servers[server] ?? episode?.servers[0], [episode, server]);
  const sourceUrl = activeServer?.qualityUrls?.[quality] ?? activeServer?.url;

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

    setPlaybackError(false);
    // Start the newly selected clip; native controls remain available if autoplay is blocked.
    void video.play().catch(() => setPlaybackError(true));
  }, [anime.id, episodeNumber, sourceUrl]);

  if (!episode || !sourceUrl) {
    return <div className="player-wrap"><div className="video-frame" style={{ backgroundImage: `url("${anime.backdrop}")` }}><p className="player-error">لا يتوفر مصدر فيديو لهذه الحلقة حالياً.</p></div></div>;
  }

  return <div className="player-wrap">
    <div className="video-frame" style={{ backgroundImage: `linear-gradient(#05050555, #05050555), url("${anime.backdrop}")` }}>
      <video
        key={`${anime.id}-${episode.number}-${sourceUrl}`}
        ref={videoRef}
        src={sourceUrl}
        controls
        autoPlay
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
      {playbackError ? 'تعذر تشغيل هذا المصدر. جرّب سيرفراً آخر أو شغّل الفيديو من أدوات المشغل.' : `مشاهدة ${anime.title} — ${episode.title}. خيارات الجودة تستخدم مقاطع تجريبية منفصلة؛ استبدلها بروابطك المرخّصة عند النشر.`}
    </p>
  </div>;
}
