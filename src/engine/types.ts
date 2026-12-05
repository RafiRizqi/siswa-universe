export const SUBTES = ["PU", "PPU", "PBM", "PK", "LBI", "LBE", "PM"] as const;
export type Subtes = (typeof SUBTES)[number];

export const SUBTES_NAMA: Record<Subtes, string> = {
  PU: "Penalaran Umum",
  PPU: "Pengetahuan & Pemahaman Umum",
  PBM: "Pemahaman Bacaan & Menulis",
  PK: "Pengetahuan Kuantitatif",
  LBI: "Literasi Bahasa Indonesia",
  LBE: "Literasi Bahasa Inggris",
  PM: "Penalaran Matematika",
};

export type Rumpun = "saintek" | "soshum" | "seni";
export type JenisPT = "PTN" | "PTS";
// 1 = paling top ... 6 = regional. 'SV' = kategori Seni & Vokasi.
export type Tier = 1 | 2 | 3 | 4 | 5 | 6;
export type Kategori = Tier | "SV";

export interface Kampus {
  id: string;
  nama: string;
  jenis: JenisPT;
  kategori: Kategori;
}

export interface Prodi {
  id: string; // `${kampusId}:${kode}`
  kampusId: string;
  nama: string;
  rumpun: Rumpun;
  butuhPortofolio: boolean;
}

export type EkonomiTier = 1 | 2 | 3 | 4 | 5;

export interface Stats {
  subtes: Record<Subtes, number>; // tanpa batas atas
  mapel: number; // nilai mapel sekolah, tanpa batas atas
  prestasi: number; // poin prestasi, tanpa batas atas
  portofolio: number; // portofolio seni, tanpa batas atas
  stres: number; // 0-100
  kesehatan: number; // 0-100
  motivasi: number; // 0-100
  relKeluarga: number; // 0-100
  relTeman: number; // 0-100
  uang: number; // rupiah
}

export type AksiId =
  | "belajar"
  | "bimbel"
  | "tugas"
  | "kelompok"
  | "istirahat"
  | "hiburan"
  | "bantuOrtu"
  | "kerja"
  | "olahraga"
  | "olimpiade"
  | "berkarya"
  | "santai"; // aktivitas ringan (ngobrol, konsultasi, menyendiri); efek khususnya dari opsi tempat

export interface Aksi {
  id: AksiId;
  subtes?: Subtes; // untuk belajar, bimbel, kelompok
  opsi?: string; // id opsi tempat (sistem tempat); menambah biaya & efek khusus
}

export type Slot = "sepulangSekolah" | "malam" | "akhirPekan";
export const SLOTS: Slot[] = ["sepulangSekolah", "malam", "akhirPekan"];
export type RencanaMinggu = [Aksi, Aksi, Aksi];

// Bonus dari perlengkapan sekolah & almamater (sudah dibatasi lewat batasiBonus).
export interface Bonus {
  belajar: Record<Subtes, number>; // fraksi tambahan kenaikan subtes, mis. 0.06 = +6%
  tugas: number; // tambahan kenaikan nilai rapor
  prestasi: number; // tambahan poin prestasi
  ujian: number; // tambahan skor TKA & UTBK
  stres: number; // pengurangan kenaikan stres (0.1 = stres naik 10% lebih lambat)
  motivasiAwal: number; // poin
  uangAwal: number; // rupiah
}

export type TokohId = "nadia" | "bima" | "buRatna";

// Kondisi mingguan, diundi di akhir minggu sebelumnya sehingga terlihat sebelum memilih rencana.
export type KondisiId = "normal" | "semangat" | "lelah" | "galau" | "fokus";
export type LatarId =
  "sulung" | "ortuGuru" | "merantau" | "tunggal" | "pedagang" | "ramai";
export type DaerahId = "jabodetabek" | "kotaJawa" | "luarJawa" | "tigaT";

export interface RiwayatTryout {
  no: number;
  minggu: number;
  benar: number;
  total: number;
  subtes: Subtes[];
  hasil?: boolean[]; // benar/salah per soal
}

export interface Pemain {
  id: string; // ID publik, mis. SIM-7Q4K2X
  nama: string;
  bonus: Bonus;
  ekonomi: EkonomiTier;
  minat: Rumpun;
  stats: Stats;
  minggu: number; // 1..TOTAL_MINGGU
  burnoutSisa: number; // minggu wajib istirahat
  sakitSisa: number;
  beasiswaMinggu: number; // sisa minggu bimbel gratis
  flags: Record<string, boolean>;
  relasi: Record<TokohId, number>; // kedekatan dengan tokoh cerita, 0-100
  tryout: RiwayatTryout[];
  jenuh: Record<string, number>; // kejenuhan per aksi/materi, 0-100
  kondisi: KondisiId; // kondisi minggu ini
  burnoutKe: number; // berapa kali burnout (makin sering, makin lama pulih)
  ujianSekolah: { PTS?: number; PAS?: number };
  latar: LatarId;
  daerah: DaerahId;
  log: string[]; // ringkasan peristiwa terbaru
  harian?: import("./simulasi/harian").StatusHarian; // hanya pemain manusia: hari, giliran, energi, target, tas
  // hasil ujian
  nilaiRapor?: number;
  nilaiTKA?: number;
  skorUTBK?: Record<Subtes, number>;
  eligibleSNBP?: boolean;
  // UTBK Hari H yang dikerjakan pemain sendiri: proporsi jawaban benar per subtes (0..1).
  // Tidak diisi = skor 100% dari kemampuan karakter (bot, atau pemain yang menyerahkan ke karakter).
  hariH?: Partial<Record<Subtes, number>>;
  krisis?: { jenis: JenisKrisis; minggu: number }; // krisis keluarga yang pernah dialami
}

export type JenisKrisis = "phk" | "usaha" | "adik";

export type Jalur = "SNBP" | "SNBT" | "Mandiri" | "PTS";

export interface RincianPilihan {
  prodiId: string;
  skor: number;
  nilaiBatas: number;
  lolos: boolean;
}

export interface Hasil {
  jalur: Jalur;
  diterima: boolean;
  rincian?: RincianPilihan[]; // status setiap pilihan sesuai urutan prioritas
  pilihanKe?: number; // diterima di pilihan ke berapa
  prodiId?: string;
  urutanDiterima?: number; // orang ke-berapa di antara yang diterima
  kursi?: number;
  peringkatPendaftar?: number; // peringkat di antara semua pendaftar prodi
  jumlahPeminat?: number;
  skor: number;
  nilaiBatas?: number;
  pilihanTerdekat?: string; // jika ditolak
  selisih?: number; // skor - nilai batas pilihan terdekat
}
