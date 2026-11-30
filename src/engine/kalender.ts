// Kalender kelas 12: minggu 1 = pertengahan Juli (awal tahun ajaran).
export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const AWAL = Date.UTC(2026, 6, 13);

export function tanggalMinggu(minggu: number): Date {
  return new Date(AWAL + (minggu - 1) * 7 * 864e5);
}

export function bulanDariMinggu(minggu: number): number {
  return tanggalMinggu(minggu).getUTCMonth();
}

// Bab 1 = Juli ... Bab 12 = Juni.
export function babDariMinggu(minggu: number): number {
  return ((bulanDariMinggu(minggu) - 6 + 12) % 12) + 1;
}

// Minggu pertama setiap bab.
export function mingguAwalBab(bab: number, totalMinggu = 50): number {
  for (let w = 1; w <= totalMinggu; w++) if (babDariMinggu(w) === bab) return w;
  return totalMinggu;
}

// Tryout Akbar: minggu ketiga tiap bulan, sebelum UTBK (11 kali).
export function mingguTryout(mingguUTBK: number, totalMinggu = 50): number[] {
  const out: number[] = [];
  for (let bab = 1; bab <= 12; bab++) {
    const w = mingguAwalBab(bab, totalMinggu) + 2;
    if (w < mingguUTBK) out.push(w);
  }
  return out;
}

// Ramadan 1448 H (perkiraan 8 Feb – 9 Mar 2027) jatuh di minggu 31–34, Idulfitri di minggu 35.
export const MINGGU_RAMADAN = [31, 32, 33, 34];
export const MINGGU_LEBARAN = 35;
export const MINGGU_17AN = 6;
export function bulanRamadan(minggu: number): boolean {
  return MINGGU_RAMADAN.includes(minggu);
}

// Momen kalender nyata (tahun ajaran 2026/2027). Tanggal Ramadan & Idulfitri adalah perkiraan.
export interface Momen {
  minggu: number;
  nama: string;
  ket: string;
  efek?: {
    stres?: number;
    motivasi?: number;
    uang?: number;
    relKeluarga?: number;
    relTeman?: number;
  };
}

export const MOMEN: Momen[] = [
  {
    minggu: 6,
    nama: "HUT RI ke-81",
    ket: "Upacara 17 Agustus dan lomba antarkelas.",
    efek: { stres: -4, relTeman: 3 },
  },
  {
    minggu: 16,
    nama: "Sumpah Pemuda",
    ket: "28 Oktober. Sekolah mengadakan lomba pidato.",
    efek: { motivasi: 2 },
  },
  {
    minggu: 20,
    nama: "Hari Guru Nasional",
    ket: "25 November. Kelasmu menyiapkan kejutan untuk guru.",
    efek: { stres: -2, relTeman: 2 },
  },
  {
    minggu: 24,
    nama: "Libur semester",
    ket: "Sekolah libur dua minggu.",
    efek: { stres: -5 },
  },
  {
    minggu: 25,
    nama: "Tahun Baru",
    ket: "Kembang api di langit. Resolusi: lolos PTN.",
    efek: { motivasi: 3 },
  },
  {
    minggu: 31,
    nama: "Awal Ramadan (perkiraan)",
    ket: "Sahur, puasa, tarawih. Ritme belajar berubah.",
    efek: { motivasi: 2, relKeluarga: 3 },
  },
  {
    minggu: 35,
    nama: "Idulfitri (perkiraan)",
    ket: "Mudik, maaf-maafan, dan amplop dari keluarga besar.",
    efek: { uang: 150_000, relKeluarga: 6, stres: -6 },
  },
  {
    minggu: 37,
    nama: "Pengumuman SNBP",
    ket: "Hari yang ditunggu siswa eligible.",
  },
  {
    minggu: 41,
    nama: "Pekan UTBK",
    ket: "Tes berbasis komputer di lokasi yang sudah ditentukan.",
  },
  {
    minggu: 42,
    nama: "Hari Pendidikan Nasional",
    ket: "2 Mei. Linimasa penuh kutipan Ki Hajar Dewantara.",
    efek: { motivasi: 1 },
  },
  {
    minggu: 45,
    nama: "Pengumuman SNBT",
    ket: "Server pengumuman selalu lambat di menit pertama.",
  },
  {
    minggu: 49,
    nama: "Seleksi Mandiri & PTS",
    ket: "Kesempatan terakhir tahun ini.",
  },
];

export function momenMinggu(minggu: number): Momen | undefined {
  return MOMEN.find((m) => m.minggu === minggu);
}
