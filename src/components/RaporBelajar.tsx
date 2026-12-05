// Kartu Rapor Belajar Nyata (layar akhir): akurasi jawabanmu sendiri per subtes + rencana 14 hari.
import { useMemo, useState } from "react";
import { SUBTES_NAMA } from "../engine";
import {
  diagnosisNyata,
  MIN_SOAL_PER_SUBTES,
  rencana14Hari,
  SARAN,
} from "../game/belajar";
import { salinTeks } from "../game/kelas";
import type { Sesi } from "../game/sesi";

export function RaporBelajar({ sesi }: { sesi: Sesi }) {
  const d = useMemo(() => diagnosisNyata(sesi), [sesi]);
  const [pesan, setPesan] = useState<string | null>(null);
  const rencana = rencana14Hari(d.lemah);
  return (
    <section className="kartu p-4" aria-labelledby="judul-belajar">
      <h2 id="judul-belajar" className="font-display text-lg font-extrabold">
        🧠 Rapor Belajar Nyata
      </h2>
      <p className="text-xs font-semibold text-redup">
        Dari {d.total} soal yang kamu jawab sendiri (soal kilat, tryout, Hari
        H), bukan kemampuan karakter. Pakai ini untuk persiapan UTBK sungguhan.
      </p>
      {d.total < 6 ? (
        <p className="mt-3 rounded-2xl bg-abu p-3 text-sm font-semibold">
          Datanya belum cukup. Jawab lebih banyak soal kilat dan tryout di run
          berikutnya agar diagnosis lebih akurat.
        </p>
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-1.5">
            {d.per.map((x) => (
              <li
                key={x.k}
                className="grid grid-cols-[2.6rem_1fr_3.6rem] items-center gap-2 text-sm"
              >
                <span className="font-extrabold">{x.k}</span>
                <span className="h-3 overflow-hidden rounded-full border-2 border-navy bg-abu">
                  {x.akurasi !== null && (
                    <span
                      className={`block h-full ${x.akurasi >= 0.7 ? "bg-tosca" : x.akurasi >= 0.45 ? "bg-kuning" : "bg-koral"}`}
                      style={{ width: `${Math.max(4, x.akurasi * 100)}%` }}
                    />
                  )}
                </span>
                <span className="text-right text-xs font-bold tabular-nums">
                  {x.akurasi === null
                    ? x.total
                      ? `${x.benar}/${x.total}`
                      : "–"
                    : `${Math.round(x.akurasi * 100)}% · ${x.total}`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11px] font-semibold text-redup">
            Persentase muncul bila sudah ada minimal {MIN_SOAL_PER_SUBTES} soal
            di subtes itu.
          </p>
          {d.kuat.length > 0 && (
            <p className="mt-3 text-sm font-semibold">
              💪 Kekuatanmu:{" "}
              <b>{d.kuat.map((k) => SUBTES_NAMA[k]).join(" dan ")}</b>.
            </p>
          )}
          {d.lemah.length > 0 ? (
            <div className="mt-2 flex flex-col gap-2">
              {d.lemah.map((k) => (
                <div key={k} className="rounded-2xl bg-koral-muda p-3 text-sm">
                  <p className="font-extrabold">
                    Perlu diperkuat: {k} · {SUBTES_NAMA[k]}
                  </p>
                  <p className="mt-0.5 font-semibold">
                    Fokus: {SARAN[k].fokus}.
                  </p>
                  <p className="mt-0.5 font-semibold">{SARAN[k].latihan}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 rounded-2xl bg-tosca-muda p-3 text-sm font-semibold">
              Akurasimu sudah merata di atas 75%. Pertahankan dengan tryout
              mandiri rutin.
            </p>
          )}
          <details className="mt-3 rounded-2xl border-2 border-navy bg-white p-3">
            <summary className="cursor-pointer text-sm font-extrabold">
              Rencana belajar 14 hari
            </summary>
            <ol className="mt-2 flex flex-col gap-1.5 text-sm font-semibold">
              {rencana.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ol>
            <button
              type="button"
              className="tombol-sekunder mt-3 w-full text-sm"
              onClick={async () =>
                setPesan(
                  (await salinTeks(
                    `Rencana belajar 14 hari (Siswa Verse)\n${rencana.join("\n")}`,
                  ))
                    ? "Rencana tersalin."
                    : "Tidak bisa menyalin otomatis di perangkat ini.",
                )
              }
            >
              Salin rencana
            </button>
            {pesan && (
              <p className="mt-2 text-xs font-bold" role="status">
                {pesan}
              </p>
            )}
          </details>
        </>
      )}
    </section>
  );
}
