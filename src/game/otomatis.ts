// "Jalani hari ini otomatis": memilih aksi & tempat sesuai gaya pilihan pemain,
// lalu berhenti sendiri saat ada hal yang butuh keputusan pemain.
import {
  alasanOpsi,
  lokasiTokoh,
  pratinjauOpsi,
  SUBTES,
  subtesGiliran,
  TEMPAT,
  faseDari,
  type DefOpsi,
  type Subtes,
  type TempatId,
} from "../engine";
import type { Sesi } from "./sesi";

export type GayaOto = "belajar" | "seimbang" | "santai";
export const GAYA_OTO: Record<GayaOto, { nama: string; ket: string }> = {
  belajar: {
    nama: "Fokus belajar",
    ket: "Utamakan materi terlemah, tetap jaga energi agar tidak pingsan.",
  },
  seimbang: {
    nama: "Seimbang",
    ket: "Belajar, bergaul, dan istirahat bergantian. Stres dijaga.",
  },
  santai: {
    nama: "Santai & pulih",
    ket: "Turunkan stres, pulihkan energi, tetap belajar sedikit.",
  },
};

function terlemah(sesi: Sesi): Subtes {
  const st = sesi.pemain.stats.subtes;
  return [...SUBTES].sort((a, b) => st[a] - st[b])[0];
}

export function pilihOpsiOto(
  sesi: Sesi,
  gaya: GayaOto,
): { o: DefOpsi; sub?: Subtes } | null {
  const p = sesi.pemain;
  const h = sesi.harian;
  const cfg = sesi.cfg;
  const w = sesi.minggu;
  const lemah = terlemah(sesi);
  const ops = sesi.opsiGiliran().filter((o) => !alasanOpsi(p, cfg, w, o));
  if (!ops.length) return null;
  const bobot = {
    belajar: { sub: 3, stres: 0.4, teman: 0.1, sehat: 0.2, energi: 0.15 },
    seimbang: { sub: 1.6, stres: 1, teman: 0.4, sehat: 0.4, energi: 0.25 },
    santai: { sub: 0.6, stres: 2, teman: 0.4, sehat: 0.6, energi: 0.5 },
  }[gaya];
  let terbaik: { o: DefOpsi; sub?: Subtes; skor: number } | null = null;
  for (const o of ops) {
    const sub =
      o.subtes === "pilih" ? lemah : subtesGiliran(o, p, sesi.seed, w);
    const pr = pratinjauOpsi(p, cfg, w, o, sub, sesi.seed);
    if (pr.pingsan) continue; // jangan pernah sampai pingsan
    const ef = (k: string) => pr.efek.find((e) => e.kunci === k)?.nilai ?? 0;
    let skor = 0;
    for (const k of SUBTES) skor += ef(k) * bobot.sub * (k === lemah ? 1.6 : 1);
    skor += ef("mapel") * (w <= cfg.mingguRapor ? 1.2 : 0.3);
    skor -= ef("stres") * bobot.stres;
    skor += ef("relTeman") * bobot.teman;
    skor += ef("kesehatan") * bobot.sehat;
    skor +=
      ef("uang") < 0
        ? ef("uang") / (p.stats.uang < 100_000 ? 4_000 : 20_000)
        : 0;
    // energi: makin rendah energi, makin berharga pemulihan
    const butuhEnergi = h.energi < 30 ? 2.5 : h.energi < 50 ? 1 : 0.3;
    skor += pr.energi * bobot.energi * butuhEnergi;
    if (pr.habis && h.giliran < 7) skor -= 6; // habis energi = sisa hari hilang
    if (p.stats.stres > 75) skor -= ef("stres") * 1.5;
    if (!terbaik || skor > terbaik.skor)
      terbaik = { o, sub: o.subtes === "pilih" ? lemah : undefined, skor };
  }
  if (!terbaik) {
    // semua opsi membuat pingsan: pilih yang paling memulihkan
    const o = [...ops].sort(
      (a, b) =>
        pratinjauOpsi(p, cfg, w, b, undefined, sesi.seed).energi -
        pratinjauOpsi(p, cfg, w, a, undefined, sesi.seed).energi,
    )[0];
    return { o, sub: o.subtes === "pilih" ? lemah : undefined };
  }
  return { o: terbaik.o, sub: terbaik.sub };
}

export function pilihTempatOto(sesi: Sesi, gaya: GayaOto): TempatId {
  const p = sesi.pemain;
  const h = sesi.harian;
  const fase = faseDari(h.giliran);
  const boleh = sesi
    .tempatPilihan()
    .filter((t) => t === h.tempat || TEMPAT[t].ongkos <= p.stats.uang);
  const ada = (t: TempatId) => boleh.includes(t);
  const uang = p.stats.uang;
  const lok = lokasiTokoh(p, sesi.cfg, sesi.seed, sesi.minggu, h.hari, fase);
  const capek = h.energi < 35 || p.stats.stres > 70;
  if (ada("klinik") && p.stats.kesehatan < 35) return "klinik";
  if (ada("kampung")) return "kampung";
  if (fase === "malam") {
    if (gaya === "belajar" && !capek && uang > 250_000 && ada("bimbel"))
      return "bimbel";
    if (
      gaya === "seimbang" &&
      lok.nadia?.tempat &&
      ada(lok.nadia.tempat) &&
      !capek
    )
      return lok.nadia.tempat;
    return ada("rumah") ? "rumah" : boleh[0];
  }
  if (capek || gaya === "santai") {
    if (ada("taman") && uang > 30_000) return "taman";
    return ada("rumah") ? "rumah" : boleh[0];
  }
  if (gaya === "seimbang") {
    const t = lok.nadia?.tempat ?? lok.bima?.tempat;
    if (t && ada(t)) return t;
    if (ada("lapangan") && p.stats.kesehatan < 60) return "lapangan";
  }
  if (ada("perpus")) return "perpus";
  return ada("rumah") ? "rumah" : boleh[0];
}
