import type { Config } from "../config";
import { biayaBimbelP, faktorJenuh } from "./dinamika";
import { dr, rataSubtes, type DefEvent } from "./player";
import { Rng } from "../rng";
import { jawabanBot } from "../data/soal";
import type { InfoPilih, Kebijakan } from "./season";
import {
  SUBTES,
  type Aksi,
  type Pemain,
  type RencanaMinggu,
  type Subtes,
} from "../types";

export type GayaBelajar = "fokus" | "merata" | "optimal";
export type GayaWaktu = "ambis" | "seimbang" | "santai" | "snbp" | "bimbel";
export type GayaPilih = "nekat" | "realistis" | "cariSepi";

export const GAYA_BELAJAR: GayaBelajar[] = ["fokus", "merata", "optimal"];
export const GAYA_WAKTU: GayaWaktu[] = [
  "ambis",
  "seimbang",
  "santai",
  "snbp",
  "bimbel",
];
export const GAYA_PILIH: GayaPilih[] = ["nekat", "realistis", "cariSepi"];

export interface ProfilBot {
  belajar: GayaBelajar;
  waktu: GayaWaktu;
  pilih: GayaPilih;
  impian: string[]; // kode prodi favorit, mis. ['KED','TI']
}

const bobotRumpunPemain = (p: Pemain, cfg: Config) =>
  cfg.bobotRumpun[p.minat === "seni" ? "seni" : p.minat];

export function pilihSubtes(
  p: Pemain,
  gaya: GayaBelajar,
  cfg: Config,
  putaran: number,
): Subtes {
  const w = bobotRumpunPemain(p, cfg);
  if (gaya === "fokus") {
    const top = [...SUBTES].sort((a, b) => w[b] - w[a]).slice(0, 2);
    return top[putaran % 2];
  }
  if (gaya === "merata") return SUBTES[putaran % SUBTES.length];
  // optimal: kenaikan skor berbobot terbesar per aksi, memperhitungkan kejenuhan materi
  let best: Subtes = "PU";
  let nilai = -1;
  for (const k of SUBTES) {
    const v =
      w[k] *
      dr(p.stats.subtes[k], cfg.K[k]) *
      faktorJenuh(p, { id: "belajar", subtes: k });
    if (v > nilai) {
      nilai = v;
      best = k;
    }
  }
  return best;
}

export function botKebijakan(
  profil: ProfilBot,
  cfg: Config,
  rng: Rng,
): Kebijakan {
  let putaran = Math.floor(rng.next() * 7);
  const belajar = (p: Pemain): Aksi => ({
    id: "belajar",
    subtes: pilihSubtes(p, profil.belajar, cfg, putaran++),
  });
  return {
    rencana(p, minggu): RencanaMinggu {
      const s = p.stats;
      const sebelumRapor = minggu <= cfg.mingguRapor;
      const slot: Aksi[] = [];
      const pulih = (): Aksi =>
        s.kesehatan < 50 ? { id: "olahraga" } : { id: "istirahat" };
      if (s.relKeluarga < 40) slot.push({ id: "bantuOrtu" });
      if (p.minat === "seni" && minggu % 2 === 0) slot.push({ id: "berkarya" });
      switch (profil.waktu) {
        case "ambis": {
          // pejuang PTN top: belajar + belajar kelompok materi sama, istirahat sebelum stres menumpuk
          const b = belajar(p);
          slot.push(b);
          slot.push(
            s.relTeman >= 40
              ? { id: "kelompok", subtes: b.subtes }
              : belajar(p),
          );
          slot.push(
            s.stres > 58
              ? pulih()
              : sebelumRapor && minggu % 2 === 0
                ? { id: "tugas" }
                : belajar(p),
          );
          break;
        }
        case "seimbang": {
          slot.push(
            s.stres > 60
              ? pulih()
              : sebelumRapor
                ? { id: "tugas" }
                : belajar(p),
          );
          // belajar + belajar kelompok materi yang sama (sinergi)
          const b = belajar(p);
          slot.push(b);
          if (slot.length < 3)
            slot.push(
              s.relTeman >= 40
                ? { id: "kelompok", subtes: b.subtes }
                : belajar(p),
            );
          break;
        }
        case "santai":
          slot.push(
            s.uang >= cfg.biayaHiburan
              ? { id: "hiburan" }
              : { id: "istirahat" },
          );
          if (sebelumRapor) slot.push({ id: "tugas" });
          while (slot.length < 3) slot.push(belajar(p));
          break;
        case "snbp":
          if (sebelumRapor) {
            slot.push({ id: "tugas" });
            slot.push(
              s.stres > 60
                ? pulih()
                : minggu % 2
                  ? { id: "tugas" }
                  : belajar(p),
            );
          } else slot.push(s.stres > 60 ? pulih() : belajar(p));
          if (
            (s.subtes.PK + s.subtes.PM) / 2 > 170 &&
            minggu % 4 === 0 &&
            sebelumRapor
          )
            slot.push({ id: "olimpiade" });
          while (slot.length < 3) slot.push(belajar(p));
          break;
        case "bimbel": {
          slot.push(
            s.stres > 60
              ? pulih()
              : sebelumRapor
                ? { id: "tugas" }
                : belajar(p),
          );
          const b = belajar(p);
          slot.push(
            s.uang >= biayaBimbelP(p, cfg) || p.beasiswaMinggu > 0
              ? { id: "bimbel", subtes: b.subtes }
              : b,
          );
          // bimbel + belajar materi yang sama (sinergi pendalaman)
          if (slot.length < 3) slot.push({ id: "belajar", subtes: b.subtes });
          break;
        }
      }
      return slot.slice(0, 3) as RencanaMinggu;
    },
    pilihEvent(p, ev: DefEvent) {
      const s = p.stats;
      switch (ev.id) {
        case "nongkrong":
          return s.stres > 50 ? 0 : 1;
        case "olimpiade":
          return s.stres < 70 ? 0 : 1;
        case "begadang":
          return s.kesehatan > 50 ? 0 : 1;
        case "kebutTryout":
          return s.kesehatan > 60 && s.stres < 60 ? 0 : 1;
        case "contekan":
          return rng.chance(0.25) ? 0 : 1;
        case "lombaEsai":
          return (s.subtes.PBM + s.subtes.LBI) / 2 > 180 ? 0 : 1;
        case "jualan":
          return rng.chance(0.5) ? 0 : 1;
        case "konser":
          return s.stres > 60 ? 0 : 1;
        default:
          return 0;
      }
    },
    pilih(p, info) {
      return pilihProdi(p, info, profil, rng);
    },
    jawabTryout(p, soal) {
      return jawabanBot(p, soal, rng);
    },
  };
}

// Strategi memilih prodi berdasarkan perkiraan posisi diri (tryout) dan data angkatan lalu.
export function pilihProdi(
  p: Pemain,
  info: InfoPilih,
  profil: ProfilBot,
  rng: Rng,
): string[] {
  const cocok = info.prodi.filter((pr) => {
    if (info.kursi(pr.id) <= 0) return false;
    if (!info.mampuBayar(pr.id)) return false;
    if (p.minat === "seni") return pr.butuhPortofolio || pr.rumpun === "soshum";
    return pr.rumpun === p.minat && !pr.butuhPortofolio;
  });
  if (!cocok.length) return [];
  const kode = (id: string) => id.split(":")[1];
  const prestise = (id: string) => {
    const k = info.kategori(id);
    return k === "SV" ? 4 : 7 - k; // tier 1 = 6 ... tier 6 = 1
  };
  const suka = (id: string) => (profil.impian.includes(kode(id)) ? 2 : 1);
  const margin = (id: string) =>
    info.persentilDiri(id) - info.perkiraanBatasPersentil(id);
  const sesak = (id: string) => {
    const pm = info.peminatLalu(id);
    return pm === undefined ? 1 : pm / Math.max(1, info.kursi(id));
  };
  const n = info.maks;

  if (profil.pilih === "nekat") {
    return cocok
      .map((pr) => ({
        id: pr.id,
        v: prestise(pr.id) * 10 + suka(pr.id) * 3 + rng.next(),
      }))
      .sort((a, b) => b.v - a.v)
      .slice(0, n)
      .map((x) => x.id);
  }

  const urutNilai = (ids: string[], f: (id: string) => number) =>
    ids
      .map((id) => ({ id, v: f(id) + rng.next() * 0.5 }))
      .sort((a, b) => b.v - a.v)
      .map((x) => x.id);

  const ids = cocok.map((pr) => pr.id);
  const zona = (lo: number, hi: number) =>
    ids.filter((id) => margin(id) >= lo && margin(id) < hi);
  const nilai =
    profil.pilih === "cariSepi"
      ? (id: string) =>
          prestise(id) * 2 + suka(id) - Math.min(4, sesak(id)) * 1.5
      : (id: string) => prestise(id) * 2 + suka(id) * 1.5;

  const hasil: string[] = [];
  const ambil = (daftar: string[], k: number) => {
    for (const id of urutNilai(daftar, nilai)) {
      if (hasil.length >= n || k <= 0) break;
      if (!hasil.includes(id)) {
        hasil.push(id);
        k--;
      }
    }
  };
  const aman = profil.pilih === "cariSepi" ? 0.02 : 0;
  if (n >= 4) {
    ambil(zona(-0.06 + aman, aman), 1); // impian
    ambil(zona(aman, 0.06 + aman), 2); // target
    ambil(zona(0.06 + aman, 0.3), 1); // aman
  } else {
    ambil(zona(aman, 0.08 + aman), Math.ceil(n / 2));
    ambil(zona(0.08 + aman, 0.4), n);
  }
  // isi sisa dengan pilihan paling aman yang masih bergengsi
  if (hasil.length < n) {
    ambil(
      ids.filter((id) => margin(id) >= 0),
      n,
    );
  }
  if (hasil.length < n) {
    ambil([...ids].sort((a, b) => margin(b) - margin(a)).slice(0, n * 2), n);
  }
  // jaring pengaman: pastikan ada satu pilihan yang jelas aman
  const amanTerbaik = [...ids].sort((a, b) => margin(b) - margin(a))[0];
  if (
    amanTerbaik &&
    !hasil.some((id) => margin(id) >= 0.1) &&
    !hasil.includes(amanTerbaik)
  ) {
    if (hasil.length >= n) hasil.pop();
    hasil.push(amanTerbaik);
  }
  // urutkan: prestise tertinggi dulu (prioritas pilihan)
  return hasil.sort(
    (a, b) => info.perkiraanBatasPersentil(b) - info.perkiraanBatasPersentil(a),
  );
}

export function profilAcak(rng: Rng, cfg?: Config): ProfilBot {
  const saintek = ["KED", "TI", "SIP", "BIO"];
  const soshum = ["HUK", "MAN", "PSI", "AKT"];
  const impian = [
    rng.pick(saintek),
    rng.pick(soshum),
    rng.pick(["KED", "TI", "PSI", "MAN", "HUK", "DKV"]),
  ];
  const sisaWaktu = GAYA_WAKTU.filter((g) => g !== "ambis");
  const porsi = cfg?.porsiAmbis ?? 0.2;
  const waktu: GayaWaktu = rng.chance(porsi) ? "ambis" : rng.pick(sisaWaktu);
  if (cfg?.trenProdi && rng.chance(0.5)) impian.unshift(cfg.trenProdi);
  return {
    belajar: rng.pick(GAYA_BELAJAR),
    waktu,
    pilih: rng.pick(GAYA_PILIH),
    impian,
  };
}

export { rataSubtes };
