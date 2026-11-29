export type StatItem = {
  id: 'tickets' | 'validated' | 'visitors' | 'revenue';
  label: string;
  value: string;
  change: string;
  spark: number[];
};

export type ActivityItem = {
  id: string;
  title: string;
  time: string;
  tone: 'blue' | 'emerald' | 'amber';
};

export type BannerSlide = {
  id: string;
  src: string;
  alt: string;
};

export const bannerSlides: BannerSlide[] = [
  {
    id: 'slide-1',
    src: '/slide1.jpg',
    alt: 'Pantai Berbatu Eksotis',
  },
  {
    id: 'slide-2',
    src: '/slide2.jpg',
    alt: 'Wisata Alam Liar - Kawanan Gajah',
  },
  {
    id: 'slide-3',
    src: '/slide3.jpg',
    alt: 'Air Terjun Tersembunyi di Hutan Tropis',
  },
];
