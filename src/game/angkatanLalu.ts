import {
  Angkatan,
  buatAgenBot,
  buatKatalog,
  DEFAULT_CONFIG,
  modifierDariSeed,
  Rng,
  TANTANGAN,
  terapkanModifier,
  type Agen,
  type ModifierId,
  type Rumpun,
  type StatAngkatan,
  type TantanganId,
} from "../engine";

export const UKURAN_ANGKATAN = 400;

export interface HasilAngkatanLalu {
  lalu: StatAngkatan;
  distLalu: Record<Rumpun, number[]>;
}

const cache = new Map<string, HasilAngkatanLalu>();

export function kunciAngkatanLalu(
  seed: number,
  tantanganId?: TantanganId,
): string {
  return `${seed}|${tantanganId ?? ""}`;
}

export function ambilCacheAngkatanLalu(
  seed: number,
  tantanganId?: TantanganId,
): HasilAngkatanLalu | undefined {
  return cache.get(kunciAngkatanLalu(seed, tantanganId));
}

export function simpanCacheAngkatanLalu(
  seed: number,
  tantanganId: TantanganId | undefined,
  hasil: HasilAngkatanLalu,
) {
  const k = kunciAngkatanLalu(seed, tantanganId);
  if (cache.has(k)) cache.delete(k);
  cache.set(k, hasil);
  if (cache.size > 8) {
    const pertama = cache.keys().next().value;
    if (pertama !== undefined) cache.delete(pertama);
  }
}

export function hitungAngkatanLalu(
  seed: number,
  tantanganId?: TantanganId,
): HasilAngkatanLalu {
  const ada = ambilCacheAngkatanLalu(seed, tantanganId);
  if (ada) return ada;
  const kat = buatKatalog();
  const tantangan = tantanganId ? TANTANGAN[tantanganId] : undefined;
  const modifier: ModifierId[] = tantangan
    ? tantangan.modifier
    : [modifierDariSeed(seed)];
  const cfg = terapkanModifier(DEFAULT_CONFIG, modifier);
  tantangan?.aturan?.(cfg);
  const rng = new Rng(seed);
  const agenLalu: Agen[] = [];
  for (let i = 0; i < UKURAN_ANGKATAN; i++)
    agenLalu.push(buatAgenBot(kat, cfg, rng, i));
  const angLalu = new Angkatan(kat, cfg, agenLalu);
  angLalu.jalankanSampaiSelesai();
  const hasil: HasilAngkatanLalu = {
    lalu: angLalu.statistik(),
    distLalu: {
      saintek: angLalu.distribusiUTBK("saintek"),
      soshum: angLalu.distribusiUTBK("soshum"),
      seni: angLalu.distribusiUTBK("seni"),
    },
  };
  simpanCacheAngkatanLalu(seed, tantanganId, hasil);
  return hasil;
}
