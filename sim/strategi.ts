// Mengukur strategi pemain manusia (lewat Sesi, sama dengan UI): apakah strategi monoton
// terlalu mudah tembus PTN, dan apakah strategi bervariasi tetap bisa mencapai Tier 1.
// Pemilihan prodi memakai label peluang yang sama dengan layar pendaftaran.
import { Sesi } from "../src/game/sesi";
import {
  aksiDariOpsi,
  opsiDiTempat,
  subtesOpsi,
  tempatTersedia,
  SUBTES,
  type Aksi,
  type Jalur,
  type Pemain,
  type RencanaMinggu,
  type SlotId,
  type Subtes,
  type TempatId,
} from "../src/engine/index";

type Strategi = (p: Pemain, w: number, s: Sesi) => RencanaMinggu;
const lemah = (p: Pemain): Subtes =>
  [...SUBTES].sort((a, b) => p.stats.subtes[a] - p.stats.subtes[b])[0];
const B = (k: Subtes): Aksi => ({ id: "belajar", subtes: k });

export const STRATEGI: Record<string, Strategi> = {
  "tugas terus": (p, w, s) =>
    w <= s.cfg.mingguRapor
      ? [{ id: "tugas" }, { id: "tugas" }, { id: "tugas" }]
      : [B(lemah(p)), B(lemah(p)), B(lemah(p))],
  "belajar PU terus": () => [B("PU"), B("PU"), B("PU")],
  "belajar terlemah terus": (p) => [B(lemah(p)), B(lemah(p)), B(lemah(p))],
  "bimbel terus": (p) => [
    { id: "bimbel", subtes: lemah(p) },
    { id: "bimbel", subtes: lemah(p) },
    B(lemah(p)),
  ],
  "pola tetap (belajar/tugas/istirahat)": (p) => [
    B(lemah(p)),
    { id: "tugas" },
    { id: "istirahat" },
  ],
  "optimal (sinergi + jaga stres)": (p, w, s) => {
    const st = p.stats;
    const k = lemah(p);
    const sebelumRapor = w <= s.cfg.mingguRapor;
    const santai: Aksi =
      st.kesehatan < 55
        ? { id: "olahraga" }
        : st.uang >= 40_000
          ? { id: "hiburan" }
          : { id: "istirahat" };
    const ketiga: Aksi =
      st.stres > 55
        ? santai
        : sebelumRapor
          ? { id: "tugas" }
          : st.uang >= s.cfg.biayaBimbel * 1.5
            ? { id: "bimbel", subtes: k }
            : santai;
    const kedua: Aksi =
      st.relTeman >= 40 ? { id: "kelompok", subtes: k } : B(k);
    if (st.relKeluarga < 40)
      return [B(k), { id: "bantuOrtu" }, { id: "istirahat" }];
    return [B(k), kedua, ketiga];
  },
  "fokus rapor (SNBP)": (p, w, s) => {
    const st = p.stats;
    const k = lemah(p);
    const santai: Aksi =
      st.kesehatan < 55
        ? { id: "olahraga" }
        : st.uang >= 40_000
          ? { id: "hiburan" }
          : { id: "istirahat" };
    if (w <= s.cfg.mingguRapor) {
      // tugas + belajar (sinergi Paham Konsep), olimpiade sesekali untuk prestasi
      const ketiga: Aksi =
        st.stres > 55
          ? santai
          : w % 4 === 0 && (st.subtes.PK + st.subtes.PM) / 2 > 175
            ? { id: "olimpiade" }
            : st.relTeman >= 40
              ? { id: "kelompok", subtes: k }
              : B(k);
      return [{ id: "tugas" }, B(k), ketiga];
    }
    const kedua: Aksi =
      st.relTeman >= 40 ? { id: "kelompok", subtes: k } : B(k);
    return [B(k), kedua, st.stres > 55 ? santai : B(lemah(p))];
  },
  "tempat cerdas": (p, w, s) => {
    // memilih tempat & opsi seperti pemain: sekolah → perpus/kelas, sore → belajar/pulih, malam → rumah
    const r: Aksi[] = [];
    for (const slot of [0, 1, 2] as SlotId[]) {
      const tersedia = tempatTersedia(p, s.cfg, w, slot);
      const st = p.stats;
      const mau: TempatId[] =
        st.kesehatan < 40 && tersedia.includes("klinik")
          ? ["klinik"]
          : st.stres > 60
            ? ["taman", "lapangan", "rumah"]
            : slot === 0
              ? w <= s.cfg.mingguRapor && w % 2
                ? ["kelas", "perpus"]
                : ["perpus", "lab", "kelas"]
              : slot === 1
                ? st.uang > 150_000
                  ? ["kafe", "perpus", "taman"]
                  : ["perpus", "taman", "rumah"]
                : ["rumah"];
      const t = mau.find((x) => tersedia.includes(x)) ?? tersedia[0];
      const opsi = opsiDiTempat(p, s.seed, w, slot, t);
      const belajar = opsi.find(
        (o) =>
          ["belajar", "kelompok", "tugas"].includes(o.aksi) &&
          !(o.biaya && st.uang < o.biaya + 20_000),
      );
      const pulih = opsi.find((o) =>
        ["istirahat", "olahraga", "santai"].includes(o.aksi),
      );
      const o =
        (st.stres > 55 || slot === 2) && pulih ? pulih : (belajar ?? opsi[0]);
      r.push(aksiDariOpsi(o, subtesOpsi(o, p, s.seed, w, slot, lemah(p))));
    }
    return r as RencanaMinggu;
  },
  "tempat optimal": (p, w, s) => {
    const st = p.stats;
    const k = lemah(p);
    type O = ReturnType<typeof opsiDiTempat>[number];
    // cocok dievaluasi per prioritas: [aksi terbaik, cadangan]; tempat dicoba berurutan untuk tiap prioritas
    const ambil = (
      slot: SlotId,
      urut: TempatId[],
      ...prioritas: ((o: O) => boolean)[]
    ) => {
      const tersedia = tempatTersedia(p, s.cfg, w, slot);
      for (const cocok of prioritas)
        for (const t of urut) {
          if (!tersedia.includes(t)) continue;
          const o = opsiDiTempat(p, s.seed, w, slot, t).find(cocok);
          if (o) return aksiDariOpsi(o, subtesOpsi(o, p, s.seed, w, slot, k));
        }
      const t = tersedia[0];
      const o = opsiDiTempat(p, s.seed, w, slot, t)[0];
      return aksiDariOpsi(o, subtesOpsi(o, p, s.seed, w, slot, k));
    };
    const sebelumRapor = w <= s.cfg.mingguRapor;
    const a0 =
      st.relTeman < 46
        ? ambil(
            0,
            ["kantin", "kelas", "perpus"],
            (o) => o.id === "kantin.ajak",
            (o) => o.aksi === "kelompok",
            (o) => o.id === "kantin.makan",
          )
        : sebelumRapor && w % 2 === 0
          ? ambil(0, ["kelas"], (o) => o.id === "kelas.perhatikan")
          : ambil(
              0,
              ["perpus", "lokasiUtbk", "rumah"],
              (o) => o.id === "perpus.belajar" || o.inti,
            );
    const a1 =
      st.stres > 70
        ? ambil(1, ["taman", "lapangan", "rumah"], (o) =>
            ["olahraga", "santai", "istirahat"].includes(o.aksi),
          )
        : ambil(
            1,
            ["perpus", "kafe", "lapangan"],
            (o) =>
              o.aksi === "kelompok" &&
              st.relTeman >= 40 &&
              (!o.biaya || st.uang > 120_000),
            (o) => o.id === "perpus.belajar",
          );
    const a2 =
      st.stres > 50
        ? ambil(
            2,
            ["kafe", "taman", "rumah"],
            (o) => o.aksi === "hiburan" && st.uang > 80_000,
            (o) => o.aksi === "olahraga",
            (o) => o.id === "rumah.istirahat",
          )
        : sebelumRapor && w % 2
          ? ambil(
              2,
              ["rumah"],
              (o) => o.id === "rumah.pr",
              (o) => o.id === "rumah.belajar",
            )
          : st.uang > 250_000 && !s.cfg.bimbelTerkunci
            ? ambil(
                2,
                ["bimbel", "rumah"],
                (o) => o.id === "bimbel.kelas",
                (o) => o.id === "rumah.belajar",
              )
            : ambil(2, ["rumah"], (o) => o.id === "rumah.belajar");
    return [a0, a1, a2] as RencanaMinggu;
  },
  "tempat rapor": (p, w, s) => {
    // fokus SNBP: sebelum rapor dikunci, kelas + belajar kelompok + PR; sesudahnya sama dengan tempat optimal
    if (w > s.cfg.mingguRapor) return STRATEGI["tempat optimal"](p, w, s);
    const st = p.stats;
    const k = lemah(p);
    type O = ReturnType<typeof opsiDiTempat>[number];
    const ambil = (
      slot: SlotId,
      urut: TempatId[],
      ...prio: ((o: O) => boolean)[]
    ) => {
      const tersedia = tempatTersedia(p, s.cfg, w, slot);
      for (const cocok of prio)
        for (const t of urut) {
          if (!tersedia.includes(t)) continue;
          const o = opsiDiTempat(p, s.seed, w, slot, t).find(cocok);
          if (o) return aksiDariOpsi(o, subtesOpsi(o, p, s.seed, w, slot, k));
        }
      const o = opsiDiTempat(p, s.seed, w, slot, tersedia[0])[0];
      return aksiDariOpsi(o, subtesOpsi(o, p, s.seed, w, slot, k));
    };
    const a0 =
      st.relTeman < 45
        ? ambil(
            0,
            ["kantin", "kelas"],
            (o) => o.id === "kantin.ajak",
            (o) => o.id === "kelas.diskusi",
            (o) => o.id === "kantin.makan",
          )
        : w % 3 === 0 && (st.subtes.PK + st.subtes.PM) / 2 > 150
          ? ambil(0, ["lab"], (o) => o.id === "lab.olimpiade")
          : ambil(
              0,
              ["kelas"],
              (o) => o.id === "kelas.kuis",
              (o) => o.id === "kelas.perhatikan",
            );
    const a1 =
      st.stres > 65
        ? ambil(
            1,
            ["taman", "rumah"],
            (o) => o.aksi === "olahraga",
            (o) => o.id === "rumah.istirahat",
          )
        : ambil(
            1,
            ["perpus", "kafe"],
            (o) => o.aksi === "kelompok" && (!o.biaya || st.uang > 120_000),
            (o) => o.id === "perpus.belajar",
          );
    const a2 =
      st.stres > 62
        ? ambil(
            2,
            ["kafe", "taman", "rumah"],
            (o) => o.aksi === "hiburan" && st.uang > 80_000,
            (o) => o.aksi === "olahraga",
            (o) => o.id === "rumah.istirahat",
          )
        : ambil(
            2,
            ["rumah"],
            (o) => o.id === "rumah.pr",
            (o) => o.id === "rumah.belajar",
          );
    return [a0, a1, a2] as RencanaMinggu;
  },
  "malas (santai terus)": (p) => [
    { id: "hiburan" },
    { id: "istirahat" },
    B(lemah(p)),
  ],
  "variatif cerdas": (p, w, s) => {
    const st = p.stats;
    const pulih: Aksi =
      st.kesehatan < 50
        ? { id: "olahraga" }
        : st.stres > 65
          ? { id: "hiburan" }
          : { id: "istirahat" };
    const sebelumRapor = w <= s.cfg.mingguRapor;
    const r: Aksi[] = [];
    if (st.stres > 60) r.push(pulih);
    if (st.relKeluarga < 40) r.push({ id: "bantuOrtu" });
    if (sebelumRapor) r.push({ id: "tugas" });
    if (st.uang >= s.cfg.biayaBimbel * 2 && !sebelumRapor)
      r.push({ id: "bimbel", subtes: lemah(p) });
    while (r.length < 3)
      r.push(r.length % 2 ? { id: "kelompok", subtes: lemah(p) } : B(lemah(p)));
    return r.slice(0, 3) as RencanaMinggu;
  },
};

// Pemilihan prodi "pemain cerdas": 1 impian, 2 bersaing, 1 aman, memakai batas sementara.
export function pilihCerdas(s: Sesi, j: Jalur) {
  const info = s.infoPilih(j);
  const minat = s.pemain.minat;
  const prestise = (id: string) => {
    const k = info.kategori(id);
    return (
      (k === "SV" ? 3 : 7 - k) + (s.namaProdi(id).jenis === "PTN" ? 0.5 : 0)
    );
  };
  const ok = info.prodi
    .filter(
      (p) =>
        info.kursi(p.id) > 0 &&
        info.mampuBayar(p.id) &&
        (minat === "seni"
          ? p.butuhPortofolio
          : p.rumpun === minat && !p.butuhPortofolio),
    )
    .map((p) => {
      const b = s.batasSementara(j, p.id);
      return {
        id: p.id,
        m: Number.isFinite(b) && b > 0 ? info.skor(p.id) / b - 1 : 1,
        v: prestise(p.id),
      };
    });
  const urut = (xs: typeof ok) =>
    [...xs].sort((a, b) => b.v - a.v || a.m - b.m).map((x) => x.id);
  const hasil: string[] = [];
  const ambil = (ids: string[], k: number) => {
    for (const id of ids)
      if (k > 0 && hasil.length < info.maks && !hasil.includes(id))
        (hasil.push(id), k--);
  };
  ambil(
    urut(ok.filter((x) => x.m >= -0.04 && x.m < -0.01)),
    info.maks >= 4 ? 1 : 0,
  );
  ambil(
    urut(ok.filter((x) => x.m >= -0.01 && x.m < 0.03)),
    info.maks >= 4 ? 2 : 1,
  );
  ambil(urut(ok.filter((x) => x.m >= 0.03)), info.maks);
  // slot sisa: isi dengan pilihan berpeluang terbaik (pemain sungguhan tidak akan membiarkan slot kosong)
  ambil(
    [...ok].sort((a, b) => b.m - a.m).map((x) => x.id),
    info.maks,
  );
  s.setPilihan(j, hasil);
}

// Pemilihan "nekat": hanya kampus paling bergengsi, tanpa pilihan aman.
export function pilihNekat(s: Sesi, j: Jalur) {
  const info = s.infoPilih(j);
  const ok = info.prodi
    .filter(
      (p) =>
        info.kursi(p.id) > 0 &&
        info.mampuBayar(p.id) &&
        p.rumpun === s.pemain.minat &&
        !p.butuhPortofolio,
    )
    .sort((a, b) => s.batasSementara(j, b.id) - s.batasSementara(j, a.id));
  s.setPilihan(
    j,
    ok.slice(0, info.maks).map((p) => p.id),
  );
}

export function mainkan(
  seed: number,
  strategi: Strategi,
  ekonomi: 1 | 2 | 3 | 4 | 5 = 3,
  minat: "saintek" | "soshum" = "saintek",
  pilih = pilihCerdas,
) {
  const s = Sesi.buat(
    { nama: "Sim", ekonomi, minat, latar: "ramai", daerah: "kotaJawa" },
    seed,
  );
  let burnout = 0;
  while (!s.selesai) {
    if (s.eventTertunda) s.jawabEvent(0);
    // pemain menjawab sekitar 75% soal tryout dengan benar
    if (s.tryoutTertunda)
      s.jawabTryout(
        s.tryoutTertunda.soal.map((q, i) =>
          (seed * 7 + s.minggu * 3 + i) % 4 === 0
            ? (q.kunci + 1) % q.opsi.length
            : q.kunci,
        ),
      );
    for (const j of s.butuhPilihan()) pilih(s, j);
    if (s.butuhHariH) s.jawabHariH(null);
    const lap = s.jalani(strategi(s.pemain, s.minggu, s));
    if (lap.burnoutBaru) burnout++;
  }
  const a = s.manusia.akhir;
  const k =
    a?.diterima && a.prodiId
      ? s.kat.kampusById.get(s.kat.prodiById.get(a.prodiId)!.kampusId)!
      : null;
  return {
    a,
    k,
    burnout,
    eligible: !!s.pemain.eligibleSNBP,
    rapor: s.pemain.nilaiRapor ?? 0,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const N = Number(process.argv[2] ?? 6);
  const saring = process.argv[3];
  const nekat = process.argv[4] === "nekat";
  const baris: string[] = [];
  for (const [nama, f] of Object.entries(STRATEGI)) {
    if (saring && saring !== "-" && !nama.includes(saring)) continue;
    const c = {
      t12: 0,
      ptn: 0,
      pts: 0,
      gagal: 0,
      snbp: 0,
      burn: 0,
      elig: 0,
      t12snbp: 0,
    };
    for (let i = 0; i < N; i++) {
      const r = mainkan(
        7000 + i * 13,
        f,
        ((i % 3) + 2) as 2 | 3 | 4,
        i % 2 ? "soshum" : "saintek",
        nekat ? pilihNekat : pilihCerdas,
      );
      c.burn += r.burnout;
      if (r.eligible) c.elig++;
      if (!r.k) c.gagal++;
      else if (r.k.jenis === "PTN") {
        c.ptn++;
        if (r.k.kategori === 1 || r.k.kategori === 2)
          (c.t12++, r.a!.jalur === "SNBP" && c.t12snbp++);
        if (r.a!.jalur === "SNBP") c.snbp++;
      } else c.pts++;
    }
    const pct = (x: number) => `${Math.round((x / N) * 100)}%`.padStart(5);
    baris.push(
      `${nama.padEnd(38)} PTN ${pct(c.ptn)} | T1-2 ${pct(c.t12)} (SNBP ${pct(c.t12snbp)}) | lewat SNBP ${pct(c.snbp)} | PTS ${pct(c.pts)} | gagal ${pct(c.gagal)} | eligible ${pct(c.elig)} | burnout/run ${(c.burn / N).toFixed(1)}`,
    );
    console.log(baris[baris.length - 1]);
  }
}
