import { useMemo, useState } from 'react';
import { Check, ChevronDown, MonitorPlay, Server, Settings2 } from 'lucide-react';
import type { Anime } from '../data/animeData';

type Props = { anime: Anime; episodeNumber: number; onProgress: (percent: number) => void };
export default function VideoPlayer({ anime, episodeNumber, onProgress }: Props) {
  const episode = anime.episodes[episodeNumber - 1] ?? anime.episodes[0];
  const [server, setServer] = useState(0);
  const [quality, setQuality] = useState('1080p');
  const [qualityOpen, setQualityOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const activeServer = useMemo(() => episode.servers[server] ?? episode.servers[0], [episode, server]);
  return <div className="player-wrap">
    <div className="video-frame"><video key={`${anime.id}-${episodeNumber}-${server}`} controls playsInline poster={anime.backdrop} onTimeUpdate={(event) => { const video = event.currentTarget; if (video.duration) onProgress(Math.round((video.currentTime / video.duration) * 100)); }}><source src={activeServer.url} type="video/mp4" />عذراً، متصفحك لا يدعم تشغيل الفيديو.</video><div className="player-watermark"><span className="brand-mark"><MonitorPlay size={15} /></span> AniPulse</div></div>
    <div className="player-controls"><span className="player-now"><span className="live-dot" /> الحلقة {episodeNumber} <i>•</i> {episode.title}</span><div className="player-options"><div className="dropdown-wrap"><button className="control-button" onClick={() => { setServerOpen(!serverOpen); setQualityOpen(false); }}><Server size={15} /> {activeServer.name} <ChevronDown size={14} /></button>{serverOpen && <div className="dropdown-menu">{episode.servers.map((item, index) => <button key={item.name} onClick={() => { setServer(index); setServerOpen(false); }}>{item.name}{index === server && <Check size={14} />}</button>)}</div>}</div><div className="dropdown-wrap"><button className="control-button quality-button" onClick={() => { setQualityOpen(!qualityOpen); setServerOpen(false); }}><Settings2 size={15} /> {quality} <ChevronDown size={14} /></button>{qualityOpen && <div className="dropdown-menu">{['1080p', '720p', '480p', '360p'].map((item) => <button key={item} onClick={() => { setQuality(item); setQualityOpen(false); }}>{item}{item === quality && <Check size={14} />}</button>)}</div>}</div></div></div>
    <p className="player-note">اختر السيرفر والجودة المناسبة لك. تتطلب مصادر الفيديو التوضيحية اتصالاً بالإنترنت.</p>
  </div>;
}
