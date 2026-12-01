export type LearningStyle = 'Visual' | 'Auditori' | 'Kinestetik';

export interface SubModule {
  id: string;
  title: string;
  summary: string;
  keyFormula: string;
  formulaNote: string;
  sections: {
    heading: string;
    content: string;
    highlight?: string;
  }[];
  workedExample: {
    problem: string;
    known: string[];
    steps: string[];
    answer: string;
  };
}

export interface VideoScene {
  id: string;
  title: string;
  durationSec: number;
  narration: string;
  visualMode: 'momentum' | 'impulse' | 'conservation' | 'collision';
  keyEquation: string;
  caption: string;
}

export interface EssayQuestion {
  id: string;
  prompt: string;
  rubric: string;
  hint: string;
}

export interface ChapterData {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  objective: string;
  estimatedMinutes: number;
  visualImage: string;
  conceptSummary: string;
  videoTitle: string;
  videoScenes: VideoScene[];
  subModules: SubModule[];
  pretestQuestions: EssayQuestion[];
  posttestQuestions: EssayQuestion[];
  simPreset: {
    m1: number;
    v1: number;
    m2: number;
    v2: number;
    elasticity: number;
    focusLabel: string;
  };
}

export const CAPAIAN_PEMBELAJARAN = {
  kode: 'CP-FIS-XI-04',
  judul: 'Mekanika Linear: Momentum, Impuls, dan Tumbukan',
  deskripsi:
    'Peserta didik mampu menganalisis hubungan gaya, impuls, dan perubahan momentum linear serta menerapkan Hukum Kekekalan Momentum dan koefisien restitusi dalam memprediksi dinamika tumbukan pada berbagai fenomena teknologi dan kehidupan sehari-hari.',
  tujuanUmum: [
    'Mendefinisikan momentum sebagai besaran vektor hasil kali massa dan kecepatan serta membandingkan pengaruh keduanya.',
    'Menghitung impuls sebagai gaya rata-rata dikalikan selang waktu kontak dan menginterpretasikan luas di bawah kurva F–t.',
    'Membuktikan teorema impuls-momentum serta penerapannya pada desain keselamatan (airbag, helm, zona remuk).',
    'Menerapkan Hukum Kekekalan Momentum pada sistem terisolasi, peluncuran roket, dan interaksi dua benda.',
    'Mengklasifikasikan tumbukan lenting sempurna, lenting sebagian, dan tidak lenting sama sekali menggunakan koefisien restitusi (e).',
  ],
};

export const KKTP_RUBRIC = [
  {
    interval: '90 – 100',
    kategori: 'Sangat Berkembang',
    status: 'Tuntas Optimal',
    indikator:
      'Mampu menurunkan hubungan impuls-momentum, menganalisis grafik F–t, serta memecahkan kasus tumbukan multi-tahap dengan penalaran matematis dan fisis yang akurat.',
  },
  {
    interval: '75 – 89',
    kategori: 'Berkembang Sesuai Harapan',
    status: 'Tuntas (KKTP Tercapai)',
    indikator:
      'Mampu menjelaskan konsep momentum, impuls, kekekalan momentum, dan koefisien restitusi dengan benar serta menyelesaikan perhitungan standar dengan tepat.',
  },
  {
    interval: '60 – 74',
    kategori: 'Mulai Berkembang',
    status: 'Perlu Penguatan',
    indikator:
      'Memahami rumus dasar p = mv dan I = F·Δt, namun masih sering keliru pada tanda arah vektor kecepatan atau pemilihan nilai koefisien restitusi.',
  },
  {
    interval: '0 – 59',
    kategori: 'Belum Berkembang',
    status: 'Perlu Pendampingan',
    indikator:
      'Belum dapat membedakan konsep gaya, impuls, dan momentum secara konsisten. Direkomendasikan mengulang simulasi PhET dan berdiskusi dengan Asisten AI.',
  },
];

export const CONCEPT_MAP_NODES = [
  {
    id: 'momentum',
    chapterId: 1,
    title: 'Momentum Linear (p)',
    formula: 'p = m · v',
    unit: 'kg·m/s',
    relation: 'Ukuran kelembaman gerak benda bermassa yang memiliki kecepatan',
    x: 20,
    y: 25,
  },
  {
    id: 'impuls',
    chapterId: 2,
    title: 'Impuls (I)',
    formula: 'I = F · Δt = Δp',
    unit: 'N·s',
    relation: 'Gaya yang bekerja dalam selang waktu singkat mengubah momentum benda',
    x: 80,
    y: 25,
  },
  {
    id: 'kekekalan',
    chapterId: 3,
    title: 'Hukum Kekekalan Momentum',
    formula: 'Σp_awal = Σp_akhir',
    unit: 'Sistem Terisolasi',
    relation: 'Jika ΣF_eksternal = 0, total momentum sistem sebelum dan sesudah interaksi konstan',
    x: 25,
    y: 76,
  },
  {
    id: 'tumbukan',
    chapterId: 4,
    title: 'Tumbukan & Restitusi (e)',
    formula: 'e = -(v2\' - v1\') / (v2 - v1)',
    unit: '0 ≤ e ≤ 1',
    relation: 'Mengukur kelentingan interaksi: Lenting Sempurna (e=1), Sebagian (0<e<1), Tidak Lenting (e=0)',
    x: 78,
    y: 76,
  },
];

export const CHAPTERS: ChapterData[] = [
  {
    id: 1,
    code: 'Bab 1',
    title: 'Momentum Linear & Sifat Vektor',
    subtitle: 'Memahami ukuran kesukaran menghentikan benda yang sedang bergerak',
    objective: 'Peserta didik dapat merumuskan momentum linear, menentukan arah vektornya, dan membandingkan momentum dua benda bermassa dan berkecepatan berbeda.',
    estimatedMinutes: 25,
    visualImage: '/src/assets/images/chapter_momentum_visual_1796134073277.jpg',
    conceptSummary:
      'Momentum linear (p) didefinisikan sebagai hasil kali antara massa (m) dan kecepatan (v). Karena kecepatan adalah besaran vektor, momentum juga memiliki besar dan arah.',
    videoTitle: 'Penjelasan Konsep Dasar Momentum Linear',
    videoScenes: [
      {
        id: 'c1-s1',
        title: 'Mengapa Truk Lebih Sulit Dihentikan daripada Sepeda?',
        durationSec: 10,
        narration:
          'Bayangkan truk bermassa besar dan sepeda bergerak pada kecepatan yang sama. Truk jauh lebih sulit dihentikan karena memiliki momentum linear yang lebih besar.',
        visualMode: 'momentum',
        keyEquation: 'p = m × v',
        caption: 'Massa besar pada kecepatan yang sama menghasilkan momentum jauh lebih besar.',
      },
      {
        id: 'c1-s2',
        title: 'Sifat Vektor & Penentuan Tanda Arah',
        durationSec: 10,
        narration:
          'Momentum selalu searah dengan vektor kecepatan. Pada gerak satu dimensi, kita menetapkan arah ke kanan bernilai positif (+) dan arah ke kiri bernilai negatif (-).',
        visualMode: 'momentum',
        keyEquation: 'p⃗ = m · v⃗   [kg·m/s]',
        caption: 'Tanda positif (+) atau negatif (-) sangat krusial dalam menjumlahkan vektor momentum.',
      },
      {
        id: 'c1-s3',
        title: 'Perbandingan Energi Kinetik vs Momentum',
        durationSec: 10,
        narration:
          'Meski sama-sama bergantung pada massa dan kecepatan, energi kinetik adalah skalar sedangkan momentum adalah vektor yang dapat saling meniadakan jika berlawanan arah.',
        visualMode: 'momentum',
        keyEquation: 'Ek = p² / (2m)',
        caption: 'Dua benda berlawanan arah bisa memiliki total momentum nol meskipun total energi kinetiknya tidak nol.',
      },
    ],
    subModules: [
      {
        id: '1-1',
        title: '1.1 Pengertian dan Persamaan Momentum Linear',
        summary: 'Momentum mengukur seberapa kuat kecenderungan benda untuk mempertahankan keadaan geraknya.',
        keyFormula: 'p = m · v',
        formulaNote: 'p = momentum (kg·m/s), m = massa (kg), v = kecepatan (m/s)',
        sections: [
          {
            heading: 'Definisi Fisis Momentum',
            content:
              'Dalam fisika klasik, Isaac Newton menyebut momentum sebagai "kuantitas gerak" suatu benda. Semakin besar massa benda atau semakin cepat benda bergerak, semakin besar gaya yang diperlukan untuk menghentikannya dalam waktu tertentu.',
            highlight: 'Peluru bermassa kecil dapat memiliki momentum signifikan karena kecepatannya sangat tinggi.',
          },
          {
            heading: 'Satuan Internasional (SI)',
            content:
              'Massa diukur dalam kilogram (kg) dan kecepatan dalam meter per sekon (m/s), sehingga satuan SI momentum adalah kg·m/s (setara dengan N·s).',
          },
        ],
        workedExample: {
          problem: 'Sebuah kereta lab bermassa 2,5 kg bergerak ke kanan dengan laju 4 m/s. Berapakah momentumnya?',
          known: ['m = 2,5 kg', 'v = +4 m/s (ke kanan)'],
          steps: ['Gunakan rumus p = m · v', 'p = 2,5 kg × (+4 m/s) = +10 kg·m/s'],
          answer: '10 kg·m/s ke arah kanan',
        },
      },
      {
        id: '1-2',
        title: '1.2 Momentum sebagai Besaran Vektor & Resultan Sistem',
        summary: 'Menjumlahkan momentum beberapa benda wajib memperhitungkan arah geraknya.',
        keyFormula: 'Σp = m₁v₁ + m₂v₂',
        formulaNote: 'Gunakan konvensi + untuk arah kanan/atas dan − untuk arah kiri/bawah.',
        sections: [
          {
            heading: 'Konvensi Tanda Satu Dimensi',
            content:
              'Kesalahan paling umum siswa adalah menjumlahkan besar momentum tanpa tanda arah. Jika benda A bergerak ke kanan (+4 m/s) dan benda B bergerak ke kiri (-3 m/s), kecepatan B wajib dimasukkan sebagai nilai negatif.',
            highlight: 'Selalu tetapkan sumbu acuan terlebih dahulu sebelum memasukkan angka ke rumus!',
          },
          {
            heading: 'Resultan Momentum Dua Dimensi',
            content:
              'Jika dua benda bergerak saling tegak lurus (membentuk sudut 90°), besar momentum total dihitung menggunakan teorema Pythagoras: p_total = √(px² + py²).',
          },
        ],
        workedExample: {
          problem: 'Bola A (2 kg) bergerak ke kanan 5 m/s, sedangkan Bola B (3 kg) bergerak ke kiri 4 m/s. Hitung momentum total sistem!',
          known: ['mA = 2 kg, vA = +5 m/s', 'mB = 3 kg, vB = -4 m/s'],
          steps: [
            'pA = 2 × (+5) = +10 kg·m/s',
            'pB = 3 × (-4) = -12 kg·m/s',
            'Σp = pA + pB = 10 + (-12) = -2 kg·m/s',
          ],
          answer: '2 kg·m/s ke arah kiri',
        },
      },
    ],
    pretestQuestions: [
      {
        id: 'b1-pre-1',
        prompt: 'Sebuah mobil kota bermassa 1.000 kg bergerak dengan kecepatan 10 m/s, sedangkan truk bermassa 4.000 kg bergerak 2,5 m/s. Bandingkan momentum keduanya dan jelaskan mengapa demikian!',
        rubric: 'Siswa harus menghitung p_mobil = 10.000 kg.m/s dan p_truk = 10.000 kg.m/s, lalu menyimpulkan keduanya memiliki besar momentum sama karena produk m*v identik.',
        hint: 'Hitung hasil kali massa dan kecepatan masing-masing kendaraan.',
      },
      {
        id: 'b1-pre-2',
        prompt: 'Mengapa tanda positif (+) dan negatif (-) sangat penting saat menentukan momentum total dua benda yang bergerak saling mendekat?',
        rubric: 'Menjelaskan bahwa momentum adalah besaran vektor yang memiliki arah; arah berlawanan harus diberi tanda berlawanan agar resultan penjumlahan vektornya akurat.',
        hint: 'Ingat perbedaan antara besaran skalar dan besaran vektor.',
      },
    ],
    posttestQuestions: [
      {
        id: 'b1-post-1',
        prompt: 'Dua kereta uji: Kereta X (1,5 kg) melaju ke kanan dengan kecepatan 6 m/s dan Kereta Y (3 kg) melaju ke kiri dengan kecepatan 2 m/s. Hitung momentum masing-masing dan momentum total sistem beserta arahnya.',
        rubric: 'pX = +9 kg.m/s, pY = -6 kg.m/s, total = +3 kg.m/s ke arah kanan.',
        hint: 'Tetapkan arah kanan sebagai positif dan kiri sebagai negatif.',
      },
      {
        id: 'b1-post-2',
        prompt: 'Sebuah bola tenis (0,06 kg) datang ke arah dinding dengan kelajuan 20 m/s lalu memantul tegak lurus dengan kelajuan 15 m/s. Hitung besar perubahan momentum (Δp) bola tersebut!',
        rubric: 'Jika datang = +20 m/s maka pantul = -15 m/s (atau sebaliknya). Δp = m(v_akhir - v_awal) = 0,06(-15 - 20) = -2,1 kg.m/s, besar = 2,1 kg.m/s.',
        hint: 'Perhatikan bahwa arah kecepatan berbalik setelah memantul.',
      },
    ],
    simPreset: { m1: 2.0, v1: 4.0, m2: 4.0, v2: -2.0, elasticity: 1.0, focusLabel: 'Eksplorasi Vektor Momentum' },
  },
  {
    id: 2,
    code: 'Bab 2',
    title: 'Impuls & Teorema Impuls–Momentum',
    subtitle: 'Bagaimana gaya sesaat dan waktu kontak mengubah momentum suatu benda',
    objective: 'Peserta didik dapat menganalisis hubungan gaya, waktu kontak, luas kurva F–t, serta merancang alasan fisis fitur keselamatan modern.',
    estimatedMinutes: 25,
    visualImage: '/src/assets/images/chapter_momentum_visual_1796134073277.jpg',
    conceptSummary:
      'Impuls (I) merupakan hasil kali gaya rata-rata (F) dengan selang waktu kerja gaya (Δt). Secara matematis, impuls sama dengan perubahan momentum benda (I = Δp).',
    videoTitle: 'Teorema Impuls–Momentum dan Kurva Gaya terhadap Waktu',
    videoScenes: [
      {
        id: 'c2-s1',
        title: 'Dari Hukum II Newton ke Teorema Impuls–Momentum',
        durationSec: 10,
        narration:
          'Hukum II Newton menyatakan F = m·a = m·(Δv/Δt). Mengalikan kedua ruas dengan Δt menghasilkan F·Δt = m·Δv, yang kita kenal sebagai Impuls sama dengan Perubahan Momentum.',
        visualMode: 'impulse',
        keyEquation: 'I = F · Δt = m(v₂ - v₁) = Δp',
        caption: 'Gaya yang bekerja selama Δt langsung menghasilkan perubahan momentum Δp.',
      },
      {
        id: 'c2-s2',
        title: 'Rahasia Keselamatan Airbag dan Helm',
        durationSec: 10,
        narration:
          'Saat tabrakan, perubahan momentum pengemudi tetap. Airbag memperpanjang waktu kontak Δt sehingga gaya tumbukan F rata-rata yang diterima tubuh menurun drastis.',
        visualMode: 'impulse',
        keyEquation: 'F_rata-rata = Δp / Δt  (Δt ↑ ⇒ F ↓)',
        caption: 'Memperpanjang waktu kontak mengurangi gaya puncak tanpa mengubah impuls total.',
      },
    ],
    subModules: [
      {
        id: '2-1',
        title: '2.1 Konsep Impuls dan Luas Kurva F–t',
        summary: 'Impuls dapat dihitung langsung dari F·Δt atau melalui luas daerah di bawah grafik gaya terhadap waktu.',
        keyFormula: 'I = F · Δt = Luas Grafik (F–t)',
        formulaNote: 'Satuan Impuls adalah N·s yang ekivalen dengan kg·m/s.',
        sections: [
          {
            heading: 'Gaya Konstan vs Gaya Berubah-ubah',
            content:
              'Pada tumbukan nyata (seperti bola ditendang atau mobil menabrak pembatas), gaya tidak konstan melainkan naik tajam ke puncak lalu turun ke nol. Luas di bawah grafik F terhadap t selalu menyatakan nilai impuls total.',
          },
          {
            heading: 'Aplikasi Prinsip Impuls pada Keselamatan & Olahraga',
            content:
              'Mengapa kiper menarik tangannya ke belakang saat menangkap bola keras, atau mengapa helm memiliki busa tebal? Keduanya bertujuan memperbesar selang waktu kontak Δt agar gaya impulsif F yang dirasakan jauh lebih kecil.',
            highlight: 'Untuk Δp konstan, memperbesar Δt sebesar 5× akan mengecilkan gaya benturan menjadi 1/5 kali semula.',
          },
        ],
        workedExample: {
          problem: 'Sebuah bola 0,5 kg mula-mula diam lalu ditendang selama 0,02 sekon hingga melaju 16 m/s. Hitung impuls dan gaya rata-rata tendangan!',
          known: ['m = 0,5 kg', 'v₁ = 0 m/s', 'v₂ = 16 m/s', 'Δt = 0,02 s'],
          steps: [
            'I = Δp = m(v₂ - v₁) = 0,5 × (16 - 0) = 8 N·s',
            'F = I / Δt = 8 / 0,02 = 400 N',
          ],
          answer: 'Impuls = 8 N·s, Gaya rata-rata = 400 N',
        },
      },
    ],
    pretestQuestions: [
      {
        id: 'b2-pre-1',
        prompt: 'Mengapa saat kita melompat dari tempat tinggi disarankan menekuk lutut ketika menyentuh tanah, bukan meluruskan kaki secara kaku?',
        rubric: 'Menjelaskan bahwa menekuk lutut memperbesar selang waktu perlambatan (Δt), sehingga untuk perubahan momentum (Δp) yang sama, gaya normal benturan pada kaki menjadi lebih kecil.',
        hint: 'Hubungkan dengan I = F · Δt = Δp.',
      },
      {
        id: 'b2-pre-2',
        prompt: 'Bagaimana cara menentukan besar impuls jika diketahui sebuah grafik gaya (F) terhadap waktu (t) berbentuk segitiga?',
        rubric: 'Impuls sama dengan luas daerah di bawah grafik F–t, sehingga dihitung dengan rumus luas segitiga (1/2 × alas Δt × tinggi F_maks).',
        hint: 'Ingat makna geometris integral/luas di bawah kurva F–t.',
      },
    ],
    posttestQuestions: [
      {
        id: 'b2-post-1',
        prompt: 'Sebuah palu bermassa 2 kg bergerak dengan laju 6 m/s menghantam paku dan berhenti dalam waktu 0,01 detik. Hitung impuls dan besar gaya rata-rata yang bekerja pada paku!',
        rubric: 'I = Δp = 2(0 - 6) = -12 N.s (besar 12 N.s). F = 12 / 0,01 = 1.200 N.',
        hint: 'Gunakan I = m(v_akhir - v_awal) lalu bagi dengan Δt.',
      },
      {
        id: 'b2-post-2',
        prompt: 'Jelaskan secara fisis bagaimana sabuk pengaman dan airbag bekerja bersama menerapkan Teorema Impuls–Momentum untuk melindungi penumpang saat tabrakan!',
        rubric: 'Keduanya menahan dan memperlambat tubuh penumpang dalam selang waktu kontak (Δt) yang lebih panjang sebelum berhenti (Δp sama), sehingga gaya benturan rata-rata F berkurang dan tersebar merata.',
        hint: 'Fokus pada variabel Δp, Δt, dan F.',
      },
    ],
    simPreset: { m1: 1.5, v1: 5.0, m2: 3.0, v2: 0.0, elasticity: 0.8, focusLabel: 'Analisis Gaya Impuls & Perubahan Momentum' },
  },
  {
    id: 3,
    code: 'Bab 3',
    title: 'Hukum Kekekalan Momentum',
    subtitle: 'Interaksi dua benda atau lebih pada sistem terisolasi tanpa gaya luar netto',
    objective: 'Peserta didik dapat membuktikan dan menghitung kecepatan akhir benda setelah tumbukan maupun peristiwa tolak-menolak menggunakan kekekalan momentum.',
    estimatedMinutes: 30,
    visualImage: '/src/assets/images/chapter_collision_visual_1796134076359.jpg',
    conceptSummary:
      'Jika tidak ada gaya eksternal netto yang bekerja pada sistem (ΣF_luar = 0), maka jumlah momentum total sistem sebelum interaksi sama dengan jumlah momentum total sesudah interaksi.',
    videoTitle: 'Hukum Kekekalan Momentum pada Sistem Terisolasi',
    videoScenes: [
      {
        id: 'c3-s1',
        title: 'Aksi–Reaksi Newton dan Sistem Terisolasi',
        durationSec: 10,
        narration:
          'Saat dua kereta bertumbukan, gaya yang diberikan kereta 1 ke kereta 2 sama besar dan berlawanan arah dengan gaya kereta 2 ke kereta 1. Akibatnya impuls internal saling meniadakan.',
        visualMode: 'conservation',
        keyEquation: 'F₁₂ = -F₂₁  ⇒  Δp₁ + Δp₂ = 0',
        caption: 'Gaya internal selalu berpasangan dan tidak mengubah total momentum sistem.',
      },
      {
        id: 'c3-s2',
        title: 'Peluncuran Roket & Senapan Tolak Balik',
        durationSec: 10,
        narration:
          'Sebelum roket menyala, momentum total bernilai nol. Ketika gas panas terdorong ke bawah dengan momentum negatif, badan roket meluncur ke atas agar total momentum tetap terjaga.',
        visualMode: 'conservation',
        keyEquation: 'm₁v₁ + m₂v₂ = m₁v₁\' + m₂v₂\'',
        caption: 'Hukum Kekekalan Momentum berlaku di ruang hampa sekalipun!',
      },
    ],
    subModules: [
      {
        id: '3-1',
        title: '3.1 Rumus & Syarat Berlaku Kekekalan Momentum',
        summary: 'Berlaku saat resultan gaya luar nol, misalnya di lintasan licin atau ruang angkasa.',
        keyFormula: 'm₁v₁ + m₂v₂ = m₁v₁\' + m₂v₂\'',
        formulaNote: 'v₁, v₂ = kecepatan sebelum interaksi; v₁\', v₂\' = kecepatan setelah interaksi.',
        sections: [
          {
            heading: 'Peristiwa Ledakan & Tolakan (Recoil)',
            content:
              'Pada peristiwa orang melompat dari perahu atau peluru ditembakkan dari senapan, momentum awal sistem umumnya nol (diam). Setelah interaksi, kedua bagian bergerak berlawanan arah dengan besar momentum yang sama.',
          },
          {
            heading: 'Menghindari Kesalahan Umum',
            content:
              'Selalu periksa arah gerak pasca-tumbukan. Jika kecepatan akhir bernilai negatif dalam perhitungan, artinya benda memantul berbalik arah dari acuan positif.',
            highlight: 'Kekekalan momentum selalu berlaku untuk SEMUA jenis tumbukan selama tidak ada gaya luar.',
          },
        ],
        workedExample: {
          problem: 'Seorang anak bermassa 40 kg berdiri di atas papan luncur 10 kg yang diam, lalu melompat ke depan dengan laju 2 m/s. Berapa kecepatan papan luncur sesaat setelahnya?',
          known: ['m_anak = 40 kg, v_awal = 0', 'm_papan = 10 kg', 'v_anak\' = +2 m/s'],
          steps: [
            'Σp_awal = 0',
            '0 = (40 × 2) + (10 × v_papan\')',
            '10 · v_papan\' = -80 ⇒ v_papan\' = -8 m/s',
          ],
          answer: '8 m/s ke arah berlawanan (ke belakang)',
        },
      },
    ],
    pretestQuestions: [
      {
        id: 'b3-pre-1',
        prompt: 'Mengapa roket tetap dapat berakselerasi di ruang angkasa yang hampa udara meskipun tidak ada udara untuk didorong?',
        rubric: 'Menjelaskan penerapan Hukum Kekekalan Momentum dan Hukum III Newton: roket menyemburkan massa gas panas ke belakang dengan momentum besar sehingga badan roket memperoleh perubahan momentum ke depan.',
        hint: 'Tinjau sistem (roket + bahan bakar gas) sebelum dan sesudah penyalaan.',
      },
      {
        id: 'b3-pre-2',
        prompt: 'Sebutkan syarat utama agar Hukum Kekekalan Momentum Linear berlaku pada suatu sistem benda!',
        rubric: 'Resultan gaya eksternal (gaya luar) yang bekerja pada sistem harus sama dengan nol (sistem terisolasi).',
        hint: 'Perhatikan peran gaya eksternal seperti gesekan.',
      },
    ],
    posttestQuestions: [
      {
        id: 'b3-post-1',
        prompt: 'Sebuah meriam bermassa 500 kg yang diam menembakkan peluru bermassa 5 kg dengan kelajuan 200 m/s ke kanan. Hitung kecepatan tolak balik (recoil) meriam dan jelaskan arahnya!',
        rubric: '0 = 5(200) + 500(v_meriam) => v_meriam = -1000/500 = -2 m/s (2 m/s ke arah kiri/berlawanan).',
        hint: 'Gunakan Σp_awal = 0 = m_peluru·v_peluru\' + m_meriam·v_meriam\'.',
      },
      {
        id: 'b3-post-2',
        prompt: 'Kereta A (3 kg) melaju ke kanan 4 m/s menumbuk Kereta B (2 kg) yang diam. Setelah tumbukan, Kereta B melaju ke kanan 4,8 m/s. Tentukan kecepatan dan arah Kereta A setelah tumbukan!',
        rubric: '3(4) + 2(0) = 3(vA\') + 2(4,8) => 12 = 3vA\' + 9,6 => 3vA\' = 2,4 => vA\' = +0,8 m/s ke kanan.',
        hint: 'Substitusikan ke persamaan mA·vA + mB·vB = mA·vA\' + mB·vB\'.',
      },
    ],
    simPreset: { m1: 3.0, v1: 4.0, m2: 2.0, v2: 0.0, elasticity: 1.0, focusLabel: 'Verifikasi Total Momentum Konstan' },
  },
  {
    id: 4,
    code: 'Bab 4',
    title: 'Tumbukan & Koefisien Restitusi',
    subtitle: 'Membedakan tumbukan lenting sempurna, lenting sebagian, dan tidak lenting sama sekali',
    objective: 'Peserta didik dapat menganalisis kelentingan tumbukan menggunakan koefisien restitusi (e) serta menguji kekekalan energi kinetik.',
    estimatedMinutes: 30,
    visualImage: '/src/assets/images/chapter_collision_visual_1796134076359.jpg',
    conceptSummary:
      'Koefisien restitusi (e) adalah rasio negatif antara kecepatan relatif sesudah tumbukan dan sebelum tumbukan. Nilai e berada pada rentang 0 ≤ e ≤ 1.',
    videoTitle: 'Klasifikasi Tumbukan Berdasarkan Koefisien Restitusi',
    videoScenes: [
      {
        id: 'c4-s1',
        title: 'Tiga Kategori Tumbukan (e = 1, 0 < e < 1, e = 0)',
        durationSec: 10,
        narration:
          'Pada tumbukan lenting sempurna (e = 1), tidak ada energi mekanik yang hilang menjadi panas. Pada tumbukan tidak lenting sama sekali (e = 0), kedua benda menyatu dan bergerak bersama.',
        visualMode: 'collision',
        keyEquation: 'e = -(v₂\' - v₁\') / (v₂ - v₁)',
        caption: 'Semua tumbukan memenuhi kekekalan momentum, namun hanya e = 1 yang mengekalkan Ek.',
      },
      {
        id: 'c4-s2',
        title: 'Tumbukan Bola Memantul di Lantai',
        durationSec: 10,
        narration:
          'Ketika bola dijatuhkan dari ketinggian h₁ dan memantul hingga h₂, koefisien restitusi dapat ditentukan langsung dari akar rasio ketinggian pantulan.',
        visualMode: 'collision',
        keyEquation: 'e = √(h₂ / h₁)',
        caption: 'Semakin kenyal bola dan lantai, semakin mendekati 1 nilai koefisien restitusinya.',
      },
    ],
    subModules: [
      {
        id: '4-1',
        title: '4.1 Jenis-Jenis Tumbukan & Energi Kinetik',
        summary: 'Perbandingan kekekalan momentum, kekekalan energi kinetik, dan nilai e pada tiga jenis tumbukan.',
        keyFormula: 'e = -(v₂\' - v₁\') / (v₂ - v₁)',
        formulaNote: 'e = 1 (Lenting Sempurna) · 0 < e < 1 (Lenting Sebagian) · e = 0 (Tidak Lenting)',
        sections: [
          {
            heading: '1. Tumbukan Lenting Sempurna (e = 1)',
            content:
              'Momentum total kekal DAN energi kinetik total kekal. Contoh ideal: tumbukan bola biliar baja keras atau partikel gas.',
          },
          {
            heading: '2. Tumbukan Lenting Sebagian (0 < e < 1)',
            content:
              'Momentum total kekal, tetapi sebagian energi kinetik berubah menjadi bunyi, panas, atau deformasi sementara. Contoh: bola basket memantul di lantai.',
          },
          {
            heading: '3. Tumbukan Tidak Lenting Sama Sekali (e = 0)',
            content:
              'Setelah bertumbukan kedua benda menempel dan bergerak dengan kecepatan bersama (v₁\' = v₂\' = v\'). Kehilangan energi kinetik mencapai nilai maksimum.',
            highlight: 'Persamaan praktis saat e = 0: m₁v₁ + m₂v₂ = (m₁ + m₂)·v\'',
          },
        ],
        workedExample: {
          problem: 'Gerbong 1 (4.000 kg) bergerak 3 m/s menumbuk Gerbong 2 (2.000 kg) yang diam, lalu keduanya tersambung (e = 0). Hitung kecepatan gabungannya!',
          known: ['m₁ = 4.000 kg, v₁ = 3 m/s', 'm₂ = 2.000 kg, v₂ = 0', 'e = 0'],
          steps: [
            'm₁v₁ + m₂v₂ = (m₁ + m₂) · v\'',
            '4.000(3) + 2.000(0) = 6.000 · v\'',
            'v\' = 12.000 / 6.000 = 2 m/s',
          ],
          answer: '2 m/s ke arah gerak gerbong semula',
        },
      },
    ],
    pretestQuestions: [
      {
        id: 'b4-pre-1',
        prompt: 'Apa perbedaan paling mendasar antara tumbukan lenting sempurna (e = 1) dan tumbukan tidak lenting sama sekali (e = 0) ditinjau dari gerak benda dan energi kinetiknya?',
        rubric: 'Pada e=1, benda berpisah dengan energi kinetik total kekal; pada e=0, kedua benda menyatu bergerak bersama setelah tumbukan dan sebagian energi kinetik hilang menjadi panas/deformasi.',
        hint: 'Bandingkan kondisi kecepatan akhir dan hukum kekekalan energi kinetik.',
      },
      {
        id: 'b4-pre-2',
        prompt: 'Jika bola basket dijatuhkan dari ketinggian 100 cm lalu memantul hanya sampai 64 cm, berapakah perkiraan koefisien restitusinya?',
        rubric: 'e = akar(64/100) = 0,8 (lenting sebagian).',
        hint: 'Gunakan hubungan e = √(h_pantul / h_awal).',
      },
    ],
    posttestQuestions: [
      {
        id: 'b4-post-1',
        prompt: 'Benda A (2 kg, kecepatan 6 m/s ke kanan) menumbuk tidak lenting sama sekali (e = 0) dengan Benda B (4 kg, diam). Hitung kecepatan bersama setelah tumbukan serta berapa Joule energi kinetik yang hilang!',
        rubric: 'v\' = (2*6)/(2+4) = 2 m/s. Ek_awal = 0.5*2*36 = 36 J. Ek_akhir = 0.5*6*4 = 12 J. Energi hilang = 24 J.',
        hint: 'Hitung v\' terlebih dahulu dengan kekekalan momentum, lalu selisihkan Ek_awal dan Ek_akhir.',
      },
      {
        id: 'b4-post-2',
        prompt: 'Mengapa pada setiap jenis tumbukan (termasuk tidak lenting) Hukum Kekekalan Momentum tetap berlaku, sedangkan Energi Kinetik tidak selalu kekal?',
        rubric: 'Momentum selalu kekal selama tidak ada gaya eksternal karena gaya internal aksi-reaksi saling meniadakan; sedangkan energi kinetik dapat terkonversi menjadi bentuk energi lain (panas, bunyi, deformasi plastis).',
        hint: 'Bedakan syarat kekekalan momentum (gaya luar nol) dan sifat konversi energi.',
      },
    ],
    simPreset: { m1: 2.0, v1: 6.0, m2: 4.0, v2: 0.0, elasticity: 0.0, focusLabel: 'Uji Variasi Elastisitas e = 0 hingga e = 1' },
  },
];

export const VARK_QUESTIONS = [
  {
    id: 'q1',
    question: 'Saat pertama kali mempelajari rumus fisika baru seperti Impuls (I = F·Δt), cara mana yang paling membuat Anda cepat paham?',
    options: [
      { label: 'Melihat diagram vektor panah, grafik F–t, dan peta konsep berwarna.', style: 'Visual' as LearningStyle },
      { label: 'Mendengarkan penjelasan lisan guru/video sambil berdiskusi tanya-jawab.', style: 'Auditori' as LearningStyle },
      { label: 'Langsung menggeser slider simulasi tabrakan dan mencoba menghitung kasusnya.', style: 'Kinestetik' as LearningStyle },
    ],
  },
  {
    id: 'q2',
    question: 'Ketika mengerjakan soal tumbukan yang sulit, strategi belajar apa yang paling nyaman bagi Anda?',
    options: [
      { label: 'Menggambar sketsa benda sebelum dan sesudah tumbukan beserta panah arahnya.', style: 'Visual' as LearningStyle },
      { label: 'Membaca soal dengan bersuara pelan atau meminta AI menjelaskan langkah demi langkah.', style: 'Auditori' as LearningStyle },
      { label: 'Menguji angkanya di simulator laboratorium PhET untuk melihat geraknya secara nyata.', style: 'Kinestetik' as LearningStyle },
    ],
  },
  {
    id: 'q3',
    question: 'Bentuk rangkuman materi yang paling mudah Anda ingat sebelum ujian adalah:',
    options: [
      { label: 'Peta konsep visual dan tabel perbandingan rumus yang terstruktur rapi.', style: 'Visual' as LearningStyle },
      { label: 'Rekaman penjelasan suara atau catatan ringkas hasil diskusi kelas online.', style: 'Auditori' as LearningStyle },
      { label: 'Hasil eksperimen simulasi, mini-game kuis, dan latihan praktik langsung.', style: 'Kinestetik' as LearningStyle },
    ],
  },
];

export const INTEREST_OPTIONS = [
  { id: 'Olahraga', label: 'Olahraga (Tendangan Bola, Raket, Tinju)', description: 'Contoh soal dan analogi AI disesuaikan dengan dinamika bola & atlet.' },
  { id: 'Otomotif & Keselamatan', label: 'Otomotif & Keselamatan (Airbag, Zona Remuk)', description: 'Fokus pada rekayasa tabrakan kendaraan dan sistem pengereman.' },
  { id: 'Antariksa & Roket', label: 'Antariksa & Roket (Propulsi & Satelit)', description: 'Studi kasus peluncuran roket dan manuver pesawat luar angkasa.' },
  { id: 'Teknologi Industri', label: 'Teknologi Industri & Robotika', description: 'Aplikasi aktuator impulsif, palu hidrolik, dan otomasi mekanik.' },
];

export interface QuizChallenge {
  id: string;
  chapterId: number;
  type: 'mcq' | 'simulation_target';
  question: string;
  options?: string[];
  correctIndex?: number;
  explanation: string;
  targetParams?: {
    m1: number;
    v1: number;
    m2: number;
    targetMomentum: number;
    minV2: number;
    maxV2: number;
    correctV2: number;
  };
}

export const QUIZ_CHALLENGES: QuizChallenge[] = [
  {
    id: 'qz-1',
    chapterId: 1,
    type: 'mcq',
    question: 'Benda bermassa 4 kg bergerak ke kiri dengan kelajuan 5 m/s. Jika arah kanan ditetapkan positif, momentum benda tersebut adalah...',
    options: ['+20 kg·m/s', '-20 kg·m/s', '+9 kg·m/s', '-1,25 kg·m/s'],
    correctIndex: 1,
    explanation: 'Momentum p = m · v = 4 kg × (-5 m/s) = -20 kg·m/s karena arahnya ke kiri.',
  },
  {
    id: 'qz-2',
    chapterId: 2,
    type: 'mcq',
    question: 'Sebuah benda mengalami perubahan momentum 24 kg·m/s akibat gaya konstan yang bekerja selama 0,4 sekon. Besar gaya rata-rata tersebut adalah...',
    options: ['9,6 N', '24 N', '60 N', '96 N'],
    correctIndex: 2,
    explanation: 'Dari I = F·Δt = Δp, maka F = Δp / Δt = 24 / 0,4 = 60 N.',
  },
  {
    id: 'qz-3',
    chapterId: 1,
    type: 'simulation_target',
    question: 'Misi Vektor Momentum: Benda 1 (m₁ = 2 kg, v₁ = +5 m/s) dan Benda 2 (m₂ = 2 kg). Atur kecepatan awal Benda 2 (v₂) agar total momentum sistem menjadi tepat 0 kg·m/s!',
    explanation: 'Agar p₁ + p₂ = 0, maka 2(5) + 2(v₂) = 0, sehingga v₂ harus bernilai -5 m/s.',
    targetParams: {
      m1: 2,
      v1: 5,
      m2: 2,
      targetMomentum: 0,
      minV2: -8,
      maxV2: 8,
      correctV2: -5,
    },
  },
  {
    id: 'qz-4',
    chapterId: 3,
    type: 'mcq',
    question: 'Senapan bermassa 3 kg diam lalu menembakkan peluru 0,03 kg dengan kecepatan 300 m/s ke kanan. Kecepatan hentakan (recoil) senapan adalah...',
    options: ['3 m/s ke kiri', '3 m/s ke kanan', '9 m/s ke kiri', '0,3 m/s ke kiri'],
    correctIndex: 0,
    explanation: '0 = 0,03(300) + 3(v_senapan) ⇒ 3·v_senapan = -9 ⇒ v_senapan = -3 m/s (ke kiri).',
  },
  {
    id: 'qz-5',
    chapterId: 4,
    type: 'mcq',
    question: 'Pada tumbukan tidak lenting sama sekali (e = 0), pernyataan yang PASTI benar adalah...',
    options: [
      'Energi kinetik sistem selalu kekal',
      'Kedua benda memantul berlawanan arah dengan kelajuan sama',
      'Kedua benda menyatu setelah tumbukan dan momentum totalnya tetap kekal',
      'Impuls total sistem lebih besar daripada perubahan momentumnya',
    ],
    correctIndex: 2,
    explanation: 'Pada e = 0 kedua benda bergerak bersama setelah tumbukan; momentum sistem selalu kekal selama tidak ada gaya luar.',
  },
  {
    id: 'qz-6',
    chapterId: 4,
    type: 'mcq',
    question: 'Sebuah bola dijatuhkan dari ketinggian 4 m dan memantul setinggi 1 m. Koefisien restitusi (e) bola terhadap lantai adalah...',
    options: ['0,25', '0,50', '0,75', '0,80'],
    correctIndex: 1,
    explanation: 'e = √(h₂ / h₁) = √(1 / 4) = √0,25 = 0,50.',
  },
];
