import type { Config } from "../config";
import { dr, efisiensi } from "../simulasi/player";
import { Rng } from "../rng";
import { GENERATOR, tingkatDari } from "./soalGen";
import { SUBTES, type Pemain, type Subtes } from "../types";

// Bank soal orisinal gaya UTBK untuk Tryout Akbar. kunci = indeks opsi yang benar.
export interface Soal {
  id: string;
  subtes: Subtes;
  teks: string;
  opsi: string[];
  kunci: number;
  bahas: string;
  tingkat?: number; // 1 dasar, 2 menengah, 3 sulit (soal generator)
}

const S = (
  id: string,
  subtes: Subtes,
  teks: string,
  opsi: string[],
  kunci: number,
  bahas: string,
): Soal => ({ id, subtes, teks, opsi, kunci, bahas });

export const BANK_SOAL: Soal[] = [
  // ---------------- Penalaran Umum
  S(
    "pu1",
    "PU",
    "Semua siswa kelas XII-A mengikuti tryout. Sebagian peserta tryout mendapat nilai di atas 80. Simpulan yang pasti benar adalah...",
    [
      "Semua siswa XII-A mendapat nilai di atas 80",
      "Sebagian siswa XII-A pasti mendapat nilai di atas 80",
      "Semua siswa XII-A adalah peserta tryout",
      "Tidak ada siswa XII-A yang mendapat nilai di bawah 80",
    ],
    2,
    "Premis pertama langsung menyatakan semua siswa XII-A ikut tryout. Peserta bernilai di atas 80 bisa saja berasal dari kelas lain, jadi pilihan lain tidak pasti.",
  ),
  S(
    "pu2",
    "PU",
    "Lanjutan barisan 3, 6, 11, 18, 27, ... adalah...",
    ["36", "38", "40", "42"],
    1,
    "Selisihnya 3, 5, 7, 9, lalu 11. Jadi 27 + 11 = 38.",
  ),
  S(
    "pu3",
    "PU",
    "Jika hujan turun, lapangan basah. Ternyata lapangan tidak basah. Simpulannya...",
    [
      "Hujan turun",
      "Hujan tidak turun",
      "Lapangan kering karena panas",
      "Tidak dapat disimpulkan",
    ],
    1,
    "Ini modus tollens: jika P maka Q; bukan Q, maka bukan P.",
  ),
  S(
    "pu4",
    "PU",
    "Lanjutan pola huruf A, C, F, J, O, ... adalah...",
    ["S", "T", "U", "V"],
    2,
    "Urutan abjadnya 1, 3, 6, 10, 15 (selisih +2, +3, +4, +5). Berikutnya +6 = 21, yaitu U.",
  ),
  S(
    "pu5",
    "PU",
    "Semua pelari adalah atlet. Sebagian atlet adalah pelajar. Pernyataan yang pasti benar adalah...",
    [
      "Sebagian pelari adalah pelajar",
      "Semua atlet adalah pelari",
      "Ada atlet yang merupakan pelari",
      "Semua pelajar adalah atlet",
    ],
    2,
    "Karena semua pelari termasuk atlet, pasti ada atlet yang pelari. Hubungan pelari dengan pelajar tidak bisa dipastikan.",
  ),
  S(
    "pu6",
    "PU",
    "Rata-rata nilai 4 siswa adalah 75. Jika siswa bernilai 90 keluar dari kelompok, rata-rata 3 siswa sisanya adalah...",
    ["65", "70", "72", "75"],
    1,
    "Total awal 4 × 75 = 300. Dikurangi 90 menjadi 210, dibagi 3 = 70.",
  ),
  S(
    "pu7",
    "PU",
    "Dina lebih tinggi dari Eka. Fajar lebih pendek dari Eka. Gita lebih tinggi dari Dina. Siapa yang paling pendek?",
    ["Dina", "Eka", "Fajar", "Gita"],
    2,
    "Urutannya Gita > Dina > Eka > Fajar.",
  ),
  S(
    "pu8",
    "PU",
    "Lanjutan barisan 2, 6, 18, 54, ... adalah...",
    ["108", "148", "162", "216"],
    2,
    "Setiap suku dikali 3: 54 × 3 = 162.",
  ),

  // ---------------- Pengetahuan & Pemahaman Umum
  S(
    "ppu1",
    "PPU",
    'Sinonim kata "akurat" adalah...',
    ["cepat", "tepat", "rumit", "lambat"],
    1,
    "Akurat berarti teliti, saksama, atau tepat.",
  ),
  S(
    "ppu2",
    "PPU",
    'Antonim kata "fluktuatif" adalah...',
    ["naik-turun", "stabil", "meningkat", "berubah"],
    1,
    "Fluktuatif berarti naik-turun atau tidak tetap, lawannya stabil.",
  ),
  S(
    "ppu3",
    "PPU",
    "Kata yang penulisannya baku adalah...",
    ["apotik", "praktek", "analisis", "nasehat"],
    2,
    "Bentuk bakunya: apotek, praktik, analisis, nasihat.",
  ),
  S(
    "ppu4",
    "PPU",
    'Makna kata "signifikan" dalam kalimat "Nilainya meningkat secara signifikan" adalah...',
    ["sedikit", "berarti", "kebetulan", "diam-diam"],
    1,
    "Signifikan berarti penting atau berarti, menunjukkan perubahan yang cukup besar.",
  ),
  S(
    "ppu5",
    "PPU",
    'Kata yang tepat untuk melengkapi kalimat "Pemerintah ... jalan desa itu tahun lalu" adalah...',
    ["memperbaiki", "perbaikan", "diperbaiki", "pembaikan"],
    0,
    'Subjek "Pemerintah" melakukan tindakan, jadi dibutuhkan verba aktif "memperbaiki".',
  ),
  S(
    "ppu6",
    "PPU",
    'Antonim kata "konvensional" adalah...',
    ["tradisional", "inovatif", "umum", "lazim"],
    1,
    "Konvensional berarti mengikuti kebiasaan lama; lawannya inovatif atau baru.",
  ),
  S(
    "ppu7",
    "PPU",
    "Penulisan kata serapan yang baku adalah...",
    ["kwitansi", "kuitansi", "kwitanse", "kuwitansi"],
    1,
    'Bentuk baku menurut KBBI adalah "kuitansi".',
  ),
  S(
    "ppu8",
    "PPU",
    'Makna kata "kontradiktif" adalah...',
    ["saling mendukung", "bertentangan", "berurutan", "sejalan"],
    1,
    "Kontradiktif berarti bersifat bertentangan.",
  ),

  // ---------------- Pemahaman Bacaan & Menulis
  S(
    "pbm1",
    "PBM",
    "Kalimat yang efektif adalah...",
    [
      "Para siswa-siswa berkumpul di aula.",
      "Para siswa berkumpul di aula.",
      "Para siswa sedang berkumpul di aula sekolah tersebut itu.",
      "Bagi para siswa berkumpul di aula.",
    ],
    1,
    '"Para" sudah menyatakan jamak sehingga tidak perlu kata ulang; "tersebut itu" mubazir; "Bagi" membuat kalimat tidak bersubjek.',
  ),
  S(
    "pbm2",
    "PBM",
    "Penulisan huruf kapital yang tepat adalah...",
    [
      "Rapat diadakan hari senin.",
      "Rapat diadakan hari Senin.",
      "Rapat diadakan Hari senin.",
      "rapat diadakan hari Senin.",
    ],
    1,
    'Nama hari diawali huruf kapital, sedangkan kata "hari" tidak. Awal kalimat juga harus kapital.',
  ),
  S(
    "pbm3",
    "PBM",
    "Kalimat dengan penggunaan koma yang tepat adalah...",
    [
      "Saya membeli buku, pensil, dan penghapus.",
      "Saya membeli, buku pensil dan penghapus.",
      "Saya, membeli buku pensil dan penghapus.",
      "Saya membeli buku pensil, dan, penghapus.",
    ],
    0,
    'Koma dipakai di antara unsur dalam perincian, termasuk sebelum "dan" pada perincian tiga unsur atau lebih.',
  ),
  S(
    "pbm4",
    "PBM",
    'Kata hubung yang tepat: "Ia belajar dengan giat, ... nilainya belum memuaskan."',
    ["sehingga", "karena", "namun", "dan"],
    2,
    'Kedua klausa bertentangan, jadi dibutuhkan konjungsi pertentangan "namun".',
  ),
  S(
    "pbm5",
    "PBM",
    '"Banyak siswa mengikuti bimbel menjelang UTBK. Namun, latihan soal mandiri yang teratur juga terbukti efektif. Yang terpenting adalah konsistensi dan evaluasi hasil latihan." Gagasan utama paragraf tersebut adalah...',
    [
      "Bimbel wajib diikuti agar lolos UTBK",
      "Konsistensi dan evaluasi latihan adalah kunci persiapan",
      "Latihan mandiri lebih buruk daripada bimbel",
      "Siswa tidak perlu belajar mandiri",
    ],
    1,
    "Kalimat terakhir menegaskan inti paragraf: konsistensi dan evaluasi, apa pun cara belajarnya.",
  ),
  S(
    "pbm6",
    "PBM",
    'Kata tidak baku dalam kalimat "Ia sering terlambat karena jadwalnya padat dan aktifitasnya banyak" adalah...',
    ["sering", "terlambat", "jadwalnya", "aktifitasnya"],
    3,
    'Bentuk bakunya "aktivitas", dengan huruf v.',
  ),
  S(
    "pbm7",
    "PBM",
    'Penulisan "di" yang tepat adalah...',
    [
      "Bukunya diletakkan di meja.",
      "Bukunya di letakkan dimeja.",
      "Bukunya diletakkan dimeja.",
      "Bukunya di letakkan di meja.",
    ],
    0,
    '"di" sebagai awalan verba ditulis serangkai (diletakkan), sedangkan "di" sebagai kata depan tempat ditulis terpisah (di meja).',
  ),
  S(
    "pbm8",
    "PBM",
    'Bentuk pasif dari "Panitia mengumumkan hasil seleksi kemarin" adalah...',
    [
      "Hasil seleksi diumumkan panitia kemarin.",
      "Panitia diumumkan hasil seleksi kemarin.",
      "Kemarin panitia mengumumkan hasil seleksi.",
      "Hasil seleksi mengumumkan panitia kemarin.",
    ],
    0,
    'Objek "hasil seleksi" menjadi subjek, dan verba berubah menjadi di-.',
  ),

  // ---------------- Pengetahuan Kuantitatif
  S(
    "pk1",
    "PK",
    "15% dari 240 adalah...",
    ["24", "32", "36", "40"],
    2,
    "0,15 × 240 = 36.",
  ),
  S(
    "pk2",
    "PK",
    "Jika 3x + 5 = 20, maka nilai x adalah...",
    ["3", "4", "5", "6"],
    2,
    "3x = 15, jadi x = 5.",
  ),
  S(
    "pk3",
    "PK",
    "Harga naik dari Rp20.000 menjadi Rp25.000. Persentase kenaikannya adalah...",
    ["5%", "20%", "25%", "30%"],
    2,
    "Kenaikan Rp5.000 dibagi harga awal Rp20.000 = 25%.",
  ),
  S(
    "pk4",
    "PK",
    "Keliling persegi panjang dengan panjang 8 cm dan lebar 5 cm adalah...",
    ["13 cm", "26 cm", "40 cm", "80 cm"],
    1,
    "Keliling = 2 × (8 + 5) = 26 cm.",
  ),
  S(
    "pk5",
    "PK",
    "Rata-rata dari 6, 8, 10, dan 12 adalah...",
    ["8", "9", "10", "36"],
    1,
    "Jumlahnya 36, dibagi 4 = 9.",
  ),
  S(
    "pk6",
    "PK",
    "Peluang muncul mata dadu genap pada satu kali lempar dadu adalah...",
    ["1/6", "1/3", "1/2", "2/3"],
    2,
    "Mata genap ada 3 (2, 4, 6) dari 6 kemungkinan, jadi 3/6 = 1/2.",
  ),
  S(
    "pk7",
    "PK",
    "Nilai dari 2⁵ − 3² adalah...",
    ["19", "23", "25", "41"],
    1,
    "2⁵ = 32 dan 3² = 9, jadi 32 − 9 = 23.",
  ),
  S(
    "pk8",
    "PK",
    "Uang A dan B berbanding 2 : 3. Jika jumlahnya Rp150.000, uang B adalah...",
    ["Rp60.000", "Rp75.000", "Rp90.000", "Rp100.000"],
    2,
    "Uang B = 3/5 × 150.000 = 90.000.",
  ),

  // ---------------- Literasi Bahasa Indonesia
  S(
    "lbi1",
    "LBI",
    '"Sampah plastik di sungai kota meningkat 30 persen dalam lima tahun. Pemerintah kota lalu mewajibkan pasar tradisional menyediakan kantong kain." Tujuan kebijakan tersebut kemungkinan besar adalah...',
    [
      "Menaikkan penjualan kain",
      "Mengurangi sampah plastik",
      "Membersihkan sungai secara langsung",
      "Menutup pasar tradisional",
    ],
    1,
    "Kebijakan muncul sebagai tanggapan atas kenaikan sampah plastik, jadi tujuannya mengurangi plastik.",
  ),
  S(
    "lbi2",
    "LBI",
    "Kalimat yang merupakan opini adalah...",
    [
      "UTBK terdiri atas tujuh subtes.",
      "Tes dilaksanakan berbasis komputer.",
      "Subtes literasi adalah yang paling menyenangkan.",
      "Peserta hanya boleh mengikuti UTBK sekali setahun.",
    ],
    2,
    '"Paling menyenangkan" adalah penilaian pribadi yang tidak bisa dibuktikan secara objektif.',
  ),
  S(
    "lbi3",
    "LBI",
    '"Penelitian di sebuah SMA menunjukkan siswa yang tidur kurang dari enam jam memperoleh nilai rata-rata 12 poin lebih rendah daripada siswa yang tidur delapan jam." Pernyataan yang sesuai dengan teks adalah...',
    [
      "Tidur cukup berkaitan dengan nilai yang lebih baik",
      "Semua siswa yang tidur delapan jam pasti bernilai tinggi",
      "Kurang tidur selalu menyebabkan gagal ujian",
      "Penelitian dilakukan di seluruh Indonesia",
    ],
    0,
    "Teks hanya menunjukkan keterkaitan rata-rata di satu sekolah, bukan kepastian untuk semua orang.",
  ),
  S(
    "lbi4",
    "LBI",
    "Teks yang membandingkan dua jalur seleksi beserta kelebihan dan kekurangannya bertujuan untuk...",
    [
      "Menghibur pembaca",
      "Memberi informasi agar pembaca bisa menimbang pilihan",
      "Menceritakan pengalaman pribadi",
      "Mengajak pembaca membeli produk",
    ],
    1,
    "Perbandingan kelebihan dan kekurangan membantu pembaca mengambil keputusan.",
  ),
  S(
    "lbi5",
    "LBI",
    'Makna kata "kian" dalam kalimat "Persaingan masuk PTN favorit kian ketat" adalah...',
    ["sangat", "semakin", "tidak", "cukup"],
    1,
    '"Kian" berarti makin atau semakin.',
  ),
  S(
    "lbi6",
    "LBI",
    '"Kampus A menerima 50 mahasiswa dari 1.000 pendaftar, sedangkan Kampus B menerima 80 dari 4.000 pendaftar." Simpulan yang tepat adalah...',
    [
      "Kampus A lebih ketat",
      "Kampus B lebih ketat",
      "Keduanya sama ketat",
      "Tidak dapat dibandingkan",
    ],
    1,
    "Peluang di A 5% (1:20), sedangkan di B 2% (1:50). Jadi B lebih ketat.",
  ),
  S(
    "lbi7",
    "LBI",
    "Pada paragraf deduktif, kalimat utama terletak di...",
    [
      "awal paragraf",
      "tengah paragraf",
      "akhir paragraf",
      "awal dan akhir paragraf",
    ],
    0,
    "Deduktif bergerak dari umum ke khusus, jadi gagasan utama ada di awal.",
  ),
  S(
    "lbi8",
    "LBI",
    'Hubungan makna dalam kalimat "Meskipun hujan deras, pertandingan tetap dilanjutkan" adalah...',
    ["sebab-akibat", "pertentangan", "syarat", "tujuan"],
    1,
    '"Meskipun" menandai hubungan konsesif atau pertentangan.',
  ),

  // ---------------- Literasi Bahasa Inggris
  S(
    "lbe1",
    "LBE",
    'The word "improve" is closest in meaning to...',
    ["get better", "get worse", "stay the same", "give up"],
    0,
    '"Improve" means to become better.',
  ),
  S(
    "lbe2",
    "LBE",
    "She ___ to school every day.",
    ["go", "goes", "going", "gone"],
    1,
    'Simple present with a third-person singular subject takes -s/-es: "goes".',
  ),
  S(
    "lbe3",
    "LBE",
    '"Students who review their notes within 24 hours remember much more than those who do not." The main idea is...',
    [
      "Notes are useless",
      "Reviewing notes soon after class helps memory",
      "Students should study 24 hours a day",
      "Memory cannot be improved",
    ],
    1,
    "The sentence links reviewing notes quickly with better memory.",
  ),
  S(
    "lbe4",
    "LBE",
    '"Despite studying hard, he failed the test." The word "despite" shows...',
    ["cause", "contrast", "time", "purpose"],
    1,
    '"Despite" introduces something that contrasts with the result.',
  ),
  S(
    "lbe5",
    "LBE",
    'The opposite of "difficult" is...',
    ["hard", "easy", "tough", "complex"],
    1,
    'Hard, tough, and complex are synonyms; "easy" is the antonym.',
  ),
  S(
    "lbe6",
    "LBE",
    "If I ___ more time, I would join the club.",
    ["have", "had", "will have", "having"],
    1,
    "Second conditional: if + past simple, would + base verb.",
  ),
  S(
    "lbe7",
    "LBE",
    'A guide titled "How to Prepare for Exams" is mainly written to...',
    ["entertain", "instruct", "criticize", "apologize"],
    1,
    'A "how to" guide gives instructions.',
  ),
  S(
    "lbe8",
    "LBE",
    "Which sentence is grammatically correct?",
    ["They was late.", "They were late.", "They is late.", "They be late."],
    1,
    'The plural subject "they" takes "were" in the past tense.',
  ),

  // ---------------- Penalaran Matematika
  S(
    "pm1",
    "PM",
    "Biaya bimbel Rp100.000 per sesi. Paket 10 sesi mendapat diskon 20%. Harga paketnya adalah...",
    ["Rp800.000", "Rp900.000", "Rp980.000", "Rp1.000.000"],
    0,
    "10 × Rp100.000 = Rp1.000.000, dikurangi 20% menjadi Rp800.000.",
  ),
  S(
    "pm2",
    "PM",
    "Sebuah prodi punya 8 kursi dan 120 peminat. Rasio keketatannya adalah...",
    ["1 : 8", "1 : 12", "1 : 15", "1 : 20"],
    2,
    "120 ÷ 8 = 15, jadi 1 kursi diperebutkan 15 orang.",
  ),
  S(
    "pm3",
    "PM",
    "Andi menabung Rp15.000 per minggu. Ia butuh Rp300.000. Berapa minggu ia harus menabung?",
    ["15", "18", "20", "25"],
    2,
    "300.000 ÷ 15.000 = 20 minggu.",
  ),
  S(
    "pm4",
    "PM",
    "Jarak rumah ke sekolah 6 km. Dengan sepeda berkecepatan 12 km/jam, waktu tempuhnya adalah...",
    ["20 menit", "30 menit", "45 menit", "60 menit"],
    1,
    "Waktu = 6 ÷ 12 = 0,5 jam = 30 menit.",
  ),
  S(
    "pm5",
    "PM",
    "Skor tryout 500 naik 10%, lalu turun 10%. Skor akhirnya adalah...",
    ["490", "495", "500", "505"],
    1,
    "500 × 1,1 = 550, lalu 550 × 0,9 = 495.",
  ),
  S(
    "pm6",
    "PM",
    "Rata-rata 3 subtes adalah 600. Agar rata-rata 4 subtes menjadi 620, skor subtes keempat harus...",
    ["640", "660", "680", "700"],
    2,
    "Total yang dibutuhkan 4 × 620 = 2.480. Dikurangi 3 × 600 = 1.800, sisanya 680.",
  ),
  S(
    "pm7",
    "PM",
    'Promo "beli 3 pensil gratis 1". Harga pensil Rp3.000. Untuk mendapat 12 pensil, kamu membayar...',
    ["Rp27.000", "Rp30.000", "Rp33.000", "Rp36.000"],
    0,
    "Setiap 4 pensil hanya bayar 3. Untuk 12 pensil cukup bayar 9 × Rp3.000 = Rp27.000.",
  ),
  S(
    "pm8",
    "PM",
    "Dari 10 pendaftar, 2 orang diterima secara acak. Peluang seorang pendaftar diterima adalah...",
    ["10%", "20%", "25%", "50%"],
    1,
    "2 dari 10 = 1/5 = 20%.",
  ),
  // ---------------- tambahan PPU
  S(
    "ppu9",
    "PPU",
    'Sinonim kata "kendala" adalah...',
    ["hambatan", "tujuan", "peluang", "hasil"],
    0,
    "Kendala berarti halangan atau hambatan.",
  ),
  S(
    "ppu10",
    "PPU",
    'Sinonim kata "rasional" adalah...',
    ["masuk akal", "emosional", "mustahil", "sementara"],
    0,
    "Rasional berarti menurut pikiran yang logis atau masuk akal.",
  ),
  S(
    "ppu11",
    "PPU",
    'Antonim kata "sporadis" adalah...',
    ["jarang", "acak", "rutin", "sesekali"],
    2,
    "Sporadis berarti muncul sesekali dan tidak tentu. Lawannya rutin atau teratur.",
  ),
  S(
    "ppu12",
    "PPU",
    "Kata yang penulisannya baku adalah...",
    ["resiko", "sistim", "risiko", "ijin"],
    2,
    "Bentuk bakunya: risiko, sistem, izin.",
  ),
  S(
    "ppu13",
    "PPU",
    "Kata yang penulisannya baku adalah...",
    ["obyek", "jadual", "kongkret", "jadwal"],
    3,
    "Bentuk bakunya: objek, jadwal, konkret.",
  ),
  S(
    "ppu14",
    "PPU",
    'Sinonim kata "dampak" adalah...',
    ["pengaruh", "sebab", "latar", "alasan"],
    0,
    "Dampak berarti pengaruh kuat yang membawa akibat.",
  ),
  S(
    "ppu15",
    "PPU",
    'Antonim kata "optimis" adalah...',
    ["pesimis", "yakin", "gembira", "realistis"],
    0,
    "Optimis berarti berpengharapan baik; lawannya pesimis.",
  ),
  S(
    "ppu16",
    "PPU",
    'Makna kata "kredibel" adalah...',
    ["dapat dipercaya", "mudah dibeli", "sangat mahal", "banyak dikenal"],
    0,
    "Kredibel berarti dapat dipercaya.",
  ),
  S(
    "ppu17",
    "PPU",
    'Kata yang tepat untuk melengkapi kalimat "Ia ... soal itu dengan teliti" adalah...',
    ["mengerjakan", "dikerjakan", "pekerjaan", "terkerjakan"],
    0,
    'Subjek "Ia" melakukan tindakan, jadi dibutuhkan verba aktif "mengerjakan".',
  ),
  S(
    "ppu18",
    "PPU",
    'Sinonim kata "esensial" adalah...',
    ["mendasar", "tambahan", "mewah", "ringan"],
    0,
    "Esensial berarti perlu sekali atau mendasar.",
  ),
  S(
    "ppu19",
    "PPU",
    "Kata yang penulisannya baku adalah...",
    ["nasehat", "nasihat", "nashihat", "nasiat"],
    1,
    'Bentuk baku menurut KBBI adalah "nasihat".',
  ),
  S(
    "ppu20",
    "PPU",
    'Antonim kata "abstrak" adalah...',
    ["konkret", "rumit", "khayal", "umum"],
    0,
    "Abstrak berarti tidak berwujud; lawannya konkret.",
  ),
  S(
    "ppu21",
    "PPU",
    'Makna kata "proaktif" adalah...',
    [
      "berinisiatif bertindak lebih dulu",
      "menunggu perintah",
      "menolak perubahan",
      "bersikap pasif",
    ],
    0,
    "Proaktif berarti lebih aktif mengambil inisiatif, tidak menunggu.",
  ),
  S(
    "ppu22",
    "PPU",
    'Sinonim kata "relevan" adalah...',
    ["berkaitan", "bertentangan", "berlebihan", "terpisah"],
    0,
    "Relevan berarti bersangkut-paut atau berkaitan.",
  ),
  S(
    "ppu23",
    "PPU",
    'Antonim kata "defisit" adalah...',
    ["surplus", "kekurangan", "utang", "rugi"],
    0,
    "Defisit berarti kekurangan; lawannya surplus atau kelebihan.",
  ),
  S(
    "ppu24",
    "PPU",
    "Penulisan yang benar adalah...",
    ["antar siswa", "antar-siswa", "antarsiswa", "antara siswa"],
    2,
    '"Antar-" adalah bentuk terikat sehingga ditulis serangkai: antarsiswa.',
  ),
  S(
    "ppu25",
    "PPU",
    "Kata yang penulisannya baku adalah...",
    ["karir", "karier", "kariar", "karrier"],
    1,
    'Bentuk baku menurut KBBI adalah "karier".',
  ),

  // ---------------- tambahan PBM
  S(
    "pbm9",
    "PBM",
    "Kalimat yang efektif adalah...",
    [
      "Dia tidak masuk karena sakit.",
      "Dikarenakan dia sakit maka dia tidak masuk.",
      "Dia tidak masuk dikarenakan oleh karena sakit.",
      "Karena sakit, sehingga dia tidak masuk.",
    ],
    0,
    "Kalimat lain memakai dua konjungsi sekaligus (karena...maka, karena...sehingga) atau kata yang mubazir.",
  ),
  S(
    "pbm10",
    "PBM",
    "Penulisan bilangan yang tepat adalah...",
    [
      "50 siswa hadir dalam acara itu.",
      "Lima puluh siswa hadir dalam acara itu.",
      "Limapuluh siswa hadir dalam acara itu.",
      "50 (lima puluh) siswa hadir dalam acara itu.",
    ],
    1,
    'Bilangan di awal kalimat harus ditulis dengan huruf, dan "lima puluh" ditulis terpisah.',
  ),
  S(
    "pbm11",
    "PBM",
    "Penggunaan titik dua yang tepat adalah...",
    [
      "Kita memerlukan alat tulis: pensil, penghapus, dan penggaris.",
      "Kita memerlukan: pensil, penghapus, dan penggaris.",
      "Kita: memerlukan pensil, penghapus, dan penggaris.",
      "Kita memerlukan alat tulis, pensil: penghapus, dan penggaris.",
    ],
    0,
    "Titik dua dipakai sesudah pernyataan lengkap yang diikuti perincian. Titik dua tidak dipakai bila perincian itu pelengkap langsung dari verba.",
  ),
  S(
    "pbm12",
    "PBM",
    'Kata hubung yang tepat: "Ia rajin belajar ... ingin lolos PTN."',
    ["karena", "tetapi", "sehingga", "meskipun"],
    0,
    'Klausa kedua menyatakan alasan, jadi dipakai konjungsi sebab "karena".',
  ),
  S(
    "pbm13",
    "PBM",
    "Kalimat yang TIDAK efektif adalah...",
    [
      "Mereka saling membantu.",
      "Mereka tolong-menolong.",
      "Mereka saling tolong-menolong.",
      "Mereka bekerja sama.",
    ],
    2,
    '"Saling" dan bentuk ulang "tolong-menolong" sama-sama menyatakan hubungan timbal balik, jadi memakai keduanya mubazir.',
  ),
  S(
    "pbm14",
    "PBM",
    '"Banyak siswa belajar sampai larut malam menjelang ujian. Padahal, tidur cukup membantu otak menyimpan materi yang baru dipelajari. Karena itu, mengatur jam tidur sama pentingnya dengan menambah jam belajar." Gagasan utama paragraf tersebut adalah...',
    [
      "Siswa harus belajar sampai larut malam",
      "Mengatur jam tidur penting dalam belajar",
      "Ujian membuat siswa kurang tidur",
      "Otak tidak dapat menyimpan materi",
    ],
    1,
    'Kalimat terakhir (diawali "Karena itu") adalah simpulan yang menjadi gagasan utama.',
  ),
  S(
    "pbm15",
    "PBM",
    "Penulisan kata depan yang tepat adalah...",
    [
      "Ia pergi keperpustakaan.",
      "Ia pergi ke perpustakaan.",
      "Ia pergi ke-perpustakaan.",
      "Ia pergi ke per-pustakaan.",
    ],
    1,
    'Kata depan "ke" ditulis terpisah dari kata yang mengikutinya.',
  ),
  S(
    "pbm16",
    "PBM",
    "Penulisan huruf kapital yang tepat adalah...",
    [
      "Ia kuliah di universitas Gadjah Mada.",
      "Ia kuliah di Universitas Gadjah Mada.",
      "Ia kuliah di Universitas gadjah mada.",
      "Ia kuliah di universitas gadjah Mada.",
    ],
    1,
    "Setiap kata dalam nama lembaga resmi diawali huruf kapital.",
  ),
  S(
    "pbm17",
    "PBM",
    '"Rani menyisihkan Rp10.000 setiap minggu. Setelah setahun, tabungannya cukup untuk membayar biaya pendaftaran tes. Ia tidak perlu meminta uang tambahan kepada orang tuanya." Simpulan yang tepat adalah...',
    [
      "Menabung sedikit demi sedikit dapat memenuhi kebutuhan besar",
      "Biaya pendaftaran tes sangat murah",
      "Orang tua Rani tidak mampu",
      "Rani tidak pernah jajan",
    ],
    0,
    "Teks menunjukkan tabungan kecil yang rutin akhirnya cukup untuk kebutuhan yang lebih besar.",
  ),
  S(
    "pbm18",
    "PBM",
    "Kalimat yang baku adalah...",
    [
      "Rumah dimana ia tinggal sangat nyaman.",
      "Rumah di mana ia tinggal sangat nyaman.",
      "Rumah tempat ia tinggal sangat nyaman.",
      "Rumah yang mana ia tinggal sangat nyaman.",
    ],
    2,
    '"Di mana" dan "yang mana" sebagai penghubung relatif adalah pengaruh bahasa asing. Bentuk yang tepat: "tempat ia tinggal" atau "yang ia tinggali".',
  ),
  S(
    "pbm19",
    "PBM",
    "(1) Setelah itu, rendam beras selama 30 menit. (2) Pertama, cuci beras hingga air bilasan jernih. (3) Terakhir, masak beras dengan api kecil. (4) Tiriskan beras, lalu tambahkan air secukupnya. Urutan yang padu adalah...",
    ["2-1-4-3", "1-2-4-3", "2-4-1-3", "4-2-1-3"],
    0,
    'Penanda urutannya: "Pertama" (2), "Setelah itu" (1), lalu (4), dan "Terakhir" (3).',
  ),
  S(
    "pbm20",
    "PBM",
    "Penulisan yang tepat adalah...",
    [
      "Nilai Rina lebih tinggi dari pada nilai Sari.",
      "Nilai Rina lebih tinggi daripada nilai Sari.",
      "Nilai Rina lebih tinggi dari-pada nilai Sari.",
      "Nilai Rina lebih tinggi darimana nilai Sari.",
    ],
    1,
    '"Daripada" sebagai kata perbandingan ditulis serangkai.',
  ),
  S(
    "pbm21",
    "PBM",
    "Kata yang baku adalah...",
    ["Silahkan", "Silakan", "Sila-kan", "Silaken"],
    1,
    'Bentuk bakunya "silakan", berasal dari kata "sila".',
  ),
  S(
    "pbm22",
    "PBM",
    "(1) Olahraga teratur membantu menjaga kesehatan jantung. (2) Selain itu, olahraga dapat mengurangi stres. (3) Harga sepatu olahraga di mal sedang diskon besar. (4) Karena itu, siswa disarankan berolahraga minimal tiga kali seminggu. Kalimat yang tidak padu adalah...",
    ["(1)", "(2)", "(3)", "(4)"],
    2,
    "Kalimat (3) membahas harga sepatu, tidak berkaitan dengan manfaat olahraga.",
  ),
  S(
    "pbm23",
    "PBM",
    'Kata yang tepat: "Ia ... jadwal belajarnya menjadi lebih teratur."',
    ["merubah", "mengubah", "meubah", "merobah"],
    1,
    'Kata dasarnya "ubah", sehingga bentuk yang benar adalah "mengubah".',
  ),
  S(
    "pbm24",
    "PBM",
    "Kalimat pasif yang tepat adalah...",
    [
      "Surat itu sudah saya kirim.",
      "Surat itu saya sudah kirim.",
      "Surat itu sudah dikirim saya.",
      "Surat itu sudah saya kirimkan oleh saya.",
    ],
    0,
    'Pada pasif dengan pelaku kata ganti, urutannya: keterangan aspek + pelaku + verba ("sudah saya kirim").',
  ),
  S(
    "pbm25",
    "PBM",
    'Kalimat yang memakai kata "agar" dengan tepat adalah...',
    [
      "Ia belajar agar lolos PTN.",
      "Ia belajar agar karena ingin lolos.",
      "Agar ia belajar, sehingga lolos PTN.",
      "Ia belajar, agar dan lolos PTN.",
    ],
    0,
    '"Agar" menyatakan tujuan dan tidak digabung dengan konjungsi lain.',
  ),

  // ---------------- tambahan LBI
  S(
    "lbi9",
    "LBI",
    '"Survei di sebuah kota menemukan 70% siswa memakai ponsel lebih dari lima jam sehari. Kelompok ini juga melaporkan kualitas tidur yang lebih buruk." Simpulan yang paling tepat adalah...',
    [
      "Pemakaian ponsel yang lama berkaitan dengan tidur yang buruk pada siswa di kota itu",
      "Semua siswa Indonesia kurang tidur",
      "Ponsel pasti menyebabkan insomnia",
      "Siswa di kota itu tidak boleh memakai ponsel",
    ],
    0,
    "Data hanya menunjukkan keterkaitan pada siswa di satu kota. Pilihan lain menggeneralisasi berlebihan atau menyimpulkan sebab-akibat.",
  ),
  S(
    "lbi10",
    "LBI",
    "Kalimat yang merupakan fakta adalah...",
    [
      "Perpustakaan sekolah buka pukul 07.00 sampai 15.00.",
      "Perpustakaan itu tempat paling nyaman.",
      "Buku-buku di sana sangat menarik.",
      "Petugasnya sepertinya kurang ramah.",
    ],
    0,
    "Jam buka dapat dibuktikan; pilihan lain adalah penilaian pribadi.",
  ),
  S(
    "lbi11",
    "LBI",
    '"Program itu masih dalam tahap uji coba sehingga hasilnya belum dapat digeneralisasi." Makna kata "digeneralisasi" adalah...',
    ["diberlakukan secara umum", "dirahasiakan", "dihapus", "dibandingkan"],
    0,
    "Generalisasi berarti menarik simpulan yang berlaku umum.",
  ),
  S(
    "lbi12",
    "LBI",
    '"Setiap hari sekolah kita menghasilkan puluhan kilogram sampah. Jika setiap kelas memilah sampah organik dan anorganik, sampah yang bisa didaur ulang akan bertambah. Mari mulai dari kelas kita sendiri." Tujuan penulis adalah...',
    [
      "Mengajak pembaca memilah sampah",
      "Melaporkan berat sampah sekolah",
      "Mengkritik petugas kebersihan",
      "Menjelaskan proses daur ulang",
    ],
    0,
    'Kalimat "Mari mulai..." menunjukkan teks bersifat ajakan.',
  ),
  S(
    "lbi13",
    "LBI",
    '"Peminat Prodi A naik dari 400 menjadi 600 orang, sedangkan kursinya tetap 20." Pernyataan yang benar adalah...',
    [
      "Keketatan berubah dari 1:20 menjadi 1:30",
      "Keketatan tetap",
      "Peluang diterima naik",
      "Kursi bertambah 50%",
    ],
    0,
    "400 ÷ 20 = 20 dan 600 ÷ 20 = 30, jadi persaingan makin ketat.",
  ),
  S(
    "lbi14",
    "LBI",
    '"Karena jalan utama ditutup untuk perbaikan, banyak siswa terlambat pagi ini." Pernyataan yang sesuai adalah...',
    [
      "Penutupan jalan menyebabkan keterlambatan siswa",
      "Siswa terlambat karena bangun kesiangan",
      "Jalan utama rusak karena siswa",
      "Perbaikan jalan sudah selesai",
    ],
    0,
    'Kata "karena" menunjukkan penutupan jalan sebagai penyebab keterlambatan.',
  ),
  S(
    "lbi15",
    "LBI",
    "Pada paragraf induktif, kalimat utama terletak di...",
    ["awal paragraf", "tengah paragraf", "akhir paragraf", "tidak ada"],
    2,
    "Induktif bergerak dari hal khusus ke umum, sehingga simpulan ada di akhir.",
  ),
  S(
    "lbi16",
    "LBI",
    '"Mengulang materi pada hari ke-1, ke-3, dan ke-7 setelah belajar terbukti membuat ingatan lebih awet dibanding membaca ulang semalam suntuk sebelum ujian." Ide pokok kalimat tersebut adalah...',
    [
      "Pengulangan berjarak membuat ingatan lebih awet",
      "Belajar semalam suntuk paling efektif",
      "Ujian sebaiknya ditunda",
      "Membaca ulang tidak berguna sama sekali",
    ],
    0,
    "Teks membandingkan dan menyimpulkan keunggulan pengulangan berjarak.",
  ),
  S(
    "lbi17",
    "LBI",
    '"Agar lolos, Dimas mendaftar ke prodi yang peminatnya sedikit." Asumsi yang mendasari keputusan Dimas adalah...',
    [
      "Prodi berpeminat sedikit lebih mudah dimasuki",
      "Prodi berpeminat sedikit pasti bergengsi",
      "Dimas tidak suka prodi populer",
      "Semua prodi sama sulitnya",
    ],
    0,
    "Keputusan itu masuk akal hanya jika Dimas menganggap persaingan di prodi sepi lebih ringan.",
  ),
  S(
    "lbi18",
    "LBI",
    '"Bimbel pasti meningkatkan skor, sebab rata-rata skor siswa bimbel lebih tinggi." Pernyataan yang paling MELEMAHKAN argumen itu adalah...',
    [
      "Siswa yang ikut bimbel umumnya sudah bernilai tinggi sebelum ikut bimbel",
      "Biaya bimbel cukup mahal",
      "Bimbel diadakan di sore hari",
      "Banyak siswa bimbel berasal dari kota besar",
    ],
    0,
    "Jika siswa bimbel memang sudah pintar sejak awal, skor tinggi mereka belum tentu karena bimbel.",
  ),
  S(
    "lbi19",
    "LBI",
    '"Ia sudah belajar keras. ..., hasilnya belum memuaskan." Kata penghubung antarkalimat yang tepat adalah...',
    ["Namun", "Oleh karena itu", "Selain itu", "Kemudian"],
    0,
    "Kalimat kedua bertentangan dengan harapan dari kalimat pertama.",
  ),
  S(
    "lbi20",
    "LBI",
    'Makna ungkapan "buah bibir" adalah...',
    [
      "bahan pembicaraan orang",
      "kata-kata manis",
      "orang yang pendiam",
      "janji palsu",
    ],
    0,
    '"Buah bibir" berarti sesuatu yang banyak dibicarakan orang.',
  ),
  S(
    "lbi21",
    "LBI",
    '"Rata-rata nilai Kelas A 78, Kelas B 82, dan Kelas C 75." Pernyataan yang benar adalah...',
    [
      "Kelas B memiliki rata-rata tertinggi",
      "Semua siswa Kelas B lebih pintar dari Kelas C",
      "Kelas A paling rendah",
      "Selisih Kelas A dan C adalah 7",
    ],
    0,
    "Rata-rata tertinggi 82 (Kelas B). Rata-rata tidak menunjukkan nilai setiap siswa; selisih A dan C adalah 3.",
  ),
  S(
    "lbi22",
    "LBI",
    '"Perpustakaan buka Senin–Jumat. Siswa boleh meminjam paling banyak tiga buku selama satu minggu. Denda keterlambatan Rp1.000 per hari." Pernyataan yang TIDAK sesuai adalah...',
    [
      "Perpustakaan buka pada hari Sabtu",
      "Siswa boleh meminjam tiga buku",
      "Masa pinjam satu minggu",
      "Terlambat dua hari didenda Rp2.000",
    ],
    0,
    "Teks menyebut perpustakaan hanya buka Senin–Jumat.",
  ),
  S(
    "lbi23",
    "LBI",
    '"Penulis menilai kebijakan itu diputuskan terlalu cepat dan kurang melibatkan guru." Sikap penulis terhadap kebijakan itu adalah...',
    ["kritis", "mendukung penuh", "netral", "tidak peduli"],
    0,
    "Penulis menyoroti kekurangan kebijakan, menunjukkan sikap kritis.",
  ),
  S(
    "lbi24",
    "LBI",
    'Makna kata "kontribusi" dalam kalimat "Setiap anggota memberi kontribusi pada proyek" adalah...',
    ["sumbangan", "hambatan", "kritik", "hukuman"],
    0,
    "Kontribusi berarti sumbangan atau peran serta.",
  ),
  S(
    "lbi25",
    "LBI",
    '"Jalur SNBP memakai nilai rapor dan prestasi, sedangkan SNBT memakai skor UTBK." Pernyataan yang sesuai adalah...',
    [
      "Kedua jalur memakai dasar penilaian yang berbeda",
      "SNBT memakai nilai rapor",
      "SNBP memakai skor UTBK",
      "Kedua jalur memakai dasar yang sama",
    ],
    0,
    "Teks membandingkan dasar penilaian kedua jalur yang berbeda.",
  ),

  // ---------------- tambahan LBE
  S(
    "lbe9",
    "LBE",
    "She has lived in Bandung ___ 2020.",
    ["since", "for", "at", "on"],
    0,
    '"Since" is used with a starting point in time; "for" is used with a duration.',
  ),
  S(
    "lbe10",
    "LBE",
    'The word "rapid" is closest in meaning to...',
    ["fast", "slow", "quiet", "late"],
    0,
    '"Rapid" means happening quickly.',
  ),
  S(
    "lbe11",
    "LBE",
    '"Many students study late at night. However, research suggests that sleep helps the brain store new information." The writer suggests that...',
    [
      "sleep is important for learning",
      "studying at night is always best",
      "research is not useful",
      "students should stop studying",
    ],
    0,
    '"However" introduces the key point: sleep helps memory.',
  ),
  S(
    "lbe12",
    "LBE",
    "The book ___ by millions of people.",
    ["has been read", "have read", "reading", "has read"],
    0,
    "Passive voice with a singular subject: has been + past participle.",
  ),
  S(
    "lbe13",
    "LBE",
    'The opposite of "ancient" is...',
    ["modern", "old", "historic", "classic"],
    0,
    '"Ancient" means very old; the opposite is "modern".',
  ),
  S(
    "lbe14",
    "LBE",
    "If it rains tomorrow, we ___ at home.",
    ["will stay", "stayed", "would stayed", "staying"],
    0,
    "First conditional: if + present simple, will + base verb.",
  ),
  S(
    "lbe15",
    "LBE",
    'The word "reluctant" means...',
    ["unwilling", "eager", "happy", "ready"],
    0,
    '"Reluctant" means not wanting to do something.',
  ),
  S(
    "lbe16",
    "LBE",
    "Neither Tom nor his friends ___ ready.",
    ["is", "are", "be", "being"],
    1,
    'With "neither...nor", the verb agrees with the nearer subject ("friends" → "are").',
  ),
  S(
    "lbe17",
    "LBE",
    '"Get 50% off all notebooks this week only! Visit our store today." The text is mainly intended to...',
    ["persuade", "describe", "apologize", "narrate"],
    0,
    "An advertisement tries to persuade readers to buy.",
  ),
  S(
    "lbe18",
    "LBE",
    "He is interested ___ science.",
    ["in", "on", "at", "of"],
    0,
    'The correct collocation is "interested in".',
  ),
  S(
    "lbe19",
    "LBE",
    '"The teacher collected the essays and graded them in one night." The word "them" refers to...',
    ["the essays", "the teacher", "the night", "the students"],
    0,
    '"Them" refers back to the plural noun that was graded: the essays.',
  ),
  S(
    "lbe20",
    "LBE",
    "I look forward to ___ you.",
    ["meeting", "meet", "met", "be meet"],
    0,
    'In "look forward to", "to" is a preposition, so it is followed by a gerund.',
  ),
  S(
    "lbe21",
    "LBE",
    '"Plastic waste takes hundreds of years to break down. Recycling and reducing single-use plastic can help protect the environment." The main idea is...',
    [
      "Reducing and recycling plastic helps the environment",
      "Plastic breaks down quickly",
      "Recycling is too expensive",
      "The environment cannot be protected",
    ],
    0,
    "The text presents a problem and the solution that helps the environment.",
  ),
  S(
    "lbe22",
    "LBE",
    'In "The test was hard. However, most students passed," the word "however" signals...',
    ["contrast", "addition", "example", "time"],
    0,
    '"However" introduces an idea that contrasts with the previous one.',
  ),
  S(
    "lbe23",
    "LBE",
    "There ___ many books on the shelf.",
    ["are", "is", "be", "was"],
    0,
    '"Many books" is plural, so "there are".',
  ),
  S(
    "lbe24",
    "LBE",
    '"Rina brought an umbrella although the sky was clear in the morning." We can infer that Rina...',
    [
      "thought it might rain later",
      "lost her umbrella",
      "saw dark clouds in the morning",
      "dislikes umbrellas",
    ],
    0,
    '"Although the sky was clear" suggests she expected the weather might change.',
  ),
  S(
    "lbe25",
    "LBE",
    'The word "obtain" is closest in meaning to...',
    ["get", "lose", "sell", "give"],
    0,
    '"Obtain" means to get or acquire.',
  ),
];

export const SOAL_PER_TRYOUT = 5;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Pilih 5 soal dari 5 subtes berbeda. PU/PK/PM dibuat generator sesuai kemampuan (adaptif),
// subtes bahasa diambil dari bank soal, memprioritaskan yang belum pernah keluar.
export function pilihSoalTryout(p: Pemain, minggu: number): Soal[] {
  const rng = new Rng(hashString(`${p.id}|${minggu}`));
  const subtes = rng.shuffle([...SUBTES]).slice(0, SOAL_PER_TRYOUT);
  return subtes.map((k) => {
    const gen = GENERATOR[k];
    const semua = BANK_SOAL.filter((s) => s.subtes === k);
    const baru = semua.filter((s) => !p.flags[`soal_${s.id}`]);
    let s: Soal;
    if (gen && (rng.chance(0.75) || !baru.length)) {
      const t = tingkatDari(p.stats.subtes[k]);
      const g = rng.pick(gen);
      const m = g(rng, t);
      s = {
        id: `gen-${k}-${minggu}`,
        subtes: k,
        teks: m.teks,
        opsi: [m.benar, ...m.pengecoh],
        kunci: 0,
        bahas: m.bahas,
        tingkat: t,
      };
    } else s = rng.pick(baru.length ? baru : semua);
    // acak urutan opsi agar posisi kunci tidak bisa ditebak
    const urut = rng.shuffle(s.opsi.map((_, i) => i));
    return {
      ...s,
      opsi: urut.map((i) => s.opsi[i]),
      kunci: urut.indexOf(s.kunci),
    };
  });
}

// Satu soal kilat untuk subtes tertentu (sistem harian). Deterministik dari `kunci`.
export function buatSoalKilat(p: Pemain, k: Subtes, kunci: string): Soal {
  const rng = new Rng(hashString(`kilat|${kunci}`));
  const gen = GENERATOR[k];
  const semua = BANK_SOAL.filter((s) => s.subtes === k);
  const baru = semua.filter((s) => !p.flags[`soal_${s.id}`]);
  let s: Soal;
  if (gen && (rng.chance(0.8) || !baru.length)) {
    const t = tingkatDari(p.stats.subtes[k]);
    const m = rng.pick(gen)(rng, t);
    s = {
      id: `kilat-${k}-${hashString(kunci)}`,
      subtes: k,
      teks: m.teks,
      opsi: [m.benar, ...m.pengecoh],
      kunci: 0,
      bahas: m.bahas,
      tingkat: t,
    };
  } else s = rng.pick(baru.length ? baru : semua);
  const urut = rng.shuffle(s.opsi.map((_, i) => i));
  return {
    ...s,
    opsi: urut.map((i) => s.opsi[i]),
    kunci: urut.indexOf(s.kunci),
  };
}

// UTBK Hari H: 2 soal per subtes (14 soal), dikerjakan pemain sendiri dengan batas waktu.
// Deterministik dari seed; soal bank tidak boleh kembar dalam satu paket.
export const SOAL_HARI_H_PER_SUBTES = 2;
export function soalHariH(p: Pemain, seed: number): Soal[] {
  const out: Soal[] = [];
  const dipakai = new Set<string>();
  for (const k of SUBTES)
    for (let i = 0; i < SOAL_HARI_H_PER_SUBTES; i++) {
      let s = buatSoalKilat(p, k, `hariH|${seed}|${k}|${i}`);
      for (let c = 1; c < 8 && dipakai.has(s.id); c++)
        s = buatSoalKilat(p, k, `hariH|${seed}|${k}|${i}|${c}`);
      dipakai.add(s.id);
      out.push({ ...s, id: `${s.id}#H${i}` });
    }
  return out;
}

// Proporsi benar per subtes dari jawaban Hari H.
export function akurasiHariH(
  soal: Soal[],
  jawaban: (number | null)[],
): Record<Subtes, number> {
  const benar = {} as Record<Subtes, number>;
  const total = {} as Record<Subtes, number>;
  soal.forEach((q, i) => {
    total[q.subtes] = (total[q.subtes] ?? 0) + 1;
    benar[q.subtes] = (benar[q.subtes] ?? 0) + (jawaban[i] === q.kunci ? 1 : 0);
  });
  const out = {} as Record<Subtes, number>;
  for (const k of SUBTES) out[k] = total[k] ? (benar[k] ?? 0) / total[k] : 0.5;
  return out;
}

// Versi ringan untuk bot: subtes yang sama persis dengan pilihSoalTryout (urutan acak identik),
// tanpa membuat teks soal. Bot hanya butuh subtes & kunci untuk menjawab.
export function soalTryoutBot(p: Pemain, minggu: number): Soal[] {
  const rng = new Rng(hashString(`${p.id}|${minggu}`));
  const subtes = rng.shuffle([...SUBTES]).slice(0, SOAL_PER_TRYOUT);
  return subtes.map((k) => ({
    id: `bot-${k}-${minggu}`,
    subtes: k,
    teks: "",
    opsi: ["", "", "", ""],
    kunci: 0,
    bahas: "",
  }));
}

// Diagnosis untuk pemain: subtes terlemah (dibobot rumpun) dan subtes yang paling sering salah di tryout.
export function diagnosis(p: Pemain, cfg: Config) {
  const w = cfg.bobotRumpun[p.minat];
  const lemah = [...SUBTES].sort(
    (a, b) => p.stats.subtes[a] / w[a] - p.stats.subtes[b] / w[b],
  );
  const salah: Record<string, { benar: number; total: number }> = {};
  for (const t of p.tryout) {
    t.subtes.forEach((k, i) => {
      salah[k] ??= { benar: 0, total: 0 };
      salah[k].total++;
      if (t.hasil?.[i]) salah[k].benar++;
    });
  }
  const seringSalah = Object.entries(salah)
    .filter(([, v]) => v.total >= 1 && v.benar < v.total)
    .sort((a, b) => a[1].benar / a[1].total - b[1].benar / b[1].total)
    .map(([k]) => k as Subtes);
  const fokus =
    seringSalah.find((k) => lemah.slice(0, 3).includes(k)) ?? lemah[0];
  return {
    lemah: lemah.slice(0, 3),
    seringSalah: seringSalah.slice(0, 3),
    fokus,
    akurasi: salah,
  };
}

// Hasil tryout: benar menaikkan stat subtes itu lebih banyak; salah tetap belajar dari pembahasan.
export function terapkanTryout(
  p: Pemain,
  soal: Soal[],
  jawaban: (number | null)[],
  cfg: Config,
  no: number,
  minggu: number,
) {
  const e = efisiensi(p.stats);
  let benar = 0;
  soal.forEach((s, i) => {
    p.flags[`soal_${s.id}`] = true;
    const ok = jawaban[i] === s.kunci;
    if (ok) benar++;
    const dasar = ok ? cfg.tryoutBenar : cfg.tryoutSalah;
    p.stats.subtes[s.subtes] +=
      dasar *
      (1 + p.bonus.belajar[s.subtes]) *
      e *
      dr(p.stats.subtes[s.subtes], cfg.K[s.subtes]);
  });
  if (benar === soal.length)
    p.stats.motivasi = Math.min(100, p.stats.motivasi + 5);
  p.stats.stres = Math.min(100, p.stats.stres + 2);
  p.tryout.push({
    no,
    minggu,
    benar,
    total: soal.length,
    subtes: soal.map((s) => s.subtes),
    hasil: soal.map((s, i) => jawaban[i] === s.kunci),
  });
  return benar;
}

// Simulasi jawaban bot: peluang benar naik seiring stat subtes.
export function jawabanBot(p: Pemain, soal: Soal[], rng: Rng): number[] {
  return soal.map((s) => {
    const peluang = Math.max(
      0.3,
      Math.min(0.92, 0.3 + (p.stats.subtes[s.subtes] - 150) / 350),
    );
    return rng.chance(peluang) ? s.kunci : (s.kunci + 1) % s.opsi.length;
  });
}
