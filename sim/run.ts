// Simulasi balancing Siswa Verse.
// Jalankan: npx tsx sim/run.ts [eksperimen]
import { mkdirSync, writeFileSync } from "node:fs";
import {
  buatAngkatanBot,
  buatKatalog,
  cloneConfig,
  DEFAULT_CONFIG,
  SUBTES,
  type Agen,
  type Angkatan,
  type Config,
  type StatAngkatan,
} from "../src/engine/index";

const kat = buatKatalog();

function nilaiHasil(ang: Angkatan, a: Agen): number {
  const h = a.akhir;
  if (!h?.diterima || !h.prodiId) return 0;
  const p = kat.prodiById.get(h.prodiId)!;
  const k = kat.kampusById.get(p.kampusId)!;
  const ptn: Record<string, number> = {
    1: 10,
    2: 8,
    3: 6,
    4: 5,
    5: 4,
    SV: 4,
    6: 3,
  };
  const pts: Record<string, number> = {
    1: 5,
    2: 4,
    3: 3,
    4: 2,
    5: 1.5,
    SV: 1.5,
    6: 1,
  };
  void ang;
  return (k.jenis === "PTN" ? ptn : pts)[String(k.kategori)];
}

function jenisKat(a: Agen): { jenis: "PTN" | "PTS" | "-"; kat: string } {
  const h = a.akhir;
  if (!h?.diterima || !h.prodiId) return { jenis: "-", kat: "-" };
  const k = kat.kampusById.get(kat.prodiById.get(h.prodiId)!.kampusId)!;
  return { jenis: k.jenis, kat: String(k.kategori) };
}

interface Run {
  ang: Angkatan;
  burnout: Map<string, number>;
}

// Jalankan beberapa angkatan berurutan supaya bot punya data "angkatan lalu".
function jalankanSeri(
  cfg: Config,
  n: number,
  seed: number,
  jumlahAngkatan = 3,
): Run {
  let lalu: StatAngkatan | undefined;
  let last!: Run;
  for (let i = 0; i < jumlahAngkatan; i++) {
    const ang = buatAngkatanBot(kat, cfg, n, seed * 100 + i, lalu);
    const burnout = new Map<string, number>();
    while (!ang.selesai) {
      ang.langkah();
      for (const a of ang.agen)
        if (a.mingguTerakhir?.burnoutBaru)
          burnout.set(a.pemain.id, (burnout.get(a.pemain.id) ?? 0) + 1);
    }
    lalu = ang.statistik();
    last = { ang, burnout };
  }
  return last;
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const f1 = (x: number) => x.toFixed(1);
const rata = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

function ringkasKelompok(runs: Run[], kunci: string) {
  const grup = new Map<
    string,
    {
      n: number;
      ptn: number;
      top: number;
      nilai: number[];
      utbk: number[];
      burn: number;
    }
  >();
  for (const { ang, burnout } of runs) {
    for (const a of ang.agen) {
      const g = a.label?.[kunci] ?? "-";
      const x = grup.get(g) ?? {
        n: 0,
        ptn: 0,
        top: 0,
        nilai: [],
        utbk: [],
        burn: 0,
      };
      const jk = jenisKat(a);
      x.n++;
      if (jk.jenis === "PTN") x.ptn++;
      if (jk.jenis === "PTN" && (jk.kat === "1" || jk.kat === "2")) x.top++;
      x.nilai.push(nilaiHasil(ang, a));
      if (a.pemain.skorUTBK)
        x.utbk.push(SUBTES.reduce((s, k) => s + a.pemain.skorUTBK![k], 0));
      if (burnout.get(a.pemain.id)) x.burn++;
      grup.set(g, x);
    }
  }
  return [...grup.entries()]
    .sort((a, b) => rata(b[1].nilai) - rata(a[1].nilai))
    .map(([g, x]) => ({
      kelompok: g,
      n: x.n,
      PTN: pct(x.ptn / x.n),
      "PTN Tier 1-2": pct(x.top / x.n),
      "Nilai hasil": f1(rata(x.nilai)),
      "Rata UTBK": Math.round(rata(x.utbk)),
      "Pernah burnout": pct(x.burn / x.n),
    }));
}

function ringkasUmum(runs: Run[]) {
  let total = 0;
  const cnt: Record<string, number> = {};
  const jalur: Record<string, number> = {};
  const kursi: Record<string, { kursi: number; terisi: number }> = {};
  for (const { ang } of runs) {
    total += ang.agen.length;
    for (const a of ang.agen) {
      const jk = jenisKat(a);
      const key = jk.jenis === "-" ? "Tidak diterima" : `${jk.jenis} ${jk.kat}`;
      cnt[key] = (cnt[key] ?? 0) + 1;
      if (a.akhir?.diterima)
        jalur[a.akhir.jalur] = (jalur[a.akhir.jalur] ?? 0) + 1;
    }
    for (const [pid, k] of ang.kursi) {
      const kp = kat.kampusById.get(kat.prodiById.get(pid)!.kampusId)!;
      const key = `${kp.jenis} ${kp.kategori}`;
      const t = kursi[key] ?? { kursi: 0, terisi: 0 };
      if (Number.isFinite(k.total)) t.kursi += k.total;
      for (const j of ["SNBP", "SNBT", "Mandiri", "PTS"] as const)
        t.terisi += ang.laporan[j]?.get(pid)?.diterima.length ?? 0;
      kursi[key] = t;
    }
  }
  const urutan = [
    "PTN 1",
    "PTN 2",
    "PTN 3",
    "PTN 4",
    "PTN 5",
    "PTN SV",
    "PTN 6",
    "PTS 1",
    "PTS 2",
    "PTS 3",
    "PTS 4",
    "PTS 5",
    "PTS 6",
    "Tidak diterima",
  ];
  return {
    sebaran: urutan.map((k) => ({
      kategori: k,
      "Porsi pemain": pct((cnt[k] ?? 0) / total),
      "Kursi tersedia": kursi[k]
        ? kursi[k].kursi
          ? pct(kursi[k].kursi / total)
          : "tanpa batas"
        : "-",
      "Keterisian kursi": kursi[k]?.kursi
        ? pct(kursi[k].terisi / kursi[k].kursi)
        : "-",
    })),
    jalur: Object.fromEntries(
      Object.entries(jalur).map(([j, v]) => [j, pct(v / total)]),
    ),
  };
}

function batasPerKategori(runs: Run[]) {
  const b: Record<string, number[]> = {};
  for (const { ang } of runs) {
    const st = ang.statistik();
    for (const [pid, s] of st.SNBT) {
      if (s.terisi < s.kursi) continue; // hanya prodi penuh = batas hasil persaingan
      const k = kat.kampusById.get(kat.prodiById.get(pid)!.kampusId)!;
      (b[String(k.kategori)] ??= []).push(s.batasPersentil);
    }
  }
  return Object.entries(b)
    .sort()
    .map(([k, v]) => ({
      tier: k,
      "Prodi penuh": v.length,
      "Batas rata-rata (persentil)": `P${Math.round(rata(v) * 100)}`,
    }));
}

const mode = process.argv[2] ?? "semua";
const SEEDS = [1, 2, 3, 4];
const out: Record<string, unknown> = {};

function eksperimenBaseline(cfg: Config, label: string, n = 1000) {
  const t0 = Date.now();
  const runs = SEEDS.map((s) => jalankanSeri(cfg, n, s));
  const r = {
    umum: ringkasUmum(runs),
    belajar: ringkasKelompok(runs, "belajar"),
    waktu: ringkasKelompok(runs, "waktu"),
    pilih: ringkasKelompok(runs, "pilih"),
    ekonomi: ringkasKelompok(runs, "ekonomi"),
    batas: batasPerKategori(runs),
  };
  console.log(
    `\n================ ${label} (N=${n}, ${SEEDS.length} seed, ${Date.now() - t0} ms)`,
  );
  console.log("Jalur diterima:", r.umum.jalur);
  console.table(r.umum.sebaran);
  console.log("Gaya belajar:");
  console.table(r.belajar);
  console.log("Gaya waktu:");
  console.table(r.waktu);
  console.log("Gaya memilih prodi:");
  console.table(r.pilih);
  console.log("Tier ekonomi:");
  console.table(r.ekonomi);
  console.log("Nilai batas SNBT (prodi penuh):");
  console.table(r.batas);
  return r;
}

if (mode === "semua" || mode === "baseline")
  out.baseline = eksperimenBaseline(DEFAULT_CONFIG, "BASELINE");

if (mode === "semua" || mode === "k") {
  const hasilK: Record<string, unknown> = {};
  for (const K of [100, 300, 1000, Infinity]) {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    for (const s of SUBTES) cfg.K[s] = K;
    const runs = SEEDS.slice(0, 3).map((s) => jalankanSeri(cfg, 1000, s, 2));
    const t = ringkasKelompok(runs, "belajar");
    hasilK[String(K)] = t;
    console.log(`\n---- K = ${K}`);
    console.table(t);
  }
  out.k = hasilK;
}

if (mode === "semua" || mode === "n") {
  const hasilN: Record<string, unknown> = {};
  for (const n of [50, 200, 1000, 5000]) {
    const runs = (n >= 5000 ? [1] : SEEDS.slice(0, 3)).map((s) =>
      jalankanSeri(DEFAULT_CONFIG, n, s, 2),
    );
    const u = ringkasUmum(runs);
    hasilN[String(n)] = u;
    console.log(`\n---- Ukuran angkatan N = ${n}`);
    console.table(u.sebaran);
  }
  out.n = hasilN;
}

const dirHasil = new URL("./hasil/", import.meta.url);
mkdirSync(dirHasil, { recursive: true });
writeFileSync(
  new URL(`./hasil/hasil-${mode}.json`, import.meta.url),
  JSON.stringify(out, null, 2),
);
