import { useState } from "react";
import {
  bonusItem,
  deskripsiBonus,
  NAMA_SLOT,
  NAMA_TIER,
  PELUANG_TIER,
  PITY,
  type HasilTarik,
  type TierAlat,
} from "../engine";
import { Ikon, WARNA_TIER } from "../components/Ikon";
import { Kepala } from "../components/ui";
import {
  NAMA_KATEGORI_KOSMETIK,
  PELUANG_KOSMETIK,
  type HasilKosmetik,
} from "../game/meta";
import { sisaPity, tarik, tarikKos, type Profil } from "../game/profil";
import { bunyi } from "../lib/suara";

const WARNA_LANGKA: Record<number, string> = {
  1: "bg-abu",
  2: "bg-tosca-muda",
  3: "bg-biru-muda",
  4: "bg-ungu-muda",
  5: "bg-kuning",
};
const NAMA_LANGKA: Record<number, string> = {
  1: "Biasa",
  2: "Bagus",
  3: "Langka",
  4: "Epik",
  5: "Legendaris",
};

export function Gacha({
  profil,
  setProfil,
  onKembali,
}: {
  profil: Profil;
  setProfil: (p: Profil) => void;
  onKembali: () => void;
}) {
  const [banner, setBanner] = useState<"alat" | "kosmetik">("alat");
  const [hasil, setHasil] = useState<HasilTarik[]>([]);
  const [hasilKos, setHasilKos] = useState<HasilKosmetik[]>([]);
  const [putaran, setPutaran] = useState(0);
  const jumlah10 = Math.min(10, profil.tiket);

  const lakukan = (n: number) => {
    if (banner === "alat") {
      const r = tarik(profil, n);
      setProfil(r.profil);
      setHasil(r.hasil);
      setHasilKos([]);
      bunyi(r.hasil.some((h) => h.item.tier >= 4) ? "meriah" : "koin");
    } else {
      const r = tarikKos(profil, n);
      setProfil(r.profil);
      setHasilKos(r.hasil);
      setHasil([]);
      bunyi(r.hasil.some((h) => h.item.langka >= 4) ? "meriah" : "koin");
    }
    setPutaran((x) => x + 1);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-5">
      <Kepala
        judul={banner === "alat" ? "Gacha perlengkapan" : "Gacha kosmetik"}
        onKembali={onKembali}
        kanan={
          <span className="chip bg-white">
            <Ikon nama="tiket" className="mr-1 size-4" /> {profil.tiket} tiket
          </span>
        }
      />
      <div
        className="grid grid-cols-2 gap-2"
        role="tablist"
        aria-label="Pilih banner"
      >
        {(
          [
            ["alat", "Perlengkapan", "Bonus stat kecil"],
            ["kosmetik", "Kosmetik", "Gaya saja, tanpa stat"],
          ] as const
        ).map(([v, l, k]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={banner === v}
            onClick={() => setBanner(v)}
            className={`flex min-h-14 flex-col items-center justify-center rounded-2xl border-[3px] border-navy ${banner === v ? "bg-navy text-kuning" : "bg-white"}`}
          >
            <span className="font-display font-extrabold">{l}</span>
            <span className="text-xs font-bold opacity-80">{k}</span>
          </button>
        ))}
      </div>
      <p className="text-sm font-semibold">
        Tiket didapat dari menyelesaikan run, achievement, tantangan, dan
        milestone koleksi. Tiket tidak bisa dibeli.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="tombol"
          disabled={profil.tiket < 1}
          onClick={() => lakukan(1)}
        >
          Tarik 1
        </button>
        <button
          type="button"
          className="tombol"
          disabled={profil.tiket < 2}
          onClick={() => lakukan(jumlah10)}
        >
          Tarik {jumlah10 >= 2 ? jumlah10 : 10}
        </button>
      </div>
      <p className="rounded-2xl bg-white/70 p-3 text-center text-sm font-bold">
        {banner === "alat"
          ? `Jaminan Epik atau Legendaris dalam ${sisaPity(profil)} tarikan lagi`
          : `Kosmetik dimiliki ${profil.kosmetik.length} · pecahan ${profil.pecahan}/3 (duplikat jadi pecahan, 3 pecahan = 1 tiket)`}
      </p>

      {hasilKos.length > 0 && (
        <section
          aria-live="polite"
          aria-label="Hasil tarikan kosmetik"
          className="grid grid-cols-2 gap-3"
        >
          {hasilKos.map((h, i) => (
            <article
              key={`${putaran}-${i}`}
              className={`anim-pop flex flex-col gap-1 rounded-2xl border-[3px] border-navy p-3 shadow-[4px_4px_0_var(--color-navy)] ${WARNA_LANGKA[h.item.langka]} ${h.item.langka >= 4 ? "anim-kilau" : ""}`}
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <span className="text-[11px] font-extrabold tracking-wider">
                {NAMA_LANGKA[h.item.langka].toUpperCase()} ·{" "}
                {NAMA_KATEGORI_KOSMETIK[h.item.kategori]}
              </span>
              <span className="font-bold leading-tight">{h.item.nama}</span>
              {h.item.warna && (
                <span className="flex gap-1" aria-hidden>
                  {h.item.warna.map((w) => (
                    <span
                      key={w}
                      className="size-4 rounded-full border-2 border-navy"
                      style={{ background: w }}
                    />
                  ))}
                </span>
              )}
              <span className="text-xs font-semibold">
                {h.duplikat
                  ? "Duplikat → +1 pecahan"
                  : "Baru! Pakai di Profil → Lemari"}
              </span>
            </article>
          ))}
        </section>
      )}

      {hasil.length > 0 && (
        <section
          aria-live="polite"
          aria-label="Hasil tarikan"
          className="grid grid-cols-2 gap-3"
        >
          {hasil.map((h, i) => (
            <article
              key={`${putaran}-${h.item.uid}`}
              className={`anim-pop flex flex-col gap-1 rounded-2xl border-[3px] border-navy p-3 shadow-[4px_4px_0_var(--color-navy)] ${WARNA_TIER[h.item.tier]} ${h.item.tier >= 4 ? "anim-kilau" : ""}`}
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <span className="flex items-center justify-between">
                <Ikon nama={h.item.slot} className="size-7" />
                <span className="text-[11px] font-extrabold tracking-wider">
                  {NAMA_TIER[h.item.tier].toUpperCase()}
                </span>
              </span>
              <span className="font-bold leading-tight">{h.item.nama}</span>
              <span className="text-xs font-semibold">
                {deskripsiBonus(bonusItem(h.item)).join(" · ")}
              </span>
              {h.pityDipakai && (
                <span className="text-[11px] font-extrabold text-ungu">
                  Jaminan terpakai
                </span>
              )}
            </article>
          ))}
        </section>
      )}

      {banner === "kosmetik" ? (
        <section className="kartu p-4" aria-labelledby="judul-peluang-kos">
          <h2
            id="judul-peluang-kos"
            className="font-display text-lg font-extrabold"
          >
            Peluang kosmetik
          </h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {([5, 4, 3, 2, 1] as const).map((t) => (
              <li
                key={t}
                className="flex justify-between border-t-2 border-abu py-1.5"
              >
                <span className={`chip ${WARNA_LANGKA[t]}`}>
                  {NAMA_LANGKA[t]}
                </span>
                <span className="font-bold tabular-nums">
                  {PELUANG_KOSMETIK[t]}%
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-redup">
            Kosmetik tidak menambah stat apa pun, jadi tidak memengaruhi
            keadilan seleksi.
          </p>
        </section>
      ) : (
        <section className="kartu p-4" aria-labelledby="judul-peluang">
          <h2
            id="judul-peluang"
            className="font-display text-lg font-extrabold"
          >
            Peluang per tarikan
          </h2>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-redup">
                <th className="py-1 font-bold">Tier</th>
                <th className="py-1 text-right font-bold">Peluang</th>
              </tr>
            </thead>
            <tbody>
              {([5, 4, 3, 2, 1] as TierAlat[]).map((t) => (
                <tr key={t} className="border-t-2 border-abu">
                  <td className="py-1.5">
                    <span className={`chip ${WARNA_TIER[t]}`}>
                      {NAMA_TIER[t]}
                    </span>
                  </td>
                  <td className="py-1.5 text-right font-bold tabular-nums">
                    {PELUANG_TIER[t]}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-redup">
            Slot ({Object.values(NAMA_SLOT).join(", ")}) diundi sama rata. Jika{" "}
            {PITY - 1} tarikan berturut-turut tanpa Epik/Legendaris, tarikan ke-
            {PITY} pasti Epik ke atas. Barang baru otomatis dipasang jika
            slotnya kosong.
          </p>
        </section>
      )}
    </main>
  );
}
