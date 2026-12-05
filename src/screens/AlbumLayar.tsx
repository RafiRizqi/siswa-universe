// Album SMA: kumpulan foto kenangan dari semua run.
import { useEffect, useRef } from "react";
import { Avatar } from "../components/Wajah";
import { ALBUM, type FotoAlbum } from "../game/album";
import { Panggung } from "../components/Panggung";
import { Kembali } from "../components/ui";

export function Polaroid({
  foto,
  terbuka,
  miring = 0,
  gaya,
}: {
  foto: FotoAlbum;
  terbuka: boolean;
  miring?: number;
  gaya: { seragam?: string[]; aksesori?: string };
}) {
  const bingkaiRef = useRef<HTMLDivElement>(null);
  const panggungRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!terbuka) return;
    const wadah = bingkaiRef.current;
    const isi = panggungRef.current;
    if (!wadah || !isi) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        isi.style.setProperty("--skala", String(entry.contentRect.width / 358));
      }
    });
    ro.observe(wadah);
    return () => ro.disconnect();
  }, [terbuka]);

  return (
    <figure
      className="rounded-sm bg-white p-1.5 pb-2 shadow-[3px_4px_0_rgba(19,24,58,0.35)] ring-1 ring-navy/20"
      style={{
        transform: `rotate(${miring}deg)`,
        contentVisibility: "auto",
        containIntrinsicSize: "auto 180px",
      }}
    >
      <div
        ref={bingkaiRef}
        className="relative aspect-[358/224] w-full overflow-hidden bg-abu"
      >
        {terbuka ? (
          <div
            ref={panggungRef}
            className="pointer-events-none absolute left-0 top-0 origin-top-left"
            style={{
              width: 358,
              transform: "scale(var(--skala, 0.45))",
            }}
          >
            <Panggung
              fase={foto.fase}
              giliran={foto.fase === "pagi" ? 1 : foto.fase === "sore" ? 4 : 6}
              tempat={foto.tempat}
              judul=""
              poseDiam={foto.pose}
              adegan={null}
              gaya={gaya}
              cuaca={{ hujan: !!foto.hujan, matiLampu: !!foto.gelap }}
              foto
            />
          </div>
        ) : (
          <div className="grid h-full place-items-center text-3xl font-extrabold text-navy/25">
            ?
          </div>
        )}
        {terbuka && foto.tokoh && (
          <span className="absolute bottom-1 right-1">
            <Avatar siapa={foto.tokoh} kecil />
          </span>
        )}
      </div>
      <figcaption className="mt-1.5 px-0.5 text-center font-display text-[13px] font-extrabold leading-tight">
        {terbuka ? foto.judul : "???"}
        {!terbuka && (
          <span className="mt-0.5 block font-sans text-[10px] font-semibold text-redup">
            {foto.petunjuk}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

export function AlbumLayar({
  album,
  gaya,
  onKembali,
}: {
  album: Record<string, string>;
  gaya: { seragam?: string[]; aksesori?: string };
  onKembali: () => void;
}) {
  const jumlah = ALBUM.filter((f) => album[f.id]).length;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-12 pt-6">
      <header className="flex items-center justify-between">
        <Kembali onClick={onKembali} label="Beranda" />
        <span className="chip bg-white">
          {jumlah}/{ALBUM.length} foto
        </span>
      </header>
      <section>
        <h1 className="font-display text-4xl font-extrabold leading-tight">
          Album SMA
        </h1>
        <p className="mt-1 font-semibold text-redup">
          Kenangan dari setiap perjalanan kelas 12. Foto baru masuk album saat
          sebuah run selesai.
        </p>
      </section>
      <div
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-3xl border-[3px] border-navy p-4"
        style={{
          background: "#E9D3B5",
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(19,24,58,0.04) 0 2px, transparent 2px 6px)",
        }}
      >
        {ALBUM.map((f, i) => (
          <Polaroid
            key={f.id}
            foto={f}
            terbuka={!!album[f.id]}
            miring={[-2, 1.5, -1, 2, 1, -1.5][i % 6]}
            gaya={gaya}
          />
        ))}
      </div>
    </main>
  );
}
