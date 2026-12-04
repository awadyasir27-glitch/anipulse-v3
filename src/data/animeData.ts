export type VideoQuality = '1080p' | '720p' | '480p' | '360p';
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
export const videoQualities: VideoQuality[] = ['1080p', '720p', '480p', '360p'];

// Full-length public MP4 samples for player testing; these are not anime episodes.
// Replace with media you are licensed to distribute before production use.
export const demoVideoUrls = [
  'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
] as const;

function demoServers(animeId: string, episodeNumber: number): Server[] {
  const seed = [...animeId].reduce((sum, char) => sum + char.charCodeAt(0), episodeNumber) % demoVideoUrls.length;
  return ['سيرفر AniPulse', 'سيرفر المشاهدة 2', 'سيرفر سريع'].map((name, serverIndex) => {
    const qualityUrls = Object.fromEntries(videoQualities.map((quality, qualityIndex) => [
      quality,
      demoVideoUrls[(seed + serverIndex + qualityIndex) % demoVideoUrls.length],
    ])) as Record<VideoQuality, string>;
    return { name, url: qualityUrls['1080p'], qualityUrls };
  });
}

// The artwork always reflects the chosen title; public sample footage is separate demo media.
export const animeData: Anime[] = [
  {
    id: 'solo-leveling', title: 'سولو ليفلينغ', englishTitle: 'Solo Leveling', year: 2024, type: 'مسلسل', genre: 'أكشن، فانتازيا', rating: '9.2',
    image: 'https://i.ibb.co/n84zCKPV/images.jpg',
    backdrop: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1800&q=90',
    description: 'في عالمٍ تغيّر فيه ظهور البوابات حياة البشر، يبدأ أضعف صياد رحلته ليصبح الأقوى على الإطلاق. (سولو ليفلنق، سولو ليفلينج، Solo Leveling)',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `الظل الذي نهض — ${i + 1}`, duration: '24 دقيقة', servers: demoServers('solo-leveling', i + 1) })),
  },
  {
    id: 'demon-slayer', title: 'قاتل الشياطين', englishTitle: 'Demon Slayer', year: 2024, type: 'مسلسل', genre: 'مغامرة، أكشن', rating: '8.9',
    image: 'https://i.ibb.co/hRJyX2ZC/images-2.jpg',
    backdrop: 'https://images.unsplash.com/photo-1614583225154-5fcdda07019e?auto=format&fit=crop&w=1800&q=90',
    description: 'رحلة تانجيرو لإنقاذ أخته ومواجهة الشياطين في مغامرة مليئة بالمشاعر والمعارك. (كيميتسو نو يايبا، Kimetsu no Yaiba، Demon Slayer)',
    episodes: Array.from({ length: 11 }, (_, i) => ({ number: i + 1, title: `طريق الهاشيرا — ${i + 1}`, duration: '23 دقيقة', servers: demoServers('demon-slayer', i + 1) })),
  },
  {
    id: 'your-name', title: 'اسمك', englishTitle: 'Your Name', year: 2016, type: 'فيلم', genre: 'رومانسي، خيال', rating: '9.0',
    image: 'https://images.unsplash.com/photo-1500530856947-b586d89ba3ee?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1500530856947-b586d89ba3ee?auto=format&fit=crop&w=1800&q=90',
    description: 'حكاية خيالية عن خيطٍ غامض يربط بين قلبين ومدينةٍ وقرية تفصل بينهما المسافات. (كيمي نو نا وا، Kimi no Na wa، Your Name)',
    episodes: [{ number: 1, title: 'الفيلم الكامل', duration: '106 دقائق', servers: demoServers('your-name', 1) }],
  },
  {
    id: 'jujutsu-kaisen', title: 'جوجوتسو كايسن', englishTitle: 'Jujutsu Kaisen', year: 2023, type: 'مسلسل', genre: 'أكشن، خارق للطبيعة', rating: '8.8',
    image: 'https://i.ibb.co/FbsdccgV/image.jpg',
    backdrop: 'https://images.unsplash.com/photo-1601850494422-3cf14624b0b3?auto=format&fit=crop&w=1800&q=90',
    description: 'طالب في المدرسة الثانوية يدخل عالم اللعنات بعد ابتلاع تعويذة خطيرة. (جوجوتسو كايسن، جوجتسو كايسن، Jujutsu Kaisen)',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `المواجهة — ${i + 1}`, duration: '24 دقيقة', servers: demoServers('jujutsu-kaisen', i + 1) })),
  },
  {
    id: 'spirited-away', title: 'المخطوفة', englishTitle: 'Spirited Away', year: 2001, type: 'فيلم', genre: 'مغامرة، عائلي', rating: '9.3',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&q=85',
    backdrop: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1800&q=90',
    description: 'تجد فتاة نفسها في عالم الأرواح، وتخوض مغامرة لا تُنسى لاستعادة عائلتها. (سين تو تشيهيرو نو كاميكاكوشي، Spirited Away)',
    episodes: [{ number: 1, title: 'الفيلم الكامل', duration: '125 دقيقة', servers: demoServers('spirited-away', 1) }],
  },
  {
    id: 'blue-lock', title: 'بلو لوك', englishTitle: 'Blue Lock', year: 2023, type: 'مسلسل', genre: 'رياضة، دراما', rating: '8.4',
    image: 'https://i.ibb.co/bRNQYgR1/images-1.jpg',
    backdrop: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1800&q=90',
    description: 'مشروع تدريبي استثنائي يبحث عن المهاجم الأوحد الذي سيقود منتخب اليابان. (بلو لوك، القفل الأزرق، Blue Lock)',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `المهاجم — ${i + 1}`, duration: '23 دقيقة', servers: demoServers('blue-lock', i + 1) })),
  },
  {
    id: 'shingeki-no-kyojin', title: 'Shingeki no Kyojin', englishTitle: 'Shingeki no Kyojin', year: 2013, type: 'مسلسل', genre: 'أكشن، دراما، خيال مظلم', rating: '9.58',
    image: 'https://i.ibb.co/xqvbpfh5/images.jpg',
    backdrop: 'https://i.ibb.co/xqvbpfh5/images.jpg',
    description: 'خلف أسوارٍ ضخمة تحمي البشرية من العمالقة، تندلع معركة مصيرية لتغيير واقع العالم. (اتاك اون تايتن، هجوم العمالقة، Attack on Titan)',
    episodes: Array.from({ length: 25 }, (_, i) => ({ number: i + 1, title: `الحلقة ${i + 1}`, duration: '24 دقيقة', servers: demoServers('shingeki-no-kyojin', i + 1) })),
  },
  {
    id: 'shingeki-no-kyojin-season-2', title: 'Shingeki no Kyojin Season 2', englishTitle: 'Shingeki no Kyojin Season 2', year: 2017, type: 'مسلسل', genre: 'أكشن، دراما، خيال مظلم', rating: '9.62',
    image: 'https://i.ibb.co/Pz5dnqHq/images-1.jpg',
    backdrop: 'https://i.ibb.co/Pz5dnqHq/images-1.jpg',
    description: 'تتكشف أسرار الأسوار والعمالقة وسط مواجهات محتدمة تهدد بقاء البشرية. (اتاك اون تايتن، هجوم العمالقة، Attack on Titan Season 2)',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `الحلقة ${i + 1}`, duration: '24 دقيقة', servers: demoServers('shingeki-no-kyojin-season-2', i + 1) })),
  },
  {
    id: 'shingeki-no-kyojin-season-3', title: 'Shingeki no Kyojin Season 3', englishTitle: 'Shingeki no Kyojin Season 3', year: 2018, type: 'مسلسل', genre: 'أكشن، دراما، خيال مظلم', rating: '9.60',
    image: 'https://i.ibb.co/k2hGxyKZ/images-2.jpg',
    backdrop: 'https://i.ibb.co/k2hGxyKZ/images-2.jpg',
    description: 'صراعات داخلية وحقائق سياسية عميقة تقلب موازين القوى قبل استعادة الجدار. (اتاك اون تايتن، هجوم العمالقة، Attack on Titan Season 3)',
    episodes: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, title: `الحلقة ${i + 1}`, duration: '24 دقيقة', servers: demoServers('shingeki-no-kyojin-season-3', i + 1) })),
  },
  {
    id: 'shingeki-no-kyojin-season-3-part-2', title: 'Shingeki no Kyojin Season 3 Part 2', englishTitle: 'Shingeki no Kyojin Season 3 Part 2', year: 2019, type: 'مسلسل', genre: 'أكشن، دراما، خيال مظلم', rating: '9.62',
    image: 'https://i.ibb.co/m5S8GzLy/images-3.jpg',
    backdrop: 'https://i.ibb.co/m5S8GzLy/images-3.jpg',
    description: 'معركة استعادة شيغانشينا وكشف ما يختبئ وراء البحر لأول مرة. (اتاك اون تايتن، هجوم العمالقة، Attack on Titan Season 3 Part 2)',
    episodes: Array.from({ length: 10 }, (_, i) => ({ number: i + 1, title: `الحلقة ${i + 1}`, duration: '24 دقيقة', servers: demoServers('shingeki-no-kyojin-season-3-part-2', i + 1) })),
  },
  {
    id: 'shingeki-no-kyojin-the-final-season', title: 'Shingeki no Kyojin: The Final Season', englishTitle: 'Shingeki no Kyojin: The Final Season', year: 2021, type: 'مسلسل', genre: 'أكشن، دراما، خيال مظلم', rating: '9.59',
    image: 'https://i.ibb.co/tp7bXC61/IMG.jpg',
    backdrop: 'https://i.ibb.co/tp7bXC61/IMG.jpg',
    description: 'تتصاعد المواجهة النهائية بين مارلي وإيلديا بينما تتخذ القرارات منحىً لا رجعة فيه. (اتاك اون تايتن، هجوم العمالقة، Attack on Titan The Final Season)',
    episodes: Array.from({ length: 16 }, (_, i) => ({ number: i + 1, title: `الحلقة ${i + 1}`, duration: '24 دقيقة', servers: demoServers('shingeki-no-kyojin-the-final-season', i + 1) })),
  },
  {
    id: 'shingeki-no-kyojin-movie-kanketsu-hen', title: 'Shingeki no Kyojin Movie: Kanketsu-hen', englishTitle: 'Shingeki no Kyojin Movie: Kanketsu-hen', year: 2024, type: 'فيلم', genre: 'أكشن، دراما، خيال مظلم', rating: '9.26',
    image: 'https://i.ibb.co/xKGqSY7D/images-4.jpg',
    backdrop: 'https://i.ibb.co/xKGqSY7D/images-4.jpg',
    description: 'الفصل الختامي الملحمي لرحلة إيرين ورفاقه في مواجهة مصير العالم بأسره. (اتاك اون تايتن، هجوم العمالقة، فلم هجوم العمالقة، Attack on Titan Movie)',
    episodes: [{ number: 1, title: 'الفيلم الكامل', duration: '145 دقيقة', servers: demoServers('shingeki-no-kyojin-movie-kanketsu-hen', 1) }],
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
                                               
