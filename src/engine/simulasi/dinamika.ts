// Dinamika mingguan: kejenuhan, sinergi aksi, kondisi mingguan, latar keluarga, dan asal daerah.
// Tujuannya agar strategi monoton (mengulang aksi yang sama) tidak menjadi strategi terbaik.
import type { Config } from "../config";
import type { Rng } from "../rng";
import type {
  Aksi,
  AksiId,
  DaerahId,
  KondisiId,
  LatarId,
  Pemain,
  Subtes,
} from "../types";

// ---------------------------------------------------------------- kejenuhan

const AKADEMIK: AksiId[] = [
  "belajar",
  "bimbel",
  "kelompok",
  "tugas",
  "olimpiade",
];
export const isAkademik = (id: AksiId) => AKADEMIK.includes(id);

// Kunci kejenuhan: materi yang sama (belajar/bimbel/kelompok PU = materi PU) atau aksi yang sama.
export function kunciJenuh(a: Aksi): string {
  if (a.id === "belajar" || a.id === "bimbel" || a.id === "kelompok")
    return `materi:${a.subtes ?? "PU"}`;
  return a.id;
}

export const JENUH = {
  naikPakai: [10, 18, 26], // kenaikan untuk pemakaian ke-1/2/3 dalam minggu yang sama
  naikAkademik: 6, // kejenuhan belajar secara umum per aksi akademik
  peluruhan: 0.5, // sisa kejenuhan tiap minggu
  pengaruh: 0.6, // jenuh 100 = efek tinggal 40%
  pengaruhAkademik: 0.4,
};

// Pengali efek aksi dari kejenuhan (1 = segar, 0.4 = sangat jenuh).
export function faktorJenuh(p: Pemain, a: Aksi): number {
  const j = p.jenuh[kunciJenuh(a)] ?? 0;
  let f = 1 - (j / 100) * JENUH.pengaruh;
  if (isAkademik(a.id))
    f *= 1 - ((p.jenuh.akademik ?? 0) / 100) * JENUH.pengaruhAkademik;
  return Math.max(0.35, f);
}

export function catatJenuh(p: Pemain, a: Aksi, keBerapa: number) {
  const k = kunciJenuh(a);
  p.jenuh[k] = Math.min(
    100,
    (p.jenuh[k] ?? 0) + JENUH.naikPakai[Math.min(2, keBerapa)],
  );
  if (isAkademik(a.id))
    p.jenuh.akademik = Math.min(
      100,
      (p.jenuh.akademik ?? 0) + JENUH.naikAkademik,
    );
}

export function luruhkanJenuh(p: Pemain, ekstra = 1) {
  for (const k of Object.keys(p.jenuh)) {
    p.jenuh[k] *= JENUH.peluruhan * ekstra;
    if (p.jenuh[k] < 1) delete p.jenuh[k];
  }
}

export function labelJenuh(f: number): string | null {
  if (f >= 0.92) return null;
  if (f >= 0.75) return "Mulai bosan";
  if (f >= 0.55) return "Jenuh";
  return "Sangat jenuh";
}

// ---------------------------------------------------------------- kondisi mingguan

export interface DefKondisi {
  id: KondisiId;
  nama: string;
  ket: string;
  belajar: number; // pengali kenaikan subtes
  tugas: number;
  pulih: number; // pengali istirahat/olahraga
  santai: number; // pengali hiburan/kelompok untuk stres
  stres: number; // tambahan stres pasif
}

export const KONDISI: Record<KondisiId, DefKondisi> = {
  normal: {
    id: "normal",
    nama: "Biasa saja",
    ket: "Tidak ada pengaruh khusus.",
    belajar: 1,
    tugas: 1,
    pulih: 1,
    santai: 1,
    stres: 0,
  },
  semangat: {
    id: "semangat",
    nama: "Semangat",
    ket: "Belajar +20%.",
    belajar: 1.2,
    tugas: 1.1,
    pulih: 1,
    santai: 1,
    stres: 0,
  },
  lelah: {
    id: "lelah",
    nama: "Lelah",
    ket: "Belajar −15%, istirahat & olahraga +50%.",
    belajar: 0.85,
    tugas: 0.9,
    pulih: 1.5,
    santai: 1,
    stres: 1,
  },
  galau: {
    id: "galau",
    nama: "Galau",
    ket: "Stres +3, belajar −10%, hiburan & belajar kelompok lebih menenangkan.",
    belajar: 0.9,
    tugas: 0.9,
    pulih: 1,
    santai: 1.5,
    stres: 3,
  },
  fokus: {
    id: "fokus",
    nama: "Fokus",
    ket: "Tugas +30%, belajar +10%.",
    belajar: 1.1,
    tugas: 1.3,
    pulih: 1,
    santai: 1,
    stres: 0,
  },
};

// Diundi dari keadaan pemain: stres/kesehatan buruk membuat lelah lebih mungkin, dst.
export function undiKondisi(p: Pemain, rng: Rng): KondisiId {
  const s = p.stats;
  const w: [KondisiId, number][] = [
    ["normal", 3],
    ["semangat", 0.6 + s.motivasi / 60 - s.stres / 120],
    [
      "lelah",
      0.4 + Math.max(0, s.stres - 40) / 30 + Math.max(0, 60 - s.kesehatan) / 25,
    ],
    [
      "galau",
      0.4 +
        Math.max(0, 50 - s.relTeman) / 40 +
        Math.max(0, 50 - s.relKeluarga) / 40,
    ],
    ["fokus", 0.7 + (p.minggu <= 23 ? 0.4 : 0)],
  ];
  const total = w.reduce((a, [, v]) => a + Math.max(0.05, v), 0);
  let r = rng.next() * total;
  for (const [id, v] of w) {
    r -= Math.max(0.05, v);
    if (r <= 0) return id;
  }
  return "normal";
}

// ---------------------------------------------------------------- sinergi

export interface DefSinergi {
  id: string;
  nama: string;
  ket: string;
  cek: (a: Aksi[]) => boolean;
}

const ada = (a: Aksi[], id: AksiId) => a.some((x) => x.id === id);
const subtesSama = (a: Aksi[], x: AksiId, y: AksiId): Subtes | null => {
  for (const p of a)
    if (p.id === x)
      for (const q of a)
        if (q.id === y && q.subtes === p.subtes) return p.subtes ?? "PU";
  return null;
};

export const SINERGI: DefSinergi[] = [
  {
    id: "diskusi",
    nama: "Diskusi Mantap",
    ket: "Belajar + belajar kelompok materi sama: materi itu naik ekstra.",
    cek: (a) => !!subtesSama(a, "belajar", "kelompok"),
  },
  {
    id: "pendalaman",
    nama: "Pendalaman",
    ket: "Bimbel + belajar materi sama: materi itu naik ekstra.",
    cek: (a) => !!subtesSama(a, "bimbel", "belajar"),
  },
  {
    id: "konsep",
    nama: "Paham Konsep",
    ket: "Tugas + belajar/bimbel: nilai harian ikut naik.",
    cek: (a) =>
      ada(a, "tugas") &&
      (ada(a, "belajar") || ada(a, "bimbel") || ada(a, "kelompok")),
  },
  {
    id: "seimbang",
    nama: "Minggu Variatif",
    ket: "3 aksi berbeda: motivasi +2 dan kejenuhan cepat hilang.",
    cek: (a) => new Set(a.map((x) => x.id)).size === 3,
  },
  {
    id: "metime",
    nama: "Me Time",
    ket: "Hiburan + olahraga: stres turun ekstra.",
    cek: (a) => ada(a, "hiburan") && ada(a, "olahraga"),
  },
  {
    id: "keluarga",
    nama: "Rumah Hangat",
    ket: "Bantu orang tua + istirahat: relasi keluarga & stres membaik.",
    cek: (a) => ada(a, "bantuOrtu") && ada(a, "istirahat"),
  },
  {
    id: "tim",
    nama: "Tim Solid",
    ket: "Belajar kelompok + hiburan: relasi teman naik ekstra.",
    cek: (a) => ada(a, "kelompok") && ada(a, "hiburan"),
  },
];

export function deteksiSinergi(a: Aksi[]): DefSinergi[] {
  return SINERGI.filter((s) => s.cek(a));
}

// ---------------------------------------------------------------- latar keluarga & daerah

export interface DefLatar {
  id: LatarId;
  nama: string;
  ket: string;
}
export const LATAR: Record<LatarId, DefLatar> = {
  sulung: {
    id: "sulung",
    nama: "Anak sulung",
    ket: "Relasi keluarga +10, motivasi +4, bantu orang tua lebih berarti, tapi tekanan sedikit lebih besar.",
  },
  ortuGuru: {
    id: "ortuGuru",
    nama: "Orang tua guru",
    ket: "Nilai harian awal +6 dan tugas +15%, tapi orang tua menuntut lebih.",
  },
  merantau: {
    id: "merantau",
    nama: "Merantau (ngekos)",
    ket: "Uang kiriman +30%, biaya hidup +35%, relasi keluarga cepat turun, lebih tahan stres.",
  },
  tunggal: {
    id: "tunggal",
    nama: "Anak tunggal",
    ket: "Uang jajan +20%, tapi tekanan orang tua besar dan teman awal sedikit.",
  },
  pedagang: {
    id: "pedagang",
    nama: "Orang tua pedagang",
    ket: "Kerja (bantu dagang) +40% upah, modal awal +Rp100.000.",
  },
  ramai: {
    id: "ramai",
    nama: "Keluarga besar & ramai",
    ket: "Teman awal +8, biaya hidup −10%, tapi istirahat di rumah kurang tenang.",
  },
};

export interface DefDaerah {
  id: DaerahId;
  nama: string;
  ket: string;
  rutin: number;
  bimbel: number;
  afirmasi: number; // pengali skor Mandiri (kuota afirmasi daerah)
  biayaUTBK: number; // biaya perjalanan ke lokasi UTBK
}
export const DAERAH: Record<DaerahId, DefDaerah> = {
  jabodetabek: {
    id: "jabodetabek",
    nama: "Jabodetabek",
    ket: "Biaya hidup +20%, bimbel +20%. Akses lengkap.",
    rutin: 1.2,
    bimbel: 1.2,
    afirmasi: 1,
    biayaUTBK: 0,
  },
  kotaJawa: {
    id: "kotaJawa",
    nama: "Kota di Jawa",
    ket: "Biaya standar.",
    rutin: 1,
    bimbel: 1,
    afirmasi: 1,
    biayaUTBK: 0,
  },
  luarJawa: {
    id: "luarJawa",
    nama: "Kota di luar Jawa",
    ket: "Biaya hidup −5%, bimbel −15%, tapi ongkos ke lokasi UTBK Rp150.000.",
    rutin: 0.95,
    bimbel: 0.85,
    afirmasi: 1,
    biayaUTBK: 150_000,
  },
  tigaT: {
    id: "tigaT",
    nama: "Daerah 3T",
    ket: "Biaya hidup −20%, bimbel +50% (langka), ongkos UTBK Rp300.000, skor Mandiri +4% (afirmasi), bisa daftar KIP-K.",
    rutin: 0.8,
    bimbel: 1.5,
    afirmasi: 1.04,
    biayaUTBK: 300_000,
  },
};

export function latarAcak(rng: Rng): LatarId {
  return rng.pick(Object.keys(LATAR) as LatarId[]);
}
export function daerahAcak(rng: Rng): DaerahId {
  const r = rng.next();
  return r < 0.3
    ? "jabodetabek"
    : r < 0.65
      ? "kotaJawa"
      : r < 0.92
        ? "luarJawa"
        : "tigaT";
}

// Angka ekonomi yang sudah disesuaikan latar & daerah.
export function biayaBimbelP(p: Pemain, cfg: Config) {
  return Math.round((cfg.biayaBimbel * DAERAH[p.daerah].bimbel) / 1000) * 1000;
}
export function rutinP(p: Pemain, cfg: Config) {
  const l = p.latar === "merantau" ? 1.35 : p.latar === "ramai" ? 0.9 : 1;
  return (
    Math.round(
      (cfg.pengeluaranRutin[p.ekonomi] * DAERAH[p.daerah].rutin * l) / 1000,
    ) * 1000
  );
}
export function uangMingguanP(p: Pemain, cfg: Config) {
  const l = p.latar === "merantau" ? 1.3 : p.latar === "tunggal" ? 1.2 : 1;
  return Math.round((cfg.uangMingguan[p.ekonomi] * l) / 1000) * 1000;
}
export function upahKerjaP(p: Pemain, cfg: Config) {
  return Math.round(cfg.upahKerja * (p.latar === "pedagang" ? 1.4 : 1));
}
export function tekananP(p: Pemain, cfg: Config) {
  const l =
    p.latar === "sulung"
      ? 0.3
      : p.latar === "ortuGuru"
        ? 0.4
        : p.latar === "tunggal"
          ? 0.5
          : 0;
  return cfg.tekananOrtu[p.ekonomi] + l;
}
