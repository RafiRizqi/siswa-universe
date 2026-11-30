// Simulasi sistem harian (ala KSS) lewat Sesi, sama persis dengan jalur UI.
// Pemakaian: npx tsx sim/harian.ts N "nama strategi" [sebulan]
import { Sesi } from "../src/game/sesi";
import {
  alasanOpsi,
  pratinjauOpsi,
  subtesGiliran,
  SUBTES,
  TEMPAT,
  type DefOpsi,
  type Jalur,
  type Subtes,
  type TempatId,
} from "../src/engine/index";
import { pilihCerdas } from "./strategi";

type Bobot = {
  mapel: number;
  prestasi: number;
  utbk: number;
  acak?: boolean;
  monoton?: boolean;
  malas?: boolean;
  bimbel?: boolean;
};

const GAYA: Record<string, Bobot> = {
  "harian cerdas": { mapel: 1.2, prestasi: 1.5, utbk: 1 },
  "harian rapor": { mapel: 3, prestasi: 3, utbk: 0.7 },
  "harian utbk": { mapel: 0.3, prestasi: 0.3, utbk: 1.2 },
  "harian monoton": { mapel: 0, prestasi: 0, utbk: 1, monoton: true },
  "harian bimbel": { mapel: 0.5, prestasi: 0.5, utbk: 1.2, bimbel: true },
  "harian malas": { mapel: 0, prestasi: 0, utbk: 0, malas: true },
  "harian acak": { mapel: 0, prestasi: 0, utbk: 0, acak: true },
};

function nilaiOpsi(
  s: Sesi,
  o: DefOpsi,
  sub: Subtes | undefined,
  g: Bobot,
): number {
  const p = s.pemain;
  const h = s.harian;
  const pr = pratinjauOpsi(p, s.cfg, s.minggu, o, sub, s.seed);
  const w = s.cfg.bobotRumpun[p.minat === "seni" ? "seni" : p.minat];
  const sebelumRapor = s.minggu <= s.cfg.mingguRapor && !p.flags.alumni;
  const st = p.stats;
  let v = 0;
  for (const e of pr.efek) {
    if ((SUBTES as readonly string[]).includes(e.kunci))
      v += e.nilai * w[e.kunci as Subtes] * g.utbk;
    else if (e.kunci === "mapel") v += sebelumRapor ? e.nilai * 6 * g.mapel : 0;
    else if (e.kunci === "prestasi")
      v += sebelumRapor ? e.nilai * 6 * g.prestasi : 0;
    else if (e.kunci === "stres")
      v -= e.nilai * (st.stres > 65 ? 0.9 : st.stres > 45 ? 0.35 : 0.1);
    else if (e.kunci === "kesehatan")
      v += e.nilai * (st.kesehatan < 50 ? 0.35 : 0.03);
    else if (e.kunci === "relTeman")
      v += e.nilai * (st.relTeman < 45 ? 0.3 : 0.03);
    else if (e.kunci === "relKeluarga")
      v += e.nilai * (st.relKeluarga < 40 ? 0.3 : 0.02);
    else if (e.kunci === "motivasi") v += e.nilai * 0.08;
    else if (e.kunci === "uang")
      v += e.nilai / (st.uang < 150_000 ? 8_000 : 25_000);
  }
  // energi: simpan cukup untuk sisa hari
  const sisa = 8 - h.giliran - 1;
  const sesudah = h.energi + pr.energi;
  if (pr.pingsan) v -= 60;
  else if (sesudah < 12 * Math.min(2, sisa))
    v -= (12 * Math.min(2, sisa) - sesudah) * 0.35;
  if (pr.energi > 0) v += pr.energi * (h.energi < 45 ? 0.12 : 0.02);
  return v;
}

function pilihOpsi(
  s: Sesi,
  g: Bobot,
  rngSeed: number,
): { o: DefOpsi; sub?: Subtes } {
  const ops = s.opsiGiliran();
  const h = s.harian;
  const bisa = ops.filter((o) => !alasan(s, o));
  if (g.acak) {
    const o = bisa[(rngSeed + h.giliran * 7 + h.hari * 3) % bisa.length];
    return {
      o,
      sub: o.subtes === "pilih" ? SUBTES[(rngSeed + s.minggu) % 7] : undefined,
    };
  }
  if (g.bimbel) {
    const b = bisa.find((o) => o.aksi === "bimbel");
    if (b)
      return {
        o: b,
        sub:
          b.subtes === "pilih"
            ? [...SUBTES].sort(
                (x, y) => s.pemain.stats.subtes[x] - s.pemain.stats.subtes[y],
              )[0]
            : undefined,
      };
  }
  if (g.malas) {
    const santai =
      bisa.find((o) => ["istirahat", "santai", "hiburan"].includes(o.aksi)) ??
      bisa[0];
    return { o: santai };
  }
  if (g.monoton) {
    const lemah = [...SUBTES].sort(
      (a, b) => s.pemain.stats.subtes[a] - s.pemain.stats.subtes[b],
    )[0];
    if (h.energi < 20) {
      const pulih = bisa.find(
        (o) => (o.energi ?? 0) < 0 || o.aksi === "istirahat",
      );
      if (pulih) return { o: pulih };
    }
    const b =
      bisa.find((o) => o.aksi === "belajar" || o.aksi === "bimbel") ?? bisa[0];
    return { o: b, sub: b.subtes === "pilih" ? lemah : undefined };
  }
  let best = { o: bisa[0], sub: undefined as Subtes | undefined, v: -Infinity };
  for (const o of bisa) {
    const kandidat: (Subtes | undefined)[] =
      o.subtes === "pilih"
        ? [...SUBTES]
        : [subtesGiliran(o, s.pemain, s.seed, s.minggu)];
    for (const sub of kandidat) {
      const v = nilaiOpsi(s, o, sub, g);
      if (v > best.v)
        best = { o, sub: o.subtes === "pilih" ? sub : undefined, v };
    }
  }
  return best;
}

function alasan(s: Sesi, o: DefOpsi) {
  return !!alasanOpsi(s.pemain, s.cfg, s.minggu, o);
}

function pilihTempat(s: Sesi, g: Bobot): TempatId {
  const p = s.pemain;
  const st = p.stats;
  const h = s.harian;
  const boleh = s
    .tempatPilihan()
    .filter((t) => t === h.tempat || TEMPAT[t].ongkos <= p.stats.uang);
  const ada = (t: TempatId) => boleh.includes(t);
  const malam = h.giliran >= 6;
  const ongkosOk = (t: TempatId) =>
    st.uang > 120_000 ||
    t === "rumah" ||
    t === "perpus" ||
    t === "lapangan" ||
    t === "kerja";
  if (g.malas) return ada("rumah") ? "rumah" : boleh[0];
  if (!boleh.length) return "rumah";
  if (g.acak)
    return boleh[(s.minggu * 5 + h.hari * 3 + h.giliran) % boleh.length];
  if (st.kesehatan < 40 && ada("klinik") && st.uang > 60_000) return "klinik";
  if (st.uang < 30_000 && ada("kerja") && !g.monoton) return "kerja";
  if (g.bimbel && ada("bimbel") && st.uang >= 80_000) return "bimbel";
  if (malam) {
    if (h.energi < 40) return "rumah";
    if (
      !s.cfg.bimbelTerkunci &&
      st.uang > 400_000 &&
      ada("bimbel") &&
      ongkosOk("bimbel")
    )
      return "bimbel";
    return "rumah";
  }
  if (st.stres > 65 && !g.monoton)
    return ada("lapangan")
      ? "lapangan"
      : ada("taman") && ongkosOk("taman")
        ? "taman"
        : "rumah";
  if (ada("pameran") && st.uang > 50_000) return "pameran";
  if (ada("perpus")) return "perpus";
  if (!s.cfg.bimbelTerkunci && st.uang > 300_000 && ada("bimbel"))
    return "bimbel";
  if (st.uang > 200_000 && ada("tokoBuku") && s.minggu % 3 === 0)
    return "tokoBuku";
  return "rumah";
}

export function mainHarian(
  seed: number,
  nama: string,
  ekonomi: 1 | 2 | 3 | 4 | 5,
  minat: "saintek" | "soshum",
  mode: "cerita" | "sebulan" = "cerita",
  pilih: (s: Sesi, j: Jalur) => void = pilihCerdas,
) {
  const g = GAYA[nama];
  const s = Sesi.buat(
    { nama: "Sim", ekonomi, minat, latar: "ramai", daerah: "kotaJawa", mode },
    seed,
  );
  let burnout = 0;
  let giliran = 0;
  let pingsan = 0;
  let langkah = 0;
  while (!s.selesai && langkah++ < 20000) {
    if (s.eventTertunda) {
      s.jawabEvent(0);
      continue;
    }
    if (s.tryoutTertunda) {
      s.jawabTryout(
        s.tryoutTertunda.soal.map((q, i) =>
          (seed * 7 + s.minggu * 3 + i) % 4 === 0
            ? (q.kunci + 1) % q.opsi.length
            : q.kunci,
        ),
      );
      continue;
    }
    if (s.soalKilat) {
      const q = s.soalKilat;
      s.jawabKilat(
        (seed + s.minggu + s.harian.giliran) % 4 === 0
          ? (q.kunci + 1) % q.opsi.length
          : q.kunci,
      );
      continue;
    }
    if (s.butuhHariH && (s.mingguPaksa || s.harian.selesaiMinggu)) {
      // UTBK Hari H: pemain sim menjawab benar sesuai HARIH (default 0,6); HARIH=-1 = serahkan ke karakter
      const acc = Number(process.env.HARIH ?? 0.6);
      s.jawabHariH(
        acc < 0
          ? null
          : s
              .soalHariH()
              .map((q, i) =>
                ((seed * 13 + i * 7) % 100) / 100 < acc
                  ? q.kunci
                  : (q.kunci + 1) % q.opsi.length,
              ),
      );
      continue;
    }
    if (s.mingguPaksa) {
      const lap = s.jalani([
        { id: "istirahat" },
        { id: "istirahat" },
        { id: "istirahat" },
      ]);
      if (lap.burnoutBaru) burnout++;
      continue;
    }
    if (s.masaTunggu) {
      for (const j of s.butuhPilihan()) pilih(s, j);
      s.jalani([{ id: "istirahat" }, { id: "bantuOrtu" }, { id: "santai" }]);
      continue;
    }
    const h = s.harian;
    if (h.selesaiMinggu) {
      for (const j of s.butuhPilihan()) pilih(s, j);
      const lap = s.akhiriMinggu();
      if (lap.burnoutBaru) burnout++;
      continue;
    }
    if (h.pilihTempat) {
      s.pilihTempat(pilihTempat(s, g));
      continue;
    }
    // belanja energi di koperasi kalau perlu (pemain cerdas)
    if (!g.malas && !g.acak && !g.monoton && h.energi < 25 && h.giliran < 6) {
      const i = h.koperasi.findIndex((k) => k.id === "roti" || k.id === "kopi");
      if (i >= 0 && s.pemain.stats.uang > 60_000) s.beli(i);
    }
    const { o, sub } = pilihOpsi(s, g, seed);
    const r = s.jalankanGiliran(o.id, sub);
    giliran++;
    if (r.pingsan) pingsan++;
  }
  const a = s.manusia.akhir;
  const k =
    a?.diterima && a.prodiId
      ? s.kat.kampusById.get(s.kat.prodiById.get(a.prodiId)!.kampusId)!
      : null;
  return {
    s,
    a,
    k,
    burnout,
    giliran,
    pingsan,
    eligible: !!s.pemain.eligibleSNBP,
    rapor: s.pemain.nilaiRapor ?? 0,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const N = Number(process.argv[2] ?? 6);
  const saring = process.argv[3] ?? "-";
  const mode = process.argv[4] === "sebulan" ? "sebulan" : "cerita";
  for (const nama of Object.keys(GAYA)) {
    if (saring !== "-" && !nama.includes(saring)) continue;
    const c = {
      pers: 0,
      t1: 0,
      t12: 0,
      ptn: 0,
      pts: 0,
      gagal: 0,
      snbp: 0,
      burn: 0,
      elig: 0,
      giliran: 0,
      pingsan: 0,
      utbk: 0,
    };
    const t0 = Date.now();
    for (let i = 0; i < N; i++) {
      const r = mainHarian(
        7000 + i * 13,
        nama,
        ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
        i % 2 ? "soshum" : "saintek",
        mode,
      );
      c.burn += r.burnout;
      c.giliran += r.giliran;
      c.pingsan += r.pingsan;
      if (r.eligible) c.elig++;
      const u = r.s.pemain.skorUTBK;
      if (u) c.utbk += SUBTES.reduce((x, k) => x + u[k], 0) / 7;
      c.pers += r.s.tryout().persentil;
      if (!r.k) c.gagal++;
      else if (r.k.jenis === "PTN") {
        c.ptn++;
        if (r.k.kategori === 1) c.t1++;
        if (r.k.kategori === 1 || r.k.kategori === 2) c.t12++;
        if (r.a!.jalur === "SNBP") c.snbp++;
      } else c.pts++;
    }
    const pct = (x: number) => `${Math.round((x / N) * 100)}%`.padStart(4);
    console.log(
      `${nama.padEnd(16)} PTN ${pct(c.ptn)} | T1 ${pct(c.t1)} | T1-2 ${pct(c.t12)} | SNBP ${pct(c.snbp)} | PTS ${pct(c.pts)} | gagal ${pct(c.gagal)} | elig ${pct(c.elig)} | UTBK ${(c.utbk / N).toFixed(0)} P${Math.round((c.pers / N) * 100)} | burnout ${(c.burn / N).toFixed(1)} | pingsan ${(c.pingsan / N).toFixed(1)} | giliran ${(c.giliran / N).toFixed(0)} | ${((Date.now() - t0) / N / 1000).toFixed(1)}s/run`,
    );
  }
}
