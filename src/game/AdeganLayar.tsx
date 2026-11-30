import { useEffect, useRef, useState } from "react";
import { usePengaturan } from "./ui";
import { ekspresiDari, Wajah, type Ekspresi } from "./Wajah";
import {
  NAMA_BULAN,
  TOKOH,
  bulanDariMinggu,
  type Adegan,
  type Pemain,
  type Pembicara,
} from "../engine";

export function Avatar({
  siapa,
  kecil = false,
  ekspresi,
}: {
  siapa: Pembicara;
  kecil?: boolean;
  ekspresi?: Ekspresi;
}) {
  return (
    <Wajah
      siapa={siapa}
      ekspresi={ekspresi}
      className={`shrink-0 ${kecil ? "size-9" : "size-12"}`}
    />
  );
}

// Adegan cerita bergaya visual novel: kartu judul bab (jika pembuka), dialog bertahap, lalu pilihan.
// Teks muncul huruf demi huruf sesuai pengaturan kecepatan; ketuk untuk menampilkan semuanya.
function TeksBerjalan({ teks }: { teks: string }) {
  const { kecepatanTeks } = usePengaturan();
  const jeda = { instan: 0, cepat: 12, normal: 28, lambat: 50 }[kecepatanTeks];
  const [n, setN] = useState(jeda ? 0 : teks.length);
  useEffect(() => {
    if (!jeda || n >= teks.length) return;
    const t = setTimeout(() => setN((x) => Math.min(teks.length, x + 2)), jeda);
    return () => clearTimeout(t);
  }, [n, jeda, teks.length]);
  return (
    <span onClick={() => setN(teks.length)}>
      <span aria-hidden>{teks.slice(0, n)}</span>
      <span className="sr-only">{teks}</span>
    </span>
  );
}

export function AdeganLayar({
  adegan,
  pemain,
  onPilih,
  sudahDibaca = false,
}: {
  adegan: Adegan;
  pemain: Pemain;
  onPilih: (idx: number) => void;
  sudahDibaca?: boolean;
}) {
  const baris = adegan.baris(pemain);
  const [kartuBab, setKartuBab] = useState(!!adegan.judulBab);
  const [tampil, setTampil] = useState(1);
  const semua = tampil >= baris.length;
  const ujung = useRef<HTMLLIElement>(null);
  useEffect(() => {
    ujung.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [tampil]);

  if (kartuBab)
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-navy px-6 text-center text-white"
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-bab"
      >
        <div className="anim-pop flex max-w-sm flex-col items-center gap-3">
          <p className="text-sm font-extrabold tracking-[0.3em] text-kuning">
            {pemain.flags.alumni ? "GAP YEAR" : `BAB ${adegan.bab}`} ·{" "}
            {NAMA_BULAN[bulanDariMinggu(adegan.minggu)].toUpperCase()}
          </p>
          <h2
            id="judul-bab"
            className="font-display text-4xl font-extrabold leading-tight"
            style={{ textShadow: "3px 3px 0 #FF6B57" }}
          >
            {adegan.judulBab}
          </h2>
          <button
            type="button"
            className="tombol mt-4 bg-kuning text-navy"
            onClick={() => setKartuBab(false)}
          >
            Mulai bab
          </button>
        </div>
      </div>
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-adegan"
    >
      <div
        className="anim-naik flex max-h-[94dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-3xl border-[3px] border-b-0 border-navy p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        style={{
          backgroundColor: "#FFF3C4",
          backgroundImage:
            "radial-gradient(rgba(19,24,58,0.09) 1.2px, transparent 1.3px)",
          backgroundSize: "9px 9px",
        }}
      >
        <p className="flex items-center justify-between gap-2 text-xs font-extrabold tracking-wider text-redup">
          <span className="rounded-full bg-navy px-2.5 py-1 text-kuning">
            {adegan.id.startsWith("x_") || adegan.id.startsWith("k_")
              ? "KEJADIAN"
              : `BAB ${adegan.bab} · CERITA`}
          </span>
          {sudahDibaca && !semua && (
            <button
              type="button"
              className="rounded-full border-2 border-navy bg-white px-2.5 py-1 text-[11px] tracking-normal text-navy"
              onClick={() => setTampil(baris.length)}
            >
              Lewati (sudah dibaca) ⏭
            </button>
          )}
        </p>
        <h2
          id="judul-adegan"
          className="mt-2 w-fit -rotate-1 rounded-lg border-[3px] border-navy bg-white px-3 py-1 font-display text-2xl font-extrabold uppercase leading-tight shadow-[4px_4px_0_var(--color-navy)]"
        >
          {adegan.judul}
        </h2>
        <ol className="mt-4 flex flex-col gap-3" aria-live="polite">
          {baris.slice(0, tampil).map((b, i) => {
            const terakhir = i === tampil - 1 && !sudahDibaca;
            const isi = terakhir ? <TeksBerjalan teks={b.teks} /> : b.teks;
            if (b.siapa === "narasi")
              return (
                <li
                  key={i}
                  className={`anim-pop rounded-md border-[3px] border-navy bg-kuning px-3 py-2 text-sm font-bold italic shadow-[3px_3px_0_var(--color-navy)] ${i % 2 ? "rotate-[0.6deg]" : "-rotate-[0.6deg]"}`}
                >
                  {isi}
                </li>
              );
            const kanan = i % 2 === 1;
            const e = ekspresiDari(b.teks);
            return (
              <li
                key={i}
                className={`anim-pop flex items-end gap-2 rounded-xl border-[3px] border-navy bg-white p-2.5 shadow-[3px_3px_0_var(--color-navy)] ${kanan ? "flex-row-reverse rotate-[0.5deg]" : "-rotate-[0.5deg]"}`}
              >
                <span className="relative shrink-0">
                  <Avatar siapa={b.siapa} ekspresi={e} />
                  {e === "kaget" && (
                    <span className="absolute -right-2 -top-2 rounded-full border-2 border-navy bg-koral px-1 font-display text-xs font-extrabold text-white">
                      !?
                    </span>
                  )}
                </span>
                <div
                  className={`relative min-w-0 flex-1 rounded-2xl border-[3px] border-navy px-3 py-2 ${kanan ? "rounded-br-sm" : "rounded-bl-sm"}`}
                  style={{ background: "#FFFFFF" }}
                >
                  <p
                    className="text-xs font-extrabold"
                    style={{
                      color:
                        TOKOH[b.siapa].warna === "#E8A33D"
                          ? "#9A6410"
                          : TOKOH[b.siapa].warna,
                    }}
                  >
                    {TOKOH[b.siapa].nama}
                  </p>
                  <p className="text-[15px] font-semibold leading-snug">
                    {isi}
                  </p>
                </div>
              </li>
            );
          })}
          <li ref={ujung} aria-hidden className="h-0" />
        </ol>
        {!semua ? (
          <button
            type="button"
            className="tombol mt-5 w-full"
            onClick={() => setTampil(tampil + 1)}
          >
            Lanjut
          </button>
        ) : (
          <div className="mt-5 flex flex-col gap-2">
            <p className="text-xs font-extrabold tracking-wider text-redup">
              APA YANG KAMU LAKUKAN?
            </p>
            {adegan.opsi.map((o, i) => {
              const boleh = !o.syarat || o.syarat(pemain);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!boleh}
                  onClick={() => onPilih(i)}
                  className="rounded-2xl border-[3px] border-navy bg-white px-4 py-3 text-left font-bold shadow-[3px_3px_0_var(--color-navy)] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:shadow-none"
                >
                  {o.label}
                  {!boleh && o.alasan && (
                    <span className="block text-sm font-semibold text-redup">
                      {o.alasan}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
