import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Check, ChevronLeft, ChevronRight, Clapperboard, Clock3, Film, Flame, Home, Info, Menu, Play, Search, Sparkles, Star, Tv, X } from 'lucide-react';
import { animeData, getAnime, newEpisodes, newsData, type Anime } from './data/animeData';
import VideoPlayer from './components/VideoPlayer';

type ProgressMap = Record<string, { episode: number; progress: number; updated: number }>;
const initialProgress: ProgressMap = {
  'solo-leveling': { episode: 5, progress: 64, updated: 3 },
  'demon-slayer': { episode: 3, progress: 31, updated: 2 },
  'jujutsu-kaisen': { episode: 8, progress: 82, updated: 1 },
};

export default function App() {
  const [slide, setSlide] = useState(0);
  const [active, setActive] = useState<{ animeId: string; episode: number } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [progressMap, setProgressMap] = useState<ProgressMap>(() => {
    try { return { ...initialProgress, ...JSON.parse(localStorage.getItem('anipulse-progress') ?? '{}') }; }
    catch { return initialProgress; }
  });
  const featured = animeData.slice(0, 4);
  const activeAnime = active ? getAnime(active.animeId) : null;

  useEffect(() => { localStorage.setItem('anipulse-progress', JSON.stringify(progressMap)); }, [progressMap]);
  useEffect(() => {
    const timer = window.setInterval(() => setSlide((value) => (value + 1) % featured.length), 7000);
    return () => window.clearInterval(timer);
  }, [featured.length]);

  const filtered = useMemo(() => animeData.filter((anime) => `${anime.title} ${anime.englishTitle} ${anime.genre}`.toLowerCase().includes(query.toLowerCase())), [query]);
  const saveProgress = (animeId: string, episode: number, percent: number) => {
    setProgressMap((current) => ({ ...current, [animeId]: { episode, progress: percent, updated: Date.now() } }));
  };
  const watch = (animeId: string, episode: number) => {
    setActive({ animeId, episode });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="icon-button menu-button" aria-label="فتح القائمة" onClick={() => setMenuOpen(!menuOpen)}><Menu size={23} /></button>
          <button className="brand" onClick={() => setActive(null)} aria-label="الصفحة الرئيسية"><span className="brand-mark"><Play size={16} fill="currentColor" /></span><span>Ani<span>Pulse</span></span></button>
          <nav className="desktop-nav"><button onClick={() => setActive(null)} className={!active ? 'nav-active' : ''}>الرئيسية</button><a href="#new-episodes">الحلقات</a><a href="#latest">الأنمي</a><a href="#news">الأخبار</a></nav>
          <div className="topbar-actions">
            {searchOpen && <input autoFocus className="search-input" placeholder="ابحث عن أنمي..." value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === 'Escape' && setSearchOpen(false)} />}
            <button className="icon-button" aria-label="بحث" onClick={() => { setSearchOpen(!searchOpen); setQuery(''); }}><Search size={21} /></button>
            <button className="avatar" aria-label="الملف الشخصي">م</button>
          </div>
        </div>
      </header>

      {menuOpen && <><button className="drawer-scrim" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} /><aside className="drawer"><div className="drawer-head"><strong>القائمة</strong><button className="icon-button" onClick={() => setMenuOpen(false)}><X size={20} /></button></div><button onClick={() => { setActive(null); setMenuOpen(false); }}><Home size={18} /> الرئيسية</button><a href="#new-episodes" onClick={() => setMenuOpen(false)}><Tv size={18} /> الحلقات الجديدة</a><a href="#latest" onClick={() => setMenuOpen(false)}><Film size={18} /> أحدث الأعمال</a><a href="#news" onClick={() => setMenuOpen(false)}><Info size={18} /> الأخبار</a></aside></>}

      <main className="page-content">
        {active && activeAnime ? (
          <section className="watch-page">
            <button className="back-link" onClick={() => setActive(null)}><ArrowLeft size={17} /> العودة للرئيسية</button>
            <div className="watch-heading"><div><span className="eyebrow">المشاهدة الآن</span><h1>{activeAnime.title}</h1><p>الحلقة {active.episode} <span>•</span> {activeAnime.episodes[active.episode - 1]?.title}</p></div><span className="watch-rating"><Star size={15} fill="currentColor" /> {activeAnime.rating}</span></div>
            <VideoPlayer anime={activeAnime} episodeNumber={active.episode} onProgress={(percent) => saveProgress(activeAnime.id, active.episode, percent)} />
            <div className="episode-heading"><div><h2>حلقات {activeAnime.title}</h2><p>اختر الحلقة التي تريد مشاهدتها</p></div><span>{activeAnime.episodes.length} حلقة</span></div>
            <div className="episode-grid">{activeAnime.episodes.map((episode) => <button key={episode.number} onClick={() => watch(activeAnime.id, episode.number)} className={`episode-tile ${active.episode === episode.number ? 'episode-selected' : ''}`}><span className="episode-play"><Play size={14} fill="currentColor" /></span><span><b>الحلقة {episode.number}</b><small>{episode.duration}</small></span><ChevronLeft size={16} /></button>)}</div>
            <div className="detail-strip"><img src={activeAnime.image} alt="" /><div><b>{activeAnime.englishTitle}</b><p>{activeAnime.year} <span>•</span> {activeAnime.type} <span>•</span> {activeAnime.genre}</p><p>{activeAnime.description}</p></div></div>
          </section>
        ) : (
          <>
            {query && <div className="search-results"><div className="section-heading"><div><span className="eyebrow">نتائج البحث</span><h2>ابحث عن عملك القادم</h2></div><button className="text-button" onClick={() => { setSearchOpen(false); setQuery(''); }}>إغلاق <X size={15} /></button></div><div className="poster-grid">{filtered.map((anime) => <PosterCard key={anime.id} anime={anime} onClick={() => watch(anime.id, 1)} />)}{!filtered.length && <p className="empty-state">لم نعثر على نتائج مطابقة.</p>}</div></div>}
            <section className="hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(13,14,17,.98) 0%, rgba(13,14,17,.78) 38%, rgba(13,14,17,.12) 100%), linear-gradient(0deg, #101114 0%, transparent 36%), url("${featured[slide].backdrop}")` }}>
              <div className="hero-content"><span className="hero-kicker"><Sparkles size={15} /> اختيار AniPulse لهذا الأسبوع</span><h1>{featured[slide].title}</h1><p className="hero-subtitle">{featured[slide].englishTitle}</p><div className="hero-meta"><span><Star size={15} fill="currentColor" /> {featured[slide].rating}</span><span>{featured[slide].year}</span><span>{featured[slide].type}</span><span>{featured[slide].genre}</span></div><p className="hero-description">{featured[slide].description}</p><button className="primary-button" onClick={() => watch(featured[slide].id, 1)}><Play size={17} fill="currentColor" /> ابدأ المشاهدة</button></div>
              <button className="slide-arrow slide-next" aria-label="التالي" onClick={() => setSlide((slide + 1) % featured.length)}><ChevronLeft /></button><button className="slide-arrow slide-prev" aria-label="السابق" onClick={() => setSlide((slide - 1 + featured.length) % featured.length)}><ChevronRight /></button>
              <div className="hero-dots">{featured.map((item, index) => <button key={item.id} aria-label={`الشريحة ${index + 1}`} className={index === slide ? 'dot-active' : ''} onClick={() => setSlide(index)} />)}</div>
              <div className="hero-counter"><b>0{slide + 1}</b><span>/</span>0{featured.length}</div>
            </section>

            <div className="content-sections">
              <SectionHeading title="أكمل المشاهدة" subtitle="حلقاتك بانتظارك" icon={<Clock3 size={18} />} action="عرض الكل" />
              <div className="continue-row">{Object.entries(progressMap).sort((a, b) => b[1].updated - a[1].updated).map(([id, state]) => { const anime = getAnime(id); return <button className="continue-card" key={id} onClick={() => watch(id, state.episode)}><div className="continue-image"><img src={anime.image} alt={anime.title} /><span className="continue-play"><Play size={17} fill="currentColor" /></span><span className="continue-runtime">الحلقة {state.episode}</span></div><div className="continue-info"><b>{anime.title}</b><small>{anime.englishTitle} <span>•</span> الحلقة {state.episode}</small><div className="progress-track"><i style={{ width: `${state.progress}%` }} /></div><small className="progress-label">متبقي {Math.max(1, Math.round(24 * (1 - state.progress / 100)))} دقيقة</small></div></button>; })}</div>

              <section id="new-episodes" className="section-block"><SectionHeading title="حلقات جديدة" subtitle="أضيفت حديثاً" icon={<Flame size={18} />} action="عرض المزيد" /><div className="poster-grid">{newEpisodes.map((item, index) => { const anime = getAnime(item.animeId); return <PosterCard key={`${item.animeId}-${item.episode}-${index}`} anime={anime} label={`الحلقة ${item.episode}`} onClick={() => watch(anime.id, item.episode)} />; })}</div></section>

              <section id="latest" className="section-block"><SectionHeading title="آخر الأعمال المضافة" subtitle="اكتشف أحدث الإضافات" icon={<Sparkles size={18} />} action="عرض المزيد" /><div className="poster-grid">{animeData.slice(0, 6).map((anime) => <PosterCard key={anime.id} anime={anime} onClick={() => watch(anime.id, 1)} /></div></section>

              <section className="section-block"><SectionHeading title="الأنيميشن الأكثر مشاهدة" subtitle="حكايات تستحق المشاهدة" icon={<Flame size={18} />} action="عرض المزيد" /><div className="poster-grid">{[animeData[4], animeData[2], animeData[0], animeData[1]].map((anime) => <PosterCard key={anime.id} anime={anime} onClick={() => watch(anime.id, 1)} /></div></section>

              <section id="news" className="section-block news-section"><SectionHeading title="آخر الأخبار" subtitle="كل جديد من عالم الأنمي" icon={<Info size={18} />} action="عرض المزيد" /><div className="news-grid">{newsData.map((item) => <article className="news-card" key={item.id}><img src={item.image} alt="" /><div className="news-copy"><span>{item.category}</span><h3>{item.title}</h3><small><Clock3 size={13} /> {item.time}</small></div><button className="news-arrow" aria-label="قراءة الخبر"><ChevronLeft size={18} /></button></article>)}</div></section>
            </div>
          </>
        )}
      </main>
      <footer><span className="brand-mark"><Play size={13} fill="currentColor" /></span><span>AniPulse</span><span className="footer-sep">•</span><span>نبض عالم الأنمي بين يديك</span><span className="footer-copy">© 2025 AniPulse</span></footer>
    </div>
  );
}

function SectionHeading({ title, subtitle, icon, action }: { title: string; subtitle: string; icon: React.ReactNode; action: string }) {
  return <div className="section-heading"><div className="section-title-wrap"><span className="section-icon">{icon}</span><div><h2>{title}</h2><p>{subtitle}</p></div></div><button className="text-button">{action}<ChevronLeft size={16} /></button></div>;
}
function PosterCard({ anime, onClick, label }: { anime: Anime; onClick: () => void; label?: string }) {
  return <button className="poster-card" onClick={onClick}><div className="poster-image"><img src={anime.image} alt={anime.title} loading="lazy" /><span className="poster-rating"><Star size={12} fill="currentColor" /> {anime.rating}</span><span className="poster-bookmark"><Bookmark size={15} /></span><span className="poster-play"><Play size={20} fill="currentColor" /></span>{label && <span className="episode-badge">{label}</span>}</div><div className="poster-meta"><span>{anime.year} <i>•</i> {anime.type}</span><h3>{anime.title}</h3><small>{anime.genre}</small></div></button>;
}
