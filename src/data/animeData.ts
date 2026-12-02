export type Server = { name: string; url: string; qualityUrls?: Partial<Record<VideoQuality, string>> };
export type Episode = { number: number; title: string; duration: string; servers: Server[] };
export type Anime = {
  id: string;
  title: string;
  englishTitle: string;
  year: number;
  type: 'مسلسل' | 'فيلم';
  genre: string;
  rating: string;
  image: string;
  backdrop: string;
  description: string;
  episodes: Episode[];
};
export type NewsItem = { id: number; title: string; time: string; image: string; category: string };
export const videoQualities = ['1080p', '720p', '480p', '360p'] as const;
type VideoQuality = (typeof videoQualities)[number];

// Public sample clips demonstrate playback. Replace with authorized anime streams before launch.
const demoClips = [
  'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnTheRoad.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4',
];

function demoServers(animeId: string, episodeNumber: number): Server[] {
  const seed = [...animeId].reduce((sum, char) => sum + char.charCodeAt(0), episodeNumber) % demoClips.length;
  return ['سيرفر AniPulse', 'سيرفر المشاهدة 2', 'سيرفر سريع'].map((name, serverIndex) => {
    const qualityUrls = Object.fromEntries(videoQualities.map((quality, qualityIndex) => [
      quality,
      demoClips[(seed + serverIndex * 2 + qualityIndex) % demoClips.length],
    ])) as Record<VideoQuality, string>;
    return { name, url: qualityUrls['1080p'], qualityUrls };
  });
}

// The catalog artwork is always keyed to its anime; sample footage is separate demo media.
export const animeData: Anime[] = [
  {
    id: 'solo-leveling', title: 'سولو ليفلينغ', englishTitle: 'Solo Leveling', year: 2024, type: 'مسلسل', genre: 'أكشن، فانتازيا', rating: '9.2',
    image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1800&q=90',
    description: 'في عالمٍ تغيّر فيه ظهور البوابات حياة البشر، يبدأ أضعف صياد رحلته ليصبح الأقوى على الإطلاق.',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `الظل الذي نهض — ${i + 1}`, duration: '24 دقيقة', servers: demoServers('solo-leveling', i + 1) })),
  },
  {
    id: 'demon-slayer', title: 'قاتل الشياطين', englishTitle: 'Demon Slayer', year: 2024, type: 'مسلسل', genre: 'مغامرة، أكشن', rating: '8.9',
    image: 'https://images.unsplash.com/photo-1614583225154-5fcdda07019e?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1614583225154-5fcdda07019e?auto=format&fit=crop&w=1800&q=90',
    description: 'رحلة تانجيرو لإنقاذ أخته ومواجهة الشياطين في مغامرة مليئة بالمشاعر والمعارك.',
    episodes: Array.from({ length: 11 }, (_, i) => ({ number: i + 1, title: `طريق الهاشيرا — ${i + 1}`, duration: '23 دقيقة', servers: demoServers('demon-slayer', i + 1) })),
  },
  {
    id: 'your-name', title: 'اسمك', englishTitle: 'Your Name', year: 2016, type: 'فيلم', genre: 'رومانسي، خيال', rating: '9.0',
    image: 'https://images.unsplash.com/photo-1500530856947-b586d89ba3ee?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1500530856947-b586d89ba3ee?auto=format&fit=crop&w=1800&q=90',
    description: 'حكاية خيالية عن خيطٍ غامض يربط بين قلبين ومدينةٍ وقرية تفصل بينهما المسافات.',
    episodes: [{ number: 1, title: 'الفيلم الكامل', duration: '106 دقائق', servers: demoServers('your-name', 1) }],
  },
  {
    id: 'jujutsu-kaisen', title: 'جوجوتسو كايسن', englishTitle: 'Jujutsu Kaisen', year: 2023, type: 'مسلسل', genre: 'أكشن، خارق للطبيعة', rating: '8.8',
    image: 'https://images.unsplash.com/photo-1601850494422-3cf14624b0b3?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1601850494422-3cf14624b0b3?auto=format&fit=crop&w=1800&q=90',
    description: 'طالب في المدرسة الثانوية يدخل عالم اللعنات بعد ابتلاع تعويذة خطيرة.',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `المواجهة — ${i + 1}`, duration: '24 دقيقة', servers: demoServers('jujutsu-kaisen', i + 1) })),
  },
  {
    id: 'spirited-away', title: 'المخطوفة', englishTitle: 'Spirited Away', year: 2001, type: 'فيلم', genre: 'مغامرة، عائلي', rating: '9.3',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1800&q=90',
    description: 'تجد فتاة نفسها في عالم الأرواح، وتخوض مغامرة لا تُنسى لاستعادة عائلتها.',
    episodes: [{ number: 1, title: 'الفيلم الكامل', duration: '125 دقيقة', servers: demoServers('spirited-away', 1) }],
  },
  {
    id: 'blue-lock', title: 'بلو لوك', englishTitle: 'Blue Lock', year: 2023, type: 'مسلسل', genre: 'رياضة، دراما', rating: '8.4',
    image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1800&q=90',
    description: 'مشروع تدريبي استثنائي يبحث عن المهاجم الأوحد الذي سيقود منتخب اليابان.',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `المهاجم — ${i + 1}`, duration: '23 دقيقة', servers: demoServers('blue-lock', i + 1) })),
  },
];

export const newEpisodes = [
  { animeId: 'solo-leveling', episode: 9 }, { animeId: 'demon-slayer', episode: 7 },
  { animeId: 'jujutsu-kaisen', episode: 12 }, { animeId: 'blue-lock', episode: 5 },
  { animeId: 'solo-leveling', episode: 8 }, { animeId: 'demon-slayer', episode: 6 },
];

export const newsData: NewsItem[] = [
  { id: 1, title: 'الإعلان عن موسم جديد من أشهر أعمال الفانتازيا', time: 'منذ 20 دقيقة', category: 'أخبار الأنمي', image: animeData[0].image },
  { id: 2, title: 'الكشف عن موعد عرض أفلام الأنمي لصيف هذا العام', time: 'منذ ساعتين', category: 'إصدارات جديدة', image: animeData[2].image },
  { id: 3, title: 'استوديوهات الأنمي تكشف عن أعمال الموسم القادم', time: 'أمس', category: 'صناعة الأنمي', image: animeData[4].image },
];

export const getAnime = (id: string): Anime => animeData.find((anime) => anime.id === id) ?? animeData[0];
