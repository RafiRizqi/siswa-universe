// Kalibrasi label peluang (Aman/Bersaing/Berisiko) vs hasil nyata di SNBT.
import {
  Angkatan,
  buatAgen,
  buatAgenBot,
  buatKatalog,
  DEFAULT_CONFIG,
  nilaiBatas,
  Rng,
  type Agen,
  type InfoPilih,
  type StatAngkatan,
} from "../../src/engine/index";
const kat = buatKatalog();
type Rek = { label: string; lolos: boolean };
const rek: Rek[] = [];
for (const seed of [1, 2, 3]) {
  let lalu: StatAngkatan | undefined;
  for (let i = 0; i < 2; i++) {
    const rng = new Rng(seed * 31 + i);
    const agen: Agen[] = [];
    const catatan = new Map<string, { pid: string; label: string }[]>();
    for (let k = 0; k < 600; k++) {
      const a = buatAgenBot(kat, DEFAULT_CONFIG, rng, k);
      const asli = a.kebijakan;
      a.kebijakan = {
        ...asli,
        rencana: asli.rencana.bind(asli),
        pilihEvent: asli.pilihEvent.bind(asli),
        jawabTryout: asli.jawabTryout?.bind(asli),
        pilih: (p, info: InfoPilih) => {
          const ids = asli.pilih(p, info);
          if (info.jalur === "SNBT")
            catatan.set(
              p.id,
              ids.map((pid) => {
                const m =
                  info.persentilDiri(pid) - info.perkiraanBatasPersentil(pid);
                return {
                  pid,
                  label:
                    m >= 0.05 ? "Aman" : m >= -0.03 ? "Bersaing" : "Berisiko",
                };
              }),
            );
          return ids;
        },
      };
      agen.push(a);
    }
    const ang = new Angkatan(kat, DEFAULT_CONFIG, agen, lalu);
    ang.jalankanSampaiSelesai();
    if (i === 1) {
      const lap = ang.laporan.SNBT!;
      for (const a of ang.agen)
        for (const c of catatan.get(a.pemain.id) ?? []) {
          const l = lap.get(c.pid);
          if (!l) continue;
          const skor = ang.skorProdi(a.pemain, c.pid, "SNBT");
          rek.push({ label: c.label, lolos: skor >= nilaiBatas(l) });
        }
    }
    lalu = ang.statistik();
  }
}
for (const lb of ["Aman", "Bersaing", "Berisiko"]) {
  const x = rek.filter((r) => r.label === lb);
  console.log(
    lb.padEnd(9),
    "n=",
    x.length,
    " skor ≥ nilai batas:",
    ((x.filter((r) => r.lolos).length / Math.max(1, x.length)) * 100).toFixed(
      1,
    ) + "%",
  );
}
void buatAgen;
