import type { Katalog } from "./catalog";
import { bonusKosong } from "../simulasi/player";
import { Rng } from "../rng";
import { SUBTES, type Bonus, type Kategori, type Subtes } from "../types";

// =====================================================================
// Perlengkapan sekolah (4 slot) + almamater (kampus & prodi yang pernah lolos)
// =====================================================================

export type SlotAlat = "buku" | "pena" | "pensil" | "penghapus";
export const SLOT_ALAT: SlotAlat[] = ["buku", "pena", "pensil", "penghapus"];
export const NAMA_SLOT: Record<SlotAlat, string> = {
  buku: "Buku",
  pena: "Pena",
  pensil: "Pensil",
  penghapus: "Penghapus",
};

export type TierAlat = 1 | 2 | 3 | 4 | 5;
export const NAMA_TIER: Record<TierAlat, string> = {
  1: "Biasa",
  2: "Bagus",
  3: "Langka",
  4: "Epik",
  5: "Legendaris",
};

// Peluang gacha per tier (ditampilkan terbuka ke pemain). Total 100.
export const PELUANG_TIER: Record<TierAlat, number> = {
  1: 50,
  2: 30,
  3: 14,
  4: 5,
  5: 1,
};
// Jaminan: setelah sekian tarikan tanpa Epik/Legendaris, tarikan berikutnya pasti Epik ke atas.
export const PITY = 30;

const NAMA_ITEM: Record<SlotAlat, Record<TierAlat, string>> = {
  buku: {
    1: "Buku Tulis Lusuh",
    2: "Buku Tulis Bergaris",
    3: "Buku Latihan Soal",
    4: "Bank Soal Lengkap",
    5: "Catatan Sang Juara",
  },
  pena: {
    1: "Pena Tutup Hilang",
    2: "Pena Gel Hitam",
    3: "Pena Warna-warni",
    4: "Pena Tinta Emas",
    5: "Pena Guru Favorit",
  },
  pensil: {
    1: "Pensil Pendek",
    2: "Pensil 2B",
    3: "Pensil 2B Asli",
    4: "Pensil Mekanik Pro",
    5: "Pensil 2B Keberuntungan",
  },
  penghapus: {
    1: "Penghapus Kotor",
    2: "Penghapus Putih",
    3: "Penghapus Wangi",
    4: "Penghapus Anti-Sobek",
    5: "Penghapus Kenangan Buruk",
  },
};

export interface Item {
  uid: string;
  slot: SlotAlat;
  tier: TierAlat;
  nama: string;
  subtes?: Subtes; // khusus buku
  didapat: string; // ISO date
}

// Besaran bonus per tier (indeks 0 = tier 1).
const T = (t: TierAlat, arr: number[]) => arr[t - 1];

export function bonusItem(item: Item): Bonus {
  const b = bonusKosong();
  const t = item.tier;
  switch (item.slot) {
    case "buku":
      b.belajar[item.subtes ?? "PU"] += T(t, [0.01, 0.02, 0.03, 0.04, 0.05]);
      for (const k of SUBTES) b.belajar[k] += T(t, [0, 0, 0, 0.005, 0.01]);
      break;
    case "pena":
      b.tugas += T(t, [0.02, 0.03, 0.05, 0.07, 0.09]);
      b.prestasi += T(t, [0, 0, 0.02, 0.03, 0.05]);
      break;
    case "pensil":
      b.ujian += T(t, [0.001, 0.002, 0.003, 0.004, 0.005]);
      b.motivasiAwal += T(t, [0, 0, 0, 3, 5]);
      break;
    case "penghapus":
      b.stres += T(t, [0.02, 0.04, 0.06, 0.08, 0.1]);
      b.uangAwal += T(t, [0, 0, 50_000, 100_000, 200_000]);
      break;
  }
  return b;
}

export function deskripsiBonus(b: Bonus): string[] {
  const out: string[] = [];
  const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
  const semua = Math.min(...SUBTES.map((k) => b.belajar[k]));
  if (semua > 0) out.push(`Belajar semua subtes +${pct(semua)}`);
  for (const k of SUBTES)
    if (b.belajar[k] - semua > 1e-9)
      out.push(`Belajar ${k} +${pct(b.belajar[k] - semua)}`);
  if (b.tugas) out.push(`Nilai rapor +${pct(b.tugas)}`);
  if (b.prestasi) out.push(`Poin prestasi +${pct(b.prestasi)}`);
  if (b.ujian) out.push(`Skor TKA & UTBK +${pct(b.ujian)}`);
  if (b.stres) out.push(`Stres naik ${pct(b.stres)} lebih lambat`);
  if (b.motivasiAwal) out.push(`Motivasi awal +${b.motivasiAwal}`);
  if (b.uangAwal)
    out.push(`Uang awal +Rp${b.uangAwal.toLocaleString("id-ID")}`);
  return out;
}

// ---------------------------------------------------------------- almamater

const BONUS_KAMPUS_PTN: Record<string, number> = {
  1: 0.02,
  2: 0.0175,
  3: 0.015,
  4: 0.0125,
  5: 0.01,
  SV: 0.01,
  6: 0.0075,
};
const BONUS_KAMPUS_PTS: Record<string, number> = {
  1: 0.015,
  2: 0.0125,
  3: 0.01,
  4: 0.0075,
  5: 0.005,
  SV: 0.005,
  6: 0.005,
};

export function bonusLencanaKampus(kat: Katalog, kampusId: string): Bonus {
  const b = bonusKosong();
  const k = kat.kampusById.get(kampusId);
  if (!k) return b;
  const v = (k.jenis === "PTN" ? BONUS_KAMPUS_PTN : BONUS_KAMPUS_PTS)[
    String(k.kategori as Kategori)
  ];
  for (const s of SUBTES) b.belajar[s] += v;
  return b;
}

export function bonusLencanaProdi(kat: Katalog, prodiId: string): Bonus {
  const b = bonusKosong();
  const p = kat.prodiById.get(prodiId);
  if (!p) return b;
  if (p.butuhPortofolio) b.motivasiAwal += 3;
  else if (p.rumpun === "saintek") {
    b.belajar.PK += 0.015;
    b.belajar.PM += 0.015;
  } else {
    b.belajar.PPU += 0.015;
    b.belajar.PBM += 0.015;
  }
  return b;
}

// ---------------------------------------------------------------- gabung & batas

// Batas total bonus agar perlengkapan tidak menggantikan strategi (lihat simulasi).
export const BATAS_BONUS = {
  belajar: 0.08,
  tugas: 0.1,
  prestasi: 0.08,
  ujian: 0.005,
  stres: 0.12,
  motivasiAwal: 8,
  uangAwal: 300_000,
};

export function gabungBonus(list: Bonus[]): Bonus {
  const b = bonusKosong();
  for (const x of list) {
    for (const k of SUBTES) b.belajar[k] += x.belajar[k];
    b.tugas += x.tugas;
    b.prestasi += x.prestasi;
    b.ujian += x.ujian;
    b.stres += x.stres;
    b.motivasiAwal += x.motivasiAwal;
    b.uangAwal += x.uangAwal;
  }
  for (const k of SUBTES)
    b.belajar[k] = Math.min(BATAS_BONUS.belajar, b.belajar[k]);
  b.tugas = Math.min(BATAS_BONUS.tugas, b.tugas);
  b.prestasi = Math.min(BATAS_BONUS.prestasi, b.prestasi);
  b.ujian = Math.min(BATAS_BONUS.ujian, b.ujian);
  b.stres = Math.min(BATAS_BONUS.stres, b.stres);
  b.motivasiAwal = Math.min(BATAS_BONUS.motivasiAwal, b.motivasiAwal);
  b.uangAwal = Math.min(BATAS_BONUS.uangAwal, b.uangAwal);
  return b;
}

// ---------------------------------------------------------------- gacha

export interface HasilTarik {
  item: Item;
  pityDipakai: boolean;
}

export function tarikGacha(
  rng: Rng,
  pitySaatIni: number,
  uid: () => string,
): { hasil: HasilTarik; pity: number } {
  let tier: TierAlat;
  const dijamin = pitySaatIni + 1 >= PITY;
  if (dijamin)
    tier = rng.chance(PELUANG_TIER[5] / (PELUANG_TIER[4] + PELUANG_TIER[5]))
      ? 5
      : 4;
  else {
    const r = rng.next() * 100;
    let acc = 0;
    tier = 1;
    for (const t of [1, 2, 3, 4, 5] as TierAlat[]) {
      acc += PELUANG_TIER[t];
      if (r < acc) {
        tier = t;
        break;
      }
    }
  }
  const slot = rng.pick(SLOT_ALAT);
  const subtes = slot === "buku" ? rng.pick(SUBTES) : undefined;
  const item: Item = {
    uid: uid(),
    slot,
    tier,
    nama: NAMA_ITEM[slot][tier] + (subtes ? ` · ${subtes}` : ""),
    subtes,
    didapat: new Date().toISOString(),
  };
  return {
    hasil: { item, pityDipakai: dijamin },
    pity: tier >= 4 ? 0 : pitySaatIni + 1,
  };
}

// Tiket gacha dari hasil akhir satu run.
export function tiketDariHasil(
  kat: Katalog,
  prodiId: string | undefined,
): number {
  if (!prodiId) return 1;
  const k = kat.kampusById.get(kat.prodiById.get(prodiId)!.kampusId)!;
  if (k.jenis === "PTN") return k.kategori === 1 || k.kategori === 2 ? 4 : 3;
  return 2;
}
