import { Sesi } from "../../src/game/sesi";
import { Rng, type Jalur } from "../../src/engine/index";
export const labelPeluang = (skor: number, batas: number) =>
  skor >= batas * 1.03
    ? "Aman"
    : skor >= batas * 0.99
      ? "Bersaing"
      : "Berisiko";
const rek: Record<string, { n: number; lolos: number }> = {};
for (let seed = 1; seed <= 16; seed++) {
  const rng = new Rng(seed * 7);
  const s = Sesi.buat(
    {
      nama: "Tes",
      ekonomi: 3,
      minat: seed % 2 ? "saintek" : "soshum",
      latar: "ramai",
      daerah: "kotaJawa",
    },
    9000 + seed,
  );
  const labelSaya = new Map<string, string>();
  while (!s.selesai) {
    if (s.eventTertunda) s.jawabEvent(0);
    if (s.tryoutTertunda)
      s.jawabTryout(
        s.tryoutTertunda.soal.map((q) =>
          rng.chance(0.7) ? q.kunci : (q.kunci + 1) % 4,
        ),
      );
    for (const j of s.butuhPilihan() as Jalur[]) {
      const info = s.infoPilih(j);
      const ok = info.prodi.filter(
        (p) =>
          info.kursi(p.id) > 0 &&
          info.mampuBayar(p.id) &&
          p.rumpun === s.pemain.minat &&
          !p.butuhPortofolio,
      );
      const pilih = rng
        .shuffle([...ok])
        .slice(0, info.maks)
        .map((p) => p.id);
      for (const pid of pilih)
        labelSaya.set(
          `${j}|${pid}`,
          labelPeluang(info.skor(pid), s.batasSementara(j, pid)),
        );
      s.setPilihan(j, pilih);
    }
    const rencana = s.minggu % 3 ? ["PU", "PK"] : ["PBM", "LBI"];
    if (s.butuhHariH) s.jawabHariH(null);
    const lap = s.jalani([
      { id: "belajar", subtes: rencana[0] as "PU" },
      { id: "belajar", subtes: rencana[1] as "PK" },
      { id: "istirahat" },
    ]);
    for (const h of lap.hasilBaru)
      for (const r of h.rincian ?? []) {
        const lb = labelSaya.get(`${h.jalur}|${r.prodiId}`)!;
        const x = (rek[lb] ??= { n: 0, lolos: 0 });
        x.n++;
        if (r.skor >= r.nilaiBatas) x.lolos++;
      }
  }
}
for (const lb of ["Aman", "Bersaing", "Berisiko"]) {
  const x = rek[lb] ?? { n: 0, lolos: 0 };
  console.log(
    lb.padEnd(9),
    "n=",
    x.n,
    " skor ≥ nilai batas akhir:",
    ((x.lolos / Math.max(1, x.n)) * 100).toFixed(1) + "%",
  );
}
