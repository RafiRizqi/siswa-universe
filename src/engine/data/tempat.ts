// Sistem tempat ala KSS: setiap giliran pemain berada di satu tempat dan memilih 1 dari 4 aksi.
// Opsi diacak dengan seed (seed angkatan, minggu, slot, tempat) sehingga bisa diputar ulang,
// tapi selalu memuat satu aksi inti tempat itu agar tetap terkendali.
import { bulanRamadan, MINGGU_17AN, MINGGU_LEBARAN } from "../kalender";
import type { Config } from "../config";
import { Rng } from "../rng";
import {
  SUBTES,
  type Aksi,
  type AksiId,
  type Pemain,
  type Subtes,
  type TokohId,
} from "../types";

export type TempatId =
  | "kelas"
  | "perpus"
  | "kantin"
  | "bk"
  | "lab"
  | "lapangan"
  | "rumah"
  | "bimbel"
  | "kafe"
  | "taman"
  | "kerja"
  | "tokoBuku"
  | "pameran"
  | "klinik"
  | "lokasiUtbk"
  | "kampung";

export type SlotId = 0 | 1 | 2;

export interface DefTempat {
  id: TempatId;
  nama: string;
  ikon: string;
  ongkos: number; // ongkos perjalanan ke tempat ini (rupiah)
  sekolah?: boolean; // hanya saat jam sekolah
  kejadian?: boolean; // hanya muncul saat kejadian tertentu
}

export const TEMPAT: Record<TempatId, DefTempat> = {
  kelas: {
    id: "kelas",
    nama: "Ruang kelas",
    ikon: "🏫",
    ongkos: 0,
    sekolah: true,
  },
  perpus: {
    id: "perpus",
    nama: "Perpustakaan",
    ikon: "📚",
    ongkos: 0,
    sekolah: true,
  },
  kantin: {
    id: "kantin",
    nama: "Kantin",
    ikon: "🍜",
    ongkos: 0,
    sekolah: true,
  },
  bk: { id: "bk", nama: "Ruang BK", ikon: "🗂️", ongkos: 0, sekolah: true },
  lab: {
    id: "lab",
    nama: "Lab komputer",
    ikon: "💻",
    ongkos: 0,
    sekolah: true,
  },
  lapangan: {
    id: "lapangan",
    nama: "Lapangan & ekskul",
    ikon: "⚽",
    ongkos: 0,
    sekolah: true,
  },
  rumah: { id: "rumah", nama: "Rumah", ikon: "🏠", ongkos: 0 },
  bimbel: { id: "bimbel", nama: "Tempat bimbel", ikon: "📝", ongkos: 10_000 },
  kafe: { id: "kafe", nama: "Kafe", ikon: "☕", ongkos: 10_000 },
  taman: { id: "taman", nama: "Taman kota", ikon: "🌳", ongkos: 5_000 },
  kerja: { id: "kerja", nama: "Tempat kerja", ikon: "🧾", ongkos: 0 },
  tokoBuku: { id: "tokoBuku", nama: "Toko buku", ikon: "📖", ongkos: 10_000 },
  pameran: {
    id: "pameran",
    nama: "Pameran kampus",
    ikon: "🎓",
    ongkos: 15_000,
    kejadian: true,
  },
  klinik: {
    id: "klinik",
    nama: "Klinik",
    ikon: "🩺",
    ongkos: 5_000,
    kejadian: true,
  },
  lokasiUtbk: {
    id: "lokasiUtbk",
    nama: "Lokasi UTBK",
    ikon: "🖥️",
    ongkos: 0,
    kejadian: true,
  },
  kampung: {
    id: "kampung",
    nama: "Kampung halaman",
    ikon: "🌾",
    ongkos: 0,
    kejadian: true,
  },
};

export const NAMA_SLOT_TEMPAT = [
  "Jam sekolah",
  "Sepulang sekolah",
  "Malam & akhir pekan",
];

// ---------------------------------------------------------------- opsi

type Kunci = "pilih" | "lemah" | "acak" | "jadwal" | Subtes; // subtes untuk aksi belajar; 'jadwal' = mata pelajaran jam itu
export interface DefOpsi {
  id: string; // unik global, mis. "perpus.belajar"
  tempat: TempatId;
  label: string;
  ket: string;
  aksi: AksiId;
  subtes?: Kunci;
  biaya?: number; // biaya opsi (di luar ongkos tempat)
  inti?: boolean; // aksi utama tempat (minimal satu selalu muncul)
  wajib?: boolean; // selalu muncul di sistem harian (mis. istirahat di rumah)
  energi?: number; // biaya energi khusus (negatif = memulihkan); default dari jenis aksi
  fase?: ("pagi" | "sore" | "malam")[]; // hanya muncul di fase tertentu (sistem harian)
  utangTidur?: number; // mengurangi pemulihan energi malam ini (begadang)
  tokoh?: TokohId; // aksi bersama tokoh cerita (ditampilkan dengan wajah & dialog)
  dialog?: string;
  bobot?: number;
  syarat?: (p: Pemain) => boolean;
  ekstra?: (p: Pemain, cfg: Config, subtes?: Subtes) => void; // efek khusus setelah aksi dasar
}

const naik = (p: Pemain, k: Subtes, v: number, cfg: Config) => {
  p.stats.subtes[k] += v / (1 + p.stats.subtes[k] / cfg.K[k]);
};
const lemah = (p: Pemain): Subtes =>
  [...SUBTES].sort((a, b) => p.stats.subtes[a] - p.stats.subtes[b])[0];

export const OPSI: DefOpsi[] = [
  // ======== Ruang kelas
  {
    id: "kelas.perhatikan",
    tempat: "kelas",
    inti: true,
    bobot: 2,
    label: "Dengarkan guru",
    ket: "Nilai harian naik, materi pelajaran jam ini ikut naik",
    aksi: "tugas",
    subtes: "jadwal",
    ekstra: (p, c, k) => naik(p, k ?? SUBTES[p.minggu % 7], 2, c),
  },
  {
    id: "kelas.catat",
    tempat: "kelas",
    label: "Catat rangkuman",
    ket: "Nilai harian naik sedikit, materi jam ini lebih nempel",
    aksi: "tugas",
    subtes: "jadwal",
    bobot: 1.2,
    ekstra: (p, c, k) => naik(p, k ?? SUBTES[p.minggu % 7], 3, c),
  },
  {
    id: "kelas.latihan",
    tempat: "kelas",
    inti: true,
    label: "Kerjakan latihan buku paket",
    ket: "Belajar materi pelajaran jam ini",
    aksi: "belajar",
    subtes: "jadwal",
  },
  {
    id: "kelas.ngobrol",
    tempat: "kelas",
    label: "Ngobrol dengan teman sebangku",
    ket: "Teman naik, stres turun, nilai harian turun sedikit",
    aksi: "santai",
    bobot: 0.8,
    energi: 1,
    ekstra: (p) => {
      p.stats.relTeman += 2;
      p.stats.mapel -= 0.3;
    },
  },
  {
    id: "kelas.tugas",
    tempat: "kelas",
    label: "Kerjakan tugas di kelas",
    ket: "Nilai harian naik",
    aksi: "tugas",
  },
  {
    id: "kelas.tanya",
    tempat: "kelas",
    label: "Tanya guru materi tersulit",
    ket: "Materi terlemahmu naik",
    aksi: "belajar",
    subtes: "lemah",
    ekstra: (p) => {
      p.relasi.buRatna += 1;
    },
  },
  {
    id: "kelas.diskusi",
    tempat: "kelas",
    label: "Diskusi kelompok",
    ket: "Pilih materi, belajar kelompok + nilai harian",
    aksi: "kelompok",
    subtes: "pilih",
    bobot: 1.4,
    syarat: (p) => p.stats.relTeman >= 40,
    ekstra: (p) => {
      p.stats.mapel += 0.8;
    },
  },
  {
    id: "kelas.presentasi",
    tempat: "kelas",
    label: "Maju presentasi",
    ket: "Nilai harian & prestasi, sedikit tegang",
    aksi: "tugas",
    bobot: 0.6,
    ekstra: (p) => {
      p.stats.prestasi += 0.4;
      p.stats.stres += 2;
    },
  },
  {
    id: "kelas.tidur",
    tempat: "kelas",
    label: "Tidur di kelas",
    ket: "Energi pulih, stres turun, tapi nilai harian turun",
    aksi: "santai",
    bobot: 0.7,
    energi: -12,
    ekstra: (p) => {
      p.stats.stres -= 4;
      p.stats.mapel -= 1;
      p.relasi.buRatna -= 1;
    },
  },
  {
    id: "kelas.kuis",
    tempat: "kelas",
    label: "Ikut kuis dadakan",
    ket: "Nilai harian besar jika paham materi",
    aksi: "tugas",
    bobot: 0.5,
    syarat: (p) => p.minggu <= 23,
    ekstra: (p) => {
      p.stats.mapel += p.stats.subtes[lemah(p)] > 200 ? 2 : 0.5;
    },
  },

  // ======== Perpustakaan
  {
    id: "perpus.belajar",
    tempat: "perpus",
    inti: true,
    label: "Belajar mandiri",
    ket: "Pilih materi yang dipelajari",
    aksi: "belajar",
    subtes: "pilih",
  },
  {
    id: "perpus.kelompok",
    tempat: "perpus",
    inti: true,
    label: "Belajar kelompok",
    ket: "Pilih materi, belajar bareng teman",
    aksi: "kelompok",
    subtes: "pilih",
    bobot: 1.6,
    syarat: (p) => p.stats.relTeman >= 40,
    ekstra: (p) => {
      p.stats.relTeman += 1;
    },
  },
  {
    id: "perpus.latihan",
    tempat: "perpus",
    label: "Latihan soal UTBK",
    ket: "Materi acak, dapat bonus latihan",
    aksi: "belajar",
    subtes: "acak",
    ekstra: (p, c, k) => k && naik(p, k, 2, c),
  },
  {
    id: "perpus.referensi",
    tempat: "perpus",
    label: "Baca buku referensi",
    ket: "Pengetahuan umum & literasi",
    aksi: "belajar",
    subtes: "PPU",
    ekstra: (p, c) => naik(p, "LBI", 2, c),
  },
  {
    id: "perpus.nadia",
    tokoh: "nadia",
    dialog: "Aku bawa rangkuman, belajar bareng yuk?",
    tempat: "perpus",
    label: "Belajar bareng Nadia",
    ket: "Belajar kelompok + makin dekat dengan Nadia",
    aksi: "kelompok",
    subtes: "lemah",
    bobot: 1.4,
    syarat: (p) => p.relasi.nadia >= 45 && p.stats.relTeman >= 40,
    ekstra: (p) => {
      p.relasi.nadia += 3;
    },
  },
  {
    id: "perpus.olimpiade",
    tempat: "perpus",
    label: "Pinjam buku olimpiade",
    ket: "Latihan olimpiade (poin prestasi)",
    aksi: "olimpiade",
    bobot: 0.7,
    syarat: (p) => (p.stats.subtes.PK + p.stats.subtes.PM) / 2 > 170,
  },
  {
    id: "perpus.tidur",
    tempat: "perpus",
    label: "Tidur di pojok baca",
    ket: "Pulihkan tenaga diam-diam",
    aksi: "santai",
    bobot: 0.6,
    energi: -12,
    ekstra: (p) => {
      p.stats.kesehatan += 3;
    },
  },

  // ======== Kantin
  {
    id: "kantin.makan",
    tempat: "kantin",
    inti: true,
    energi: -10,
    label: "Makan bareng teman",
    ket: "Stres turun, relasi teman naik · Rp10rb",
    aksi: "santai",
    biaya: 10_000,
    ekstra: (p) => {
      p.stats.relTeman += 3;
      p.stats.kesehatan += 2;
    },
  },
  {
    id: "kantin.gosip",
    tempat: "kantin",
    label: "Dengar info tryout",
    ket: "Motivasi naik, tahu tren persaingan",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.motivasi += 3;
      p.stats.relTeman += 1;
    },
  },
  {
    id: "kantin.bima",
    tokoh: "bima",
    dialog: "Kuis cepat? Yang kalah traktir es teh!",
    tempat: "kantin",
    label: "Kuis cepat lawan Bima",
    ket: "Materi acak naik, rival makin akrab",
    aksi: "belajar",
    subtes: "acak",
    bobot: 1.2,
    syarat: (p) => p.relasi.bima >= 25,
    ekstra: (p) => {
      p.relasi.bima += 3;
      p.stats.motivasi += 1;
    },
  },
  {
    id: "kantin.jajan",
    tempat: "kantin",
    energi: -6,
    label: "Jajan sepuasnya",
    ket: "Stres turun banyak · Rp20rb",
    aksi: "hiburan",
  },
  {
    id: "kantin.ajak",
    tempat: "kantin",
    label: "Ajak teman bikin grup belajar",
    ket: "Relasi teman naik banyak",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.relTeman += 5;
    },
  },

  // ======== Ruang BK
  {
    id: "bk.konsul",
    tokoh: "buRatna",
    dialog: "Sudah kepikiran mau ambil jurusan apa?",
    tempat: "bk",
    inti: true,
    label: "Konsultasi jurusan",
    ket: "Motivasi naik, dekat dengan Bu Ratna",
    aksi: "santai",
    ekstra: (p) => {
      p.relasi.buRatna += 4;
      p.stats.motivasi += 2;
    },
  },
  {
    id: "bk.curhat",
    tokoh: "buRatna",
    dialog: "Cerita saja, Ibu dengarkan.",
    tempat: "bk",
    label: "Curhat soal tekanan",
    ket: "Stres turun banyak",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 6;
      p.relasi.buRatna += 2;
    },
  },
  {
    id: "bk.kipk",
    tokoh: "buRatna",
    dialog: "Ada beasiswa yang cocok buat kamu.",
    tempat: "bk",
    label: "Tanya info beasiswa",
    ket: "Siapkan rencana biaya kuliah",
    aksi: "santai",
    syarat: (p) => p.ekonomi <= 3,
    ekstra: (p) => {
      p.stats.motivasi += 3;
      p.flags.infoBeasiswa = true;
    },
  },
  {
    id: "bk.tips",
    tokoh: "buRatna",
    dialog: "Ibu punya catatan tips dari kakak kelasmu.",
    tempat: "bk",
    label: "Minta tips UTBK",
    ket: "Dua materi terlemah naik",
    aksi: "belajar",
    subtes: "lemah",
    syarat: (p) => p.relasi.buRatna >= 50,
    ekstra: (p, c) =>
      naik(
        p,
        [...SUBTES].sort((a, b) => p.stats.subtes[a] - p.stats.subtes[b])[1],
        3,
        c,
      ),
  },

  // ======== Lab komputer
  {
    id: "lab.simulasi",
    tempat: "lab",
    inti: true,
    label: "Simulasi UTBK berbasis komputer",
    ket: "Dua materi acak naik, sedikit tegang",
    aksi: "belajar",
    subtes: "acak",
    ekstra: (p, c) => {
      naik(p, SUBTES[(p.minggu * 3) % 7], 2.5, c);
      p.stats.stres += 1;
    },
  },
  {
    id: "lab.video",
    tempat: "lab",
    label: "Belajar dari video",
    ket: "Pilih materi",
    aksi: "belajar",
    subtes: "pilih",
  },
  {
    id: "lab.olimpiade",
    tempat: "lab",
    inti: true,
    label: "Latihan olimpiade",
    ket: "Poin prestasi untuk SNBP",
    aksi: "olimpiade",
    syarat: (p) => !p.flags.alumni && p.minggu <= 23,
  },
  {
    id: "lab.game",
    tempat: "lab",
    label: "Main game diam-diam",
    ket: "Stres turun, nilai harian turun sedikit",
    aksi: "santai",
    bobot: 0.6,
    ekstra: (p) => {
      p.stats.stres -= 5;
      p.stats.mapel -= 0.5;
    },
  },

  // ======== Lapangan & ekskul
  {
    id: "lapangan.olahraga",
    tempat: "lapangan",
    inti: true,
    label: "Olahraga",
    ket: "Kesehatan naik, stres turun",
    aksi: "olahraga",
  },
  {
    id: "lapangan.ekskul",
    tempat: "lapangan",
    label: "Latihan ekskul",
    ket: "Kesehatan, teman, dan sedikit prestasi",
    aksi: "olahraga",
    ekstra: (p) => {
      p.stats.relTeman += 3;
      p.stats.prestasi += 0.3;
    },
  },
  {
    id: "lapangan.lomba",
    tempat: "lapangan",
    label: "Ikut lomba antarkelas",
    ket: "Prestasi & teman naik, capek",
    aksi: "olahraga",
    bobot: 0.5,
    ekstra: (p) => {
      p.stats.prestasi += 1;
      p.stats.relTeman += 4;
      p.stats.kesehatan -= 3;
    },
  },
  {
    id: "lapangan.bima",
    tokoh: "bima",
    dialog: "Futsal satu lawan satu, berani?",
    tempat: "lapangan",
    label: "Tanding futsal lawan Bima",
    ket: "Kesehatan naik, stres turun, rival makin akrab",
    aksi: "olahraga",
    bobot: 1.1,
    syarat: (p) => p.relasi.bima >= 30,
    ekstra: (p) => {
      p.relasi.bima += 3;
      p.stats.stres -= 2;
    },
  },
  {
    id: "lapangan.tribun",
    tempat: "lapangan",
    label: "Menyendiri di tribun",
    ket: "Stres turun",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 5;
    },
  },

  // ======== Rumah
  {
    id: "rumah.istirahat",
    tempat: "rumah",
    inti: true,
    wajib: true,
    label: "Istirahat",
    ket: "Stres turun, kesehatan naik",
    aksi: "istirahat",
  },
  {
    id: "rumah.belajar",
    tempat: "rumah",
    inti: true,
    label: "Belajar malam",
    ket: "Pilih materi",
    aksi: "belajar",
    subtes: "pilih",
  },
  {
    id: "rumah.bantu",
    tempat: "rumah",
    label: "Bantu orang tua",
    ket: "Relasi keluarga naik",
    aksi: "bantuOrtu",
  },
  {
    id: "rumah.pr",
    tempat: "rumah",
    inti: true,
    label: "Kerjakan PR",
    ket: "Nilai harian naik",
    aksi: "tugas",
    bobot: 1.5,
    syarat: (p) => !p.flags.alumni && p.minggu <= 23,
  },
  {
    id: "rumah.begadang",
    tempat: "rumah",
    label: "Begadang belajar",
    ket: "Pilih materi. Energi sekarang hemat, tapi tidur malam ini kurang pulih (−22) dan stres naik",
    aksi: "belajar",
    subtes: "pilih",
    energi: 6,
    utangTidur: 22,
    fase: ["malam"],
    bobot: 1.4,
    ekstra: (p) => {
      p.stats.stres += 2;
    },
  },
  {
    id: "rumah.hp",
    tempat: "rumah",
    label: "Scroll media sosial",
    ket: "Stres turun, motivasi sedikit turun",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 3;
      p.stats.motivasi -= 1;
    },
  },
  {
    id: "rumah.vc",
    tokoh: "nadia",
    dialog: "Lagi apa? Aku capek banget hari ini.",
    tempat: "rumah",
    label: "Video call Nadia",
    ket: "Stres turun, makin dekat",
    aksi: "santai",
    syarat: (p) => p.relasi.nadia >= 50,
    ekstra: (p) => {
      p.relasi.nadia += 3;
      p.stats.stres -= 2;
    },
  },
  {
    id: "rumah.karya",
    tempat: "rumah",
    label: "Latihan berkarya",
    ket: "Portofolio seni",
    aksi: "berkarya",
    syarat: (p) => p.minat === "seni",
  },
  {
    id: "rumah.makan",
    tempat: "rumah",
    energi: -8,
    label: "Makan malam bersama keluarga",
    ket: "Keluarga & kesehatan",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.relKeluarga += 4;
      p.stats.kesehatan += 2;
    },
  },

  // ======== Tempat bimbel
  {
    id: "bimbel.kelas",
    tempat: "bimbel",
    inti: true,
    label: "Ikut kelas bimbel",
    ket: "Pilih materi, naik besar · berbayar",
    aksi: "bimbel",
    subtes: "pilih",
  },
  {
    id: "bimbel.tutor",
    tempat: "bimbel",
    label: "Tanya tutor privat",
    ket: "Materi terlemah naik besar · Rp50rb",
    aksi: "belajar",
    subtes: "lemah",
    biaya: 50_000,
    ekstra: (p, c, k) => k && naik(p, k, 5, c),
  },
  {
    id: "bimbel.tryout",
    tempat: "bimbel",
    label: "Tryout bimbel",
    ket: "Materi acak naik + bonus · Rp25rb",
    aksi: "belajar",
    subtes: "acak",
    biaya: 25_000,
    ekstra: (p, c) => {
      naik(p, SUBTES[(p.minggu + 2) % 7], 3, c);
      p.stats.stres += 2;
    },
  },
  {
    id: "bimbel.bima",
    tokoh: "bima",
    dialog: "Soal PK nomor 7 tadi, kamu bisa?",
    tempat: "bimbel",
    label: "Belajar bareng Bima",
    ket: "Belajar kelompok PK/PM, rival jadi akrab",
    aksi: "kelompok",
    subtes: "PK",
    syarat: (p) => p.relasi.bima >= 35 && p.stats.relTeman >= 40,
    ekstra: (p) => {
      p.relasi.bima += 3;
    },
  },

  // ======== Kafe
  {
    id: "kafe.belajar",
    tempat: "kafe",
    inti: true,
    label: "Belajar sambil ngopi",
    ket: "Pilih materi, stres ikut turun · Rp25rb",
    aksi: "belajar",
    subtes: "pilih",
    biaya: 25_000,
    ekstra: (p) => {
      p.stats.stres -= 3;
    },
  },
  {
    id: "kafe.kelompok",
    tempat: "kafe",
    label: "Kerja kelompok di kafe",
    ket: "Pilih materi, belajar kelompok + teman · Rp25rb",
    aksi: "kelompok",
    subtes: "pilih",
    bobot: 1.3,
    biaya: 25_000,
    syarat: (p) => p.stats.relTeman >= 40,
    ekstra: (p) => {
      p.stats.relTeman += 2;
    },
  },
  {
    id: "kafe.nongkrong",
    tempat: "kafe",
    label: "Nongkrong melepas penat",
    ket: "Stres turun banyak · Rp20rb",
    aksi: "hiburan",
  },
  {
    id: "kafe.nadia",
    tokoh: "nadia",
    dialog: "Kafe ini enak buat nugas, sini duduk!",
    tempat: "kafe",
    label: "Nugas bareng Nadia",
    ket: "Pilih materi, belajar kelompok + makin dekat dengan Nadia · Rp20rb",
    aksi: "kelompok",
    subtes: "pilih",
    biaya: 20_000,
    bobot: 1.2,
    syarat: (p) => p.relasi.nadia >= 50 && p.stats.relTeman >= 40,
    ekstra: (p) => {
      p.relasi.nadia += 3;
    },
  },
  {
    id: "kafe.livemusic",
    tempat: "kafe",
    label: "Nonton live music",
    ket: "Stres & motivasi membaik · Rp35rb",
    aksi: "santai",
    biaya: 35_000,
    bobot: 0.6,
    ekstra: (p) => {
      p.stats.stres -= 8;
      p.stats.motivasi += 3;
    },
  },

  // ======== Taman kota
  {
    id: "taman.jogging",
    tempat: "taman",
    inti: true,
    label: "Jogging sore",
    ket: "Kesehatan naik, stres turun",
    aksi: "olahraga",
  },
  {
    id: "taman.merenung",
    tempat: "taman",
    energi: -4,
    label: "Duduk merenung",
    ket: "Stres turun, motivasi naik",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 6;
      p.stats.motivasi += 2;
    },
  },
  {
    id: "taman.belajar",
    tempat: "taman",
    label: "Belajar di udara terbuka",
    ket: "Pilih materi, tidak terlalu melelahkan",
    aksi: "belajar",
    subtes: "pilih",
    ekstra: (p) => {
      p.stats.stres -= 2;
    },
  },
  {
    id: "taman.piknik",
    tempat: "taman",
    label: "Piknik bareng teman",
    ket: "Teman & stres membaik",
    aksi: "santai",
    syarat: (p) => p.stats.relTeman >= 35,
    ekstra: (p) => {
      p.stats.relTeman += 4;
      p.stats.stres -= 3;
    },
  },

  // ======== Tempat kerja
  {
    id: "kerja.sif",
    tempat: "kerja",
    inti: true,
    label: "Kerja satu sif",
    ket: "Dapat upah, menguras tenaga",
    aksi: "kerja",
  },
  {
    id: "kerja.tambah",
    tempat: "kerja",
    label: "Minta tambahan jam",
    ket: "Upah lebih besar, lebih capek",
    aksi: "kerja",
    ekstra: (p) => {
      p.stats.uang += 40_000;
      p.stats.kesehatan -= 3;
      p.stats.stres += 2;
    },
  },
  {
    id: "kerja.santai",
    tempat: "kerja",
    label: "Kerja sambil hafalan kosakata",
    ket: "Upah lebih kecil, bahasa Inggris naik",
    aksi: "kerja",
    ekstra: (p, c) => {
      p.stats.uang -= 30_000;
      naik(p, "LBE", 3, c);
    },
  },
  {
    id: "kerja.istirahat",
    tempat: "kerja",
    energi: -12,
    label: "Istirahat di gudang",
    ket: "Tidak dapat upah, tapi pulih",
    aksi: "istirahat",
  },

  // ======== Toko buku
  {
    id: "toko.beli",
    tempat: "tokoBuku",
    inti: true,
    label: "Beli buku latihan",
    ket: "Pilih materi, naik besar · Rp60rb",
    aksi: "belajar",
    subtes: "pilih",
    biaya: 60_000,
    ekstra: (p, c, k) => k && naik(p, k, 5, c),
  },
  {
    id: "toko.baca",
    tempat: "tokoBuku",
    label: "Numpang baca gratis",
    ket: "Literasi naik",
    aksi: "belajar",
    subtes: "LBI",
    ekstra: (p, c) => naik(p, "PBM", 1.5, c),
  },
  {
    id: "toko.kakak",
    tempat: "tokoBuku",
    label: "Ngobrol dengan kakak kelas",
    ket: "Tips seleksi, motivasi naik",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.motivasi += 4;
    },
  },
  {
    id: "toko.novel",
    tempat: "tokoBuku",
    label: "Beli novel untuk hiburan",
    ket: "Stres turun, literasi naik sedikit · Rp40rb",
    aksi: "santai",
    biaya: 40_000,
    ekstra: (p, c) => {
      p.stats.stres -= 6;
      naik(p, "LBI", 1, c);
    },
  },

  // ======== Pameran kampus (kejadian)
  {
    id: "pameran.stan",
    tempat: "pameran",
    inti: true,
    label: "Kunjungi stan kampus impian",
    ket: "Motivasi naik banyak",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.motivasi += 6;
    },
  },
  {
    id: "pameran.sesi",
    tempat: "pameran",
    label: "Ikut sesi info SNBP & SNBT",
    ket: "Paham strategi seleksi",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.motivasi += 3;
      p.flags.infoSeleksi = true;
    },
  },
  {
    id: "pameran.mahasiswa",
    tempat: "pameran",
    label: "Tanya-tanya mahasiswa",
    ket: "Stres turun, motivasi naik",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 3;
      p.stats.motivasi += 3;
    },
  },
  {
    id: "pameran.tryout",
    tempat: "pameran",
    label: "Ikut tryout gratis di pameran",
    ket: "Materi acak naik",
    aksi: "belajar",
    subtes: "acak",
    ekstra: (p, c, k) => k && naik(p, k, 2, c),
  },

  // ======== Klinik (kejadian)
  {
    id: "klinik.periksa",
    tempat: "klinik",
    inti: true,
    energi: -20,
    label: "Periksa ke dokter",
    ket: "Kesehatan naik banyak · Rp30rb",
    aksi: "istirahat",
    biaya: 30_000,
    ekstra: (p) => {
      p.stats.kesehatan += 12;
    },
  },
  {
    id: "klinik.vitamin",
    tempat: "klinik",
    energi: -8,
    label: "Beli vitamin",
    ket: "Kesehatan naik · Rp20rb",
    aksi: "santai",
    biaya: 20_000,
    ekstra: (p) => {
      p.stats.kesehatan += 7;
    },
  },
  {
    id: "klinik.konseling",
    tempat: "klinik",
    label: "Konsultasi kelelahan",
    ket: "Stres turun banyak",
    aksi: "istirahat",
    ekstra: (p) => {
      p.stats.stres -= 5;
    },
  },

  // ======== Lokasi UTBK (hari-H)
  {
    id: "utbk.sarapan",
    tempat: "lokasiUtbk",
    inti: true,
    energi: -10,
    label: "Sarapan bergizi & datang awal",
    ket: "Kesehatan naik, stres turun",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.kesehatan += 6;
      p.stats.stres -= 4;
    },
  },
  {
    id: "utbk.rangkuman",
    tempat: "lokasiUtbk",
    label: "Baca rangkuman terakhir",
    ket: "Materi terlemah naik sedikit",
    aksi: "belajar",
    subtes: "lemah",
  },
  {
    id: "utbk.napas",
    tempat: "lokasiUtbk",
    label: "Latihan napas 4-7-8",
    ket: "Stres turun banyak",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 8;
    },
  },
  {
    id: "utbk.teman",
    tempat: "lokasiUtbk",
    label: "Saling menyemangati dengan teman",
    ket: "Motivasi naik",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.motivasi += 4;
      p.stats.relTeman += 2;
    },
  },

  // ======== Kampung halaman (kejadian)
  {
    id: "kampung.keluarga",
    tempat: "kampung",
    inti: true,
    label: "Kumpul keluarga besar",
    ket: "Keluarga naik, dapat uang saku",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.relKeluarga += 8;
      p.stats.uang += 50_000;
    },
  },
  {
    id: "kampung.sawah",
    tempat: "kampung",
    label: "Jalan-jalan ke sawah",
    ket: "Stres turun banyak",
    aksi: "santai",
    ekstra: (p) => {
      p.stats.stres -= 10;
    },
  },
  {
    id: "kampung.nenek",
    tempat: "kampung",
    label: "Bantu nenek di rumah",
    ket: "Keluarga naik",
    aksi: "bantuOrtu",
    ekstra: (p) => {
      p.stats.relKeluarga += 3;
    },
  },
  {
    id: "kampung.teras",
    tempat: "kampung",
    label: "Belajar di teras rumah nenek",
    ket: "Pilih materi",
    aksi: "belajar",
    subtes: "pilih",
  },

  // ======== Kalender Indonesia (hanya muncul di minggunya)
  {
    id: "lapangan.lomba17",
    tempat: "lapangan",
    label: "Lomba 17-an: balap karung",
    ket: "Teman naik, stres turun, ada hadiah kecil",
    aksi: "olahraga",
    bobot: 3,
    syarat: (p) => p.minggu === MINGGU_17AN,
    ekstra: (p) => {
      p.stats.relTeman += 4;
      p.stats.stres -= 3;
      p.stats.uang += 25_000;
    },
  },
  {
    id: "kelas.upacara17",
    tempat: "kelas",
    label: "Latihan paduan suara HUT RI",
    ket: "Motivasi & teman naik",
    aksi: "santai",
    bobot: 2,
    syarat: (p) => p.minggu === MINGGU_17AN,
    ekstra: (p) => {
      p.stats.motivasi += 3;
      p.stats.relTeman += 2;
    },
  },
  {
    id: "kantin.musala",
    tempat: "kantin",
    energi: -8,
    label: "Rehat di musala sekolah",
    ket: "Energi pulih, stres turun",
    aksi: "santai",
    bobot: 2,
    syarat: (p) => bulanRamadan(p.minggu),
    ekstra: (p) => {
      p.stats.stres -= 2;
    },
  },
  {
    id: "taman.ngabuburit",
    tempat: "taman",
    fase: ["sore"],
    label: "Ngabuburit cari takjil",
    ket: "Teman naik, stres turun · Rp15rb",
    aksi: "santai",
    biaya: 15_000,
    bobot: 2.5,
    syarat: (p) => bulanRamadan(p.minggu),
    ekstra: (p) => {
      p.stats.relTeman += 3;
      p.stats.stres -= 3;
    },
  },
  {
    id: "kafe.bukber",
    tempat: "kafe",
    fase: ["sore"],
    label: "Bukber bareng teman sekelas",
    ket: "Teman naik banyak · Rp35rb",
    aksi: "santai",
    biaya: 35_000,
    energi: -6,
    bobot: 2.5,
    syarat: (p) => bulanRamadan(p.minggu),
    ekstra: (p) => {
      p.stats.relTeman += 5;
      p.stats.stres -= 2;
    },
  },
  {
    id: "rumah.takjil",
    tempat: "rumah",
    fase: ["sore"],
    label: "Bantu siapkan buka puasa",
    ket: "Keluarga naik",
    aksi: "bantuOrtu",
    bobot: 2,
    syarat: (p) => !!p.flags.puasa && bulanRamadan(p.minggu),
    ekstra: (p) => {
      p.stats.relKeluarga += 4;
    },
  },
  {
    id: "rumah.tarawih",
    tempat: "rumah",
    fase: ["malam"],
    energi: 4,
    label: "Tarawih lalu tadarus",
    ket: "Stres turun, motivasi & keluarga naik",
    aksi: "santai",
    bobot: 2,
    syarat: (p) => !!p.flags.puasa && bulanRamadan(p.minggu),
    ekstra: (p) => {
      p.stats.stres -= 3;
      p.stats.motivasi += 2;
      p.stats.relKeluarga += 1;
    },
  },
  {
    id: "kampung.silaturahmi",
    tempat: "kampung",
    label: "Silaturahmi Lebaran keliling",
    ket: 'Keluarga naik, dapat THR, ditanya "kapan kuliah?"',
    aksi: "santai",
    bobot: 3,
    syarat: (p) => p.minggu === MINGGU_LEBARAN,
    ekstra: (p) => {
      p.stats.relKeluarga += 6;
      p.stats.uang += 100_000;
      p.stats.stres += 1;
    },
  },
];
export const OPSI_BY_ID = new Map(OPSI.map((o) => [o.id, o]));

// ---------------------------------------------------------------- aturan tempat per slot

export function liburSekolah(minggu: number) {
  return minggu === 24 || minggu === 25 || minggu === 35;
}

// Tempat yang bisa dituju di slot ini.
export function tempatTersedia(
  p: Pemain,
  cfg: Config,
  minggu: number,
  slot: SlotId,
): TempatId[] {
  const sekolahBuka =
    !p.flags.alumni && minggu < cfg.mingguUTBK && !liburSekolah(minggu);
  if (minggu === cfg.mingguUTBK && slot === 0) return ["lokasiUtbk"];
  const luar: TempatId[] = [
    "rumah",
    "bimbel",
    "kafe",
    "taman",
    "kerja",
    "tokoBuku",
  ];
  const kejadian: TempatId[] = [];
  if ((minggu === 14 || minggu === 32) && slot === 1) kejadian.push("pameran");
  if (p.stats.kesehatan < 40) kejadian.push("klinik");
  if ((minggu === 24 || minggu === 35) && slot !== 1) kejadian.push("kampung");
  if (slot === 0 && sekolahBuka)
    return ["kelas", "perpus", "kantin", "bk", "lab", "lapangan", ...kejadian];
  if (slot === 1 && sekolahBuka)
    return [...kejadian, "perpus", "lapangan", ...luar];
  return [
    ...kejadian,
    ...luar,
    ...(slot === 0 ? (["perpus"] as TempatId[]) : []),
  ];
}

export function labelSlot(
  p: Pemain,
  cfg: Config,
  minggu: number,
  slot: SlotId,
): string {
  if (slot === 0) {
    if (minggu === cfg.mingguUTBK) return "Pagi hari-H UTBK";
    if (p.flags.alumni || minggu > cfg.mingguUTBK) return "Pagi";
    if (liburSekolah(minggu)) return "Pagi (libur sekolah)";
  }
  return NAMA_SLOT_TEMPAT[slot];
}

import { hash } from "../rng";
export { hash };

// Empat opsi di sebuah tempat: aksi inti (1–2) + sisanya acak (berbobot, sesuai syarat).
export function opsiDiTempat(
  p: Pemain,
  seed: number,
  minggu: number,
  slot: SlotId,
  tempat: TempatId,
): DefOpsi[] {
  const semua = OPSI.filter(
    (o) => o.tempat === tempat && (!o.syarat || o.syarat(p)),
  );
  const inti = semua.filter((o) => o.inti);
  let pool = semua.filter((o) => !o.inti);
  const rng = new Rng(hash(`${seed}|${minggu}|${slot}|${tempat}`));
  const hasil = [...inti];
  while (hasil.length < 4 && pool.length) {
    const total = pool.reduce((a, o) => a + (o.bobot ?? 1), 0);
    let r = rng.next() * total;
    const pilih =
      pool.find((o) => (r -= o.bobot ?? 1) <= 0) ?? pool[pool.length - 1];
    hasil.push(pilih);
    pool = pool.filter((o) => o !== pilih);
  }
  return hasil;
}

// Subtes untuk opsi belajar: dipilih pemain, terlemah, atau acak yang terkunci per minggu.
export function subtesOpsi(
  o: DefOpsi,
  p: Pemain,
  seed: number,
  minggu: number,
  slot: SlotId,
  dipilih?: Subtes,
): Subtes | undefined {
  if (!o.subtes) return undefined;
  if (o.subtes === "pilih") return dipilih ?? lemah(p);
  if (o.subtes === "lemah") return lemah(p);
  if (o.subtes === "acak" || o.subtes === "jadwal")
    return SUBTES[hash(`${seed}|${minggu}|${slot}|${o.id}`) % 7];
  return o.subtes;
}

export function aksiDariOpsi(o: DefOpsi, subtes?: Subtes): Aksi {
  return {
    id: o.aksi,
    subtes:
      subtes ??
      (o.aksi === "belajar" || o.aksi === "bimbel" || o.aksi === "kelompok"
        ? "PU"
        : undefined),
    opsi: o.id,
  };
}

// Biaya total sebuah opsi: ongkos ke tempat + biaya opsi (biaya aksi dasar seperti bimbel/hiburan dihitung terpisah).
export function biayaOpsi(id: string | undefined): number {
  const o = id ? OPSI_BY_ID.get(id) : undefined;
  if (!o) return 0;
  return TEMPAT[o.tempat].ongkos + (o.biaya ?? 0);
}
