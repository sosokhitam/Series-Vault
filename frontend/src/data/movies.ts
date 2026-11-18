export interface Movie {
  id: string;
  title: string;
  displayTitle: string;
  titleStyle?: 'default' | 'interstellar' | 'batman' | 'spiderman' | 'inception' | 'witcher' | 'avengers';
  type: 'Film' | 'Serial';
  categories: string[];
  rating: number;
  year: number;
  duration: string;
  posterUrl: string;
  fallbackPosterUrl: string;
  backdropUrl: string;
  overview: string;
  directorOrCreator: string;
  cast: string[];
  featured?: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon: 'film' | 'serial' | 'action' | 'drama' | 'scifi' | 'comedy';
  matchKey: string;
}

export interface HeroSlide {
  id: string;
  badge: string;
  titleLine1: string;
  titleLine2: string;
  titleHighlight: string;
  description: string;
  backgroundImage: string;
  ctaText: string;
  ctaLink: string;
  secondaryText: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    badge: 'KATALOG MINI FILM & SERIAL',
    titleLine1: 'Temukan tontonan',
    titleLine2: 'favoritmu di',
    titleHighlight: 'SeriesVault',
    description:
      'Jelajahi berbagai film dan serial, kelola playlist pribadimu, serta bagikan ulasan dan rating untuk tontonan terbaikmu.',
    backgroundImage: '/images/hero-cinematic.jpg',
    ctaText: 'Mulai Jelajahi',
    ctaLink: '#rekomendasi',
    secondaryText: 'Lihat Selengkapnya'
  },
  {
    id: 'slide-2',
    badge: 'SCI-FI MASTERPIECE',
    titleLine1: 'Jelajahi dimensi ruang',
    titleLine2: 'dan waktu di',
    titleHighlight: 'Interstellar',
    description:
      'Misi melintasi lubang cacing untuk mencari planet baru demi masa depan umat manusia yang berada di ambang kepunahan.',
    backgroundImage: 'https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    ctaText: 'Lihat Film',
    ctaLink: '#rekomendasi',
    secondaryText: 'Detail Sinopsis'
  },
  {
    id: 'slide-3',
    badge: 'DARK NOIR & THRILLER',
    titleLine1: 'Keadilan dari',
    titleLine2: 'kegelapan malam di',
    titleHighlight: 'Gotham City',
    description:
      'The Batman menguak jejak korupsi terdalam dan menghadapi teka-teki mematikan dari sang pembunuh berantai, The Riddler.',
    backgroundImage: 'https://image.tmdb.org/t/p/w1280/tRS6jvPM9qPrrnx2KRx3ew96Yot.jpg',
    ctaText: 'Tonton Sekarang',
    ctaLink: '#rekomendasi',
    secondaryText: 'Lihat Trailer'
  },
  {
    id: 'slide-4',
    badge: 'EPIC DARK FANTASY',
    titleLine1: 'Takdir dan sihir',
    titleLine2: 'di benua terkutuk',
    titleHighlight: 'The Witcher',
    description:
      'Kisah Geralt dari Rivia, pemburu monster mutan yang terikat takdir dengan putri pelarian dan penyihir berkekuatan luar biasa.',
    backgroundImage: 'https://image.tmdb.org/t/p/w1280/foGkPxpw9h8zln81j63mix5B7m8.jpg',
    ctaText: 'Mulai Menonton',
    ctaLink: '#rekomendasi',
    secondaryText: 'Daftar Episode'
  }
];

export const POPULAR_CATEGORIES: Category[] = [
  { id: 'film', name: 'Film', icon: 'film', matchKey: 'Film' },
  { id: 'serial', name: 'Serial', icon: 'serial', matchKey: 'Serial' },
  { id: 'action', name: 'Action', icon: 'action', matchKey: 'Action' },
  { id: 'drama', name: 'Drama', icon: 'drama', matchKey: 'Drama' },
  { id: 'scifi', name: 'Sci-Fi', icon: 'scifi', matchKey: 'Sci-Fi' },
  { id: 'comedy', name: 'Komedi', icon: 'comedy', matchKey: 'Komedi' }
];

export const MOVIES_DATA: Movie[] = [
  {
    id: 'interstellar',
    title: 'Interstellar',
    displayTitle: 'INTERSTELLAR',
    titleStyle: 'interstellar',
    type: 'Film',
    categories: ['Sci-Fi', 'Drama', 'Adventure'],
    rating: 8.7,
    year: 2014,
    duration: '2j 49m',
    posterUrl: '/images/poster-interstellar.jpg',
    fallbackPosterUrl: '/images/card-interstellar.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    overview:
      'Ketika Bumi menghadapi kehancuran akibat bencana kekeringan pangan, sekelompok penjelajah luar angkasa menembus batas lubang cacing untuk mencari planet baru yang layak huni bagi kelangsungan umat manusia.',
    directorOrCreator: 'Christopher Nolan',
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain', 'Michael Caine'],
    featured: true
  },
  {
    id: 'batman',
    title: 'The Batman',
    displayTitle: 'THE BATMAN',
    titleStyle: 'batman',
    type: 'Film',
    categories: ['Action', 'Crime', 'Drama'],
    rating: 8.1,
    year: 2022,
    duration: '2j 56m',
    posterUrl: '/images/batman_kod.jpg',
    fallbackPosterUrl: '/images/card-batman.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/tRS6jvPM9qPrrnx2KRx3ew96Yot.jpg',
    overview:
      'Dalam tahun keduanya memerangi kejahatan di Gotham City, Batman membongkar korupsi politik yang melibatkan keluarganya sendiri saat memburu The Riddler, pembunuh berantai bertopeng yang menargetkan para elit kota.',
    directorOrCreator: 'Matt Reeves',
    cast: ['Robert Pattinson', 'Zoë Kravitz', 'Paul Dano', 'Colin Farrell'],
    featured: true
  },
  {
    id: 'spiderman',
    title: 'Spider-Man: No Way Home',
    displayTitle: 'SPIDER-MAN NO WAY HOME',
    titleStyle: 'spiderman',
    type: 'Film',
    categories: ['Action', 'Sci-Fi', 'Adventure'],
    rating: 8.9,
    year: 2021,
    duration: '2j 28m',
    posterUrl: '/images/poster-spiderman.jpg',
    fallbackPosterUrl: '/images/card-spiderman.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/14QbnygCuTO0vl7CAFmPf1fgZfV.jpg',
    overview:
      'Setelah identitas rahasianya diungkap oleh Mysterio, Peter Parker meminta bantuan Doctor Strange untuk memantrai dunia agar melupakan identitasnya. Namun sihir itu pecah dan memanggil musuh-musuh legendaris dari alam semesta lain.',
    directorOrCreator: 'Jon Watts',
    cast: ['Tom Holland', 'Zendaya', 'Benedict Cumberbatch', 'Willem Dafoe', 'Alfred Molina'],
    featured: true
  },
  {
    id: 'inception',
    title: 'Inception',
    displayTitle: 'INCEPTION',
    titleStyle: 'inception',
    type: 'Film',
    categories: ['Sci-Fi', 'Action', 'Thriller'],
    rating: 8.8,
    year: 2010,
    duration: '2j 28m',
    posterUrl: '/images/inception_ljs.jpg',
    fallbackPosterUrl: '/images/card-inception.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    overview:
      'Dom Cobb adalah pencuri handal dengan spesialisasi seni ekstraksi: mencuri rahasia berharga dari alam bawah sadar manusia saat bermimpi. Misi terbesarnya bukanlah mencuri ide, melainkan menanamkan ide ke dalam benak sasaran.',
    directorOrCreator: 'Christopher Nolan',
    cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page', 'Tom Hardy', 'Ken Watanabe'],
    featured: true
  },
  {
    id: 'witcher',
    title: 'The Witcher',
    displayTitle: 'THE WITCHER',
    titleStyle: 'witcher',
    type: 'Serial',
    categories: ['Drama', 'Action', 'Sci-Fi'],
    rating: 8.2,
    year: 2019,
    duration: '3 Musim (24 Ep)',
    posterUrl: '/images/witcher_cZ0.jpg',
    fallbackPosterUrl: '/images/card-witcher.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/foGkPxpw9h8zln81j63mix5B7m8.jpg',
    overview:
      'Geralt dari Rivia, seorang pemburu monster mutan, mengembara di benua penuh kekacauan di mana monster buas dan manusia licik kerap tak ada bedanya. Takdirnya terhubung erat dengan Putri Cirilla yang memiliki kekuatan kuno.',
    directorOrCreator: 'Lauren Schmidt Hissrich',
    cast: ['Henry Cavill', 'Anya Chalotra', 'Freya Allan', 'Joey Batey'],
    featured: true
  },
  {
    id: 'avengers',
    title: 'Avengers: Endgame',
    displayTitle: 'AVENGERS ENDGAME',
    titleStyle: 'avengers',
    type: 'Film',
    categories: ['Action', 'Sci-Fi', 'Adventure'],
    rating: 8.9,
    year: 2019,
    duration: '3j 01m',
    posterUrl: '/images/poster-avengers.jpg',
    fallbackPosterUrl: '/images/card-avengers.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
    overview:
      'Menyusul peristiwa pelenyapan separuh kehidupan semesta oleh Thanos, para Avengers yang tersisa harus merapatkan barisan, melakukan perjalanan menembus waktu, dan mempertaruhkan segalanya demi mengembalikan mereka yang lenyap.',
    directorOrCreator: 'Anthony Russo, Joe Russo',
    cast: ['Robert Downey Jr.', 'Chris Evans', 'Mark Ruffalo', 'Chris Hemsworth', 'Scarlett Johansson'],
    featured: true
  },
  {
    id: 'deadpool',
    title: 'Deadpool & Wolverine',
    displayTitle: 'DEADPOOL & WOLVERINE',
    titleStyle: 'default',
    type: 'Film',
    categories: ['Komedi', 'Action', 'Sci-Fi'],
    rating: 8.0,
    year: 2024,
    duration: '2j 08m',
    posterUrl: 'https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    fallbackPosterUrl: '/images/card-batman.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/yDHYTjA3R0ne84GuT43G17ZOxvL.jpg',
    overview:
      'Wade Wilson yang lesu kembali terjun ke medan aksi bersama Wolverine untuk menyelamatkan dunianya dari ancaman keruntuhan multiverse.',
    directorOrCreator: 'Shawn Levy',
    cast: ['Ryan Reynolds', 'Hugh Jackman', 'Emma Corrin', 'Matthew Macfadyen'],
    featured: false
  },
  {
    id: 'stranger-things',
    title: 'Stranger Things',
    displayTitle: 'STRANGER THINGS',
    titleStyle: 'default',
    type: 'Serial',
    categories: ['Serial', 'Sci-Fi', 'Drama'],
    rating: 8.6,
    year: 2016,
    duration: '4 Musim (34 Ep)',
    posterUrl: 'https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
    fallbackPosterUrl: '/images/card-witcher.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
    overview:
      'Ketika seorang bocah laki-laki menghilang secara misterius di kota kecil Hawkins, Indiana, teman-temannya menemukan gadis berkekuatan psikokinesis dan terowongan ke dimensi Upside Down.',
    directorOrCreator: 'The Duffer Brothers',
    cast: ['Millie Bobby Brown', 'Finn Wolfhard', 'Winona Ryder', 'David Harbour'],
    featured: false
  }
];
