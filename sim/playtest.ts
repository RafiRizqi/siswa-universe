// Mainkan satu run penuh lewat Sesi (lapisan yang dipakai UI) dengan keputusan otomatis.
import { Sesi } from "../src/game/sesi";
import { SUBTES, type RencanaMinggu } from "../src/engine/index";
const hasilRun: string[] = [];
for (const [i, minat] of (["saintek", "soshum", "seni"] as const).entries()) {
  for (const ekonomi of [1, 3, 5] as const) {
    const t0 = Date.now();
    const s = Sesi.buat(
      { nama: "Tes", ekonomi, minat, latar: "ramai", daerah: "kotaJawa" },
      1234 + i * 10 + ekonomi,
    );
    const tBuat = Date.now() - t0;
    let langkah = 0,
      event = 0,
      laporanUjian = 0;
    while (!s.selesai && langkah < 60) {
      const p = s.pemain;
      const lemah = [...SUBTES].sort(
        (a, b) => p.stats.subtes[a] - p.stats.subtes[b],
      )[0];
      const rencana: RencanaMinggu =
        p.stats.stres > 60
          ? [
              { id: "belajar", subtes: lemah },
              { id: "tugas" },
              { id: "istirahat" },
            ]
          : [
              { id: "belajar", subtes: lemah },
              { id: minat === "seni" ? "berkarya" : "tugas" },
              { id: "belajar", subtes: "PK" },
            ];
      for (const j of s.butuhPilihan()) {
        const info = s.infoPilih(j);
        const cocok = info.prodi
          .filter((pr) => info.kursi(pr.id) > 0 && info.mampuBayar(pr.id))
          .sort(
            (a, b) =>
              info.persentilDiri(b.id) -
              info.perkiraanBatasPersentil(b.id) -
              (info.persentilDiri(a.id) - info.perkiraanBatasPersentil(a.id)),
          );
        s.setPilihan(
          j,
          cocok
            .slice(0, info.maks)
            .map((x) => x.id)
            .reverse(),
        );
      }
      if (s.butuhHariH) s.jawabHariH(null);
      const lap = s.jalani(rencana);
      laporanUjian += lap.ujian.length;
      if (lap.event) {
        event++;
        s.jawabEvent(0);
      }
      if (lap.minggu !== langkah + 1)
        throw new Error(`minggu tidak urut: ${lap.minggu}`);
      langkah++;
    }
    const a = s.manusia.akhir;
    const n = a?.prodiId ? s.namaProdi(a.prodiId) : null;
    hasilRun.push(
      `${minat}/eko${ekonomi}: ${langkah} minggu, ${event} event, ${laporanUjian} ujian, buat ${tBuat}ms → ${a?.diterima ? `${a.jalur} ${n?.kampus} ${n?.prodi} (ke-${a.urutanDiterima}/${a.kursi}, #${a.peringkatPendaftar}/${a.jumlahPeminat})` : "tidak diterima"}`,
    );
    if (!s.selesai) throw new Error("run tidak selesai");
  }
}
console.log(hasilRun.join("\n"));
