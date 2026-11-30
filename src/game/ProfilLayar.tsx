import { useState } from "react";
import { Kembali } from "./ui";
import {
  bonusItem,
  bonusLencanaKampus,
  bonusLencanaProdi,
  BATAS_BONUS,
  deskripsiBonus,
  namaKampus,
  NAMA_SLOT,
  NAMA_TIER,
  SLOT_ALAT,
  type Katalog,
  type SlotAlat,
} from "../engine";
import { Ikon, WARNA_TIER } from "./Ikon";
import {
  KOSMETIK,
  NAMA_KATEGORI_KOSMETIK,
  kosmetikById,
  type KategoriKosmetik,
} from "./meta";
import { bonusProfil, pakaiKosmetik, type Profil } from "./profil";
import { Karakter } from "./Karakter";

export function Kepala({
  judul,
  onKembali,
  kanan,
}: {
  judul: string;
  onKembali: () => void;
  kanan?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Kembali onClick={onKembali} />
        {kanan}
      </div>
      <h1 className="font-display text-3xl font-extrabold leading-tight">
        {judul}
      </h1>
    </header>
  );
}

export function ProfilLayar({
  profil,
  kat,
  setProfil,
  onKembali,
  onGacha,
}: {
  profil: Profil;
  kat: Katalog;
  setProfil: (p: Profil) => void;
  onKembali: () => void;
  onGacha: () => void;
}) {
  const [slot, setSlot] = useState<SlotAlat>("buku");
  const total = deskripsiBonus(bonusProfil(profil, kat));
  const daftar = profil.inventaris
    .filter((i) => i.slot === slot)
    .sort((a, b) => b.tier - a.tier || a.nama.localeCompare(b.nama));
  const kampusLolos = [...new Set(profil.riwayat.map((r) => r.kampusId))];
  const prodiLolos = [...new Set(profil.riwayat.map((r) => r.prodiId))];

  const pasang = (s: SlotAlat, uid?: string) =>
    setProfil({ ...profil, terpasang: { ...profil.terpasang, [s]: uid } });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-5">
      <Kepala
        judul="Profil & Perlengkapan"
        onKembali={onKembali}
        kanan={
          <span className="chip bg-white">
            <Ikon nama="tiket" className="mr-1 size-4" /> {profil.tiket} tiket
          </span>
        }
      />

      <section
        className="kartu bg-navy p-4 text-white"
        aria-labelledby="judul-bonus"
      >
        <h2
          id="judul-bonus"
          className="text-sm font-extrabold tracking-wider text-kuning"
        >
          BONUS AKTIF UNTUK RUN BERIKUTNYA
        </h2>
        {total.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {total.map((t) => (
              <li
                key={t}
                className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold"
              >
                {t}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm">
            Belum ada. Pasang perlengkapan atau lencana almamater.
          </p>
        )}
        <p className="mt-3 text-xs text-white/75">
          Batas total: belajar +{BATAS_BONUS.belajar * 100}% per subtes, skor
          ujian +{BATAS_BONUS.ujian * 100}%. Bonus membantu, tapi strategi tetap
          penentu utama.
        </p>
      </section>

      <button type="button" className="tombol w-full" onClick={onGacha}>
        <Ikon nama="tiket" className="size-5" /> Buka gacha · {profil.tiket}{" "}
        tiket
      </button>

      <section className="kartu p-4" aria-labelledby="judul-tas">
        <h2 id="judul-tas" className="font-display text-xl font-extrabold">
          Tas sekolah
        </h2>
        <div
          className="mt-3 grid grid-cols-4 gap-2"
          role="tablist"
          aria-label="Slot perlengkapan"
        >
          {SLOT_ALAT.map((s) => {
            const it = profil.inventaris.find(
              (i) => i.uid === profil.terpasang[s],
            );
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={slot === s}
                onClick={() => setSlot(s)}
                className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-[3px] ${slot === s ? "border-navy ring-2 ring-koral ring-offset-2" : "border-navy"} ${it ? WARNA_TIER[it.tier] : "border-dashed bg-white"}`}
              >
                <Ikon nama={s} className="size-7" />
                <span className="text-xs font-bold">{NAMA_SLOT[s]}</span>
              </button>
            );
          })}
        </div>

        <ul className="mt-4 flex flex-col gap-2">
          {daftar.length === 0 && (
            <li className="rounded-xl bg-abu p-3 text-sm font-bold">
              Belum punya {NAMA_SLOT[slot].toLowerCase()}. Dapatkan dari gacha
              setelah menyelesaikan run.
            </li>
          )}
          {daftar.map((it) => {
            const aktif = profil.terpasang[slot] === it.uid;
            return (
              <li
                key={it.uid}
                className={`rounded-2xl border-[3px] border-navy p-3 ${WARNA_TIER[it.tier]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold tracking-wider">
                      {NAMA_TIER[it.tier].toUpperCase()}
                    </p>
                    <p className="font-bold">{it.nama}</p>
                  </div>
                  <button
                    type="button"
                    className={
                      aktif
                        ? "tombol-sekunder min-h-10 px-3"
                        : "tombol min-h-10 px-3 text-base"
                    }
                    onClick={() => pasang(slot, aktif ? undefined : it.uid)}
                  >
                    {aktif ? "Lepas" : "Pasang"}
                  </button>
                </div>
                <p className="mt-1 text-sm font-semibold">
                  {deskripsiBonus(bonusItem(it)).join(" · ")}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="kartu p-4" aria-labelledby="judul-lemari">
        <h2 id="judul-lemari" className="font-display text-xl font-extrabold">
          Lemari
        </h2>
        <p className="text-sm text-redup">
          Kosmetik hanya mengubah tampilan, tanpa stat. Dapatkan dari gacha
          kosmetik dan milestone Koleksi Kampus.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="grid h-36 w-28 shrink-0 place-items-center rounded-2xl border-[3px] border-navy"
            style={{
              background: profil.pakai.latar
                ? `linear-gradient(160deg, ${kosmetikById.get(profil.pakai.latar)!.warna!.join(", ")})`
                : "#FFD43B",
            }}
          >
            <Karakter
              pose="senang"
              seragam={
                profil.pakai.seragam
                  ? kosmetikById.get(profil.pakai.seragam)?.warna
                  : undefined
              }
              aksesori={profil.pakai.aksesori}
              className="h-32 w-24"
              label="Pratinjau gaya karaktermu"
            />
          </div>
          <p className="text-sm font-semibold">
            {profil.kosmetik.length} dari {KOSMETIK.length} kosmetik dimiliki.
          </p>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {(Object.keys(NAMA_KATEGORI_KOSMETIK) as KategoriKosmetik[]).map(
            (kat2) => {
              const punya = KOSMETIK.filter(
                (k) => k.kategori === kat2 && profil.kosmetik.includes(k.id),
              );
              return (
                <div key={kat2}>
                  <p className="text-sm font-extrabold">
                    {NAMA_KATEGORI_KOSMETIK[kat2]}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      aria-pressed={!profil.pakai[kat2]}
                      onClick={() =>
                        setProfil(pakaiKosmetik(profil, null, kat2))
                      }
                      className={`chip ${!profil.pakai[kat2] ? "bg-navy text-kuning" : "bg-white"}`}
                    >
                      Standar
                    </button>
                    {punya.map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        aria-pressed={profil.pakai[kat2] === k.id}
                        onClick={() =>
                          setProfil(pakaiKosmetik(profil, k.id, kat2))
                        }
                        className={`chip ${profil.pakai[kat2] === k.id ? "bg-navy text-kuning" : "bg-white"}`}
                      >
                        {k.nama}
                      </button>
                    ))}
                    {!punya.length && (
                      <span className="text-xs font-semibold text-redup">
                        Belum punya.
                      </span>
                    )}
                  </div>
                </div>
              );
            },
          )}
        </div>
      </section>

      <section className="kartu p-4" aria-labelledby="judul-almamater">
        <h2
          id="judul-almamater"
          className="flex items-center gap-2 font-display text-xl font-extrabold"
        >
          <Ikon nama="toga" /> Lencana almamater
        </h2>
        <p className="text-sm text-redup">
          Kampus dan prodi yang pernah kamu tembus bisa dipasang sebagai
          lencana.
        </p>
        {profil.riwayat.length === 0 ? (
          <p className="mt-3 rounded-xl bg-abu p-3 text-sm font-bold">
            Belum ada. Tembus satu kampus untuk membuka lencana pertamamu.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-4">
            <div>
              <label htmlFor="lencana-kampus" className="font-bold">
                Lencana kampus
              </label>
              <select
                id="lencana-kampus"
                value={profil.lencana.kampus ?? ""}
                onChange={(e) =>
                  setProfil({
                    ...profil,
                    lencana: {
                      ...profil.lencana,
                      kampus: e.target.value || undefined,
                    },
                  })
                }
                className="mt-1 min-h-12 w-full rounded-2xl border-[3px] border-navy bg-abu px-3 font-semibold"
              >
                <option value="">Tidak dipasang</option>
                {kampusLolos.map((id) => (
                  <option key={id} value={id}>
                    {namaKampus(kat.kampusById.get(id)!.nama)}
                  </option>
                ))}
              </select>
              {profil.lencana.kampus && (
                <p className="mt-1 text-sm font-semibold">
                  {deskripsiBonus(
                    bonusLencanaKampus(kat, profil.lencana.kampus),
                  ).join(" · ")}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="lencana-prodi" className="font-bold">
                Lencana prodi
              </label>
              <select
                id="lencana-prodi"
                value={profil.lencana.prodi ?? ""}
                onChange={(e) =>
                  setProfil({
                    ...profil,
                    lencana: {
                      ...profil.lencana,
                      prodi: e.target.value || undefined,
                    },
                  })
                }
                className="mt-1 min-h-12 w-full rounded-2xl border-[3px] border-navy bg-abu px-3 font-semibold"
              >
                <option value="">Tidak dipasang</option>
                {prodiLolos.map((id) => {
                  const p = kat.prodiById.get(id)!;
                  return (
                    <option key={id} value={id}>
                      {p.nama} ·{" "}
                      {namaKampus(kat.kampusById.get(p.kampusId)!.nama)}
                    </option>
                  );
                })}
              </select>
              {profil.lencana.prodi && (
                <p className="mt-1 text-sm font-semibold">
                  {deskripsiBonus(
                    bonusLencanaProdi(kat, profil.lencana.prodi),
                  ).join(" · ")}
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
