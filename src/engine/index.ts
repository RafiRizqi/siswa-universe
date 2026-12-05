import { botKebijakan, profilAcak } from "./simulasi/bots";
import type { Katalog } from "./data/catalog";
import type { Config } from "./config";
import { buatPemain } from "./simulasi/player";
import { Rng } from "./rng";
import {
  Angkatan,
  buatAgen,
  EKONOMI_ACAK,
  type Agen,
  type StatAngkatan,
} from "./simulasi/season";
import type { Bonus, Rumpun } from "./types";

export * from "./types";
export * from "./config";
export * from "./data/catalog";
export * from "./simulasi/player";
export * from "./simulasi/dinamika";
export * from "./simulasi/modifier";
export * from "./data/tempat";
export * from "./simulasi/harian";
export * from "./simulasi/selection";
export * from "./simulasi/season";
export * from "./simulasi/bots";
export { Rng } from "./rng";

const NAMA_DEPAN = [
  "Raka",
  "Dinda",
  "Bima",
  "Salsa",
  "Fajar",
  "Nadia",
  "Rizky",
  "Aulia",
  "Dimas",
  "Putri",
  "Galih",
  "Citra",
  "Yoga",
  "Intan",
  "Arya",
  "Keisha",
];
const NAMA_BELAKANG = [
  "Pratama",
  "Aulia",
  "Saputra",
  "Lestari",
  "Nugroho",
  "Ramadhani",
  "Wijaya",
  "Putri",
  "Hidayat",
  "Maharani",
  "Kusuma",
  "Siregar",
];

export function minatAcak(rng: Rng): Rumpun {
  const r = rng.next();
  return r < 0.5 ? "saintek" : r < 0.95 ? "soshum" : "seni";
}

export function buatAgenBot(
  kat: Katalog,
  cfg: Config,
  rng: Rng,
  i: number,
  bonus?: Bonus,
): Agen {
  void kat;
  const r = rng.fork(i);
  const ekonomi = EKONOMI_ACAK(r);
  const minat = minatAcak(r);
  const nama = `${r.pick(NAMA_DEPAN)} ${r.pick(NAMA_BELAKANG)}`;
  const pemain = buatPemain(r, cfg, { nama, ekonomi, minat, bonus });
  const profil = profilAcak(r, cfg);
  return buatAgen(pemain, botKebijakan(profil, cfg, r.fork(7)), r.fork(13), {
    belajar: profil.belajar,
    waktu: profil.waktu,
    pilih: profil.pilih,
    ekonomi: String(ekonomi),
    minat,
  });
}

export function buatAngkatanBot(
  kat: Katalog,
  cfg: Config,
  jumlah: number,
  seed: number,
  lalu?: StatAngkatan,
  tambahan: Agen[] = [],
): Angkatan {
  const rng = new Rng(seed);
  const agen = [...tambahan];
  for (let i = 0; i < jumlah - tambahan.length; i++)
    agen.push(buatAgenBot(kat, cfg, rng, i));
  return new Angkatan(kat, cfg, agen, lalu);
}
export * from "./data/perlengkapan";
export * from "./data/cerita";
export * from "./kalender";
export * from "./data/soal";
export * from "./data/soalGen";
