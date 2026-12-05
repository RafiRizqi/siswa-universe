// Meta-progresi tanpa pengaruh ke stat: kosmetik, gelar, milestone koleksi, peringkat angkatan.
import { Rng } from "../engine/rng";
import { SUBTES, type Kategori } from "../engine/types";
import type { Katalog } from "../engine/data/catalog";
import type { Sesi } from "./sesi";

// ---------------------------------------------------------------- kosmetik

export type KategoriKosmetik = "seragam" | "aksesori" | "latar" | "bingkai";
export const NAMA_KATEGORI_KOSMETIK: Record<KategoriKosmetik, string> = {
  seragam: "Seragam",
  aksesori: "Aksesori",
  latar: "Latar beranda",
  bingkai: "Bingkai rapor",
};

export interface Kosmetik {
  id: string;
  nama: string;
  kategori: KategoriKosmetik;
  langka: 1 | 2 | 3 | 4 | 5;
  hadiah?: boolean; // hanya dari milestone, tidak ada di gacha
  warna?: string[]; // data tampilan (warna baju/celana, gradien latar, warna bingkai)
}

export const KOSMETIK: Kosmetik[] = [
  {
    id: "seragamPramuka",
    nama: "Seragam Pramuka",
    kategori: "seragam",
    langka: 1,
    warna: ["#C8A16E", "#7A5A36"],
  },
  {
    id: "seragamOlahraga",
    nama: "Kaus Olahraga",
    kategori: "seragam",
    langka: 1,
    warna: ["#2EC4B6", "#13183A"],
  },
  {
    id: "seragamBatik",
    nama: "Batik Jumat",
    kategori: "seragam",
    langka: 2,
    warna: ["#E8A33D", "#6B7A90"],
  },
  {
    id: "seragamHoodie",
    nama: "Hoodie Angkatan",
    kategori: "seragam",
    langka: 3,
    warna: ["#2B2A6B", "#13183A"],
  },
  {
    id: "seragamJasLab",
    nama: "Jas Lab",
    kategori: "seragam",
    langka: 4,
    warna: ["#F4F7FF", "#3D7BE8"],
  },
  {
    id: "aksKacamata",
    nama: "Kacamata Bulat",
    kategori: "aksesori",
    langka: 1,
  },
  { id: "aksTopi", nama: "Topi Sekolah", kategori: "aksesori", langka: 2 },
  { id: "aksPita", nama: "Pita Merah", kategori: "aksesori", langka: 2 },
  {
    id: "aksHeadphone",
    nama: "Headphone Lo-fi",
    kategori: "aksesori",
    langka: 3,
  },
  { id: "aksSyal", nama: "Syal Rajut", kategori: "aksesori", langka: 3 },
  { id: "aksMahkota", nama: "Mahkota Juara", kategori: "aksesori", langka: 5 },
  {
    id: "aksToga",
    nama: "Topi Toga",
    kategori: "aksesori",
    langka: 4,
    hadiah: true,
  },
  {
    id: "latarMint",
    nama: "Mint Segar",
    kategori: "latar",
    langka: 1,
    warna: ["#D6F5F1", "#A8E8DF"],
  },
  {
    id: "latarLangit",
    nama: "Langit Pagi",
    kategori: "latar",
    langka: 1,
    warna: ["#D6E6FF", "#A9C8FF"],
  },
  {
    id: "latarSenja",
    nama: "Senja Sore",
    kategori: "latar",
    langka: 2,
    warna: ["#FFD08A", "#FF8E72"],
  },
  {
    id: "latarMalam",
    nama: "Malam Berbintang",
    kategori: "latar",
    langka: 3,
    warna: ["#3B3A86", "#1B1F4D"],
  },
  {
    id: "latarAurora",
    nama: "Aurora",
    kategori: "latar",
    langka: 4,
    warna: ["#7CF2D0", "#6A3FC9"],
  },
  {
    id: "latarKampus",
    nama: "Gerbang Kampus",
    kategori: "latar",
    langka: 4,
    hadiah: true,
    warna: ["#FFE58A", "#2EC4B6"],
  },
  {
    id: "bingkaiNeon",
    nama: "Neon",
    kategori: "bingkai",
    langka: 2,
    warna: ["#2EC4B6"],
  },
  {
    id: "bingkaiBatik",
    nama: "Batik Parang",
    kategori: "bingkai",
    langka: 3,
    warna: ["#E8A33D"],
  },
  {
    id: "bingkaiEmas",
    nama: "Emas",
    kategori: "bingkai",
    langka: 4,
    warna: ["#E8B931"],
  },
  {
    id: "bingkaiPelangi",
    nama: "Pelangi",
    kategori: "bingkai",
    langka: 5,
    warna: ["#FF6B57", "#FFD43B", "#2EC4B6", "#6A3FC9"],
  },
  {
    id: "bingkaiKolektor",
    nama: "Kolektor Kampus",
    kategori: "bingkai",
    langka: 4,
    hadiah: true,
    warna: ["#6A3FC9"],
  },
];
export const kosmetikById = new Map(KOSMETIK.map((k) => [k.id, k]));
export const PELUANG_KOSMETIK = { 1: 50, 2: 30, 3: 14, 4: 5, 5: 1 } as const;

export interface HasilKosmetik {
  item: Kosmetik;
  duplikat: boolean;
}

// Satu tarikan: pilih kelangkaan, lalu item yang belum dimiliki (kalau semua sudah, jadi duplikat).
export function tarikKosmetik(rng: Rng, dimiliki: string[]): HasilKosmetik {
  const pool = KOSMETIK.filter((k) => !k.hadiah);
  let r = rng.next() * 100;
  let langka: Kosmetik["langka"] = 1;
  for (const t of [1, 2, 3, 4, 5] as const) {
    r -= PELUANG_KOSMETIK[t];
    if (r <= 0) {
      langka = t;
      break;
    }
  }
  const tier = pool.filter((k) => k.langka === langka);
  const baru = tier.filter((k) => !dimiliki.includes(k.id));
  const item = rng.pick(baru.length ? baru : tier);
  return { item, duplikat: !baru.length };
}

// ---------------------------------------------------------------- gelar

export interface Gelar {
  id: string;
  nama: string;
  ket: string;
}

const tierAkhir = (
  sesi: Sesi,
): { jenis?: "PTN" | "PTS"; kategori?: Kategori; jalur?: string } => {
  const a = sesi.manusia.akhir;
  if (!a?.diterima || !a.prodiId) return {};
  const k = sesi.kat.kampusById.get(
    sesi.kat.prodiById.get(a.prodiId)!.kampusId,
  )!;
  return { jenis: k.jenis, kategori: k.kategori, jalur: a.jalur };
};
const top = (k?: Kategori, maks = 2) => typeof k === "number" && k <= maks;

// Urutan = prioritas (gelar paling bergengsi tampil di rapor).
export const GELAR: (Gelar & { cek: (s: Sesi) => boolean })[] = [
  {
    id: "sultanSNBP",
    nama: "Sultan SNBP",
    ket: "Tembus PTN Tier 1–2 lewat jalur rapor.",
    cek: (s) => {
      const t = tierAkhir(s);
      return t.jalur === "SNBP" && t.jenis === "PTN" && top(t.kategori);
    },
  },
  {
    id: "rajaComeback",
    nama: "Raja Comeback",
    ket: "Tryout pertama ≤ 2 benar, tapi tembus PTN Tier 1–3.",
    cek: (s) => {
      const t = tierAkhir(s);
      return (
        (s.pemain.tryout[0]?.benar ?? 5) <= 2 &&
        t.jenis === "PTN" &&
        top(t.kategori, 3)
      );
    },
  },
  {
    id: "tahunKedua",
    nama: "Tahun Kedua",
    ket: "Lolos setelah gap year.",
    cek: (s) => !!s.opsi.gapYear && !!s.manusia.akhir?.diterima,
  },
  {
    id: "ujungNegeri",
    nama: "Dari Ujung Negeri",
    ket: "Dari daerah 3T, tembus PTN.",
    cek: (s) => s.pemain.daerah === "tigaT" && tierAkhir(s).jenis === "PTN",
  },
  {
    id: "otodidak",
    nama: "Otodidak",
    ket: "Tembus PTN tanpa sekali pun ikut bimbel.",
    cek: (s) => (s.statAksi.bimbel ?? 0) === 0 && tierAkhir(s).jenis === "PTN",
  },
  {
    id: "pemburuTryout",
    nama: "Pemburu Tryout",
    ket: "Menjawab benar minimal 80% soal Tryout Akbar.",
    cek: (s) => {
      const t = s.pemain.tryout;
      const tot = t.reduce((a, x) => a + x.total, 0);
      return tot >= 30 && t.reduce((a, x) => a + x.benar, 0) / tot >= 0.8;
    },
  },
  {
    id: "siPalingVariatif",
    nama: "Si Paling Konsisten",
    ket: "Mencapai target mingguan minimal 12 kali (4 kali di mode sebulan).",
    cek: (s) =>
      s.statTarget >= (s.mode === "sebulan" ? 4 : 12) ||
      (s.statSinergi["Minggu Variatif"] ?? 0) >= 25,
  },
  {
    id: "pejuangHariH",
    nama: "Pejuang Hari H",
    ket: "Mengerjakan UTBK Hari H sendiri dan menjawab benar minimal 12 dari 14 soal.",
    cek: (s) =>
      !!s.hasilHariH && !s.hasilHariH.serah && s.hasilHariH.benar >= 12,
  },
  {
    id: "otakEncer",
    nama: "Otak Encer",
    ket: "Menjawab benar minimal 20 soal kilat dengan akurasi 75% ke atas.",
    cek: (s) => {
      const b = s.harian?.kilatBenar ?? 0;
      const t = s.harian?.kilatTotal ?? 0;
      return b >= 20 && b / t >= 0.75;
    },
  },
  {
    id: "kepalaDingin",
    nama: "Kepala Dingin",
    ket: "Lolos tanpa burnout sekali pun.",
    cek: (s) => !s.pernahBurnout && !!s.manusia.akhir?.diterima,
  },
  {
    id: "pejuangMandiri",
    nama: "Pejuang Mandiri",
    ket: "Tembus PTN lewat jalur Mandiri.",
    cek: (s) => tierAkhir(s).jalur === "Mandiri",
  },
  {
    id: "jalurUndangan",
    nama: "Jalur Undangan",
    ket: "Lolos lewat SNBP.",
    cek: (s) => tierAkhir(s).jalur === "SNBP",
  },
  {
    id: "anakRantau",
    nama: "Anak Rantau",
    ket: "Merantau dan tetap lolos.",
    cek: (s) => s.pemain.latar === "merantau" && !!s.manusia.akhir?.diterima,
  },
  {
    id: "juaraOlimpiade",
    nama: "Juara Olimpiade",
    ket: "Kumpulkan 10 poin prestasi.",
    cek: (s) => s.pemain.stats.prestasi >= 10,
  },
  {
    id: "pejuang",
    nama: "Pejuang Kelas 12",
    ket: "Menyelesaikan perjuangan sampai pengumuman terakhir.",
    cek: () => true,
  },
];

export function hitungGelar(sesi: Sesi): Gelar[] {
  return GELAR.filter((g) => {
    try {
      return g.cek(sesi);
    } catch {
      return false;
    }
  }).map(({ id, nama, ket }) => ({ id, nama, ket }));
}

// ---------------------------------------------------------------- milestone Koleksi Kampus

export interface Milestone {
  id: string;
  nama: string;
  ket: string;
  tiket: number;
  kosmetik?: string;
  cek: (c: {
    prodiTembus: number;
    kampusTuntas: number;
    adaTier1: boolean;
    adaPTN: boolean;
    adaPTS: boolean;
  }) => boolean;
}

export const MILESTONE: Milestone[] = [
  {
    id: "m1",
    nama: "Langkah pertama",
    ket: "Tembus 1 prodi.",
    tiket: 1,
    cek: (c) => c.prodiTembus >= 1,
  },
  {
    id: "m5",
    nama: "Kolektor pemula",
    ket: "Tembus 5 prodi berbeda.",
    tiket: 2,
    kosmetik: "bingkaiKolektor",
    cek: (c) => c.prodiTembus >= 5,
  },
  {
    id: "mDua",
    nama: "Dua dunia",
    ket: "Pernah tembus PTN dan PTS.",
    tiket: 2,
    cek: (c) => c.adaPTN && c.adaPTS,
  },
  {
    id: "mTier1",
    nama: "Puncak",
    ket: "Tembus prodi di PTN Tier 1.",
    tiket: 3,
    kosmetik: "aksToga",
    cek: (c) => c.adaTier1,
  },
  {
    id: "m15",
    nama: "Kolektor sejati",
    ket: "Tembus 15 prodi berbeda.",
    tiket: 3,
    kosmetik: "latarKampus",
    cek: (c) => c.prodiTembus >= 15,
  },
  {
    id: "mTuntas",
    nama: "Kampus tuntas",
    ket: "Tembus semua prodi di satu kampus.",
    tiket: 5,
    cek: (c) => c.kampusTuntas >= 1,
  },
];

export function konteksKoleksi(kat: Katalog, ditembus: Set<string>) {
  const perKampus = new Map<string, { total: number; tembus: number }>();
  for (const p of kat.prodi) {
    const x = perKampus.get(p.kampusId) ?? { total: 0, tembus: 0 };
    x.total++;
    if (ditembus.has(p.id)) x.tembus++;
    perKampus.set(p.kampusId, x);
  }
  const kampusDitembus = [...ditembus]
    .map((id) => kat.kampusById.get(kat.prodiById.get(id)?.kampusId ?? ""))
    .filter((k): k is NonNullable<typeof k> => !!k);
  return {
    prodiTembus: ditembus.size,
    kampusTuntas: [...perKampus.values()].filter(
      (x) => x.total > 0 && x.tembus === x.total,
    ).length,
    adaTier1: kampusDitembus.some((k) => k.jenis === "PTN" && k.kategori === 1),
    adaPTN: kampusDitembus.some((k) => k.jenis === "PTN"),
    adaPTS: kampusDitembus.some((k) => k.jenis === "PTS"),
  };
}

// ---------------------------------------------------------------- peringkat angkatan (offline)

export interface BarisPeringkat {
  id: string;
  nama: string;
  manusia: boolean;
  hasil: string; // ringkasan kampus
  nilai: number; // untuk urutan
  utbk: number;
  teman: boolean; // teman asli yang dimasukkan pemain
}

const NILAI_KAT: Record<string, number> = {
  1: 6,
  2: 5,
  3: 4,
  4: 3,
  5: 2,
  SV: 2,
  6: 1,
};

// Peringkat seluruh angkatan: kampus tertinggi yang ditembus, lalu total skor UTBK.
export function peringkatAngkatan(sesi: Sesi): BarisPeringkat[] {
  const asli = new Set(sesi.temanAsli);
  const out = sesi.angkatan.agen.map((a) => {
    const h = a.akhir;
    let nilai = 0;
    let hasil = "Belum dapat kursi";
    if (h?.diterima && h.prodiId) {
      const k = sesi.kat.kampusById.get(
        sesi.kat.prodiById.get(h.prodiId)!.kampusId,
      )!;
      nilai =
        (NILAI_KAT[String(k.kategori)] ?? 1) * 10 + (k.jenis === "PTN" ? 5 : 0);
      hasil = `${k.nama} · ${sesi.kat.prodiById.get(h.prodiId)!.nama}`;
    }
    const utbk = a.pemain.skorUTBK
      ? SUBTES.reduce((x, k) => x + a.pemain.skorUTBK![k], 0)
      : 0;
    return {
      id: a.pemain.id,
      nama: a.pemain.nama,
      manusia: a === sesi.manusia,
      hasil,
      nilai,
      utbk,
      teman: asli.has(a),
    };
  });
  return out.sort((x, y) => y.nilai - x.nilai || y.utbk - x.utbk);
}
