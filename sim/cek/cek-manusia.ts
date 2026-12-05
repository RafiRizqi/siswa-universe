import { Sesi } from "../../src/game/sesi";
import type { Jalur } from "../../src/engine/index";
const kasus: string[] = [];
for (let seed = 1; seed <= 12; seed++) {
  const s = Sesi.buat(
    {
      nama: "Tes",
      ekonomi: 3,
      minat: seed % 2 ? "saintek" : "soshum",
      latar: "ramai",
      daerah: "kotaJawa",
    },
    5000 + seed,
  );
  while (!s.selesai) {
    if (s.eventTertunda) s.jawabEvent(0);
    if (s.tryoutTertunda)
      s.jawabTryout(s.tryoutTertunda.soal.map((q) => q.kunci));
    for (const j of s.butuhPilihan() as Jalur[]) {
      const info = s.infoPilih(j);
      const ok = info.prodi.filter(
        (p) =>
          info.kursi(p.id) > 0 &&
          info.mampuBayar(p.id) &&
          p.rumpun === s.pemain.minat,
      );
      const urut = [...ok].sort(
        (a, b) =>
          info.persentilDiri(a.id) -
          info.perkiraanBatasPersentil(a.id) -
          (info.persentilDiri(b.id) - info.perkiraanBatasPersentil(b.id)),
      );
      const sulit = urut.slice(0, info.maks - 1).map((p) => p.id); // paling berisiko
      const aman = urut[urut.length - 1].id; // paling aman
      s.setPilihan(j, [...sulit, aman]);
    }
    if (s.butuhHariH) s.jawabHariH(null);
    const lap = s.jalani([
      { id: "belajar", subtes: "PU" },
      { id: "tugas" },
      { id: "istirahat" },
    ]);
    for (const h of lap.hasilBaru) {
      const terpilih =
        lap.hasilBaru.find((x) => x.diterima) ??
        lap.hasilBaru[lap.hasilBaru.length - 1];
      kasus.push(
        `seed ${seed} m${lap.minggu} ${h.jalur}: ${h.diterima ? "DITERIMA " + h.prodiId : "ditolak (terdekat " + h.pilihanTerdekat + ", selisih " + h.selisih?.toFixed(0) + ")"}${h === terpilih ? "  <- rapor" : ""}`,
      );
    }
  }
  kasus.push(
    `seed ${seed} AKHIR: ${s.manusia.akhir?.diterima ? "diterima " + s.manusia.akhir.jalur : "TIDAK"}`,
  );
}
console.log(kasus.join("\n"));
