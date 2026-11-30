import { mingguTryout } from "./kalender";
import type { AksiId, EkonomiTier, Kategori, Subtes } from "./types";

// =====================================================================
// SEMUA ANGKA BALANCING DI SINI. Simulasi menyetel file ini.
// =====================================================================

export interface Config {
  totalMinggu: number;
  mingguTKA: number;
  mingguPTS: number; // ujian tengah semester 5
  mingguPAS: number; // ujian akhir semester 5
  mingguRapor: number; // rapor semester 5 dikunci
  mingguSNBP: number; // pendaftaran + pengumuman SNBP
  mingguUTBK: number;
  mingguSNBT: number;
  mingguMandiri: number;
  mingguTryout: number[]; // Tryout Akbar bulanan
  tryoutBenar: number; // dasar kenaikan subtes per jawaban benar
  tryoutSalah: number; // tetap belajar dari pembahasan

  K: Record<Subtes, number>; // konstanta diminishing returns per subtes
  Kmapel: number;
  Kprestasi: number;
  Kportofolio: number;

  // porsi kursi per kategori (fraksi pemain aktif angkatan)
  porsiPTN: Record<Kategori, number>;
  porsiPTS: Record<Kategori, number>; // Infinity = tanpa batas
  kursiMinPerProdi: number;
  // pembagian kursi PTN per jalur
  porsiJalur: { SNBP: number; SNBT: number; Mandiri: number };

  // lantai persentil (0..1) per kategori
  lantaiPTN: Record<Kategori, number>;
  lantaiPTS: Record<Kategori, number>;

  eligibleSNBP: number; // fraksi teratas berdasarkan nilai rapor
  maksPilihan: { SNBP: number; SNBT: number; Mandiri: number; PTS: number };

  // syarat ekonomi minimal untuk Mandiri/PTS per kategori kampus
  syaratEkonomiMandiri: Record<Kategori, EkonomiTier>;
  syaratEkonomiPTS: Record<Kategori, EkonomiTier>;
  tabunganPengganti: number; // uang yang bisa menggantikan 1 tingkat ekonomi

  uangMingguan: Record<EkonomiTier, number>;
  pengeluaranRutin: Record<EkonomiTier, number>; // makan, transport, pulsa per minggu
  motivasiAwal: Record<EkonomiTier, number>;
  tekananOrtu: Record<EkonomiTier, number>; // tambahan stres mingguan

  biayaBimbel: number; // per slot
  biayaHiburan: number;
  upahKerja: number;

  dasar: Record<AksiId, number>; // dasar kenaikan stat utama aksi

  // modifier angkatan & mode tantangan
  utbkSkala: number;
  utbkNoise: number;
  pengaliKursi: Record<string, number>; // kode prodi -> pengali bobot kursi
  trenProdi?: string; // kode prodi yang sedang diburu bot
  porsiAmbis: number; // peluang bot bergaya ambis
  batasKipk: EkonomiTier; // ekonomi maksimal yang bisa mendaftar KIP-K
  bimbelTerkunci: boolean;
  bobotRumpun: Record<"saintek" | "soshum" | "seni", Record<Subtes, number>>;
}

const subtesSama = (v: number): Record<Subtes, number> => ({
  PU: v,
  PPU: v,
  PBM: v,
  PK: v,
  LBI: v,
  LBE: v,
  PM: v,
});

export const DEFAULT_CONFIG: Config = {
  totalMinggu: 50,
  mingguTKA: 16,
  mingguPTS: 11,
  mingguPAS: 22,
  mingguRapor: 23,
  mingguSNBP: 37,
  mingguUTBK: 41,
  mingguSNBT: 45,
  mingguMandiri: 49,
  mingguTryout: mingguTryout(41),
  tryoutBenar: 5,
  tryoutSalah: 1.5,

  K: subtesSama(300),
  Kmapel: 120,
  Kprestasi: 40,
  Kportofolio: 150,

  porsiPTN: {
    1: 0.03,
    2: 0.055,
    3: 0.09,
    4: 0.11,
    5: 0.04,
    SV: 0.035,
    6: 0.095,
  },
  porsiPTS: { 1: 0.02, 2: 0.04, 3: 0.06, 4: 0.08, 5: 0.1, SV: 0, 6: Infinity },
  kursiMinPerProdi: 2,
  porsiJalur: { SNBP: 0.25, SNBT: 0.45, Mandiri: 0.3 },

  lantaiPTN: { 1: 0.88, 2: 0.75, 3: 0.6, 4: 0.45, 5: 0.4, SV: 0.35, 6: 0.3 },
  lantaiPTS: { 1: 0.6, 2: 0.45, 3: 0.3, 4: 0.2, 5: 0.1, SV: 0.1, 6: 0.04 },

  eligibleSNBP: 0.3,
  maksPilihan: { SNBP: 2, SNBT: 4, Mandiri: 3, PTS: 3 },

  syaratEkonomiMandiri: { 1: 4, 2: 3, 3: 2, 4: 2, 5: 1, SV: 1, 6: 1 },
  syaratEkonomiPTS: { 1: 4, 2: 3, 3: 3, 4: 2, 5: 1, SV: 1, 6: 1 },
  tabunganPengganti: 2_500_000,

  uangMingguan: { 1: 30_000, 2: 60_000, 3: 100_000, 4: 160_000, 5: 250_000 },
  pengeluaranRutin: { 1: 20_000, 2: 40_000, 3: 65_000, 4: 100_000, 5: 150_000 },
  motivasiAwal: { 1: 65, 2: 64, 3: 63, 4: 62, 5: 61 },
  tekananOrtu: { 1: 0, 2: 0.15, 3: 0.3, 4: 0.45, 5: 0.6 },

  biayaBimbel: 160_000, // bot: satu 'aksi bimbel' mingguan ≈ 2–3 sesi kelas (pemain membayar per sesi, lihat hargaBimbelSesi)
  biayaHiburan: 20_000,
  upahKerja: 80_000,

  dasar: {
    belajar: 14,
    bimbel: 15,
    tugas: 4,
    kelompok: 11,
    istirahat: 0,
    hiburan: 0,
    bantuOrtu: 0,
    kerja: 0,
    olahraga: 0,
    olimpiade: 3,
    berkarya: 14,
    santai: 0,
  },

  utbkSkala: 1,
  utbkNoise: 0.08,
  pengaliKursi: {},
  porsiAmbis: 0.2,
  batasKipk: 2,
  bimbelTerkunci: false,

  bobotRumpun: {
    saintek: {
      PU: 1.1,
      PPU: 0.9,
      PBM: 0.9,
      PK: 1.25,
      LBI: 0.8,
      LBE: 0.9,
      PM: 1.15,
    },
    soshum: {
      PU: 1.1,
      PPU: 1.15,
      PBM: 1.15,
      PK: 0.8,
      LBI: 1.0,
      LBE: 1.0,
      PM: 0.8,
    },
    seni: { PU: 1.0, PPU: 1.0, PBM: 1.0, PK: 1.0, LBI: 1.0, LBE: 1.0, PM: 1.0 },
  },
};

export function cloneConfig(c: Config): Config {
  return structuredClone(c);
}
