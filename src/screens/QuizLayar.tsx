import { useState } from "react";
import { SUBTES_NAMA, type Soal } from "../engine";
import { bunyi } from "../lib/suara";

const HURUF = ["A", "B", "C", "D", "E"];

export function QuizLayar({
  no,
  soal,
  onSelesai,
}: {
  no: number;
  soal: Soal[];
  onSelesai: (jawaban: (number | null)[]) => void;
}) {
  const [i, setI] = useState(0);
  const [jawaban, setJawaban] = useState<(number | null)[]>(() =>
    soal.map(() => null),
  );
  const [ringkas, setRingkas] = useState(false);
  const q = soal[i];
  const dipilih = jawaban[i];
  const sudah = dipilih !== null;
  const benar = jawaban.filter((j, k) => j === soal[k].kunci).length;

  const pilih = (idx: number) => {
    if (sudah) return;
    const x = [...jawaban];
    x[i] = idx;
    setJawaban(x);
    bunyi(idx === q.kunci ? "sukses" : "gagal");
  };

  if (ringkas)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-6">
        <p className="text-sm font-extrabold tracking-wider text-redup">
          TRYOUT AKBAR #{no}
        </p>
        <h1 className="font-display text-4xl font-extrabold">
          {benar} dari {soal.length} benar
        </h1>
        <p className="font-semibold text-redup">
          Jawaban benar menaikkan kemampuan subtes itu lebih banyak. Jawaban
          salah tetap memberi sedikit kenaikan dari pembahasan.
          {benar === soal.length && " Skor sempurna juga menambah motivasi!"}
        </p>
        <ul className="flex flex-col gap-2">
          {soal.map((s, k) => {
            const ok = jawaban[k] === s.kunci;
            return (
              <li
                key={s.id}
                className={`flex items-center justify-between rounded-2xl border-[3px] border-navy px-4 py-3 font-bold ${ok ? "bg-tosca-muda" : "bg-koral-muda"}`}
              >
                <span>
                  {s.subtes}
                  <span className="block text-sm font-semibold text-redup">
                    {SUBTES_NAMA[s.subtes]}
                  </span>
                </span>
                <span>{ok ? "Benar" : "Salah"}</span>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="tombol w-full"
          onClick={() => onSelesai(jawaban)}
        >
          Lihat laporan minggu ini
        </button>
      </main>
    );

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-6">
      <header className="flex items-center justify-between">
        <span className="chip bg-navy text-kuning">TRYOUT AKBAR #{no}</span>
        <span className="chip bg-white">
          Soal {i + 1}/{soal.length}
        </span>
      </header>
      <div
        className="h-3 overflow-hidden rounded-full border-2 border-navy bg-white"
        aria-hidden="true"
      >
        <div
          className="h-full w-full origin-left bg-navy transition-transform"
          style={{
            transform: `scaleX(${(i + (sudah ? 1 : 0)) / Math.max(1, soal.length)})`,
          }}
        />
      </div>

      <section className="kartu p-5" aria-labelledby="teks-soal">
        <p className="flex flex-wrap items-center justify-between gap-1 text-xs font-extrabold tracking-wider text-redup">
          <span>
            {q.subtes} · {SUBTES_NAMA[q.subtes].toUpperCase()}
          </span>
          {q.tingkat && (
            <span
              className={`rounded-full border-2 border-navy px-2 py-0.5 tracking-normal text-navy ${q.tingkat === 3 ? "bg-koral-muda" : q.tingkat === 2 ? "bg-kuning-muda" : "bg-tosca-muda"}`}
            >
              {["", "Dasar", "Menengah", "Sulit"][q.tingkat]} · menyesuaikan
              kemampuanmu
            </span>
          )}
        </p>
        <h1
          id="teks-soal"
          className="mt-2 whitespace-pre-line text-lg font-bold leading-snug"
        >
          {q.teks}
        </h1>
        <div
          className="mt-4 flex flex-col gap-2"
          role="radiogroup"
          aria-label="Pilihan jawaban"
        >
          {q.opsi.map((o, k) => {
            const kunci = k === q.kunci;
            const pilihan = k === dipilih;
            const warna = !sudah
              ? "bg-white"
              : kunci
                ? "bg-tosca"
                : pilihan
                  ? "bg-koral"
                  : "bg-white opacity-60";
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={pilihan}
                disabled={sudah}
                onClick={() => pilih(k)}
                className={`flex items-start gap-3 rounded-2xl border-[3px] border-navy px-4 py-3 text-left font-semibold ${warna}`}
              >
                <span className="font-display font-extrabold">{HURUF[k]}</span>
                <span className="flex-1">{o}</span>
              </button>
            );
          })}
        </div>
      </section>

      {sudah && (
        <section
          className={`anim-pop rounded-3xl border-[3px] border-navy p-4 ${dipilih === q.kunci ? "bg-tosca-muda" : "anim-getar bg-koral-muda"}`}
          aria-live="polite"
        >
          <p className="font-display text-xl font-extrabold">
            {dipilih === q.kunci
              ? "Benar!"
              : `Kurang tepat. Jawabannya ${HURUF[q.kunci]}.`}
          </p>
          <p className="mt-1 text-sm font-semibold">{q.bahas}</p>
        </section>
      )}

      <button
        type="button"
        className="tombol w-full"
        disabled={!sudah}
        onClick={() => {
          if (i + 1 < soal.length) setI(i + 1);
          else setRingkas(true);
          window.scrollTo(0, 0);
        }}
      >
        {i + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil tryout"}
      </button>
    </main>
  );
}
