// UTBK Hari H: pemain mengerjakan sendiri 14 soal (2 per subtes) seperti ujian berbasis komputer.
// 30% skor UTBK ditentukan jawaban ini; sisanya dari kemampuan karakter.
import { useEffect, useRef, useState } from "react";
import {
  akurasiHariH,
  PORSI_HARI_H,
  SUBTES,
  SUBTES_NAMA,
  type Soal,
  type Subtes,
} from "../engine";
import { bunyi } from "../lib/suara";

const HURUF = ["A", "B", "C", "D", "E"];
export const DETIK_PER_SOAL = 60;

function faktor(acc: number) {
  return 1 - PORSI_HARI_H + PORSI_HARI_H * (0.5 + acc);
}
function persen(f: number) {
  const d = Math.round((f - 1) * 100);
  return d === 0 ? "±0%" : `${d > 0 ? "+" : "−"}${Math.abs(d)}%`;
}

export function HariHLayar({
  soal,
  nama,
  onSelesai,
}: {
  soal: Soal[];
  nama: string;
  onSelesai: (jawaban: (number | null)[] | null) => void;
}) {
  const [tahap, setTahap] = useState<"intro" | "ujian" | "hasil">("intro");
  const [i, setI] = useState(0);
  const [jawaban, setJawaban] = useState<(number | null)[]>(() =>
    soal.map(() => null),
  );
  const [yakin, setYakin] = useState(false);
  const total = soal.length * DETIK_PER_SOAL;
  const batas = useRef(0);
  const [sisa, setSisa] = useState(total);

  // hitung mundur berbasis jam dinding (tetap akurat walau tab sempat tertunda)
  useEffect(() => {
    if (tahap !== "ujian") return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((batas.current - Date.now()) / 1000));
      setSisa(s);
      if (s === 0) {
        clearInterval(t);
        bunyi("gagal");
        setTahap("hasil");
      }
    }, 250);
    return () => clearInterval(t);
  }, [tahap]);

  if (tahap === "intro")
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-8">
        <span className="chip w-fit bg-navy text-kuning">
          UTBK-SNBT · Hari H
        </span>
        <h1 className="font-display text-4xl font-extrabold leading-tight">
          Hari ini kamu yang mengerjakan.
        </h1>
        <p className="font-semibold text-redup">
          Setahun persiapan {nama.split(" ")[0]} bermuara di ruangan ini.
          Kerjakan {soal.length} soal ({soal.length / SUBTES.length} per subtes)
          dalam {Math.round(total / 60)} menit.
        </p>
        <section className="kartu flex flex-col gap-2 p-4 text-sm font-semibold">
          <p className="font-display text-lg font-extrabold">
            Bagaimana skormu dihitung
          </p>
          <p>
            {Math.round((1 - PORSI_HARI_H) * 100)}% dari kemampuan karaktermu,{" "}
            {Math.round(PORSI_HARI_H * 100)}% dari jawabanmu sendiri, per
            subtes:
          </p>
          <ul className="flex flex-col gap-1">
            <li>✅ Semua benar: skor subtes itu {persen(faktor(1))}</li>
            <li>➖ Setengah benar: sama dengan kemampuan karakter</li>
            <li>❌ Semua salah: {persen(faktor(0))}</li>
          </ul>
          <p className="text-redup">
            Seperti ujian sungguhan, jawaban benar/salah baru terlihat setelah
            selesai. Jawaban boleh diubah sebelum waktu habis.
          </p>
        </section>
        <button
          type="button"
          className="tombol w-full"
          onClick={() => {
            batas.current = Date.now() + total * 1000;
            setSisa(total);
            setTahap("ujian");
            bunyi("klik");
          }}
        >
          Mulai mengerjakan
        </button>
        <button
          type="button"
          className="tombol-sekunder w-full"
          onClick={() => onSelesai(null)}
        >
          Serahkan ke kemampuan karakter
        </button>
        <p className="text-center text-xs font-semibold text-redup">
          Diserahkan = skor 100% dari kemampuan karakter, tanpa bonus atau
          potongan.
        </p>
      </main>
    );

  if (tahap === "hasil") {
    const akurasi = akurasiHariH(soal, jawaban);
    const benar = soal.filter((q, k) => jawaban[k] === q.kunci).length;
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-8">
        <span className="chip w-fit bg-navy text-kuning">UTBK selesai</span>
        <h1 className="font-display text-4xl font-extrabold">
          {benar} dari {soal.length} benar
        </h1>
        <p className="font-semibold text-redup">
          Pengaruh jawabanmu pada skor tiap subtes. Skor akhir UTBK muncul di
          laporan minggu ini.
        </p>
        <ul className="grid grid-cols-2 gap-2">
          {SUBTES.map((k: Subtes) => {
            const f = faktor(akurasi[k]);
            return (
              <li
                key={k}
                className={`flex items-center justify-between rounded-2xl border-[3px] border-navy px-3 py-2 font-bold ${f > 1 ? "bg-tosca-muda" : f < 1 ? "bg-koral-muda" : "bg-white"}`}
              >
                <span>
                  {k}
                  <span className="block text-[11px] font-semibold text-redup">
                    {Math.round(
                      akurasi[k] * soal.filter((q) => q.subtes === k).length,
                    )}
                    /{soal.filter((q) => q.subtes === k).length} benar
                  </span>
                </span>
                <span className="tabular-nums">{persen(f)}</span>
              </li>
            );
          })}
        </ul>
        <details className="kartu p-4">
          <summary className="cursor-pointer font-bold">
            Lihat pembahasan
          </summary>
          <ol className="mt-3 flex flex-col gap-3 text-sm">
            {soal.map((q, k) => {
              const ok = jawaban[k] === q.kunci;
              return (
                <li
                  key={q.id}
                  className="border-t-2 border-dashed border-navy/15 pt-3"
                >
                  <p className="font-extrabold">
                    {k + 1}. {q.subtes} ·{" "}
                    {ok
                      ? "✅ Benar"
                      : jawaban[k] === null
                        ? "⏭️ Kosong"
                        : "❌ Salah"}
                  </p>
                  <p className="mt-1 whitespace-pre-line font-semibold">
                    {q.teks}
                  </p>
                  <p className="mt-1 font-bold text-tosca-tua">
                    Jawaban: {HURUF[q.kunci]}. {q.opsi[q.kunci]}
                  </p>
                  {q.bahas && <p className="mt-1 text-redup">{q.bahas}</p>}
                </li>
              );
            })}
          </ol>
        </details>
        <button
          type="button"
          className="tombol w-full"
          onClick={() => onSelesai(jawaban)}
        >
          Lanjut ke laporan
        </button>
      </main>
    );
  }

  const q = soal[i];
  const kosong = jawaban.filter((j) => j === null).length;
  const mm = Math.floor(sisa / 60);
  const ss = String(sisa % 60).padStart(2, "0");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 px-4 pb-10 pt-5">
      <header className="flex items-center justify-between">
        <span className="chip bg-navy text-kuning">
          Soal {i + 1}/{soal.length}
        </span>
        <span
          className={`chip tabular-nums ${sisa <= 60 ? "anim-getar bg-koral text-white" : "bg-white"}`}
          role="timer"
          aria-label={`Sisa waktu ${mm} menit ${ss} detik`}
        >
          ⏱️ {mm}:{ss}
        </span>
      </header>
      <nav className="grid grid-cols-7 gap-1.5" aria-label="Nomor soal">
        {soal.map((s, k) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setI(k)}
            aria-current={k === i}
            aria-label={`Soal ${k + 1}${jawaban[k] !== null ? ", sudah dijawab" : ""}`}
            className={`h-8 rounded-lg border-2 border-navy text-xs font-extrabold ${k === i ? "bg-navy text-kuning" : jawaban[k] !== null ? "bg-tosca-muda" : "bg-white"}`}
          >
            {k + 1}
          </button>
        ))}
      </nav>
      <section className="kartu p-4" aria-labelledby="teks-hari-h">
        <p className="text-xs font-extrabold tracking-wider text-redup">
          {q.subtes} · {SUBTES_NAMA[q.subtes].toUpperCase()}
        </p>
        <h1
          id="teks-hari-h"
          className="mt-2 whitespace-pre-line text-[17px] font-bold leading-snug"
        >
          {q.teks}
        </h1>
        <div
          className="mt-3 flex flex-col gap-2"
          role="radiogroup"
          aria-label="Pilihan jawaban"
        >
          {q.opsi.map((o, k) => {
            const dipilih = jawaban[i] === k;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={dipilih}
                onClick={() => {
                  const x = [...jawaban];
                  x[i] = dipilih ? null : k;
                  setJawaban(x);
                  setYakin(false);
                }}
                className={`flex items-start gap-3 rounded-2xl border-[3px] border-navy px-4 py-2.5 text-left font-semibold ${dipilih ? "bg-kuning" : "bg-white"}`}
              >
                <span className="font-display font-extrabold">{HURUF[k]}</span>
                <span className="flex-1">{o}</span>
              </button>
            );
          })}
        </div>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="tombol-sekunder"
          disabled={i === 0}
          onClick={() => setI(i - 1)}
        >
          Sebelumnya
        </button>
        {i + 1 < soal.length ? (
          <button type="button" className="tombol" onClick={() => setI(i + 1)}>
            Berikutnya
          </button>
        ) : (
          <button
            type="button"
            className="tombol"
            onClick={() => {
              if (kosong > 0 && !yakin) {
                setYakin(true);
                return;
              }
              setTahap("hasil");
              bunyi("sukses");
            }}
          >
            {kosong > 0 && yakin ? "Ya, kumpulkan" : "Kumpulkan"}
          </button>
        )}
      </div>
      {yakin && kosong > 0 && (
        <p
          className="anim-pop rounded-2xl bg-koral-muda p-3 text-sm font-bold"
          role="alert"
        >
          Masih ada {kosong} soal kosong. Ketuk "Ya, kumpulkan" untuk tetap
          mengumpulkan, atau isi dulu lewat nomor soal di atas.
        </p>
      )}
    </main>
  );
}
