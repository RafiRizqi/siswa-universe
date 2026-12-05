import { NAMA_BULAN, bulanDariMinggu, babDariMinggu } from "../engine";
import type { Sesi } from "../game/sesi";
import { bulat, labelAksi, rupiah } from "../lib/teks";
import type { AksiId } from "../engine";
import { GrafikGaris, Kembali } from "../components/ui";

// Dashboard bulanan: tren stat per bab, uang, dan hasil Tryout Akbar.
export function StatistikLayar({
  sesi,
  onKembali,
}: {
  sesi: Sesi;
  onKembali: () => void;
}) {
  const r = sesi.riwayat;
  const p = sesi.pemain;
  const perBab = new Map<number, typeof r>();
  for (const x of r)
    perBab.set(babDariMinggu(x.minggu), [
      ...(perBab.get(babDariMinggu(x.minggu)) ?? []),
      x,
    ]);
  const bulan = [...perBab.entries()].map(([bab, xs]) => {
    const akhir = xs[xs.length - 1];
    const awal = xs[0];
    const rata = (k: "stres" | "kesehatan" | "motivasi") =>
      xs.reduce((a, x) => a + x[k], 0) / xs.length;
    const t = p.tryout.filter((x) => babDariMinggu(x.minggu) === bab);
    return {
      bab,
      nama: NAMA_BULAN[bulanDariMinggu(awal.minggu)],
      naik: akhir.rata - (r[r.indexOf(awal) - 1]?.rata ?? awal.rata),
      rata: akhir.rata,
      stres: rata("stres"),
      kesehatan: rata("kesehatan"),
      motivasi: rata("motivasi"),
      uang: akhir.uang,
      tryout: t.length ? `${t[0].benar}/${t[0].total}` : "—",
    };
  });
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-24 pt-5">
      <header className="flex items-center justify-between">
        <Kembali onClick={onKembali} label="Kembali" />
        <span className="chip bg-white">Minggu {sesi.minggu}</span>
      </header>
      <h1 className="font-display text-3xl font-extrabold">
        Statistik bulanan
      </h1>
      {r.length < 2 ? (
        <p className="kartu p-4 font-bold">
          Jalani minimal dua minggu untuk melihat tren.
        </p>
      ) : (
        <>
          <section className="kartu p-4" aria-labelledby="g-akademik">
            <h2 id="g-akademik" className="font-display text-lg font-extrabold">
              Kemampuan & nilai harian
            </h2>
            <GrafikGaris
              label="Tren rata-rata subtes dan nilai harian per minggu"
              seri={[
                {
                  nama: "Rata-rata subtes",
                  warna: "#13183A",
                  data: r.map((x) => x.rata),
                },
                {
                  nama: "Nilai harian",
                  warna: "#2EC4B6",
                  data: r.map((x) => x.mapel),
                },
              ]}
            />
          </section>
          <section className="kartu p-4" aria-labelledby="g-kondisi">
            <h2 id="g-kondisi" className="font-display text-lg font-extrabold">
              Kondisi
            </h2>
            <GrafikGaris
              label="Tren stres, kesehatan, dan motivasi per minggu"
              seri={[
                {
                  nama: "Stres",
                  warna: "#FF6B57",
                  data: r.map((x) => x.stres),
                  skala: [0, 100],
                },
                {
                  nama: "Kesehatan",
                  warna: "#2EC4B6",
                  data: r.map((x) => x.kesehatan),
                  skala: [0, 100],
                },
                {
                  nama: "Motivasi",
                  warna: "#6A3FC9",
                  data: r.map((x) => x.motivasi),
                  skala: [0, 100],
                },
              ]}
            />
          </section>
          <section
            className="kartu overflow-x-auto p-4"
            aria-labelledby="t-bulan"
          >
            <h2 id="t-bulan" className="font-display text-lg font-extrabold">
              Ringkasan per bulan
            </h2>
            <table className="mt-2 w-full min-w-[320px] text-left text-sm">
              <thead>
                <tr className="text-xs text-redup">
                  <th className="py-1 font-bold">Bulan</th>
                  <th className="py-1 text-right font-bold">Subtes</th>
                  <th className="py-1 text-right font-bold">Stres</th>
                  <th className="py-1 text-right font-bold">Tryout</th>
                  <th className="py-1 text-right font-bold">Uang</th>
                </tr>
              </thead>
              <tbody>
                {bulan.map((b) => (
                  <tr key={b.bab} className="border-t-2 border-abu">
                    <td className="py-1.5 font-bold">{b.nama.slice(0, 3)}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {bulat(b.rata)}{" "}
                      <span
                        className={b.naik >= 0 ? "text-tosca" : "text-koral"}
                      >
                        {b.naik >= 0 ? "▲" : "▼"}
                        {bulat(Math.abs(b.naik))}
                      </span>
                    </td>
                    <td
                      className={`py-1.5 text-right tabular-nums ${b.stres > 70 ? "font-bold text-koral" : ""}`}
                    >
                      {bulat(b.stres)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {b.tryout}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {rupiah(b.uang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="kartu p-4" aria-labelledby="t-aksi">
            <h2 id="t-aksi" className="font-display text-lg font-extrabold">
              Kebiasaanmu
            </h2>
            <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {Object.entries(sesi.statAksi)
                .sort((a, b) => b[1] - a[1])
                .map(([id, n]) => (
                  <li
                    key={id}
                    className="flex justify-between rounded-xl bg-abu px-3 py-1.5 font-bold"
                  >
                    <span>{labelAksi(id as AksiId)}</span>
                    <span className="tabular-nums">{n}×</span>
                  </li>
                ))}
            </ul>
            <p className="mt-2 text-sm font-semibold text-redup">
              Target mingguan tercapai {sesi.statTarget}× · beruntun sekarang{" "}
              {sesi.harian.streakTarget}× · pingsan {sesi.harian.totalPingsan}×
              · soal kilat benar {sesi.harian.kilatBenar ?? 0}/
              {sesi.harian.kilatTotal ?? 0}
              {sesi.hasilHariH &&
                (sesi.hasilHariH.serah
                  ? " · UTBK Hari H diserahkan ke karakter"
                  : ` · UTBK Hari H ${sesi.hasilHariH.benar}/${sesi.hasilHariH.total} benar`)}
            </p>
            {Object.keys(sesi.statSinergi).length > 0 && (
              <p className="mt-2 text-sm font-semibold text-redup">
                Sinergi:{" "}
                {Object.entries(sesi.statSinergi)
                  .map(([k, n]) => `${k} ${n}×`)
                  .join(" · ")}
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
