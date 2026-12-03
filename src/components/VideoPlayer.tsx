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

            
