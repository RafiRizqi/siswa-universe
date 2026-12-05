// Cari ketidakkonsistenan: ditolak padahal ada pilihan yang semestinya menerima.
import {
  buatAngkatanBot,
  buatKatalog,
  DEFAULT_CONFIG,
  nilaiBatas,
  type StatAngkatan,
} from "../../src/engine/index";
const kat = buatKatalog();
let masalah = 0,
  cek = 0;
const contoh: string[] = [];
for (const seed of [1, 2, 3]) {
  let lalu: StatAngkatan | undefined;
  for (let i = 0; i < 2; i++) {
    const ang = buatAngkatanBot(kat, DEFAULT_CONFIG, 600, seed * 10 + i, lalu);
    ang.jalankanSampaiSelesai();
    lalu = ang.statistik();
    for (const a of ang.agen) {
      for (const h of a.hasil) {
        cek++;
        const lap = ang.laporan[h.jalur]!;
        // pilihan pemain di jalur ini = semua prodi di laporan yang dia lamar
        const dilamar = [...lap]
          .filter(
            ([, l]) => l.skorPeminat.length && l.diterima.concat().length >= 0,
          )
          .map(([pid]) => pid);
        void dilamar;
        if (!h.diterima && h.pilihanTerdekat) {
          const l = lap.get(h.pilihanTerdekat)!;
          const lolosSeharusnya =
            h.skor >= l.lantai &&
            (l.diterima.length < l.kursi ||
              h.skor > l.diterima[l.diterima.length - 1].skor);
          if (lolosSeharusnya) {
            masalah++;
            if (contoh.length < 5)
              contoh.push(
                `${h.jalur} ${h.pilihanTerdekat} skor ${h.skor.toFixed(0)} batas ${nilaiBatas(l).toFixed(0)} kursi ${l.kursi} terisi ${l.diterima.length}`,
              );
          }
        }
        if (h.diterima && !a.hasil.some((x) => x === h)) masalah++;
      }
      // hasil akhir harus 'diterima' jika ada hasil apa pun yang diterima
      if (a.hasil.some((x) => x.diterima) && !a.akhir?.diterima) {
        masalah++;
        if (contoh.length < 5)
          contoh.push(
            `akhir salah: ${a.hasil.map((x) => `${x.jalur}:${x.diterima}`).join(",")}`,
          );
      }
    }
  }
}
console.log({ cek, masalah });
console.log(contoh.join("\n"));
