import type { Config } from "../config";
import { hash, Rng } from "../rng";

export type ModeMain = "cerita" | "sebulan";
export type FaseId = "pagi" | "sore" | "malam";

export interface Cuaca {
  hujan: boolean; // taman & lapangan tidak bisa dipakai sore ini
  matiLampu: boolean; // belajar di rumah malam ini kurang efektif
}

// Jumlah hari main dalam satu minggu.
export function hariDalamMinggu(
  mode: ModeMain,
  minggu: number,
  cfg: Config,
): number {
  if (minggu >= cfg.mingguUTBK) return 1; // hari-H UTBK, lalu masa menunggu pengumuman
  return mode === "sebulan" ? 7 : 2;
}

export function cuacaHari(seed: number, minggu: number, hari: number): Cuaca {
  const r = new Rng(hash(`${seed}|cuaca|${minggu}|${hari}`));
  // musim hujan kira-kira November–Maret (minggu 17–37)
  const musim = minggu >= 17 && minggu <= 37;
  return { hujan: r.chance(musim ? 0.32 : 0.1), matiLampu: r.chance(0.07) };
}
