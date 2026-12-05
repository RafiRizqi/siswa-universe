import { fotoBaru } from "./album";
import type { CatatanTesMain } from "./tesMain";
import {
  bonusItem,
  bonusLencanaKampus,
  bonusLencanaProdi,
  gabungBonus,
  PITY,
  SLOT_ALAT,
  tarikGacha,
  tiketDariHasil,
  type HasilTarik,
  type Item,
  type SlotAlat,
} from "../engine/data/perlengkapan";
import { Rng } from "../engine/rng";
import { SUBTES, type Bonus, type Jalur } from "../engine/types";
import type { Katalog } from "../engine/data/catalog";
import { tentukanEnding, type Ending } from "../engine/data/ending";
import {
  hitungGelar,
  konteksKoleksi,
  kosmetikById,
  MILESTONE,
  tarikKosmetik,
  type Gelar,
  type HasilKosmetik,
  type KategoriKosmetik,
} from "./meta";
import type { BekalGapYear, OpsiKarakter, Sesi, Simpanan } from "./sesi";

const KUNCI = "siswaverse:profil:v1";

export interface RiwayatLolos {
  prodiId: string;
  kampusId: string;
  jalur: Jalur;
  tanggal: string;
}

// Jejak pendaftaran per prodi lintas permainan, untuk Koleksi Kampus.
export interface JejakProdi {
  coba: number; // berapa kali benar-benar diproses seleksi
  lolos: number; // berapa kali lolos seleksi (termasuk kursi PTS yang dilepas karena lolos Mandiri)
  selisihTerbaik: number | null; // skor − batas terdekat saat gagal (negatif = kurang)
}

export interface Pengaturan {
  animasi: boolean;
  suara: boolean;
  ukuranTeks: "normal" | "besar" | "sangatBesar";
  kecepatanTeks: "instan" | "cepat" | "normal" | "lambat";
  kontras: boolean;
  satuTangan: boolean;
  getar: boolean;
}

export interface RingkasanRun {
  tanggal: string;
  nama: string;
  hasil: string; // "UI · Kedokteran (SNBT)" atau "Belum dapat kursi"
  gelar?: string;
  ending?: string;
  utbk?: number;
  tantangan?: string;
  kode: string;
}

export interface Profil {
  versi: 1;
  tiket: number;
  pity: number;
  totalTarik: number;
  inventaris: Item[];
  terpasang: Partial<Record<SlotAlat, string>>; // uid item
  lencana: { kampus?: string; prodi?: string };
  riwayat: RiwayatLolos[];
  jejak: Record<string, JejakProdi>;
  achievement: Record<string, string>; // id -> tanggal terbuka
  statistik: { main: number; selesai: number };
  runDiproses: number[]; // seed run yang hadiahnya sudah diberikan
  pengaturan: Pengaturan;
  simpanan?: Simpanan; // lama: dipindah ke slot[0]
  slot: (Simpanan | null)[]; // dua slot simpanan
  kosmetik: string[];
  pakai: Partial<Record<KategoriKosmetik, string>>;
  pecahan: number; // dari kosmetik duplikat; 3 pecahan = 1 tiket
  milestone: Record<string, string>;
  ending: Record<string, string>;
  gelar: Record<string, string>;
  tantangan: Record<string, string>;
  adeganDibaca: string[];
  tutorialSelesai: boolean;
  rekor: { utbkTerbaik: number; runs: RingkasanRun[] };
  bekalGapYear?: { opsi: OpsiKarakter; bekal: BekalGapYear };
  tesMain?: CatatanTesMain; // catatan durasi & berhenti (tes main), lokal saja
  album: Record<string, string>; // foto Album SMA -> tanggal didapat
}

export const PENGATURAN_AWAL: Pengaturan = {
  animasi: true,
  suara: false,
  ukuranTeks: "normal",
  kecepatanTeks: "cepat",
  kontras: false,
  satuTangan: false,
  getar: true,
};

export function profilBaru(): Profil {
  return {
    versi: 1,
    tiket: 3, // tiket sambutan untuk pemain baru
    pity: 0,
    totalTarik: 0,
    inventaris: [],
    terpasang: {},
    lencana: {},
    riwayat: [],
    jejak: {},
    achievement: {},
    statistik: { main: 0, selesai: 0 },
    runDiproses: [],
    pengaturan: { ...PENGATURAN_AWAL },
    slot: [null, null],
    kosmetik: [],
    pakai: {},
    pecahan: 0,
    milestone: {},
    ending: {},
    gelar: {},
    tantangan: {},
    adeganDibaca: [],
    tutorialSelesai: false,
    rekor: { utbkTerbaik: 0, runs: [] },
    album: {},
  };
}

export function muatProfil(): Profil {
  try {
    const raw = localStorage.getItem(KUNCI);
    if (!raw) return profilBaru();
    const p = JSON.parse(raw) as Profil;
    if (p?.versi !== 1) return profilBaru();
    const hasil: Profil = {
      ...profilBaru(),
      ...p,
      pengaturan: { ...PENGATURAN_AWAL, ...(p.pengaturan ?? {}) },
    };
    // profil lama belum punya jejak: isi dari riwayat kelulusan
    if (!p.jejak)
      for (const r of hasil.riwayat)
        hasil.jejak[r.prodiId] = { coba: 1, lolos: 1, selisihTerbaik: null };
    // simpanan lama (satu slot) pindah ke slot 1
    if (!p.slot) hasil.slot = [p.simpanan ?? null, null];
    hasil.simpanan = undefined;
    return hasil;
  } catch {
    return profilBaru();
  }
}

let timerSimpan: number | null = null;
let profilTertunda: Profil | null = null;
let listenerFlushTerpasang = false;

function tulisProfil(p: Profil) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(p));
  } catch {
    // penyimpanan tidak tersedia (mode privat/pratinjau): permainan tetap jalan tanpa simpan
  }
}

export function flushSimpanProfil() {
  if (timerSimpan !== null) {
    clearTimeout(timerSimpan);
    timerSimpan = null;
  }
  if (profilTertunda) {
    const p = profilTertunda;
    profilTertunda = null;
    tulisProfil(p);
  }
}

export function simpanProfil(p: Profil) {
  profilTertunda = null;
  if (timerSimpan !== null) {
    clearTimeout(timerSimpan);
    timerSimpan = null;
  }
  tulisProfil(p);
}

export function jadwalkanSimpanProfil(p: Profil, tundaMs = 450) {
  profilTertunda = p;
  if (typeof window === "undefined") {
    flushSimpanProfil();
    return;
  }
  if (!listenerFlushTerpasang) {
    listenerFlushTerpasang = true;
    window.addEventListener("pagehide", flushSimpanProfil);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushSimpanProfil();
    });
  }
  if (timerSimpan !== null) window.clearTimeout(timerSimpan);
  timerSimpan = window.setTimeout(flushSimpanProfil, tundaMs);
}

export function hapusSemua(): Profil {
  profilTertunda = null;
  if (timerSimpan !== null) {
    clearTimeout(timerSimpan);
    timerSimpan = null;
  }
  try {
    localStorage.removeItem(KUNCI);
  } catch {
    /* abaikan */
  }
  return profilBaru();
}

export function itemTerpasang(p: Profil): Item[] {
  return SLOT_ALAT.map((s) =>
    p.inventaris.find((i) => i.uid === p.terpasang[s]),
  ).filter((x): x is Item => !!x);
}

export function bonusProfil(p: Profil, kat: Katalog): Bonus {
  const list = itemTerpasang(p).map(bonusItem);
  if (p.lencana.kampus) list.push(bonusLencanaKampus(kat, p.lencana.kampus));
  if (p.lencana.prodi) list.push(bonusLencanaProdi(kat, p.lencana.prodi));
  return gabungBonus(list);
}

export function tarik(
  p: Profil,
  n: number,
): { profil: Profil; hasil: HasilTarik[] } {
  const rng = new Rng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  let pity = p.pity;
  let total = p.totalTarik;
  const hasil: HasilTarik[] = [];
  const jumlah = Math.min(n, p.tiket);
  for (let i = 0; i < jumlah; i++) {
    total++;
    const r = tarikGacha(
      rng,
      pity,
      () => `it-${Date.now().toString(36)}-${total}`,
    );
    pity = r.pity;
    hasil.push(r.hasil);
  }
  const inventaris = [...p.inventaris, ...hasil.map((h) => h.item)];
  // pasang otomatis ke slot kosong
  const terpasang = { ...p.terpasang };
  for (const h of hasil)
    if (!terpasang[h.item.slot]) terpasang[h.item.slot] = h.item.uid;
  return {
    profil: {
      ...p,
      tiket: p.tiket - jumlah,
      pity,
      totalTarik: total,
      inventaris,
      terpasang,
    },
    hasil,
  };
}

export const sisaPity = (p: Profil) => PITY - p.pity;

// ---------------------------------------------------------------- achievement

interface KonteksAch {
  sesi: Sesi;
  profil: Profil; // profil sesudah run dicatat
}

export const ACHIEVEMENT: {
  id: string;
  nama: string;
  ket: string;
  rahasia?: boolean;
  cek: (c: KonteksAch) => boolean;
}[] = [
  {
    id: "lulus",
    nama: "Lulus SMA",
    ket: "Selesaikan kelas 12 untuk pertama kali.",
    cek: () => true,
  },
  {
    id: "anakPTN",
    nama: "Anak PTN",
    ket: "Diterima di perguruan tinggi negeri.",
    cek: ({ sesi }) => jenisAkhir(sesi) === "PTN",
  },
  {
    id: "kampusImpian",
    nama: "Kampus Impian",
    ket: "Diterima di salah satu kampus paling ketat (UI, UGM, ITB).",
    cek: ({ sesi }) => {
      const h = sesi.manusia.akhir;
      if (!h?.diterima || !h.prodiId) return false;
      const k = sesi.kat.kampusById.get(
        sesi.kat.prodiById.get(h.prodiId)!.kampusId,
      )!;
      return k.jenis === "PTN" && k.kategori === 1;
    },
  },
  {
    id: "undangan",
    nama: "Jalur Undangan",
    ket: "Lolos lewat SNBP.",
    cek: ({ sesi }) =>
      sesi.manusia.akhir?.diterima === true &&
      sesi.manusia.akhir.jalur === "SNBP",
  },
  {
    id: "pantangMenyerah",
    nama: "Pantang Menyerah",
    ket: "Gagal di SNBT, lalu tetap dapat kampus lewat Mandiri atau PTS.",
    cek: ({ sesi }) => {
      const h = sesi.manusia.hasil;
      return (
        h.some((x) => x.jalur === "SNBT" && !x.diterima) &&
        !!sesi.manusia.akhir?.diterima &&
        ["Mandiri", "PTS"].includes(sesi.manusia.akhir.jalur)
      );
    },
  },
  {
    id: "kepalaDingin",
    nama: "Kepala Dingin",
    ket: "Selesaikan satu tahun tanpa burnout sekali pun.",
    cek: ({ sesi }) => !sesi.pernahBurnout,
  },
  {
    id: "olimpiade",
    nama: "Juara Olimpiade",
    ket: "Kumpulkan 10 poin prestasi dalam satu run.",
    cek: ({ sesi }) => sesi.pemain.stats.prestasi >= 10,
  },
  {
    id: "skorTinggi",
    nama: "Skor 2.000+",
    ket: "Raih total skor UTBK minimal 2.000.",
    cek: ({ sesi }) =>
      !!sesi.pemain.skorUTBK &&
      SUBTES.reduce((a, k) => a + sesi.pemain.skorUTBK![k], 0) >= 2000,
  },
  {
    id: "tasLengkap",
    nama: "Tas Lengkap",
    ket: "Pasang perlengkapan di keempat slot.",
    cek: ({ profil }) => SLOT_ALAT.every((s) => !!profil.terpasang[s]),
  },
  {
    id: "barangLangka",
    nama: "Barang Langka",
    ket: "Dapatkan perlengkapan Legendaris dari gacha.",
    cek: ({ profil }) => profil.inventaris.some((i) => i.tier === 5),
  },
  {
    id: "veteran",
    nama: "Veteran Angkatan",
    ket: "Selesaikan 5 run.",
    cek: ({ profil }) => profil.statistik.selesai >= 5,
  },
  {
    id: "penantang",
    nama: "Penantang",
    ket: "Selesaikan satu mode tantangan dengan target tercapai.",
    cek: ({ profil }) => Object.keys(profil.tantangan).length >= 1,
  },
  {
    id: "penjelajah",
    nama: "Penjelajah Cerita",
    ket: "Buka 4 ending berbeda.",
    cek: ({ profil }) => Object.keys(profil.ending).length >= 4,
  },
  {
    id: "kolektorGelar",
    nama: "Kolektor Gelar",
    ket: "Kumpulkan 6 gelar berbeda.",
    cek: ({ profil }) => Object.keys(profil.gelar).length >= 6,
  },
  {
    id: "lemari",
    nama: "Lemari Penuh Gaya",
    ket: "Miliki 8 kosmetik.",
    cek: ({ profil }) => profil.kosmetik.length >= 8,
  },
  // ---- tersembunyi
  {
    id: "ujungTanduk",
    nama: "Di Ujung Tanduk",
    ket: "Tembus PTN walau burnout 2 kali atau lebih.",
    rahasia: true,
    cek: ({ sesi }) =>
      (sesi.pemain.burnoutKe ?? 0) >= 2 && jenisAkhir(sesi) === "PTN",
  },
  {
    id: "jujur",
    nama: "Jujur Itu Mahal",
    ket: "Menolak bocoran soal, lalu tetap lolos.",
    rahasia: true,
    cek: ({ sesi }) =>
      !!sesi.pemain.flags.ev_contekan &&
      !sesi.pemain.flags.contekLolos &&
      !sesi.pemain.flags.contekKetahuan &&
      !!sesi.manusia.akhir?.diterima,
  },
  {
    id: "ketahuan",
    nama: "Ketahuan!",
    ket: "Tertangkap memakai bocoran soal.",
    rahasia: true,
    cek: ({ sesi }) => !!sesi.pemain.flags.contekKetahuan,
  },
  {
    id: "healing",
    nama: "Healing Dulu",
    ket: "Nonton konser seminggu sebelum UTBK dan tetap tembus PTN Tier 1–2.",
    rahasia: true,
    cek: ({ sesi }) => {
      const i = infoLolos(sesi);
      return (
        !!sesi.pemain.flags.nontonKonser &&
        i?.jenis === "PTN" &&
        typeof i.tier === "number" &&
        i.tier <= 2
      );
    },
  },
  {
    id: "kipk",
    nama: "Beasiswa Penuh",
    ket: "Lolos dengan KIP Kuliah.",
    rahasia: true,
    cek: ({ sesi }) =>
      !!sesi.pemain.flags.kipk && !!sesi.manusia.akhir?.diterima,
  },
  {
    id: "bangkit",
    nama: "Bangkit Lagi",
    ket: "Lolos lewat gap year.",
    rahasia: true,
    cek: ({ sesi }) => !!sesi.opsi.gapYear && !!sesi.manusia.akhir?.diterima,
  },
  {
    id: "tryoutSempurna",
    nama: "Tryout Sempurna",
    ket: "Menjawab benar semua soal di setiap Tryout Akbar.",
    rahasia: true,
    cek: ({ sesi }) =>
      sesi.pemain.tryout.length >= 5 &&
      sesi.pemain.tryout.every((t) => t.benar === t.total),
  },
  {
    id: "puncakSepi",
    nama: "Puncak yang Sepi",
    ket: 'Mendapat ending "Sendiri di Puncak".',
    rahasia: true,
    cek: ({ profil }) => !!profil.ending.sendiriPuncak,
  },
];

function jenisAkhir(sesi: Sesi) {
  const h = sesi.manusia.akhir;
  if (!h?.diterima || !h.prodiId) return null;
  return sesi.kat.kampusById.get(sesi.kat.prodiById.get(h.prodiId)!.kampusId)!
    .jenis;
}

export interface HadiahRun {
  tiket: number;
  dariHasil: number;
  achievementBaru: string[];
  lencanaBaru: boolean;
  gelar: Gelar[];
  gelarBaru: string[];
  ending: Ending;
  endingBaru: boolean;
  fotoBaru: string[];
  tantangan?: {
    nama: string;
    target: string;
    berhasil: boolean;
    tiket: number;
  };
}

export function infoLolos(sesi: Sesi) {
  const a = sesi.manusia.akhir;
  if (!a?.diterima || !a.prodiId) return null;
  const k = sesi.kat.kampusById.get(
    sesi.kat.prodiById.get(a.prodiId)!.kampusId,
  )!;
  return {
    jalur: a.jalur,
    tier: k.kategori,
    jenis: k.jenis,
    kampus: k.nama,
    prodi: sesi.kat.prodiById.get(a.prodiId)!.nama,
  };
}

// Catat hasil run ke profil satu kali saja (aman dipanggil berulang).
export function selesaikanRun(
  p: Profil,
  sesi: Sesi,
): { profil: Profil; hadiah: HadiahRun | null } {
  if (p.runDiproses.includes(sesi.seed)) return { profil: p, hadiah: null };
  const h = sesi.manusia.akhir;
  const lolos = h?.diterima && h.prodiId ? h.prodiId : undefined;
  const riwayat = [...p.riwayat];
  let lencanaBaru = false;
  if (lolos) {
    const kampusId = sesi.kat.prodiById.get(lolos)!.kampusId;
    lencanaBaru = !riwayat.some((r) => r.prodiId === lolos);
    riwayat.push({
      prodiId: lolos,
      kampusId,
      jalur: h!.jalur,
      tanggal: new Date().toISOString(),
    });
  }
  const sekarang = new Date().toISOString();
  const info = infoLolos(sesi);
  const ending = tentukanEnding(
    sesi.pemain,
    info ? { jalur: info.jalur, tier: info.tier, jenis: info.jenis } : null,
  );
  const gelar = hitungGelar(sesi);
  const gelarBaru = gelar.map((g) => g.id).filter((id) => !p.gelar[id]);
  const utbk = sesi.pemain.skorUTBK
    ? SUBTES.reduce((a, k) => a + sesi.pemain.skorUTBK![k], 0)
    : 0;
  const t = sesi.tantangan;
  const berhasil = sesi.tantanganBerhasil();
  const tiketTantangan = t && berhasil && !p.tantangan[t.id] ? 3 : 0;
  const dariHasil = tiketDariHasil(sesi.kat, lolos);
  const ringkasan: RingkasanRun = {
    tanggal: sekarang,
    nama: sesi.opsi.nama,
    hasil: info
      ? `${info.kampus} · ${info.prodi} (${info.jalur})`
      : "Belum dapat kursi",
    gelar: gelar[0]?.nama,
    ending: ending.judul,
    utbk: utbk || undefined,
    tantangan: t ? `${t.nama}: ${berhasil ? "berhasil" : "gagal"}` : undefined,
    kode: sesi.kode,
  };
  let profil: Profil = {
    ...p,
    riwayat,
    jejak: catatJejak(p.jejak ?? {}, sesi),
    tiket: p.tiket + dariHasil + tiketTantangan,
    statistik: { ...p.statistik, selesai: p.statistik.selesai + 1 },
    runDiproses: [...p.runDiproses, sesi.seed].slice(-50),
    slot: p.slot.map((sv) => (sv && sv.seed === sesi.seed ? null : sv)),
    gelar: {
      ...p.gelar,
      ...Object.fromEntries(gelarBaru.map((id) => [id, sekarang])),
    },
    ending: { ...p.ending, [ending.id]: p.ending[ending.id] ?? sekarang },
    tantangan:
      t && berhasil
        ? { ...p.tantangan, [t.id]: p.tantangan[t.id] ?? sekarang }
        : p.tantangan,
    rekor: {
      utbkTerbaik: Math.max(p.rekor.utbkTerbaik, utbk),
      runs: [ringkasan, ...p.rekor.runs].slice(0, 30),
    },
    // gap year hanya ditawarkan dari run biasa (bukan dari gap year lagi)
    bekalGapYear: sesi.opsi.gapYear
      ? undefined
      : {
          opsi: { ...sesi.opsi, tantangan: undefined, dariKode: false },
          bekal: {
            subtes: { ...sesi.pemain.stats.subtes },
            prestasi: sesi.pemain.stats.prestasi,
            portofolio: sesi.pemain.stats.portofolio,
          },
        },
  };
  const foto = fotoBaru(sesi, p.album ?? {});
  profil = {
    ...profil,
    album: {
      ...(p.album ?? {}),
      ...Object.fromEntries(foto.map((id) => [id, sekarang])),
    },
  };
  const baru = cekAchievement(profil, sesi);
  profil = {
    ...profil,
    achievement: {
      ...profil.achievement,
      ...Object.fromEntries(baru.map((id) => [id, sekarang])),
    },
    tiket: profil.tiket + baru.length,
  };
  return {
    profil,
    hadiah: {
      tiket: dariHasil + baru.length + tiketTantangan,
      dariHasil,
      achievementBaru: baru,
      lencanaBaru,
      gelar,
      gelarBaru,
      ending,
      endingBaru: !p.ending[ending.id],
      fotoBaru: foto,
      tantangan: t
        ? {
            nama: t.nama,
            target: t.target,
            berhasil: !!berhasil,
            tiket: tiketTantangan,
          }
        : undefined,
    },
  };
}

// ---------------------------------------------------------------- kosmetik & milestone

export function tarikKos(
  p: Profil,
  n: number,
): { profil: Profil; hasil: HasilKosmetik[] } {
  const rng = new Rng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  const jumlah = Math.min(n, p.tiket);
  const dimiliki = [...p.kosmetik];
  let pecahan = p.pecahan;
  const hasil: HasilKosmetik[] = [];
  for (let i = 0; i < jumlah; i++) {
    const h = tarikKosmetik(rng, dimiliki);
    if (h.duplikat) pecahan++;
    else dimiliki.push(h.item.id);
    hasil.push(h);
  }
  const tiketPecahan = Math.floor(pecahan / 3);
  return {
    profil: {
      ...p,
      tiket: p.tiket - jumlah + tiketPecahan,
      pecahan: pecahan % 3,
      kosmetik: dimiliki,
    },
    hasil,
  };
}

export function pakaiKosmetik(
  p: Profil,
  id: string | null,
  kategori: KategoriKosmetik,
): Profil {
  if (
    id &&
    (!p.kosmetik.includes(id) || kosmetikById.get(id)?.kategori !== kategori)
  )
    return p;
  return { ...p, pakai: { ...p.pakai, [kategori]: id ?? undefined } };
}

export function prodiDitembus(p: Profil): Set<string> {
  return new Set(
    Object.keys(p.jejak ?? {})
      .filter((id) => p.jejak[id].lolos > 0)
      .concat(p.riwayat.map((r) => r.prodiId)),
  );
}

export function statusMilestone(p: Profil, kat: Katalog) {
  const c = konteksKoleksi(kat, prodiDitembus(p));
  return MILESTONE.map((m) => ({
    ...m,
    tercapai: m.cek(c),
    diklaim: !!p.milestone[m.id],
  }));
}

export function klaimMilestone(p: Profil, kat: Katalog, id: string): Profil {
  const m = statusMilestone(p, kat).find((x) => x.id === id);
  if (!m || !m.tercapai || m.diklaim) return p;
  return {
    ...p,
    tiket: p.tiket + m.tiket,
    milestone: { ...p.milestone, [id]: new Date().toISOString() },
    kosmetik:
      m.kosmetik && !p.kosmetik.includes(m.kosmetik)
        ? [...p.kosmetik, m.kosmetik]
        : p.kosmetik,
  };
}

export function catatJejak(
  awal: Record<string, JejakProdi>,
  sesi: Sesi,
): Record<string, JejakProdi> {
  const jejak = { ...awal };
  for (const h of sesi.manusia.hasil) {
    (h.rincian ?? []).forEach((r, i) => {
      if (h.pilihanKe && i + 1 > h.pilihanKe) return; // tidak diproses: sudah diterima di pilihan lebih tinggi
      const j = {
        ...(jejak[r.prodiId] ?? { coba: 0, lolos: 0, selisihTerbaik: null }),
      };
      j.coba++;
      if (r.lolos) j.lolos++;
      else if (Number.isFinite(r.nilaiBatas)) {
        const sel = r.skor - r.nilaiBatas;
        j.selisihTerbaik =
          j.selisihTerbaik === null ? sel : Math.max(j.selisihTerbaik, sel);
      }
      jejak[r.prodiId] = j;
    });
  }
  return jejak;
}

export type StatusProdi = "almamater" | "lolos" | "gagal" | "belum";
export function statusProdi(p: Profil, prodiId: string): StatusProdi {
  if (p.riwayat.some((r) => r.prodiId === prodiId)) return "almamater";
  const j = p.jejak?.[prodiId];
  if (j?.lolos) return "lolos";
  if (j?.coba) return "gagal";
  return "belum";
}

export function cekAchievement(p: Profil, sesi: Sesi | null): string[] {
  return ACHIEVEMENT.filter((a) => !p.achievement[a.id])
    .filter((a) => {
      if (
        !sesi &&
        ![
          "tasLengkap",
          "barangLangka",
          "veteran",
          "lemari",
          "kolektorGelar",
          "penjelajah",
          "penantang",
        ].includes(a.id)
      )
        return false;
      try {
        return a.cek({ sesi: sesi as Sesi, profil: p });
      } catch {
        return false;
      }
    })
    .map((a) => a.id);
}

// Achievement yang bisa terbuka di luar run (setelah gacha atau memasang perlengkapan).
export function terapkanAchievementProfil(p: Profil): {
  profil: Profil;
  baru: string[];
} {
  const baru = cekAchievement(p, null);
  if (!baru.length) return { profil: p, baru };
  return {
    profil: {
      ...p,
      tiket: p.tiket + baru.length,
      achievement: {
        ...p.achievement,
        ...Object.fromEntries(baru.map((id) => [id, new Date().toISOString()])),
      },
    },
    baru,
  };
}
