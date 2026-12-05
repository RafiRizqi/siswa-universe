// Modifier angkatan & mode tantangan: membuat setiap angkatan terasa berbeda.
import { cloneConfig, type Config } from "../config";
import { Rng } from "../rng";
import type { DaerahId, EkonomiTier, Hasil, Kategori } from "../types";

export type ModifierId =
  | "normal"
  | "soalSulit"
  | "kedokteranKetat"
  | "snbpKecil"
  | "demamTI"
  | "inflasi"
  | "beasiswa"
  | "angkatanAmbis";

export interface DefModifier {
  id: ModifierId;
  nama: string;
  ket: string;
  terapkan: (c: Config) => void;
}

export const MODIFIER: Record<ModifierId, DefModifier> = {
  normal: {
    id: "normal",
    nama: "Tahun biasa",
    ket: "Tidak ada aturan khusus tahun ini.",
    terapkan: () => {},
  },
  soalSulit: {
    id: "soalSulit",
    nama: "Tahun soal sulit",
    ket: "Skor UTBK semua peserta lebih rendah dan lebih acak (±12%). Kondisi saat ujian makin menentukan.",
    terapkan: (c) => {
      c.utbkSkala = 0.94;
      c.utbkNoise = 0.12;
    },
  },
  kedokteranKetat: {
    id: "kedokteranKetat",
    nama: "Kuota Kedokteran dipangkas",
    ket: "Kursi prodi Kedokteran di semua kampus berkurang sekitar 30%.",
    terapkan: (c) => {
      c.pengaliKursi = { ...c.pengaliKursi, KED: 0.7 };
    },
  },
  snbpKecil: {
    id: "snbpKecil",
    nama: "Kuota SNBP diperkecil",
    ket: "Kursi SNBP turun jadi 20% dan kursi SNBT naik jadi 50%.",
    terapkan: (c) => {
      c.porsiJalur = { SNBP: 0.2, SNBT: 0.5, Mandiri: 0.3 };
    },
  },
  demamTI: {
    id: "demamTI",
    nama: "Demam Informatika",
    ket: "Separuh angkatan ingin masuk Teknik Informatika. Prodi lain jadi sedikit lebih longgar.",
    terapkan: (c) => {
      c.trenProdi = "TI";
    },
  },
  inflasi: {
    id: "inflasi",
    nama: "Inflasi",
    ket: "Biaya bimbel & hiburan +25%, kebutuhan rutin +15%.",
    terapkan: (c) => {
      c.biayaBimbel = Math.round(c.biayaBimbel * 1.25);
      c.biayaHiburan = Math.round(c.biayaHiburan * 1.25);
      for (const k of Object.keys(c.pengeluaranRutin))
        c.pengeluaranRutin[Number(k) as EkonomiTier] = Math.round(
          c.pengeluaranRutin[Number(k) as EkonomiTier] * 1.15,
        );
    },
  },
  beasiswa: {
    id: "beasiswa",
    nama: "Tahun beasiswa",
    ket: "KIP Kuliah terbuka untuk keluarga sederhana sampai menengah.",
    terapkan: (c) => {
      c.batasKipk = 3;
    },
  },
  angkatanAmbis: {
    id: "angkatanAmbis",
    nama: "Angkatan ambis",
    ket: "Jumlah siswa ambis di angkatanmu dua kali lipat. Persaingan kampus top makin keras.",
    terapkan: (c) => {
      c.porsiAmbis = 0.4;
    },
  },
};

// Modifier angkatan biasa ditentukan dari seed, jadi kode tantangan yang sama = modifier yang sama.
export function modifierDariSeed(seed: number): ModifierId {
  const r = new Rng(seed ^ 0x5eed).next();
  const daftar: ModifierId[] = [
    "normal",
    "normal",
    "normal",
    "soalSulit",
    "kedokteranKetat",
    "snbpKecil",
    "demamTI",
    "inflasi",
    "beasiswa",
    "angkatanAmbis",
  ];
  return daftar[Math.floor(r * daftar.length)];
}

export function terapkanModifier(dasar: Config, ids: ModifierId[]): Config {
  const c = cloneConfig(dasar);
  for (const id of ids) MODIFIER[id].terapkan(c);
  return c;
}

// ---------------------------------------------------------------- mode tantangan

export type TantanganId =
  | "dariNol"
  | "tanpaBimbel"
  | "jalurRapor"
  | "satuTembakan"
  | "angkatanNeraka"
  | "ujungNegeri";

export interface DefTantangan {
  id: TantanganId;
  nama: string;
  ket: string;
  target: string;
  ekonomi?: EkonomiTier;
  daerah?: DaerahId;
  modifier: ModifierId[];
  aturan?: (c: Config) => void;
  // berhasil jika hasil akhir memenuhi target
  cek: (
    akhir: Hasil | undefined,
    info: { jenis?: "PTN" | "PTS"; kategori?: Kategori },
  ) => boolean;
}

const tier = (k: Kategori | undefined, maks: number) =>
  k !== undefined && k !== "SV" && k <= maks;

export const TANTANGAN: Record<TantanganId, DefTantangan> = {
  dariNol: {
    id: "dariNol",
    nama: "Dari Nol",
    ket: "Keluarga sangat sederhana, uang jajan pas-pasan.",
    target: "Lolos PTN Tier 1–2",
    ekonomi: 1,
    modifier: ["normal"],
    cek: (a, i) => !!a?.diterima && i.jenis === "PTN" && tier(i.kategori, 2),
  },
  tanpaBimbel: {
    id: "tanpaBimbel",
    nama: "Tanpa Bimbel",
    ket: "Bimbel tidak tersedia. Andalkan belajar mandiri dan teman.",
    target: "Lolos PTN Tier 1–3",
    modifier: ["normal"],
    aturan: (c) => {
      c.bimbelTerkunci = true;
    },
    cek: (a, i) => !!a?.diterima && i.jenis === "PTN" && tier(i.kategori, 3),
  },
  jalurRapor: {
    id: "jalurRapor",
    nama: "Jalur Rapor",
    ket: "Satu-satunya yang dihitung adalah SNBP.",
    target: "Lolos lewat SNBP",
    modifier: ["normal"],
    cek: (a) => !!a?.diterima && a.jalur === "SNBP",
  },
  satuTembakan: {
    id: "satuTembakan",
    nama: "Satu Tembakan",
    ket: "Setiap jalur hanya boleh memilih satu prodi.",
    target: "Lolos PTN mana pun",
    modifier: ["normal"],
    aturan: (c) => {
      c.maksPilihan = { SNBP: 1, SNBT: 1, Mandiri: 1, PTS: 1 };
    },
    cek: (a, i) => !!a?.diterima && i.jenis === "PTN",
  },
  angkatanNeraka: {
    id: "angkatanNeraka",
    nama: "Angkatan Neraka",
    ket: "Angkatan ambis + tahun soal sulit sekaligus.",
    target: "Lolos PTN mana pun",
    modifier: ["angkatanAmbis", "soalSulit"],
    cek: (a, i) => !!a?.diterima && i.jenis === "PTN",
  },
  ujungNegeri: {
    id: "ujungNegeri",
    nama: "Dari Ujung Negeri",
    ket: "Tinggal di daerah 3T dengan ekonomi sangat sederhana. Bimbel mahal, ongkos UTBK jauh.",
    target: "Lolos PTN Tier 1–3",
    ekonomi: 1,
    daerah: "tigaT",
    modifier: ["normal"],
    cek: (a, i) => !!a?.diterima && i.jenis === "PTN" && tier(i.kategori, 3),
  },
};

// ---------------------------------------------------------------- kode tantangan teman

const HURUF_LATAR = [
  "sulung",
  "ortuGuru",
  "merantau",
  "tunggal",
  "pedagang",
  "ramai",
] as const;
const HURUF_DAERAH = ["jabodetabek", "kotaJawa", "luarJawa", "tigaT"] as const;
const HURUF_MINAT = ["saintek", "soshum", "seni"] as const;

export interface IsiKode {
  seed: number;
  ekonomi: EkonomiTier;
  minat: (typeof HURUF_MINAT)[number];
  latar: (typeof HURUF_LATAR)[number];
  daerah: (typeof HURUF_DAERAH)[number];
}

// Format: SV-<seed base36>-<ekonomi><minat><latar><daerah>, mis. SV-K3P9Q-3012
export function buatKode(k: IsiKode): string {
  return `SV-${k.seed.toString(36).toUpperCase()}-${k.ekonomi}${HURUF_MINAT.indexOf(k.minat)}${HURUF_LATAR.indexOf(k.latar)}${HURUF_DAERAH.indexOf(k.daerah)}`;
}

export function bacaKode(teks: string): IsiKode | null {
  const m = teks
    .trim()
    .toUpperCase()
    .match(/^SV-([0-9A-Z]{1,8})-([1-5])([0-2])([0-5])([0-3])$/);
  if (!m) return null;
  const seed = parseInt(m[1], 36);
  if (!Number.isFinite(seed) || seed < 0 || seed > 2 ** 31) return null;
  return {
    seed,
    ekonomi: Number(m[2]) as EkonomiTier,
    minat: HURUF_MINAT[Number(m[3])],
    latar: HURUF_LATAR[Number(m[4])],
    daerah: HURUF_DAERAH[Number(m[5])],
  };
}
