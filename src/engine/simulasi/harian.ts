// =====================================================================
// SISTEM HARIAN ALA KSS
// Satu minggu terdiri dari beberapa "hari main". Satu hari = 8 giliran:
//   pagi (4 giliran) di tempat awal yang ditentukan hari/event (kelas, rumah, lokasi UTBK, kampung),
//   sore (2 giliran) di tempat pilihan pemain, malam (2 giliran) di tempat pilihan pemain.
// Setiap giliran memakai energi. Energi habis = pingsan, sisa hari hilang.
// Efek tiap giliran adalah pecahan dari aksi mingguan lama (lihat skalaGiliran) agar
// keseimbangan dengan 400 bot pesaing (yang tetap mingguan) terjaga.
// Semua acakan memakai hash(seed|…) sehingga seed + riwayat keputusan = keadaan yang sama persis.
// =====================================================================
import { DEFAULT_CONFIG, type Config } from "../config";
import { bulanRamadan } from "../kalender";
import {
  biayaBimbelP,
  DAERAH,
  kunciJenuh,
  isAkademik,
  KONDISI,
  upahKerjaP,
} from "./dinamika";
import { clamp, jalankanAksiDasar, rapikan, tambahStres } from "./player";
import { Rng } from "../rng";
import {
  aksiDariOpsi,
  hash,
  OPSI,
  TEMPAT,
  liburSekolah,
  type DefOpsi,
  type TempatId,
} from "../data/tempat";
import { buatSoalKilat, type Soal } from "../data/soal";
import {
  SUBTES,
  SUBTES_NAMA,
  type Aksi,
  type AksiId,
  type Pemain,
  type Stats,
  type Subtes,
} from "../types";

import {
  cuacaHari,
  hariDalamMinggu,
  type Cuaca,
  type FaseId,
  type ModeMain,
} from "./cuaca";
export { cuacaHari, hariDalamMinggu, type Cuaca, type FaseId, type ModeMain };

export const GILIRAN_PER_HARI = 8;
export const FASE_GILIRAN: FaseId[] = [
  "pagi",
  "pagi",
  "pagi",
  "pagi",
  "sore",
  "sore",
  "malam",
  "malam",
];
export const GILIRAN_ISTIRAHAT_SEKOLAH = 2; // giliran ke-3 di sekolah = jam istirahat
export const MAKS_TIKET = 5;
export const MAKS_TAS = 3;
export const ENERGI_MAKS = 100;

// Mode sebulan (amnesia D-30): kemampuan direset, jadi tiap minggu harus jauh lebih berbobot
// agar Tier 1 tetap mungkin seperti pemain satu tahun penuh (disetel lewat simulasi).
export const INTENS_SEBULAN = Number(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.INTENS ?? 34,
);

export const JENUH_SEBULAN = Number(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.JSEB ?? 6,
);

// Skala dasar efek satu giliran terhadap satu aksi mingguan lama (disetel lewat simulasi).
export const SKALA_DASAR = Number(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.SKALA ?? 0.185,
);

// ---------------------------------------------------------------- tipe status

export type JenisTarget =
  "subtes" | "harian" | "olahraga" | "teman" | "stres" | "variasi";
export interface TargetMingguan {
  jenis: JenisTarget;
  subtes?: Subtes;
  butuh: number;
  progres: number;
  selesai: boolean;
}

export type JenisMisi = "materi" | "olahraga" | "tugas" | "teman" | "istirahat";
export interface Misi {
  jenis: JenisMisi;
  subtes?: Subtes;
  butuh: number;
  progres: number;
  hadiah: "energi" | "uang" | "subtes" | "tiket";
}

export type IdBarang =
  | "roti"
  | "kopi"
  | "vitamin"
  | "cokelat"
  | "stabilo"
  | "kalkulator"
  | "map"
  | "earphone"
  | "jam";
export type TierAlatRun = 1 | 2 | 3 | 4; // C, B, A, S
export interface StokKoperasi {
  id: IdBarang;
  subtes?: Subtes; // khusus stabilo
  tier?: TierAlatRun; // khusus alat tulis
}
export interface AlatRun {
  id: IdBarang;
  subtes?: Subtes;
  tier: TierAlatRun;
}

export type SifatId =
  | "terencana"
  | "atletis"
  | "kutuBuku"
  | "supel"
  | "hemat"
  | "tahanBanting"
  | "rambutRontok"
  | "insomnia"
  | "kecanduanHp";

export interface StatusHarian {
  mode: ModeMain;
  hari: number; // hari main ke berapa di minggu ini (0..)
  giliran: number; // 0..7
  tempat: TempatId;
  pilihTempat: boolean; // menunggu pemain memilih tempat (awal sore / malam)
  energi: number;
  tiket: number;
  acakKe: number; // berapa kali opsi giliran ini diacak ulang
  kombo: Partial<Record<Subtes, number>>; // belajar materi sama hari ini
  hitungHari: Record<string, number>; // kunci jenuh -> jumlah pemakaian hari ini
  aksiMinggu: Aksi[];
  uangAwalMinggu: number;
  awalMingguStats: Stats;
  biayaMinggu: number; // ongkos, biaya aksi, belanja koperasi
  kerjaMinggu: number; // upah kerja
  selesaiMinggu: boolean; // semua hari main minggu ini sudah dijalani
  target?: TargetMingguan;
  streakTarget: number;
  misi?: Misi;
  tas: AlatRun[];
  koperasi: StokKoperasi[];
  sifat: SifatId[];
  xpOlahraga: number;
  totalPingsan: number;
  pingsanHariIni: boolean;
  hitungOpsi: Record<string, number>; // total pemakaian per opsi (untuk sifat)
  akademikTotal: number;
  awalHari: { stats: Stats; energi: number };
  catatanHari: string[];
  materiMinggu: Subtes[]; // materi berbeda yang dipelajari minggu ini
  catatanSebelum?: RingkasanHari; // ringkasan hari yang baru selesai (untuk layar "hari selesai")
  flagHpSembuh?: boolean;
  utangTidur: number; // dari begadang: mengurangi pemulihan energi malam ini
  amnesiaAwal?: Record<Subtes, number>; // mode sebulan: nilai materi saat amnesia
  soalKilat?: Soal; // soal kilat yang menunggu dijawab (atau dilewati)
  kilatBenar?: number;
  kilatTotal?: number;
  kilatSubtes?: Partial<Record<Subtes, [number, number]>>; // [benar, total] per subtes (Rapor Belajar Nyata)
  belajarHari?: number; // aksi akademik hari ini (bintang harian)
  bintang?: number[]; // bintang (0..3) setiap hari main yang sudah selesai
  ahaTotal?: number; // berapa kali Momen Aha! terjadi
}

// Bintang harian: tiga sasaran kecil yang bisa dicapai setiap hari.
export interface BintangHari {
  n: number;
  kriteria: { teks: string; ok: boolean }[];
}

export interface RingkasanHari {
  label: string; // nama hari yang selesai
  catatan: string[];
  awal: { stats: Stats; energi: number };
  akhirStats: Stats;
  energiSebelumTidur: number;
  energi: number; // energi setelah tidur
  pingsan: boolean;
  bintang?: BintangHari;
}

// ---------------------------------------------------------------- kalender harian

export function sekolahBuka(p: Pemain, cfg: Config, minggu: number): boolean {
  return !p.flags.alumni && minggu < cfg.mingguUTBK && !liburSekolah(minggu);
}

export function hariSekolah(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
): boolean {
  if (!sekolahBuka(p, cfg, minggu)) return false;
  return p.harian?.mode === "sebulan" ? hari <= 4 : hari === 0;
}

const NAMA_HARI = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

// Hari kalender (0 = Senin) yang diwakili hari main.
export function hariKalender(
  mode: ModeMain,
  minggu: number,
  hari: number,
  cfg: Config,
): number {
  if (hariDalamMinggu(mode, minggu, cfg) === 1)
    return minggu === cfg.mingguUTBK ? 1 : 5;
  if (mode === "sebulan") return hari;
  return hari === 0 ? 0 : 5;
}

export function labelHari(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
): string {
  const mode = p.harian?.mode ?? "cerita";
  if (minggu === cfg.mingguUTBK) return "Hari-H UTBK";
  if (minggu > cfg.mingguUTBK) return "Menunggu pengumuman";
  if (mode === "sebulan")
    return (
      NAMA_HARI[hari] + (hariSekolah(p, cfg, minggu, hari) ? "" : " · libur")
    );
  if (hari === 0)
    return sekolahBuka(p, cfg, minggu)
      ? "Hari sekolah"
      : liburSekolah(minggu)
        ? "Hari libur"
        : "Hari biasa";
  return "Akhir pekan";
}

// Hitung mundur ke hari-H UTBK (positif = belum, 0 = hari ini, negatif = sudah lewat).
export function dUTBK(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
): number {
  const mode = p.harian?.mode ?? "cerita";
  return (
    (cfg.mingguUTBK - minggu) * 7 +
    hariKalender(mode, cfg.mingguUTBK, 0, cfg) -
    hariKalender(mode, minggu, hari, cfg)
  );
}

export function faseDari(giliran: number): FaseId {
  return FASE_GILIRAN[Math.max(0, Math.min(GILIRAN_PER_HARI - 1, giliran))];
}

export function labelFase(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
  giliran: number,
): string {
  const f = faseDari(giliran);
  const sekolah = hariSekolah(p, cfg, minggu, hari);
  if (f === "pagi") {
    if (minggu === cfg.mingguUTBK) return "Pagi hari-H";
    if (sekolah)
      return giliran === GILIRAN_ISTIRAHAT_SEKOLAH
        ? "Jam istirahat"
        : `Jam pelajaran ${giliran < GILIRAN_ISTIRAHAT_SEKOLAH ? giliran + 1 : giliran}`;
    return "Pagi";
  }
  if (f === "sore") return sekolah ? "Sepulang sekolah" : "Siang";
  return "Malam";
}

// Tempat awal hari: ditentukan hari & event, bukan dipilih pemain.
export function tempatAwal(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
): TempatId {
  if (minggu === cfg.mingguUTBK) return "lokasiUtbk";
  if (hariSekolah(p, cfg, minggu, hari)) return "kelas";
  if ((minggu === 24 || minggu === 35) && hari === 0) return "kampung"; // libur semester & mudik Lebaran
  return "rumah";
}

// Tempat yang bisa dituju di awal sore / malam.
export function tempatPilihan(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
  fase: FaseId,
  seed?: number,
): TempatId[] {
  const hujan = seed !== undefined && cuacaHari(seed, minggu, hari).hujan;
  const kejadian: TempatId[] = [];
  const sakit = p.stats.kesehatan < 40;
  const tanpaBimbel = (t: TempatId) => !(cfg.bimbelTerkunci && t === "bimbel");
  if (fase === "malam") {
    const out: TempatId[] = ["rumah", "bimbel", "kafe", "kerja"];
    if (sakit) out.push("klinik");
    return out.filter(tanpaBimbel);
  }
  if ((minggu === 14 || minggu === 32) && minggu < cfg.mingguUTBK)
    kejadian.push("pameran");
  if (sakit) kejadian.push("klinik");
  if (minggu === 24 || minggu === 35) kejadian.push("kampung");
  const sekolah: TempatId[] = hariSekolah(p, cfg, minggu, hari)
    ? ["perpus", "lapangan"]
    : [];
  const semua: TempatId[] = [
    ...kejadian,
    ...sekolah,
    "rumah",
    "bimbel",
    "kafe",
    "taman",
    "kerja",
    "tokoBuku",
  ];
  return semua
    .filter(tanpaBimbel)
    .filter((t) => !(hujan && (t === "taman" || t === "lapangan")));
}

// ---------------------------------------------------------------- jadwal pelajaran

export interface JamPelajaran {
  nama: string;
  subtes: Subtes;
}
const MAPEL_UMUM: JamPelajaran[] = [
  { nama: "Matematika", subtes: "PM" },
  { nama: "Matematika", subtes: "PK" },
  { nama: "Bahasa Indonesia", subtes: "LBI" },
  { nama: "Bahasa Indonesia", subtes: "PBM" },
  { nama: "Bahasa Inggris", subtes: "LBE" },
  { nama: "Sejarah", subtes: "PPU" },
  { nama: "Pendidikan Pancasila", subtes: "PU" },
];
const MAPEL_RUMPUN: Record<"saintek" | "soshum", JamPelajaran[]> = {
  saintek: [
    { nama: "Fisika", subtes: "PK" },
    { nama: "Kimia", subtes: "PU" },
    { nama: "Biologi", subtes: "PPU" },
  ],
  soshum: [
    { nama: "Ekonomi", subtes: "PU" },
    { nama: "Sosiologi", subtes: "PBM" },
    { nama: "Geografi", subtes: "PPU" },
  ],
};

export function jamPelajaran(
  p: Pemain,
  seed: number,
  minggu: number,
  hari: number,
  giliran: number,
): JamPelajaran {
  const daftar = [
    ...MAPEL_UMUM,
    ...MAPEL_RUMPUN[p.minat === "saintek" ? "saintek" : "soshum"],
  ];
  return daftar[
    hash(`${seed}|jadwal|${minggu}|${hari}|${giliran}`) % daftar.length
  ];
}

// ---------------------------------------------------------------- opsi giliran

const TEMPAT_ISTIRAHAT: TempatId[] = ["kantin", "perpus", "lapangan", "bk"];
const TEMPAT_PELAJARAN: TempatId[] = ["kelas", "lab"];

// Tempat asal opsi untuk giliran sekarang (pagi di sekolah memakai kelas+lab, jam istirahat kantin dkk).
export function poolTempat(
  p: Pemain,
  cfg: Config,
  minggu: number,
  hari: number,
  giliran: number,
  tempat: TempatId,
): TempatId[] {
  if (
    tempat === "kelas" &&
    faseDari(giliran) === "pagi" &&
    hariSekolah(p, cfg, minggu, hari)
  ) {
    return giliran === GILIRAN_ISTIRAHAT_SEKOLAH
      ? TEMPAT_ISTIRAHAT
      : TEMPAT_PELAJARAN;
  }
  return [tempat];
}

// Selalu bisa dipilih: dipakai bila semua opsi di tempat ini terkunci (uang/relasi kurang).
export const OPSI_DIAM: DefOpsi = {
  id: "umum.diam",
  tempat: "rumah",
  label: "Duduk santai sejenak",
  ket: "Gratis. Stres turun sedikit, energi pulih sedikit",
  aksi: "santai",
  energi: -6,
};

// Tempat Nadia & Bima di sore/malam hari ini (ditampilkan di Kota Siswa).
// Lokasi stabil sepanjang fase; mereka hanya "ada" bila kedekatannya cukup untuk aksi bersama.
const TEMPAT_TOKOH: Record<
  "nadia" | "bima",
  Record<"sore" | "malam", TempatId[]>
> = {
  nadia: { sore: ["perpus", "kafe"], malam: ["kafe", "rumah"] },
  bima: { sore: ["lapangan", "bimbel"], malam: ["bimbel"] },
};
export function lokasiTokoh(
  p: Pemain,
  cfg: Config,
  seed: number,
  minggu: number,
  hari: number,
  fase: FaseId,
): Partial<Record<"nadia" | "bima", { tempat: TempatId; opsi: string }>> {
  if (fase === "pagi") return {};
  const boleh = tempatPilihan(p, cfg, minggu, hari, fase, seed);
  const out: Partial<
    Record<"nadia" | "bima", { tempat: TempatId; opsi: string }>
  > = {};
  for (const t of ["nadia", "bima"] as const) {
    const calon = TEMPAT_TOKOH[t][fase];
    const tempat =
      calon[
        hash(`tokoh|${seed}|${t}|${minggu}|${hari}|${fase}`) % calon.length
      ];
    if (!boleh.includes(tempat)) continue;
    const o = OPSI.find(
      (x) =>
        x.tokoh === t &&
        x.tempat === tempat &&
        (!x.fase || x.fase.includes(fase)) &&
        (!x.syarat || x.syarat(p)),
    );
    if (o) out[t] = { tempat, opsi: o.id };
  }
  return out;
}

export function opsiGiliran(
  p: Pemain,
  cfg: Config,
  seed: number,
  minggu: number,
): DefOpsi[] {
  const h = p.harian;
  if (!h) return [];
  const pool = poolTempat(p, cfg, minggu, h.hari, h.giliran, h.tempat);
  const fase = faseDari(h.giliran);
  const semua = OPSI.filter(
    (o) =>
      pool.includes(o.tempat) &&
      (!o.syarat || o.syarat(p)) &&
      (!o.fase || o.fase.includes(fase)) &&
      !(cfg.bimbelTerkunci && o.aksi === "bimbel"),
  );
  const rng = new Rng(
    hash(
      `${seed}|opsi|${minggu}|${h.hari}|${h.giliran}|${h.tempat}|${h.acakKe}`,
    ),
  );
  const hasil: DefOpsi[] = semua.filter((o) => o.wajib);
  // tokoh yang terlihat di Kota Siswa memang ada di tempat ini: aksinya dijamin muncul
  for (const l of TOKOH_PASTI
    ? Object.values(lokasiTokoh(p, cfg, seed, minggu, h.hari, fase))
    : []) {
    if (l.tempat !== h.tempat) continue;
    const o = semua.find((x) => x.id === l.opsi);
    if (o && !hasil.includes(o)) hasil.push(o);
  }
  // sebelum rapor dikunci, jam pelajaran selalu menyediakan "Dengarkan guru" (jalur rapor yang jelas)
  if (pool.includes("kelas") && minggu <= cfg.mingguRapor && !p.flags.alumni) {
    const dengar = semua.find((o) => o.id === "kelas.perhatikan");
    if (dengar && !hasil.includes(dengar)) hasil.push(dengar);
  }
  const ambil = (daftar: DefOpsi[], berat: (o: DefOpsi) => number) => {
    const total = daftar.reduce((a, o) => a + berat(o), 0);
    let r = rng.next() * total;
    return (
      daftar.find((o) => (r -= berat(o)) <= 0) ?? daftar[daftar.length - 1]
    );
  };
  // minimal satu aksi inti (tempat kelas: inti kelas; jam istirahat: inti salah satu tempat)
  const inti = semua.filter((o) => o.inti && !hasil.includes(o));
  if (inti.length && hasil.length < 4)
    hasil.push(ambil(inti, (o) => o.bobot ?? 1));
  let sisa = semua.filter((o) => !hasil.includes(o));
  while (hasil.length < 4 && sisa.length) {
    const o = ambil(
      sisa,
      (x) => (x.bobot ?? 1) * (x.inti ? 1.3 : 1) * (x.tokoh ? 1.6 : 1),
    );
    hasil.push(o);
    sisa = sisa.filter((x) => x !== o);
  }
  // jangan sampai semua kotak terkunci (mis. di kafe tanpa uang)
  if (hasil.length && hasil.every((o) => alasanOpsi(p, cfg, minggu, o)))
    hasil[hasil.length - 1] = OPSI_DIAM;
  if (!hasil.length) hasil.push(OPSI_DIAM);
  return hasil;
}

const lemahP = (p: Pemain): Subtes =>
  [...SUBTES].sort((a, b) => p.stats.subtes[a] - p.stats.subtes[b])[0];

// Materi untuk opsi belajar di sistem harian.
export function subtesGiliran(
  o: DefOpsi,
  p: Pemain,
  seed: number,
  minggu: number,
  dipilih?: Subtes,
): Subtes | undefined {
  const h = p.harian;
  if (!o.subtes) return undefined;
  if (o.subtes === "pilih") return dipilih ?? lemahP(p);
  if (o.subtes === "lemah") return lemahP(p);
  if (o.subtes === "jadwal")
    return jamPelajaran(p, seed, minggu, h?.hari ?? 0, h?.giliran ?? 0).subtes;
  if (o.subtes === "acak")
    return SUBTES[
      hash(
        `${seed}|acak|${minggu}|${h?.hari ?? 0}|${h?.giliran ?? 0}|${o.id}`,
      ) % 7
    ];
  return o.subtes;
}

// ---------------------------------------------------------------- koperasi & alat tulis

export interface DefBarang {
  id: IdBarang;
  nama: string;
  ikon: string;
  ket: string;
  harga: number; // untuk alat: harga tier C, naik per tier
  alat?: boolean;
}
export const BARANG: Record<IdBarang, DefBarang> = {
  roti: {
    id: "roti",
    nama: "Roti isi",
    ikon: "🥪",
    ket: "Energi +25",
    harga: 8_000,
  },
  kopi: {
    id: "kopi",
    nama: "Kopi sachet",
    ikon: "☕",
    ket: "Energi +18, stres +2",
    harga: 5_000,
  },
  vitamin: {
    id: "vitamin",
    nama: "Vitamin C",
    ikon: "💊",
    ket: "Kesehatan +8",
    harga: 15_000,
  },
  cokelat: {
    id: "cokelat",
    nama: "Cokelat batang",
    ikon: "🍫",
    ket: "Stres −6",
    harga: 10_000,
  },
  stabilo: {
    id: "stabilo",
    nama: "Stabilo",
    ikon: "🖍️",
    ket: "Belajar satu materi lebih efektif",
    harga: 20_000,
    alat: true,
  },
  kalkulator: {
    id: "kalkulator",
    nama: "Kalkulator saku",
    ikon: "🧮",
    ket: "Belajar PK & PM lebih efektif",
    harga: 30_000,
    alat: true,
  },
  map: {
    id: "map",
    nama: "Map plastik rapi",
    ikon: "🗂️",
    ket: "Nilai harian dari tugas lebih besar",
    harga: 20_000,
    alat: true,
  },
  earphone: {
    id: "earphone",
    nama: "Earphone peredam",
    ikon: "🎧",
    ket: "Stres naik lebih lambat",
    harga: 35_000,
    alat: true,
  },
  jam: {
    id: "jam",
    nama: "Jam tangan digital",
    ikon: "⌚",
    ket: "Energi per giliran lebih hemat",
    harga: 30_000,
    alat: true,
  },
};
export const NAMA_TIER_RUN: Record<TierAlatRun, string> = {
  1: "C",
  2: "B",
  3: "A",
  4: "S",
};
const KEKUATAN: Record<
  Exclude<IdBarang, "roti" | "kopi" | "vitamin" | "cokelat">,
  number[]
> = {
  stabilo: [0.05, 0.08, 0.12, 0.16],
  kalkulator: [0.04, 0.06, 0.09, 0.12],
  map: [0.06, 0.1, 0.14, 0.18],
  earphone: [0.05, 0.08, 0.12, 0.15],
  jam: [0.05, 0.08, 0.11, 0.14],
};

export function kekuatanAlat(a: AlatRun): number {
  return (KEKUATAN as Record<string, number[]>)[a.id]?.[a.tier - 1] ?? 0;
}
export function hargaStok(st: StokKoperasi, p?: Pemain): number {
  const b = BARANG[st.id];
  const dasar = b.alat
    ? b.harga * [1, 1.8, 3, 4.5][(st.tier ?? 1) - 1]
    : b.harga;
  const diskon = p?.harian?.sifat.includes("hemat") ? 0.8 : 1;
  return Math.round((dasar * diskon) / 1000) * 1000;
}
export function namaStok(st: StokKoperasi | AlatRun): string {
  const b = BARANG[st.id];
  const tier =
    "tier" in st && st.tier && b.alat
      ? ` ${NAMA_TIER_RUN[st.tier as TierAlatRun]}`
      : "";
  return `${b.nama}${st.subtes ? ` ${st.subtes}` : ""}${tier}`;
}
export function ketAlat(a: AlatRun): string {
  const v = Math.round(kekuatanAlat(a) * 100);
  switch (a.id) {
    case "stabilo":
      return `Belajar ${a.subtes} +${v}%`;
    case "kalkulator":
      return `Belajar PK & PM +${v}%`;
    case "map":
      return `Nilai harian +${v}%`;
    case "earphone":
      return `Stres naik ${v}% lebih lambat`;
    case "jam":
      return `Energi per giliran −${v}%`;
    default:
      return BARANG[a.id].ket;
  }
}

function stokMinggu(seed: number, minggu: number): StokKoperasi[] {
  const rng = new Rng(hash(`${seed}|koperasi|${minggu}`));
  const konsumsi: IdBarang[] = ["roti", "kopi", "vitamin", "cokelat"];
  const alat: IdBarang[] = [
    "stabilo",
    "stabilo",
    "kalkulator",
    "map",
    "earphone",
    "jam",
  ];
  const out: StokKoperasi[] = [{ id: rng.pick(konsumsi) }];
  const k2 = rng.pick(konsumsi.filter((k) => k !== out[0].id));
  out.push({ id: k2 });
  for (let i = 0; i < 2; i++) {
    const id = rng.pick(alat);
    const r = rng.next();
    const tier: TierAlatRun = r < 0.62 ? 1 : r < 0.88 ? 2 : r < 0.97 ? 3 : 4;
    out.push({
      id,
      tier,
      subtes: id === "stabilo" ? rng.pick(SUBTES) : undefined,
    });
  }
  return out;
}

// Bonus gabungan dari tas & sifat.
function bonusTas(p: Pemain) {
  const h = p.harian;
  const b = {
    belajar: {} as Partial<Record<Subtes, number>>,
    tugas: 0,
    stres: 0,
    energi: 0,
  };
  for (const a of h?.tas ?? []) {
    const v = kekuatanAlat(a);
    if (a.id === "stabilo" && a.subtes)
      b.belajar[a.subtes] = (b.belajar[a.subtes] ?? 0) + v;
    if (a.id === "kalkulator") {
      b.belajar.PK = (b.belajar.PK ?? 0) + v;
      b.belajar.PM = (b.belajar.PM ?? 0) + v;
    }
    if (a.id === "map") b.tugas += v;
    if (a.id === "earphone") b.stres += v;
    if (a.id === "jam") b.energi += v;
  }
  const sf = h?.sifat ?? [];
  if (sf.includes("kutuBuku"))
    for (const k of SUBTES) b.belajar[k] = (b.belajar[k] ?? 0) + 0.05;
  if (sf.includes("tahanBanting")) b.stres += 0.08;
  if (sf.includes("rambutRontok")) b.stres -= 0.08;
  if (sf.includes("atletis")) b.energi += 0.1;
  return b;
}

// ---------------------------------------------------------------- sifat

export interface DefSifat {
  id: SifatId;
  nama: string;
  ket: string;
  baik: boolean;
}
export const SIFAT: Record<SifatId, DefSifat> = {
  terencana: {
    id: "terencana",
    nama: "Terencana",
    ket: "Hadiah target mingguan +50%. Didapat dari 3 target berturut-turut.",
    baik: true,
  },
  atletis: {
    id: "atletis",
    nama: "Atletis",
    ket: "Energi per giliran −10%. Didapat dari rajin olahraga.",
    baik: true,
  },
  kutuBuku: {
    id: "kutuBuku",
    nama: "Kutu buku",
    ket: "Belajar semua materi +5%. Didapat dari 60 giliran akademik.",
    baik: true,
  },
  supel: {
    id: "supel",
    nama: "Supel",
    ket: "Belajar kelompok +10%. Didapat saat relasi teman sangat dekat.",
    baik: true,
  },
  hemat: {
    id: "hemat",
    nama: "Hemat",
    ket: "Belanja koperasi −20%. Didapat saat tabungan menembus Rp1 juta.",
    baik: true,
  },
  tahanBanting: {
    id: "tahanBanting",
    nama: "Tahan banting",
    ket: "Stres naik 8% lebih lambat. Didapat setelah bangkit dari burnout.",
    baik: true,
  },
  rambutRontok: {
    id: "rambutRontok",
    nama: "Rambut rontok",
    ket: "Stres naik 8% lebih cepat. Sembuh kalau stres di bawah 30 di akhir minggu.",
    baik: false,
  },
  insomnia: {
    id: "insomnia",
    nama: "Insomnia",
    ket: "Pemulihan energi malam −10. Sembuh lewat konsultasi kelelahan di klinik.",
    baik: false,
  },
  kecanduanHp: {
    id: "kecanduanHp",
    nama: "Kecanduan HP",
    ket: "Motivasi −1 setiap akhir minggu. Sembuh setelah 2 target mingguan berturut-turut.",
    baik: false,
  },
};

function beriSifat(p: Pemain, id: SifatId) {
  const h = p.harian!;
  if (h.sifat.includes(id)) return;
  h.sifat.push(id);
  const s = SIFAT[id];
  h.catatanHari.push(
    `${s.baik ? "Sifat baru" : "Sifat buruk"}: ${s.nama}. ${s.ket.split(".")[0]}.`,
  );
  p.log.push(`Sifat ${s.baik ? "baru" : "buruk"}: ${s.nama}`);
}
function hapusSifat(p: Pemain, id: SifatId) {
  const h = p.harian!;
  if (!h.sifat.includes(id)) return;
  h.sifat = h.sifat.filter((x) => x !== id);
  h.catatanHari.push(`Sifat ${SIFAT[id].nama} hilang.`);
  p.log.push(`Sifat ${SIFAT[id].nama} hilang`);
}

// ---------------------------------------------------------------- target & misi

export function teksTarget(t: TargetMingguan): string {
  switch (t.jenis) {
    case "subtes":
      return `Naikkan ${t.subtes} sebanyak ${t.butuh}`;
    case "harian":
      return `Naikkan nilai harian ${t.butuh}`;
    case "olahraga":
      return `Olahraga ${t.butuh}×`;
    case "teman":
      return `Relasi teman +${t.butuh}`;
    case "stres":
      return `Akhiri minggu dengan stres ≤ ${t.butuh}`;
    case "variasi":
      return `Pelajari ${t.butuh} materi berbeda`;
  }
}

export function teksMisi(m: Misi): string {
  const isi =
    m.jenis === "materi"
      ? `Belajar ${m.subtes} ${m.butuh}×`
      : m.jenis === "olahraga"
        ? "Olahraga sekali"
        : m.jenis === "tugas"
          ? "Kerjakan tugas/PR sekali"
          : m.jenis === "teman"
            ? "Habiskan waktu bersama teman"
            : "Istirahat atau tidur sekali";
  return `${isi} sebelum hari ini berakhir`;
}
export function teksHadiahMisi(m: Misi): string {
  return m.hadiah === "energi"
    ? "Energi +20"
    : m.hadiah === "uang"
      ? "Uang +Rp20rb"
      : m.hadiah === "tiket"
        ? "Tiket acak +1"
        : `${m.subtes ?? "Materi terlemah"} naik`;
}

function buatTarget(
  p: Pemain,
  cfg: Config,
  seed: number,
  minggu: number,
): TargetMingguan | undefined {
  if (minggu >= cfg.mingguUTBK) return undefined;
  const rng = new Rng(hash(`${seed}|target|${minggu}`));
  const jenis: JenisTarget[] = [
    "subtes",
    "subtes",
    "olahraga",
    "teman",
    "stres",
    "variasi",
  ];
  if (minggu <= cfg.mingguRapor && !p.flags.alumni)
    jenis.push("harian", "harian");
  const j = rng.pick(jenis);
  const lipat = p.harian?.mode === "sebulan" ? 2 : 1;
  const t: TargetMingguan = { jenis: j, butuh: 0, progres: 0, selesai: false };
  if (j === "subtes") {
    t.subtes = rng.pick(SUBTES);
    t.butuh = p.harian?.mode === "sebulan" ? 40 : 6; // sebulan: materi naik jauh lebih cepat
  } else if (j === "harian") t.butuh = 2 * lipat;
  else if (j === "olahraga") t.butuh = 2 * lipat;
  else if (j === "teman") t.butuh = 4 * lipat;
  else if (j === "stres") t.butuh = 50;
  else t.butuh = lipat === 2 ? 6 : 4;
  return t;
}

function mungkinMisi(p: Pemain, seed: number, minggu: number) {
  const h = p.harian!;
  if (h.misi || h.giliran >= GILIRAN_PER_HARI - 2) return;
  const rng = new Rng(hash(`${seed}|misi|${minggu}|${h.hari}|${h.giliran}`));
  if (!rng.chance(0.08)) return;
  const jenis = rng.pick<JenisMisi>([
    "materi",
    "materi",
    "olahraga",
    "tugas",
    "teman",
    "istirahat",
  ]);
  const hadiah = rng.pick<Misi["hadiah"]>([
    "energi",
    "uang",
    "subtes",
    "tiket",
  ]);
  const m: Misi = {
    jenis,
    butuh: jenis === "materi" ? 2 : 1,
    progres: 0,
    hadiah,
  };
  if (jenis === "materi") m.subtes = rng.pick(SUBTES);
  if (jenis === "tugas" && p.flags.alumni) m.jenis = "istirahat";
  h.misi = m;
  h.catatanHari.push(`Misi dadakan: ${teksMisi(m)}.`);
}

function naikTerbatas(p: Pemain, cfg: Config, k: Subtes, v: number) {
  p.stats.subtes[k] += v / (1 + p.stats.subtes[k] / cfg.K[k]);
}

function majukanMisi(p: Pemain, cfg: Config, a: Aksi, o: DefOpsi) {
  const h = p.harian!;
  const m = h.misi;
  if (!m) return;
  const cocok =
    (m.jenis === "materi" &&
      (a.id === "belajar" || a.id === "bimbel" || a.id === "kelompok") &&
      a.subtes === m.subtes) ||
    (m.jenis === "olahraga" && a.id === "olahraga") ||
    (m.jenis === "tugas" && a.id === "tugas") ||
    (m.jenis === "teman" &&
      (a.id === "kelompok" ||
        [
          "kantin.makan",
          "kantin.ajak",
          "taman.piknik",
          "kelas.ngobrol",
          "lapangan.ekskul",
          "kafe.kelompok",
          "utbk.teman",
        ].includes(o.id))) ||
    (m.jenis === "istirahat" && (a.id === "istirahat" || (o.energi ?? 0) < 0));
  if (!cocok) return;
  m.progres++;
  if (m.progres < m.butuh) return;
  if (m.hadiah === "energi") h.energi = Math.min(ENERGI_MAKS, h.energi + 20);
  else if (m.hadiah === "uang") p.stats.uang += 20_000;
  else if (m.hadiah === "tiket") h.tiket = Math.min(MAKS_TIKET, h.tiket + 1);
  else naikTerbatas(p, cfg, m.subtes ?? lemahP(p), 4);
  h.catatanHari.push(`Misi selesai! ${teksHadiahMisi(m)}.`);
  h.misi = undefined;
}

// ---------------------------------------------------------------- energi

const ENERGI_AKSI: Record<AksiId, number> = {
  belajar: 12,
  bimbel: 14,
  tugas: 8,
  kelompok: 10,
  istirahat: -20,
  hiburan: 3,
  bantuOrtu: 6,
  kerja: 16,
  olahraga: 12,
  olimpiade: 14,
  berkarya: 12,
  santai: 2,
};

export function levelOlahraga(p: Pemain): number {
  return Math.min(10, Math.floor((p.harian?.xpOlahraga ?? 0) / 6));
}

export function biayaEnergi(p: Pemain, o: DefOpsi): number {
  const dasar = o.energi ?? ENERGI_AKSI[o.aksi];
  if (dasar <= 0)
    return Math.round(dasar * KONDISI[p.kondisi ?? "normal"].pulih);
  const sehat = 1.15 - p.stats.kesehatan / 400; // kesehatan 80 → 0,95; 20 → 1,1
  const lv = 1 - 0.025 * levelOlahraga(p);
  const alat = 1 - Math.min(0.3, bonusTas(p).energi);
  return (
    Math.max(1, Math.round(dasar * sehat * lv * alat)) +
    (sedangPuasa(p) ? 2 : 0)
  );
}

// Puasa Ramadan (pilihan karakter): siang hari lebih cepat lelah & tidak bisa makan/jajan.
export function sedangPuasa(p: Pemain): boolean {
  const h = p.harian;
  return (
    !!p.flags.puasa &&
    bulanRamadan(p.minggu) &&
    !!h &&
    faseDari(h.giliran) !== "malam"
  );
}
const OPSI_MAKAN = new Set([
  "kantin.makan",
  "kantin.jajan",
  "rumah.makan",
  "taman.piknik",
  "kafe.nongkrong",
]);

// Pemulihan energi saat tidur malam.
export function pulihMalam(p: Pemain): number {
  const s = p.stats;
  const h = p.harian;
  let v = 30 + s.kesehatan * 0.3 - (h?.utangTidur ?? 0);
  if (s.stres > 70) v -= 10;
  if (h?.sifat.includes("insomnia")) v -= 10;
  return Math.round(v);
}

// ---------------------------------------------------------------- skala & ketimpangan

const MULT_AKSI: Partial<Record<AksiId, number>> = {
  tugas: Number(
    (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env?.MTUGAS ?? 2.4,
  ),
  olimpiade: 1.4,
  bimbel: 2, // satu sesi bimbel dipandu tutor: jauh lebih padat dari belajar sendiri, tapi berbayar penuh
};

// ---------------------------------------------------------------- keuangan nyata (tidak diskalakan)
// Setiap giliran ≈ beberapa jam, jadi harga & upah memakai rupiah sungguhan, bukan pecahan mingguan.
export const HARGA_SESI_BIMBEL = 60_000;
export function hargaBimbelSesi(p: Pemain, cfg: Config): number {
  // ikut modifier angkatan (mis. inflasi menaikkan biaya bimbel)
  const inflasi = cfg.biayaBimbel / DEFAULT_CONFIG.biayaBimbel;
  return (
    Math.round((HARGA_SESI_BIMBEL * DAERAH[p.daerah].bimbel * inflasi) / 1000) *
    1000
  ); // ±Rp60rb per sesi kelas
}
export function upahSif(p: Pemain): number {
  return (
    Math.round((50_000 * (p.latar === "pedagang" ? 1.4 : 1)) / 1000) * 1000
  ); // satu sif ±4 jam
}
// Uang yang harus ada di dompet untuk memilih opsi ini.
export function hargaOpsi(p: Pemain, cfg: Config, o: DefOpsi): number {
  let h = o.biaya ?? 0;
  if (o.aksi === "bimbel" && p.beasiswaMinggu <= 0)
    h += hargaBimbelSesi(p, cfg);
  if (o.aksi === "hiburan") h += cfg.biayaHiburan;
  return h;
}

// `belajar` = true: skala kenaikan kemampuan UTBK (di mode sebulan dikali INTENS_SEBULAN karena amnesia).
// false: skala untuk stres, kesehatan, relasi, uang, kejenuhan (tidak ikut dipercepat).
export function skalaGiliran(
  p: Pemain,
  cfg: Config,
  minggu: number,
  belajar = true,
): number {
  const mode = p.harian?.mode ?? "cerita";
  const hari = hariDalamMinggu(mode, minggu, cfg);
  const intens =
    belajar && mode === "sebulan" && minggu < cfg.mingguUTBK
      ? INTENS_SEBULAN
      : 1;
  return (SKALA_DASAR * 16 * intens) / (GILIRAN_PER_HARI * hari);
}

// Amnesia D-30: kenaikan materi dipercepat, tapi percepatannya menyusut saat materi itu sudah
// banyak pulih. Jadi memompa satu materi saja tidak efektif; yang merata paling diuntungkan.
export const BATAS_AMNESIA = Number(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.BATAS ?? 180,
);
export function faktorAmnesia(
  p: Pemain,
  cfg: Config,
  minggu: number,
  k: Subtes,
): number {
  const h = p.harian;
  if (!h || h.mode !== "sebulan" || minggu >= cfg.mingguUTBK || !h.amnesiaAwal)
    return 1;
  const pulih = Math.max(0, p.stats.subtes[k] - h.amnesiaAwal[k]);
  return 1 + (INTENS_SEBULAN - 1) * Math.max(0.06, 1 - pulih / BATAS_AMNESIA);
}

// Ketimpangan materi (versi "Achilles" KSS): materi terkuat jauh di atas yang terlemah.
export function ketimpangan(p: Pemain): {
  aktif: boolean;
  kuat: Subtes;
  lemah: Subtes;
  rasio: number;
} {
  const urut = [...SUBTES].sort(
    (a, b) => p.stats.subtes[a] - p.stats.subtes[b],
  );
  const lemah = urut[0];
  const kuat = urut[urut.length - 1];
  const rasio = p.stats.subtes[kuat] / Math.max(1, p.stats.subtes[lemah]);
  return { aktif: rasio >= 1.7, kuat, lemah, rasio };
}

// ---------------------------------------------------------------- inti: jalankan satu opsi (terskala)

const STAT_ANGKA = [
  "mapel",
  "prestasi",
  "portofolio",
  "stres",
  "kesehatan",
  "motivasi",
  "relKeluarga",
  "relTeman",
] as const;

export interface HasilOpsi {
  aksi: Aksi; // aksi yang benar-benar terjadi
  energi: number; // perubahan energi
  pesan: string[];
}

// Menerapkan efek satu opsi ke pemain: aksi dasar dijalankan di salinan, selisihnya diskalakan.
export function terapkanOpsi(
  p: Pemain,
  cfg: Config,
  minggu: number,
  o: DefOpsi,
  subtes: Subtes | undefined,
  seed?: number,
): HasilOpsi {
  const h = p.harian!;
  const aksi = aksiDariOpsi(o, subtes);
  // tugas & olimpiade hanya bisa di jam/tempat tertentu, jadi tiap gilirannya lebih berbobot
  const mult = MULT_AKSI[aksi.id] ?? 1;
  const s = skalaGiliran(p, cfg, minggu) * mult; // kemampuan UTBK
  const sd = skalaGiliran(p, cfg, minggu, false) * mult; // stat lain
  // kejenuhan: di mode sebulan ikut naik lebih cepat, tapi tidak sebesar laju belajar
  const sj =
    sd *
    (s / mult / skalaGiliran(p, cfg, minggu, false) > 1 ? JENUH_SEBULAN : 1);
  const k = kunciJenuh(aksi);
  const keBerapa = h.hitungHari[k] ?? 0;
  const salin: Pemain = structuredClone({ ...p, harian: undefined });
  salin.log = [];
  // uang dihitung terpisah dengan harga nyata; di salinan dompet dibuat cukup agar aksi dasar tidak dialihkan
  const BESAR = 1e12;
  salin.stats.uang = BESAR;
  const dasar = jalankanAksiDasar(
    salin,
    { id: aksi.id, subtes: aksi.subtes },
    cfg,
    keBerapa,
  );
  if (dasar.id === aksi.id) o.ekstra?.(salin, cfg, dasar.subtes);
  const b = bonusTas(p);
  const gelap =
    seed !== undefined &&
    faseDari(h.giliran) === "malam" &&
    h.tempat === "rumah" &&
    isAkademik(aksi.id) &&
    cuacaHari(seed, minggu, h.hari).matiLampu;
  const lelah = (h.energi < 20 ? 0.8 : 1) * (gelap ? 0.7 : 1);
  const tm = ketimpangan(p);
  const pesan = [...salin.log];
  const d0 = (kk: Subtes) => salin.stats.subtes[kk] - p.stats.subtes[kk];
  // subtes
  for (const kk of SUBTES) {
    let d =
      (salin.stats.subtes[kk] - p.stats.subtes[kk]) *
      (d0(kk) > 0 ? sd * faktorAmnesia(p, cfg, minggu, kk) : sd);
    if (d > 0) {
      d *= (1 + (b.belajar[kk] ?? 0)) * lelah;
      if (tm.aktif && kk === tm.kuat && isAkademik(dasar.id)) d *= 0.7;
      if (dasar.id === "kelompok" && h.sifat.includes("supel")) d *= 1.1;
      // Momen Aha! netral terhadap keseimbangan: kenaikan dasar sedikit dikurangi,
      // lalu sesekali dilipatgandakan (rata-rata hasil belajar tetap sama, terasa lebih seru)
      if (
        dasar.id === "belajar" ||
        dasar.id === "bimbel" ||
        dasar.id === "kelompok"
      )
        d /= 1 + PELUANG_AHA;
    }
    p.stats.subtes[kk] += d;
  }
  for (const kk of STAT_ANGKA) {
    let d = (salin.stats[kk] - p.stats[kk]) * sd;
    if (kk === "mapel" && d > 0) d *= (1 + b.tugas) * lelah;
    if (kk === "stres" && d > 0) d *= Math.max(0.5, 1 - b.stres);
    p.stats[kk] += d;
  }
  // efek uang khusus opsi (mis. tambahan jam kerja), dipisahkan dari biaya/upah aksi dasar
  const dasarUang =
    (dasar.id === "bimbel" && p.beasiswaMinggu <= 0
      ? -biayaBimbelP(p, cfg)
      : 0) +
    (dasar.id === "hiburan" ? -cfg.biayaHiburan : 0) +
    (dasar.id === "kerja" ? upahKerjaP(p, cfg) : 0);
  const ekstraUang = salin.stats.uang - BESAR - dasarUang;
  const dUang = Math.round(
    -hargaOpsi(p, cfg, o) +
      (dasar.id === "kerja" ? upahSif(p) : 0) +
      ekstraUang,
  );
  p.stats.uang += dUang;
  if (dUang < 0) h.biayaMinggu += -dUang;
  if (dasar.id === "kerja") h.kerjaMinggu += Math.max(0, dUang);
  if (p.stats.uang < 0) p.stats.uang = 0;
  for (const t of Object.keys(p.relasi) as (keyof typeof p.relasi)[])
    p.relasi[t] += (salin.relasi[t] - p.relasi[t]) * sd;
  const kunciJ = new Set([
    ...Object.keys(p.jenuh),
    ...Object.keys(salin.jenuh),
  ]);
  for (const kj of kunciJ) {
    const d = ((salin.jenuh[kj] ?? 0) - (p.jenuh[kj] ?? 0)) * sj;
    if (d !== 0)
      p.jenuh[kj] = Math.min(100, Math.max(0, (p.jenuh[kj] ?? 0) + d));
  }
  for (const [kf, v] of Object.entries(salin.flags))
    if (p.flags[kf] !== v) p.flags[kf] = v;
  // energi
  const e = biayaEnergi(p, o);
  h.energi = Math.min(ENERGI_MAKS, h.energi - e);
  // kombo belajar materi sama dalam sehari
  if (
    (dasar.id === "belajar" ||
      dasar.id === "bimbel" ||
      dasar.id === "kelompok") &&
    dasar.subtes
  ) {
    const n = (h.kombo[dasar.subtes] ?? 0) + 1;
    if (n >= 3) {
      naikTerbatas(p, cfg, dasar.subtes, 3 * Math.min(1.5, s / SKALA_DASAR));
      pesan.push(
        `Kombo! Bab ${dasar.subtes} tuntas hari ini, pemahamanmu melonjak.`,
      );
      h.kombo[dasar.subtes] = 0;
    } else h.kombo[dasar.subtes] = n;
  }
  if (dasar.id === "olahraga") h.xpOlahraga += 1;
  if (o.utangTidur && dasar.id === aksi.id) h.utangTidur += o.utangTidur;
  if (gelap) pesan.push("Mati lampu: belajar dengan senter kurang efektif.");
  h.hitungHari[k] = keBerapa + 1;
  rapikan(p);
  return {
    aksi: { ...dasar, opsi: dasar.id === aksi.id ? o.id : undefined },
    energi: -e,
    pesan,
  };
}

// Pratinjau tanpa mengubah pemain (untuk kotak aksi).
export interface PratinjauOpsi {
  efek: { kunci: string; nilai: number }[];
  energi: number;
  pingsan: boolean; // energi akan minus: pingsan
  habis: boolean; // energi akan habis (≤ 0): hari langsung berganti
}
export function pratinjauOpsi(
  p: Pemain,
  cfg: Config,
  minggu: number,
  o: DefOpsi,
  subtes: Subtes | undefined,
  seed?: number,
): PratinjauOpsi {
  const salin = structuredClone(p);
  const r = terapkanOpsi(salin, cfg, minggu, o, subtes, seed);
  const a = p.stats;
  const b = salin.stats;
  const efek: { kunci: string; nilai: number }[] = [];
  for (const k of SUBTES)
    efek.push({ kunci: k, nilai: b.subtes[k] - a.subtes[k] });
  for (const k of [...STAT_ANGKA, "uang"] as const)
    efek.push({ kunci: k, nilai: b[k] - a[k] });
  for (const k of Object.keys(p.relasi) as (keyof typeof p.relasi)[])
    efek.push({ kunci: k, nilai: salin.relasi[k] - p.relasi[k] });
  const bobot = (e: { kunci: string; nilai: number }) =>
    e.kunci === "uang"
      ? Math.abs(e.nilai) / 5_000
      : e.kunci === "mapel" ||
          e.kunci === "prestasi" ||
          e.kunci === "portofolio"
        ? Math.abs(e.nilai) * 4
        : Math.abs(e.nilai);
  return {
    efek: efek
      .filter((e) => bobot(e) >= 0.3)
      .sort((x, y) => bobot(y) - bobot(x)),
    energi: r.energi,
    pingsan: p.harian!.energi + r.energi < 0,
    habis: p.harian!.energi + r.energi <= 0,
  };
}

// ---------------------------------------------------------------- siklus minggu / hari / giliran

const salinStats = (s: Stats): Stats => ({ ...s, subtes: { ...s.subtes } });

export function buatStatusHarian(p: Pemain, mode: ModeMain): StatusHarian {
  return {
    mode,
    hari: 0,
    giliran: 0,
    tempat: "rumah",
    pilihTempat: false,
    energi: ENERGI_MAKS,
    tiket: 3,
    acakKe: 0,
    kombo: {},
    hitungHari: {},
    aksiMinggu: [],
    uangAwalMinggu: p.stats.uang,
    awalMingguStats: salinStats(p.stats),
    biayaMinggu: 0,
    kerjaMinggu: 0,
    selesaiMinggu: false,
    streakTarget: 0,
    tas: [],
    koperasi: [],
    sifat: [],
    xpOlahraga: 0,
    totalPingsan: 0,
    pingsanHariIni: false,
    hitungOpsi: {},
    akademikTotal: 0,
    awalHari: { stats: salinStats(p.stats), energi: ENERGI_MAKS },
    catatanHari: [],
    materiMinggu: [],
    utangTidur: 0,
  };
}

export function mulaiHari(
  p: Pemain,
  cfg: Config,
  seed: number,
  minggu: number,
) {
  const h = p.harian!;
  h.giliran = 0;
  h.acakKe = 0;
  h.kombo = {};
  h.hitungHari = {};
  h.pingsanHariIni = false;
  h.tempat = tempatAwal(p, cfg, minggu, h.hari);
  h.pilihTempat = false;
  h.awalHari = { stats: salinStats(p.stats), energi: h.energi };
  h.catatanHari = [];
  h.belajarHari = 0;
  void seed;
}

export function mulaiMinggu(
  p: Pemain,
  cfg: Config,
  seed: number,
  minggu: number,
) {
  const h = p.harian!;
  h.hari = 0;
  h.aksiMinggu = [];
  h.materiMinggu = [];
  h.uangAwalMinggu = p.stats.uang;
  h.awalMingguStats = salinStats(p.stats);
  h.biayaMinggu = 0;
  h.kerjaMinggu = 0;
  h.selesaiMinggu = false;
  h.misi = undefined;
  if (minggu > 1) h.tiket = Math.min(MAKS_TIKET, h.tiket + 1);
  h.target = buatTarget(p, cfg, seed, minggu);
  h.koperasi = minggu < cfg.mingguUTBK ? stokMinggu(seed, minggu) : [];
  mulaiHari(p, cfg, seed, minggu);
}

// Akhir hari: tidur malam memulihkan energi, misi kedaluwarsa, lanjut ke hari berikut.
export function hitungBintang(p: Pemain): BintangHari {
  const h = p.harian!;
  const stresNaik = p.stats.stres - h.awalHari.stats.stres;
  const kriteria = [
    { teks: "Tidak pingsan", ok: !h.pingsanHariIni },
    { teks: "Belajar minimal 3 kali", ok: (h.belajarHari ?? 0) >= 3 },
    { teks: "Stres tidak naik lebih dari 3", ok: stresNaik <= 3 },
  ];
  return { n: kriteria.filter((k) => k.ok).length, kriteria };
}

function akhirHari(p: Pemain, cfg: Config, seed: number, minggu: number) {
  const h = p.harian!;
  if (h.misi) {
    h.catatanHari.push("Misi dadakan kedaluwarsa.");
    h.misi = undefined;
  }
  const sebelumTidur = Math.max(0, h.energi);
  const pulih = pulihMalam(p);
  h.utangTidur = 0;
  h.energi = h.pingsanHariIni
    ? Math.max(35, Math.min(ENERGI_MAKS, sebelumTidur + pulih - 20))
    : Math.min(ENERGI_MAKS, sebelumTidur + pulih);
  const bintang = hitungBintang(p);
  h.bintang = [...(h.bintang ?? []), bintang.n];
  if (bintang.n === 3) {
    p.stats.motivasi = clamp(p.stats.motivasi + 1);
    h.catatanHari.push("Hari sempurna: ⭐⭐⭐! Motivasi +1.");
  }
  const ringkas: RingkasanHari = {
    label: labelHari(p, cfg, minggu, h.hari),
    catatan: h.catatanHari,
    awal: h.awalHari,
    akhirStats: salinStats(p.stats),
    energiSebelumTidur: sebelumTidur,
    energi: h.energi,
    pingsan: h.pingsanHariIni,
    bintang,
  };
  h.hari++;
  if (h.hari >= hariDalamMinggu(h.mode, minggu, cfg)) {
    h.selesaiMinggu = true;
    h.giliran = GILIRAN_PER_HARI;
    h.catatanSebelum = ringkas;
    return;
  }
  mulaiHari(p, cfg, seed, minggu);
  h.catatanSebelum = ringkas;
}

export function pilihTempatHarian(
  p: Pemain,
  cfg: Config,
  minggu: number,
  t: TempatId,
  seed?: number,
) {
  const h = p.harian!;
  if (!h.pilihTempat) throw new Error("Belum waktunya memilih tempat");
  const boleh = tempatPilihan(
    p,
    cfg,
    minggu,
    h.hari,
    faseDari(h.giliran),
    seed,
  );
  if (!boleh.includes(t)) throw new Error(`Tempat ${t} tidak tersedia`);
  const ongkos = t === h.tempat ? 0 : TEMPAT[t].ongkos;
  if (p.stats.uang < ongkos) throw new Error("Uang tidak cukup untuk ongkos");
  p.stats.uang -= ongkos;
  h.biayaMinggu += ongkos;
  h.tempat = t;
  h.pilihTempat = false;
  h.acakKe = 0;
}

export function acakUlangHarian(p: Pemain) {
  const h = p.harian!;
  if (h.tiket <= 0) throw new Error("Tiket acak habis");
  if (h.pilihTempat || h.selesaiMinggu)
    throw new Error("Tidak ada opsi untuk diacak");
  h.tiket--;
  h.acakKe++;
}

// Alasan opsi tidak bisa dipilih (null = bisa).
export function alasanOpsi(
  p: Pemain,
  cfg: Config,
  minggu: number,
  o: DefOpsi,
): string | null {
  if (o.aksi === "bimbel" && cfg.bimbelTerkunci)
    return "Tidak ada bimbel di mode ini";
  if (o.aksi === "kelompok" && p.stats.relTeman < 40)
    return "Relasi teman minimal 40";
  if (OPSI_MAKAN.has(o.id) && sedangPuasa(p))
    return "Sedang berpuasa (bisa setelah berbuka)";
  void minggu;
  // uang habis = yang berbayar tidak bisa dipilih
  const butuh = hargaOpsi(p, cfg, o);
  if (butuh > p.stats.uang)
    return `Uang kurang: butuh Rp${butuh.toLocaleString("id-ID")}`;
  return null;
}

export interface HasilGiliran {
  aksi: Aksi;
  pesan: string[];
  pingsan: boolean;
  hariSelesai: boolean;
  mingguSelesai: boolean;
}

// Satu giliran: jalankan opsi, catat kemajuan target/misi/sifat, lalu majukan waktu.
export function jalankanGiliranHarian(
  p: Pemain,
  cfg: Config,
  seed: number,
  minggu: number,
  opsiId: string,
  dipilih?: Subtes,
): HasilGiliran {
  const h = p.harian!;
  if (h.selesaiMinggu) throw new Error("Minggu ini sudah selesai");
  if (h.pilihTempat) throw new Error("Pilih tempat dulu");
  const daftar = opsiGiliran(p, cfg, seed, minggu);
  const o = daftar.find((x) => x.id === opsiId);
  if (!o) throw new Error(`Opsi ${opsiId} tidak tersedia di giliran ini`);
  const alasan = alasanOpsi(p, cfg, minggu, o);
  if (alasan) throw new Error(alasan);
  const sub = subtesGiliran(o, p, seed, minggu, dipilih);
  const sebelum = salinStats(p.stats);
  const r = terapkanOpsi(p, cfg, minggu, o, sub, seed);
  const a = r.aksi;
  h.aksiMinggu.push(a);
  h.hitungOpsi[o.id] = (h.hitungOpsi[o.id] ?? 0) + 1;
  if (isAkademik(a.id)) {
    h.akademikTotal++;
    h.belajarHari = (h.belajarHari ?? 0) + 1;
  }
  // Momen Aha!: sesekali pemahaman "klik" dan kenaikan materi itu berlipat (tidak tampil di pratinjau)
  if (
    (a.id === "belajar" || a.id === "bimbel" || a.id === "kelompok") &&
    a.subtes &&
    new Rng(hash(`aha|${seed}|${minggu}|${h.hari}|${h.giliran}`)).chance(
      PELUANG_AHA,
    )
  ) {
    const naikNya = p.stats.subtes[a.subtes] - sebelum.subtes[a.subtes];
    if (naikNya > 0) {
      p.stats.subtes[a.subtes] += naikNya;
      h.ahaTotal = (h.ahaTotal ?? 0) + 1;
      r.pesan.push(
        `Momen Aha! ${SUBTES_NAMA[a.subtes]} tiba-tiba terasa jelas. Kenaikannya dua kali lipat.`,
      );
    }
  }
  if (
    (a.id === "belajar" || a.id === "bimbel" || a.id === "kelompok") &&
    a.subtes &&
    !h.materiMinggu.includes(a.subtes)
  )
    h.materiMinggu.push(a.subtes);
  for (const m of r.pesan) h.catatanHari.push(m);
  // target mingguan
  const t = h.target;
  if (t && !t.selesai) {
    if (t.jenis === "subtes" && t.subtes)
      t.progres += Math.max(
        0,
        p.stats.subtes[t.subtes] - sebelum.subtes[t.subtes],
      );
    if (t.jenis === "harian")
      t.progres += Math.max(0, p.stats.mapel - sebelum.mapel);
    if (t.jenis === "olahraga" && a.id === "olahraga") t.progres += 1;
    if (t.jenis === "teman")
      t.progres += Math.max(0, p.stats.relTeman - sebelum.relTeman);
    if (t.jenis === "variasi") t.progres = h.materiMinggu.length;
    if (t.jenis !== "stres" && t.progres >= t.butuh - 1e-9) {
      t.selesai = true;
      h.catatanHari.push(
        `Target minggu ini tercapai: ${teksTarget(t)}! Hadiahnya diberikan di akhir minggu.`,
      );
    }
  }
  majukanMisi(p, cfg, a, o);
  // soal kilat: sesekali setelah aksi belajar, uji pemahaman beneran (boleh dilewati)
  if (
    h.energi > 0 &&
    (a.id === "belajar" ||
      a.id === "bimbel" ||
      a.id === "kelompok" ||
      a.id === "tugas") &&
    minggu < cfg.mingguUTBK
  ) {
    const kunciK = `${seed}|${minggu}|${h.hari}|${h.giliran}`;
    if (new Rng(hash(`kilat?|${kunciK}`)).chance(PELUANG_KILAT)) {
      const k =
        a.subtes ?? jamPelajaran(p, seed, minggu, h.hari, h.giliran).subtes;
      h.soalKilat = buatSoalKilat(p, k, kunciK);
    }
  }
  if (o.id === "klinik.konseling") hapusSifat(p, "insomnia");
  cekSifatGiliran(p);
  // majukan waktu
  let pingsan = false;
  h.giliran++;
  h.acakKe = 0;
  if (h.energi <= 0 && h.giliran < GILIRAN_PER_HARI) {
    // energi habis: hari langsung berganti. Lewat batas (minus) = pingsan dengan hukuman.
    const lewat = h.energi < 0;
    h.energi = 0;
    if (!lewat) {
      h.catatanHari.push(
        "Energimu habis. Kamu langsung tidur dan sisa hari ini terlewat.",
      );
      h.giliran = GILIRAN_PER_HARI;
    }
    if (lewat) {
      pingsan = true;
      h.energi = 0;
      h.pingsanHariIni = true;
      h.totalPingsan++;
      tambahStres(p, 5);
      p.stats.kesehatan -= 4;
      h.catatanHari.push(
        "Energimu habis dan kamu pingsan. Sisa hari ini hilang untuk pemulihan.",
      );
      p.log.push("Pingsan karena kelelahan");
      if (h.totalPingsan >= 2) beriSifat(p, "insomnia");
      rapikan(p);
      h.giliran = GILIRAN_PER_HARI;
    }
  }
  let hariSelesai = false;
  if (h.giliran >= GILIRAN_PER_HARI) {
    hariSelesai = true;
    akhirHari(p, cfg, seed, minggu);
  } else {
    if (h.giliran === 4 || h.giliran === 6) {
      const pilihan = tempatPilihan(
        p,
        cfg,
        minggu,
        h.hari,
        faseDari(h.giliran),
        seed,
      );
      h.pilihTempat = pilihan.length > 1;
      if (!h.pilihTempat) h.tempat = pilihan[0] ?? "rumah";
    }
    mungkinMisi(p, seed, minggu);
  }
  return {
    aksi: a,
    pesan: r.pesan,
    pingsan,
    hariSelesai,
    mingguSelesai: h.selesaiMinggu,
  };
}

function cekSifatGiliran(p: Pemain) {
  const h = p.harian!;
  if (h.xpOlahraga >= 24) beriSifat(p, "atletis");
  if (h.akademikTotal >= 60) beriSifat(p, "kutuBuku");
  if (p.stats.relTeman >= 85) beriSifat(p, "supel");
  if (
    (h.hitungOpsi["rumah.hp"] ?? 0) >= 10 &&
    !h.sifat.includes("kecanduanHp") &&
    !h.flagHpSembuh
  )
    beriSifat(p, "kecanduanHp");
}

// Akhir minggu (sebelum efek pasif mingguan): hadiah target, sifat dari keadaan minggu ini.
export function akhirMingguHarian(p: Pemain, cfg: Config): string[] {
  const h = p.harian!;
  const out: string[] = [];
  const t = h.target;
  if (t) {
    if (t.jenis === "stres") t.selesai = p.stats.stres <= t.butuh;
    if (t.selesai) {
      h.streakTarget++;
      const f =
        (1 + 0.25 * Math.min(4, h.streakTarget - 1)) *
        (h.sifat.includes("terencana") ? 1.5 : 1) *
        (h.mode === "sebulan" ? 1.5 : 1);
      for (const k of SUBTES) naikTerbatas(p, cfg, k, 0.8 * f);
      p.stats.motivasi = clamp(p.stats.motivasi + 2 * f);
      if (h.streakTarget % 2 === 0) h.tiket = Math.min(MAKS_TIKET, h.tiket + 1);
      out.push(
        `Target minggu ini tercapai (beruntun ${h.streakTarget}×): semua materi naik, motivasi +${Math.round(2 * f)}${h.streakTarget % 2 === 0 ? ", tiket acak +1" : ""}.`,
      );
      if (h.streakTarget >= 3) beriSifat(p, "terencana");
      if (h.streakTarget >= 2 && h.sifat.includes("kecanduanHp")) {
        hapusSifat(p, "kecanduanHp");
        h.flagHpSembuh = true;
      }
    } else {
      if (h.streakTarget > 0)
        out.push(
          `Target minggu ini gagal (${teksTarget(t)}). Rentetan target terputus.`,
        );
      h.streakTarget = 0;
    }
  }
  if (h.sifat.includes("kecanduanHp"))
    p.stats.motivasi = clamp(p.stats.motivasi - 1);
  if (p.stats.stres >= 90) beriSifat(p, "rambutRontok");
  else if (p.stats.stres < 30) hapusSifat(p, "rambutRontok");
  if (p.stats.uang >= 1_000_000) beriSifat(p, "hemat");
  for (const m of out) p.log.push(m);
  rapikan(p);
  return out;
}

// Dipanggil setelah minggu paksa (burnout/sakit) selesai.
export function setelahBurnout(p: Pemain) {
  if (p.harian && p.burnoutKe > 0 && p.burnoutSisa === 0)
    beriSifat(p, "tahanBanting");
}

// ---------------------------------------------------------------- soal kilat

export const PELUANG_KILAT = 0.14;
export const PELUANG_AHA = Number(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.AHA ?? 0.06,
);
const TOKOH_PASTI =
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.NOTOKOH === undefined;
export const BONUS_KILAT = 2;

// Jawab soal kilat: idx = pilihan, null = lewati. Mengembalikan benar/salah (null bila dilewati).
export function jawabSoalKilat(
  p: Pemain,
  cfg: Config,
  minggu: number,
  idx: number | null,
): boolean | null {
  const h = p.harian!;
  const q = h.soalKilat;
  if (!q) throw new Error("Tidak ada soal kilat");
  h.soalKilat = undefined;
  if (idx === null) return null;
  p.flags[`soal_${q.id}`] = true;
  h.kilatTotal = (h.kilatTotal ?? 0) + 1;
  const benar = idx === q.kunci;
  const ks = (h.kilatSubtes ??= {});
  const [b0, t0] = ks[q.subtes] ?? [0, 0];
  ks[q.subtes] = [b0 + (benar ? 1 : 0), t0 + 1];
  // setara ±1,5 giliran belajar materi itu (mengikuti skala mode & amnesia)
  const skala =
    (skalaGiliran(p, cfg, minggu, false) *
      faktorAmnesia(p, cfg, minggu, q.subtes)) /
    SKALA_DASAR;
  if (benar) {
    h.kilatBenar = (h.kilatBenar ?? 0) + 1;
    naikTerbatas(p, cfg, q.subtes, BONUS_KILAT * skala);
    p.stats.motivasi = clamp(p.stats.motivasi + 1);
    h.catatanHari.push(`Soal kilat ${q.subtes} benar! Pemahamanmu naik.`);
  } else {
    naikTerbatas(p, cfg, q.subtes, 0.5 * skala);
    h.catatanHari.push(
      `Soal kilat ${q.subtes} salah, tapi pembahasannya tetap menambah pemahaman.`,
    );
  }
  return benar;
}

// ---------------------------------------------------------------- koperasi

export function beliKoperasi(p: Pemain, idx: number): string {
  const h = p.harian!;
  const st = h.koperasi[idx];
  if (!st) throw new Error("Barang tidak ada");
  const harga = hargaStok(st, p);
  if (p.stats.uang < harga) throw new Error("Uang tidak cukup");
  const b = BARANG[st.id];
  if (b.alat) {
    const sama = h.tas.find((a) => a.id === st.id && a.subtes === st.subtes);
    if (!sama && h.tas.length >= MAKS_TAS)
      throw new Error("Tas penuh: lepas satu alat dulu");
    p.stats.uang -= harga;
    h.biayaMinggu += harga;
    h.koperasi.splice(idx, 1);
    if (sama) {
      const naik: TierAlatRun =
        sama.tier === st.tier
          ? (Math.min(4, sama.tier + 1) as TierAlatRun)
          : (Math.max(sama.tier, st.tier ?? 1) as TierAlatRun);
      sama.tier = naik;
      return `${namaStok(sama)}: digabung, sekarang tier ${NAMA_TIER_RUN[naik]}.`;
    }
    h.tas.push({ id: st.id, subtes: st.subtes, tier: st.tier ?? 1 });
    return `${namaStok(st)} dipasang di tas.`;
  }
  p.stats.uang -= harga;
  h.biayaMinggu += harga;
  h.koperasi.splice(idx, 1);
  if (st.id === "roti") h.energi = Math.min(ENERGI_MAKS, h.energi + 25);
  if (st.id === "kopi") {
    h.energi = Math.min(ENERGI_MAKS, h.energi + 18);
    tambahStres(p, 2);
  }
  if (st.id === "vitamin") p.stats.kesehatan += 8;
  if (st.id === "cokelat") p.stats.stres -= 6;
  rapikan(p);
  return `${b.nama} dipakai: ${b.ket}.`;
}

export function lepasAlat(p: Pemain, idx: number) {
  const h = p.harian!;
  if (!h.tas[idx]) throw new Error("Alat tidak ada");
  h.tas.splice(idx, 1);
}
